// Bangun registri label alamat dari sumber terbuka.
// Keluaran: web/data/label/alamat.json (diterbitkan; semuanya alamat layanan berlabel publik).
//
// Pemakaian:
//   node scripts/label.mjs                       # unduh dari GitHub dan Binance
//   node scripts/label.mjs --lokal=/path/src     # pakai salinan lokal eth-labels dan DefiLlama-Adapters

import { join } from "node:path";
import { readFileSync, existsSync } from "node:fs";
import { konfigurasi, baca, tulis, log, ambilTeks, argumen, laporTahap, PERINGATAN, CACHE, TERBIT, KONF } from "./umum.mjs";
import { bacaCsv, buatPencocok, dariEthLabels, dariDefiLlama, bacaBukuBitcoin, dariPorBinance, dariManual, gabung, dariEtherscanLabels, dariDaftarSanksi, dariDarklist, dariCmcAssets, dariSpellbook, pilihContoh } from "../web/js/inti/label.js";

const arg = argumen();
const lokal = typeof arg.lokal === "string" ? arg.lokal : null;
const ETH_LABELS = "https://raw.githubusercontent.com/dawsbot/eth-labels/v1/data/csv/accounts.csv";
const DL = "https://raw.githubusercontent.com/DefiLlama/DefiLlama-Adapters/main/";
const POR_BINANCE = "https://www.binance.com/bapi/apex/v1/public/apex/market/por/address";
const ES_LABELS = "https://raw.githubusercontent.com/brianleect/etherscan-labels/main/data/";
const OFAC = "https://raw.githubusercontent.com/0xB10C/ofac-sanctioned-digital-currency-addresses/lists/";
const DARKLIST = "https://raw.githubusercontent.com/MyEtherWallet/ethereum-lists/master/src/addresses/addresses-darklist.json";

async function dlTeks(jalur) {
  return ambilTeks(DL + jalur, lokal ? join(lokal, "dla", jalur) : null);
}

async function main() {
  const mulai = Date.now(), dariPeringatan = PERINGATAN.length;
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

  // etherscan-labels: snapshot label Etherscan, Polygonscan, Arbiscan
  for (const [folder, rantai] of [["etherscan", "ethereum"], ["polygonscan", "polygon"], ["arbiscan", "arbitrum"], ["optimism", "optimism"]]) {
    try {
      const teks = await ambilTeks(`${ES_LABELS}${folder}/combined/combinedAccountLabels.json`, lokal ? join(lokal, "etherscan-labels/data", folder, "combined/combinedAccountLabels.json") : null);
      const l = dariEtherscanLabels(JSON.parse(teks), rantai, cocok);
      hasil.push(l); laporan[`etherscan-labels:${rantai}`] = l.length;
    } catch (e) { laporan[`etherscan-labels:${rantai}`] = `gagal: ${e.message}`; }
  }

  // OSINT risiko: daftar sanksi OFAC SDN dan darklist phishing
  for (const [berkas, opsi] of [["sanctioned_addresses_ETH.txt", {}], ["sanctioned_addresses_USDT.txt", {}], ["sanctioned_addresses_USDC.txt", {}], ["sanctioned_addresses_TRX.txt", {}], ["sanctioned_addresses_XBT.txt", { bitcoin: true }]]) {
    try {
      const l = dariDaftarSanksi(await ambilTeks(OFAC + berkas), opsi);
      hasil.push(l); laporan[`ofac:${berkas.replace(/^sanctioned_addresses_|\.txt$/g, "")}`] = l.length;
    } catch (e) { laporan[`ofac:${berkas}`] = `gagal: ${e.message}`; }
  }
  try {
    const l = dariDarklist(JSON.parse(await ambilTeks(DARKLIST)));
    hasil.push(l); laporan["mew-darklist"] = l.length;
  } catch (e) { laporan["mew-darklist"] = `gagal: ${e.message}`; }

  // Proof of Reserves yang dilaporkan exchange ke CoinMarketCap. Butuh kunci gratis paket Basic (CMC_API_KEY).
  if (process.env.CMC_API_KEY) {
    const h = { "X-CMC_PRO_API_KEY": process.env.CMC_API_KEY, accept: "application/json" };
    try {
      const peta = await (await fetch("https://pro-api.coinmarketcap.com/v1/exchange/map?listing_status=active,inactive,untracked&limit=5000", { headers: h })).json();
      const idSlug = new Map((peta.data || []).map((x) => [x.slug, x.id]));
      for (const e of entitas.entitas.filter((x) => x.cmc)) {
        const id = idSlug.get(e.cmc);
        if (!id) { laporan[`cmc:${e.id}`] = "slug tidak ditemukan"; continue; }
        try {
          const r = await fetch(`https://pro-api.coinmarketcap.com/v1/exchange/assets?id=${id}`, { headers: h });
          if (!r.ok) throw new Error(String(r.status));
          const l = dariCmcAssets(await r.json(), e.id);
          hasil.push(l); laporan[`cmc:${e.id}`] = l.length;
        } catch (err) { laporan[`cmc:${e.id}`] = `gagal: ${err.message}`; }
        await new Promise((r) => setTimeout(r, 2200)); // paket Basic: paling banyak 30 panggilan per menit
      }
    } catch (e) { laporan.cmc = `gagal: ${e.message}`; }
  } else laporan.cmc = "tanpa kunci";

  // Dune Spellbook berlisensi BSL 1.1 yang melarang pemakaian untuk platform data publik sampai berubah
  // menjadi GPL pada tanggal perubahan lisensinya. Sumber ini baru aktif sejak tanggal itu.
  const mulaiSpellbook = konfigurasi().parameter?.sumber_label?.spellbook_mulai;
  if (mulaiSpellbook && new Date() >= new Date(mulaiSpellbook)) {
    const SB = "https://raw.githubusercontent.com/duneanalytics/spellbook/main/dbt_subprojects/hourly_spellbook/models/_sector/cex/addresses/chains/";
    for (const [berkas, rantai] of [["cex_evms_addresses.sql", "evm"], ["bitcoin/cex_bitcoin_addresses.sql", "bitcoin"], ["tron/cex_tron_addresses.sql", "tron"]]) {
      try { const l = dariSpellbook(await ambilTeks(SB + berkas), rantai, cocok); hasil.push(l); laporan[`spellbook:${rantai}`] = l.length; }
      catch (e) { laporan[`spellbook:${rantai}`] = `gagal: ${e.message}`; }
    }
  } else laporan.spellbook = `menunggu perubahan lisensi (${mulaiSpellbook || "?"})`;

  const manualJalur = join(KONF, "alamat-manual.csv");
  if (existsSync(manualJalur)) {
    const l = dariManual(bacaCsv(readFileSync(manualJalur, "utf8")));
    hasil.push(l); laporan.manual = l.length;
  }

  // Label turunan heuristik on-chain dari jalan sebelumnya (scripts/perluas.mjs) dipertahankan.
  const turunan = baca(join(TERBIT, "label", "turunan.json"), { label: [] }).label || [];
  if (turunan.length) { hasil.push(turunan); laporan.turunan = turunan.length; }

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
  // Ringkasan kecil untuk halaman web (alamat.json berukuran beberapa megabita).
  // Contoh alamat layanan (hot wallet exchange lokal) untuk dicoba di halaman Cek Wallet.
  tulis(join(TERBIT, "label", "ringkas.json"), { dibuat: new Date().toISOString(), sumber: laporan, jumlah: semua.length, per_entitas: perEntitas, contoh: pilihContoh(semua, entitas) }, { rapi: false });
  log(`label: ${semua.length} alamat`, JSON.stringify(laporan));
  laporTahap(CACHE, "label", { mulai, dariPeringatan, hasil: { jumlah: semua.length, sumber: laporan } });
}

main().catch((e) => { console.error(e); process.exit(1); });
