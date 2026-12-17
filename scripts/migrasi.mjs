// Migrasi keadaan cache antarjalan.
//
// Versi 2 (Desember 2026): perbaikan pembagian desimal di normalisasi.js. Nilai koin asli
// dan token EVM di bawah 1 unit (jumlah digit lebih sedikit dari desimalnya) sebelumnya
// tidak dibagi, sehingga agregat EVM menggelembung. Agregat EVM tidak bisa dikoreksi tanpa
// data mentah, jadi bagian EVM dari cache dibuang dan riwayatnya ditarik ulang.
import { join } from "node:path";
//
// Versi 3 (17 Desember 2026): TronGrid `transactions/trc20` ikut mengembalikan peristiwa Approval
// yang selama ini terbaca sebagai transfer. Izin bernilai maksimum menggelembungkan arus TRON,
// terutama setelah sebuah alamat penerima izin sempat dilabeli sebagai wallet Indodax. Normalisasi
// kini hanya memakai peristiwa Transfer; bagian TRON dari cache dibuang dan ditarik ulang.
import { baca, tulis, log } from "./umum.mjs";

export const VERSI_NORMALISASI = 3;
const EVM = ["ethereum", "polygon", "arbitrum"];
// Versi terbitan yang masih sah sebagai patokan pengaman cakupan di olah.mjs. Versi 3 hanya mengoreksi
// TRON, sehingga terbitan versi 2 yang belum tercemar tetap boleh dipertahankan sampai TRON pulih.
export const VERSI_TERBIT_SAH = 2;

export function migrasiCache(cache) {
  const keadaan = baca(join(cache, "keadaan.json"), null);
  if (!keadaan || (keadaan.normalisasi || 1) >= VERSI_NORMALISASI) return null;
  const dari = keadaan.normalisasi || 1;
  // v1→v3 membuang EVM dan TRON; v2→v3 hanya TRON.
  const DIBUANG = [...(dari < 2 ? EVM : []), "tron"];
  const evm = (r) => DIBUANG.includes(r);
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
    for (const k of Object.keys(ag.idid || {})) if ((dari < 2 && k.startsWith("0x")) || /^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(k)) delete ag.idid[k];
    ag.transfer = Math.max(0, (ag.transfer || 0) - laporan.transfer);
    tulis(join(cache, "agregat.json"), ag);
  }

  for (const r of DIBUANG) {
    const p = baca(join(cache, `pihak-${r}.json.gz`), null);
    if (p) { laporan.pihak += Object.keys(p).length; tulis(join(cache, `pihak-${r}.json.gz`), {}); }
  }

  const tafsir = baca(join(cache, "tafsir.json.gz"), null);
  if (tafsir) {
    for (const k of Object.keys(tafsir)) if (DIBUANG.some((r) => k.startsWith(`${r}:`))) { delete tafsir[k]; laporan.tafsir++; }
    tulis(join(cache, "tafsir.json.gz"), tafsir);
  }

  // Fitur deposit address dari riwayat lama (bisa memuat peristiwa Approval) diekstrak ulang.
  const fitur = baca(join(cache, "fitur-deposit.json.gz"), null);
  if (fitur?.fitur) {
    for (const k of Object.keys(fitur.fitur)) if (DIBUANG.some((r) => k.startsWith(`${r}:`))) { delete fitur.fitur[k]; laporan.fitur = (laporan.fitur || 0) + 1; }
    fitur.acuan = (fitur.acuan || []).filter((k) => !DIBUANG.some((r) => k.startsWith(`${r}:`)));
    tulis(join(cache, "fitur-deposit.json.gz"), fitur);
  }

  tulis(join(cache, "keadaan.json"), keadaan);
  log(`migrasi normalisasi v${dari}→v${VERSI_NORMALISASI}: bagian ${DIBUANG.join(", ")} dibuang untuk ditarik ulang ${JSON.stringify(laporan)}`);
  return laporan;
}
