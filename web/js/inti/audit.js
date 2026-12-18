// Audit satu jalan pembaruan data: apa yang ditarik, dari mana, berapa yang
// berhasil dan gagal, dan apa artinya bagi estimasi yang terbit.
//
// Murni (tanpa I/O). Masukan dikumpulkan scripts/audit.mjs dari laporan tiap
// tahap (.cache/laporan/*.json), buku kuota harian, hasil langkah workflow, dan
// berkas yang terbit. Keluaran diterbitkan sebagai web/data/audit.json.

export const TAHAP = [
  { id: "label", nama: "Registri label", peran: "Mengumpulkan label alamat layanan dari sumber terbuka." },
  { id: "harga", nama: "Harga dan kurs", peran: "Menambah harga harian aset dan kurs IDR/USD." },
  { id: "perluas", nama: "Perluasan label", peran: "Mencari wallet exchange lokal tambahan dengan heuristik on-chain." },
  { id: "tarik", nama: "Riwayat wallet exchange lokal", peran: "Menarik transfer baru setiap wallet exchange lokal yang dikenal." },
  { id: "sampel", nama: "Sampling counterparty", peran: "Memeriksa sampel counterparty tanpa label untuk menaksir porsinya." },
  { id: "olah", nama: "Penyusunan neraca", peran: "Menghitung estimasi dari seluruh transfer yang tercatat." },
  { id: "gerbang", nama: "Gerbang mutu", peran: "Memeriksa kewajaran angka sebelum terbit; hasil yang tidak wajar ditahan." },
];

export const PENYEDIA = {
  etherscan: { nama: "Etherscan API V2", rantai: ["Ethereum", "Polygon", "Arbitrum"] },
  trongrid: { nama: "TronGrid", rantai: ["TRON"] },
  tronscan: { nama: "Tronscan", rantai: ["TRON"] },
  mempool: { nama: "mempool.space", rantai: ["Bitcoin"] },
  blockstream: { nama: "Blockstream Esplora", rantai: ["Bitcoin"] },
  blockstream_kunci: { nama: "Blockstream Esplora (berkunci)", rantai: ["Bitcoin"] },
  blockchain_info: { nama: "Blockchain.com", rantai: ["Bitcoin"] },
  blockcypher: { nama: "BlockCypher", rantai: ["Bitcoin"] },
  blockscout_ethereum: { nama: "Blockscout (Ethereum)", rantai: ["Ethereum"] },
  blockscout_polygon: { nama: "Blockscout (Polygon)", rantai: ["Polygon"] },
  blockscout_arbitrum: { nama: "Blockscout (Arbitrum)", rantai: ["Arbitrum"] },
  blockscout_base: { nama: "Blockscout (Base)", rantai: ["Base"] },
  blockscout_optimism: { nama: "Blockscout (OP Mainnet)", rantai: ["OP Mainnet"] },
  routescan: { nama: "Routescan (Avalanche, cadangan OP Mainnet)", rantai: ["Avalanche", "OP Mainnet"] },
  litecoinspace: { nama: "litecoinspace.org (Esplora)", rantai: ["Litecoin"] },
  horizon: { nama: "Stellar Horizon (SDF)", rantai: ["Stellar"] },
  xrpl: { nama: "xrplcluster.com", rantai: ["XRP Ledger"] },
  algonode: { nama: "Nodely indexer", rantai: ["Algorand"] },
  koios: { nama: "Koios", rantai: ["Cardano"] },
  helius: { nama: "Helius Wallet API", rantai: ["Solana"] },
  alchemy_solana: { nama: "Alchemy Solana RPC", rantai: ["Solana"] },
  alchemy: { nama: "Alchemy (Base, BNB Chain, cadangan EVM lain)", rantai: ["Base", "BNB Chain", "Ethereum", "Polygon", "Arbitrum", "OP Mainnet"] },
  nansen: { nama: "Nansen (petunjuk label, tidak diterbitkan)", rantai: [] },
  defillama: { nama: "DefiLlama (harga)", rantai: [] },
  frankfurter: { nama: "Frankfurter, ECB (kurs)", rantai: [] },
};

const NAMA_RANTAI = { ethereum: "Ethereum", polygon: "Polygon", arbitrum: "Arbitrum", base: "Base", optimism: "OP Mainnet", tron: "TRON", bitcoin: "Bitcoin", bsc: "BNB Chain", avalanche: "Avalanche", solana: "Solana", litecoin: "Litecoin", stellar: "Stellar", xrpl: "XRP Ledger", algorand: "Algorand", cardano: "Cardano" };
const HARI = 864e5;

/** Status langkah GitHub Actions + isi laporan → status tahap. */
function statusTahap(langkah, lap) {
  if (langkah === "skipped" || langkah === "cancelled") return "dilewati";
  if (langkah === "failure") return lap ? "sebagian" : "gagal";
  if (!lap) return langkah === "success" ? "berhasil" : "tidak diketahui";
  const gagal = Object.values(lap.penyedia || {}).reduce((a, p) => a + (p.gagal || 0), 0);
  const panggilan = Object.values(lap.penyedia || {}).reduce((a, p) => a + (p.panggilan || 0), 0);
  if (lap.tahap === "sampel" && (lap.hasil?.rantai_dilewati || []).length) return "sebagian";
  if (lap.tahap === "olah" && lap.hasil?.disusun === false) return "sebagian";
  if (panggilan > 0 && gagal / panggilan > 0.05) return "sebagian";
  return "berhasil";
}

function ringkasTahap(id, lap) {
  const h = lap?.hasil || {};
  switch (id) {
    case "label": return h.jumlah != null ? `${h.jumlah.toLocaleString("id-ID")} alamat berlabel dari ${Object.keys(h.sumber || {}).length} sumber` : "";
    case "harga": return h.titik_baru ? `${Object.values(h.titik_baru).reduce((a, b) => a + b, 0)} titik harga dan kurs baru; kurs terakhir ${h.kurs_terakhir || "-"}` : "";
    case "perluas": return h.label_turunan != null ? `${h.label_turunan} wallet hasil heuristik (${h.baru >= 0 ? `+${h.baru}` : h.baru} pada jalan ini)` : "";
    case "tarik": return h.transfer != null ? `${h.transfer.toLocaleString("id-ID")} transfer baru dari ${h.alamat_sasaran} wallet; ${h.alamat_selesai} wallet riwayatnya sudah lengkap` : "";
    case "sampel": return h.baru != null ? `${h.baru.toLocaleString("id-ID")} counterparty baru diperiksa, ${h.tersimpan.toLocaleString("id-ID")} tersimpan${(h.rantai_dilewati || []).length ? `; dilewati: ${h.rantai_dilewati.map((r) => NAMA_RANTAI[r] || r).join(", ")}` : ""}` : "";
    case "olah": return h.disusun === false ? `Neraca tidak disusun ulang: ${h.alasan}` : h.transfer_dicatat != null ? `${h.transfer_dicatat.toLocaleString("id-ID")} transfer dihitung (${h.tambah >= 0 ? "+" : ""}${(h.tambah || 0).toLocaleString("id-ID")})` : "";
    case "gerbang": return h.lolos == null ? "" : h.lolos ? `Lolos${(h.temuan || []).length ? `, ${h.temuan.length} catatan ringan` : ""}` : `Ditahan: ${(h.temuan || []).filter((x) => x.tingkat === "berat").length} temuan berat; terbitan sebelumnya dipertahankan`;
    default: return "";
  }
}

/**
 * Susun audit.
 * @param {object} m
 * @param {Record<string,object>} m.laporan laporan tahap jalan ini, per id tahap
 * @param {Record<string,string>} m.langkah hasil langkah workflow (success/failure/skipped)
 * @param {object} m.kuota buku kuota harian {tanggal, terpakai}
 * @param {object} m.batas batas harian per penyedia
 * @param {object} m.neraca neraca.json terbit
 * @param {object} m.labelRingkas label/ringkas.json terbit
 * @param {object} m.harga harga/harga.json terbit (hanya tanggal terakhir yang dipakai)
 * @param {object} m.jalan {id, url, pemicu}
 * @param {Array} m.riwayatLama riwayat audit sebelumnya
 */
export function susunAudit({ laporan = {}, langkah = {}, kuota = null, batas = {}, neraca = null, labelRingkas = null, hargaTerakhir = {}, jalan = {}, riwayatLama = [], kini = new Date() }) {
  const tahap = TAHAP.map((t) => {
    const lap = laporan[t.id];
    const st = statusTahap(langkah[t.id], lap);
    const durasi = lap?.mulai && lap?.selesai ? Math.round((Date.parse(lap.selesai) - Date.parse(lap.mulai)) / 1000) : null;
    return { id: t.id, nama: t.nama, peran: t.peran, status: st, durasi_detik: durasi, ringkas: ringkasTahap(t.id, lap), peringatan: (lap?.peringatan || []).slice(0, 8).map((p) => p.teks) };
  });

  // penyedia: gabungkan statistik semua tahap
  const pen = {};
  for (const lap of Object.values(laporan)) {
    for (const [k, v] of Object.entries(lap.penyedia || {})) {
      const x = (pen[k] ||= { panggilan: 0, berhasil: 0, gagal: 0, ulang: 0, status: {}, diblokir: false, tahap: [] });
      x.panggilan += v.panggilan || 0; x.berhasil += v.berhasil || 0; x.gagal += v.gagal || 0; x.ulang += v.ulang || 0;
      x.diblokir ||= !!v.diblokir;
      if (v.panggilan) x.tahap.push(lap.tahap);
      for (const [s, n] of Object.entries(v.status || {})) x.status[s] = (x.status[s] || 0) + n;
    }
  }
  const penyedia = Object.entries(pen).filter(([, v]) => v.panggilan > 0 || v.gagal > 0).map(([id, v]) => ({
    id, nama: PENYEDIA[id]?.nama || id, rantai: PENYEDIA[id]?.rantai || [], ...v,
    kuota_hari_ini: kuota?.terpakai?.[id] ?? null, batas_harian: Number(batas?.[id]) || null,
  })).sort((a, b) => b.panggilan - a.panggilan);

  // implikasi bagi estimasi
  const implikasi = [];
  const tambah = (tingkat, apa, dampak, tindak) => implikasi.push({ tingkat, apa, dampak, tindak });
  const T = Object.fromEntries(tahap.map((t) => [t.id, t]));
  if (["gagal", "dilewati"].includes(T.label.status)) tambah("sedang", "Registri label tidak diperbarui.", `Situs memakai registri jalan sebelumnya${labelRingkas?.dibuat ? ` (${labelRingkas.dibuat.slice(0, 10)})` : ""}. Wallet exchange yang baru muncul belum dikenali, sehingga transfernya dihitung sebagai counterparty tanpa label dan masuk ke porsi yang ditaksir lewat sampling.`, "Jalan berikutnya mengunduh ulang semua sumber label.");
  if (["gagal", "dilewati"].includes(T.harga.status)) tambah("sedang", "Harga dan kurs tidak diperbarui.", "Transfer setelah tanggal harga terakhir dinilai dengan harga terdekat yang tersedia. Nilai rupiah bulan berjalan bisa meleset bila harga bergerak tajam.", "Harga ditarik bertahap; hari yang terlewat diisi pada jalan berikutnya.");
  if (["gagal", "sebagian"].includes(T.perluas.status)) tambah("rendah", "Perluasan label tidak tuntas.", "Wallet exchange lokal tambahan yang belum ditemukan membuat cakupan alamat sama dengan jalan sebelumnya. Angka yang terbit tidak berubah karena hal ini, tetapi estimasi tetap bertumpu pada wallet yang sudah dikenal.", "Kandidat yang belum diuji disimpan dan diuji pada jalan berikutnya.");
  if (["gagal", "dilewati"].includes(T.tarik.status)) tambah("tinggi", "Riwayat wallet exchange lokal tidak ditarik.", "Tidak ada transfer baru yang dicatat. Estimasi bulan berjalan tertinggal sampai jalan berikutnya berhasil.", "Penarikan bersifat inkremental; jalan berikutnya melanjutkan dari blok terakhir yang tersimpan.");
  const tr = laporan.tarik?.hasil;
  if (tr?.alamat_sasaran) {
    const belum = tr.alamat_sasaran - tr.alamat_selesai;
    if (belum > 0) tambah(belum / tr.alamat_sasaran > 0.25 ? "sedang" : "rendah", `${belum} dari ${tr.alamat_sasaran} wallet exchange lokal riwayatnya belum lengkap.`, "Transfer lama dari wallet itu belum seluruhnya tercatat, terutama wallet bervolume besar. Estimasi kumulatif untuk exchange terkait masih cenderung lebih rendah dari keadaan sebenarnya.", "Riwayat ditarik mundur sedikit demi sedikit setiap jalan sampai lengkap.");
    if (tr.alamat_galat > 0) tambah("rendah", `${tr.alamat_galat} wallet mengalami galat saat ditarik.`, "Wallet itu dilewati pada jalan ini; transfernya menyusul pada jalan berikutnya.", "Galat dicatat per wallet dan dicoba ulang otomatis.");
  }
  const sp = laporan.sampel?.hasil;
  if (sp?.rantai_dilewati?.length) {
    const nama = sp.rantai_dilewati.map((r) => NAMA_RANTAI[r] || r).join(" dan ");
    tambah("sedang", `Sampling counterparty untuk ${nama} dilewati.`, `Porsi counterparty tanpa label di ${nama} tetap memakai sampel dari jalan sebelumnya, sehingga standard error untuk chain itu tidak menyusut pada jalan ini. Rentang estimasi tidak bergeser karena hal ini, tetapi juga tidak menyempit.`, "Sampling dilanjutkan otomatis saat kuota penyedia pulih.");
  }
  const gb = laporan.gerbang?.hasil;
  if (gb && gb.lolos === false) tambah("tinggi", "Gerbang mutu menahan hasil jalan ini.", `Angka di situs masih terbitan sebelumnya. Temuan: ${(gb.temuan || []).filter((x) => x.tingkat === "berat").slice(0, 2).map((x) => x.teks).join(" ")}`, "Penyebab dicari dari log jalan; issue pantau dibuka otomatis.");
  const ol = laporan.olah?.hasil;
  if (ol?.disusun === false) {
    if (ol.transfer_baru != null && ol.transfer_terbit) {
      // cakupan turun: biasanya penarikan ulang sesudah migrasi; tampilkan kemajuannya
      const maju = Math.min(1, ol.transfer_baru / ol.transfer_terbit);
      tambah("sedang", `Neraca belum disusun ulang; data kerja baru ${Math.round(maju * 100)}% dari cakupan terbit.`,
        `Angka di situs masih terbitan sebelumnya (${ol.transfer_terbit.toLocaleString("id-ID")} transfer). Data kerja jalan ini baru ${ol.transfer_baru.toLocaleString("id-ID")} transfer, sehingga neraca baru akan lebih kecil dari yang sebenarnya bila diterbitkan sekarang.`,
        "Penarikan berlanjut setiap jalan; neraca disusun ulang otomatis begitu cakupan mencapai 90% dari terbitan.");
    } else tambah("tinggi", "Neraca tidak disusun ulang.", `Angka di situs masih hasil jalan sebelumnya. Alasan: ${ol.alasan}.`, "Pemeriksa harus melihat log jalan.");
  }
  for (const p of penyedia) {
    const rasio = p.panggilan ? p.gagal / p.panggilan : 0;
    // penyedia lain untuk chain yang sama yang tetap berhasil: data chain itu tidak terhenti
    const pengganti = penyedia.filter((q) => q.id !== p.id && !q.diblokir && q.berhasil > 0 && q.rantai.some((r) => p.rantai.includes(r)));
    if (p.diblokir && pengganti.length) tambah("rendah", `${p.nama} menolak permintaan berturut-turut; ${pengganti.map((q) => q.nama).join(" dan ")} mengambil alih.`, `Data ${p.rantai.join(", ")} tetap bertambah lewat penyedia lain, hanya lebih lambat.`, "Penyedia yang menolak diistirahatkan lalu dicoba lagi pada jalan berikutnya.");
    else if (p.diblokir) tambah("sedang", `${p.nama} menolak permintaan berturut-turut (kuota atau blokir sementara).`, p.rantai.length ? `Penarikan ${p.rantai.join(", ")} berhenti lebih awal pada jalan ini; transfer yang belum ditarik menyusul pada jalan berikutnya.` : "Data dari penyedia ini tidak bertambah pada jalan ini.", "Jalan manual pada hari yang sama hanya memakai sisa kuota harian.");
    else if (rasio > 0.05 && p.gagal >= 5) tambah("rendah", `${p.gagal} panggilan ke ${p.nama} gagal (${Math.round(rasio * 100)}%).`, p.rantai.length ? `Sebagian data ${p.rantai.join(", ")} tertunda ke jalan berikutnya.` : "Sebagian data tertunda ke jalan berikutnya.", "Panggilan gagal diulang pada jalan berikutnya.");
    if (p.batas_harian && p.kuota_hari_ini >= p.batas_harian * 0.95) tambah("rendah", `Kuota harian ${p.nama} hampir habis (${p.kuota_hari_ini.toLocaleString("id-ID")} dari ${p.batas_harian.toLocaleString("id-ID")}).`, "Jalan tambahan pada hari UTC yang sama tidak akan menarik data dari penyedia ini.", "Kuota pulih pada pergantian hari UTC (07.00 WIB).");
  }
  // kesegaran data
  const kesegaran = [];
  const bln = neraca?.bulanan?.length ? neraca.bulanan[neraca.bulanan.length - 1].bulan : null;
  if (neraca?.dibuat) kesegaran.push({ berkas: "neraca.json", isi: "Estimasi tahunan dan bulanan", terakhir: neraca.dibuat, catatan: bln ? `Bulan terakhir dengan transfer: ${bln}` : null });
  if (labelRingkas?.dibuat) kesegaran.push({ berkas: "label/ringkas.json", isi: "Registri label", terakhir: labelRingkas.dibuat, catatan: labelRingkas.jumlah ? `${labelRingkas.jumlah.toLocaleString("id-ID")} alamat` : null });
  for (const [k, t] of Object.entries(hargaTerakhir)) if (t) kesegaran.push({ berkas: k === "kurs" ? "harga/kurs.json" : "harga/harga.json", isi: k === "kurs" ? "Kurs IDR/USD" : `Harga ${k}`, terakhir: t, catatan: null });
  for (const k of kesegaran) {
    const umur = (kini - Date.parse(k.terakhir)) / HARI;
    k.umur_hari = Math.round(umur * 10) / 10;
    if (umur > 3) tambah("sedang", `${k.isi} terakhir diperbarui ${Math.floor(umur)} hari lalu.`, "Angka yang bergantung pada berkas ini mungkin tidak mencerminkan keadaan terbaru.", "Periksa jalan terjadwal di GitHub Actions.");
  }
  // sumber label
  const sumber = Object.entries(labelRingkas?.sumber || {}).map(([id, v]) => ({ id, jumlah: typeof v === "number" ? v : null, status: typeof v === "number" ? (v > 0 ? "berhasil" : "kosong") : /gagal/i.test(String(v)) ? `gagal: ${String(v).replace(/^gagal:?\s*/i, "")}` : `dilewati: ${v}` }))
    .sort((a, b) => (b.jumlah || 0) - (a.jumlah || 0));
  for (const s of sumber.filter((x) => x.status.startsWith("gagal"))) tambah("rendah", `Sumber label ${s.id} gagal diunduh.`, "Label dari sumber ini memakai salinan jalan sebelumnya atau belum tersedia.", "Sumber diunduh ulang pada jalan berikutnya.");

  const urut = { tinggi: 0, sedang: 1, rendah: 2 };
  implikasi.sort((a, b) => urut[a.tingkat] - urut[b.tingkat]);
  const gagal = tahap.filter((t) => t.status === "gagal").length, sebagian = tahap.filter((t) => ["sebagian", "dilewati"].includes(t.status)).length;
  const takTahu = tahap.filter((t) => t.status === "tidak diketahui").length;
  const status = takTahu === tahap.length ? "tidak diketahui" : gagal ? "gagal" : sebagian || takTahu || implikasi.some((i) => i.tingkat !== "rendah") ? "sebagian" : "lengkap";
  const judul = status === "tidak diketahui" ? "Laporan tahap tidak ditemukan, sehingga jalan ini tidak dapat dinilai."
    : status === "lengkap" ? "Semua tahap selesai tanpa masalah berarti."
    : status === "gagal" ? `${gagal} tahap gagal; sebagian angka masih hasil jalan sebelumnya.`
    : `Jalan selesai dengan ${implikasi.filter((i) => i.tingkat !== "rendah").length || sebagian} catatan yang perlu diketahui pembaca.`;
  const cakupan = neraca?.cakupan ? {
    transfer_dicatat: neraca.cakupan.transfer_dicatat, transfer_tak_bernilai: neraca.cakupan.transfer_tak_bernilai,
    label_total: neraca.cakupan.label_total,
    dompet: (neraca.cakupan.dompet_id || []).map(({ id, nama, alamat, selesai, galat, transfer }) => ({ id, nama, alamat, selesai, galat, transfer })),
  } : null;
  const ringkasRiwayat = { tanggal: kini.toISOString(), jalan: jalan.id || null, status, transfer_baru: laporan.tarik?.hasil?.transfer ?? null, gagal_panggilan: penyedia.reduce((a, p) => a + p.gagal, 0), catatan: implikasi.length };
  const riwayat = [...(riwayatLama || []).filter((r) => r.jalan == null || r.jalan !== ringkasRiwayat.jalan), ringkasRiwayat].slice(-90);
  return { versi: 1, dibuat: kini.toISOString(), jalan, status, judul, tahap, penyedia, implikasi, kesegaran, sumber_label: sumber, cakupan, riwayat };
}
