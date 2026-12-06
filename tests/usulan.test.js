// Usulan label wallet: pengurai issue form, validasi, workflow pemeriksa, dan pemantau sumber (tanpa jaringan).
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { uraiIsu, validasi, barisCsv, kenaliRantai } from "../web/js/inti/usulan.js";
import { periksa } from "../scripts/usulan.mjs";
import { kumpulkanTautan, tautanBerkata, cekSatu, jalankan as pantau } from "../scripts/pantau.mjs";

const ISI = `### Chain

tron

### Alamat wallet

TXFBqBbqJommqZf7BV8NNYzePh97UmJodJ

### ID entitas

pintu

### Peran wallet

hot

### Dasar atribusi

uji

### Bukti

${"ab".repeat(32)}

### Catatan

_No response_

### Pernyataan

- [X] Alamat ini milik layanan, bukan wallet pribadi seseorang.`;

const ENT = [{ id: "pintu", nama: "Pintu" }, { id: "indodax", nama: "Indodax" }];

test("usulan: issue form diurai dan divalidasi menjadi baris CSV", () => {
  const u = uraiIsu(ISI);
  assert.deepEqual([u.rantai, u.entitas, u.peran, u.dasar, u.setuju, u.catatan], ["tron", "pintu", "hot", "uji", true, ""]);
  const h = validasi({ ...u, tanggal: "2026-12-03" }, { entitas: ENT });
  assert.equal(h.sah, true);
  assert.equal(barisCsv(h.entri), `tron,TXFBqBbqJommqZf7BV8NNYzePh97UmJodJ,pintu,Hot wallet,Transaksi uji milik sendiri: ${"ab".repeat(32)},2026-12-03,sedang`);
  assert.equal(kenaliRantai("TXFBqBbqJommqZf7BV8NNYzePh97UmJodJ"), "tron");
});

test("usulan: alamat salah, bukti bukan https, entitas tak dikenal, dan tanpa pernyataan ditolak", () => {
  const h = validasi({ rantai: "ethereum", alamat: "0x123", entitas: "anon", peran: "hot", dasar: "por", bukti: "http://contoh", setuju: false }, { entitas: ENT });
  assert.equal(h.sah, false);
  assert.equal(h.galat.length, 4);
  const d = validasi({ rantai: "ethereum", alamat: "0x" + "A".repeat(40), entitas: "indodax", peran: "cold", dasar: "por", bukti: "https://contoh.id/por", setuju: true },
    { entitas: ENT, terdaftar: new Set([`ethereum|0x${"a".repeat(40)}`]) });
  assert.match(d.galat[0], /sudah ada/);
});

test("usulan: workflow pemeriksa melewati issue tanpa label dan menolak banjir usulan", () => {
  const akar = mkdtempSync(join(tmpdir(), "usulan-"));
  const konf = join(akar, "konf"), terbit = join(akar, "terbit");
  mkdirSync(konf, { recursive: true }); mkdirSync(join(terbit, "label"), { recursive: true });
  writeFileSync(join(konf, "entitas.json"), JSON.stringify({ entitas: ENT }));
  writeFileSync(join(konf, "alamat-manual.csv"), "rantai,alamat,entitas,peran,dasar,tanggal_cek,keyakinan\n");
  writeFileSync(join(terbit, "label", "alamat.json"), JSON.stringify({ label: [] }));
  const isu = { body: ISI, labels: [{ name: "usulan-label" }], created_at: "2026-12-03T00:00:00Z" };
  assert.equal(periksa({ event: { issue: { ...isu, labels: [] } }, konf, terbit }).status, "lewati");
  const ok = periksa({ event: { issue: isu }, konf, terbit });
  assert.equal(ok.status, "sah");
  assert.match(ok.komentar, /Pull request dibuka/);
  assert.equal(periksa({ event: { issue: isu }, konf, terbit, terbukaOlehPengusul: 9 }).status, "tolak");
});

test("pantau: tautan dikumpulkan, rilis baru dan tautan rusak dilaporkan", async () => {
  const t = kumpulkanTautan([["a.html", '<a href="https://x.id/a">A</a><a href="https://github.com/mojolaban/neraca-kripto">repo</a>'], ["data/konfigurasi/b.json", '{"url": "https://x.id/a"}']]);
  assert.deepEqual(t, [{ url: "https://x.id/a", asal: ["a.html", "data/konfigurasi/b.json"] }]);
  const d = tautanBerkata('<a href="/sp/1">Penerimaan pajak kripto naik tajam</a><a href="/sp/2">Lomba foto</a>', "https://pajak.go.id/id/siaran-pers", ["kripto"]);
  assert.deepEqual(d, [{ url: "https://pajak.go.id/sp/1", judul: "Penerimaan pajak kripto naik tajam" }]);

  const akar = mkdtempSync(join(tmpdir(), "pantau-"));
  const konf = join(akar, "web", "data", "konfigurasi"), terbit = join(akar, "web", "data");
  mkdirSync(konf, { recursive: true });
  writeFileSync(join(akar, "web", "index.html"), '<a href="https://rusak.id/x">x</a><a href="https://baik.id/">y</a>');
  writeFileSync(join(konf, "pantau.json"), JSON.stringify({ sumber: [{ id: "djp", nama: "DJP", url: "https://djp.id/sp", kata: ["kripto"], bagian: "pajak.json" }], tautan: { abaikan_status: [403] } }));
  let halaman = '<a href="/sp/1">Siaran pers pajak kripto pertama</a>';
  const ambil = async (url) => ({ status: url.includes("rusak") ? 404 : 200, ok: !url.includes("rusak"), text: async () => halaman });
  const a = await pantau({ ambil, konf, terbit, akar, kini: new Date("2026-12-07") });
  assert.equal(a.rusak.length, 1);
  assert.equal(a.temuan.length, 0); // jalan pertama hanya mencatat
  halaman += '<a href="/sp/2">Siaran pers pajak kripto kedua</a>';
  const b = await pantau({ ambil, konf, terbit, akar, kini: new Date("2026-12-14") });
  assert.equal(b.temuan[0].baru[0].url, "https://djp.id/sp/2");
  assert.match(readFileSync(join(akar, "laporan-pantau.md"), "utf8"), /Siaran pers pajak kripto kedua/);
});

test("pantau: 404 pada HEAD dikonfirmasi dengan GET sebelum dianggap rusak", async () => {
  const panggil = [];
  const ambil = (kodeHead, kodeGet) => async (url, o) => { panggil.push(o.method); if (o.method === "HEAD") { if (kodeHead === "putus") throw new TypeError("fetch failed"); return { status: kodeHead }; } return { status: kodeGet }; };
  assert.deepEqual(await cekSatu(ambil(404, 200), "https://x.id/a"), { status: 200 });
  assert.deepEqual(await cekSatu(ambil("putus", 200), "https://x.id/a"), { status: 200 });
  assert.deepEqual(await cekSatu(ambil(404, 404), "https://x.id/a"), { status: 404 });
  panggil.length = 0;
  assert.deepEqual(await cekSatu(ambil(200, 500), "https://x.id/a"), { status: 200 });
  assert.deepEqual(panggil, ["HEAD"]);
});
