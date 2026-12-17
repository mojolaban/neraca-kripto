// Registri label alamat dari sumber terbuka:
// - eth-labels (dawsbot/eth-labels): CSV address,chainId,label,nameTag
// - adaptor CEX DefiLlama: berkas JS berisi daftar `owners` per chain
// - buku alamat bitcoin DefiLlama (projects/helper/bitcoin-book/index.js)
// - Proof of Reserves Binance (daftar alamat per jaringan)
// - daftar manual (CSV) yang memuat dasar atribusi
// Setiap label menyimpan sumber dan tingkat keyakinan.

import { normal, kunci } from "./kode.js";

export const RANTAI_EVM = { 1: "ethereum", 137: "polygon", 42161: "arbitrum", 8453: "base", 10: "optimism", 56: "bsc", 43114: "avalanche" };
export const DIDUKUNG = new Set(["ethereum", "polygon", "arbitrum", "base", "optimism", "bsc", "avalanche", "tron", "solana", "bitcoin", "litecoin", "stellar", "xrpl", "algorand", "cardano", "evm"]);

/** Pola alamat chain non-EVM yang ditarik lewat rantailain.js; label berformat salah dibuang saat digabung. */
export const POLA_ALAMAT = {
  litecoin: /^(ltc1[02-9ac-hj-np-z]{11,71}|[LM3][1-9A-HJ-NP-Za-km-z]{25,34})$/,
  stellar: /^G[A-Z2-7]{55}$/,
  xrpl: /^r[1-9A-HJ-NP-Za-km-z]{24,34}$/,
  algorand: /^[A-Z2-7]{58}$/,
  cardano: /^(addr1[02-9ac-hj-np-z]{50,}|Ddz[1-9A-HJ-NP-Za-km-z]{50,}|Ae2[1-9A-HJ-NP-Za-km-z]{40,})$/,
};
// "evm" = alamat berlabel pada chain EVM yang tidak ditarik (mis. BNB Chain, Base, World Chain).
// Alamat EOA bursa umumnya sama di semua chain EVM, sehingga dipakai sebagai label
// berkeyakinan rendah di chain EVM yang ditarik.

/** Baca CSV sederhana dengan tanda kutip ganda. */
export function bacaCsv(teks) {
  const baris = [];
  let sel = "", rek = [], kutip = false;
  const s = String(teks).replace(/^﻿/, "");
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (kutip) {
      if (c === '"' && s[i + 1] === '"') { sel += '"'; i++; }
      else if (c === '"') kutip = false;
      else sel += c;
    } else if (c === '"') kutip = true;
    else if (c === ",") { rek.push(sel); sel = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && s[i + 1] === "\n") i++;
      rek.push(sel); sel = "";
      if (rek.some((x) => x !== "")) baris.push(rek);
      rek = [];
    } else sel += c;
  }
  rek.push(sel);
  if (rek.some((x) => x !== "")) baris.push(rek);
  const [kepala, ...isi] = baris;
  return isi.map((r) => Object.fromEntries(kepala.map((k, i) => [k.trim(), (r[i] ?? "").trim()])));
}

/** Cocokkan teks label dengan entitas atau kategori protokol yang terdaftar. */
export function buatPencocok(konfigurasi) {
  const ent = konfigurasi.entitas.map((e) => ({ e, re: e.pola.map((p) => new RegExp(p, "i")) }));
  const pro = (konfigurasi.kategori_protokol || []).map((k) => ({ k, re: k.pola.map((p) => new RegExp(p, "i")) }));
  return (teks) => {
    const t = String(teks || "").trim();
    for (const { e, re } of ent) if (re.some((r) => r.test(t))) return { entitas: e.id };
    for (const { k, re } of pro) if (re.some((r) => r.test(t))) return { protokol: k.id };
    return null;
  };
}

/** eth-labels: ambil baris yang namanya cocok dengan entitas/protokol pada chain yang didukung. */
export function dariEthLabels(baris, cocok) {
  const out = [];
  for (const r of baris) {
    const rantai = RANTAI_EVM[r.chainId] || (/^\d+$/.test(r.chainId) && /^0x[0-9a-fA-F]{40}$/.test(r.address) ? "evm" : null);
    if (!rantai) continue;
    const m = cocok(r.nameTag) || cocok(r.label);
    if (!m) continue;
    out.push({ rantai, alamat: normal(r.address), ...m, nama: r.nameTag || r.label, sumber: rantai === "evm" ? `eth-labels (chainId ${r.chainId})` : "eth-labels", keyakinan: rantai === "evm" ? "rendah" : "sedang" });
  }
  return out;
}

const NAMA_RANTAI_DL = { ethereum: "ethereum", polygon: "polygon", arbitrum: "arbitrum", base: "base", optimism: "optimism", op: "optimism", bsc: "bsc", avax: "avalanche", tron: "tron", solana: "solana", bitcoin: "bitcoin", litecoin: "litecoin", stellar: "stellar", ripple: "xrpl", xrpl: "xrpl", algorand: "algorand", cardano: "cardano" };

/**
 * Ekstrak `owners` per chain dari teks adaptor DefiLlama tanpa menjalankannya.
 * Mendukung bentuk `chain: { owners: [ "..." ] }` dan `chain: { owners: bitcoinAddressBook.x }`.
 */
export function dariDefiLlama(teks, entitasId, bukuBitcoin = {}) {
  const out = [];
  const re = /(?:^|[\s,{])["']?([a-z_0-9]+)["']?\s*:\s*\{\s*(?:[^{}]*?\b)?owners\s*:\s*(\[[\s\S]*?\]|bitcoinAddressBook\.([a-zA-Z0-9_]+))/g;
  let m;
  while ((m = re.exec(teks))) {
    const rantai = NAMA_RANTAI_DL[m[1]];
    if (!rantai) continue;
    const alamat = m[3] ? bukuBitcoin[m[3]] || [] : [...m[2].matchAll(/["']([^"']{20,})["']/g)].map((x) => x[1]);
    for (const a of alamat) out.push({ rantai, alamat: normal(a), entitas: entitasId, nama: entitasId, sumber: "defillama", keyakinan: "tinggi" });
  }
  // bentuk singkat: bitcoin: 'indodax'
  const b = teks.match(/\bbitcoin\s*:\s*['"]([a-zA-Z0-9_]+)['"]/);
  if (b && bukuBitcoin[b[1]]) for (const a of bukuBitcoin[b[1]]) out.push({ rantai: "bitcoin", alamat: a, entitas: entitasId, nama: entitasId, sumber: "defillama", keyakinan: "tinggi" });
  return out;
}

/** Buku alamat bitcoin DefiLlama: `nama: [ "bc1...", ... ],` */
export function bacaBukuBitcoin(teks) {
  const buku = {};
  for (const m of teks.matchAll(/^\s*["']?([a-zA-Z0-9_]+)["']?\s*:\s*\[([\s\S]*?)\]/gm)) {
    buku[m[1]] = [...m[2].matchAll(/["']([13bc][a-zA-HJ-NP-Z0-9]{25,62})["']/g)].map((x) => x[1]);
  }
  return buku;
}

const JARINGAN_BINANCE = { ETH: "ethereum", ERC20: "ethereum", MATIC: "polygon", POLYGON: "polygon", ARBITRUM: "arbitrum", ARB: "arbitrum", BASE: "base", OPTIMISM: "optimism", OP: "optimism", BSC: "bsc", BEP20: "bsc", BNB: "bsc", SOL: "solana", SOLANA: "solana", AVAXC: "avalanche", AVAX: "avalanche", TRX: "tron", TRON: "tron", BTC: "bitcoin", LTC: "litecoin", XLM: "stellar", XRP: "xrpl", ALGO: "algorand", ADA: "cardano" };

/** Proof of Reserves Binance: data[].{network, address} atau bentuk serupa. */
export function dariPorBinance(json) {
  const daftar = Array.isArray(json?.data) ? json.data : Array.isArray(json) ? json : [];
  const out = [];
  for (const d of daftar) {
    const rantai = JARINGAN_BINANCE[String(d.network || d.chain || "").toUpperCase()];
    const alamat = d.address || d.walletAddress;
    // Jaringan "BNB" juga dipakai untuk alamat BNB Beacon Chain (bnb1...), yang bukan alamat BNB Smart Chain.
    if ((rantai === "bsc" || rantai === "avalanche") && !/^0x[0-9a-fA-F]{40}$/.test(String(alamat || ""))) continue;
    if (rantai === "solana" && !/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(String(alamat || ""))) continue;
    if (POLA_ALAMAT[rantai] && !POLA_ALAMAT[rantai].test(String(alamat || ""))) continue;
    if (rantai && alamat) out.push({ rantai, alamat: normal(alamat), entitas: "binance", nama: "Binance PoR", sumber: "binance-por", keyakinan: "tinggi" });
  }
  return out;
}

/** CSV manual: chain,alamat,entitas,peran,dasar,tanggal_cek */
export function dariManual(baris) {
  // entitas "protokol:<id>" menandai alamat protokol atau risiko (misalnya peretas), bukan entitas exchange
  return baris.filter((r) => DIDUKUNG.has(r.rantai) && r.alamat && r.entitas).map((r) => {
    const protokol = r.entitas.startsWith("protokol:") ? r.entitas.slice(9) : null;
    return {
      rantai: r.rantai, alamat: normal(r.alamat), ...(protokol ? { protokol } : { entitas: r.entitas }), nama: r.peran || r.entitas,
      sumber: "manual", keyakinan: r.keyakinan || "tinggi", dasar: r.dasar, tanggal_cek: r.tanggal_cek,
    };
  });
}

const URUT_KEYAKINAN = { tinggi: 3, sedang: 2, rendah: 1 };

/** Gabungkan label; bila bentrok pilih keyakinan tertinggi lalu sumber manual. */
export function gabung(...kumpulan) {
  const peta = new Map();
  for (const l of kumpulan.flat()) {
    if (!DIDUKUNG.has(l.rantai) || !l.alamat) continue;
    if (POLA_ALAMAT[l.rantai] && !POLA_ALAMAT[l.rantai].test(l.alamat)) continue;
    const k = kunci(l.rantai, l.alamat);
    const lama = peta.get(k);
    const skor = (x) => (URUT_KEYAKINAN[x.keyakinan] || 0) * 10 + (x.sumber === "manual" ? 5 : 0) + (x.entitas ? 1 : 0);
    if (!lama || skor(l) > skor(lama)) peta.set(k, { ...l, sumber_lain: lama ? [...new Set([...(lama.sumber_lain || []), lama.sumber])] : [] });
    else if (!lama.sumber_lain.includes(l.sumber) && lama.sumber !== l.sumber) lama.sumber_lain.push(l.sumber);
  }
  return [...peta.values()].sort((a, b) => (a.rantai + a.alamat).localeCompare(b.rantai + b.alamat));
}

/**
 * Indeks pencarian. Alamat EVM yang berlabel di satu chain juga dikenali di
 * chain EVM lain dengan keyakinan diturunkan, karena wallet EOA bursa sering
 * dipakai lintas chain; ini dicatat agar dapat dinilai ulang.
 */
export function indeks(label) {
  const tepat = new Map();
  const evm = new Map();
  for (const l of label) {
    if (l.rantai !== "evm") tepat.set(kunci(l.rantai, l.alamat), l);
    const lama = evm.get(l.alamat);
    if (l.alamat.startsWith("0x") && (!lama || (lama.rantai === "evm" && l.rantai !== "evm"))) evm.set(l.alamat, l);
  }
  return (rantai, alamat) => {
    const a = normal(alamat);
    const t = tepat.get(kunci(rantai, a));
    if (t) return t;
    const e = a.startsWith("0x") ? evm.get(a) : null;
    return e ? { ...e, rantai, keyakinan: "rendah", sumber: `${e.sumber} (lintas rantai)` } : null;
  };
}

// ---------------------------------------------------------------------------
// Sumber OSINT tambahan

/** brianleect/etherscan-labels: { alamat: {name, labels[]} } untuk satu chain (snapshot 2023). */
export function dariEtherscanLabels(json, rantai, cocok) {
  const out = [];
  for (const [alamat, v] of Object.entries(json || {})) {
    if (!/^0x[0-9a-fA-F]{40}$/.test(alamat)) continue;
    const m = cocok(v?.name) || cocok((v?.labels || []).join(" "));
    if (!m) continue;
    out.push({ rantai, alamat: normal(alamat), ...m, nama: v.name || (v.labels || [])[0], sumber: "etherscan-labels (2023)", keyakinan: "sedang" });
  }
  return out;
}

/**
 * Daftar alamat sanksi OFAC SDN (0xB10C/ofac-sanctioned-digital-currency-addresses), satu alamat per baris.
 * Format alamat menentukan chain: 0x… → Ethereum (dipakai lintas chain EVM), T… → TRON, selain itu Bitcoin bila `bitcoin`.
 */
export function dariDaftarSanksi(teks, { bitcoin = false, nama = "OFAC SDN" } = {}) {
  const out = [];
  for (const baris of String(teks || "").split(/\r?\n/)) {
    const a = baris.trim();
    if (!a || a.startsWith("#")) continue;
    let rantai = null;
    if (/^0x[0-9a-fA-F]{40}$/.test(a)) rantai = "ethereum";
    else if (/^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(a)) rantai = "tron";
    else if (bitcoin && /^(bc1[02-9ac-hj-np-z]{11,71}|[13][1-9A-HJ-NP-Za-km-z]{25,34})$/.test(a)) rantai = "bitcoin";
    if (!rantai) continue;
    out.push({ rantai, alamat: normal(a), protokol: "sanksi", nama, sumber: "ofac-sdn", keyakinan: "tinggi" });
  }
  return out;
}

/** MyEtherWallet darklist: [{address, comment, date}] — alamat phishing/scam yang dilaporkan. */
export function dariDarklist(json) {
  const out = [];
  for (const r of Array.isArray(json) ? json : []) {
    if (!/^0x[0-9a-fA-F]{40}$/.test(r?.address || "")) continue;
    out.push({ rantai: "ethereum", alamat: normal(r.address), protokol: "phishing", nama: String(r.comment || "Darklist").slice(0, 120), sumber: "mew-darklist", keyakinan: "sedang" });
  }
  return out;
}

// ---------------------------------------------------------------------------
// CoinMarketCap /v1/exchange/assets: wallet Proof of Reserves yang dilaporkan exchange sendiri.
const PLATFORM_CMC = { ethereum: "ethereum", tron: "tron", bitcoin: "bitcoin", polygon: "polygon", "polygon pos": "polygon", arbitrum: "arbitrum", "arbitrum one": "arbitrum", base: "base", optimism: "optimism", "op mainnet": "optimism", bsc: "bsc", "bnb smart chain (bep20)": "bsc", "bnb smart chain": "bsc", "bnb chain": "bsc", solana: "solana", "avalanche c-chain": "avalanche", avalanche: "avalanche", litecoin: "litecoin", stellar: "stellar", "xrp ledger": "xrpl", xrp: "xrpl", ripple: "xrpl", algorand: "algorand", cardano: "cardano" };
export function dariCmcAssets(j, entitas) {
  const out = [];
  for (const w of j?.data || []) {
    const p = String(w.platform?.name || "").toLowerCase();
    const rantai = PLATFORM_CMC[p];
    if (!rantai || !w.wallet_address) continue;
    if (POLA_ALAMAT[rantai] && !POLA_ALAMAT[rantai].test(w.wallet_address)) continue;
    out.push({ rantai, alamat: normal(w.wallet_address), entitas, nama: `${entitas} PoR`, sumber: "cmc-por", keyakinan: "tinggi" });
  }
  return [...new Map(out.map((x) => [x.rantai + x.alamat, x])).values()];
}

// Dune Spellbook (cex_*_addresses.sql): tuple (alamat, 'Entitas', 'Nama', 'penyumbang', date '...').
// Nama entitas dicocokkan ke daftar entitas situs ini lewat pola nama.
export function dariSpellbook(teks, rantai, cocok) {
  const out = [];
  const re = /\(\s*(0x[0-9a-fA-F]{40}|'[^']+')\s*,\s*'([^']+)'\s*,\s*'([^']*)'/g;
  for (const m of String(teks || "").matchAll(re)) {
    const alamat = m[1].replace(/'/g, "");
    const e = cocok(m[2]) || cocok(m[3]);
    if (!e) continue;
    let r = rantai;
    if (rantai === "auto") r = /^0x/.test(alamat) ? "evm" : /^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(alamat) ? "tron" : /^(bc1|[13])/.test(alamat) ? "bitcoin" : null;
    if (!r) continue;
    out.push({ rantai: r, alamat: normal(alamat), entitas: e, nama: m[3] || m[2], sumber: "dune-spellbook", keyakinan: "sedang" });
  }
  return out;
}

/**
 * Contoh alamat layanan untuk halaman Cek Wallet: satu alamat per exchange lokal per chain,
 * hanya dari sumber publik atau manual (bukan heuristik), diurutkan menurut keyakinan.
 */
export function pilihContoh(label, entitas, { maksEntitas = 8, perEntitas = 2, maks = 9, urutan = ["tron", "bitcoin", "ethereum", "polygon", "arbitrum"] } = {}) {
  const lokal = entitas.entitas.filter((e) => e.yurisdiksi === "ID" && e.jenis !== "penerbit").map((e) => e.id);
  const peringkat = new Map(lokal.map((id, i) => [id, i]));
  const terbaik = new Map();
  for (const l of label) {
    // label "evm" berlaku di semua chain EVM; ditawarkan sebagai Ethereum
    const r = l.rantai === "evm" ? "ethereum" : l.rantai;
    if (!peringkat.has(l.entitas) || !urutan.includes(r) || l.sumber?.startsWith("heuristik:") || l.keyakinan === "rendah") continue;
    const k = `${l.entitas}:${r}`, lama = terbaik.get(k);
    if (!lama || (URUT_KEYAKINAN[l.keyakinan] || 0) > (URUT_KEYAKINAN[lama.keyakinan] || 0)) terbaik.set(k, { ...l, rantai: r });
  }
  const keluar = [];
  let n = 0;
  for (const id of lokal) {
    const ada = urutan.filter((x) => terbaik.has(`${id}:${x}`)).slice(0, perEntitas);
    for (const r of ada) { const l = terbaik.get(`${id}:${r}`); keluar.push({ entitas: id, rantai: r, alamat: l.alamat, keyakinan: l.keyakinan }); }
    if (ada.length && ++n >= maksEntitas) break;
  }
  return keluar.slice(0, maks);
}

// ---------------------------------------------------------------------------
// Nansen: label exchange dari tgm/holders (label_type "exchange") dan profiler/address/labels.
// Label berisi kata deposit menandai deposit address satu nasabah: dipisah agar tidak diterbitkan.

export const RANTAI_NANSEN = { ethereum: "ethereum", polygon: "polygon", arbitrum: "arbitrum", base: "base", optimism: "optimism", tron: "tron" };
const POLA_DEPOSIT = /deposit/i;

function labelNansen(rantai, alamat, teks, cocok, asal) {
  const c = cocok(teks);
  if (!c?.entitas) return null;
  return { rantai, alamat: normal(alamat), entitas: c.entitas, nama: String(teks).slice(0, 120), sumber: "nansen", keyakinan: "sedang", heuristik: asal, deposit: POLA_DEPOSIT.test(teks) || undefined };
}

export function dariNansenPemegang(j, rantai, cocok) {
  const out = [];
  for (const d of j?.data || []) {
    if (!d?.address || !d.address_label) continue;
    const l = labelNansen(rantai, d.address, d.address_label, cocok, "Nansen tgm/holders, label_type exchange");
    if (l) out.push(l);
  }
  return [...new Map(out.map((x) => [x.rantai + x.alamat, x])).values()];
}

export function dariNansenLabel(j, rantai, alamat, cocok) {
  for (const d of j?.data || []) {
    if (d?.category && !/exchange|cex|centralized/i.test(`${d.category} ${d.kind || ""}`) && !cocok(d.label)?.entitas) continue;
    const l = labelNansen(rantai, alamat, d.label, cocok, "Nansen profiler/address/labels");
    if (l) return l;
  }
  return null;
}

// ---------------------------------------------------------------------------
// Layanan metadata Blockscout (metadata.services.blockscout.com): label publik per chain yang
// dihimpun Blockscout dari label penjelajah dan Open Labels Initiative (OLI). Gratis, tanpa kunci.

export const META_BLOCKSCOUT = "https://metadata.services.blockscout.com/api/v1/";
export const CHAIN_META = { ethereum: 1, polygon: 137, arbitrum: 42161, optimism: 10, base: 8453, bsc: 56, avalanche: 43114 };
// Tag yang menunjuk kontrak token, akun pembuat kontrak, atau pelaku peretasan bukan wallet layanan exchange.
const TOLAK_TAG = /token|deployer|exploit|hacker|attacker|scam|phish|fake|\bmint|minter|router|\bnft\b|airdrop|treasury|vesting/i;

/** Peran wallet menurut nama tag: deposit address, pengisi gas, hot wallet, cold wallet, atau layanan umum. */
export function peranTag(nama) {
  const t = String(nama || "");
  if (/deposit\s*funder|gas\s*(supplier|funder|station)|fee\s*payer/i.test(t)) return "pengisi";
  if (/deposit/i.test(t)) return "deposit";
  if (/cold/i.test(t)) return "cold";
  if (/hot/i.test(t)) return "hot";
  return "layanan";
}

function metaTag(tag) {
  try { return typeof tag.meta === "string" ? JSON.parse(tag.meta || "{}") : tag.meta || {}; } catch { return {}; }
}

/**
 * Jawaban `tags:search`: pilih tag yang namanya cocok dengan entitas yang dicari dan bukan tag token/peretas.
 * @returns [{ slug, nama, peran, oli }]
 */
export function pilihTagBlockscout(j, entitasId, cocok) {
  const out = [];
  for (const it of j?.items || []) {
    const t = it.tag || it;
    if (!t?.slug || !t.name || TOLAK_TAG.test(t.name)) continue;
    const m = metaTag(t);
    const c = cocok(t.name) || (m.main_entity ? cocok(m.main_entity) : null);
    if (c?.entitas !== entitasId) continue;
    out.push({ slug: t.slug, nama: t.name, peran: peranTag(t.name), oli: /openlabelsinitiative/i.test(m.tooltipAttribution || "") });
  }
  return out;
}

/** Ubah daftar alamat satu tag menjadi label. Tag dari OLI diberi keyakinan sedang karena diisi komunitas. */
export function labelDariTagBlockscout(tag, alamat, rantai, entitasId) {
  return (alamat || []).filter((a) => /^0x[0-9a-fA-F]{40}$/.test(a)).map((a) => ({
    rantai, alamat: normal(a), entitas: entitasId, nama: tag.nama, peran: tag.peran,
    sumber: tag.oli ? "blockscout-metadata (OLI)" : "blockscout-metadata", keyakinan: tag.oli ? "sedang" : "tinggi",
  }));
}

/**
 * Jawaban `metadata?addresses=…`: label untuk alamat yang tag namanya cocok dengan entitas atau protokol terdaftar.
 * Dipakai untuk memeriksa counterparty tanpa label secara berkelompok.
 */
export function dariMetadataBlockscout(j, rantai, cocok) {
  const out = [];
  for (const [alamat, isi] of Object.entries(j?.addresses || {})) {
    if (!/^0x[0-9a-fA-F]{40}$/.test(alamat)) continue;
    for (const t of isi?.tags || []) {
      if (t.tagType !== "name" || !t.name || TOLAK_TAG.test(t.name)) continue;
      const m = metaTag(t);
      const c = (m.main_entity ? cocok(m.main_entity) : null) || cocok(t.name);
      if (!c) continue;
      const oli = /openlabelsinitiative/i.test(m.tooltipAttribution || "");
      out.push({ rantai, alamat: normal(alamat), ...c, nama: t.name, peran: peranTag(t.name), sumber: oli ? "blockscout-metadata (OLI)" : "blockscout-metadata", keyakinan: oli ? "sedang" : "tinggi" });
      break;
    }
  }
  return out;
}

/** Tronscan `search/v2` (type=address): alamat yang tag atau namanya cocok dengan entitas terdaftar. */
export function dariTronscanCari(j, cocok) {
  const out = [];
  for (const x of j?.address || []) {
    if (!/^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(x.address || "")) continue;
    const nama = x.address_tag || x.name || "";
    if (!nama || TOLAK_TAG.test(nama)) continue;
    const c = cocok(nama);
    if (!c) continue;
    out.push({ rantai: "tron", alamat: x.address, ...c, nama, peran: peranTag(nama), sumber: "tronscan-tag", keyakinan: x.address_tag ? "tinggi" : "sedang" });
  }
  return out;
}

/**
 * XRPSCAN "well-known accounts" (api.xrpscan.com/api/v1/names/well-known, lisensi CC BY-NC-SA 4.0):
 * nama akun XRP Ledger milik exchange dan layanan. Nama atau domain dicocokkan ke registri entitas.
 * Akun bertanda verified dinilai tinggi; selebihnya sedang karena berasal dari kiriman komunitas.
 */
export function dariXrpscan(daftar, cocok) {
  const out = [];
  for (const x of Array.isArray(daftar) ? daftar : []) {
    if (!x?.account || !POLA_ALAMAT.xrpl.test(x.account)) continue;
    const m = cocok(x.name) || cocok(String(x.domain || "").replace(/^www\./, ""));
    if (!m) continue;
    out.push({ rantai: "xrpl", alamat: x.account, ...m, nama: `${x.name}${x.desc ? ` ${x.desc}` : ""}`, sumber: "xrpscan", keyakinan: x.verified ? "tinggi" : "sedang" });
  }
  return out;
}
