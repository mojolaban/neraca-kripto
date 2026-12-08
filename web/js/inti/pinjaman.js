// Uji pinjaman afiliasi berbentuk aset kripto.
//
// Tiga bagian, semuanya murni (tanpa DOM, tanpa jaringan) sehingga hasilnya sama
// di peramban dan di tes Node:
//   1. Uji klaim pinjaman terhadap transfer on-chain antara alamat peminjam dan
//      alamat pemberi pinjaman (unsur Pasal 13 ayat (4) PMK 172/2023).
//   2. Indikasi dari arus bulanan agregat antara dua bursa (arus.json).
//   3. Acuan bunga dari log Aave v3 dan hitungan potensi koreksi.
// Keluarannya indikasi, bukan temuan pasti. Setiap indikasi menyimpan hash bukti,
// nama heuristik, dan tingkat keyakinan (tinggi, sedang, rendah).
// Semua ambang dan tarif datang dari web/data/konfigurasi/pinjaman.json.

import { sha256, bitaKeHex } from "./kode.js";

const HARI = 86400000;

const alamat = (a) => {
  const s = String(a ?? "").trim();
  return /^0x[0-9a-fA-F]{40}$/.test(s) ? s.toLowerCase() : s;
};

// Unsur Pasal 13 ayat (4) PMK 172/2023 yang dapat disentuh data on-chain.
export const UNSUR = Object.freeze({
  substansi: "1. Sesuai substansi",
  tigaM: "3. Digunakan untuk 3M",
  pokok: "6–7. Jatuh tempo dan kewajiban pokok",
  jadwal: "8. Pembayaran terjadwal",
  dukungan: "9. Kemampuan meminjam dan dukungan grup",
  gagalBayar: "11–12. Akibat gagal bayar dan hak tagih",
});

export function waktu(s) {
  if (s instanceof Date) return s;
  const t = String(s).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(t)) return new Date(t + "T00:00:00Z");
  if (/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(:\d{2})?$/.test(t)) return new Date(t.replace(" ", "T") + "Z");
  const d = new Date(t);
  if (Number.isNaN(d.getTime())) throw new Error(`Tanggal tidak terbaca: ${s}`);
  return d;
}
export const tanggal = (d) => waktu(d).toISOString().slice(0, 10);

/** Selisih hari kalender (UTC), b − a. */
export function selisihHari(a, b) {
  return Math.round((Date.parse(tanggal(b) + "T00:00:00Z") - Date.parse(tanggal(a) + "T00:00:00Z")) / HARI);
}

function tambahBulan(iso, n) {
  const [y, m, d] = iso.split("-").map(Number);
  const total = m - 1 + n;
  const th = y + Math.floor(total / 12), bl = ((total % 12) + 12) % 12;
  const akhir = new Date(Date.UTC(th, bl + 1, 0)).getUTCDate();
  return new Date(Date.UTC(th, bl, Math.min(d, akhir))).toISOString().slice(0, 10);
}

const fmt = (x, des = 0) => Number(x).toLocaleString("id-ID", { minimumFractionDigits: des, maximumFractionDigits: des });
const ind = (unsur, heuristik, keyakinan, uraian, bukti = []) => ({ unsur, heuristik, keyakinan, uraian, bukti });

/** Hash bukti untuk indikasi yang bersandar pada baris agregat, bukan pada satu transaksi. */
export function hashBukti(o) {
  return bitaKeHex(sha256(new TextEncoder().encode(JSON.stringify(o))));
}

// ---------------------------------------------------------------------------
// 1. Uji klaim pinjaman terhadap transfer on-chain

export function siapkan(data) {
  const transfer = (data.transfer || [])
    .filter((t) => t && t.tx && t.waktu)
    .map((t) => ({ ...t, dari: alamat(t.dari), ke: alamat(t.ke), aset: String(t.aset).toUpperCase(), jumlah: Number(t.jumlah), _w: waktu(t.waktu) }))
    .sort((a, b) => a._w - b._w);
  return { ...data, transfer };
}

function himpunan(data, peran) {
  return new Set((data.atribusi || [])
    .filter((a) => a.peran === peran && ["terkonfirmasi", "mungkin"].includes(a.tingkat))
    .map((a) => alamat(a.alamat)));
}

/** Transfer dari pemberi pinjaman ke peminjam (masuk) dan sebaliknya (keluar). */
export function pisahkan(data) {
  const pem = himpunan(data, "peminjam"), kre = himpunan(data, "pemberi");
  const aset = String(data.klaim.aset).toUpperCase();
  return {
    masuk: data.transfer.filter((t) => kre.has(t.dari) && pem.has(t.ke) && t.aset === aset),
    keluar: data.transfer.filter((t) => pem.has(t.dari) && kre.has(t.ke) && t.aset === aset),
  };
}

/** Jadwal bunga periodik dan pelunasan pokok di akhir, menurut klaim. */
export function jadwalAngsuran(k) {
  const perTahun = Number(k.pembayaran_per_tahun || 0);
  const pokok = Number(k.pokok);
  const hasil = [];
  if (perTahun && Number(k.bunga_per_tahun) > 0) {
    if (12 % perTahun) throw new Error("Pembayaran per tahun harus 1, 2, 3, 4, 6, atau 12.");
    const langkah = 12 / perTahun, bunga = (pokok * Number(k.bunga_per_tahun)) / perTahun;
    for (let n = 1; ; n++) {
      const jatuh = tambahBulan(k.tanggal_cair, langkah * n);
      if (jatuh > k.jatuh_tempo) break;
      hasil.push({ ke: n, jatuh, jenis: "bunga", jumlah: bunga });
    }
  }
  hasil.push({ ke: hasil.length + 1, jatuh: k.jatuh_tempo, jenis: "pokok", jumlah: pokok });
  return hasil;
}

/**
 * Jendela putar balik tidak boleh menelan seluruh tenor. Untuk pinjaman bertenor
 * pendek, jendela dipendekkan menjadi setengah tenor agar pelunasan yang sah
 * tidak terbaca sebagai putar balik.
 */
export function jendelaPutarBalik(klaim, p) {
  const tenor = selisihHari(klaim.tanggal_cair, klaim.jatuh_tempo);
  return Math.max(0, Math.min(p.jendela_putar_balik_hari, Math.floor(tenor / 2)));
}

function ujiPencairan(data, p) {
  const k = data.klaim;
  const { masuk } = pisahkan(data);
  const pokok = Number(k.pokok);
  const dekat = masuk.filter((t) => Math.abs(selisihHari(k.tanggal_cair, t._w)) <= p.toleransi_hari);
  const tunggal = dekat.find((t) => Math.abs(t.jumlah - pokok) <= pokok * p.toleransi_jumlah);
  if (tunggal) {
    return { cair: [tunggal], ind: ind(UNSUR.substansi, "pencocokan_pencairan", "tinggi",
      `Pencairan ${fmt(tunggal.jumlah)} ${tunggal.aset} dari alamat pemberi pinjaman tercatat pada ${tanggal(tunggal._w)}, sesuai klaim pencairan ${k.tanggal_cair}.`, [tunggal.tx]) };
  }
  // Pencairan bertahap: beberapa transfer di sekitar tanggal cair yang jumlahnya sama dengan pokok.
  const total = dekat.reduce((s, t) => s + t.jumlah, 0);
  if (dekat.length > 1 && Math.abs(total - pokok) <= pokok * p.toleransi_jumlah) {
    return { cair: dekat, ind: ind(UNSUR.substansi, "pencocokan_pencairan", "tinggi",
      `Pencairan ${fmt(total)} ${k.aset} dari alamat pemberi pinjaman tercatat dalam ${dekat.length} transfer antara ${tanggal(dekat[0]._w)} dan ${tanggal(dekat[dekat.length - 1]._w)}, sesuai klaim pencairan ${k.tanggal_cair}.`, dekat.map((t) => t.tx)) };
  }
  return { cair: [], ind: ind(UNSUR.substansi, "pencocokan_pencairan", "sedang",
    `Tidak ditemukan aliran pokok sebesar ${fmt(pokok)} ${k.aset} dari alamat pemberi pinjaman di sekitar ${k.tanggal_cair}. Pinjaman mungkin dicairkan di luar rantai atau di dalam kustodian yang sama.`) };
}

function ujiPutarBalik(data, cair, p) {
  if (!cair.length) return null;
  const jendela = jendelaPutarBalik(data.klaim, p);
  if (!jendela) return null;
  const { keluar } = pisahkan(data);
  const akhirCair = cair[cair.length - 1]._w, pokok = cair.reduce((s, t) => s + t.jumlah, 0);
  const batas = akhirCair.getTime() + jendela * HARI;
  const kembali = keluar.filter((t) => t._w > akhirCair && t._w.getTime() <= batas);
  const total = kembali.reduce((s, t) => s + t.jumlah, 0);
  if (total <= 0) return null;
  const porsi = total / pokok;
  return ind(UNSUR.tigaM, "putar_balik_pasca_pencairan", porsi >= p.ambang_putar_balik ? "tinggi" : "sedang",
    `${Math.round(porsi * 100)}% pokok (${fmt(total)} ${data.klaim.aset}) kembali ke alamat pemberi pinjaman dalam ${selisihHari(akhirCair, kembali[kembali.length - 1]._w)} hari setelah pencairan, jauh sebelum jatuh tempo.`,
    kembali.map((t) => t.tx));
}

function ujiPembayaran(data, cair, p, tanggalUji) {
  const k = data.klaim;
  const { masuk, keluar } = pisahkan(data);
  const mulai = (cair.length ? cair[cair.length - 1]._w.getTime() : waktu(k.tanggal_cair).getTime()) + jendelaPutarBalik(k, p) * HARI;
  const bayar = keluar.filter((t) => t._w.getTime() > mulai);
  const sisa = jadwalAngsuran(k).map((a) => ({ ...a, terbayar: 0, lunas: null, transfer: null, bukti: [] }));
  for (const t of bayar) {
    let dana = t.jumlah;
    for (const a of sisa) {
      const kurang = a.jumlah - a.terbayar;
      if (kurang <= a.jumlah * p.toleransi_jumlah || dana <= 0) continue;
      const ambil = Math.min(kurang, dana);
      a.terbayar += ambil; a.bukti.push(t.tx); dana -= ambil;
      if (a.jumlah - a.terbayar <= a.jumlah * p.toleransi_jumlah) { a.lunas = tanggal(t._w); a.transfer = t; }
    }
  }
  const hariIni = tanggalUji || (data.transfer.length ? tanggal(data.transfer[data.transfer.length - 1]._w) : k.jatuh_tempo);
  const hasil = [], indikasi = [];
  for (const a of sisa) {
    let status;
    if (a.jatuh > hariIni && !a.lunas) status = "belum jatuh tempo";
    else if (!a.lunas) status = "tidak dibayar";
    else {
      const telat = selisihHari(a.jatuh, a.lunas);
      status = telat <= p.toleransi_hari ? "tepat waktu" : `terlambat ${telat} hari`;
    }
    let sumber = "";
    const t = a.transfer;
    if (t) {
      const dariKreditur = masuk.filter((m) => {
        const d = t._w - m._w;
        return d >= 0 && d <= p.jendela_sumber_dana_hari * HARI && m.jumlah >= 0.9 * t.jumlah && !cair.some((c) => c.tx === m.tx);
      });
      if (dariKreditur.length) {
        sumber = "didanai pemberi pinjaman";
        indikasi.push(ind(UNSUR.jadwal, "sumber_dana_pembayaran", "tinggi",
          `Angsuran ke-${a.ke} (${a.jenis}) dibayar dengan dana yang diterima dari alamat pemberi pinjaman ${selisihHari(dariKreditur[0]._w, t._w)} hari sebelumnya.`, [dariKreditur[0].tx, t.tx]));
      }
    }
    hasil.push({ ke: a.ke, jenis: a.jenis, jatuh: a.jatuh, jumlah: a.jumlah, terbayar: Math.round(a.terbayar * 1e6) / 1e6, tanggal_lunas: a.lunas || "", status, sumber_dana: sumber, bukti: a.bukti });
  }
  const bunga = hasil.filter((h) => h.jenis === "bunga" && h.status !== "belum jatuh tempo");
  const telat = bunga.filter((h) => h.status.startsWith("terlambat")), nihil = bunga.filter((h) => h.status === "tidak dibayar");
  if (telat.length || nihil.length) {
    indikasi.push(ind(UNSUR.jadwal, "kepatuhan_jadwal", "tinggi",
      `Dari ${bunga.length} angsuran bunga yang jatuh tempo, ${bunga.length - telat.length - nihil.length} tepat waktu, ${telat.length} terlambat, dan ${nihil.length} tidak dibayar.`,
      [...new Set(telat.flatMap((h) => h.bukti))].sort()));
  }
  const pokok = hasil.find((h) => h.jenis === "pokok");
  if (pokok.status === "tidak dibayar" || pokok.status.startsWith("terlambat")) {
    indikasi.push(ind(UNSUR.pokok, "pelunasan_pokok", "tinggi",
      `Pokok ${fmt(pokok.jumlah)} ${k.aset} yang jatuh tempo ${pokok.jatuh} tercatat ${pokok.status}; terbayar ${fmt(pokok.terbayar)}.`, pokok.bukti));
  } else if (pokok.status === "tepat waktu") {
    indikasi.push(ind(UNSUR.pokok, "pelunasan_pokok", "tinggi",
      `Pokok ${fmt(pokok.jumlah)} ${k.aset} dilunasi pada ${pokok.tanggal_lunas}, sesuai jatuh tempo ${pokok.jatuh}. Perilaku ini sejalan dengan utang.`, pokok.bukti));
  }
  return { jadwal: hasil, indikasi };
}

function ujiDanaLain(data, cair, jadwal, p) {
  const k = data.klaim;
  const { masuk, keluar } = pisahkan(data);
  const pokok = jadwal.find((h) => h.jenis === "pokok");
  const hasil = [];
  for (const m of masuk) {
    if (cair.some((c) => c.tx === m.tx)) continue;
    const dipakaiBayar = keluar.some((o) => { const d = o._w - m._w; return d >= 0 && d <= p.jendela_sumber_dana_hari * HARI && o.jumlah >= 0.9 * m.jumlah; });
    if (dipakaiBayar) continue;
    const tgl = tanggal(m._w);
    const gagal = tgl > k.jatuh_tempo && pokok.status !== "tepat waktu";
    const stres = (data.peristiwa_pasar || []).find((s) => Math.abs(selisihHari(s.tanggal, tgl)) <= 3);
    if (gagal) hasil.push(ind(UNSUR.gagalBayar, "dana_tak_terdokumentasi", "tinggi",
      `Setelah pokok gagal dilunasi, pemberi pinjaman justru mengirim tambahan ${fmt(m.jumlah)} ${m.aset} pada ${tgl}. Kreditur independen lazimnya menagih, bukan menambah dana.`, [m.tx]));
    else if (stres) hasil.push(ind(UNSUR.dukungan, "dana_tak_terdokumentasi", "sedang",
      `Pemberi pinjaman mengirim ${fmt(m.jumlah)} ${m.aset} pada ${tgl}, saat ${stres.uraian}, tanpa pinjaman yang dinyatakan. Ini petunjuk dukungan grup.`, [m.tx]));
    else hasil.push(ind(UNSUR.substansi, "dana_tak_terdokumentasi", "sedang",
      `Aliran ${fmt(m.jumlah)} ${m.aset} dari pemberi pinjaman pada ${tgl} tidak dijelaskan dalam klaim pinjaman.`, [m.tx]));
  }
  return hasil;
}

/** Jalankan seluruh uji. `parameter` wajib (dari pinjaman.json → parameter_uji). */
export function uji(dataMentah, parameter) {
  const p = parameter;
  for (const kunci of ["toleransi_hari", "toleransi_jumlah", "jendela_putar_balik_hari", "jendela_sumber_dana_hari", "ambang_putar_balik"]) {
    if (!Number.isFinite(p?.[kunci])) throw new Error(`Parameter uji "${kunci}" belum diisi.`);
  }
  const data = siapkan(dataMentah);
  if (!data.klaim || !data.klaim.aset) throw new Error("Klaim pinjaman belum diisi.");
  const { cair, ind: indCair } = ujiPencairan(data, p);
  const semua = [indCair];
  const rb = ujiPutarBalik(data, cair, p);
  if (rb) semua.push(rb);
  const bayar = ujiPembayaran(data, cair, p, dataMentah.tanggal_uji || null);
  semua.push(...bayar.indikasi, ...ujiDanaLain(data, cair, bayar.jadwal, p));
  semua.sort((a, b) => parseInt(a.unsur, 10) - parseInt(b.unsur, 10));
  const { masuk, keluar } = pisahkan(data);
  // Indikasi tentang sesuatu yang TIDAK terjadi tidak punya transaksi untuk ditunjuk;
  // buktinya adalah sidik seluruh transfer yang diperiksa.
  const sidik = "sha256:" + hashBukti([...masuk, ...keluar].map((t) => t.tx).sort());
  for (const i of semua) if (!i.bukti.length) i.bukti = [sidik];
  const ringkas = (t) => ({ tx: t.tx, waktu: t._w.toISOString(), tanggal: tanggal(t._w), jumlah: t.jumlah, aset: t.aset, dari: t.dari, ke: t.ke });
  return {
    jendela_putar_balik_hari: jendelaPutarBalik(data.klaim, p),
    pencairan: cair.map(ringkas),
    jadwal: bayar.jadwal,
    indikasi: semua,
    masuk: masuk.map(ringkas),
    keluar: keluar.map(ringkas),
    jumlah_transfer: { masuk: masuk.length, keluar: keluar.length, total: data.transfer.length },
  };
}

// ---------------------------------------------------------------------------
// 2. Indikasi dari arus bulanan agregat (arus.json)

/** Deret bulanan satu pasangan: dana yang diterima `entitas` dari `lawan`, dan sebaliknya. */
export function aliranPasangan(arus, entitas, lawan) {
  const K = Object.fromEntries(arus.kolom.map((k, i) => [k, i]));
  const peta = new Map();
  for (const b of arus.baris) {
    if (b[K.entitas] !== entitas || b[K.lawan] !== lawan) continue;
    const bulan = b[K.bulan];
    const r = peta.get(bulan) || { bulan, masuk_usd: 0, keluar_usd: 0, masuk_idr: 0, keluar_idr: 0, n: 0, rantai: new Set() };
    r.masuk_usd += b[K.masuk_usd]; r.keluar_usd += b[K.keluar_usd];
    r.masuk_idr += b[K.masuk_idr] || 0; r.keluar_idr += b[K.keluar_idr] || 0;
    r.n += b[K.masuk_n] + b[K.keluar_n]; r.rantai.add(b[K.rantai]);
    peta.set(bulan, r);
  }
  return [...peta.values()].sort((a, b) => a.bulan.localeCompare(b.bulan)).map((r) => ({ ...r, rantai: [...r.rantai].sort() }));
}

const bulanSetelah = (b) => tambahBulan(b + "-01", 1).slice(0, 7);
const usd = (x) => x >= 1e9 ? `US$${fmt(x / 1e9, 2)} miliar` : x >= 1e6 ? `US$${fmt(x / 1e6, 1)} juta` : `US$${fmt(x / 1e3, 0)} ribu`;

/**
 * Indikasi tingkat agregat untuk satu pasangan bursa. Data bulanan tidak bisa
 * membedakan dana nasabah dari dana perusahaan, sehingga keyakinan paling tinggi
 * di sini adalah "sedang", dan hanya untuk pasangan yang terafiliasi.
 */
export function indikasiAgregat(seri, { afiliasi, mulaiAfiliasi = null, peristiwa = [], parameter: p, nama }) {
  const hasil = [];
  const rel = mulaiAfiliasi ? seri.filter((r) => r.bulan >= mulaiAfiliasi.slice(0, 7)) : seri;
  const dasar = afiliasi ? rel : seri;
  const masuk = dasar.reduce((s, r) => s + r.masuk_usd, 0), keluar = dasar.reduce((s, r) => s + r.keluar_usd, 0);
  const total = masuk + keluar;
  const batas = (y) => (afiliasi ? y : "rendah");
  const bukti = (baris) => [hashBukti(baris.map((r) => [r.bulan, Math.round(r.masuk_usd), Math.round(r.keluar_usd), r.n]))];
  if (total >= p.nilai_minimum_usd && dasar.length) {
    const porsi = Math.max(masuk, keluar) / total;
    if (porsi >= p.ambang_searah) {
      const arah = masuk >= keluar ? `diterima ${nama.entitas} dari ${nama.lawan}` : `dikirim ${nama.entitas} ke ${nama.lawan}`;
      hasil.push(ind(UNSUR.substansi, "arus_searah", batas(dasar.length >= p.bulan_minimum ? "sedang" : "rendah"),
        `${fmt(porsi * 100, 0)}% dari ${usd(total)} arus yang terpantau ${arah}, tanpa arus balik yang sebanding selama ${dasar.length} bulan (${dasar[0].bulan} sampai ${dasar[dasar.length - 1].bulan}). Pada pinjaman, pokok dan bunga semestinya mengalir kembali.`,
        bukti(dasar)));
    }
  }
  const peta = new Map(dasar.map((r) => [r.bulan, r]));
  const balik = dasar.filter((r) => {
    if (r.masuk_usd < p.nilai_minimum_bulan_usd) return false;
    const kembali = r.keluar_usd + (peta.get(bulanSetelah(r.bulan))?.keluar_usd || 0);
    return kembali >= p.ambang_putar_balik * r.masuk_usd;
  });
  if (balik.length) {
    hasil.push(ind(UNSUR.tigaM, "putar_balik_bulanan", batas("sedang"),
      `Pada ${balik.length} bulan (${balik.slice(0, 4).map((r) => r.bulan).join(", ")}${balik.length > 4 ? ", dan lainnya" : ""}), sedikitnya ${fmt(p.ambang_putar_balik * 100, 0)}% dana yang diterima dari ${nama.lawan} mengalir kembali ke ${nama.lawan} pada bulan yang sama atau bulan berikutnya.`,
      bukti(balik)));
  }
  const tekanan = [];
  for (const e of peristiwa) {
    const b = e.tanggal.slice(0, 7);
    const r = peta.get(b) || peta.get(bulanSetelah(b));
    if (r && r.masuk_usd >= p.nilai_minimum_bulan_usd) tekanan.push({ e, r });
  }
  if (tekanan.length) {
    hasil.push(ind(UNSUR.dukungan, "arus_saat_tekanan", batas("sedang"),
      `${nama.entitas} menerima dana dari ${nama.lawan} di sekitar ${tekanan.length} peristiwa tekanan pasar: ${tekanan.slice(0, 3).map(({ e, r }) => `${e.nama} (${usd(r.masuk_usd)} pada ${r.bulan})`).join("; ")}.`,
      bukti(tekanan.map((t) => t.r))));
  }
  return { indikasi: hasil, ringkas: { bulan: dasar.length, masuk_usd: masuk, keluar_usd: keluar, awal: dasar[0]?.bulan || null, akhir: dasar[dasar.length - 1]?.bulan || null, transfer: dasar.reduce((s, r) => s + r.n, 0) } };
}

// ---------------------------------------------------------------------------
// 3. Acuan bunga dan potensi koreksi

const RAY = 10n ** 27n;
const DETIK_SETAHUN = 31536000;

/** Data log ReserveDataUpdated Aave v3: lima kata 32 bita, suku bunga dalam ray (1e27). */
export function dekodeLogBunga(dataHex) {
  const h = String(dataHex).replace(/^0x/, "");
  if (h.length < 64 * 5) throw new Error("Data log ReserveDataUpdated terlalu pendek.");
  const kata = (i) => BigInt("0x" + h.slice(i * 64, (i + 1) * 64));
  const pecahan = (x) => Number((x * 1000000n) / RAY) / 1e6;
  return { apr_simpan: pecahan(kata(0)), apr_pinjam: pecahan(kata(2)) };
}

/** APR ke APY dengan pemajemukan per detik, seperti yang ditampilkan antarmuka Aave. */
export const aprKeApy = (apr) => Math.pow(1 + apr / DETIK_SETAHUN, DETIK_SETAHUN) - 1;

const kuantil = (urut, q) => {
  if (!urut.length) return null;
  const pos = (urut.length - 1) * q, bawah = Math.floor(pos), atas = Math.ceil(pos);
  return urut[bawah] + (urut[atas] - urut[bawah]) * (pos - bawah);
};

/** Rentang antarkuartil per tahun dari titik bulanan {bulan, apr_pinjam}. */
export function rentangBunga(titik) {
  const per = new Map();
  for (const t of titik) {
    if (!Number.isFinite(t.apr_pinjam)) continue;
    const th = t.bulan.slice(0, 4);
    if (!per.has(th)) per.set(th, []);
    per.get(th).push(t.apr_pinjam);
  }
  return [...per.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([tahun, v]) => {
    const u = [...v].sort((a, b) => a - b);
    return { tahun, n: u.length, q1: kuantil(u, 0.25), median: kuantil(u, 0.5), q3: kuantil(u, 0.75), min: u[0], maks: u[u.length - 1] };
  });
}

/**
 * Potensi koreksi setahun untuk satu pinjaman dalam tiga cara pandang:
 *   selisih  – pinjaman diakui, bunga diturunkan ke bunga wajar;
 *   efektif  – pinjaman diakui sebesar dana yang benar-benar tinggal, dengan bunga wajar;
 *   modal    – pinjaman didelineasi sebagai modal, seluruh bunga tidak dapat dibebankan.
 * Tarif dan kurs datang dari pemanggil (pinjaman.json atau isian pengguna).
 */
export function potensiKoreksi({ pokok_usd, bunga_dibebankan, bunga_wajar, porsi_kembali = 0, kurs, tarif_badan, tarif_pph26_bunga, tarif_pph26_dividen }) {
  for (const [n, v] of Object.entries({ pokok_usd, bunga_dibebankan, bunga_wajar, kurs, tarif_badan })) {
    if (!Number.isFinite(v) || v < 0) throw new Error(`Isian "${n}" belum benar.`);
  }
  const bebanRp = pokok_usd * bunga_dibebankan * kurs;
  const wajarPenuh = pokok_usd * bunga_wajar * kurs;
  const wajarEfektif = pokok_usd * (1 - Math.min(1, Math.max(0, porsi_kembali))) * bunga_wajar * kurs;
  const baris = (id, nama, koreksi) => ({ id, nama, koreksi_rp: Math.max(0, koreksi), pph_badan_rp: Math.max(0, koreksi) * tarif_badan });
  const hasil = {
    beban_bunga_rp: bebanRp,
    skenario: [
      baris("selisih", "Bunga diturunkan ke bunga wajar", bebanRp - wajarPenuh),
      baris("efektif", "Pinjaman diakui sebesar dana yang tinggal", bebanRp - wajarEfektif),
      baris("modal", "Pinjaman didelineasi sebagai modal", bebanRp),
    ],
  };
  if (Number.isFinite(tarif_pph26_bunga) && Number.isFinite(tarif_pph26_dividen)) {
    hasil.pph26_bunga_rp = bebanRp * tarif_pph26_bunga;
    hasil.selisih_pph26_bila_dividen_rp = bebanRp * (tarif_pph26_dividen - tarif_pph26_bunga);
  }
  return hasil;
}

/** Bunga yang semestinya diterima bila entitas Indonesia meminjamkan aset tanpa imbalan. */
export function bungaTakDipungut({ jumlah_aset, harga_usd, imbal_wajar, kurs, tarif_badan }) {
  const rp = jumlah_aset * imbal_wajar * harga_usd * kurs;
  return { penghasilan_rp: rp, pph_badan_rp: rp * tarif_badan };
}

/** Selisih nilai pada pinjaman berdenominasi aset kripto ketika harga berubah antara pencairan dan pelunasan. */
export function risikoHarga({ jumlah_aset, harga_cair_usd, harga_lunas_usd, kurs, tarif_badan }) {
  const rp = jumlah_aset * (harga_lunas_usd - harga_cair_usd) * kurs;
  return { selisih_rp: rp, pph_badan_rp: Math.max(0, rp) * tarif_badan };
}
