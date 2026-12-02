// Fungsi bersama untuk skrip pipa data (Node 22, tanpa dependensi).

import { readFileSync, writeFileSync, mkdirSync, existsSync, renameSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync, gunzipSync } from "node:zlib";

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
});

export const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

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
