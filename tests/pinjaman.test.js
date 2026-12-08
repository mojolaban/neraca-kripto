// Tes modul uji pinjaman afiliasi. Tanpa jaringan; data sintetis di tests/fixture/pinjaman.json.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { uji, jadwalAngsuran, jendelaPutarBalik, aliranPasangan, indikasiAgregat, dekodeLogBunga, aprKeApy, rentangBunga, potensiKoreksi, bungaTakDipungut, risikoHarga, hashBukti } from "../web/js/inti/pinjaman.js";
import { etherscan } from "../web/js/inti/sumber.js";

const fx = JSON.parse(readFileSync(new URL("./fixture/pinjaman.json", import.meta.url)));
const K = JSON.parse(readFileSync(new URL("../web/data/konfigurasi/pinjaman.json", import.meta.url)));
const P = K.parameter_uji;

test("pinjaman: jadwal bunga kuartalan dan pokok di akhir", () => {
  const j = jadwalAngsuran(fx.klaim);
  assert.equal(j.length, 5);
  assert.deepEqual(j.map((a) => a.jatuh), ["2024-04-10", "2024-07-10", "2024-10-10", "2025-01-10", "2025-01-10"]);
  assert.equal(j[0].jumlah, 600000);
  assert.equal(j[4].jenis, "pokok");
});

test("pinjaman: uji klaim menghasilkan indikasi dengan bukti, heuristik, dan keyakinan", () => {
  const h = uji(fx, P);
  const nama = h.indikasi.map((i) => i.heuristik);
  for (const n of ["pencocokan_pencairan", "putar_balik_pasca_pencairan", "kepatuhan_jadwal", "sumber_dana_pembayaran", "pelunasan_pokok", "dana_tak_terdokumentasi"]) assert.ok(nama.includes(n), n);
  for (const i of h.indikasi) {
    assert.ok(["tinggi", "sedang", "rendah"].includes(i.keyakinan));
    assert.ok(i.bukti.length >= 1);
    assert.match(i.unsur, /^\d/);
  }
  const rb = h.indikasi.find((i) => i.heuristik === "putar_balik_pasca_pencairan");
  assert.equal(rb.keyakinan, "tinggi");
  assert.match(rb.uraian, /^30% pokok/);
  assert.equal(h.jadwal.find((a) => a.jenis === "pokok").status, "tidak dibayar");
  assert.equal(h.jadwal[2].sumber_dana, "didanai pemberi pinjaman");
  // alamat bertingkat "dugaan" tidak ikut diuji
  assert.equal(h.jumlah_transfer.keluar, 4);
  const gagal = h.indikasi.find((i) => i.unsur.startsWith("11"));
  assert.match(gagal.uraian, /menambah dana/);
});

test("pinjaman: tenor pendek memendekkan jendela putar balik sehingga pelunasan tidak terbaca putar balik", () => {
  const a = "0x" + "11".repeat(20), b = "0x" + "22".repeat(20);
  const data = {
    klaim: { aset: "ETH", pokok: 40000, bunga_per_tahun: 0, pembayaran_per_tahun: 0, tanggal_cair: "2025-02-22", jatuh_tempo: "2025-02-25" },
    atribusi: [{ alamat: a, peran: "pemberi", tingkat: "mungkin" }, { alamat: b, peran: "peminjam", tingkat: "mungkin" }],
    transfer: [
      { tx: "0x01", waktu: "2025-02-22T08:00:00Z", dari: a, ke: b, aset: "ETH", jumlah: 20000 },
      { tx: "0x02", waktu: "2025-02-22T08:05:00Z", dari: a, ke: b, aset: "ETH", jumlah: 20000 },
      { tx: "0x03", waktu: "2025-02-24T22:00:00Z", dari: b, ke: a, aset: "ETH", jumlah: 40000 },
    ],
  };
  assert.equal(jendelaPutarBalik(data.klaim, P), 1);
  const h = uji(data, P);
  assert.equal(h.pencairan.length, 2);
  assert.ok(!h.indikasi.some((i) => i.heuristik === "putar_balik_pasca_pencairan"));
  assert.equal(h.jadwal[0].status, "tepat waktu");
  assert.match(h.indikasi.find((i) => i.heuristik === "pelunasan_pokok").uraian, /sejalan dengan utang/);
});

test("pinjaman: parameter wajib dari konfigurasi", () => {
  assert.throws(() => uji(fx, {}), /Parameter uji/);
});

test("pinjaman: indikasi agregat hanya mencapai 'sedang' dan hanya untuk pasangan terafiliasi", () => {
  const arus = { kolom: ["bulan", "entitas", "rantai", "lawan", "masuk_usd", "masuk_idr", "masuk_n", "keluar_usd", "keluar_idr", "keluar_n"], baris: [] };
  for (let m = 1; m <= 8; m++) arus.baris.push([`2022-${String(m).padStart(2, "0")}`, "x", "ethereum", "asing:y", 100000, 1.5e9, 3, m === 5 ? 60000 : 0, 0, m === 5 ? 1 : 0]);
  arus.baris.push(["2022-03", "x", "tron", "asing:y", 50000, 7e8, 2, 0, 0, 0], ["2022-03", "x", "tron", "asing:z", 9e9, 0, 1, 0, 0, 0]);
  const seri = aliranPasangan(arus, "x", "asing:y");
  assert.equal(seri.length, 8);
  assert.equal(seri[2].masuk_usd, 150000);
  assert.deepEqual(seri[2].rantai, ["ethereum", "tron"]);
  const opsi = { peristiwa: K.peristiwa_tekanan, parameter: K.parameter_agregat, nama: { entitas: "X", lawan: "Y" } };
  const af = indikasiAgregat(seri, { ...opsi, afiliasi: true });
  assert.deepEqual(af.indikasi.map((i) => i.heuristik), ["arus_searah", "putar_balik_bulanan", "arus_saat_tekanan"]);
  assert.ok(af.indikasi.every((i) => i.keyakinan === "sedang" && /^[0-9a-f]{64}$/.test(i.bukti[0])));
  const bebas = indikasiAgregat(seri, { ...opsi, afiliasi: false });
  assert.ok(bebas.indikasi.every((i) => i.keyakinan === "rendah"));
  const sesudah = indikasiAgregat(seri, { ...opsi, afiliasi: true, mulaiAfiliasi: "2022-07-01" });
  assert.equal(sesudah.ringkas.bulan, 2);
  assert.equal(hashBukti([1, 2]), hashBukti([1, 2]));
});

test("pinjaman: dekode log bunga Aave dan APY", () => {
  const kata = (x) => x.toString(16).padStart(64, "0");
  const ray = 10n ** 27n;
  const data = "0x" + kata(ray * 35n / 1000n) + kata(0n) + kata(ray * 45n / 1000n) + kata(ray) + kata(ray);
  assert.deepEqual(dekodeLogBunga(data), { apr_simpan: 0.035, apr_pinjam: 0.045 });
  assert.ok(Math.abs(aprKeApy(0.045) - 0.046028) < 1e-5);
  assert.throws(() => dekodeLogBunga("0x00"), /terlalu pendek/);
  const r = rentangBunga([{ bulan: "2024-01", apr_pinjam: 0.04 }, { bulan: "2024-02", apr_pinjam: 0.06 }, { bulan: "2024-03", apr_pinjam: 0.08 }, { bulan: "2025-01", apr_pinjam: 0.05 }]);
  assert.equal(r.length, 2);
  assert.ok(Math.abs(r[0].median - 0.06) < 1e-12 && Math.abs(r[0].q1 - 0.05) < 1e-12);
});

test("pinjaman: potensi koreksi sama dengan ilustrasi konfigurasi", () => {
  const T = K.tarif, dekat = (a, b) => assert.ok(Math.abs(a - b) < 1, `${a} ≠ ${b}`);
  const il = Object.fromEntries(K.ilustrasi.map((i) => [i.id, i]));
  const tarif = { tarif_badan: T.pph_badan.tarif, tarif_pph26_bunga: T.pph26_bunga.tarif, tarif_pph26_dividen: T.pph26_dividen.tarif };
  const a = potensiKoreksi({ ...il.kembali, ...tarif });
  dekat(a.beban_bunga_rp, 39.6e9);
  const s = Object.fromEntries(a.skenario.map((x) => [x.id, x]));
  dekat(s.selisih.koreksi_rp, 16.5e9); dekat(s.selisih.pph_badan_rp, 3.63e9);
  dekat(s.efektif.koreksi_rp, 23.43e9); dekat(s.efektif.pph_badan_rp, 5.1546e9);
  dekat(s.modal.koreksi_rp, 39.6e9); dekat(s.modal.pph_badan_rp, 8.712e9);
  dekat(a.selisih_pph26_bila_dividen_rp, 0);
  dekat(bungaTakDipungut({ ...il["tanpa-bunga"], tarif_badan: 0.22 }).penghasilan_rp, 13.365e9);
  dekat(risikoHarga({ ...il.harga, tarif_badan: 0.22 }).selisih_rp, 247.5e9);
  assert.throws(() => potensiKoreksi({ pokok_usd: NaN, bunga_dibebankan: 0.1, bunga_wajar: 0.05, kurs: 1, tarif_badan: 0.22 }), /pokok_usd/);
});

test("pinjaman: klien Etherscan untuk blok dan log (jaringan tiruan)", async () => {
  const url = [];
  const ambil = async (u) => {
    url.push(u);
    const q = new URL(u).searchParams;
    const badan = q.get("module") === "block" ? { status: "1", message: "OK", result: "19000000" }
      : q.get("fromBlock") === "1" ? { status: "0", message: "No records found", result: [] }
      : { status: "1", message: "OK", result: [{ data: "0x00", blockNumber: "0x1" }] };
    return { status: 200, ok: true, text: async () => JSON.stringify(badan) };
  };
  const es = etherscan({ kunci: "uji", ambil });
  assert.equal(await es.blokPadaWaktu(1, 1700000000), 19000000);
  assert.deepEqual(await es.logs(1, { alamat: "0xabc", dari: 1, sampai: 2, topic0: "0x1" }), []);
  const l = await es.logs(1, { alamat: "0xabc", dari: 5, sampai: 9, topic0: "0x1", topic1: "0x2" });
  assert.equal(l.length, 1);
  assert.match(url[2], /topic0_1_opr=and/);
  assert.match(url[0], /action=getblocknobytime/);
});
