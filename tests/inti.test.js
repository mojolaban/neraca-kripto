// Tes unit modul inti. Tanpa jaringan; data uji sintetis di tests/fixture/.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";

import { sha256, bitaKeHex, base58, dariBase58, tronDariHex, tronKeHex, normal } from "../web/js/inti/kode.js";
import { bacaCsv, buatPencocok, dariEthLabels, dariDefiLlama, bacaBukuBitcoin, dariPorBinance, gabung, indeks, dariDaftarSanksi, dariDarklist, dariEtherscanLabels } from "../web/js/inti/label.js";
import { KOLOM, barisDariAgregat, jaringan, metrikJaringan, perYurisdiksi, perPeriode, kalender, kategoriAset, konsentrasiTahunan, paparanRisiko, hhi } from "../web/js/inti/analisis.js";
import { dariEtherscanTx, dariEtherscanToken, dariTronTrc20, dariTronTrx, dariMempool } from "../web/js/inti/normalisasi.js";
import { buatPenilai } from "../web/js/inti/nilai.js";
import { buatKlasifikasi, agregatBaru, catat, gabungAgregat, perTahun } from "../web/js/inti/agregat.js";
import { peluangIndonesia, kalibrasi, zonaTerbaik, ACUAN_BAWAAN } from "../web/js/inti/zona.js";
import { pilihSampel, taksir, acak } from "../web/js/inti/sampel.js";
import { tafsirPihak, rincianUnit } from "../web/js/inti/pihak.js";
import { hitungNeraca } from "../web/js/inti/model.js";
import { hasilEtherscan, kursDariFrankfurter, buatPembatas, GalatSumber, etherscan, mempool } from "../web/js/inti/sumber.js";

const fx = (n) => JSON.parse(readFileSync(new URL(`./fixture/${n}.json`, import.meta.url)));
const konf = (n) => JSON.parse(readFileSync(new URL(`../web/data/konfigurasi/${n}.json`, import.meta.url)));
const ALAMAT = fx("alamat");
const ES = fx("etherscan");
const aset = konf("aset");
const entitas = konf("entitas");
const parameter = konf("parameter");
const label = fx("label").label;
const kelas = buatKlasifikasi(entitas, indeks(label));
const nilai = buatPenilai({ aset, harga: fx("harga").seri, kurs: fx("kurs").seri });

test("sha256 cocok dengan node:crypto", () => {
  for (const s of ["", "abc", "a".repeat(1000)]) {
    assert.equal(bitaKeHex(sha256(new TextEncoder().encode(s))), createHash("sha256").update(s).digest("hex"));
  }
});

test("base58 bolak-balik dan alamat TRON dari hex", () => {
  const b = new Uint8Array([0, 0, 1, 2, 255]);
  assert.deepEqual([...dariBase58(base58(b))], [...b]);
  // alamat USDT TRC-20 resmi (publik) dan bentuk hex-nya
  const usdt = "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t";
  const hex = tronKeHex(usdt);
  assert.equal(hex.length, 42);
  assert.ok(hex.startsWith("41"));
  assert.equal(tronDariHex(hex), usdt);
  assert.equal(normal(" 0xABCDEF0000000000000000000000000000000001 "), "0xabcdef0000000000000000000000000000000001");
});

test("label: eth-labels, DefiLlama, buku bitcoin, PoR, gabung, indeks lintas rantai", () => {
  const cocok = buatPencocok(entitas);
  const csv = bacaCsv('address,chainId,label,nameTag\n0xAA00000000000000000000000000000000000001,1,exchange,"Indodax 3"\n0xbb00000000000000000000000000000000000002,250,exchange,Binance 14\n0xee00000000000000000000000000000000000005,43114,exchange,Binance 16\n0xdd00000000000000000000000000000000000004,56,exchange,Binance 15\n0xcc00000000000000000000000000000000000003,1,dex,Random Token\n');
  const el = dariEthLabels(csv, cocok);
  assert.equal(el.length, 4);
  assert.equal(el[0].entitas, "indodax");
  assert.equal(el[1].rantai, "evm");
  assert.equal(el[1].keyakinan, "rendah");
  const bnb = el.find((x) => x.nama === "Binance 15");
  assert.equal(bnb.rantai, "bsc"); // BNB Chain kini ditarik sendiri
  assert.equal(bnb.keyakinan, "sedang");
  assert.equal(el.find((x) => x.nama === "Binance 16").rantai, "avalanche");

  const buku = bacaBukuBitcoin(`module.exports = {\n  indodax: [\n    "bc1qsintetis0000000000000000000000000000a",\n  ],\n}`);
  const dl = dariDefiLlama(`const config = { ethereum: { owners: ["0xAA00000000000000000000000000000000000009"] }, tron: { owners: ['TSintetisIndodaxTron11111111111111'] }, bitcoin: { owners: bitcoinAddressBook.indodax } }`, "indodax", buku);
  assert.deepEqual(dl.map((x) => x.rantai).sort(), ["bitcoin", "ethereum", "tron"]);

  const por = dariPorBinance({ data: [{ network: "ETH", address: "0xbb00000000000000000000000000000000000002" }, { network: "SOL", address: "x" }, { network: "BNB", address: "bnb1sintetisbeacon" }, { network: "BSC", address: "0xdd00000000000000000000000000000000000004" }] });
  assert.equal(por.length, 2);
  assert.equal(por[1].rantai, "bsc");
  const g = gabung(el, por);
  const bb = g.find((x) => x.alamat === "0xbb00000000000000000000000000000000000002" && x.rantai === "ethereum");
  assert.equal(bb.keyakinan, "tinggi");

  const cari = indeks(g);
  const lintas = cari("polygon", "0xAA00000000000000000000000000000000000001");
  assert.equal(lintas.entitas, "indodax");
  assert.equal(lintas.keyakinan, "rendah");
});

test("normalisasi Etherscan: buang gagal dan nol; desimal token", () => {
  const t = dariEtherscanTx("ethereum", ES[`txlist:${ALAMAT.A}`].result);
  assert.equal(t.length, 5); // satu transaksi gagal dibuang
  assert.equal(t[2].jumlah, 5);
  const k = dariEtherscanToken("ethereum", ES[`tokentx:${ALAMAT.A}`].result);
  assert.equal(k[0].jumlah, 1000);
  assert.equal(k[1].jumlah, 15_600_000);
  assert.deepEqual(hasilEtherscan({ status: "0", message: "No transactions found", result: [] }), []);
  assert.throws(() => hasilEtherscan({ status: "0", message: "NOTOK", result: "Max calls per sec rate limit reached" }), GalatSumber);
});

test("normalisasi TRON dan Bitcoin", () => {
  const tg = fx("trongrid");
  const t = dariTronTrc20(tg[`trc20:${ALAMAT.TA}`]);
  assert.equal(t.length, 2);
  assert.equal(t[0].jumlah, 5000);
  const hexA = tronKeHex("TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t");
  const trx = dariTronTrx({ data: [{ txID: "x", block_timestamp: 1709262000000, ret: [{ contractRet: "SUCCESS" }], raw_data: { contract: [{ type: "TransferContract", parameter: { value: { owner_address: hexA, to_address: hexA, amount: 2_500_000 } } }] } }] });
  assert.equal(trx[0].jumlah, 2.5);
  // Peristiwa Approval (izin pakai bernilai maksimum) bukan transfer dan dibuang.
  const izin = dariTronTrc20({ data: [
    { transaction_id: "a1", block_timestamp: 1709262000000, from: "TPengirimSintetis", to: "TPenerimaIzinSintetis", type: "Approval",
      value: "115792089237316195423570985008687907853269984665640564039457584007913129639935", token_info: { address: "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t", symbol: "USDT", decimals: 6 } },
    { transaction_id: "a2", block_timestamp: 1709262000000, from: "TPengirimSintetis", to: "TPenerimaSintetis", type: "Transfer",
      value: "1000000", token_info: { address: "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t", symbol: "USDT", decimals: 6 } }] });
  assert.equal(izin.length, 1);
  assert.equal(izin[0].tx, "a2");
  // Pengaman nilai: transfer di atas batas wajar tidak dinilai.
  assert.equal(nilai({ rantai: "tron", aset: "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t", jumlah: 1e56, waktu: 1709262000 }), null);
  assert.equal(trx[0].dari, "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t");

  const b = dariMempool(fx("mempool"), new Set(["bc1qentitas", "bc1qentitas2"]));
  assert.equal(b.length, 2);
  assert.equal(b[0].dari, "bc1qpengirim");
  assert.equal(b[0].jumlah, 1);
  assert.equal(b[1].ke, "bc1qbesar"); // keluaran asing terbesar
  assert.ok(Math.abs(b[1].jumlah - 0.7001) < 1e-9);
});

test("penilaian: koin asli, stablecoin USD, stablecoin IDR", () => {
  const t = dariEtherscanToken("ethereum", ES[`tokentx:${ALAMAT.A}`].result);
  assert.equal(nilai(t[0]).usd, 1000);
  assert.equal(nilai(t[1]).usd, 1000); // 15,6 juta IDRT / 15.600
  const e = dariEtherscanTx("ethereum", ES[`txlist:${ALAMAT.A}`].result)[1];
  assert.equal(nilai(e).usd, 3000);
  assert.equal(nilai(e).idr, 3000 * 15600);
  assert.equal(nilai({ rantai: "ethereum", aset: "0xtakdikenal", waktu: 1709262000, jumlah: 1 }), null);
});

test("agregat: arah, internal, dedupe antarpedagang Indonesia, kerangka pihak", () => {
  const ag = agregatBaru();
  const pihak = new Map();
  const tr = dariEtherscanTx("ethereum", ES[`txlist:${ALAMAT.A}`].result);
  const hasil = tr.map((t) => catat(ag, pihak, t, kelas, nilai));
  assert.deepEqual(hasil, Array(5).fill("dicatat"));
  const th = perTahun(ag)["2024"];
  assert.equal(th["asing:binance"].masuk, 3000);
  assert.ok(Math.abs(th["tak-berlabel"].masuk - 5.2 * 3000) < 1e-6);
  assert.ok(Math.abs(th["tak-berlabel"].keluar - 3 * 3000) < 1e-6);
  assert.equal(pihak.size, 3);

  // internal: kedua sisi entitas yang sama
  assert.equal(catat(ag, null, { ...tr[0], dari: ALAMAT.A, ke: ALAMAT.A }, kelas, nilai), "internal");
  // dua exchange lokal: dicatat sekali walau muncul dari kedua wallet
  const label2 = [...label, { rantai: "ethereum", alamat: "0x7000000000000000000000000000000000000007", entitas: "tokocrypto", keyakinan: "tinggi" }];
  const k2 = buatKlasifikasi(entitas, indeks(label2));
  const t = { ...tr[0], dari: ALAMAT.A, ke: "0x7000000000000000000000000000000000000007" };
  assert.equal(catat(ag, null, t, k2, nilai), "dicatat");
  assert.equal(catat(ag, null, t, k2, nilai), "ganda");
  assert.equal(catat(ag, null, { ...tr[0], dari: ALAMAT.U1, ke: ALAMAT.OUT }, kelas, nilai), "luar");

  const g = gabungAgregat(ag, ag);
  assert.equal(g.transfer, ag.transfer * 2);
});

test("zona waktu: jam kerja WIB menaikkan peluang Indonesia, jam Amerika menurunkannya", () => {
  const wib = Array.from({ length: 40 }, (_, i) => Date.UTC(2024, 0, 1 + i, 2 + (i % 8)) / 1000);
  const as = Array.from({ length: 40 }, (_, i) => Date.UTC(2024, 0, 1 + i, 15 + (i % 8)) / 1000);
  const pW = peluangIndonesia(wib, 0.5, parameter.zona).p;
  const pA = peluangIndonesia(as, 0.5, parameter.zona).p;
  assert.ok(pW > 0.5, `pW=${pW}`);
  assert.ok(pA < 0.5, `pA=${pA}`);
  assert.equal(peluangIndonesia(wib.slice(0, 3), 0.42, parameter.zona).p, 0.42); // terlalu sedikit stempel
  assert.ok(["7", "8", "6"].includes(zonaTerbaik(wib, ["-5", "0", "1", "7", "8", "6"])));
  assert.equal(kalibrasi(wib, 7, 500), null);
  const k = kalibrasi(Array(600).fill(wib).flat().slice(0, 600), 7, 500);
  assert.equal(k.length, 24);
  assert.ok(Math.abs(k.reduce((a, b) => a + b, 0) - 1) < 1e-9);
  assert.equal(ACUAN_BAWAAN.length, 24);
});

test("sampel: strata pasti, acak berulang, dan penaksir HT tak bias pada populasi buatan", () => {
  const r = acak(7);
  const pop = Array.from({ length: 2000 }, (_, i) => ({ id: i, nilai: 1 + r() * 100 * (i < 10 ? 50 : 1) }));
  const s1 = pilihSampel(pop, { pasti: 10, acakN: 200, semai: 3 });
  const s2 = pilihSampel(pop, { pasti: 10, acakN: 200, semai: 3 });
  assert.deepEqual(s1.map((u) => u.id), s2.map((u) => u.id));
  assert.equal(s1.filter((u) => u.strata === "pasti").length, 10);
  // kelas "asing" = 20% nilai setiap unit, kelas "pribadi" sisanya
  const unit = s1.map((u) => ({ ...u, rincian: { asing: u.nilai * 0.2, pribadi: u.nilai * 0.8 } }));
  const h = taksir(unit, 1990);
  const benar = pop.reduce((a, u) => a + u.nilai, 0);
  assert.ok(Math.abs(h.total / benar - 1) < 0.1, `total ${h.total} vs ${benar}`);
  assert.ok(Math.abs(h.kelas.asing.rasio - 0.2) < 1e-9);
  assert.ok(h.kelas.asing.se < 1e-9); // rasio konstan → standard error nol
});

test("pihak lawan: alamat setoran Indonesia, setoran asing, dompet pribadi", () => {
  const riw = (a) => [
    ...dariEtherscanTx("ethereum", ES[`txlist:${a}`]?.result || []),
    ...dariEtherscanToken("ethereum", ES[`tokentx:${a}`]?.result || []),
  ];
  const dep = tafsirPihak({ alamat: ALAMAT.DEP, arah: "masuk", entitas: "indodax", transfer: riw(ALAMAT.DEP), kelas, nilai, parameter });
  assert.equal(dep.peran, "setoran-id");
  assert.equal(dep.porsi.pribadi, 1);
  assert.equal(dep.stempelKalibrasi.length, 10);
  assert.ok(dep.p.tengah > parameter.p_nasabah.tengah, "setoran pada jam WIB menaikkan peluang");
  const out = tafsirPihak({ alamat: ALAMAT.OUT, arah: "keluar", entitas: "indodax", transfer: riw(ALAMAT.OUT), kelas, nilai, parameter });
  assert.equal(out.peran, "setoran-asing");
  assert.deepEqual(out.porsi, { layanan_asing: 1 });
  const p = tafsirPihak({ alamat: ALAMAT.P, arah: "keluar", entitas: "indodax", transfer: riw(ALAMAT.P), kelas, nilai, parameter });
  assert.equal(p.peran, "pribadi");
  const rinci = rincianUnit(dep, 100);
  assert.equal(rinci.pribadi, 100);
  assert.ok(rinci["pribadi_id:rendah"] <= rinci["pribadi_id:tinggi"]);
});

test("model neraca: definisi A ≥ B, rentang terurut, prior dipakai tanpa sampel", () => {
  const ag = agregatBaru();
  for (const a of [ALAMAT.A]) {
    for (const t of [...dariEtherscanTx("ethereum", ES[`txlist:${a}`].result), ...dariEtherscanToken("ethereum", ES[`tokentx:${a}`].result)]) catat(ag, new Map(), t, kelas, nilai);
  }
  const n = hitungNeraca({ ag, konfigurasi: entitas, parameter });
  const t = n.tahunan[0];
  assert.equal(t.tahun, "2024");
  assert.deepEqual(t.sumber_rasio, ["prior"]);
  for (const arah of ["masuk", "keluar"]) {
    assert.ok(t.A[arah].rendah <= t.A[arah].tengah && t.A[arah].tengah <= t.A[arah].tinggi);
    for (const s of ["rendah", "tengah", "tinggi"]) assert.ok(t.B[arah][s] <= t.A[arah][s] + 1e-9);
  }
  // arus berlabel ke Binance (3000 masuk) selalu masuk definisi A penuh
  assert.ok(t.A.masuk.rendah >= 3000);
  assert.ok(n.kumulatif_idr.A.bruto.tengah > 0);
});

test("sumber: pembatas kuota dan parser kurs Frankfurter v1/v2", async () => {
  const pb = buatPembatas({ qps: 1000, kuota: 2, nama: "uji" });
  await pb.tunggu(); await pb.tunggu();
  await assert.rejects(pb.tunggu(), (e) => e.status === "kuota");
  assert.deepEqual(kursDariFrankfurter([{ date: "2024-01-02", base: "USD", quote: "IDR", rate: 15500 }]), { "2024-01-02": 15500 });
  assert.deepEqual(kursDariFrankfurter({ rates: { "2024-01-02": { IDR: 15501 } } }), { "2024-01-02": 15501 });
});

test("Etherscan: batas per detik diulang, kuota harian tidak", async () => {
  assert.throws(() => hasilEtherscan({ status: "0", message: "NOTOK", result: "Max calls per sec rate limit reached (3/sec)" }), (e) => e.status === "laju" && e.dapatDiulang);
  assert.throws(() => hasilEtherscan({ status: "0", message: "NOTOK", result: "Max daily rate limit reached. 110000/day" }), (e) => e.status === "kuota");
  let n = 0;
  const ambil = async () => ({ ok: true, status: 200, text: async () => JSON.stringify(++n < 3 ? { status: "0", message: "NOTOK", result: "Max calls per sec rate limit reached (3/sec)" } : { status: "1", message: "OK", result: [{ blockNumber: "1" }] }) });
  const es = etherscan({ kunci: "uji", ambil, pembatas: buatPembatas({ qps: 1000, nama: "uji" }) });
  const t0 = Date.now();
  const hasil = await es.txlist(1, "0x00", 0);
  assert.equal(hasil.length, 1);
  assert.equal(n, 3);
  assert.ok(Date.now() - t0 >= 1000, "ada jeda sebelum mengulang");
});

test("Bitcoin: Esplora bergiliran, kuota per penyedia, dan berhenti bila semua gagal", async () => {
  const dipanggil = [];
  const ok = async (url) => { dipanggil.push(new URL(url).hostname); return { ok: true, status: 200, text: async () => "[]" }; };
  const pM = buatPembatas({ qps: 1000, kuota: 2, nama: "mempool" }), pB = buatPembatas({ qps: 1000, kuota: 3, nama: "blockstream" });
  const mp = mempool({ ambil: ok, pembatas: { "mempool.space": pM, "blockstream.info": pB } });
  for (let i = 0; i < 5; i++) assert.deepEqual(await mp.txs("bc1qx"), []);
  assert.deepEqual(dipanggil.slice(0, 4), ["mempool.space", "blockstream.info", "mempool.space", "blockstream.info"], "bergiliran");
  assert.equal(dipanggil.filter((h) => h === "blockstream.info").length, 3, "lanjut di blockstream setelah kuota mempool habis");
  await assert.rejects(mp.txs("bc1qx"), (e) => e.status === "kuota");

  const gagal = [];
  const ambil = async (url) => {
    gagal.push(new URL(url).hostname);
    if (url.includes("mempool.space")) throw new TypeError("fetch failed");
    return { ok: true, status: 200, text: async () => "[]" };
  };
  const mp2 = mempool({ ambil, pembatas: buatPembatas({ qps: 1000, nama: "uji" }), batasGagal: 1 });
  assert.deepEqual(await mp2.txs("bc1qx"), []);
  assert.deepEqual(await mp2.txs("bc1qx"), []);
  assert.equal(gagal.filter((h) => h === "mempool.space").length, 3, "penyedia yang gagal tidak dicoba lagi");
  const mati = mempool({ ambil: async () => { throw new TypeError("fetch failed"); }, pembatas: buatPembatas({ qps: 1000, nama: "uji" }), dasar: ["https://a.test", "https://b.test"], batasGagal: 1 });
  await assert.rejects(mati.txs("bc1qx"), (e) => e.status === "tak-terjangkau");
});

test("BlockCypher: konversi ke bentuk Esplora dan masukan/keluaran terpotong dilengkapi", async () => {
  const halaman = {
    "/addrs/bc1qa/full": { hasMore: false, n_tx: 1, txs: [{ hash: "t1", block_height: 800000, confirmed: "2024-01-01T00:00:00Z",
      inputs: [{ addresses: ["bc1qlawan"], output_value: 9000 }], outputs: [{ addresses: ["bc1qa"], value: 5000 }],
      next_outputs: "https://api.blockcypher.com/v1/btc/main/txs/t1?outstart=1" }] },
    "/txs/t1": { outputs: [{ addresses: ["bc1qkembali"], value: 3900 }] },
  };
  const ambil = async (url) => {
    const u = new URL(url); const k = Object.keys(halaman).find((x) => u.pathname.endsWith(x));
    return { ok: true, status: 200, text: async () => JSON.stringify(halaman[k]) };
  };
  const { blockcypher } = await import("../web/js/inti/sumber.js");
  const h = await blockcypher({ ambil, pembatas: buatPembatas({ qps: 1000, nama: "bcy" }) }).alamat("bc1qa");
  assert.equal(h.adaLagi, false);
  const t = h.txs[0];
  assert.equal(t.txid, "t1"); assert.equal(t.status.confirmed, true); assert.equal(t.status.block_time, 1704067200);
  assert.deepEqual(t.vout.map((o) => o.value), [5000, 3900]);
  const tr = dariMempool(h.txs, new Set(["bc1qa"]));
  assert.equal(tr.length, 1); assert.equal(tr[0].dari, "bc1qlawan"); assert.equal(tr[0].ke, "bc1qa"); assert.equal(tr[0].jumlah, 0.00005);
});

test("label OSINT: sanksi OFAC, darklist, etherscan-labels", () => {
  const s = dariDaftarSanksi("0x8589427373D6D84E98730D7795D8f6f8731FDA16\nTA3rH2A7iHnm6pKH8gr9cK1EZnShnmZdFg\n12QtD5BFwRsdNsAZY76UVE1xyCGNTojH9h\nbukan-alamat\n", { bitcoin: true });
  assert.deepEqual(s.map((x) => x.rantai), ["ethereum", "tron", "bitcoin"]);
  assert.ok(s.every((x) => x.protokol === "sanksi" && x.keyakinan === "tinggi"));
  assert.equal(dariDaftarSanksi("12QtD5BFwRsdNsAZY76UVE1xyCGNTojH9h").length, 0, "Bitcoin hanya bila diminta");
  const d = dariDarklist([{ address: "0x09750ad360fdb7a2ee23669c4503c974d86d8694", comment: "phishing" }, { address: "x" }]);
  assert.equal(d.length, 1); assert.equal(d[0].protokol, "phishing");
  const cocok = buatPencocok(entitas);
  const e = dariEtherscanLabels({ "0xAB00000000000000000000000000000000000001": { name: "Indodax 2", labels: ["exchange"] }, "0xab00000000000000000000000000000000000002": { name: "Random", labels: ["token"] } }, "polygon", cocok);
  assert.equal(e.length, 1); assert.equal(e[0].entitas, "indodax"); assert.equal(e[0].rantai, "polygon");
  // alamat sanksi terklasifikasi sebagai risiko
  const k = buatKlasifikasi(entitas, indeks(s));
  assert.equal(k("ethereum", "0x8589427373d6d84e98730d7795d8f6f8731fda16").kunci, "protokol:sanksi");
});

test("analisis: jaringan, metrik, yurisdiksi, periode, kalender, aset, konsentrasi, risiko", () => {
  const ag = agregatBaru();
  const label2 = [...label, { rantai: "ethereum", alamat: "0x8589427373d6d84e98730d7795d8f6f8731fda16", protokol: "sanksi", keyakinan: "tinggi" }];
  const k2 = buatKlasifikasi(entitas, indeks(label2));
  const tr = [...dariEtherscanTx("ethereum", ES[`txlist:${ALAMAT.A}`].result), ...dariEtherscanToken("ethereum", ES[`tokentx:${ALAMAT.A}`].result)];
  tr.push({ ...tr[0], tx: "0xrisiko", dari: "0x8589427373d6d84e98730d7795d8f6f8731fda16", ke: ALAMAT.A });
  for (const t of tr) catat(ag, new Map(), t, k2, nilai);
  const B = barisDariAgregat(ag.arus);
  assert.equal(B[0].length, KOLOM.length);
  const jar = jaringan(B, entitas);
  assert.ok(jar.simpul.some((s) => s.jenis === "asing" && s.nama));
  assert.ok(jar.simpul.some((s) => s.jenis === "risiko"));
  const m = metrikJaringan(jar);
  assert.equal(m.simpul_lokal, 1);
  assert.ok(m.hhi_lawan > 0 && m.hhi_lawan <= 10000);
  assert.ok(m.porsi_tak_berlabel > 0 && m.porsi_tak_berlabel < 1);
  assert.equal(m.timbal_balik, 1, "Binance menerima dan mengirim");
  const y = perYurisdiksi(B, entitas);
  assert.equal(y[0].yurisdiksi, "GLOBAL");
  const periode = JSON.parse(readFileSync(new URL("../web/data/konfigurasi/periode.json", import.meta.url)));
  const p = perPeriode(B, periode.periode);
  const pmk68 = p.find((x) => x.id === "pmk68");
  assert.ok(pmk68.bulan >= 1 && pmk68.total > 0, "data 2024 jatuh di periode PMK 68");
  assert.equal(p.find((x) => x.id === "bappebti").total, 0);
  assert.equal(kalender(B).length, 2);
  const ka = kategoriAset(ag.aset, periode.kategori_aset, aset);
  assert.ok(ka[0]["stablecoin-usd"] > 0 && ka[0]["stablecoin-idr"] > 0 && ka[0].eth > 0);
  assert.equal(konsentrasiTahunan(B)[0].tahun, "2024");
  const k = konsentrasiTahunan(B, entitas)[0];
  assert.ok(Math.abs(k.porsi_top1 + k.porsi_2_5 + k.porsi_sisa - 1) < 1e-9);
  assert.ok(k.teratas.length >= 1 && k.teratas[0].nama && k.teratas[0].pangsa === k.porsi_top1);
  const r = paparanRisiko(B, entitas);
  assert.equal(r.length, 1); assert.equal(r[0].kategori, "sanksi");
  assert.equal(hhi([1, 1]), 5000);
  // periode tidak tumpang tindih dan berurutan
  for (let i = 1; i < periode.periode.length; i++) assert.ok(periode.periode[i].mulai > periode.periode[i - 1].akhir);
});

test("normalisasi: jumlah di bawah satu unit dengan 16–18 digit tetap dibagi desimalnya", () => {
  const satu = (value, d = 18) => dariEtherscanTx("ethereum", [{ hash: "0x1", from: "0xa", to: "0xb", value, timeStamp: "1", blockNumber: "1" }], d)[0].jumlah;
  assert.equal(satu("50000000000000000"), 0.05);
  assert.equal(satu("9000000000000000"), 0.009);
  assert.equal(satu("1500000000000000000"), 1.5);
  assert.equal(satu("123456789012345678901"), 123.45678901);
  const tok = dariEtherscanToken("ethereum", [{ hash: "0x2", from: "0xa", to: "0xb", value: "250000000000000000", tokenDecimal: "18", contractAddress: "0xc", tokenSymbol: "LINK", timeStamp: "1", blockNumber: "1" }])[0];
  assert.equal(tok.jumlah, 0.25);
});

test("model neraca: arus ke exchange luar negeri dan arus bruto teramati per tahun", () => {
  const konfigurasi = { entitas: [{ id: "binance", jenis: "asing", p_id: { rendah: 0.01, tengah: 0.02, tinggi: 0.04 } }] };
  const parameter = JSON.parse(readFileSync(new URL("../web/data/konfigurasi/parameter.json", import.meta.url)));
  const ag = agregatBaru();
  ag.arus["2024-05|indodax|tron|asing:binance"] = [100, 1600000, 1, 300, 4800000, 2];
  const { tahunan } = hitungNeraca({ ag, konfigurasi, parameter });
  const t = tahunan[0];
  assert.equal(t.ke_exchange_asing.keluar.tengah, 300);
  assert.equal(t.bruto_teramati.usd, 400);
  assert.equal(t.bruto_teramati.idr, 6400000);
  assert.ok(t.A.keluar.tengah - t.B.keluar.tengah < t.ke_exchange_asing.keluar.tengah);
});

test("riwayat Bitcoin beralih ke blockchain.info saat kuota mempool habis", async () => {
  const { riwayatPihak } = await import("../web/js/inti/riwayat.js");
  const { GalatSumber } = await import("../web/js/inti/sumber.js");
  const A = "bc1qsintetis0000000000000000000000000000a", L = "bc1qsintetis0000000000000000000000000000b";
  const tx = { txid: "aa", status: { confirmed: true, block_time: 1700000000 }, vin: [{ prevout: { scriptpubkey_address: L, value: 5000 } }], vout: [{ scriptpubkey_address: A, value: 4000 }] };
  let beralih = 0;
  const klien = {
    mp: { txs: async () => { throw new GalatSumber("Kuota mempool habis (0).", { status: "kuota" }); } },
    bci: { rawaddr: async () => ({ n_tx: 1, txs: [tx] }) },
    saatBeralih: () => beralih++,
  };
  const out = await riwayatPihak({ rantai: "bitcoin", alamat: A, aset: {}, klien, halaman: 1 });
  assert.equal(out.length, 1);
  assert.equal(beralih, 1);
  const tanpaBci = { mp: klien.mp, bci: null };
  await assert.rejects(riwayatPihak({ rantai: "bitcoin", alamat: A, aset: {}, klien: tanpaBci, halaman: 1 }), /Kuota/);
});

test("label: CMC Proof of Reserves, Spellbook, dan baris manual protokol", async () => {
  const L = await import("../web/js/inti/label.js");
  const cmc = L.dariCmcAssets({ data: [
    { wallet_address: "bc1qsintetis000000000000000000000000000000", platform: { name: "Bitcoin" } },
    { wallet_address: "0x00000000000000000000000000000000000000aa", platform: { name: "Ethereum" } },
    { wallet_address: "0x00000000000000000000000000000000000000aa", platform: { name: "Ethereum" } },
    { wallet_address: "rSintetis", platform: { name: "XRP Ledger" } },
  ] }, "indodax");
  assert.equal(cmc.length, 2);
  assert.ok(cmc.every((x) => x.entitas === "indodax" && x.sumber === "cmc-por"));
  const cocok = (n) => (/^indodax/i.test(n) ? "indodax" : null);
  const sb = L.dariSpellbook(`    , (0x00000000000000000000000000000000000000bb, 'Indodax', 'Indodax 1', 'x', date '2022-08-28')
    , (0x00000000000000000000000000000000000000cc, 'Binance', 'Binance 1', 'x', date '2022-08-28')`, "evm", cocok);
  assert.equal(sb.length, 1); assert.equal(sb[0].keyakinan, "sedang");
  const m = L.dariManual([{ rantai: "evm", alamat: "0x00000000000000000000000000000000000000DD", entitas: "protokol:phishing", peran: "Peretas", keyakinan: "tinggi" }]);
  assert.equal(m[0].protokol, "phishing"); assert.equal(m[0].entitas, undefined);
});

test("Bitcoin: penyedia Esplora berkunci ikut digilir dengan header token", async () => {
  const dipanggil = [];
  const ambil = async (url, o = {}) => {
    dipanggil.push([new URL(url).hostname, o.headers?.authorization || ""]);
    if (url.includes("login.blockstream.com")) return { ok: true, status: 200, text: async () => JSON.stringify({ access_token: "tok", expires_in: 300 }) };
    if (url.includes("mempool.space")) throw new TypeError("fetch failed");
    return { ok: true, status: 200, text: async () => "[]" };
  };
  const { tokenBlockstream, DASAR_BLOCKSTREAM_ENT } = await import("../web/js/inti/sumber.js");
  const mp = mempool({ ambil, dasar: ["https://mempool.space/api"], batasGagal: 1, pembatas: buatPembatas({ qps: 1000, nama: "uji" }),
    tambahan: [{ dasar: DASAR_BLOCKSTREAM_ENT, pembatas: buatPembatas({ qps: 1000, nama: "ent" }), header: tokenBlockstream({ ambil, id: "a", rahasia: "b" }) }] });
  assert.deepEqual(await mp.txs("bc1qx"), []);
  assert.ok(dipanggil.some(([h, a]) => h === "enterprise.blockstream.info" && a === "Bearer tok"));
});

test("perluasan label: input bersama Bitcoin, CoinJoin dilewati, dan dompet internal", async () => {
  const P = await import("../web/js/inti/perluas.js");
  const tx = (txid, ins, outs) => ({ txid, status: { confirmed: true }, vin: ins.map((a) => ({ prevout: { scriptpubkey_address: a, value: 1000 } })), vout: outs.map(([a, v]) => ({ scriptpubkey_address: a, value: v })) });
  const milik = new Map([["bc1qsintetisindodax1", "indodax"], ["bc1qsintetisbinance1", "binance"]]);
  const kl = {};
  const n = P.inputBersama([
    tx("t1", ["bc1qsintetisindodax1", "bc1qsintetisbaru1"], [["bc1qluar", 1500]]),
    tx("t2", ["bc1qsintetisindodax1", "bc1qsintetisbinance1", "bc1qcampur"], [["bc1qluar", 1500]]), // pemilik bertentangan
    tx("t3", ["bc1qsintetisindodax1", "bc1qcoinjoin"], [["a", 100], ["b", 100], ["c", 100], ["d", 7], ["e", 9]]), // mirip CoinJoin
  ], milik, kl);
  assert.equal(n, 1);
  const lb = P.labelDariKluster(kl);
  assert.equal(lb.length, 1);
  assert.equal(lb[0].alamat, "bc1qsintetisbaru1");
  assert.equal(lb[0].keyakinan, "sedang");
  assert.deepEqual(lb[0].bukti, ["t1"]);

  const X = "0x00000000000000000000000000000000000000c0";
  const H = "0x00000000000000000000000000000000000000a1";
  const U = "0x00000000000000000000000000000000000000b2";
  const kelas = (r, a) => (a === H ? { kelas: "id", entitas: { id: "indodax" } } : { kelas: "tak-berlabel" });
  const nilai = (t) => ({ usd: t.jumlah });
  const tr = (h, dari, ke, jumlah) => ({ rantai: "ethereum", tx: h, dari, ke, jumlah });
  const internal = P.ujiDompetInternal({ alamat: X, transfer: [tr("h1", H, X, 40000), tr("h2", X, H, 30000), tr("h3", H, X, 20000), tr("h4", X, H, 9000), tr("h5", U, X, 100)], kelas, nilai, minUsd: 50000 });
  assert.equal(internal.entitas, "indodax");
  assert.ok(internal.porsi > 0.99);
  // alamat setoran nasabah: dana datang dari banyak wallet pribadi
  const setoran = P.ujiDompetInternal({ alamat: X, transfer: [tr("s1", U, X, 30000), tr("s2", U, X, 30000), tr("s3", X, H, 60000), tr("s4", U, X, 1)], kelas, nilai, minUsd: 50000 });
  assert.equal(setoran, null);
  const kand = P.pilihKandidat(new Map([["ethereum:" + X, { e: "indodax", t: { 2025: [60000, 40000, 5] } }], ["ethereum:" + U, { e: "indodax", t: { 2025: [100, 0, 1] } }]]), { perEntitas: 5, minUsd: 50000 });
  assert.deepEqual(kand.map((k) => k.alamat), [X]);
});

test("label publik Tronscan dicocokkan dengan pola entitas", async () => {
  const { dariTronscanTag } = await import("../web/js/inti/perluas.js");
  const cocok = (t) => (/^binance/i.test(t) ? { entitas: "binance" } : /^pintu/i.test(t) ? { entitas: "pintu" } : null);
  const h = dariTronscanTag([
    { address: "TSintetisA1111111111111111111111111", addressTag: "Binance-Hot 3" },
    { address: "TSintetisB1111111111111111111111111", addressTag: "Pintu" },
    { address: "TSintetisC1111111111111111111111111", addressTag: "TSintetisC1111111111111111111111111" },
    { address: "TSintetisD1111111111111111111111111", addressTag: "Exchange Tak Dikenal" },
  ], cocok);
  assert.deepEqual(h.label.map((l) => l.entitas), ["binance", "pintu"]);
  assert.ok(h.label.every((l) => l.rantai === "tron" && l.keyakinan === "sedang"));
  assert.deepEqual(h.takDikenal.map((x) => x.tag), ["Exchange Tak Dikenal"]);
});

test("pembatas: penolakan 429 beruntun dianggap kuota harian habis", async () => {
  const { buatPembatas, GalatSumber } = await import("../web/js/inti/sumber.js");
  const pb = buatPembatas({ qps: 1e6, nama: "uji", batasDitolak: 2 });
  pb.catat(false, 429); pb.catat(true); pb.catat(false, 429);
  await pb.tunggu();
  pb.catat(false, 429);
  await assert.rejects(pb.tunggu(), (e) => e instanceof GalatSumber && e.status === "kuota");
});

test("kuota harian: jatah tahap dikurangi pemakaian hari yang sama, buku diganti saat hari berganti", async () => {
  const { bukuHariIni, jatah, tambahkan } = await import("../web/js/inti/kuota.js");
  const batas = { trongrid: 85000 };
  const pagi = bukuHariIni(null, new Date("2026-12-03T20:12:00Z"));
  assert.equal(jatah(pagi, "trongrid", 40000, batas), 40000);
  assert.equal(jatah(pagi, "mempool", 1500, batas), 1500, "penyedia tanpa batas harian memakai anggaran tahap");
  // jalan terjadwal memakai 52.600; jalan manual pada hari UTC yang sama hanya mendapat sisa
  const sore = bukuHariIni(tambahkan(pagi, { trongrid: 52600, mempool: 900 }), new Date("2026-12-03T23:00:00Z"));
  assert.equal(jatah(sore, "trongrid", 40000, batas), 32400);
  assert.equal(jatah(bukuHariIni(tambahkan(sore, { trongrid: 40000 }), new Date("2026-12-03T23:59:00Z")), "trongrid", 12000, batas), 0);
  // hari berikutnya mulai dari nol
  const besok = bukuHariIni(tambahkan(sore, { trongrid: 40000 }), new Date("2026-12-04T00:01:00Z"));
  assert.equal(besok.tanggal, "2026-12-04");
  assert.equal(jatah(besok, "trongrid", 40000, batas), 40000);
  // tambahkan idempoten terhadap buku awal (simpan berulang dengan angka kumulatif)
  assert.deepEqual(tambahkan(pagi, { trongrid: 10 }).terpakai, tambahkan(pagi, { trongrid: 10 }).terpakai);
});

test("pembatas: 403 beruntun (blokir sementara TronGrid) juga menghentikan penyedia", async () => {
  const { buatPembatas } = await import("../web/js/inti/sumber.js");
  const pb = buatPembatas({ qps: 1000, nama: "trongrid" });
  pb.catat(false, 403); pb.catat(false, 429); assert.equal(pb.diblokir, false);
  pb.catat(false, 403); assert.equal(pb.diblokir, true);
  await assert.rejects(pb.tunggu(), (e) => e.status === "kuota");
});

test("audit: status tahap, penyedia gabungan, dan implikasi bagi estimasi", async () => {
  const { susunAudit } = await import("../web/js/inti/audit.js");
  const kini = new Date("2026-12-05T22:00:00Z");
  const lap = (tahap, penyedia, hasil) => ({ tahap, jalan: "1", mulai: "2026-12-05T20:00:00Z", selesai: "2026-12-05T20:30:00Z", penyedia, hasil, peringatan: [] });
  const a = susunAudit({
    kini,
    langkah: { label: "success", harga: "success", perluas: "success", tarik: "success", sampel: "success", olah: "success" },
    laporan: {
      label: lap("label", {}, { jumlah: 48000, sumber: { "eth-labels": 30000, cmc: "gagal: 403" } }),
      tarik: lap("tarik", { trongrid: { panggilan: 40, berhasil: 10, gagal: 30, ulang: 90, status: { 429: 90 }, diblokir: true }, etherscan: { panggilan: 200, berhasil: 200, gagal: 0, ulang: 2, status: {} } }, { transfer: 5000, alamat_sasaran: 100, alamat_selesai: 60, alamat_galat: 2 }),
      sampel: lap("sampel", { etherscan: { panggilan: 3000, berhasil: 2990, gagal: 10, ulang: 5, status: {} } }, { baru: 1800, tersimpan: 1700, rantai_dilewati: ["tron"] }),
      olah: lap("olah", {}, { disusun: true, transfer_dicatat: 3200000, tambah: 5000 }),
    },
    kuota: { tanggal: "2026-12-05", terpakai: { etherscan: 3200, trongrid: 84000 } },
    batas: { etherscan: 90000, trongrid: 85000 },
    labelRingkas: { dibuat: "2026-12-05T20:05:00Z", jumlah: 48000, sumber: { "eth-labels": 30000, cmc: "gagal: 403" } },
    hargaTerakhir: { BTC: "2026-12-05", kurs: "2026-11-28" },
    riwayatLama: [{ tanggal: "2026-12-04T22:00:00Z", jalan: "0", status: "lengkap" }],
    jalan: { id: "1" },
  });
  const st = Object.fromEntries(a.tahap.map((t) => [t.id, t.status]));
  assert.equal(st.tarik, "sebagian", "lebih dari 5% panggilan gagal");
  assert.equal(st.sampel, "sebagian", "ada chain yang dilewati");
  assert.equal(st.olah, "berhasil");
  assert.equal(st.harga, "berhasil");
  const etherscan = a.penyedia.find((p) => p.id === "etherscan");
  assert.equal(etherscan.panggilan, 3200, "statistik penyedia dijumlah lintas tahap");
  assert.deepEqual(etherscan.rantai, ["Ethereum", "Polygon", "Arbitrum"]);
  const teks = a.implikasi.map((i) => i.apa).join(" | ");
  assert.match(teks, /TronGrid menolak/);
  assert.ok(a.implikasi.find((i) => /TronGrid menolak/.test(i.apa)).tingkat === "sedang", "tanpa penyedia pengganti untuk TRON");
  assert.match(teks, /Sampling counterparty untuk TRON dilewati/);
  assert.match(teks, /40 dari 100 wallet/);
  assert.match(teks, /Kuota harian TronGrid hampir habis/);
  assert.match(teks, /Kurs IDR\/USD terakhir diperbarui 7 hari lalu/);
  assert.match(teks, /Sumber label cmc gagal/);
  assert.equal(a.status, "sebagian");
  assert.equal(a.riwayat.length, 2);
  assert.ok(a.implikasi.every((i) => ["tinggi", "sedang", "rendah"].includes(i.tingkat) && i.dampak && i.tindak));
});

test("Bitcoin: penyedia Esplora yang gagal beruntun diistirahatkan lalu dicoba lagi", async () => {
  const { mempool, buatPembatas } = await import("../web/js/inti/sumber.js");
  const dipanggil = [];
  // dua penyedia × tiga percobaan gagal semua (jaringan putus), lalu jaringan pulih
  const ambil = async (url) => { dipanggil.push(new URL(url).hostname); if (dipanggil.length <= 6) throw new TypeError("fetch failed"); return { ok: true, status: 200, text: async () => "[]" }; };
  const mp = mempool({ ambil, pembatas: buatPembatas({ qps: 1000, nama: "uji" }), dasar: ["https://a.test", "https://b.test"], batasGagal: 1, jedaPulih: 40, tidurMaks: 200 });
  assert.deepEqual(await mp.txs("bc1qx"), [], "menunggu penyedia pulih, bukan langsung menyerah");
  assert.equal(dipanggil.length, 7, "dicoba lagi setelah istirahat");
  // tanpa jedaPulih: perilaku lama, penyedia dibuang untuk sisa jalan
  const lama = mempool({ ambil: async () => { throw new TypeError("fetch failed"); }, pembatas: buatPembatas({ qps: 1000, nama: "uji" }), dasar: ["https://a.test"], batasGagal: 1 });
  await assert.rejects(lama.txs("bc1qx"), (e) => e.status === "tak-terjangkau");
});

test("EVM: Base lewat Blockscout, Etherscan dialihkan ke Blockscout saat kuota habis", async () => {
  const { klienEvm, klienBlockscout, etherscan, buatPembatas } = await import("../web/js/inti/sumber.js");
  const aset = { rantai: {
    ethereum: { jenis: "evm", chainid: 1, sumber: "etherscan", blockscout: "https://eth.blockscout.test" },
    base: { jenis: "evm", chainid: 8453, sumber: "blockscout", blockscout: "https://base.blockscout.test" },
    tron: { jenis: "tron" },
  } };
  const host = [];
  let esHabis = false;
  const ambil = async (url) => {
    const u = new URL(url); host.push(u.hostname + ":" + u.searchParams.get("action"));
    if (u.hostname === "api.etherscan.io") {
      const j = esHabis ? { status: "0", message: "NOTOK", result: "Max daily rate limit reached" } : { status: "1", message: "OK", result: [{ hash: "0xa", blockNumber: "5", from: "0x1", to: "0x2", value: "1" }] };
      return { ok: true, status: 200, text: async () => JSON.stringify(j) };
    }
    const baris = u.searchParams.get("action") === "txlistinternal" ? [{ transactionHash: "0xb", blockNumber: "7", from: "0x1", to: "0x2", value: "1" }] : [];
    return { ok: true, status: 200, text: async () => JSON.stringify({ status: baris.length ? "1" : "0", message: baris.length ? "OK" : "No transactions found", result: baris }) };
  };
  const es = etherscan({ kunci: "uji", ambil, pembatas: buatPembatas({ qps: 1000, nama: "es" }) });
  const evm = klienEvm({ es, bs: klienBlockscout({ aset, ambil, pembatas: buatPembatas({ qps: 1000, nama: "bs" }) }), aset });
  assert.equal((await evm.txlist(1, "0x1"))[0].hash, "0xa", "Ethereum lewat Etherscan");
  assert.equal(evm.penyedia("ethereum"), "etherscan");
  const internal = await evm.internal(8453, "0x1");
  assert.equal(internal[0].hash, "0xb", "transactionHash Blockscout dipetakan ke hash");
  assert.ok(host.includes("base.blockscout.test:txlistinternal"), "Base selalu lewat Blockscout");
  esHabis = true;
  assert.deepEqual(await evm.tokentx(1, "0x1"), [], "kuota Etherscan habis: dialihkan ke Blockscout Ethereum");
  assert.ok(host.includes("eth.blockscout.test:tokentx"));
  assert.equal(evm.penyedia("ethereum"), "blockscout:ethereum");
});

test("EVM: Blockscout PRO API dengan kunci, Routescan sebagai cadangan saat host publik menolak", async () => {
  const { klienBlockscout, buatPembatas } = await import("../web/js/inti/sumber.js");
  const aset = { rantai: { optimism: { jenis: "evm", chainid: 10, sumber: "blockscout", blockscout: "https://optimism.blockscout.test", routescan: true } } };
  const url = [];
  const ok = (baris) => ({ ok: true, status: 200, text: async () => JSON.stringify({ status: "1", message: "OK", result: baris }) });
  // dengan kunci: PRO API terpadu, chain_id dan apikey ikut dikirim
  const pro = klienBlockscout({ aset, kunci: "proapi_uji", ambil: async (u) => { url.push(u); return ok([{ hash: "0xp", blockNumber: "1", from: "0x1", to: "0x2", value: "1" }]); }, pembatas: () => buatPembatas({ qps: 1000, nama: "bs" }), pembatasRoutescan: buatPembatas({ qps: 1000, nama: "rs" }) });
  assert.equal((await pro.optimism.txlist("0x1"))[0].hash, "0xp");
  const u0 = new URL(url[0]);
  assert.equal(u0.hostname, "api.blockscout.com");
  assert.equal(u0.searchParams.get("chain_id"), "10");
  assert.equal(u0.searchParams.get("apikey"), "proapi_uji");
  // tanpa kunci: host publik menjawab 403 terus, lalu Routescan dipakai untuk sisa jalan
  url.length = 0;
  const ambil = async (u) => { url.push(u); return new URL(u).hostname.endsWith("blockscout.test") ? { ok: false, status: 403, text: async () => "" } : ok([{ hash: "0xr", blockNumber: "2", from: "0x1", to: "0x2", value: "1" }]); };
  const bs = klienBlockscout({ aset, ambil, pembatas: () => buatPembatas({ qps: 1000, nama: "bs", batasDitolak: 1 }), pembatasRoutescan: buatPembatas({ qps: 1000, nama: "rs" }) });
  assert.equal((await bs.optimism.tokentx("0x1"))[0].hash, "0xr");
  assert.ok(url.some((u) => u.startsWith("https://api.routescan.io/v2/network/mainnet/evm/10/etherscan/api?")));
  const n = url.length;
  await bs.optimism.txlist("0x1");
  assert.equal(url.length, n + 1, "setelah beralih, host publik tidak dicoba lagi");
});

test("EVM: Base berlapis: PRO API 402, host publik 401, Routescan tidak mendukung, lalu Alchemy", async () => {
  const { klienBlockscout, buatPembatas } = await import("../web/js/inti/sumber.js");
  const aset = { rantai: { base: { jenis: "evm", chainid: 8453, sumber: "blockscout", blockscout: "https://base.blockscout.test", routescan: true } } };
  const url = [];
  const badan = [];
  const ambil = async (u, opsi = {}) => {
    url.push(u);
    const h = new URL(u).hostname;
    if (h === "api.blockscout.com") return { ok: false, status: 402, text: async () => JSON.stringify({ message: "Featured chain 8453 requires one of the following plans: Builder" }) };
    if (h.endsWith("blockscout.test")) return { ok: false, status: 401, text: async () => "" };
    if (h === "api.routescan.io") return { ok: true, status: 200, text: async () => JSON.stringify({ status: "0", message: "NOTOK", result: "chain not supported" }) };
    if (h === "base-mainnet.g.alchemy.com") {
      const p = JSON.parse(opsi.body).params[0];
      badan.push(p);
      const keluar = p.fromAddress ? [{ hash: "0xa1", blockNum: "0x10", from: "0x1", to: "0x9", category: p.category[0], rawContract: { value: "0x2386f26fc10000", address: p.category[0] === "erc20" ? "0xUSDC" : null, decimal: p.category[0] === "erc20" ? "0x6" : null }, asset: "USDC", uniqueId: "0xa1:log:1", metadata: { blockTimestamp: "2026-12-01T00:00:00.000Z" } }] : [];
      return { ok: true, status: 200, json: async () => ({ jsonrpc: "2.0", id: 1, result: { transfers: keluar } }) };
    }
    throw new Error("host tak terduga " + h);
  };
  const pb = () => buatPembatas({ qps: 1000, nama: "bs", batasDitolak: 1 });
  const bs = klienBlockscout({ aset, kunci: "proapi_uji", ambil, pembatas: pb, pembatasRoutescan: buatPembatas({ qps: 1000, nama: "rs" }), kunciAlchemy: "alch_uji", pembatasAlchemy: buatPembatas({ qps: 1000, nama: "al" }) });
  const tx = await bs.base.txlist("0x1", 5);
  assert.equal(tx.length, 1);
  assert.equal(tx[0].hash, "0xa1");
  assert.equal(tx[0].value, "10000000000000000", "nilai hex dikembalikan sebagai bilangan bulat desimal");
  assert.equal(tx[0].blockNumber, "16");
  assert.equal(tx[0].timeStamp, String(Date.parse("2026-12-01T00:00:00Z") / 1000));
  assert.ok(url.some((u) => u.startsWith("https://api.routescan.io/")), "Routescan dicoba sebelum Alchemy");
  assert.deepEqual(badan.map((b) => [b.fromBlock, b.category[0], Boolean(b.fromAddress), Boolean(b.toAddress)]), [["0x5", "external", true, false], ["0x5", "external", false, true]]);
  assert.ok(!url.filter((u) => u.includes("alchemy")).some((u) => u.includes("proapi_uji")), "kunci Blockscout tidak dikirim ke Alchemy");
  const tok = await bs.base.tokentx("0x1");
  assert.equal(tok[0].contractAddress, "0xusdc");
  assert.equal(tok[0].tokenDecimal, "6");
  assert.deepEqual(await bs.base.internal("0x1"), [], "Alchemy tidak menyediakan internal transaction untuk Base");
  // tanpa kunci Alchemy, semua cadangan menolak: diteruskan sebagai "kuota" agar chain dilewati
  const tanpa = klienBlockscout({ aset, kunci: "proapi_uji", ambil, pembatas: pb, pembatasRoutescan: buatPembatas({ qps: 1000, nama: "rs2" }) });
  await assert.rejects(() => tanpa.base.txlist("0x1"), (e) => e.status === "kuota" && /chain not supported/.test(e.message));
});

test("EVM: Base dengan Alchemy didahulukan; jatah Alchemy habis membuat chain dilewati, bukan galat per alamat", async () => {
  const { klienBlockscout, buatPembatas, klienEvm } = await import("../web/js/inti/sumber.js");
  const aset = { rantai: { base: { jenis: "evm", chainid: 8453, sumber: "blockscout", blockscout: "https://base.blockscout.test", alchemy_dulu: true } } };
  const host = [];
  const ambil = async (u) => {
    const h = new URL(u).hostname;
    host.push(h);
    if (h === "api.blockscout.com") return { ok: false, status: 402, text: async () => JSON.stringify({ message: "Featured chain 8453 requires one of the following plans: Builder" }) };
    if (h.endsWith("blockscout.test")) return { ok: false, status: 401, text: async () => "" };
    throw new Error("host tak terduga " + h);
  };
  const pb = () => buatPembatas({ qps: 1000, nama: "bs", batasDitolak: 1 });
  // jatah Alchemy nol: pembatas langsung menolak dengan status "kuota" tanpa panggilan jaringan
  const bs = klienBlockscout({ aset, kunci: "proapi_uji", ambil, pembatas: pb, kunciAlchemy: "alch_uji", pembatasAlchemy: buatPembatas({ qps: 1000, kuota: 0, nama: "al" }) });
  const evm = klienEvm({ es: null, bs, aset });
  await assert.rejects(() => evm.txlist(8453, "0x1"), (e) => e.status === "kuota");
  assert.ok(!host.includes("api.routescan.io"), "Routescan tidak dicoba untuk chain tanpa tanda routescan");
  const sebelum = host.length;
  await assert.rejects(() => evm.tokentx(8453, "0x2"), (e) => e.status === "kuota");
  assert.ok(host.length - sebelum <= 1, "panggilan berikutnya langsung ke cadangan terakhir, tidak mengulang seluruh rantai cadangan");
});

test("Alchemy: arah yang terpotong memotong gabungan di blok yang lengkap dan menandai lanjut", async () => {
  const { alchemy, buatPembatas } = await import("../web/js/inti/sumber.js");
  const tr = (n, arah) => ({ hash: `0x${arah}${n}`, blockNum: `0x${n.toString(16)}`, from: "0x1", to: "0x2", category: "external", rawContract: { value: "0x1" }, uniqueId: `${arah}${n}`, metadata: { blockTimestamp: "2026-01-01T00:00:00Z" } });
  const ambil = async (u, opsi) => {
    const p = JSON.parse(opsi.body).params[0];
    if (p.fromAddress) return { ok: true, status: 200, json: async () => ({ result: p.pageKey ? { transfers: [tr(30, "k")] } : { transfers: [tr(10, "k"), tr(20, "k")], pageKey: "x" } }) };
    return { ok: true, status: 200, json: async () => ({ result: { transfers: [tr(15, "m"), tr(25, "m"), tr(40, "m")] } }) };
  };
  const a = alchemy({ rantai: "arbitrum", kunci: "k", ambil, pembatas: buatPembatas({ qps: 1000, nama: "al" }), maks: 4 });
  const baris = await a.txlist("0x1", 0);
  assert.deepEqual(baris.map((b) => b.hash), ["0xk10", "0xm15", "0xk20"], "baris setelah blok 20 ditunda ke panggilan berikutnya");
  assert.equal(baris.lanjut, true);
  assert.equal(alchemy({ rantai: "tron", kunci: "k" }), null, "chain di luar Alchemy tidak dibuatkan klien");
});

test("korelasi: Spearman tahan nilai ekstrem, perubahan menghapus tren bersama, parsial mengeluarkan pengendali", async () => {
  const { spearman, pearson, perubahanLog, parsial, korelasiSilang, ujiKesesuaian, peringkat } = await import("../web/js/inti/korelasi.js");
  assert.deepEqual(peringkat([10, 20, 20, 5]), [2, 3.5, 3.5, 1]);
  // satu pencilan: Pearson terseret, Spearman tetap
  const x = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], y = [2, 1, 4, 3, 6, 5, 8, 7, 10, -100];
  assert.ok(pearson(x, y) < 0 && spearman(x, y) > 0.4);
  // dua deret acak yang sama-sama tumbuh: tingkatnya berkorelasi tinggi, perubahannya tidak
  let a = 1, b = 1, s = 7;
  const acak = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const A = [], B = [];
  for (let i = 0; i < 120; i++) { a *= 1.03 + (acak() - 0.5) * 0.1; b *= 1.03 + (acak() - 0.5) * 0.1; A.push(a); B.push(b); }
  assert.ok(spearman(A, B) > 0.9, "tingkat: korelasi semu dari tren");
  const dA = perubahanLog(A).slice(1), dB = perubahanLog(B).slice(1);
  assert.ok(Math.abs(spearman(dA, dB)) < 0.3, "perubahan: tren bersama hilang");
  // pengendali: x dan y sama-sama digerakkan z
  const z = dA, xx = z.map((v, i) => v + dB[i] * 0.2), yy = z.map((v, i) => v - dB[i] * 0.2);
  assert.ok(spearman(xx, yy) > 0.5 && Math.abs(parsial(xx, yy, z)) < Math.abs(spearman(xx, yy)));
  // korelasi silang menemukan jeda: y mengikuti x dua bulan kemudian
  const xs = dA, ys = [0, 0, ...dA.slice(0, -2)];
  const kc = korelasiSilang(xs, ys, 3);
  assert.equal(kc.sort((p, q) => q.r - p.r)[0].lag, 2);
  const u = ujiKesesuaian({ bulan: A.map((_, i) => `b${i}`), minat: A, aktivitas: A.map((v, i) => v * (1 + (acak() - 0.5) * 0.02)), harga: B });
  assert.ok(u.rho > 0.5 && u.ci[0] > 0 && u.ci[0] <= u.rho && u.rho <= u.ci[1]);
});

test("perluasan: deposit address dikenali dari pola sapuan, penarikan nasabah ditolak", async () => {
  const { pilihDeposit, ujiDeposit } = await import("../web/js/inti/perluas.js");
  const pihak = new Map([
    ["tron:TDEP1", { e: "indodax", t: { 2025: [12_000, 3, 4] } }], // hanya mengirim ke exchange, terima gas kecil
    ["tron:TUSER", { e: "indodax", t: { 2025: [5_000, 4_800, 6] } }], // dua arah: nasabah biasa
    ["tron:TKECIL", { e: "indodax", t: { 2025: [500, 0, 3] } }],
  ]);
  const k = pilihDeposit(pihak, { minUsd: 2_000 });
  assert.deepEqual(k.map((x) => x.alamat), ["TDEP1"]);
  const HOT = "THOT", GAS = "TGAS";
  const kelas = (_r, a) => ([HOT, GAS].includes(a) ? { kelas: "id", entitas: { id: "indodax" } } : a === "TBINANCE" ? { kelas: "asing", entitas: { id: "binance" } } : { kelas: "tak-berlabel" });
  const nilai = (t) => ({ usd: t.usd });
  const tx = (dari, ke, usd, aset = "usdt") => ({ rantai: "tron", tx: `${dari}-${ke}-${usd}`, dari, ke, usd, aset });
  const dasar = [tx("TA", "TDEP1", 6_000), tx("TB", "TDEP1", 6_000), tx("TDEP1", HOT, 6_000), tx("TDEP1", HOT, 6_000)];
  const kuat = ujiDeposit({ alamat: "TDEP1", transfer: [...dasar, tx(GAS, "TDEP1", 2, "asli")], kelas, nilai, entitas: "indodax" });
  assert.equal(kuat.keyakinan, "sedang");
  assert.equal(ujiDeposit({ alamat: "TDEP1", transfer: dasar, kelas, nilai, entitas: "indodax" }).keyakinan, "rendah");
  assert.equal(ujiDeposit({ alamat: "TDEP1", transfer: [...dasar, tx("TDEP1", "TBINANCE", 100)], kelas, nilai, entitas: "indodax" }), null, "mengirim ke exchange lain");
  assert.equal(ujiDeposit({ alamat: "TDEP1", transfer: [...dasar, tx(HOT, "TDEP1", 3_000)], kelas, nilai, entitas: "indodax" }), null, "menerima penarikan");
  assert.equal(ujiDeposit({ alamat: "TDEP1", transfer: [tx("TA", "TDEP1", 6_000), tx("TDEP1", HOT, 6_000)], kelas, nilai, entitas: "indodax" }), null, "bukti terlalu tipis");
});

test("korelasi: ujiPasangan memakai perubahan bulanan dan menolak deret terlalu pendek", async () => {
  const { ujiPasangan } = await import("../web/js/inti/korelasi.js");
  const x = [10, 12, 11, 15, 14, 18, 17, 16, 20, 19, 23, 22, 25];
  const y = x.map((v, i) => v * 3 + (i % 2 ? 0.5 : -0.5));
  const r = ujiPasangan(x, y);
  assert.equal(r.n, 12);
  assert.ok(r.rho > 0.8, `rho ${r.rho}`);
  assert.ok(r.ci && r.ci[0] <= r.rho && r.rho <= r.ci[1]);
  assert.equal(ujiPasangan(x.slice(0, 5), y.slice(0, 5)).rho, null);
  assert.equal(ujiPasangan([1, null, 3, 4], [1, 2, 3, 4], { min: 1 }).n, 1);
});

test("label: contoh alamat Cek Wallet hanya alamat layanan exchange lokal dari sumber non-heuristik", async () => {
  const { pilihContoh } = await import("../web/js/inti/label.js");
  const entitas = { entitas: [{ id: "lokal-a", yurisdiksi: "ID", jenis: "pedagang" }, { id: "lokal-b", yurisdiksi: "ID", jenis: "pedagang" }, { id: "penerbit", yurisdiksi: "ID", jenis: "penerbit" }, { id: "asing", yurisdiksi: "SC", jenis: "pedagang" }] };
  const label = [
    { rantai: "tron", alamat: "Ta", entitas: "lokal-a", sumber: "manual", keyakinan: "tinggi" },
    { rantai: "ethereum", alamat: "0xa", entitas: "lokal-a", sumber: "eth-labels", keyakinan: "sedang" },
    { rantai: "ethereum", alamat: "0xdep", entitas: "lokal-b", sumber: "heuristik:deposit-sapuan", keyakinan: "sedang" },
    { rantai: "ethereum", alamat: "0xp", entitas: "penerbit", sumber: "manual", keyakinan: "tinggi" },
    { rantai: "ethereum", alamat: "0xasing", entitas: "asing", sumber: "manual", keyakinan: "tinggi" },
  ];
  const c = pilihContoh(label, entitas);
  assert.deepEqual(c.map((x) => x.alamat), ["Ta", "0xa"]);
  assert.equal(pilihContoh([{ rantai: "evm", alamat: "0xe", entitas: "lokal-b", sumber: "manual", keyakinan: "tinggi" }], entitas)[0].rantai, "ethereum");
});

test("nansen: label pemegang dan label alamat dicocokkan ke entitas; 402 menghentikan klien", async () => {
  const { dariNansenPemegang, dariNansenLabel, buatPencocok } = await import("../web/js/inti/label.js");
  const { nansen } = await import("../web/js/inti/sumber.js");
  const cocok = buatPencocok({ entitas: [{ id: "lokal-a", pola: ["^Lokal A\\b"] }, { id: "asing-b", pola: ["^Asing B\\b"] }] });
  const j = JSON.parse(readFileSync(new URL("./fixture/nansen-holders.json", import.meta.url), "utf8"));
  const h = dariNansenPemegang(j, "tron", cocok);
  assert.deepEqual(h.map((x) => [x.alamat, x.entitas, !!x.deposit]), [["TSintetis1", "lokal-a", false], ["TSintetis2", "lokal-a", true], ["TSintetis3", "asing-b", false]]);
  assert.equal(dariNansenLabel({ data: [{ label: "Lokal A: Hot Wallet", category: "cex", kind: "entity" }] }, "ethereum", "0xAB", cocok).entitas, "lokal-a");
  assert.equal(dariNansenLabel({ data: [] }, "ethereum", "0xab", cocok), null);
  const panggilan = [];
  const ambil = async (url, opsi) => {
    panggilan.push([url, opsi.method, opsi.headers.apikey, opsi.body]);
    if (url.endsWith("/account")) return { ok: true, status: 200, headers: new Map([["x-nansen-credits-remaining", "15"]]), text: async () => JSON.stringify({ credits_remaining: 15 }) };
    return { ok: false, status: 402, headers: new Map(), text: async () => "{}" };
  };
  const ns = nansen({ kunci: "k", ambil });
  await ns.akun();
  assert.equal(ns.sisa, 15);
  await assert.rejects(ns.pemegangExchange({ chain: "tron", token: "T" }), (e) => e.status === 402);
  assert.equal(ns.sisa, 0);
  assert.equal(panggilan[1][1], "POST");
  assert.equal(JSON.parse(panggilan[1][3]).label_type, "exchange");
  assert.equal(panggilan[0][2], "k");
});

test("hitung pajak: PPh Pasal 17 progresif dan tambahan marjinal", async () => {
  const { pph17, tambahanPph } = await import("../web/js/inti/hitung-pajak.js");
  const L = [{ sampai: 60e6, tarif: 0.05 }, { sampai: 250e6, tarif: 0.15 }, { sampai: 500e6, tarif: 0.25 }, { sampai: 5e9, tarif: 0.3 }, { sampai: null, tarif: 0.35 }];
  assert.equal(pph17(0, L).total, 0);
  assert.equal(pph17(60e6, L).total, 3e6);
  assert.equal(pph17(100e6, L).total, 3e6 + 6e6);
  assert.equal(pph17(6e9, L).total, 3e6 + 28.5e6 + 62.5e6 + 1.35e9 + 0.35e9);
  const t = tambahanPph({ penghasilan: 100e6, lain: 54e6, ptkp: 54e6, lapisan: L });
  assert.equal(t.tambahan, 9e6);
  assert.equal(tambahanPph({ penghasilan: 10e6, lain: 0, ptkp: 54e6, lapisan: L }).tambahan, 0);
});

test("label: tag Blockscout dipilih menurut entitas, tag token dan peretas dibuang, peran dibaca dari nama", async () => {
  const { pilihTagBlockscout, labelDariTagBlockscout, dariMetadataBlockscout, dariTronscanCari, buatPencocok, peranTag } = await import("../web/js/inti/label.js");
  const cocok = buatPencocok({ entitas: [{ id: "exa", pola: ["^exa\\b"] }, { id: "exb", pola: ["^exb\\b"] }], kategori_protokol: [] });
  const j = { items: [
    { tag: { slug: "exa-deposit-address", name: "Exa: Deposit Address", meta: "{}" }, addresses: [] },
    { tag: { slug: "exa-token", name: "Exa Token", meta: "{}" }, addresses: [] },
    { tag: { slug: "exa-exploiter-1", name: "Exa Exploiter 1", meta: "{}" }, addresses: [] },
    { tag: { slug: "exb-1", name: "Exb 1", meta: "{}" }, addresses: [] },
    { tag: { slug: "exa-gas", name: "Exa: Gas Supplier", meta: JSON.stringify({ tooltipAttribution: "https://www.openlabelsinitiative.org" }) }, addresses: [] },
  ] };
  const t = pilihTagBlockscout(j, "exa", cocok);
  assert.deepEqual(t.map((x) => [x.slug, x.peran, x.oli]), [["exa-deposit-address", "deposit", false], ["exa-gas", "pengisi", true]]);
  const l = labelDariTagBlockscout(t[0], ["0x00000000000000000000000000000000000000AA", "bukan-alamat"], "ethereum", "exa");
  assert.equal(l.length, 1);
  assert.equal(l[0].alamat, "0x00000000000000000000000000000000000000aa");
  assert.equal(l[0].keyakinan, "tinggi");
  assert.equal(peranTag("Exa: Hot Wallet"), "hot");
  const m = dariMetadataBlockscout({ addresses: { "0x00000000000000000000000000000000000000bb": { tags: [{ tagType: "generic", name: "Exchange" }, { tagType: "name", name: "Exb 14", meta: JSON.stringify({ main_entity: "Exb" }) }] }, "0x00000000000000000000000000000000000000cc": { tags: [{ tagType: "name", name: "Lain" }] } } }, "base", cocok);
  assert.deepEqual(m.map((x) => [x.alamat.slice(-2), x.entitas, x.rantai]), [["bb", "exb", "base"]]);
  const tr = dariTronscanCari({ address: [{ address: "TXWUpJMWYjqGMzeUzC794uxnXRTp666666", name: "", address_tag: "Exa Hot Wallet" }, { address: "salah", address_tag: "Exa" }] }, cocok);
  assert.deepEqual(tr.map((x) => [x.entitas, x.peran, x.keyakinan]), [["exa", "hot", "tinggi"]]);
});

test("BNB Chain lewat Alchemy: klien EVM memakai bnb-mainnet tanpa Etherscan", async () => {
  const { klienBlockscout, klienEvm } = await import("../web/js/inti/sumber.js");
  const url = [];
  const ambil = async (u, o) => {
    url.push(u);
    const p = JSON.parse(o.body).params[0];
    const transfers = p.toAddress ? [{ hash: "0xh1", blockNum: "0x10", from: "0xaa", to: p.toAddress, category: "erc20", asset: "USDT", uniqueId: "0xh1:log:1", rawContract: { address: "0x55d398326f99059ff775485246999027b3197955", value: "0x0de0b6b3a7640000", decimal: "0x12" }, metadata: { blockTimestamp: "2026-12-01T00:00:00Z" } }] : [];
    return { status: 200, json: async () => ({ result: { transfers } }) };
  };
  const bs = klienBlockscout({ aset, ambil, kunciAlchemy: "kunci-sintetis" });
  assert.ok(bs.bsc, "klien BNB Chain tersedia");
  const evm = klienEvm({ es: { tokentx: async () => { throw new Error("Etherscan tidak boleh dipakai untuk BNB Chain"); } }, bs, aset });
  const b = await evm.tokentx(56, "0x00000000000000000000000000000000000000b5", 0);
  assert.equal(b.length, 1);
  assert.equal(b[0].contractAddress, "0x55d398326f99059ff775485246999027b3197955");
  assert.ok(url.every((u) => u.startsWith("https://bnb-mainnet.g.alchemy.com/")));
  assert.equal(evm.penyedia("bsc"), "alchemy:bsc");
  // tanpa kunci Alchemy, BNB Chain tidak punya klien
  assert.equal(klienBlockscout({ aset, ambil }).bsc, undefined);
});

test("Solana: transfer Helius dan transaksi jsonParsed dinormalisasi; riwayat lewat Helius", async () => {
  const { dariHeliusTransfers, dariTransaksiParsed } = await import("../web/js/inti/solana.js");
  const { riwayatPihak } = await import("../web/js/inti/riwayat.js");
  const A = "SintetisExchangeSoL1111111111111111111111";
  const h = dariHeliusTransfers(A, [
    { signature: "s1", timestamp: 1765000000, direction: "in", counterparty: "PengirimSintetis11111111111111111111111", mint: "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB", symbol: "USDT", amount: 250.5, decimals: 6 },
    { signature: "s2", timestamp: 1765000100, direction: "out", counterparty: "PenerimaSintetis11111111111111111111111", mint: "So11111111111111111111111111111111111111112", symbol: "SOL", amount: 2, decimals: 9 },
    { signature: "s3", timestamp: 1765000200, direction: "out", counterparty: "PenerimaSintetis11111111111111111111111", mint: "x", amount: 0 },
  ]);
  assert.equal(h.length, 2);
  assert.equal(h[0].ke, A); assert.equal(h[0].aset, "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB");
  assert.equal(h[1].dari, A); assert.equal(h[1].aset, "asli");
  assert.ok(nilai(h[0]).usd > 250 && nilai(h[0]).usd < 251, "USDT Solana dinilai satu dolar");

  const tx = {
    slot: 1, blockTime: 1765000300, meta: { err: null, innerInstructions: [],
      preTokenBalances: [{ accountIndex: 1, owner: A, mint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v", uiTokenAmount: { decimals: 6 } }, { accountIndex: 2, owner: "LawanSintetis1111111111111111111111111111", mint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v", uiTokenAmount: { decimals: 6 } }],
      postTokenBalances: [] },
    transaction: { signatures: ["sigX"], message: { accountKeys: [{ pubkey: A }, { pubkey: "AkunTokenA111111111111111111111111111111" }, { pubkey: "AkunTokenB111111111111111111111111111111" }],
      instructions: [
        { program: "spl-token", parsed: { type: "transferChecked", info: { source: "AkunTokenA111111111111111111111111111111", destination: "AkunTokenB111111111111111111111111111111", mint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v", tokenAmount: { uiAmountString: "75.25" }, authority: A } } },
        { program: "system", parsed: { type: "transfer", info: { source: "OrangLain111111111111111111111111111111", destination: A, lamports: 1500000000 } } },
        { program: "system", parsed: { type: "transfer", info: { source: "OrangLain111111111111111111111111111111", destination: "OrangLain222222222222222222222222222222", lamports: 1 } } },
      ] } },
  };
  const p = dariTransaksiParsed(A, tx);
  assert.equal(p.length, 2);
  assert.equal(p[0].ke, "LawanSintetis1111111111111111111111111111"); assert.equal(p[0].jumlah, 75.25);
  assert.equal(p[1].aset, "asli"); assert.equal(p[1].jumlah, 1.5);
  assert.deepEqual(dariTransaksiParsed(A, { ...tx, meta: { ...tx.meta, err: { InstructionError: [] } } }), []);

  let halaman = 0;
  const klien = { sol: { halaman: async () => { halaman++; return { transfer: h, kursor: halaman < 2 ? "k2" : null, adaLagi: halaman < 2 }; } } };
  const r = await riwayatPihak({ rantai: "solana", alamat: A, aset, klien, halaman: 3 });
  assert.equal(r.length, 4); assert.equal(halaman, 2);
});

test("EVM: Avalanche C-Chain lewat Routescan tanpa kunci", async () => {
  const { klienBlockscout, klienEvm, buatPembatas } = await import("../web/js/inti/sumber.js");
  const aset = { rantai: { avalanche: { jenis: "evm", chainid: 43114, sumber: "routescan" } } };
  const url = [];
  const ambil = async (u) => { url.push(u); return { ok: true, status: 200, text: async () => JSON.stringify({ status: "1", message: "OK", result: [{ hash: "0xa", blockNumber: "5", from: "0x1", to: "0x2", value: "1" }] }) }; };
  const evm = klienEvm({ es: null, bs: klienBlockscout({ aset, ambil, pembatas: () => null, pembatasRoutescan: buatPembatas({ qps: 1000, nama: "rs" }) }), aset });
  assert.equal((await evm.tokentx(43114, "0x1"))[0].hash, "0xa");
  assert.ok(url[0].startsWith("https://api.routescan.io/v2/network/mainnet/evm/43114/etherscan/api?"));
  assert.equal(evm.penyedia("avalanche"), "routescan:avalanche");
});

test("aturan wallet grup: porsi efektif menambah exchange lokal yang belum terhitung", async () => {
  const { pIdEfektif } = await import("../web/js/inti/model.js");
  const g = { p_id: { rendah: 0.01, tengah: 0.02, tinggi: 0.04 }, cabang_lokal: [
    { id: "lokal", kustodi: "mungkin", sejak: 2020, tercakup_p: false, porsi: { rendah: 0.002, tengah: 0.006, tinggi: 0.02 } },
    { id: "sub", kustodi: "terbukti", tercakup_p: true, porsi: { rendah: 1, tengah: 1, tinggi: 1 } },
  ] };
  assert.equal(pIdEfektif(g, 2025, "tengah"), 0.02, "status mungkin tidak menggeser nilai tengah");
  assert.ok(Math.abs(pIdEfektif(g, 2025, "tinggi") - 0.06) < 1e-12, "status mungkin menambah skenario porsi tertinggi");
  assert.equal(pIdEfektif(g, 2019, "tinggi"), 0.04, "sebelum tahun mulai tidak ditambah");
  g.cabang_lokal[0].kustodi = "terbukti";
  assert.ok(Math.abs(pIdEfektif(g, 2025, "rendah") - 0.012) < 1e-12);
  const E = JSON.parse(readFileSync(new URL("../web/data/konfigurasi/entitas.json", import.meta.url)));
  for (const e of E.entitas) for (const c of e.cabang_lokal || []) {
    const lokal = E.entitas.find((x) => x.id === c.id);
    assert.ok(lokal, `exchange lokal ${c.id} ada di registri`);
    assert.equal(lokal.kustodi?.grup, e.id, `${c.id} menunjuk grup ${e.id} dan sebaliknya`);
    assert.ok(["terbukti", "mungkin", "terpisah"].includes(c.kustodi));
    assert.ok(c.dasar, "setiap pasangan punya dasar");
  }
});
