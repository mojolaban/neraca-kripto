// Gerbang mutu: dijalankan setelah olah dan sebelum data terbit.
// Bila ada temuan berat, berkas hasil olah dan sampling dikembalikan ke versi terbit sebelumnya
// (HEAD) sehingga situs tidak menampilkan angka yang tidak wajar. Temuan dicatat di laporan tahap
// dan ringkasan jalan; langkah keluar dengan kode 1 agar jalan ditandai gagal.
import { execFileSync } from "node:child_process";
import { appendFileSync } from "node:fs";
import { join } from "node:path";
import { baca, log, laporTahap, konfigurasi, CACHE, TERBIT } from "./umum.mjs";
import { periksaGerbang } from "../web/js/inti/gerbang.js";

const DIPULIHKAN = ["neraca.json", "arus.json", "sampel", "unduh"];

function dariHead(rel) {
  try { return JSON.parse(execFileSync("git", ["show", `HEAD:web/data/${rel}`], { encoding: "utf8", maxBuffer: 1 << 28 })); }
  catch { return null; }
}

const mulai = Date.now();
const { parameter } = konfigurasi();
const baru = { neraca: baca(join(TERBIT, "neraca.json"), null), arus: baca(join(TERBIT, "arus.json"), null) };
const lama = { neraca: dariHead("neraca.json"), arus: null };
const hasil = periksaGerbang({ baru, lama, konf: parameter.gerbang_mutu || {}, tahunBerjalan: String(new Date().getUTCFullYear()) });
for (const t of hasil.temuan) log(`gerbang ${t.tingkat}: ${t.teks}`);

let dipulihkan = false;
if (!hasil.lolos) {
  try {
    execFileSync("git", ["checkout", "HEAD", "--", ...DIPULIHKAN.map((p) => `web/data/${p}`)], { stdio: "inherit" });
    dipulihkan = true;
    log("gerbang: hasil jalan ini ditahan; berkas neraca, arus, sampel, dan unduh dikembalikan ke terbitan sebelumnya.");
  } catch (e) { log(`gerbang: gagal memulihkan berkas: ${e.message}`); }
}
laporTahap(CACHE, "gerbang", { mulai, hasil: { lolos: hasil.lolos, dipulihkan, temuan: hasil.temuan } });
if (process.env.GITHUB_STEP_SUMMARY) {
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, [`### Gerbang mutu: ${hasil.lolos ? "lolos" : "DITAHAN"}`, "", ...hasil.temuan.map((t) => `- ${t.tingkat}: ${t.teks}`), ""].join("\n"));
}
if (!hasil.lolos) process.exit(1);
