import { test } from "node:test";
import assert from "node:assert/strict";
import { ambilJalur, keTanggal, nilaiSegar, jadwalBerikut } from "../web/js/inti/segar.js";

test("ambilJalur: titik, filter, dan indeks negatif", () => {
  const o = { a: { b: 3 }, seri: [{ id: "x", nilai: [{ sampai: "2026-01" }, { sampai: "2026-09" }] }, { id: "y", nilai: [] }] };
  assert.equal(ambilJalur(o, "a.b"), 3);
  assert.equal(ambilJalur(o, "seri[id=x].nilai[-1].sampai"), "2026-09");
  assert.equal(ambilJalur(o, "seri[id=z].nilai[0]"), null);
  assert.equal(ambilJalur(o, "a.c.d"), null);
});

test("keTanggal dan nilaiSegar", () => {
  assert.equal(keTanggal("2026-09").toISOString().slice(0, 10), "2026-09-30");
  const kini = new Date("2026-12-03T00:00:00Z");
  assert.equal(nilaiSegar("2026-12-01T00:00:00Z", 3, kini).status, "segar");
  assert.equal(nilaiSegar("2026-11-28T00:00:00Z", 3, kini).status, "perlu-cek");
  assert.equal(nilaiSegar("2026-09", 30, kini).status, "lama");
  assert.equal(nilaiSegar(null, 3, kini).status, "tak-ada");
});

test("jadwalBerikut membaca cron harian, mingguan, dan bulanan", () => {
  const kini = new Date("2026-12-03T05:00:00Z"); // Kamis
  assert.equal(jadwalBerikut("17 19 * * *", kini).toISOString(), "2026-12-03T19:17:00.000Z");
  assert.equal(jadwalBerikut("23 1 * * 1", kini).toISOString(), "2026-12-07T01:23:00.000Z");
  assert.equal(jadwalBerikut("41 2 5 * *", kini).toISOString(), "2026-12-05T02:41:00.000Z");
});

test("jadwalBerikut menerima daftar jam berkoma", async () => {
  const { jadwalBerikut } = await import("../web/js/inti/segar.js");
  const t = jadwalBerikut("17 7,19 * * *", new Date("2026-12-17T08:00:00Z"));
  assert.equal(t.toISOString(), "2026-12-17T19:17:00.000Z");
  assert.equal(jadwalBerikut("17 7,19 * * *", new Date("2026-12-17T20:00:00Z")).toISOString(), "2026-12-18T07:17:00.000Z");
});
