// Indikator minat pencarian (Google Trends melalui SerpApi). Fungsi murni, dipakai Node dan peramban.

/** Ubah jawaban SerpApi engine=google_trends (TIMESERIES) menjadi seri bulanan per kueri. */
export function dariSerpApi(json) {
  const tl = json?.interest_over_time?.timeline_data || [];
  const bulan = [], nilai = {};
  for (const t of tl) {
    const d = new Date(Number(t.timestamp) * 1000);
    const b = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
    if (bulan.at(-1) === b) continue; // jaga-jaga bila resolusi mingguan
    bulan.push(b);
    for (const v of t.values || []) {
      const x = Number(v.extracted_value ?? v.value);
      (nilai[v.query] ||= []).push(Number.isFinite(x) ? x : 0);
    }
  }
  return { bulan, nilai };
}

/** Jumlah minat per jenis (lokal/asing) dan porsi asing per bulan. Bulan tanpa minat sama sekali bernilai null. */
export function turunan(kueri, seri) {
  const jenis = Object.fromEntries(kueri.filter((k) => k.jenis).map((k) => [k.q, k.jenis]));
  if (!Object.keys(jenis).length) return null;
  const lokal = [], asing = [], porsi_asing = [];
  seri.bulan.forEach((_, i) => {
    let l = 0, a = 0;
    for (const [q, j] of Object.entries(jenis)) {
      const v = seri.nilai[q]?.[i] || 0;
      if (j === "lokal") l += v; else if (j === "asing") a += v;
    }
    lokal.push(l); asing.push(a); porsi_asing.push(l + a > 0 ? a / (l + a) : null);
  });
  return { lokal, asing, porsi_asing };
}

/** Rata-rata porsi asing pada n bulan terakhir yang berisi data. */
export function rataTerakhir(deret, n = 12) {
  const isi = deret.filter((x) => x != null).slice(-n);
  return isi.length ? isi.reduce((a, b) => a + b, 0) / isi.length : null;
}
