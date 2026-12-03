// Indikator minat pencarian (Google Trends melalui SerpApi). Fungsi murni, dipakai Node dan peramban.

/**
 * Ubah jawaban SerpApi engine=google_trends (TIMESERIES) menjadi seri bulanan per kueri.
 * `nama` (opsional) memetakan urutan nilai ke nama kueri; dipakai bila kueri dikirim sebagai ID topik.
 */
export function dariSerpApi(json, nama = null) {
  const tl = json?.interest_over_time?.timeline_data || [];
  const bulan = [], nilai = {};
  for (const t of tl) {
    const d = new Date(Number(t.timestamp) * 1000);
    const b = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
    if (bulan.at(-1) === b) continue; // jaga-jaga bila resolusi mingguan
    bulan.push(b);
    (t.values || []).forEach((v, i) => {
      const x = Number(v.extracted_value ?? v.value);
      (nilai[nama?.[i] ?? v.query] ||= []).push(Number.isFinite(x) ? x : 0);
    });
  }
  return { bulan, nilai };
}

/**
 * Gabungkan beberapa permintaan yang sama-sama memuat kueri jangkar. Setiap kelompok diskalakan
 * terhadap jangkar di kelompok pertama memakai rasio jumlah pada bulan yang sama-sama berisi.
 */
export function gabungKelompok(daftar, jangkar) {
  if (!daftar.length) return { bulan: [], nilai: {} };
  const acuan = daftar[0];
  const bulan = acuan.bulan, nilai = {};
  for (const g of daftar) {
    const a = acuan.nilai[jangkar] || [], b = g.nilai[jangkar] || [];
    let sa = 0, sb = 0;
    bulan.forEach((m, i) => { const j = g.bulan.indexOf(m); if (j >= 0 && a[i] > 0 && b[j] > 0) { sa += a[i]; sb += b[j]; } });
    const faktor = g === acuan ? 1 : sb > 0 ? sa / sb : null;
    for (const [q, deret] of Object.entries(g.nilai)) {
      if (nilai[q] || faktor == null) continue;
      nilai[q] = bulan.map((m) => { const j = g.bulan.indexOf(m); return j >= 0 ? deret[j] * faktor : 0; });
    }
  }
  return { bulan, nilai };
}

/**
 * Skalakan satu kelompok tambahan ke seri acuan (yang sudah tergabung) lewat jangkar yang ada di keduanya.
 * Dipakai untuk "jangkar berantai": kueri kecil dibandingkan dengan jangkar kecil agar tidak terbulatkan ke nol.
 * Mengembalikan {nilai: {kueri: deret sejajar acuan.bulan}} atau null bila jangkar tidak dapat dipakai.
 */
export function skalakanKe(acuan, g, jangkar) {
  const a = acuan.nilai[jangkar] || [], b = g.nilai[jangkar] || [];
  let sa = 0, sb = 0;
  acuan.bulan.forEach((m, i) => { const j = g.bulan.indexOf(m); if (j >= 0 && a[i] > 0 && b[j] > 0) { sa += a[i]; sb += b[j]; } });
  if (!(sa > 0 && sb > 0)) return null;
  const f = sa / sb, nilai = {};
  for (const [q, deret] of Object.entries(g.nilai)) {
    if (q === jangkar) continue;
    nilai[q] = acuan.bulan.map((m) => { const j = g.bulan.indexOf(m); return j >= 0 ? deret[j] * f : 0; });
  }
  return { nilai, faktor: f };
}

/** Kueri yang nilai mentah tertingginya di kelompok asal di bawah ambang (resolusi Google Trends terlalu kasar). */
export function resolusiRendah(hasilMentah, kueri, ambang = 5) {
  const maks = {};
  for (const g of hasilMentah) for (const [q, d] of Object.entries(g.nilai)) maks[q] = Math.max(maks[q] ?? 0, ...d);
  return kueri.filter((q) => (maks[q] ?? 0) < ambang);
}

/** Pecah daftar kueri menjadi kelompok berisi jangkar + paling banyak 4 kueri lain. */
export function pecahKelompok(kueri, jangkar, ukuran = 5) {
  const lain = kueri.filter((k) => k.q !== jangkar), j = kueri.find((k) => k.q === jangkar);
  if (!j) return [kueri.slice(0, ukuran)];
  const out = [];
  for (let i = 0; i < lain.length; i += ukuran - 1) out.push([j, ...lain.slice(i, i + ukuran - 1)]);
  return out.length ? out : [[j]];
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

/** Pangsa minat tiap kueri dalam n bulan terakhir, terurut menurun. */
export function pangsaTerakhir(kueri, seri, n = 12) {
  const akhir = seri.bulan.length, awal = Math.max(0, akhir - n);
  const jumlah = kueri.map((k) => ({ q: k.q, jenis: k.jenis, v: (seri.nilai[k.q] || []).slice(awal, akhir).reduce((a, b) => a + b, 0) }));
  const total = jumlah.reduce((a, x) => a + x.v, 0);
  return jumlah.map((x) => ({ ...x, pangsa: total ? x.v / total : 0 })).sort((a, b) => b.pangsa - a.pangsa);
}

/** Rata-rata n nilai terakhir yang berisi data. */
export function rataTerakhir(deret, n = 12) {
  const isi = deret.filter((x) => x != null).slice(-n);
  return isi.length ? isi.reduce((a, b) => a + b, 0) / isi.length : null;
}

/** Pilih ID topik dari saran autocomplete Google Trends; null bila tidak ada yang cocok. */
export function pilihTopik(saran, q, petunjuk = "") {
  const nama = q.toLowerCase(), p = petunjuk.toLowerCase();
  const idTopik = (s) => {
    if (s.mid) return s.mid;
    if (/^\/[mg]\//.test(s.q || "")) return s.q;
    try { const x = new URL(s.serpapi_link).searchParams.get("q"); return /^\/[mg]\//.test(x || "") ? x : null; } catch { return null; }
  };
  const cocok = (saran || []).map((s) => ({ ...s, mid: idTopik(s) }))
    .filter((s) => (s.title || "").toLowerCase().startsWith(nama) && s.mid && !/search term/i.test(s.type || ""));
  const terbaik = (p && cocok.find((s) => (s.type || "").toLowerCase().includes(p) || (s.title || "").toLowerCase().includes(p))) || cocok.find((s) => /exchange|cryptocurrency|platform|company|application|app|software|website/i.test(s.type || "")) || null;
  return terbaik ? { mid: terbaik.mid, judul: terbaik.title, jenis: terbaik.type } : null;
}
