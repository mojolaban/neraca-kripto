// Analisis turunan dari agregat arus bulanan: jaringan counterparty, yurisdiksi,
// periodisasi, kalender, kategori aset, konsentrasi, dan paparan risiko.
// Dipakai olah.mjs (Node) dan halaman Analisis (peramban). Masukan hanya
// agregat per bulan × exchange lokal × chain × counterparty berlabel atau
// "tak-berlabel"; tidak ada alamat individual.

export const KOLOM = ["bulan", "entitas", "rantai", "lawan", "masuk_usd", "masuk_idr", "masuk_n", "keluar_usd", "keluar_idr", "keluar_n"];
export const RISIKO = new Set(["protokol:sanksi", "protokol:phishing"]);

/** ag.arus {"bulan|entitas|rantai|lawan": [6 angka]} → baris datar. */
export function barisDariAgregat(arus) {
  return Object.entries(arus || {}).map(([k, v]) => [...k.split("|"), ...v]);
}

/** Jenis counterparty dari kuncinya. */
export function jenisLawan(kunci) {
  if (RISIKO.has(kunci)) return "risiko";
  if (kunci === "tak-berlabel") return "tak";
  return kunci.split(":")[0]; // asing | id | protokol
}

/** Saring baris: bulan "YYYY-MM" inklusif, himpunan chain. */
export function saring(baris, { mulai, akhir, rantai } = {}) {
  return baris.filter((b) => (!mulai || b[0] >= mulai) && (!akhir || b[0] <= akhir) && (!rantai || rantai.has(b[2])));
}

const dasar = () => ({ masuk: 0, keluar: 0, masuk_idr: 0, keluar_idr: 0, n: 0 });
const tambah = (o, b) => { o.masuk += b[4]; o.masuk_idr += b[5]; o.keluar += b[7]; o.keluar_idr += b[8]; o.n += b[6] + b[9]; return o; };

/** Jaringan bipartit: exchange lokal ↔ counterparty. */
export function jaringan(baris, entitas) {
  const ent = new Map((entitas?.entitas || []).map((e) => [e.id, e]));
  const kat = new Map((entitas?.kategori_protokol || []).map((k) => [k.id, k]));
  const simpul = new Map();
  const sisi = new Map();
  const simpulKe = (id, info) => simpul.get(id) || simpul.set(id, { id, ...info, ...dasar() }).get(id);
  for (const b of baris) {
    const [, e, , l] = b;
    const se = simpulKe(`id:${e}`, { sisi: "lokal", jenis: "id", nama: ent.get(e)?.nama || e, yurisdiksi: "ID" });
    const j = jenisLawan(l);
    const idL = l;
    const [, x] = l.split(":");
    const info = j === "tak" ? { nama: "Wallet belum berlabel", yurisdiksi: "?" }
      : j === "asing" || j === "id" ? { nama: ent.get(x)?.nama || x, yurisdiksi: ent.get(x)?.yurisdiksi || "?" }
      : { nama: kat.get(x)?.nama || x, yurisdiksi: "—" };
    const sl = simpulKe(`L|${idL}`, { sisi: "lawan", jenis: j, kunci: l, ...info });
    tambah(se, b); tambah(sl, b);
    const ks = `${e}>${l}`;
    tambah(sisi.get(ks) || sisi.set(ks, { dari: `id:${e}`, ke: `L|${idL}`, ...dasar() }).get(ks), b);
  }
  return { simpul: [...simpul.values()], sisi: [...sisi.values()] };
}

/** Indeks Herfindahl–Hirschman (0–10.000) dari daftar nilai. */
export function hhi(nilai) {
  const t = nilai.reduce((a, x) => a + x, 0);
  return t ? nilai.reduce((a, x) => a + (x / t) ** 2, 0) * 10000 : 0;
}

/** Metrik topologi jaringan. */
export function metrikJaringan({ simpul, sisi }) {
  const lawan = simpul.filter((s) => s.sisi === "lawan");
  const total = lawan.reduce((a, s) => a + s.masuk + s.keluar, 0);
  const berlabel = lawan.filter((s) => s.jenis !== "tak");
  const asing = lawan.filter((s) => s.jenis === "asing");
  const urut = [...berlabel].sort((a, b) => b.masuk + b.keluar - a.masuk - a.keluar);
  const totBerlabel = berlabel.reduce((a, s) => a + s.masuk + s.keluar, 0);
  const tak = lawan.find((s) => s.jenis === "tak");
  const dua = asing.filter((s) => s.masuk > 0 && s.keluar > 0).length;
  const lokal = simpul.filter((s) => s.sisi === "lokal");
  return {
    simpul_lokal: lokal.length,
    simpul_lawan: berlabel.length,
    sisi: sisi.length,
    kepadatan: lokal.length && berlabel.length ? sisi.filter((x) => !x.ke.endsWith("tak-berlabel")).length / (lokal.length * berlabel.length) : 0,
    hhi_lawan: hhi(berlabel.map((s) => s.masuk + s.keluar)),
    hhi_lokal: hhi(lokal.map((s) => s.masuk + s.keluar)),
    porsi_top5: totBerlabel ? urut.slice(0, 5).reduce((a, s) => a + s.masuk + s.keluar, 0) / totBerlabel : 0,
    porsi_tak_berlabel: total && tak ? (tak.masuk + tak.keluar) / total : 0,
    timbal_balik: asing.length ? dua / asing.length : 0,
    neto_asing: asing.reduce((a, s) => a + s.masuk - s.keluar, 0),
  };
}

/** Arus dengan layanan luar negeri per yurisdiksi. */
export function perYurisdiksi(baris, entitas) {
  const ent = new Map((entitas?.entitas || []).map((e) => [e.id, e]));
  const out = new Map();
  for (const b of baris) {
    if (!b[3].startsWith("asing:")) continue;
    const e = ent.get(b[3].slice(6));
    const y = e?.yurisdiksi || "?";
    const o = out.get(y) || out.set(y, { yurisdiksi: y, layanan: new Set(), ...dasar() }).get(y);
    tambah(o, b); o.layanan.add(e?.nama || b[3]);
  }
  return [...out.values()].map((o) => ({ ...o, layanan: [...o.layanan] })).sort((a, b) => b.masuk + b.keluar - a.masuk - a.keluar);
}

const bln = (iso) => iso.slice(0, 7);
function jumlahBulan(a, b) { const [y1, m1] = a.split("-").map(Number), [y2, m2] = b.split("-").map(Number); return (y2 - y1) * 12 + (m2 - m1) + 1; }

/**
 * Ringkasan per periode regulasi. Rata-rata per bulan dihitung atas bulan
 * kalender periode yang beririsan dengan rentang data, agar periode yang
 * panjang dan pendek dapat dibandingkan.
 */
export function perPeriode(baris, periode) {
  if (!baris.length) return [];
  const bulanData = baris.map((b) => b[0]).sort();
  const awalData = bulanData[0], akhirData = bulanData[bulanData.length - 1];
  return periode.map((p) => {
    const m = bln(p.mulai) > awalData ? bln(p.mulai) : awalData;
    const a = bln(p.akhir) < akhirData ? bln(p.akhir) : akhirData;
    const o = { id: p.id, nama: p.nama, singkat: p.singkat, mulai: p.mulai, akhir: p.akhir, bulan: m <= a ? jumlahBulan(m, a) : 0,
      asing: dasar(), id_lain: dasar(), protokol: dasar(), risiko: dasar(), tak: dasar() };
    for (const b of baris) {
      if (b[0] < bln(p.mulai) || b[0] > bln(p.akhir)) continue;
      const j = jenisLawan(b[3]);
      tambah(o[j === "id" ? "id_lain" : j], b);
    }
    const total = ["asing", "id_lain", "protokol", "risiko", "tak"].reduce((s, k) => s + o[k].masuk + o[k].keluar, 0);
    o.total = total;
    o.porsi_asing = total ? (o.asing.masuk + o.asing.keluar) / total : 0;
    o.rata_asing_masuk = o.bulan ? o.asing.masuk / o.bulan : 0;
    o.rata_asing_keluar = o.bulan ? o.asing.keluar / o.bulan : 0;
    o.rata_total = o.bulan ? total / o.bulan : 0;
    return o;
  });
}

/** Total arus teramati per bulan menurut jenis counterparty (untuk heatmap dan garis waktu). */
export function kalender(baris) {
  const out = new Map();
  for (const b of baris) {
    const o = out.get(b[0]) || out.set(b[0], { bulan: b[0], asing_masuk: 0, asing_keluar: 0, id: 0, protokol: 0, risiko: 0, tak_masuk: 0, tak_keluar: 0, total: 0 }).get(b[0]);
    const j = jenisLawan(b[3]);
    if (j === "asing") { o.asing_masuk += b[4]; o.asing_keluar += b[7]; }
    else if (j === "tak") { o.tak_masuk += b[4]; o.tak_keluar += b[7]; }
    else o[j] += b[4] + b[7];
    o.total += b[4] + b[7];
  }
  return [...out.values()].sort((a, b) => (a.bulan < b.bulan ? -1 : 1));
}

/** Komposisi aset per tahun. aset: {"tahun|rantai|simbol": usd}; simbol "asli" dipetakan lewat aset.json. */
export function kategoriAset(asetAg, kategori, asetKonf) {
  const peta = new Map();
  for (const [id, k] of Object.entries(kategori)) for (const s of k.simbol) peta.set(s.toUpperCase(), id);
  const out = {};
  for (const [k, usd] of Object.entries(asetAg || {})) {
    const [th, rantai, simbol] = k.split("|");
    const s = (simbol === "asli" ? asetKonf?.rantai?.[rantai]?.asli?.simbol || "" : simbol).toUpperCase();
    const id = peta.get(s) || "lain";
    const o = (out[th] ||= Object.fromEntries(Object.keys(kategori).map((x) => [x, 0])));
    o[id] += usd;
  }
  return Object.entries(out).sort().map(([tahun, v]) => ({ tahun, ...v }));
}

/** HHI counterparty berlabel per tahun. */
export function konsentrasiTahunan(baris, entitas = null) {
  const ent = new Map((entitas?.entitas || []).map((e) => [e.id, e]));
  const kat = new Map((entitas?.kategori_protokol || []).map((k) => [k.id, k]));
  const nama = (l) => { const [j, x] = l.split(":"); return (j === "asing" || j === "id" ? ent.get(x)?.nama : kat.get(x)?.nama) || x || l; };
  const per = {};
  for (const b of baris) {
    if (jenisLawan(b[3]) === "tak") continue;
    const th = b[0].slice(0, 4);
    (per[th] ||= {})[b[3]] = (per[th][b[3]] || 0) + b[4] + b[7];
  }
  return Object.entries(per).sort().map(([tahun, m]) => {
    const urut = Object.entries(m).sort((a, b) => b[1] - a[1]);
    const v = urut.map((x) => x[1]);
    const t = v.reduce((a, x) => a + x, 0);
    const pangsa = (i, j) => (t ? v.slice(i, j).reduce((a, x) => a + x, 0) / t : 0);
    return {
      tahun, hhi: hhi(v), total: t, lawan: v.length,
      porsi_top1: pangsa(0, 1), porsi_top5: pangsa(0, 5), porsi_2_5: pangsa(1, 5), porsi_sisa: pangsa(5),
      teratas: urut.slice(0, 5).map(([k, x]) => ({ kunci: k, nama: nama(k), jenis: jenisLawan(k), pangsa: t ? x / t : 0 })),
    };
  });
}

/** Paparan ke alamat berisiko (sanksi, phishing). */
export function paparanRisiko(baris, entitas) {
  const ent = new Map((entitas?.entitas || []).map((e) => [e.id, e]));
  const out = new Map();
  for (const b of baris) {
    if (!RISIKO.has(b[3])) continue;
    const k = `${b[1]}|${b[3]}|${b[2]}`;
    const o = out.get(k) || out.set(k, { entitas: ent.get(b[1])?.nama || b[1], kategori: b[3].slice(9), rantai: b[2], pertama: b[0], terakhir: b[0], ...dasar() }).get(k);
    tambah(o, b);
    if (b[0] < o.pertama) o.pertama = b[0];
    if (b[0] > o.terakhir) o.terakhir = b[0];
  }
  return [...out.values()].sort((a, b) => b.masuk + b.keluar - a.masuk - a.keluar);
}
