// Uji kesesuaian dua deret waktu: apakah minat pencarian bergerak bersama aktivitas transaksi.
//
// Korelasi Pearson pada tingkat (level) tahunan rawan menyesatkan: titiknya sedikit, satu tahun
// ekstrem menarik nilai r, dan dua deret yang sama-sama naik mengikuti harga kripto akan tampak
// berkorelasi walaupun tidak saling terkait. Modul ini memakai pendekatan yang lebih tahan:
//   1. Data bulanan, dan yang dibandingkan adalah perubahan bulan ke bulan (selisih logaritma),
//      bukan tingkatnya, sehingga tren bersama tidak ikut terhitung.
//   2. Korelasi peringkat Spearman, yang tidak terpengaruh nilai ekstrem dan tidak menuntut
//      hubungan garis lurus.
//   3. Korelasi parsial yang mengendalikan perubahan harga BTC, penggerak bersama yang paling jelas.
//   4. Korelasi silang pada beberapa jeda (lag) untuk melihat apakah minat mendahului transaksi.
//   5. Interval kepercayaan dari block bootstrap, karena deret bulanan saling bergantung.
// Murni (tanpa I/O), dipakai bersama oleh peramban dan tes.

export const rerata = (a) => a.reduce((s, v) => s + v, 0) / a.length;

export function pearson(x, y) {
  const n = x.length;
  if (n < 3) return null;
  const mx = rerata(x), my = rerata(y);
  let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < n; i++) { sxy += (x[i] - mx) * (y[i] - my); sxx += (x[i] - mx) ** 2; syy += (y[i] - my) ** 2; }
  return sxx && syy ? sxy / Math.sqrt(sxx * syy) : null;
}

/** Peringkat dengan nilai kembar mendapat rata-rata peringkatnya. */
export function peringkat(a) {
  const urut = a.map((v, i) => [v, i]).sort((p, q) => p[0] - q[0]);
  const r = new Array(a.length);
  for (let i = 0; i < urut.length;) {
    let j = i;
    while (j + 1 < urut.length && urut[j + 1][0] === urut[i][0]) j++;
    const rata = (i + j) / 2 + 1;
    for (let k = i; k <= j; k++) r[urut[k][1]] = rata;
    i = j + 1;
  }
  return r;
}

export const spearman = (x, y) => pearson(peringkat(x), peringkat(y));

/** Korelasi parsial x dan y setelah mengendalikan z (dari matriks korelasi Spearman). */
export function parsial(x, y, z) {
  const rxy = spearman(x, y), rxz = spearman(x, z), ryz = spearman(y, z);
  if ([rxy, rxz, ryz].some((v) => v == null)) return null;
  const pembagi = Math.sqrt((1 - rxz ** 2) * (1 - ryz ** 2));
  return pembagi > 1e-9 ? (rxy - rxz * ryz) / pembagi : null;
}

/** Perubahan bulan ke bulan: selisih logaritma. Nilai nol atau kosong menghasilkan null. */
export function perubahanLog(a) {
  return a.map((v, i) => (i && v > 0 && a[i - 1] > 0 ? Math.log(v) - Math.log(a[i - 1]) : null));
}

/** Pasangan indeks yang ketiga deretnya terisi. */
function lengkap(...deret) {
  const idx = [];
  for (let i = 0; i < deret[0].length; i++) if (deret.every((d) => d[i] != null && Number.isFinite(d[i]))) idx.push(i);
  return idx;
}

/**
 * Korelasi silang Spearman: lag k > 0 berarti x (minat) mendahului y (transaksi) k bulan,
 * yaitu x[t] dibandingkan dengan y[t + k].
 */
export function korelasiSilang(x, y, lagMaks = 3) {
  const hasil = [];
  for (let k = -lagMaks; k <= lagMaks; k++) {
    const xs = [], ys = [];
    for (let t = 0; t < x.length; t++) {
      const u = t + k;
      if (u < 0 || u >= y.length) continue;
      if (x[t] == null || y[u] == null) continue;
      xs.push(x[t]); ys.push(y[u]);
    }
    hasil.push({ lag: k, n: xs.length, r: xs.length >= 8 ? spearman(xs, ys) : null });
  }
  return hasil;
}

/** PRNG deterministik agar interval yang terbit sama di setiap muat ulang. */
function prng(benih) {
  let a = benih >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/**
 * Interval kepercayaan dengan moving block bootstrap: potongan berurutan sepanjang `blok`
 * bulan diambil acak dengan pengembalian, sehingga ketergantungan antarbulan tetap terjaga.
 * `fungsi` menerima daftar indeks sampel dan mengembalikan statistik.
 */
export function bootstrapBlok(n, fungsi, { ulang = 1000, blok = 3, tingkat = 0.9, benih = 2026 } = {}) {
  const acak = prng(benih);
  const nilai = [];
  const jumlahBlok = Math.ceil(n / blok);
  for (let b = 0; b < ulang; b++) {
    const idx = [];
    for (let k = 0; k < jumlahBlok; k++) { const s = Math.floor(acak() * (n - blok + 1)); for (let j = 0; j < blok && idx.length < n; j++) idx.push(s + j); }
    const v = fungsi(idx);
    if (v != null && Number.isFinite(v)) nilai.push(v);
  }
  if (nilai.length < ulang * 0.5) return null;
  nilai.sort((a, b) => a - b);
  const q = (p) => nilai[Math.min(nilai.length - 1, Math.max(0, Math.round(p * (nilai.length - 1))))];
  return [q((1 - tingkat) / 2), q(1 - (1 - tingkat) / 2)];
}

/**
 * Uji lengkap minat (x) terhadap aktivitas (y) dengan pengendali harga (z). Ketiganya deret
 * bulanan yang sejajar, dalam satuan tingkat (bukan perubahan).
 */
export function ujiKesesuaian({ bulan, minat, aktivitas, harga, lagMaks = 3 }) {
  const dx = perubahanLog(minat), dy = perubahanLog(aktivitas), dz = perubahanLog(harga);
  const i2 = lengkap(dx, dy), i3 = lengkap(dx, dy, dz);
  const ambil = (d, idx) => idx.map((i) => d[i]);
  const rho = i2.length >= 12 ? spearman(ambil(dx, i2), ambil(dy, i2)) : null;
  const ci = rho == null ? null : bootstrapBlok(i2.length, (s) => spearman(s.map((k) => dx[i2[k]]), s.map((k) => dy[i2[k]])));
  const rhoParsial = i3.length >= 12 ? parsial(ambil(dx, i3), ambil(dy, i3), ambil(dz, i3)) : null;
  const ciParsial = rhoParsial == null ? null : bootstrapBlok(i3.length, (s) => parsial(s.map((k) => dx[i3[k]]), s.map((k) => dy[i3[k]]), s.map((k) => dz[i3[k]])));
  const rhoHarga = i3.length >= 12 ? spearman(ambil(dx, i3), ambil(dz, i3)) : null;
  const silang = korelasiSilang(dx, dy, lagMaks);
  const terbaik = silang.filter((s) => s.r != null).sort((a, b) => Math.abs(b.r) - Math.abs(a.r))[0] || null;
  // pembanding lama: Pearson pada tingkat, untuk menunjukkan seberapa jauh tren bersama menggelembungkan angka
  const iL = lengkap(minat, aktivitas);
  const pearsonTingkat = iL.length >= 3 ? pearson(ambil(minat, iL), ambil(aktivitas, iL)) : null;
  return {
    n: i2.length, mulai: bulan[i2[0]] || null, akhir: bulan[i2.at(-1)] || null,
    rho, ci, rhoParsial, ciParsial, rhoHarga, silang, terbaik, pearsonTingkat,
  };
}

/** Label kekuatan untuk korelasi perubahan bulanan (lebih rendah daripada korelasi tingkat). */
export function kekuatan(r, ci) {
  if (r == null) return "data belum cukup";
  const yakin = ci && (ci[0] > 0 || ci[1] < 0);
  const a = Math.abs(r);
  const label = a >= 0.5 ? "kuat" : a >= 0.25 ? "sedang" : "lemah";
  return `${r < 0 ? "berlawanan, " : ""}${label}${yakin ? "" : ", belum pasti"}`;
}

/**
 * Korelasi Spearman perubahan bulanan dua deret tingkat yang sejajar, dengan interval block
 * bootstrap. Dipakai untuk pembanding resmi yang deretnya pendek (mis. angka bulanan OJK).
 */
export function ujiPasangan(x, y, { min = 10 } = {}) {
  const dx = perubahanLog(x), dy = perubahanLog(y);
  const idx = lengkap(dx, dy);
  if (idx.length < min) return { n: idx.length, rho: null, ci: null };
  const rho = spearman(idx.map((i) => dx[i]), idx.map((i) => dy[i]));
  const ci = rho == null ? null : bootstrapBlok(idx.length, (s) => spearman(s.map((k) => dx[idx[k]]), s.map((k) => dy[idx[k]])));
  return { n: idx.length, rho, ci };
}
