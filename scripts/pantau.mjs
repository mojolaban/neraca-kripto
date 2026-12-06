#!/usr/bin/env node
// Pemantauan mingguan: (1) memeriksa seluruh tautan rujukan di halaman dan berkas konfigurasi,
// (2) mencari rilis baru di halaman sumber (siaran pers DJP dan OJK, whitelist OJK, JDIH, Chainalysis, OECD).
// Hasil ditulis ke web/data/osint/pantau.json dan laporan Markdown untuk issue. Tidak mengubah angka model.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { AKAR, KONF, TERBIT, baca, tulis, log } from "./umum.mjs";
import { sha256, bitaKeHex } from "../web/js/inti/kode.js";
import { ambilJalur, nilaiSegar } from "../web/js/inti/segar.js";

/** Kumpulkan URL http(s) dari HTML dan JSON beserta asal berkasnya. */
export function kumpulkanTautan(berkas) {
  const peta = new Map();
  for (const [nama, isi] of berkas) {
    const re = nama.endsWith(".json") ? /"(?:url|sumber|sumber_izin|sumber_daftar|sumber_lokal)"\s*:\s*"(https?:\/\/[^"]+)"/g : /href="(https?:\/\/[^"]+)"/g;
    for (const m of isi.matchAll(re)) {
      const u = m[1].replace(/&amp;/g, "&");
      if (/github\.com\/[^/]+\/neraca-kripto|localhost/.test(u)) continue;
      (peta.get(u) || peta.set(u, new Set()).get(u)).add(nama);
    }
  }
  return [...peta].map(([url, asal]) => ({ url, asal: [...asal].sort() }));
}

/** Ambil judul dan tautan dari halaman daftar yang memuat salah satu kata kunci. */
export function tautanBerkata(html, dasar, kata) {
  const out = new Map();
  const bersih = (s) => s.replace(/<[^>]+>/g, " ").replace(/&nbsp;|&#160;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
  for (const m of String(html).matchAll(/<a\b[^>]*href="([^"#]+)"[^>]*>([\s\S]*?)<\/a>/gi)) {
    const judul = bersih(m[2]);
    if (judul.length < 12) continue;
    if (!kata.some((k) => judul.toLowerCase().includes(k.toLowerCase()))) continue;
    let url; try { url = new URL(m[1], dasar).href; } catch { continue; }
    if (!out.has(url)) out.set(url, judul.slice(0, 200));
  }
  return [...out].map(([url, judul]) => ({ url, judul }));
}

const sidikTeks = (html) => bitaKeHex(sha256(new TextEncoder().encode(String(html).replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim())));

// Sebagian situs (mis. crypto.com) menjawab HEAD dengan 404, 403, atau memutus koneksi, padahal GET berhasil.
// Karena itu setiap jawaban HEAD selain 2xx/3xx dikonfirmasi dengan GET sebelum tautan dinyatakan rusak.
export async function cekSatu(ambil, url) {
  const coba = async (metode) => {
    const k = new AbortController(); const t = setTimeout(() => k.abort(), 20000);
    try { const r = await ambil(url, { method: metode, redirect: "follow", signal: k.signal, headers: { "User-Agent": "Mozilla/5.0 (pemantau tautan neraca-kripto)" } }); return r.status; }
    finally { clearTimeout(t); }
  };
  let s = 0;
  try { s = await coba("HEAD"); } catch { s = 0; }
  if (s >= 200 && s < 400) return { status: s };
  try { return { status: await coba("GET") }; }
  catch (e) { return { status: 0, galat: e.name === "AbortError" ? "waktu habis" : e.message }; }
}

export async function jalankan({ ambil = fetch, konf = KONF, terbit = TERBIT, akar = AKAR, kini = new Date() } = {}) {
  const K = baca(join(konf, "pantau.json"));
  const lama = baca(join(terbit, "osint", "pantau.json"), { sumber: {} });
  const web = join(akar, "web");
  const berkas = [
    ...readdirSync(web).filter((f) => f.endsWith(".html")).map((f) => [f, readFileSync(join(web, f), "utf8")]),
    ...readdirSync(konf).filter((f) => f.endsWith(".json")).map((f) => [`data/konfigurasi/${f}`, readFileSync(join(konf, f), "utf8")]),
  ];
  // 1. Tautan
  const tautan = kumpulkanTautan(berkas);
  const abaikan = new Set(K.tautan?.abaikan_status || []);
  const hasilTautan = [];
  for (let i = 0; i < tautan.length; i += 6) {
    const kel = await Promise.all(tautan.slice(i, i + 6).map(async (t) => ({ ...t, ...(await cekSatu(ambil, t.url)) })));
    hasilTautan.push(...kel);
  }
  // Hanya 404 dan 410 yang pasti rusak. Galat jaringan (misalnya situs pemerintah yang menolak runner di luar negeri) dicatat sebagai tidak terverifikasi.
  const rusak = hasilTautan.filter((t) => t.status === 404 || t.status === 410);
  const takPasti = hasilTautan.filter((t) => abaikan.has(t.status) || t.status === 0);
  // 2. Sumber
  const sumber = {}, temuan = [];
  for (const s of K.sumber) {
    const sebelum = lama.sumber?.[s.id] || {};
    try {
      const r = await ambil(s.url, { headers: { "User-Agent": "Mozilla/5.0 (pemantau sumber neraca-kripto)" } });
      if (!r.ok) { sumber[s.id] = { ...sebelum, status: r.status, dicek: kini.toISOString() }; continue; }
      const html = await r.text();
      const daftar = s.kata?.length ? tautanBerkata(html, s.url, s.kata) : [];
      if (daftar.length || sebelum.dikenal?.length) {
        const dikenal = new Set(sebelum.dikenal || []);
        const baru = sebelum.dikenal ? daftar.filter((d) => !dikenal.has(d.url)) : [];
        if (baru.length) temuan.push({ sumber: s, baru });
        sumber[s.id] = { status: r.status, dicek: kini.toISOString(), dikenal: [...new Set([...(sebelum.dikenal || []), ...daftar.map((d) => d.url)])].slice(-400) };
      } else {
        // Halaman tanpa tautan berkata kunci (misalnya dimuat lewat JavaScript): pantau perubahan isinya.
        const sidik = sidikTeks(html);
        if (sebelum.sidik && sebelum.sidik !== sidik) temuan.push({ sumber: s, berubah: true });
        sumber[s.id] = { status: r.status, dicek: kini.toISOString(), sidik };
      }
    } catch (e) { sumber[s.id] = { ...sebelum, status: 0, galat: e.message, dicek: kini.toISOString() }; }
  }
  // 3. Kesegaran setiap sumber konten (pembaruan.json)
  const P = baca(join(konf, "pembaruan.json"), { sumber: [] });
  const kesegaran = P.sumber.filter((x) => x.berkas).map((x) => {
    const isi = baca(join(akar, "web", x.berkas), null);
    const n = nilaiSegar(isi ? ambilJalur(isi, x.jalur) : null, x.batas_hari, kini);
    return { id: x.id, nama: x.nama, cara: x.cara, status: n.status, tanggal: n.tanggal, umur_hari: n.umur == null ? null : Math.round(n.umur) };
  });
  const usang = kesegaran.filter((x) => x.status !== "segar" && !(x.status === "tak-ada" && x.cara === "otomatis"));
  const hasil = {
    dibuat: kini.toISOString(), heuristik: "Pemeriksaan status HTTP tautan dan pencocokan judul tautan di halaman sumber", keyakinan: "sedang",
    tautan: { total: hasilTautan.length, rusak: rusak.map(({ url, status, galat, asal }) => ({ url, status, galat, asal })), tak_terverifikasi: takPasti.length },
    sumber,
    kesegaran,
  };
  tulis(join(terbit, "osint", "pantau.json"), hasil, { rapi: true });
  const md = [];
  if (temuan.length) {
    md.push("## Rilis atau perubahan baru di sumber", "");
    for (const t of temuan) {
      md.push(`### ${t.sumber.nama}`, `Bagian situs yang mungkin perlu diperbarui: ${t.sumber.bagian}.`, "");
      if (t.berubah) md.push(`Isi halaman berubah sejak pemeriksaan sebelumnya: ${t.sumber.url}`, "");
      for (const b of t.baru || []) md.push(`- [${b.judul}](${b.url})`);
      md.push("");
    }
  }
  if (usang.length) {
    md.push("## Sumber yang perlu diperbarui", "");
    for (const x of usang) md.push(`- **${x.nama}** (${x.cara === "manual" ? "diperbarui manual" : "workflow otomatis, periksa log Actions"}): ${x.tanggal ? `data terakhir ${x.tanggal.slice(0, 10)}, ${x.umur_hari} hari lalu` : "tanggal tidak ditemukan"}.`);
    md.push("");
  }
  if (rusak.length) {
    md.push("## Tautan rusak", "");
    for (const t of rusak) md.push(`- ${t.url} (status ${t.status || t.galat}), dipakai di ${t.asal.join(", ")}`);
    md.push("");
  }
  if (md.length) md.push(`_${hasilTautan.length} tautan diperiksa; ${takPasti.length} tidak dapat diverifikasi otomatis karena situsnya menolak permintaan dari server._`);
  writeFileSync(join(akar, "laporan-pantau.md"), md.join("\n"));
  log(`pantau: ${hasilTautan.length} tautan, ${rusak.length} rusak, ${temuan.length} sumber dengan temuan baru, ${usang.length} sumber perlu diperbarui.`);
  return { hasil, temuan, rusak, usang, laporan: md.join("\n") };
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  jalankan().catch((e) => { console.error(e); process.exitCode = 1; });
}
