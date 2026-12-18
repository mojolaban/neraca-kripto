// Chain lain: normalisasi dan klien bertahap (Litecoin, Stellar, XRP Ledger, Algorand, Cardano).
// Semua jawaban API sintetis; tidak ada panggilan jaringan.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dariHorizon, dariXrpl, dariAlgorand, dariKoios, kodeMataUangXrpl, horizon, xrpl, algorand, esplora, koios, klienRantaiLain } from "../web/js/inti/rantailain.js";
import { buatPembatas } from "../web/js/inti/sumber.js";
import { dariXrpscan, buatPencocok, gabung, dariPorBinance } from "../web/js/inti/label.js";

const FX = JSON.parse(readFileSync(new URL("./fixture/rantailain.json", import.meta.url)));
const jawab = (isi) => ({ ok: true, status: 200, text: async () => JSON.stringify(isi) });
const pb = () => buatPembatas({ qps: 1e6, nama: "uji" });

test("Stellar: pembayaran, pembuatan akun, dan path payment; gagal dan account_merge dilewati", () => {
  const t = dariHorizon(FX.horizon);
  assert.deepEqual(t.map((x) => x.tx), ["h1", "h2", "h5"]);
  assert.equal(t[0].jumlah, 10);
  assert.equal(t[0].aset, "asli");
  assert.equal(t[1].aset, "USDC:GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN");
  assert.equal(t[1].simbol, "USDC");
  assert.equal(t[1].waktu, Date.parse("2024-01-02T00:00:00Z") / 1000);
  assert.equal(t[2].dari, FX.stellar_indodax);
});

test("XRP Ledger: delivered_amount dipakai, IOU dikenali, transaksi gagal dan non-Payment dilewati", () => {
  const t = dariXrpl(FX.xrpl);
  assert.equal(t.length, 2);
  assert.equal(t[0].jumlah, 25, "yang dicatat jumlah yang benar-benar diterima, bukan Amount");
  assert.equal(t[0].waktu, 757382400 + 946684800);
  assert.equal(t[1].aset, "524C555344000000000000000000000000000000:rMxCKbEDwqr76QuheSUMdEGf4B9xJ8m5De");
  assert.equal(t[1].simbol, "RLUSD");
  assert.equal(t[1].tx, "X2", "bentuk API v2 (tx_json, hash di luar) didukung");
  assert.equal(kodeMataUangXrpl("USD"), "USD");
});

test("Algorand: pay beserta close, ASA yang dikenal, transaksi dalam; ASA tak dikenal dilewati", () => {
  const t = dariAlgorand(FX.algorand, { 31566704: { simbol: "USDC", desimal: 6 } });
  assert.deepEqual(t.map((x) => [x.tx, x.ke, x.aset, x.jumlah]), [["A1", "R", "asli", 2.5], ["A1", "C", "asli", 1], ["A2", "R", "31566704", 5], ["A4", "R", "asli", 1]]);
  assert.equal(t[3].dari, "APP");
});

test("Cardano: nilai bersih per transaksi terhadap himpunan wallet milik", () => {
  const t = dariKoios(FX.koios, new Set(["addr1indodax", "addr1indodax2"]));
  assert.equal(t.length, 2);
  assert.deepEqual([t[0].dari, t[0].ke, t[0].jumlah], ["addr1lawan", "addr1indodax", 4.8]);
  assert.deepEqual([t[1].dari, t[1].ke, t[1].jumlah], ["addr1indodax", "addr1tujuan", 3.1], "kembalian ke wallet sendiri tidak dihitung keluar");
});

test("Horizon: kursor maju berlanjut antarjalan", async () => {
  const rek = FX.horizon.filter((r) => r.transaction_successful);
  const ambil = async (url) => {
    const u = new URL(url);
    const k = u.searchParams.get("cursor");
    const mulai = k ? rek.findIndex((r) => r.paging_token === k) + 1 : 0;
    return jawab({ _embedded: { records: rek.slice(mulai, mulai + 2) } });
  };
  const h = horizon({ ambil, pembatas: pb(), batas: 2 });
  const st = {};
  const n = [];
  for (let i = 0; i < 5; i++) { const h1 = await h.langkah("G", st); n.push(h1.transfer.length); if (h1.tuntas) break; }
  assert.deepEqual(n, [2, 1, 0], "halaman penuh diikuti halaman kosong yang menandai tuntas");
  assert.equal(st.kursor, "p5");
  const c = await h.langkah("G", st);
  assert.equal(c.transfer.length, 0);
  assert.equal(c.tuntas, true);
});

test("XRPL: marker diikuti, lalu ledger minimum dinaikkan setelah tuntas", async () => {
  const kiriman = [];
  const ambil = async (_u, opsi) => {
    const p = JSON.parse(opsi.body).params[0];
    kiriman.push(p);
    if (!p.marker && p.ledger_index_min === -1) return jawab({ result: { status: "success", transactions: [FX.xrpl[0]], marker: { ledger: 1, seq: 2 }, ledger_index_max: 99 } });
    if (p.marker) return jawab({ result: { status: "success", transactions: [FX.xrpl[1]], ledger_index_max: 120 } });
    return jawab({ result: { status: "success", transactions: [], ledger_index_max: 130 } });
  };
  const x = xrpl({ ambil, pembatas: pb() });
  const st = {};
  assert.equal((await x.langkah("r", st)).tuntas, false);
  const b = await x.langkah("r", st);
  assert.equal(b.tuntas, true);
  assert.equal(st.min, 121);
  await x.langkah("r", st);
  assert.equal(kiriman[2].ledger_index_min, 121);
  assert.equal(kiriman[2].forward, true);
});

test("Algorand: mundur sampai habis, lalu maju dari ronde terbaru tanpa ganda", async () => {
  let rantai = [
    { id: "B3", "confirmed-round": 30, "round-time": 3, "tx-type": "pay", sender: "X", "payment-transaction": { amount: 1e6, receiver: "Y" } },
    { id: "B2", "confirmed-round": 20, "round-time": 2, "tx-type": "pay", sender: "X", "payment-transaction": { amount: 1e6, receiver: "Y" } },
    { id: "B1", "confirmed-round": 10, "round-time": 1, "tx-type": "pay", sender: "X", "payment-transaction": { amount: 1e6, receiver: "Y" } },
  ];
  const ambil = async (url) => {
    const u = new URL(url);
    const min = Number(u.searchParams.get("min-round") || 0);
    const daftar = rantai.filter((t) => t["confirmed-round"] >= min);
    const mulai = Number(u.searchParams.get("next") || 0);
    const isi = daftar.slice(mulai, mulai + 2);
    return jawab({ transactions: isi, ...(mulai + 2 < daftar.length ? { "next-token": String(mulai + 2) } : {}) });
  };
  const k = algorand({ ambil, pembatas: pb(), batas: 2 });
  const st = {};
  const ids = [];
  for (let i = 0; i < 5; i++) { const h = await k.langkah("A", st); ids.push(...h.transfer.map((t) => t.tx)); if (h.tuntas) break; }
  assert.deepEqual(ids, ["B3", "B2", "B1"]);
  assert.equal(st.puncak, 30);
  rantai = [{ id: "B4", "confirmed-round": 40, "round-time": 4, "tx-type": "pay", sender: "X", "payment-transaction": { amount: 1e6, receiver: "Y" } }, ...rantai];
  const h = await k.langkah("A", st);
  assert.deepEqual(h.transfer.map((t) => t.tx), ["B4"], "B3 pada ronde penanda tidak dicatat ulang");
  assert.equal(st.puncak, 40);
});

test("Esplora Litecoin: mundur lalu maju sampai txid terbaru yang tersimpan", async () => {
  const milik = new Set(["ltc1qmilik"]);
  const tx = (id, h) => ({ txid: id, status: { confirmed: true, block_time: h, block_height: h }, vin: [{ prevout: { scriptpubkey_address: "ltc1qlain", value: 1e8 } }], vout: [{ scriptpubkey_address: "ltc1qmilik", value: 1e8 }] });
  let semua = [tx("t2", 2), tx("t1", 1)];
  const ambil = async (url) => {
    const p = new URL(url).pathname.split("/");
    const setelah = p[p.length - 1] === "chain" ? null : p[p.length - 1];
    const i = setelah ? semua.findIndex((t) => t.txid === setelah) + 1 : 0;
    return jawab(semua.slice(i, i + 25));
  };
  const e = esplora({ ambil, pembatas: pb() });
  const st = {};
  const a = await e.langkah("ltc1qmilik", st, { milik });
  assert.equal(a.tuntas, true);
  assert.equal(a.transfer[0].rantai, "litecoin");
  assert.equal(a.transfer[0].jumlah, 1);
  semua = [tx("t3", 3), ...semua];
  const b = await e.langkah("ltc1qmilik", st, { milik });
  assert.deepEqual(b.transfer.map((t) => t.tx), ["t3"]);
  assert.equal(st.terbaru, "t3");
});

test("Koios: daftar hash lalu rincian 10 per permintaan, lanjut dari tinggi blok terakhir", async () => {
  const daftar = Array.from({ length: 12 }, (_, i) => ({ tx_hash: `H${i}`, block_height: 100 + i }));
  const badan = [];
  const ambil = async (url, opsi) => {
    const b = JSON.parse(opsi.body);
    badan.push(opsi.body.length);
    if (url.includes("/address_txs")) return jawab(daftar.filter((d) => d.block_height >= b._after_block_height));
    return jawab(b._tx_hashes.map((h) => ({ tx_hash: h, tx_timestamp: 1, block_height: 0, inputs: [], outputs: [{ payment_addr: { bech32: "addr1a" }, value: "1000000" }] })));
  };
  const k = koios({ ambil, pembatas: pb() });
  const st = {};
  const out = [];
  for (let i = 0; i < 10; i++) { const h = await k.langkah("addr1a", st, { milik: new Set(["addr1a"]) }); out.push(...h.transfer); if (h.tuntas) break; }
  assert.equal(out.length, 12);
  assert.equal(st.tinggi, 111);
  assert.ok(Math.max(...badan) < 1024, "badan permintaan di bawah 1 KB (batas tingkat Public)");
  const h = await k.langkah("addr1a", st, {});
  assert.equal(h.tuntas, true, "hash pada tinggi blok terakhir yang sudah tercatat tidak diulang");
});

test("klienRantaiLain memetakan penyedia dari aset.json", () => {
  const aset = JSON.parse(readFileSync(new URL("../web/data/konfigurasi/aset.json", import.meta.url)));
  const k = klienRantaiLain({ aset, ambil: async () => jawab({}), pembatas: () => pb() });
  assert.deepEqual(Object.keys(k).sort(), ["algorand", "cardano", "litecoin", "stellar", "xrpl"]);
  assert.equal(k.cardano.utxo, true);
  assert.equal(k.stellar.penyedia, "horizon");
});

test("label: XRPSCAN dicocokkan ke registri, PoR dan format alamat chain baru diperiksa", () => {
  const entitas = JSON.parse(readFileSync(new URL("../web/data/konfigurasi/entitas.json", import.meta.url)));
  const cocok = buatPencocok(entitas);
  const l = dariXrpscan([
    { name: "Indodax", desc: "1", account: "rNdodaxSintetis11111111111111", domain: "indodax.com" },
    { name: "Rekeningku", account: "rRekuSintetis11111111111111111", domain: "rekeningku.com", verified: true },
    { name: "Toko Lain", account: "rLainSintetis11111111111111111" },
    { name: "Indodax", account: "bukan-alamat" },
  ], cocok);
  assert.deepEqual(l.map((x) => [x.entitas, x.keyakinan]), [["indodax", "sedang"], ["reku", "tinggi"]]);
  const por = dariPorBinance({ data: [{ network: "XLM", address: "GBINANCESINTETIS" + "A".repeat(40) }, { network: "XRP", address: "0xabc" }, { network: "LTC", address: "ltc1qcaz88888888888888888888888888888" }] });
  assert.deepEqual(por.map((x) => x.rantai), ["stellar", "litecoin"]);
  const g = gabung([{ rantai: "algorand", alamat: "pendek", entitas: "indodax", sumber: "uji", keyakinan: "tinggi" }]);
  assert.equal(g.length, 0, "alamat Algorand berformat salah dibuang");
});

test("XRPL: pesan batas unit ditunggu lalu diulang", async () => {
  const { aturTidur } = await import("../web/js/inti/rantailain.js");
  const tunggu = [];
  aturTidur(async (ms) => { tunggu.push(ms); });
  let n = 0;
  const ambil = async () => (++n === 1
    ? jawab({ result: { status: "error", error: "slowDown", error_message: "rate limit: units quota (2000 per 10s) exhausted, retry in ~9334ms" } })
    : jawab({ result: { status: "success", transactions: [FX.xrpl[0]], ledger_index_max: 5 } }));
  const h = await xrpl({ ambil, pembatas: pb() }).langkah("r", {});
  assert.equal(h.transfer.length, 1);
  assert.deepEqual(tunggu, [9834]);
  aturTidur((ms) => new Promise((r) => setTimeout(r, ms)));
});

test("heuristik kepemilikan: input bersama Litecoin dan kredensial stake Cardano", async () => {
  const { rekanStakeKoios } = await import("../web/js/inti/rantailain.js");
  const milik = new Set(["ltc1qmilik"]);
  const tx = { txid: "c1", status: { confirmed: true, block_time: 1, block_height: 1 }, vin: [{ prevout: { scriptpubkey_address: "ltc1qmilik", value: 5 } }, { prevout: { scriptpubkey_address: "ltc1qrekan", value: 5 } }], vout: [{ scriptpubkey_address: "ltc1qluar", value: 9 }] };
  const e = esplora({ ambil: async () => jawab([tx]), pembatas: pb() });
  const h = await e.langkah("ltc1qmilik", {}, { milik });
  assert.deepEqual(h.rekan, [{ alamat: "ltc1qrekan", tx: "c1", jenis: "input-bersama" }]);
  const r = rekanStakeKoios([{ tx_hash: "K9", inputs: [{ payment_addr: { bech32: "addr1qmilik" }, stake_addr: "stake1x" }], outputs: [{ payment_addr: { bech32: "addr1qbaru" }, stake_addr: "stake1x" }, { payment_addr: { bech32: "addr1zskrip" }, stake_addr: "stake1x" }, { payment_addr: { bech32: "addr1qlain" }, stake_addr: "stake1y" }] }], new Set(["addr1qmilik"]));
  assert.deepEqual(r.map((x) => x.alamat), ["addr1qbaru"], "alamat skrip dan stake lain tidak ikut");
});
