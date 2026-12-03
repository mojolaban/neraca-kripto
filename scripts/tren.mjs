#!/usr/bin/env node
// Tarik indikator Google Trends melalui SerpApi (kunci dari env SERPAPI_API_KEY; tidak pernah ditulis ke berkas).
// Jalan bulanan (.github/workflows/tren.yml). Satu permintaan per kelompok; paket gratis SerpApi 250 pencarian per bulan.
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { baca, tulis, log, KONF, TERBIT } from "./umum.mjs";
import { dariSerpApi, turunan, rataTerakhir } from "../web/js/inti/tren.js";
import { sha256, bitaKeHex } from "../web/js/inti/kode.js";

export async function jalankan({ ambil = fetch, env = process.env, kini = new Date(), terbit = TERBIT, konf = KONF } = {}) {
  const kunci = env.SERPAPI_API_KEY;
  if (!kunci) { log("tren: SERPAPI_API_KEY tidak tersedia; dilewati."); return null; }
  const K = baca(join(konf, "tren.json"));
  const sampai = kini.toISOString().slice(0, 10);
  const mentah = [], kelompok = [];
  for (const g of K.kelompok) {
    const q = new URLSearchParams({ engine: "google_trends", data_type: "TIMESERIES", q: g.kueri.map((k) => k.q).join(","), geo: K.geo, tz: String(K.tz), date: `${K.mulai} ${sampai}`, api_key: kunci });
    const r = await ambil(`https://serpapi.com/search.json?${q}`);
    const teks = await r.text();
    let j;
    try { j = JSON.parse(teks); } catch { j = null; }
    if (!r.ok || !j || j.error || j.search_metadata?.status === "Error") {
      log(`tren: kelompok ${g.id} gagal (${r.status}${j?.error ? `: ${j.error}` : ""}); berkas lama dipertahankan.`);
      return null;
    }
    const seri = dariSerpApi(j);
    if (!seri.bulan.length) { log(`tren: kelompok ${g.id} kosong; berkas lama dipertahankan.`); return null; }
    mentah.push(JSON.stringify(j.interest_over_time));
    const t = turunan(g.kueri, seri);
    kelompok.push({ id: g.id, judul: g.judul, kueri: g.kueri, bulan: seri.bulan, nilai: seri.nilai, turunan: t,
      porsi_asing_12_bulan: t ? rataTerakhir(t.porsi_asing, 12) : null });
  }
  const hasil = {
    versi: 1, dibuat: kini.toISOString(), sumber: K.sumber, geo: K.geo, rentang: [K.mulai, sampai],
    catatan: K.catatan, heuristik: "Pangsa minat pencarian nama exchange sebagai indikasi preferensi platform",
    keyakinan: "rendah", bukti_sha256: bitaKeHex(sha256(new TextEncoder().encode(mentah.join("\n")))), kelompok,
  };
  tulis(join(terbit, "osint", "tren.json"), hasil, { rapi: true });
  log(`tren: ${kelompok.length} kelompok, ${kelompok[0]?.bulan.length || 0} bulan.`);
  return hasil;
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  jalankan().catch((e) => { console.error(e); process.exitCode = 1; });
}
