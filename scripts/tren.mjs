#!/usr/bin/env node
// Tarik indikator Google Trends melalui SerpApi (kunci dari env SERPAPI_API_KEY; tidak pernah ditulis ke berkas).
// Jalan bulanan (.github/workflows/tren.yml). Kelompok exchange dipecah per 5 kueri dengan satu jangkar bersama.
// ID topik untuk nama yang ambigu dicari sekali lewat autocomplete dan disimpan di osint/tren-topik.json.
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { baca, tulis, log, KONF, TERBIT } from "./umum.mjs";
import { dariSerpApi, gabungKelompok, pecahKelompok, turunan, rataTerakhir, pangsaTerakhir, pilihTopik, skalakanKe, resolusiRendah } from "../web/js/inti/tren.js";
import { sha256, bitaKeHex } from "../web/js/inti/kode.js";

async function serp(ambil, param, kunci) {
  const r = await ambil(`https://serpapi.com/search.json?${new URLSearchParams({ ...param, api_key: kunci })}`);
  const teks = await r.text();
  let j = null;
  try { j = JSON.parse(teks); } catch { /* bukan JSON */ }
  if (!r.ok || !j || j.error || j.search_metadata?.status === "Error") {
    const e = new Error(`${r.status}${j?.error ? `: ${j.error}` : ""}`);
    e.galat = true;
    throw e;
  }
  return j;
}

export async function jalankan({ ambil = fetch, env = process.env, kini = new Date(), terbit = TERBIT, konf = KONF } = {}) {
  const kunci = env.SERPAPI_API_KEY;
  if (!kunci) { log("tren: SERPAPI_API_KEY tidak tersedia; dilewati."); return null; }
  const K = baca(join(konf, "tren.json"));
  const jalurTopik = join(terbit, "osint", "tren-topik.json");
  const topik = baca(jalurTopik, {});
  const sampai = kini.toISOString().slice(0, 10);
  const mentah = [], kelompok = [];
  let panggilan = 0;
  try {
    // 1. ID topik untuk kueri yang ambigu (sekali saja; hasil disimpan)
    for (const g of K.kelompok) for (const k of g.kueri) {
      if (!k.topik || k.q in topik) continue;
      const j = await serp(ambil, { engine: "google_trends_autocomplete", q: k.q, hl: "id" }, kunci);
      panggilan++;
      topik[k.q] = pilihTopik(j.suggestions, k.q, k.petunjuk || "");
      log(`tren: topik ${k.q} → ${topik[k.q] ? `${topik[k.q].judul} (${topik[k.q].jenis})` : "tidak ditemukan, memakai istilah pencarian"}`);
    }
    // 2. Deret waktu per kelompok
    for (const g of K.kelompok) {
      const bagian = g.jangkar ? pecahKelompok(g.kueri, g.jangkar) : [g.kueri];
      const hasil = [];
      for (const b of bagian) {
        const q = b.map((k) => k.cari || topik[k.q]?.mid || k.q).join(",");
        const j = await serp(ambil, { engine: "google_trends", data_type: "TIMESERIES", q, geo: K.geo, tz: String(K.tz), date: `${K.mulai} ${sampai}` }, kunci);
        panggilan++;
        const seri = dariSerpApi(j, b.map((k) => k.q));
        if (!seri.bulan.length) throw Object.assign(new Error(`kelompok ${g.id} kosong`), { galat: true });
        mentah.push(JSON.stringify(j.interest_over_time));
        hasil.push(seri);
      }
      const seri = g.jangkar ? gabungKelompok(hasil, g.jangkar) : hasil[0];
      // Jangkar berantai: kueri yang terbulatkan hampir nol dibandingkan ulang dengan jangkar yang lebih kecil.
      let diperhalus = [];
      if (g.jangkar && g.jangkar_kecil) {
        const lain = g.kueri.map((k) => k.q).filter((q) => q !== g.jangkar && q !== g.jangkar_kecil);
        const rendah = new Set(resolusiRendah(hasil, lain, g.ambang_resolusi || 5));
        const jk = g.kueri.find((k) => k.q === g.jangkar_kecil);
        const kecil = g.kueri.filter((k) => rendah.has(k.q));
        if (jk && kecil.length) {
          for (const b of pecahKelompok([jk, ...kecil], jk.q)) {
            const q = b.map((k) => k.cari || topik[k.q]?.mid || k.q).join(",");
            const j = await serp(ambil, { engine: "google_trends", data_type: "TIMESERIES", q, geo: K.geo, tz: String(K.tz), date: `${K.mulai} ${sampai}` }, kunci);
            panggilan++;
            const sb = dariSerpApi(j, b.map((k) => k.q));
            mentah.push(JSON.stringify(j.interest_over_time));
            const sk = skalakanKe(seri, sb, jk.q);
            if (sk) for (const [nama, d] of Object.entries(sk.nilai)) { seri.nilai[nama] = d; diperhalus.push(nama); }
          }
        }
      }
      const t = turunan(g.kueri, seri);
      kelompok.push({
        id: g.id, judul: g.judul, jangkar: g.jangkar || null, catatan_daftar: g.catatan_daftar || null, sumber_daftar: g.sumber_daftar || null,
        kueri: g.kueri.map((k) => ({ q: k.q, jenis: k.jenis, cari: k.cari || null, ambigu: !!k.ambigu, topik: topik[k.q] ? topik[k.q].judul : null, jangkar_kecil: diperhalus.includes(k.q) ? g.jangkar_kecil : null })),
        jangkar_kecil: g.jangkar_kecil || null,
        bulan: seri.bulan, nilai: seri.nilai, turunan: t,
        porsi_asing_12_bulan: t ? rataTerakhir(t.porsi_asing, 12) : null,
        pangsa_12_bulan: t ? pangsaTerakhir(g.kueri, seri, 12) : null,
      });
    }
  } catch (e) {
    if (!e.galat) throw e;
    log(`tren: permintaan gagal (${e.message}); berkas lama dipertahankan.`);
    tulis(jalurTopik, topik, { rapi: true });
    return null;
  }
  tulis(jalurTopik, topik, { rapi: true });
  const hasil = {
    versi: 2, dibuat: kini.toISOString(), sumber: K.sumber, geo: K.geo, rentang: [K.mulai, sampai], panggilan,
    catatan: K.catatan, heuristik: "Pangsa minat pencarian nama exchange sebagai indikasi preferensi platform",
    keyakinan: "rendah", bukti_sha256: bitaKeHex(sha256(new TextEncoder().encode(mentah.join("\n")))), kelompok,
  };
  tulis(join(terbit, "osint", "tren.json"), hasil, { rapi: true });
  log(`tren: ${kelompok.length} kelompok, ${kelompok[0]?.bulan.length || 0} bulan, ${panggilan} panggilan SerpApi.`);
  return hasil;
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  jalankan().catch((e) => { console.error(e); process.exitCode = 1; });
}
