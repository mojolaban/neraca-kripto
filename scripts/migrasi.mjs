// Migrasi keadaan cache antarjalan.
//
// Versi 2 (Desember 2026): perbaikan pembagian desimal di normalisasi.js. Nilai koin asli
// dan token EVM di bawah 1 unit (jumlah digit lebih sedikit dari desimalnya) sebelumnya
// tidak dibagi, sehingga agregat EVM menggelembung. Agregat EVM tidak bisa dikoreksi tanpa
// data mentah, jadi bagian EVM dari cache dibuang dan riwayatnya ditarik ulang.
import { join } from "node:path";
import { baca, tulis, log } from "./umum.mjs";

export const VERSI_NORMALISASI = 2;
const EVM = ["ethereum", "polygon", "arbitrum"];

export function migrasiCache(cache) {
  const keadaan = baca(join(cache, "keadaan.json"), null);
  if (!keadaan || (keadaan.normalisasi || 1) >= VERSI_NORMALISASI) return null;
  const evm = (r) => EVM.includes(r);
  const laporan = { alamat: 0, arus: 0, transfer: 0, pihak: 0, tafsir: 0 };

  for (const [k, v] of Object.entries(keadaan.alamat || {})) {
    if (evm(v.rantai)) { delete keadaan.alamat[k]; laporan.alamat++; }
  }
  keadaan.normalisasi = VERSI_NORMALISASI;

  const ag = baca(join(cache, "agregat.json"), null);
  if (ag) {
    for (const [k, v] of Object.entries(ag.arus || {})) {
      if (evm(k.split("|")[2])) { delete ag.arus[k]; laporan.arus++; laporan.transfer += (v[2] || 0) + (v[5] || 0); }
    }
    for (const k of Object.keys(ag.aset || {})) if (evm(k.split("|")[1])) delete ag.aset[k];
    for (const [k, v] of Object.entries(ag.takBernilai || {})) {
      if (evm(k.split("|")[2])) { delete ag.takBernilai[k]; laporan.transfer += v; }
    }
    for (const k of Object.keys(ag.idid || {})) if (k.startsWith("0x")) delete ag.idid[k];
    ag.transfer = Math.max(0, (ag.transfer || 0) - laporan.transfer);
    tulis(join(cache, "agregat.json"), ag);
  }

  for (const r of EVM) {
    const p = baca(join(cache, `pihak-${r}.json.gz`), null);
    if (p) { laporan.pihak += Object.keys(p).length; tulis(join(cache, `pihak-${r}.json.gz`), {}); }
  }

  const tafsir = baca(join(cache, "tafsir.json.gz"), null);
  if (tafsir) {
    for (const k of Object.keys(tafsir)) if (EVM.some((r) => k.startsWith(`${r}:`))) { delete tafsir[k]; laporan.tafsir++; }
    tulis(join(cache, "tafsir.json.gz"), tafsir);
  }

  tulis(join(cache, "keadaan.json"), keadaan);
  log(`migrasi normalisasi v${VERSI_NORMALISASI}: bagian EVM dibuang untuk ditarik ulang ${JSON.stringify(laporan)}`);
  return laporan;
}
