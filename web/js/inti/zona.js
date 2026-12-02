// Inferensi zona waktu dari stempel waktu transaksi.
//
// Gagasan: aktivitas transaksi seseorang umumnya mengikuti pola harian, yaitu
// rendah pada dini hari dan meningkat pada sore hingga malam waktu setempat. Dengan membandingkan sebaran jam UTC
// transaksi suatu dompet terhadap kurva acuan yang digeser per zona waktu,
// kita memperoleh kemungkinan (likelihood) untuk tiap zona. Pendekatan ini
// dipakai Béres dkk. (2021) untuk menautkan akun Ethereum, dan Reuter (IMF
// WP/25/141, 2025) memakai pola jam, kepatuhan musim panas (DST), dan fitur
// lain untuk memperkirakan wilayah asal dompet stablecoin.
//
// Di sini hasilnya dipakai sebagai rasio kemungkinan dalam aturan Bayes:
//   P(ID | data) = π·L_ID / (π·L_ID + (1−π)·L_lain)
// dengan π = prior lapisan (mis. nasabah pedagang Indonesia), L_ID = campuran
// zona WIB/WITA/WIT, dan L_lain = campuran zona pengguna dunia di luar Indonesia.
// Zona +7 dan +8 juga dihuni negara lain, sehingga data jam hanya dapat
// menurunkan atau menaikkan keyakinan, tidak membuktikan kewarganegaraan.

/** Kurva acuan aktivitas per jam waktu setempat (0–23). Asumsi awal; dikalibrasi bila data cukup. */
export const ACUAN_BAWAAN = Object.freeze(normalkan([
  0.040, 0.028, 0.018, 0.012, 0.010, 0.012, 0.020, 0.032, 0.042, 0.048, 0.050, 0.050,
  0.050, 0.048, 0.047, 0.047, 0.048, 0.050, 0.053, 0.057, 0.060, 0.062, 0.060, 0.052,
]));

export function normalkan(v) {
  const s = v.reduce((a, b) => a + b, 0);
  return v.map((x) => x / s);
}

/** Nilai kurva pada jam lokal pecahan (interpolasi linear, melingkar). */
function pada(acuan, jam) {
  const h = ((jam % 24) + 24) % 24;
  const a = Math.floor(h), b = (a + 1) % 24, f = h - a;
  return acuan[a] * (1 - f) + acuan[b] * f;
}

/** Histogram jam UTC dari stempel waktu (detik). */
export function histogramJam(stempel) {
  const h = new Array(24).fill(0);
  for (const s of stempel) h[new Date(s * 1000).getUTCHours()]++;
  return h;
}

/** log-likelihood histogram untuk tiap selisih zona (jam). */
export function logKemungkinan(hist, acuan, zona, temper = 30) {
  const n = hist.reduce((a, b) => a + b, 0);
  const lam = n > temper ? temper / n : 1; // transaksi satu dompet saling bergantung; redam bobotnya
  const out = {};
  for (const z of zona) {
    let ll = 0;
    for (let h = 0; h < 24; h++) if (hist[h]) ll += hist[h] * Math.log(pada(acuan, h + Number(z)) + 1e-9);
    out[z] = lam * ll;
  }
  return out;
}

function logCampuran(ll, bobot) {
  const suku = Object.entries(bobot).filter(([, w]) => w > 0).map(([z, w]) => Math.log(w) + ll[z]);
  const m = Math.max(...suku);
  return m + Math.log(suku.reduce((a, s) => a + Math.exp(s - m), 0));
}

/**
 * Peluang dompet ini milik pengguna di Indonesia.
 * @param stempel  larik detik Unix (sebaiknya transaksi yang ditandatangani dompet itu sendiri)
 * @param prior    peluang awal dari lapisan atribusi
 * @param zonaCfg  { w_id: {7:..}, w_lain: {..}, min_stempel, temper }
 * @returns { p, rasio, n, dipakai }
 */
export function peluangIndonesia(stempel, prior, zonaCfg, acuan = ACUAN_BAWAAN) {
  const n = stempel.length;
  if (n < (zonaCfg.min_stempel ?? 8)) return { p: prior, rasio: 1, n, dipakai: false };
  const hist = histogramJam(stempel);
  const zona = [...new Set([...Object.keys(zonaCfg.w_id), ...Object.keys(zonaCfg.w_lain)])];
  const ll = logKemungkinan(hist, acuan, zona, zonaCfg.temper ?? 30);
  const lId = logCampuran(ll, zonaCfg.w_id);
  const lLain = logCampuran(ll, zonaCfg.w_lain);
  const logRasio = lId - lLain;
  const logOdds = Math.log(prior / (1 - prior)) + logRasio;
  const p = 1 / (1 + Math.exp(-logOdds));
  return { p, rasio: Math.exp(logRasio), n, dipakai: true };
}

/** Selisih zona dengan kemungkinan tertinggi (untuk diagnostik). */
export function zonaTerbaik(stempel, zonaDaftar, acuan = ACUAN_BAWAAN) {
  const ll = logKemungkinan(histogramJam(stempel), acuan, zonaDaftar, Infinity);
  return Object.entries(ll).sort((a, b) => b[1] - a[1])[0]?.[0];
}

/**
 * Kalibrasi kurva acuan dari stempel pengguna yang zonanya diketahui
 * (mis. setoran ke alamat setoran pedagang Indonesia, dianggap WIB).
 */
export function kalibrasi(stempel, zona = 7, minimum = 500) {
  if (stempel.length < minimum) return null;
  const hist = histogramJam(stempel);
  const lokal = new Array(24).fill(1); // penghalus Laplace
  for (let h = 0; h < 24; h++) lokal[(h + zona) % 24] += hist[h];
  // perhalus dengan jendela tiga jam agar tidak menyalin derau
  const halus = lokal.map((_, i) => (lokal[(i + 23) % 24] + 2 * lokal[i] + lokal[(i + 1) % 24]) / 4);
  return normalkan(halus);
}
