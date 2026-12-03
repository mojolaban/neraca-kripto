// Indikator Google Trends: pengurai SerpApi, turunan lokal/asing, dan skrip tanpa jaringan.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { dariSerpApi, turunan, rataTerakhir } from "../web/js/inti/tren.js";
import { jalankan } from "../scripts/tren.mjs";

const FX = JSON.parse(readFileSync(new URL("./fixture/serpapi-tren.json", import.meta.url)));

test("tren: seri bulanan, porsi asing, dan rata-rata 12 bulan", () => {
  const s = dariSerpApi(FX);
  assert.deepEqual(s.bulan, ["2024-01", "2024-02", "2024-03"]);
  assert.deepEqual(s.nilai.Binance, [60, 0, 30]);
  const t = turunan([{ q: "Indodax", jenis: "lokal" }, { q: "Binance", jenis: "asing" }], s);
  assert.deepEqual(t.porsi_asing, [0.6, null, 0.5]);
  assert.equal(rataTerakhir(t.porsi_asing), 0.55);
  assert.equal(turunan([{ q: "pajak kripto" }], s), null);
});

test("tren: tanpa kunci dilewati; dengan kunci menulis osint/tren.json tanpa kunci di dalamnya", async () => {
  const terbit = mkdtempSync(join(tmpdir(), "tren-"));
  assert.equal(await jalankan({ env: {}, terbit }), null);
  assert.ok(!existsSync(join(terbit, "osint", "tren.json")));
  const url = [];
  const ambil = async (u) => { url.push(u); return { ok: true, status: 200, text: async () => JSON.stringify(FX) }; };
  const h = await jalankan({ env: { SERPAPI_API_KEY: "kunci-uji-rahasia" }, terbit, ambil, kini: new Date("2024-04-01T00:00:00Z") });
  assert.equal(url.length, 2);
  assert.ok(url[0].includes("engine=google_trends") && url[0].includes("geo=ID"));
  const teks = readFileSync(join(terbit, "osint", "tren.json"), "utf8");
  assert.ok(!teks.includes("kunci-uji-rahasia"));
  assert.match(h.bukti_sha256, /^[0-9a-f]{64}$/);
  assert.equal(h.kelompok[0].id, "exchange");
});

test("tren: jawaban galat tidak menimpa berkas lama", async () => {
  const terbit = mkdtempSync(join(tmpdir(), "tren-"));
  const ambil = async () => ({ ok: false, status: 401, text: async () => JSON.stringify({ error: "Invalid API key." }) });
  assert.equal(await jalankan({ env: { SERPAPI_API_KEY: "x" }, terbit, ambil }), null);
  assert.ok(!existsSync(join(terbit, "osint", "tren.json")));
});
