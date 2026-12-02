// Bangun registri label alamat dari sumber terbuka.
// Keluaran: web/data/label/alamat.json (diterbitkan; semuanya alamat layanan berlabel publik).
//
// Pemakaian:
//   node scripts/label.mjs                       # unduh dari GitHub dan Binance
//   node scripts/label.mjs --lokal=/path/src     # pakai salinan lokal eth-labels dan DefiLlama-Adapters

import { join } from "node:path";
import { readFileSync, existsSync } from "node:fs";
import { konfigurasi, baca, tulis, log, ambilTeks, argumen, TERBIT, KONF } from "./umum.mjs";
import { bacaCsv, buatPencocok, dariEthLabels, dariDefiLlama, bacaBukuBitcoin, dariPorBinance, dariManual, gabung } from "../web/js/inti/label.js";

const arg = argumen();
const lokal = typeof arg.lokal === "string" ? arg.lokal : null;
const ETH_LABELS = "https://raw.githubusercontent.com/dawsbot/eth-labels/v1/data/csv/accounts.csv";
const DL = "https://raw.githubusercontent.com/DefiLlama/DefiLlama-Adapters/main/";
const POR_BINANCE = "https://www.binance.com/bapi/apex/v1/public/apex/market/por/address";

async function dlTeks(jalur) {
  return ambilTeks(DL + jalur, lokal ? join(lokal, "dla", jalur) : null);
}

async function main() {
  const { entitas } = konfigurasi();
  const cocok = buatPencocok(entitas);
  const hasil = [];
  const laporan = {};

  try {
    const csv = await ambilTeks(ETH_LABELS, lokal ? join(lokal, "eth-labels/data/csv/accounts.csv") : null);
    const l = dariEthLabels(bacaCsv(csv), cocok);
    hasil.push(l); laporan["eth-labels"] = l.length;
  } catch (e) { log("eth-labels gagal:", e.message); laporan["eth-labels"] = `gagal: ${e.message}`; }

  let buku = {};
  try {
    const indeksBuku = await dlTeks("projects/helper/bitcoin-book/index.js");
    buku = bacaBukuBitcoin(indeksBuku);
    // entri yang dirujuk ke berkas terpisah: ["okex", "./okex.js"]
    for (const m of indeksBuku.matchAll(/\[\s*["']([a-zA-Z0-9_]+)["']\s*,\s*["']\.\/([a-zA-Z0-9_-]+\.js)["']\s*\]/g)) {
      if (buku[m[1]]?.length) continue;
      try {
        const teks = await dlTeks("projects/helper/bitcoin-book/" + m[2]);
        buku[m[1]] = [...teks.matchAll(/["']([13bc][a-zA-HJ-NP-Z0-9]{25,62})["']/g)].map((x) => x[1]);
      } catch { /* lewati */ }
    }
  } catch (e) { log("buku bitcoin gagal:", e.message); }

  for (const e of entitas.entitas) {
    for (const jalur of e.defillama || []) {
      try {
        const l = dariDefiLlama(await dlTeks(jalur), e.id, buku);
        hasil.push(l); laporan[`defillama:${e.id}`] = l.length;
      } catch (err) { laporan[`defillama:${e.id}`] = `gagal: ${err.message}`; }
    }
    if (e.bitcoin_book && buku[e.bitcoin_book] && !(e.defillama || []).length) {
      hasil.push(buku[e.bitcoin_book].map((a) => ({ rantai: "bitcoin", alamat: a, entitas: e.id, nama: e.id, sumber: "defillama", keyakinan: "tinggi" })));
    }
  }

  try {
    const r = await fetch(POR_BINANCE, { headers: { "user-agent": "neraca-kripto/1.0" } });
    if (!r.ok) throw new Error(String(r.status));
    const l = dariPorBinance(await r.json());
    hasil.push(l); laporan["binance-por"] = l.length;
  } catch (e) { log("PoR Binance gagal:", e.message); laporan["binance-por"] = `gagal: ${e.message}`; }

  const manualJalur = join(KONF, "alamat-manual.csv");
  if (existsSync(manualJalur)) {
    const l = dariManual(bacaCsv(readFileSync(manualJalur, "utf8")));
    hasil.push(l); laporan.manual = l.length;
  }

  let semua = gabung(...hasil);
  // Pengaman: bila satu sumber gagal sehingga jumlah label turun tajam, gabungkan label terbit sebelumnya.
  const lama = baca(join(TERBIT, "label", "alamat.json"), null);
  if (lama?.jumlah && semua.length < lama.jumlah * 0.8) {
    log(`label: hanya ${semua.length} dari ${lama.jumlah} sebelumnya; label lama dipertahankan.`);
    semua = gabung(lama.label, ...hasil);
    laporan.dipertahankan_dari = lama.dibuat;
  }
  const perEntitas = {};
  for (const l of semua) {
    const k = l.entitas || `protokol:${l.protokol}`;
    (perEntitas[k] ||= {})[l.rantai] = ((perEntitas[k] ||= {})[l.rantai] || 0) + 1;
  }
  tulis(join(TERBIT, "label", "alamat.json"), { dibuat: new Date().toISOString(), sumber: laporan, jumlah: semua.length, per_entitas: perEntitas, label: semua }, { rapi: false });
  log(`label: ${semua.length} alamat`, JSON.stringify(laporan));
}

main().catch((e) => { console.error(e); process.exit(1); });
