import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { angka, daftarAngka, kuartil, ujiPph22, ujiPpnKomisi, ujiOmzet, ujiPeretasan, ujiJasaAfiliasi, ujiDer, ujiTnmm, ujiBiayaPlus, ujiBagiLaba, ujiBursaAfiliasi, ujiNasional } from "../web/js/inti/uji-pajak.js";

const T = JSON.parse(readFileSync(new URL("../web/data/konfigurasi/tindak-lanjut.json", import.meta.url)));
const p = T.parameter;
const dekat = (a, b, tol = 1) => assert.ok(Math.abs(a - b) <= tol, `${a} != ${b}`);

test("angka membaca kebiasaan Indonesia dan titik desimal", () => {
  assert.equal(angka("1.234,5"), 1234.5);
  assert.equal(angka("1.234.567"), 1234567);
  assert.equal(angka("12.5"), 12.5);
  assert.equal(angka(" 7,25% "), 7.25);
  assert.equal(angka("abc"), null);
  assert.equal(angka(""), null);
  assert.deepEqual(daftarAngka("2,1; 4,5\n7,3"), [2.1, 4.5, 7.3]);
});

test("kuartil memakai interpolasi linear", () => {
  const k = kuartil([1, 2, 3, 4, 5]);
  assert.deepEqual([k.q1, k.median, k.q3], [2, 3, 4]);
  assert.equal(kuartil([]), null);
});

test("PPh Pasal 22: kisaran tanpa setoran, selisih terhadap batas bawah, dan angka tunggal per masa tarif", () => {
  const a = ujiPph22({ volume: 201.2e12, p });
  assert.equal(a.status, "kurang_data");
  dekat(a.nilai.bawah, 201.2e9); dekat(a.nilai.atas, 422.52e9);
  const b = ujiPph22({ volume: 201.2e12, disetor: 150e9, p });
  assert.equal(b.status, "indikasi"); dekat(b.selisih, 51.2e9);
  assert.equal(ujiPph22({ volume: 201.2e12, disetor: 300e9, p }).status, "selaras");
  const c = ujiPph22({ volume_lama: 100e12, volume_baru: 100e12, disetor: 310e9, p });
  dekat(c.nilai.bawah, 310e9); assert.equal(c.nilai.bawah, c.nilai.atas); assert.equal(c.status, "selaras");
  assert.equal(ujiPph22({ p }).status, "kurang_data");
});

test("PPN komisi dan peredaran usaha memakai komisi tersirat sebagai kisaran", () => {
  const a = ujiPpnKomisi({ volume: 100e12, tarif: [0.001, 0.002], p });
  dekat(a.nilai.bawah, 100e9 * p.tarif_ppn_komisi); dekat(a.nilai.atas, 400e9 * p.tarif_ppn_komisi);
  const b = ujiPpnKomisi({ komisi: 300e9, ppn_disetor: 20e9, p });
  assert.equal(b.status, "indikasi"); dekat(b.selisih, 13e9);
  const c = ujiOmzet({ volume: 100e12, tarif: [0.001, 0.002], peredaran: 60e9, p });
  assert.equal(c.status, "indikasi"); dekat(c.selisih, 40e9); dekat(c.pajak, 40e9 * p.tarif_pph_badan);
  assert.equal(ujiOmzet({ volume: 100e12, tarif: [0.001, 0.002], peredaran: 150e9, p }).status, "selaras");
});

test("kerugian peretasan memperhitungkan penggantian", () => {
  const a = ujiPeretasan({ rugi: 337.4e9, p });
  assert.equal(a.status, "kurang_data"); dekat(a.pajak, 337.4e9 * p.tarif_pph_badan);
  const b = ujiPeretasan({ rugi: 337.4e9, dibebankan: 337.4e9, penggantian: 100e9, p });
  assert.equal(b.status, "indikasi"); dekat(b.selisih, 100e9);
  assert.equal(ujiPeretasan({ rugi: 337.4e9, dibebankan: 200e9, penggantian: 100e9, p }).status, "selaras");
});

test("imbalan afiliasi, utang terhadap modal, dan biaya bursa", () => {
  const j = ujiJasaAfiliasi({ jasa: 50e9, royalti: 10e9, tarif_p3b: 0.1, dipotong: 4e9, p });
  dekat(j.rinci.pph26, 6e9); dekat(j.selisih, 2e9); dekat(j.rinci.ppn, 60e9 * p.tarif_ppn_jln);
  assert.equal(ujiJasaAfiliasi({ p }).status, "kurang_data");
  const d = ujiDer({ utang: 500e9, modal: 100e9, biaya_pinjaman: 50e9, p });
  assert.equal(d.status, "indikasi"); dekat(d.nilai, 100e9); dekat(d.selisih, 10e9);
  assert.equal(ujiDer({ utang: 300e9, modal: 100e9, p }).status, "selaras");
  assert.equal(ujiDer({ utang: 300e9, modal: -5e9, biaya_pinjaman: 30e9, p }).selisih, 30e9);
  const b = ujiBursaAfiliasi({ volume: 201.2e12, tarif_bursa: 0.000111, tarif_sebelum: 0.0000555, p });
  dekat(b.nilai, 201.2e12 * 0.000111 * p.sisi_komisi); assert.equal(b.keyakinan, "rendah");
  assert.equal(ujiBursaAfiliasi({ volume: 1e12, tarif_bursa: 0.0001, kepemilikan: 0.3, p }).keyakinan, "sedang");
  assert.equal(ujiBursaAfiliasi({ volume: 1e12, tarif_bursa: 0.0001, kepemilikan: 0.1, p }).status, "selaras");
});

test("TNMM, biaya-plus, dan pembagian laba", () => {
  const a = ujiTnmm({ penjualan: 400e9, laba_usaha: -20e9, pembanding: [0.02, 0.04, 0.06, 0.08, 0.1], p });
  assert.equal(a.status, "indikasi"); dekat(a.selisih, (0.06 + 0.05) * 400e9);
  assert.equal(ujiTnmm({ penjualan: 400e9, laba_usaha: 20e9, pembanding: [0.02, 0.04, 0.06, 0.08, 0.1], p }).status, "selaras");
  assert.equal(ujiTnmm({ penjualan: 400e9, laba_usaha: 20e9, pembanding: [0.02], p }).status, "kurang_data");
  const c = ujiBiayaPlus({ biaya: 100e9, imbalan: 102e9, markup_pembanding: [0.05, 0.07, 0.09], p });
  assert.equal(c.status, "indikasi"); dekat(c.selisih, 5e9);
  const s = ujiBagiLaba({ laba_gabungan: 200e9, laba_entitas: 20e9, porsi: 0.3, p });
  dekat(s.selisih, 40e9);
});

test("ekualisasi nasional memakai angka terbit dalam konfigurasi", () => {
  const N = T.nasional, h = ujiNasional({ volume_lama: N.volume_lama, volume_baru: N.volume_2025 - N.volume_lama, realisasi: N.realisasi_2025, p });
  dekat(h.rinci.pph22, 276.45e9 + 205.78e12 * 0.0021, 1e6);
  dekat(h.rinci.ppn, 276.45e12 * 0.0011, 1e6);
  assert.ok(h.selisih > 0);
  assert.match(h.bukti[0], /^[0-9a-f]{64}$/);
});

test("konfigurasi: setiap uji per kasus terdefinisi dan setiap isian punya jenis yang dikenal", () => {
  for (const k of T.kasus) for (const u of k.uji) assert.ok(T.uji[u], `${k.id}: ${u}`);
  for (const g of T.isian) for (const b of g.butir) assert.ok(["teks", "rp", "usd", "persen", "daftar"].includes(b.jenis), b.k);
  for (const m of [...T.metode.butir, ...T.teknik.butir]) for (const u of m[m.length - 1]) assert.ok(T.uji[u], u);
  assert.equal(T.langkah.length, 8);
});
