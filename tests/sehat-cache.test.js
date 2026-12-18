import { test } from "node:test";
import assert from "node:assert/strict";
import { periksa } from "../scripts/sehat-cache.mjs";

test("sehat-cache: keadaan yang bertambah disimpan", () => {
  assert.equal(periksa({ awal: { transfer: 2_361_583, normalisasi: 3 }, akhir: { transfer: 2_620_632, normalisasi: 3 } }).ok, true);
});

test("sehat-cache: keadaan yang menyusut tanpa migrasi tidak disimpan", () => {
  const h = periksa({ awal: { transfer: 9_000_000, normalisasi: 3 }, akhir: { transfer: 2_000_000, normalisasi: 3 } });
  assert.equal(h.ok, false);
  assert.match(h.alasan, /menyusut/);
});

test("sehat-cache: penyusutan karena migrasi tetap disimpan agar penarikan ulang berlanjut", () => {
  assert.equal(periksa({ awal: { transfer: 9_000_000, normalisasi: 2 }, akhir: { transfer: 1_300_000, normalisasi: 3 } }).ok, true);
});

test("sehat-cache: tanpa agregat tidak disimpan; jalan pertama disimpan", () => {
  assert.equal(periksa({ awal: { transfer: 100, normalisasi: 3 }, akhir: { transfer: null } }).ok, false);
  assert.equal(periksa({ awal: null, akhir: { transfer: 50, normalisasi: 3 } }).ok, true);
});
