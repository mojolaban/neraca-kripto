// Tes indikator tindak lanjut. Tanpa jaringan; data sintetis.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ringkasEntitas, ketergantungan, paparan, cakupanKustodi, kisaranPph22, imbalTitipan } from "../web/js/inti/tindak.js";

const K = JSON.parse(readFileSync(new URL("../web/data/konfigurasi/tindak-lanjut.json", import.meta.url)));
const arus = { kolom: ["bulan", "entitas", "rantai", "lawan", "masuk_usd", "masuk_idr", "masuk_n", "keluar_usd", "keluar_idr", "keluar_n"], baris: [
  ["2024-01", "x", "ethereum", "asing:y", 800000, 0, 10, 0, 0, 0],
  ["2024-02", "x", "tron", "asing:y", 100000, 0, 2, 50000, 0, 1],
  ["2025-03", "x", "tron", "tak-berlabel", 100000, 0, 5, 900000, 0, 9],
  ["2024-09", "x", "ethereum", "protokol:phishing", 0, 0, 0, 20000, 0, 3],
  ["2024-09", "z", "ethereum", "asing:y", 5, 0, 1, 0, 0, 0],
] };

test("tindak: rekap entitas per kelompok, counterparty, tahun, dan chain", () => {
  const r = ringkasEntitas(arus, "x");
  assert.equal(r.total.masuk, 1000000);
  assert.equal(r.kelompok.asing.masuk, 900000);
  assert.equal(r.lawan[0].lawan, "tak-berlabel");
  assert.deepEqual(r.tahun.map((t) => t.tahun), ["2024"]);
  assert.equal(r.awal, "2024-01"); assert.equal(r.akhir, "2025-03");
  assert.equal(r.rantai[0].nama, "tron");
});

test("tindak: ketergantungan likuiditas, paparan, dan kustodi menghasilkan indikasi berbukti", () => {
  const r = ringkasEntitas(arus, "x"), p = K.parameter;
  const k = ketergantungan(r, "asing:y", { ...p, nilai_minimum_usd: 1000 }, { entitas: "X", lawan: "Y" });
  assert.equal(k.porsi, 0.9);
  assert.equal(k.indikasi.keyakinan, "sedang");
  assert.equal(ketergantungan(r, "asing:y", { ...p, nilai_minimum_usd: 1e9 }, { entitas: "X", lawan: "Y" }).indikasi, null);
  const pp = paparan(r, "X");
  assert.equal(pp.total, 20000); assert.equal(pp.indikasi.heuristik, "paparan_alamat_berisiko");
  assert.equal(paparan(ringkasEntitas(arus, "z"), "Z").indikasi, null);
  const c = cakupanKustodi({ terpantau_usd: 1000, por_usd: 100000, nama: "X", kustodian: "Y", diumumkan: true });
  assert.equal(c.rasio, 0.01); assert.equal(c.indikasi.keyakinan, "tinggi");
  for (const i of [k.indikasi, pp.indikasi, c.indikasi]) assert.match(i.bukti[0], /^[0-9a-f]{64}$/);
});

test("tindak: kisaran PPh Pasal 22 dan imbal titipan", () => {
  const h = kisaranPph22({ volume_idr: 201.2e12, tarif_lama: 0.001, tarif_baru: 0.0021, porsi_baru: 0.5 });
  assert.ok(Math.abs(h.bawah - 201.2e9) < 1 && Math.abs(h.atas - 422.52e9) < 1 && Math.abs(h.tengah - 311.86e9) < 1);
  assert.throws(() => kisaranPph22({ volume_idr: 0, tarif_lama: 0.001, tarif_baru: 0.002 }), /Volume/);
  const t = imbalTitipan({ saldo_usd: 75.52e6, apr_simpan: 0.03, kurs: 16500, tarif_badan: 0.22 });
  assert.ok(Math.abs(t.rp - 37.3824e9) < 1);
});

test("tindak: konfigurasi kasus lengkap dan bersumber", () => {
  assert.ok(K.kasus.length >= 3);
  for (const k of K.kasus) {
    assert.ok(k.id && k.entitas && k.nama && k.badan_hukum);
    assert.ok(k.fakta.every((f) => f.sumber && /^https:\/\//.test(f.sumber[1])), k.id);
    assert.ok(k.skenario.length >= 2);
    for (const s of k.skenario) assert.ok(s.kode && s.judul && s.uji && s.butuh, `${k.id}/${s.kode}`);
    for (const b of ["kegiatan", "kesimpulan", "usulan", "atensi", "ketertagihan"]) assert.ok(k.kka[b], `${k.id}.kka.${b}`);
  }
});
