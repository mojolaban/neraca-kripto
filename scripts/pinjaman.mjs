// Tarik data publik untuk halaman Uji pinjaman afiliasi (Etherscan API V2, chain Ethereum):
//   1. bunga pinjam variabel Aave v3 per awal bulan, dari log ReserveDataUpdated;
//   2. transfer ETH antara alamat berlabel Bitget dan Bybit pada Februari 2025.
// Keluaran: web/data/pinjaman/bunga.json dan web/data/pinjaman/kasus.json.
// Hanya alamat layanan berlabel yang terbit; alamat tanpa label dibuang.

import { join } from "node:path";
import { KONF, TERBIT, baca, tulis, log } from "./umum.mjs";
import { etherscan, buatPembatas } from "../web/js/inti/sumber.js";
import { dekodeLogBunga, aprKeApy } from "../web/js/inti/pinjaman.js";

const K = baca(join(KONF, "pinjaman.json"));
const kunci = process.env.ETHERSCAN_API_KEY;
if (!kunci) { log("ETHERSCAN_API_KEY tidak tersedia; data pinjaman tidak diperbarui."); process.exit(0); }
const es = etherscan({ kunci, pembatas: buatPembatas({ qps: 3, nama: "etherscan" }) });
const detik = (iso) => Math.floor(Date.parse(iso) / 1000);
const topicAlamat = (a) => "0x" + a.replace(/^0x/, "").toLowerCase().padStart(64, "0");

async function bunga() {
  const B = K.bunga, jalur = join(TERBIT, "pinjaman", "bunga.json");
  const lama = baca(jalur, { seri: {} });
  const seri = lama.seri || {};
  const kini = new Date();
  const bulan = [];
  for (let d = new Date(B.mulai + "-01T00:00:00Z"); d <= kini; d.setUTCMonth(d.getUTCMonth() + 1)) bulan.push(d.toISOString().slice(0, 7));
  const blok = {};
  let gagal = 0;
  for (const a of B.aset) {
    const s = (seri[a.simbol] ||= {});
    for (const b of bulan) {
      if (s[b]) continue;
      try {
        blok[b] ??= await es.blokPadaWaktu(B.chainid, detik(b + "-01T00:00:00Z"));
        let logs = [];
        for (let k = 1; k <= 3 && !logs.length; k++) {
          logs = await es.logs(B.chainid, { alamat: B.pool, dari: blok[b], sampai: blok[b] + B.rentang_blok * k * k, topic0: B.topic_reserve_data_updated, topic1: topicAlamat(a.alamat), batas: 1 });
        }
        if (!logs.length) { log(`bunga ${a.simbol} ${b}: tidak ada log`); continue; }
        const l = logs[0], r = dekodeLogBunga(l.data);
        s[b] = { apr_pinjam: r.apr_pinjam, apr_simpan: r.apr_simpan, blok: Number(l.blockNumber), tx: l.transactionHash, waktu: new Date(Number(l.timeStamp) * 1000).toISOString() };
      } catch (e) { gagal++; log(`bunga ${a.simbol} ${b} gagal:`, e.message); if (gagal > 8) break; }
    }
    // Titik terkini: log terakhir dalam ±1 jam.
    try {
      const akhir = await es.blokPadaWaktu(B.chainid, Math.floor(Date.now() / 1000) - 60);
      const logs = await es.logs(B.chainid, { alamat: B.pool, dari: akhir - 300, sampai: akhir, topic0: B.topic_reserve_data_updated, topic1: topicAlamat(a.alamat), batas: 1000 });
      if (logs.length) {
        const l = logs[logs.length - 1], r = dekodeLogBunga(l.data);
        s.terkini = { apr_pinjam: r.apr_pinjam, apr_simpan: r.apr_simpan, apy_pinjam: aprKeApy(r.apr_pinjam), blok: Number(l.blockNumber), tx: l.transactionHash, waktu: new Date(Number(l.timeStamp) * 1000).toISOString() };
      }
    } catch (e) { log(`bunga terkini ${a.simbol} gagal:`, e.message); }
    log(`bunga ${a.simbol}: ${Object.keys(s).length} titik`);
  }
  tulis(jalur, { versi: 1, dibuat: new Date().toISOString(), sumber: `${B.protokol}; log ReserveDataUpdated pada kontrak ${B.pool} lewat Etherscan API V2`, satuan: "APR sebagai pecahan (0,05 = 5% setahun); satu titik per awal bulan (UTC)", seri });
}

async function semua(metode, alamat, dari, sampaiDetik) {
  const hasil = new Map();
  let mulai = dari;
  for (let hal = 0; hal < 40; hal++) {
    const baris = await es[metode](1, alamat, mulai);
    for (const t of baris) hasil.set(`${t.hash || t.transactionHash}:${t.traceId || ""}`, t);
    const akhir = baris[baris.length - 1];
    if (baris.length < 10000 || Number(akhir.timeStamp) > sampaiDetik) break;
    const lanjut = Number(akhir.blockNumber);
    mulai = lanjut === mulai ? lanjut + 1 : lanjut;
  }
  return [...hasil.values()].filter((t) => Number(t.timeStamp) <= sampaiDetik);
}

async function kasus() {
  const C = K.kasus, jalur = join(TERBIT, "pinjaman", "kasus.json");
  const label = baca(join(TERBIT, "label", "alamat.json"), { label: [] }).label;
  const entitasAlamat = new Map();
  for (const l of label) if (["ethereum", "evm"].includes(l.rantai) && [C.pemberi.entitas, C.peminjam.entitas].includes(l.entitas)) entitasAlamat.set(l.alamat.toLowerCase(), l);
  entitasAlamat.set(C.pemberi.alamat, { entitas: C.pemberi.entitas, nama: C.pemberi.label, keyakinan: "sedang", sumber: "eth-labels" });
  const dari = await es.blokPadaWaktu(1, detik(C.jendela.mulai + "T00:00:00Z"));
  const sampai = detik(C.jendela.akhir + "T23:59:59Z");
  const besar = (t) => Number(BigInt(t.value) / 10n ** 12n) / 1e6 >= C.nilai_minimum && t.isError !== "1";
  const ambil = async (alamat) => [...await semua("txlist", alamat, dari, sampai), ...await semua("internal", alamat, dari, sampai)].filter(besar);
  const mentah = await ambil(C.pemberi.alamat);
  for (const x of C.pemberi.alamat_lain || []) mentah.push(...await ambil(x));
  const lawan = new Set();
  for (const t of mentah) for (const a of [t.from, t.to]) if (entitasAlamat.get(a?.toLowerCase())?.entitas === C.peminjam.entitas) lawan.add(a.toLowerCase());
  // Pencairan dapat berangkat dari alamat Bitget lain; telusuri dari sisi alamat Bybit yang terlibat.
  for (const a of [...lawan].slice(0, 3)) mentah.push(...await ambil(a));
  // Diagnosa di log workflow: transfer terbesar dan label lawannya.
  for (const t of [...mentah].sort((x, y) => (BigInt(y.value) > BigInt(x.value) ? 1 : -1)).slice(0, 12)) {
    const nm = (a) => entitasAlamat.get(a?.toLowerCase())?.nama || "tanpa-label";
    console.log(`::notice::${new Date(Number(t.timeStamp) * 1000).toISOString()} ${Number(BigInt(t.value) / 10n ** 15n) / 1000} ETH ${t.from} (${nm(t.from)}) -> ${t.to} (${nm(t.to)}) ${t.hash || t.transactionHash}`);
  }
  console.log(`::notice::transfer besar ${mentah.length}; label bybit/bitget ${entitasAlamat.size}`);
  const terlihat = new Set(), transfer = [], atribusi = new Map();
  for (const t of mentah) {
    const d = entitasAlamat.get(t.from?.toLowerCase()), k = entitasAlamat.get(t.to?.toLowerCase());
    if (!d || !k || d.entitas === k.entitas) continue;
    const id = `${t.hash || t.transactionHash}:${t.traceId || ""}`;
    if (terlihat.has(id)) continue;
    terlihat.add(id);
    transfer.push({ tx: t.hash || t.transactionHash, blok: Number(t.blockNumber), waktu: new Date(Number(t.timeStamp) * 1000).toISOString(), dari: t.from.toLowerCase(), ke: t.to.toLowerCase(), aset: C.aset, jumlah: Number(BigInt(t.value) / 10n ** 12n) / 1e6 });
    for (const [a, l] of [[t.from, d], [t.to, k]]) atribusi.set(a.toLowerCase(), { alamat: a.toLowerCase(), entitas: l.entitas, label: l.nama, peran: l.entitas === C.pemberi.entitas ? "pemberi" : "peminjam", tingkat: "mungkin", sumber: l.sumber });
  }
  transfer.sort((a, b) => a.waktu.localeCompare(b.waktu));
  log(`kasus ${C.id}: ${transfer.length} transfer antara alamat berlabel`);
  if (!transfer.length && baca(jalur, null)?.transfer?.length) { log("kasus: hasil kosong, berkas lama dipertahankan"); return; }
  tulis(jalur, { versi: 1, dibuat: new Date().toISOString(), id: C.id, sumber: "Etherscan API V2 (txlist dan txlistinternal), disaring ke transfer antara alamat layanan berlabel", klaim: C.klaim, atribusi: [...atribusi.values()], transfer });
}

for (const [nama, f] of [["bunga", bunga], ["kasus", kasus]]) {
  try { await f(); } catch (e) { log(`${nama} gagal:`, e.message); process.exitCode = 1; }
}
