// Penilaian transfer dalam USD dan IDR pada tanggal transaksi.
// Harga: DeFiLlama (harian, USD). Kurs: Frankfurter (ECB, hari kerja); hari
// tanpa kurs memakai kurs terakhir yang tersedia. Kurs pajak KMK berbeda dari
// kurs ini; catatan itu ditampilkan di situs.

const tanggal = (detik) => new Date(detik * 1000).toISOString().slice(0, 10);

/** Cari nilai pada tanggal itu atau tanggal sebelumnya paling jauh `mundur` hari. */
function cari(peta, tgl, mundur = 7) {
  if (!peta) return null;
  if (peta[tgl] != null) return peta[tgl];
  const t = Date.parse(tgl + "T00:00:00Z");
  for (let i = 1; i <= mundur; i++) {
    const d = new Date(t - i * 864e5).toISOString().slice(0, 10);
    if (peta[d] != null) return peta[d];
  }
  return null;
}

/**
 * @param aset   konfigurasi aset.json
 * @param harga  { "coingecko:ethereum": { "2024-01-01": 2300, ... }, ... }
 * @param kurs   { "2024-01-02": 15500, ... } (IDR per USD)
 */
export function buatPenilai({ aset, harga, kurs }) {
  const kursUrut = Object.keys(kurs || {}).sort();
  const kursPada = (tgl) => {
    const k = cari(kurs, tgl, 10);
    if (k != null) return k;
    // di luar cakupan seri: pakai titik terdekat
    if (!kursUrut.length) return null;
    return tgl < kursUrut[0] ? kurs[kursUrut[0]] : kurs[kursUrut[kursUrut.length - 1]];
  };
  return function nilai(t) {
    const r = aset.rantai[t.rantai];
    if (!r) return null;
    const tgl = tanggal(t.waktu);
    const k = kursPada(tgl);
    let usd = null;
    if (t.aset === "asli") {
      const h = cari(harga[r.asli.harga], tgl);
      if (h != null) usd = t.jumlah * h;
    } else {
      const tok = r.token[t.aset];
      if (!tok) return null;
      if (tok.kategori === "usd") usd = t.jumlah;
      else if (tok.kategori === "idr") usd = k ? t.jumlah / k : null;
      else {
        const h = cari(harga[tok.harga], tgl);
        if (h != null) usd = t.jumlah * h;
      }
    }
    if (usd == null || !Number.isFinite(usd)) return null;
    // Pengaman: satu transfer di atas batas wajar hampir pasti salah tafsir (mis. nilai izin maksimum).
    if (aset.batas_wajar_usd && usd > aset.batas_wajar_usd) return null;
    return { usd, idr: k ? usd * k : null, tanggal: tgl };
  };
}

/** Daftar kunci harga yang dibutuhkan oleh konfigurasi aset. */
export function kunciHarga(aset) {
  const s = new Set();
  for (const r of Object.values(aset.rantai)) {
    s.add(r.asli.harga);
    for (const t of Object.values(r.token)) if (t.kategori === "pasar") s.add(t.harga);
  }
  return [...s];
}
