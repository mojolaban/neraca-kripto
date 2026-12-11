// Rekap pengunjung GoatCounter: penyusunan, ringkasan, pola jam, data contoh, dan skrip tanpa jaringan.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { susun, deret, ringkas, polaJam, porsi, contoh, namaUkuran } from "../web/js/inti/pengunjung.js";
import { jalankan } from "../scripts/pengunjung.mjs";

const FX = JSON.parse(readFileSync(new URL("./fixture/goatcounter/jawaban.json", import.meta.url)));

test("pengunjung: hari kosong diisi nol, event dibuang, rincian diurutkan", () => {
  const S = susun({ total: FX["/stats/total"], hits: FX["/stats/hits"], rincian: { toprefs: FX["/stats/toprefs"] }, dibuat: "x", dari: "2026-12-07", sampai: "2026-12-10" });
  assert.deepEqual(S.harian.map((h) => h.n), [0, 5, 0, 16]);
  assert.equal(S.total, 21);
  assert.deepEqual(S.halaman.map((h) => h.path), ["/", "/metodologi.html"]);
  assert.equal(S.halaman[1].harian["2026-12-10"], 4);
  assert.deepEqual(S.rincian.toprefs.map((x) => x.n), [12, 9]);
  assert.deepEqual(S.rincian.locations, []);
  assert.deepEqual(deret(S, 2, "/").map((x) => x.n), [0, 12]);
});

test("pengunjung: ringkasan membandingkan dengan periode sebelumnya", () => {
  const S = susun({ total: FX["/stats/total"], hits: FX["/stats/hits"], dibuat: "x", dari: "2026-12-07", sampai: "2026-12-10" });
  const r = ringkas(S, 2);
  assert.equal(r.total, 16); assert.equal(r.sebelum, 5); assert.equal(r.ubah, 11 / 5);
  assert.equal(r.puncak.t, "2026-12-10"); assert.equal(r.aktif, 1); assert.equal(r.rata, 8);
  assert.equal(ringkas(S, 3).sebelum, null); // hanya 4 hari data, tidak cukup untuk 3 hari pembanding
  const m = polaJam(S, 4);
  assert.equal(m[3][9], 4); // 10 Desember 2026 hari Kamis, baris ke-4 dari Senin
  assert.equal(m.flat().reduce((a, b) => a + b, 0), 21);
});

test("pengunjung: porsi, contoh sintetis, dan nama ukuran layar", () => {
  const p = porsi([{ nama: "a", n: 6 }, { nama: "b", n: 3 }, { nama: "c", n: 1 }], 2);
  assert.deepEqual(p.map((x) => [x.nama, x.p]), [["a", 0.6], ["b", 0.3], ["Lainnya", 0.1]]);
  const C = contoh("2026-12-11", 60);
  assert.equal(C.harian.length, 60);
  assert.equal(C.harian.at(-1).t, "2026-12-11");
  assert.equal(C.total, C.halaman.reduce((a, h) => a + h.n, 0));
  assert.deepEqual(contoh("2026-12-11", 60), C);
  assert.equal(namaUkuran("Computer monitors larger than HD"), "Monitor besar (di atas HD)");
  assert.equal(namaUkuran("Large phones, small tablets"), "Ponsel besar dan tablet kecil");
  assert.equal(namaUkuran("Phones"), "Ponsel");
});

test("pengunjung: skrip dilewati tanpa kode atau kunci, dan menulis rekap dengan ambil palsu", async () => {
  const akar = mkdtempSync(join(tmpdir(), "pg-")), konf = join(akar, "konf"), terbit = join(akar, "terbit");
  mkdirSync(konf);
  writeFileSync(join(konf, "pengunjung.json"), JSON.stringify({ kode: "", hari: 4 }));
  assert.equal(await jalankan({ env: { GOATCOUNTER_API_KEY: "k" }, konf, terbit, jeda: 0, ambil: () => { throw new Error("tidak boleh dipanggil"); } }), null);
  writeFileSync(join(konf, "pengunjung.json"), JSON.stringify({ kode: "rasi-uji", hari: 4 }));
  assert.equal(await jalankan({ env: {}, konf, terbit, jeda: 0 }), null);
  const url = [];
  const ambil = async (u, o) => {
    url.push(u); assert.equal(o.headers.Authorization, "Bearer rahasia");
    const jalur = new URL(u).pathname.replace("/api/v0", "");
    return FX[jalur] ? { ok: true, status: 200, json: async () => FX[jalur] } : { ok: false, status: 400, json: async () => ({}) };
  };
  const S = await jalankan({ env: { GOATCOUNTER_API_KEY: "rahasia" }, konf, terbit, jeda: 0, ambil, kini: new Date("2026-12-10T09:30:00Z") });
  assert.ok(url[0].startsWith("https://rasi-uji.goatcounter.com/api/v0/stats/total?start=2026-12-07T00%3A00%3A00Z&end=2026-12-10T09%3A00%3A00Z"));
  assert.equal(S.total, 21); assert.equal(S.dari, "2026-12-07");
  assert.equal(S.rincian.locations[0].id, "ID");
  const tulisan = JSON.parse(readFileSync(join(terbit, "pengunjung.json"), "utf8"));
  assert.equal(tulisan.harian.length, 4);
  assert.ok(!JSON.stringify(tulisan).includes("rahasia"));
  assert.ok(existsSync(join(terbit, "pengunjung.json")));
});
