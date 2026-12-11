// Rekap pengunjung situs dari API GoatCounter (v0). Dipakai bersama oleh skrip Node dan halaman Tindak lanjut.
// GoatCounter tidak memakai cookie dan tidak menyimpan alamat IP; yang terbit hanya agregat per hari, halaman,
// sumber rujukan, negara, bahasa, browser, sistem operasi, dan ukuran layar.

export const RINCIAN = ["toprefs", "locations", "languages", "browsers", "systems", "sizes", "campaigns"];

const tgl = (d) => d.toISOString().slice(0, 10);
const tambahHari = (t, n) => { const d = new Date(`${t}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return tgl(d); };

/** Susun jawaban API menjadi satu berkas ringkas. Hari tanpa kunjungan diisi nol agar deret tidak bolong. */
export function susun({ total, hits, rincian = {}, dibuat, dari, sampai }) {
  const peta = new Map();
  for (const s of total?.stats || []) {
    const jam = Array.isArray(s.hourly) && s.hourly.length === 24 ? s.hourly.map((x) => +x || 0) : null;
    peta.set(s.day, { n: +s.daily || (jam ? jam.reduce((a, b) => a + b, 0) : 0), jam });
  }
  const harian = [];
  for (let t = dari; t <= sampai; t = tambahHari(t, 1)) {
    const v = peta.get(t);
    harian.push({ t, n: v?.n || 0, jam: v?.jam || Array(24).fill(0) });
  }
  const halaman = (hits?.hits || []).filter((h) => !h.event).map((h) => {
    const per = {};
    for (const s of h.stats || []) if (+s.daily) per[s.day] = +s.daily;
    return { path: h.path, judul: (h.title || "").trim(), n: +h.count || 0, harian: per };
  }).sort((a, b) => b.n - a.n);
  const r = {};
  for (const k of RINCIAN) r[k] = (rincian[k]?.stats || []).map((x) => ({ id: x.id ?? null, nama: x.name || "", n: +x.count || 0 })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n);
  return { dibuat, sumber: "GoatCounter", dari, sampai, total: harian.reduce((a, h) => a + h.n, 0), harian, halaman, rincian: r };
}

/** Potong deret ke n hari terakhir; halaman difilter bila path diberikan. */
export function deret(S, hari, path = null) {
  const h = S.harian.slice(-hari);
  if (!path) return h.map((x) => ({ t: x.t, n: x.n }));
  const p = S.halaman.find((x) => x.path === path);
  return h.map((x) => ({ t: x.t, n: p?.harian[x.t] || 0 }));
}

/** Angka utama untuk n hari terakhir, dibandingkan dengan n hari sebelumnya. */
export function ringkas(S, hari, path = null) {
  const semua = deret(S, hari * 2, path);
  const kini = semua.slice(-hari), lalu = semua.length > hari ? semua.slice(0, semua.length - hari) : [];
  const jml = (a) => a.reduce((s, x) => s + x.n, 0);
  const total = jml(kini), sebelum = lalu.length === hari ? jml(lalu) : null;
  const puncak = kini.reduce((m, x) => (x.n > (m?.n ?? -1) ? x : m), null);
  return {
    total, sebelum, ubah: sebelum ? (total - sebelum) / sebelum : null,
    rata: kini.length ? total / kini.length : 0,
    puncak, aktif: kini.filter((x) => x.n > 0).length, hari: kini.length,
  };
}

/** Matriks 7 × 24: baris Senin sampai Minggu, kolom jam menurut zona waktu situs di GoatCounter. */
export function polaJam(S, hari) {
  const m = Array.from({ length: 7 }, () => Array(24).fill(0));
  for (const x of S.harian.slice(-hari)) {
    const d = (new Date(`${x.t}T00:00:00Z`).getUTCDay() + 6) % 7;
    x.jam.forEach((v, j) => { m[d][j] += v; });
  }
  return m;
}

/** Porsi setiap baris rincian terhadap jumlahnya; sisa di luar k teratas digabung menjadi "Lainnya". */
export function porsi(daftar, k = 8) {
  const tot = daftar.reduce((a, x) => a + x.n, 0) || 1;
  const atas = daftar.slice(0, k).map((x) => ({ ...x, p: x.n / tot }));
  const sisa = daftar.slice(k).reduce((a, x) => a + x.n, 0);
  if (sisa) atas.push({ id: null, nama: "Lainnya", n: sisa, p: sisa / tot });
  return atas;
}

const acak = (benih) => { let x = benih >>> 0; return () => { x = (x * 1664525 + 1013904223) >>> 0; return x / 4294967296; }; };

/** Data contoh sintetis untuk pratinjau sebelum layanan aktif. Tidak berasal dari pengunjung sungguhan. */
export function contoh(sampai = tgl(new Date()), hari = 120, benih = 7) {
  const r = acak(benih);
  const dari = tambahHari(sampai, -(hari - 1));
  const POLA = [0.2, 0.1, 0.06, 0.05, 0.08, 0.2, 0.6, 1, 1.4, 1.6, 1.5, 1.3, 1.1, 1.3, 1.5, 1.4, 1.2, 1, 0.9, 1.1, 1.2, 1, 0.7, 0.4];
  const HAL = [["/", "Rasi"], ["/pajak.html", "Potensi pajak"], ["/metodologi.html", "Metodologi"], ["/panduan.html", "Panduan"], ["/analisis.html", "Analisis"], ["/jelajah.html", "Cek Wallet"], ["/data.html", "Data terbuka"], ["/audit.html", "Audit"]];
  const bobot = [0.34, 0.2, 0.14, 0.12, 0.09, 0.06, 0.03, 0.02];
  const total = { stats: [] }, hits = { hits: HAL.map(([path, title]) => ({ path, title, count: 0, stats: [] })) };
  for (let i = 0; i < hari; i++) {
    const t = tambahHari(dari, i), d = new Date(`${t}T00:00:00Z`).getUTCDay();
    const dasar = (5 + i * 0.05) * (d === 0 || d === 6 ? 0.55 : 1) * (0.75 + r() * 0.5) * (i === hari - 40 ? 4 : 1);
    const jam = POLA.map((p) => Math.round(dasar * p * (0.6 + r() * 0.8) / 2.3));
    const n = jam.reduce((a, b) => a + b, 0);
    total.stats.push({ day: t, daily: n, hourly: jam });
    let sisa = n;
    hits.hits.forEach((h, k) => { const v = k === HAL.length - 1 ? sisa : Math.min(sisa, Math.round(n * bobot[k] * (0.8 + r() * 0.4))); sisa -= v; h.count += v; h.stats.push({ day: t, daily: v }); });
  }
  const daftar = (pasangan) => ({ stats: pasangan.map(([name, count, id]) => ({ id: id ?? name, name, count })) });
  const n = total.stats.reduce((a, s) => a + s.daily, 0), f = (p) => Math.round(n * p);
  return susun({
    total, hits, dibuat: `${sampai}T06:00:00Z`, dari, sampai,
    rincian: {
      toprefs: daftar([["(langsung)", f(0.41)], ["google.com", f(0.27)], ["t.co", f(0.06)], ["linkedin.com", f(0.05)], ["github.com", f(0.04)], ["web.whatsapp.com", f(0.03)], ["bing.com", f(0.01)]]),
      locations: daftar([["Indonesia", f(0.82), "ID"], ["Australia", f(0.07), "AU"], ["Singapura", f(0.03), "SG"], ["Amerika Serikat", f(0.03), "US"], ["Malaysia", f(0.02), "MY"], ["Belanda", f(0.01), "NL"]]),
      languages: daftar([["Indonesia", f(0.71)], ["Inggris", f(0.27)], ["Lainnya", f(0.02)]]),
      browsers: daftar([["Chrome", f(0.63)], ["Safari", f(0.18)], ["Edge", f(0.09)], ["Firefox", f(0.05)], ["Samsung Internet", f(0.04)]]),
      systems: daftar([["Windows", f(0.44)], ["Android", f(0.25)], ["iOS", f(0.15)], ["macOS", f(0.12)], ["Linux", f(0.03)]]),
      sizes: daftar([["Phones", f(0.36)], ["Large phones, small tablets", f(0.06)], ["Tablets and small laptops", f(0.08)], ["Computer monitors", f(0.38)], ["Computer monitors larger than HD", f(0.12)]]),
      campaigns: daftar([]),
    },
  });
}

/** Nama ukuran layar GoatCounter dalam bahasa Indonesia. */
export function namaUkuran(n) {
  const s = n.toLowerCase();
  if (s.includes("larger than hd")) return "Monitor besar (di atas HD)";
  if (s.includes("monitor")) return "Laptop dan monitor";
  if (s.includes("tablet") && s.includes("phone")) return "Ponsel besar dan tablet kecil";
  if (s.includes("tablet")) return "Tablet dan laptop kecil";
  if (s.includes("phone")) return "Ponsel";
  return n || "Tidak diketahui";
}
