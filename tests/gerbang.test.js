import { test } from "node:test";
import assert from "node:assert/strict";
import { periksaGerbang } from "../web/js/inti/gerbang.js";

const tahun = (th, usd) => ({ tahun: th, bruto_teramati: { usd, idr: usd * 16000 }, A: { masuk: { tengah: usd / 4 } } });
const neraca = (seri, n = 1000) => ({ tahunan: seri.map(([th, v]) => tahun(th, v)), bulanan: [{ bulan: "2025-01", asing_masuk: 1e6, tak_masuk: 2e6 }], cakupan: { transfer_dicatat: n } });

test("gerbang: data wajar lolos", () => {
  const h = periksaGerbang({ baru: { neraca: neraca([["2024", 4.6e9], ["2025", 4.1e9]]) }, lama: { neraca: neraca([["2024", 4.5e9], ["2025", 4.0e9]]) }, tahunBerjalan: "2026" });
  assert.equal(h.lolos, true);
});

test("gerbang: nilai raksasa dari salah tafsir ditahan", () => {
  const N = neraca([["2024", 2.2e57], ["2025", 8.5e56]]);
  N.bulanan.push({ bulan: "2025-02", tak_masuk: 1.1e56 });
  const arus = { kolom: ["bulan", "entitas", "rantai", "lawan", "masuk_usd", "masuk_idr", "masuk_n", "keluar_usd"], baris: [["2025-02", "indodax", "tron", "tak-berlabel", 1.1e56, 1.8e60, 10, 5]] };
  const h = periksaGerbang({ baru: { neraca: N, arus }, lama: { neraca: neraca([["2024", 4.5e9], ["2025", 4.0e9]]) }, tahunBerjalan: "2026" });
  assert.equal(h.lolos, false);
  const kode = new Set(h.temuan.map((t) => t.kode));
  for (const k of ["bruto-tak-wajar", "bulanan-tak-wajar", "arus-tak-wajar", "lonjakan"]) assert.ok(kode.has(k), k);
});

test("gerbang: anjlok tajam pada tahun yang sudah selesai ditahan, tahun berjalan diabaikan", () => {
  const h = periksaGerbang({ baru: { neraca: neraca([["2024", 1e9], ["2026", 1e8]]) }, lama: { neraca: neraca([["2024", 4.5e9], ["2026", 2e9]]) }, tahunBerjalan: "2026" });
  assert.equal(h.lolos, false);
  assert.deepEqual(h.temuan.filter((t) => t.tingkat === "berat").map((t) => t.kode), ["anjlok"]);
});

test("gerbang: NaN dan Infinity ditahan", () => {
  const h = periksaGerbang({ baru: { neraca: neraca([["2024", Infinity]]) }, lama: null, tahunBerjalan: "2026" });
  assert.equal(h.lolos, false);
});
