// Tarik harga harian (DeFiLlama) dan kurs IDR/USD (Frankfurter, ECB) secara bertahap.
// Keluaran: web/data/harga/harga.json dan web/data/harga/kurs.json (data publik).

import { join } from "node:path";
import { konfigurasi, baca, tulis, log, laporTahap, PERINGATAN, CACHE, TERBIT } from "./umum.mjs";
import { defillama, frankfurter, buatPembatas } from "../web/js/inti/sumber.js";
import { kunciHarga } from "../web/js/inti/nilai.js";

const MULAI = "2014-01-01";
const HARI = 864e5;
const tgl = (ms) => new Date(ms).toISOString().slice(0, 10);

async function main() {
  const mulai = Date.now(), dariPeringatan = PERINGATAN.length;
  const tambah = {};
  const { aset } = konfigurasi();
  const jalurH = join(TERBIT, "harga", "harga.json");
  const jalurK = join(TERBIT, "harga", "kurs.json");
  const harga = baca(jalurH, { diperbarui: null, seri: {} });
  const kurs = baca(jalurK, { diperbarui: null, sumber: "Frankfurter (ECB)", seri: {} });
  const pbDl = buatPembatas({ qps: 2, nama: "defillama" }), pbFr = buatPembatas({ qps: 1, nama: "frankfurter" });
  const dl = defillama({ pembatas: pbDl });
  const kini = Date.now();

  for (const koin of kunciHarga(aset)) {
    const seri = (harga.seri[koin] ||= {});
    const terakhir = Object.keys(seri).sort().pop();
    let mulai = terakhir ? Date.parse(terakhir) + HARI : Date.parse(MULAI);
    let baru = 0;
    while (mulai < kini - HARI / 2) {
      const span = Math.min(365, Math.ceil((kini - mulai) / HARI));
      try {
        const p = await dl.chart(koin, Math.floor(mulai / 1000), span);
        for (const x of p) seri[tgl(x.timestamp * 1000)] = x.price;
        baru += p.length;
      } catch (e) { log(`harga ${koin} gagal:`, e.message); break; }
      mulai += span * HARI;
    }
    log(`harga ${koin}: +${baru} titik, total ${Object.keys(seri).length}`);
    tambah[koin] = baru;
  }
  harga.diperbarui = new Date().toISOString();
  tulis(jalurH, harga);

  const terakhirK = Object.keys(kurs.seri).sort().pop();
  const dariK = terakhirK ? tgl(Date.parse(terakhirK) + HARI) : MULAI;
  if (dariK <= tgl(kini)) {
    try {
      const fr = frankfurter({ pembatas: pbFr });
      const k = await fr.idrPerUsd(dariK, tgl(kini));
      Object.assign(kurs.seri, k);
      log(`kurs: +${Object.keys(k).length} hari`);
      tambah.kurs_idr = Object.keys(k).length;
    } catch (e) { log("kurs gagal:", e.message); }
  }
  kurs.diperbarui = new Date().toISOString();
  tulis(jalurK, kurs);
  laporTahap(CACHE, "harga", { mulai, dariPeringatan, pb: { defillama: pbDl, frankfurter: pbFr }, hasil: { titik_baru: tambah, kurs_terakhir: Object.keys(kurs.seri).sort().pop() || null } });
}

main().catch((e) => { console.error(e); process.exit(1); });
