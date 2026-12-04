// Buku kuota harian per penyedia, dihitung per tanggal UTC.
//
// Kuota paket gratis (TronGrid, Etherscan, blockchain.info) berlaku per hari,
// sedangkan anggaran di parameter.json berlaku per tahap per jalan. Bila
// workflow dijalankan lebih dari sekali dalam satu hari UTC (jalan terjadwal
// ditambah jalan manual), anggaran per jalan saja bisa melampaui kuota harian
// dan penyedia mulai menolak (429). Buku ini mencatat pemakaian semua tahap
// pada hari yang sama sehingga jatah tahap berikutnya dikurangi lebih dulu.
//
// Murni (tanpa I/O): penyimpanan dilakukan pemanggil.

export const tanggalUtc = (kini) => new Date(kini).toISOString().slice(0, 10);

/** Buku untuk hari ini; buku dari hari lain diganti buku kosong. */
export function bukuHariIni(buku, kini = new Date()) {
  const tanggal = tanggalUtc(kini);
  if (buku && buku.tanggal === tanggal && buku.terpakai) return { tanggal, terpakai: { ...buku.terpakai }, jalan: buku.jalan || 0 };
  return { tanggal, terpakai: {}, jalan: 0 };
}

/**
 * Jatah sebuah tahap: anggaran tahap, tetapi tidak lebih dari sisa batas harian.
 * Penyedia tanpa batas harian di konfigurasi memakai anggaran tahap apa adanya.
 */
export function jatah(buku, nama, anggaran, batasHarian) {
  const a = Number(anggaran);
  const b = Number(batasHarian?.[nama]);
  if (!Number.isFinite(b) || b <= 0) return a;
  const sisa = Math.max(0, b - (buku.terpakai[nama] || 0));
  return Math.min(Number.isFinite(a) ? a : sisa, sisa);
}

/** Buku baru: pemakaian awal ditambah pemakaian tahap ini. Idempoten bila dipanggil ulang dengan angka kumulatif. */
export function tambahkan(bukuAwal, pemakaian) {
  const terpakai = { ...bukuAwal.terpakai };
  for (const [k, v] of Object.entries(pemakaian)) {
    const n = Number(v) || 0;
    if (n) terpakai[k] = (terpakai[k] || 0) + n;
  }
  return { tanggal: bukuAwal.tanggal, terpakai, jalan: bukuAwal.jalan };
}
