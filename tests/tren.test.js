// Indikator Google Trends: pengurai SerpApi, kelompok berjangkar, topik, dan skrip tanpa jaringan.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { dariSerpApi, gabungKelompok, pecahKelompok, turunan, rataTerakhir, pangsaTerakhir, pilihTopik, skalakanKe, resolusiRendah } from "../web/js/inti/tren.js";
import { jalankan } from "../scripts/tren.mjs";

const FX = JSON.parse(readFileSync(new URL("./fixture/serpapi-tren.json", import.meta.url)));

test("tren: seri bulanan, porsi asing, dan rata-rata", () => {
  const s = dariSerpApi(FX);
  assert.deepEqual(s.bulan, ["2024-01", "2024-02", "2024-03"]);
  assert.deepEqual(s.nilai.Binance, [60, 0, 30]);
  const t = turunan([{ q: "Indodax", jenis: "lokal" }, { q: "Binance", jenis: "asing" }], s);
  assert.deepEqual(t.porsi_asing, [0.6, null, 0.5]);
  assert.equal(rataTerakhir(t.porsi_asing), 0.55);
  assert.equal(turunan([{ q: "pajak kripto" }], s), null);
  assert.deepEqual(dariSerpApi(FX, ["A", "B"]).nilai.B, [60, 0, 30]);
});

test("tren: kelompok berjangkar dipecah per 5 dan diskalakan ke jangkar kelompok pertama", () => {
  const k = ["J", "a", "b", "c", "d", "e"].map((q) => ({ q }));
  assert.deepEqual(pecahKelompok(k, "J").map((g) => g.map((x) => x.q)), [["J", "a", "b", "c", "d"], ["J", "e"]]);
  const g1 = { bulan: ["m1", "m2"], nilai: { J: [50, 100], a: [10, 20] } };
  const g2 = { bulan: ["m1", "m2"], nilai: { J: [25, 50], e: [100, 50] } }; // J setengah dari g1 → faktor 2
  const s = gabungKelompok([g1, g2], "J");
  assert.deepEqual(s.nilai.e, [200, 100]);
  assert.deepEqual(s.nilai.J, [50, 100]);
  const p = pangsaTerakhir([{ q: "J", jenis: "lokal" }, { q: "a", jenis: "lokal" }, { q: "e", jenis: "asing" }], s, 2);
  assert.equal(p[0].q, "e");
  assert.ok(Math.abs(p.reduce((a, x) => a + x.pangsa, 0) - 1) < 1e-9);
});

test("tren: topik dipilih dari autocomplete, bukan istilah pencarian", () => {
  const saran = [
    { title: "Pintu", type: "Search term", serpapi_link: "https://serpapi.com/search.json?engine=google_trends&q=Pintu" },
    { title: "Pintu", type: "Door", mid: "/m/02dgv" },
    { title: "Pintu", type: "Crypto exchange", serpapi_link: "https://serpapi.com/search.json?engine=google_trends&q=%2Fg%2F11xyz" },
  ];
  assert.deepEqual(pilihTopik(saran, "Pintu", "crypto"), { mid: "/g/11xyz", judul: "Pintu", jenis: "Crypto exchange" });
  assert.equal(pilihTopik([{ title: "Lain", type: "Company", mid: "/m/1" }], "Pintu"), null);
});

test("tren: tanpa kunci dilewati; dengan kunci menulis osint/tren.json tanpa kunci di dalamnya", async () => {
  const akar = mkdtempSync(join(tmpdir(), "tren-")), terbit = join(akar, "terbit"), konf = join(akar, "konf");
  mkdirSync(konf, { recursive: true });
  writeFileSync(join(konf, "tren.json"), JSON.stringify({ sumber: "uji", geo: "ID", tz: -420, mulai: "2024-01-01", kelompok: [
    { id: "exchange", judul: "x", jangkar: "Indodax", kueri: [{ q: "Indodax", jenis: "lokal" }, { q: "Binance", jenis: "asing" }, { q: "Pintu", jenis: "lokal", topik: true }] },
    { id: "pajak", judul: "y", kueri: [{ q: "pajak kripto" }] }] }));
  assert.equal(await jalankan({ env: {}, terbit, konf }), null);
  const url = [];
  const ambil = async (u) => {
    url.push(u);
    const isi = u.includes("autocomplete") ? { suggestions: [{ title: "Pintu", type: "Cryptocurrency exchange", mid: "/g/11pintu" }] } : FX;
    return { ok: true, status: 200, text: async () => JSON.stringify(isi) };
  };
  const h = await jalankan({ env: { SERPAPI_API_KEY: "kunci-uji-rahasia" }, terbit, konf, ambil, kini: new Date("2024-04-01T00:00:00Z") });
  assert.equal(h.panggilan, 3);
  assert.ok(url[1].includes("engine=google_trends") && url[1].includes("geo=ID") && url[1].includes("%2Fg%2F11pintu"));
  const teks = readFileSync(join(terbit, "osint", "tren.json"), "utf8");
  assert.ok(!teks.includes("kunci-uji-rahasia"));
  assert.match(h.bukti_sha256, /^[0-9a-f]{64}$/);
  assert.equal(h.kelompok[0].pangsa_12_bulan.length, 3);
  // Jalan kedua memakai ID topik yang tersimpan, tanpa autocomplete lagi
  url.length = 0;
  await jalankan({ env: { SERPAPI_API_KEY: "x" }, terbit, konf, ambil, kini: new Date("2024-04-01T00:00:00Z") });
  assert.ok(!url.some((u) => u.includes("autocomplete")));
});

test("tren: jawaban galat tidak menimpa berkas lama", async () => {
  const terbit = mkdtempSync(join(tmpdir(), "tren-"));
  const ambil = async () => ({ ok: false, status: 401, text: async () => JSON.stringify({ error: "Invalid API key." }) });
  assert.equal(await jalankan({ env: { SERPAPI_API_KEY: "x" }, terbit, ambil }), null);
  assert.ok(!existsSync(join(terbit, "osint", "tren.json")));
});

test("tren: jangkar berantai memperhalus kueri yang terbulatkan ke nol", () => {
  const g1 = { bulan: ["m1", "m2"], nilai: { J: [100, 100], K: [20, 10], x: [0, 1] } };
  assert.deepEqual(resolusiRendah([g1], ["K", "x"]), ["x"]);
  const acuan = gabungKelompok([g1], "J");
  const g2 = { bulan: ["m1", "m2"], nilai: { K: [100, 50], x: [40, 30] } }; // K di g2 lima kali skala acuan
  const s = skalakanKe(acuan, g2, "K");
  assert.equal(s.faktor, 0.2);
  assert.deepEqual(s.nilai.x.map((v) => Math.round(v * 100) / 100), [8, 6]);
  assert.equal(skalakanKe(acuan, { bulan: ["m9"], nilai: { K: [5] } }, "K"), null);
});
