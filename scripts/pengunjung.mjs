#!/usr/bin/env node
// Rekap pengunjung situs dari GoatCounter (kunci dari env GOATCOUNTER_API_KEY; tidak pernah ditulis ke berkas).
// Kode situs GoatCounter disimpan di konfigurasi/pengunjung.json. Jalan setiap enam jam (.github/workflows/pengunjung.yml).
// Batas API 4 permintaan per detik; skrip ini memberi jeda 300 ms di antara permintaan.
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { baca, tulis, log, KONF, TERBIT } from "./umum.mjs";
import { susun, RINCIAN } from "../web/js/inti/pengunjung.js";

const tunggu = (ms) => new Promise((r) => setTimeout(r, ms));

export async function jalankan({ ambil = fetch, env = process.env, kini = new Date(), terbit = TERBIT, konf = KONF, jeda = 300 } = {}) {
  const K = baca(join(konf, "pengunjung.json"), {});
  const kunci = env.GOATCOUNTER_API_KEY, kode = env.GOATCOUNTER_KODE || K.kode;
  if (!kode) { log("pengunjung: kode situs GoatCounter belum diisi di konfigurasi/pengunjung.json; dilewati."); return null; }
  if (!kunci) { log("pengunjung: GOATCOUNTER_API_KEY tidak tersedia; dilewati."); return null; }
  const hari = K.hari || 120;
  const akhir = new Date(Date.UTC(kini.getUTCFullYear(), kini.getUTCMonth(), kini.getUTCDate(), kini.getUTCHours()));
  const awal = new Date(akhir); awal.setUTCDate(awal.getUTCDate() - (hari - 1)); awal.setUTCHours(0);
  const rentang = { start: awal.toISOString().replace(".000", ""), end: akhir.toISOString().replace(".000", "") };
  const api = async (jalur, param = {}) => {
    const url = `https://${kode}.goatcounter.com/api/v0${jalur}?${new URLSearchParams({ ...rentang, ...param })}`;
    const r = await ambil(url, { headers: { Authorization: `Bearer ${kunci}`, "Content-Type": "application/json" } });
    if (!r.ok) throw new Error(`pengunjung: ${jalur} dijawab ${r.status}`);
    await tunggu(jeda);
    return r.json();
  };
  const total = await api("/stats/total");
  const hits = await api("/stats/hits", { limit: "100", group: "day" });
  const rincian = {};
  for (const k of RINCIAN) {
    try { rincian[k] = await api(`/stats/${k}`, { limit: "100" }); }
    catch (e) { log(`${e.message}; rincian ${k} dilewati.`); }
  }
  const S = susun({ total, hits, rincian, dibuat: kini.toISOString(), dari: awal.toISOString().slice(0, 10), sampai: akhir.toISOString().slice(0, 10) });
  tulis(join(terbit, "pengunjung.json"), S);
  log(`pengunjung: ${S.total} kunjungan dalam ${S.harian.length} hari, ${S.halaman.length} halaman.`);
  return S;
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  jalankan().catch((e) => { console.error(e); process.exitCode = 1; });
}
