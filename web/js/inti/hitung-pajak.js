// Hitungan pajak ilustratif untuk kalkulator Panduan. Tarif dan PTKP dibaca dari
// web/data/konfigurasi/pajak.json (bagian "ilustrasi"), tidak ditulis di kode.

/** PPh Pasal 17 progresif atas penghasilan kena pajak; mengembalikan total dan rincian per lapisan. */
export function pph17(pkp, lapisan) {
  let sisa = Math.max(0, pkp), bawah = 0, total = 0;
  const rinci = [];
  for (const l of lapisan) {
    const atas = l.sampai ?? Infinity;
    const kena = Math.max(0, Math.min(sisa, atas - bawah));
    if (kena > 0) { rinci.push({ dari: bawah, sampai: l.sampai, tarif: l.tarif, dasar: kena, pajak: kena * l.tarif }); total += kena * l.tarif; sisa -= kena; }
    bawah = atas;
    if (sisa <= 0) break;
  }
  return { total, rinci };
}

/** Tambahan PPh karena penghasilan baru di atas penghasilan lain (tarif marjinal), setelah PTKP. */
export function tambahanPph({ penghasilan, lain = 0, ptkp = 0, lapisan }) {
  const sebelum = pph17(Math.max(0, lain - ptkp), lapisan);
  const sesudah = pph17(Math.max(0, lain + Math.max(0, penghasilan) - ptkp), lapisan);
  return { tambahan: sesudah.total - sebelum.total, sebelum, sesudah, efektif: penghasilan > 0 ? (sesudah.total - sebelum.total) / penghasilan : 0 };
}
