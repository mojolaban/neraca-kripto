// Tes ujung ke ujung pengolahan data (tarik → sampel → olah) dengan penyedia palsu.
// Tidak ada panggilan jaringan; jawaban API diambil dari tests/fixture/.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { jalankan as tarik } from "../scripts/tarik.mjs";
import { jalankan as sampel } from "../scripts/sampel.mjs";
import { jalankan as olah } from "../scripts/olah.mjs";
import { tulis } from "../scripts/umum.mjs";

const fx = (n) => JSON.parse(readFileSync(new URL(`./fixture/${n}.json`, import.meta.url)));
const ES = fx("etherscan");
const TG = fx("trongrid");
const ALAMAT = fx("alamat");

function penyediaPalsu(catatan = []) {
  return async (url) => {
    const u = new URL(url);
    catatan.push(u.hostname);
    let isi;
    if (u.hostname === "api.etherscan.io") {
      assert.ok(u.searchParams.get("apikey"), "kunci dikirim sebagai parameter");
      const k = `${u.searchParams.get("action")}:${u.searchParams.get("address")}`;
      const mulai = Number(u.searchParams.get("startblock"));
      const baris = (ES[k]?.result || []).filter((b) => Number(b.blockNumber) >= mulai);
      isi = baris.length ? { status: "1", message: "OK", result: baris } : { status: "0", message: "No transactions found", result: [] };
    } else if (u.hostname === "api.trongrid.io") {
      const [, , , alamat, ...jalur] = u.pathname.split("/");
      const k = `${jalur.join("/") === "transactions/trc20" ? "trc20" : "trx"}:${decodeURIComponent(alamat)}`;
      const min = Number(u.searchParams.get("min_timestamp") || 0);
      const j = TG[k] || { data: [], meta: {} };
      isi = { ...j, data: j.data.filter((d) => d.block_timestamp >= min) };
    } else {
      return { ok: false, status: 404, text: async () => "" };
    }
    return { ok: true, status: 200, text: async () => JSON.stringify(isi) };
  };
}

function siapkanDirektori() {
  const akar = mkdtempSync(join(tmpdir(), "neraca-uji-"));
  const terbit = join(akar, "terbit");
  for (const [d, n, isi] of [["label", "alamat.json", fx("label")], ["harga", "harga.json", fx("harga")], ["harga", "kurs.json", fx("kurs")]]) {
    mkdirSync(join(terbit, d), { recursive: true });
    writeFileSync(join(terbit, d, n), JSON.stringify(isi));
  }
  return { cache: join(akar, "cache"), terbit };
}

const env = { ETHERSCAN_API_KEY: "kunci-uji", TRONGRID_API_KEY: "kunci-uji" };
const arg = { rantai: "ethereum,tron", menit: 2, qps: 10000 };

test("pipa lengkap: tarik, ulangi tanpa ganda, sampel, olah", async () => {
  const { cache, terbit } = siapkanDirektori();
  const host = [];
  const r1 = await tarik({ ambil: penyediaPalsu(host), env, arg, cache, terbit });
  // Ethereum: 5 transfer asli + 2 token; TRON: 2 transfer USDT
  assert.equal(r1.ringkas.dicatat, 9);
  const ag1 = JSON.parse(readFileSync(join(cache, "agregat.json"), "utf8"));
  assert.equal(ag1.transfer, 9);
  assert.ok(r1.cakupan.every((c) => c.selesai));

  // Jalan kedua melanjutkan dari titik terakhir; baris di blok/stempel terakhir tidak dihitung ulang.
  const r2 = await tarik({ ambil: penyediaPalsu(host), env, arg, cache, terbit });
  assert.equal(r2.ringkas.dicatat, 0);
  const ag2 = JSON.parse(readFileSync(join(cache, "agregat.json"), "utf8"));
  assert.deepEqual(ag2.arus, ag1.arus);
  assert.ok(host.every((h) => h === "api.etherscan.io" || h === "api.trongrid.io"));

  const s = await sampel({ ambil: penyediaPalsu(), env, arg: { ...arg, menit: 2 }, cache, terbit, kini: new Date("2024-04-01T00:00:00Z") });
  const peran = Object.fromEntries(Object.entries(s.peran).map(([k, v]) => [k, Object.keys(v).sort()]));
  assert.deepEqual(peran["2024|ethereum|masuk"], ["pribadi", "setoran-id"]);
  assert.deepEqual(peran["2024|ethereum|keluar"], ["pribadi", "setoran-asing"]);
  assert.ok(s.taksiran["2024|ethereum|keluar"].kelas.layanan_asing.rasio > 0.5);
  const terbitSampel = readFileSync(join(terbit, "sampel", "taksiran.json"), "utf8");
  for (const a of [ALAMAT.DEP, ALAMAT.OUT, ALAMAT.P, ALAMAT.U1]) assert.ok(!terbitSampel.includes(a), "alamat tak berlabel tidak diterbitkan");

  const n = olah({ cache, terbit, kini: new Date("2024-04-01T00:00:00Z") });
  assert.equal(n.status, "berisi");
  const t = n.tahunan.find((x) => x.tahun === "2024");
  assert.ok(t.sumber_rasio.includes("sampel"));
  assert.match(t.bukti_sha256, /^[0-9a-f]{64}$/);
  assert.ok(["tinggi", "sedang", "rendah"].includes(t.keyakinan));
  assert.ok(t.heuristik.some((h) => h.includes("Victor")));
  // Lintas batas definisi A: paling sedikit arus berlabel Binance (ETH 3.000 + USDT 1.000 + TRON 5.000)
  assert.ok(t.A.masuk.rendah + t.A.keluar.rendah >= 9000);
  assert.ok(t.A.keluar.tengah > 1000 + 6000 * 0.5, "OUT ditafsirkan sebagai setoran asing");
  const terbitNeraca = readFileSync(join(terbit, "neraca.json"), "utf8");
  for (const a of [ALAMAT.DEP, ALAMAT.OUT, ALAMAT.P, ALAMAT.U1, "TSintetisPenggunaTron1111111111111"]) assert.ok(!terbitNeraca.includes(a));
  assert.ok(existsSync(join(terbit, "unduh", "neraca-tahunan.csv")));
  const arus = JSON.parse(readFileSync(join(terbit, "arus.json"), "utf8"));
  assert.ok(arus.baris.length > 0 && arus.kolom.length === 10);
  for (const a of [ALAMAT.DEP, ALAMAT.OUT, ALAMAT.P, ALAMAT.U1]) assert.ok(!JSON.stringify(arus).includes(a), "arus.json tanpa alamat");
  assert.ok(existsSync(join(terbit, "unduh", "jaringan-sisi.csv")) && existsSync(join(terbit, "unduh", "periode.csv")));

  // Pengaman: cache hilang → neraca terbit tidak ditimpa
  const kosong = olah({ cache: join(cache, "tidak-ada"), terbit });
  assert.equal(kosong, null);
  assert.equal(JSON.parse(readFileSync(join(terbit, "neraca.json"), "utf8")).status, "berisi");
});

test("tanpa kunci Etherscan: rantai EVM dilewati tanpa galat", async () => {
  const { cache, terbit } = siapkanDirektori();
  const r = await tarik({ ambil: penyediaPalsu(), env: {}, arg, cache, terbit });
  assert.equal(r.ringkas.dicatat, 2); // hanya TRON
});

test("olah tanpa data: neraca kosong yang dapat dibaca situs", () => {
  const { cache, terbit } = siapkanDirektori();
  olah({ cache, terbit });
  const n = JSON.parse(readFileSync(join(terbit, "neraca.json"), "utf8"));
  assert.equal(n.status, "kosong");
  assert.deepEqual(n.tahunan, []);
});

test("kuota Etherscan habis tidak menghentikan penarikan TRON", async () => {
  const { cache, terbit } = siapkanDirektori();
  const r = await tarik({ ambil: penyediaPalsu(), env, arg: { ...arg, kuota_etherscan: 1 }, cache, terbit });
  assert.equal(r.ringkas.panggilan_per_penyedia.trongrid > 0, true);
  assert.ok(r.ringkas.dicatat >= 2, "transfer TRON tetap dicatat");
});

test("migrasi normalisasi v1→v3: bagian EVM dan TRON dibuang, Bitcoin dipertahankan", async () => {
  const { migrasiCache } = await import("../scripts/migrasi.mjs");
  const { cache } = siapkanDirektori();
  mkdirSync(cache, { recursive: true });
  writeFileSync(join(cache, "keadaan.json"), JSON.stringify({ alamat: {
    "ethereum:0xa": { rantai: "ethereum", aliran: {} }, "tron:Tx": { rantai: "tron", aliran: {} }, "bitcoin:bc1q": { rantai: "bitcoin", aliran: {} } } }));
  writeFileSync(join(cache, "agregat.json"), JSON.stringify({ versi: 1, transfer: 12,
    arus: { "2024-01|indodax|ethereum|asing:binance": [1e21, 0, 3, 0, 0, 1], "2024-01|indodax|tron|asing:binance": [5, 0, 4, 0, 0, 0], "2024-01|indodax|bitcoin|asing:binance": [7, 0, 2, 0, 0, 0] },
    aset: { "2024|ethereum|ETH": 1e21, "2024|tron|USDT": 5, "2024|bitcoin|BTC": 7 }, takBernilai: { "2024|indodax|polygon": 2 }, idid: { "0xabc|a|b|asli|1": 1, "ff|a|b|x|1": 1 } }));
  const lap = migrasiCache(cache);
  assert.equal(lap.alamat, 2);
  assert.equal(lap.transfer, 10);
  const ag = JSON.parse(readFileSync(join(cache, "agregat.json"), "utf8"));
  assert.deepEqual(Object.keys(ag.arus), ["2024-01|indodax|bitcoin|asing:binance"]);
  assert.deepEqual(Object.keys(ag.aset), ["2024|bitcoin|BTC"]);
  assert.equal(ag.transfer, 2);
  assert.deepEqual(Object.keys(ag.idid), ["ff|a|b|x|1"]);
  const k = JSON.parse(readFileSync(join(cache, "keadaan.json"), "utf8"));
  assert.deepEqual(Object.keys(k.alamat), ["bitcoin:bc1q"]);
  assert.equal(migrasiCache(cache), null, "migrasi hanya sekali");
});

test("migrasi normalisasi v2→v3: hanya bagian TRON yang dibuang", async () => {
  const { migrasiCache } = await import("../scripts/migrasi.mjs");
  const { cache } = siapkanDirektori();
  mkdirSync(cache, { recursive: true });
  writeFileSync(join(cache, "keadaan.json"), JSON.stringify({ normalisasi: 2, alamat: {
    "ethereum:0xa": { rantai: "ethereum", aliran: {} }, "tron:Tx": { rantai: "tron", aliran: {} } } }));
  writeFileSync(join(cache, "agregat.json"), JSON.stringify({ versi: 1, transfer: 7,
    arus: { "2024-01|indodax|ethereum|asing:binance": [10, 0, 3, 0, 0, 0], "2024-01|indodax|tron|tak-berlabel": [1e56, 0, 4, 0, 0, 0] },
    aset: { "2024|ethereum|ETH": 10, "2024|tron|USDT": 1e56 }, takBernilai: {}, idid: {} }));
  const lap = migrasiCache(cache);
  assert.equal(lap.alamat, 1);
  const ag = JSON.parse(readFileSync(join(cache, "agregat.json"), "utf8"));
  assert.deepEqual(Object.keys(ag.arus), ["2024-01|indodax|ethereum|asing:binance"]);
  assert.equal(ag.transfer, 3);
  const k = JSON.parse(readFileSync(join(cache, "keadaan.json"), "utf8"));
  assert.deepEqual(Object.keys(k.alamat), ["ethereum:0xa"]);
});

test("Bitcoin: Esplora ditolak, riwayat ditarik lewat blockchain.info dan berlanjut tanpa ganda", async () => {
  const { cache, terbit } = siapkanDirektori();
  const L = JSON.parse(readFileSync(join(terbit, "label", "alamat.json"), "utf8"));
  const BTC = "bc1qsintetisindodax0000000000000000000000";
  L.label.push({ rantai: "bitcoin", alamat: BTC, entitas: "indodax", nama: "Indodax (sintetis)", sumber: "uji", keyakinan: "tinggi", sumber_lain: [] });
  writeFileSync(join(terbit, "label", "alamat.json"), JSON.stringify(L));
  // 60 tx sintetis, terbaru dahulu; separuh masuk, separuh keluar
  const buatTx = (i) => ({ hash: `t${String(i).padStart(3, "0")}`, time: 1704067200 + i * 3600, block_height: 820000 + i,
    inputs: [{ prev_out: { addr: i % 2 ? BTC : "bc1qluar", value: 1e8 } }], out: [{ addr: i % 2 ? "bc1qluar" : BTC, value: 1e8 }] });
  let semua = Array.from({ length: 60 }, (_, i) => buatTx(59 - i));
  const host = [];
  const ambil = async (url) => {
    const u = new URL(url);
    host.push(u.hostname);
    if (u.hostname === "blockchain.info") {
      const o = Number(u.searchParams.get("offset")), n = Number(u.searchParams.get("limit"));
      return { ok: true, status: 200, text: async () => JSON.stringify({ n_tx: semua.length, txs: semua.slice(o, o + n) }) };
    }
    return { ok: false, status: 503, text: async () => "" };
  };
  const argB = { rantai: "bitcoin", menit: 2, qps: 10000 };
  const r1 = await tarik({ ambil, env, arg: argB, cache, terbit });
  assert.ok(host.includes("blockchain.info"));
  assert.equal(r1.ringkas.dicatat, 60);
  const k = JSON.parse(readFileSync(join(cache, "keadaan.json"), "utf8")).alamat[`bitcoin:${BTC}`].aliran.btc;
  assert.equal(k.mundurSelesai, true);
  assert.equal(k.terbaru, "t059");
  // Dua tx baru muncul; jalan berikutnya hanya mencatat keduanya
  semua = [buatTx(61), buatTx(60), ...semua];
  const r2 = await tarik({ ambil, env, arg: argB, cache, terbit });
  assert.equal(r2.ringkas.dicatat, 2);
});

test("perluasan label: input bersama Bitcoin menambah dompet exchange lokal ke registri", async () => {
  const { jalankan: perluas } = await import("../scripts/perluas.mjs");
  const { cache, terbit } = siapkanDirektori();
  const seed = "bc1qsintetisindodaxbenih000000000000000";
  const baru = "bc1qsintetisindodaxbaru0000000000000000";
  const reg = { label: [...fx("label").label, { rantai: "bitcoin", alamat: seed, entitas: "indodax", nama: "Indodax", sumber: "manual", keyakinan: "tinggi" }] };
  writeFileSync(join(terbit, "label", "alamat.json"), JSON.stringify(reg));
  const txs = [{ txid: "tsintetis1", status: { confirmed: true, block_time: 1700000000 }, vin: [seed, baru].map((a) => ({ prevout: { scriptpubkey_address: a, value: 5e6 } })), vout: [{ scriptpubkey_address: "bc1qluarsintetis", value: 9e6 }] }];
  const ambil = async (url) => {
    const u = new URL(url);
    if (u.hostname === "mempool.space" && u.pathname.includes(seed)) return { ok: true, status: 200, text: async () => JSON.stringify(txs) };
    if (u.hostname === "mempool.space" || u.hostname === "blockstream.info") return { ok: true, status: 200, text: async () => "[]" };
    return { ok: false, status: 404, text: async () => "" };
  };
  const lap = await perluas({ ambil, env: {}, arg: { menit: 1, qps: 10000 }, cache, terbit });
  assert.equal(lap.per_entitas.indodax, 1);
  const turunan = JSON.parse(readFileSync(join(terbit, "label", "turunan.json"), "utf8"));
  assert.equal(turunan.label[0].alamat, baru);
  assert.equal(turunan.label[0].sumber, "heuristik:input-bersama");
  const registri = JSON.parse(readFileSync(join(terbit, "label", "alamat.json"), "utf8"));
  assert.ok(registri.label.some((l) => l.alamat === baru && l.entitas === "indodax"));
});

test("perluasan label: deposit address lama di berkas terbit dipindah ke cache dan tidak diterbitkan", async () => {
  const { jalankan: perluas } = await import("../scripts/perluas.mjs");
  const { cache, terbit } = siapkanDirektori();
  const dep = { rantai: "ethereum", alamat: "0x00000000000000000000000000000000000de9", entitas: "indodax", nama: "indodax (deposit address)", sumber: "heuristik:deposit-sapuan", keyakinan: "rendah" };
  writeFileSync(join(terbit, "label", "alamat.json"), JSON.stringify({ label: [...fx("label").label, dep] }));
  writeFileSync(join(terbit, "label", "turunan.json"), JSON.stringify({ label: [dep] }));
  const ambil = async () => ({ ok: true, status: 200, text: async () => "[]" });
  const lap = await perluas({ ambil, env: {}, arg: { menit: 1, qps: 10000 }, cache, terbit });
  assert.equal(lap.deposit_total.indodax, 1);
  const turunan = JSON.parse(readFileSync(join(terbit, "label", "turunan.json"), "utf8"));
  assert.ok(!turunan.label.some((l) => l.sumber === "heuristik:deposit-sapuan"));
  const registri = JSON.parse(readFileSync(join(terbit, "label", "alamat.json"), "utf8"));
  assert.ok(!registri.label.some((l) => l.alamat === dep.alamat));
  const simpan = JSON.parse(readFileSync(join(cache, "label-deposit.json"), "utf8"));
  assert.equal(simpan.label[0].alamat, dep.alamat);
});

test("tarik Solana lewat Helius: riwayat penuh lalu inkremental tanpa ganda", async () => {
  const { cache, terbit } = siapkanDirektori();
  const A = "IndodaxSolSintetis11111111111111111111111";
  const L = JSON.parse(readFileSync(join(terbit, "label", "alamat.json"), "utf8"));
  L.label.push({ rantai: "solana", alamat: A, entitas: "indodax", nama: "Indodax (sintetis)", sumber: "uji", keyakinan: "tinggi", sumber_lain: [] });
  writeFileSync(join(terbit, "label", "alamat.json"), JSON.stringify(L));
  const USDT = "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB";
  const baris = (sig, ts, arah) => ({ signature: sig, timestamp: ts, direction: arah, counterparty: "LawanSintetis1111111111111111111111111111", mint: USDT, symbol: "USDT", amount: 100, decimals: 6 });
  const panggilan = [];
  const ambil = async (url) => {
    panggilan.push(url);
    const u = new URL(url);
    if (u.hostname !== "mainnet.helius-rpc.com") return { ok: false, status: 404, text: async () => "" };
    const isi = u.searchParams.get("cursor") === "c2"
      ? { data: [baris("s3", 1704000000, "in")], pagination: { hasMore: false, nextCursor: null } }
      : { data: [baris("s1", 1704200000, "in"), baris("s2", 1704100000, "out")], pagination: { hasMore: true, nextCursor: "c2" } };
    return { ok: true, status: 200, text: async () => JSON.stringify(isi) };
  };
  const envS = { HELIUS_API_KEY: "kunci-uji" };
  const r1 = await tarik({ ambil, env: envS, arg: { rantai: "solana", menit: 2 }, cache, terbit });
  assert.equal(r1.ringkas.dicatat, 3);
  assert.ok(r1.cakupan.find((c) => c.rantai === "solana").selesai);
  assert.ok(panggilan.every((u) => !u.includes("kunci-uji") || u.startsWith("https://mainnet.helius-rpc.com/")));
  const r2 = await tarik({ ambil, env: envS, arg: { rantai: "solana", menit: 2 }, cache, terbit });
  assert.equal(r2.ringkas.dicatat, 0);
});

test("tarik chain lain: Stellar dan Litecoin bersamaan, inkremental tanpa ganda, txid UTXO tidak terhitung dua kali", async () => {
  const { cache, terbit } = siapkanDirektori();
  const XLM = "G" + "NDODAXSINTETIS".padEnd(55, "A");
  const LAWAN = "G" + "LAWANSINTETIS".padEnd(55, "B");
  const LTC1 = "ltc1qindodaxsatu", LTC2 = "ltc1qindodaxdua";
  const L = JSON.parse(readFileSync(join(terbit, "label", "alamat.json"), "utf8"));
  for (const [rantai, alamat] of [["stellar", XLM], ["litecoin", LTC1], ["litecoin", LTC2]]) L.label.push({ rantai, alamat, entitas: "indodax", nama: "Indodax (sintetis)", sumber: "uji", keyakinan: "tinggi", sumber_lain: [] });
  writeFileSync(join(terbit, "label", "alamat.json"), JSON.stringify(L));
  const USDC = "GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN";
  let rek = [1, 2, 3].map((i) => ({ paging_token: `p${i}`, transaction_successful: true, type: "payment", created_at: `2024-01-0${i}T00:00:00Z`, transaction_hash: `hx${i}`, from: LAWAN, to: XLM, asset_type: "credit_alphanum4", asset_code: "USDC", asset_issuer: USDC, amount: "100" }));
  // satu transaksi Litecoin yang memakai input dari kedua wallet Indodax: tampil di riwayat keduanya
  const ltx = { txid: "lt1", status: { confirmed: true, block_time: 1704067200, block_height: 5 }, vin: [LTC1, LTC2].map((a) => ({ prevout: { scriptpubkey_address: a, value: 5e8 } })), vout: [{ scriptpubkey_address: "ltc1qluar", value: 9e8 }] };
  const ambil = async (url) => {
    const u = new URL(url);
    if (u.hostname === "horizon.stellar.org") {
      const k = u.searchParams.get("cursor");
      const i = k ? rek.findIndex((r) => r.paging_token === k) + 1 : 0;
      return { ok: true, status: 200, text: async () => JSON.stringify({ _embedded: { records: rek.slice(i, i + 200) } }) };
    }
    if (u.hostname === "litecoinspace.org") return { ok: true, status: 200, text: async () => JSON.stringify(u.pathname.endsWith("/chain") ? [ltx] : []) };
    return { ok: false, status: 404, text: async () => "" };
  };
  const r1 = await tarik({ ambil, env: {}, arg: { rantai: "stellar,litecoin", menit: 2, qps: 1000 }, cache, terbit });
  assert.equal(r1.ringkas.dicatat, 4, "3 pembayaran Stellar dan 1 transaksi Litecoin");
  assert.ok(r1.cakupan.filter((c) => ["stellar", "litecoin"].includes(c.rantai)).every((c) => c.selesai));
  rek = [...rek, { ...rek[0], paging_token: "p4", transaction_hash: "hx4" }];
  const r2 = await tarik({ ambil, env: {}, arg: { rantai: "stellar,litecoin", menit: 2, qps: 1000 }, cache, terbit });
  assert.equal(r2.ringkas.dicatat, 1, "hanya pembayaran baru");
});

test("sampel: penanda counterparty UTXO tak-diketahui tidak ditanyakan ke penyedia", async () => {
  const { cache, terbit } = siapkanDirektori();
  await tarik({ ambil: penyediaPalsu(), env, arg, cache, terbit });
  // counterparty penanda di Litecoin (transaksi tanpa output yang bisa dibaca) ikut masuk kerangka sampel
  tulis(join(cache, "pihak-litecoin.json.gz"), { "litecoin:tak-diketahui": { e: "indodax", t: { 2024: [5000, 0] } } });
  const url = [];
  const palsu = penyediaPalsu();
  const s = await sampel({ ambil: async (u, o) => { url.push(String(u)); return palsu(u, o); }, env, arg: { ...arg, rantai: "ethereum,tron,litecoin", menit: 2 }, cache, terbit, kini: new Date("2024-04-01T00:00:00Z") });
  assert.ok(!url.some((u) => u.includes("tak-diketahui")), "tidak ada panggilan untuk alamat tak-diketahui");
  assert.equal(s.ringkas?.gagal ?? s.stat?.gagal ?? 0, 0);
});

test("wallet TRON tetap ditarik walau antrean EVM menghabiskan seluruh tenggat", async () => {
  const { cache, terbit } = siapkanDirektori();
  const dasar = penyediaPalsu();
  // Etherscan lambat: setiap panggilan memakan waktu lebih lama dari tenggat jalan
  const ambil = async (url) => {
    if (new URL(url).hostname === "api.etherscan.io") await new Promise((r) => setTimeout(r, 1500));
    return dasar(url);
  };
  const r = await tarik({ ambil, env, arg: { ...arg, menit: 0.01 }, cache, terbit });
  assert.ok(r.ringkas.panggilan_per_penyedia.trongrid > 0, "TronGrid dipanggil");
  const tron = r.cakupan.filter((c) => c.rantai === "tron");
  assert.ok(tron.length > 0 && tron.every((c) => c.selesai), "riwayat TRON lengkap");
  const eth = r.cakupan.filter((c) => c.rantai === "ethereum");
  assert.ok(eth.some((c) => !c.selesai), "antrean EVM memang belum selesai");
});
