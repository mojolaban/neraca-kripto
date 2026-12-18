// Pemeriksaan sebelum keadaan jalan disimpan ke cache GitHub Actions.
// Keadaan yang menyusut dibanding awal jalan (misalnya berkas rusak atau terpotong) tidak boleh
// menjadi titik awal jalan berikutnya. Penyusutan karena migrasi normalisasi (bagian cache sengaja
// dibuang untuk ditarik ulang, lihat migrasi.mjs) tetap disimpan agar kemajuan penarikan ulang tidak hilang.
//
//   node scripts/sehat-cache.mjs --awal   catat keadaan sesudah cache dipulihkan
//   node scripts/sehat-cache.mjs          bandingkan keadaan akhir dengan catatan awal
// Keluaran: baris "ok=true|false" di $GITHUB_OUTPUT.
import { join } from "node:path";
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { baca, CACHE, log } from "./umum.mjs";

export function potret(cache = CACHE) {
  const ag = baca(join(cache, "agregat.json"), null);
  const keadaan = baca(join(cache, "keadaan.json"), null);
  return { transfer: ag?.transfer ?? null, normalisasi: keadaan?.normalisasi || null };
}

export function periksa({ awal, akhir }) {
  if (akhir.transfer == null) return { ok: false, alasan: "agregat tidak ada di cache" };
  if (!awal || !awal.transfer) return { ok: true, alasan: `jalan pertama atau cache awal kosong; ${akhir.transfer} transfer` };
  if (awal.normalisasi !== akhir.normalisasi) return { ok: true, alasan: `migrasi normalisasi v${awal.normalisasi}→v${akhir.normalisasi}; penarikan ulang dilanjutkan dari ${akhir.transfer} transfer` };
  if (akhir.transfer < awal.transfer * 0.98) return { ok: false, alasan: `agregat menyusut dari ${awal.transfer} ke ${akhir.transfer} transfer` };
  return { ok: true, alasan: `${awal.transfer} → ${akhir.transfer} transfer` };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const berkas = join(process.env.RUNNER_TEMP || tmpdir(), "sehat-cache-awal.json");
  if (process.argv.includes("--awal")) {
    const p = potret();
    writeFileSync(berkas, JSON.stringify(p));
    log(`sehat-cache: keadaan awal ${JSON.stringify(p)}`);
  } else {
    let awal = null;
    try { awal = JSON.parse(readFileSync(berkas, "utf8")); } catch {}
    const h = periksa({ awal, akhir: potret() });
    log(`sehat-cache: ${h.ok ? "layak disimpan" : "tidak disimpan"} (${h.alasan})`);
    if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `ok=${h.ok}\n`);
  }
}
