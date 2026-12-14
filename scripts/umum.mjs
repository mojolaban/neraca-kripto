// Fungsi bersama untuk skrip pengolahan data (Node 22, tanpa dependensi).

import { readFileSync, writeFileSync, mkdirSync, existsSync, renameSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync, gunzipSync } from "node:zlib";
import { bukuHariIni, jatah, tambahkan } from "../web/js/inti/kuota.js";

export const AKAR = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const CACHE = process.env.NERACA_CACHE || join(AKAR, ".cache");
export const KONF = join(AKAR, "web", "data", "konfigurasi");
export const TERBIT = join(AKAR, "web", "data");

export function baca(jalur, cadangan) {
  if (!existsSync(jalur)) return cadangan;
  const isi = readFileSync(jalur);
  const teks = jalur.endsWith(".gz") ? gunzipSync(isi).toString("utf8") : isi.toString("utf8");
  return JSON.parse(teks);
}

/** Tulis atomik (berkas sementara lalu ganti nama) agar jalan yang terputus tidak merusak keadaan. */
export function tulis(jalur, data, { rapi = false } = {}) {
  mkdirSync(dirname(jalur), { recursive: true });
  const teks = JSON.stringify(data, null, rapi ? 1 : 0) + (rapi ? "\n" : "");
  const isi = jalur.endsWith(".gz") ? gzipSync(teks) : teks;
  writeFileSync(jalur + ".tmp", isi);
  renameSync(jalur + ".tmp", jalur);
}

export const konfigurasi = () => ({
  aset: baca(join(KONF, "aset.json")),
  entitas: baca(join(KONF, "entitas.json")),
  parameter: baca(join(KONF, "parameter.json")),
  pembanding: baca(join(KONF, "pembanding.json")),
  periode: baca(join(KONF, "periode.json")),
  deteksi: baca(join(KONF, "deteksi.json"), null),
});

// Pesan log yang menandakan masalah dikumpulkan untuk laporan audit tiap tahap.
export const PERINGATAN = [];
const POLA_MASALAH = /gagal|menolak|habis|dilewati|galat|tidak tersedia|error|timeout|berhenti/i;
export const log = (...a) => {
  console.log(new Date().toISOString().slice(11, 19), ...a);
  const teks = a.map((x) => (typeof x === "string" ? x : JSON.stringify(x))).join(" ");
  if (POLA_MASALAH.test(teks) && PERINGATAN.length < 400) PERINGATAN.push({ waktu: new Date().toISOString(), teks: teks.slice(0, 300) });
};

/**
 * Laporan satu tahap untuk audit jalan: waktu, statistik setiap penyedia,
 * hasil utama, dan peringatan yang muncul sejak tahap dimulai.
 * Ditulis ke .cache/laporan/<tahap>.json; scripts/audit.mjs merangkumnya.
 */
export function laporTahap(cache, tahap, { mulai, pb = {}, hasil = {}, dariPeringatan = 0 } = {}) {
  const penyedia = Object.fromEntries(Object.entries(pb).filter(([, v]) => v && typeof v.statistik === "function").map(([k, v]) => [k, v.statistik()]));
  const isi = { tahap, jalan: process.env.GITHUB_RUN_ID || null, mulai: mulai ? new Date(mulai).toISOString() : null, selesai: new Date().toISOString(), penyedia, hasil, peringatan: PERINGATAN.slice(dariPeringatan, dariPeringatan + 60) };
  tulis(join(cache, "laporan", `${tahap}.json`), isi, { rapi: true });
  return isi;
}

/** Batas waktu jalan: berhenti rapi sebelum batas job GitHub Actions. */
export function tenggat(menit) {
  const akhir = Date.now() + menit * 60_000;
  return () => Date.now() > akhir;
}

/** Ambil teks dari berkas lokal (mode pengembangan) atau URL. */
export async function ambilTeks(url, lokal) {
  if (lokal && existsSync(lokal)) return readFileSync(lokal, "utf8");
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.text();
}

export const argumen = () => Object.fromEntries(process.argv.slice(2).map((a) => {
  const [k, v] = a.replace(/^--/, "").split("=");
  return [k, v ?? true];
}));

/**
 * Buku kuota harian (UTC) di cache: setiap tahap mengurangi jatahnya dengan
 * pemakaian tahap dan jalan sebelumnya pada hari yang sama. `simpan(pb)` boleh
 * dipanggil berkali-kali; angka yang ditulis selalu pemakaian awal + kumulatif tahap ini.
 */
export function kuotaHarian(cache, batasHarian, kini = new Date()) {
  const jalur = join(cache, "kuota-harian.json");
  const awal = bukuHariIni(baca(jalur, null), kini);
  return {
    buku: awal,
    jatah: (nama, anggaran) => jatah(awal, nama, anggaran, batasHarian),
    simpan(pb) {
      const pemakaian = Object.fromEntries(Object.entries(pb).map(([k, v]) => [k, v?.terpakai || 0]));
      tulis(jalur, tambahkan(awal, pemakaian), { rapi: true });
    },
  };
}
