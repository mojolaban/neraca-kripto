// Audit jalan pembaruan data. Dijalankan di akhir workflow, juga ketika tahap lain gagal.
// Masukan: .cache/laporan/*.json (ditulis tiap tahap), .cache/kuota-harian.json,
// hasil langkah workflow lewat variabel lingkungan LANGKAH_<TAHAP>, dan berkas terbit.
// Keluaran: web/data/audit.json (diterbitkan) dan ringkasan di step summary GitHub.

import { join } from "node:path";
import { readdirSync, existsSync, appendFileSync } from "node:fs";
import { konfigurasi, baca, tulis, log, CACHE, TERBIT } from "./umum.mjs";
import { susunAudit, TAHAP } from "../web/js/inti/audit.js";

export function jalankan({ cache = CACHE, terbit = TERBIT, env = process.env, kini = new Date() } = {}) {
  const { parameter } = konfigurasi();
  const dirLap = join(cache, "laporan");
  const laporan = {};
  const runId = env.GITHUB_RUN_ID || null;
  if (existsSync(dirLap)) {
    for (const f of readdirSync(dirLap).filter((x) => x.endsWith(".json"))) {
      const l = baca(join(dirLap, f), null);
      if (!l?.tahap) continue;
      // hanya laporan jalan ini: sama run id, atau (lokal) selesai dalam 12 jam terakhir
      const milikJalanIni = runId ? l.jalan === runId : kini - Date.parse(l.selesai || 0) < 12 * 36e5;
      if (milikJalanIni) laporan[l.tahap] = l;
    }
  }
  const langkah = Object.fromEntries(TAHAP.map((t) => [t.id, env[`LANGKAH_${t.id.toUpperCase()}`] || ""]));
  const harga = baca(join(terbit, "harga", "harga.json"), { seri: {} });
  const kurs = baca(join(terbit, "harga", "kurs.json"), { seri: {} });
  const akhir = (o) => Object.keys(o || {}).sort().pop() || null;
  const hargaTerakhir = { BTC: akhir(harga.seri["coingecko:bitcoin"]), ETH: akhir(harga.seri["coingecko:ethereum"]), kurs: akhir(kurs.seri) };
  const lama = baca(join(terbit, "audit.json"), null);
  const audit = susunAudit({
    laporan, langkah,
    kuota: baca(join(cache, "kuota-harian.json"), null),
    batas: parameter.anggaran?.batas_harian || {},
    neraca: baca(join(terbit, "neraca.json"), null),
    labelRingkas: baca(join(terbit, "label", "ringkas.json"), null),
    hargaTerakhir,
    jalan: { id: runId, url: runId && env.GITHUB_REPOSITORY ? `https://github.com/${env.GITHUB_REPOSITORY}/actions/runs/${runId}` : null, pemicu: env.GITHUB_EVENT_NAME || "lokal" },
    riwayatLama: lama?.riwayat || [],
    kini,
  });
  tulis(join(terbit, "audit.json"), audit, { rapi: true });
  log(`audit: ${audit.status}; ${audit.implikasi.length} implikasi; ${audit.penyedia.length} penyedia`);
  if (env.GITHUB_STEP_SUMMARY) {
    const baris = [
      `### Audit jalan: ${audit.status}`, audit.judul, "",
      "| Tahap | Status | Ringkas |", "|---|---|---|",
      ...audit.tahap.map((t) => `| ${t.nama} | ${t.status} | ${t.ringkas || "-"} |`), "",
      "| Penyedia | Panggilan | Berhasil | Gagal | Ulang |", "|---|---:|---:|---:|---:|",
      ...audit.penyedia.map((p) => `| ${p.nama} | ${p.panggilan} | ${p.berhasil} | ${p.gagal} | ${p.ulang} |`), "",
      ...audit.implikasi.map((i) => `- **${i.tingkat}**: ${i.apa} ${i.dampak}`), "",
    ];
    appendFileSync(env.GITHUB_STEP_SUMMARY, baris.join("\n") + "\n");
  }
  return audit;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  try { jalankan(); } catch (e) { console.error(e); process.exit(1); }
}
