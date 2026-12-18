// Sketsa: penggambar adegan animasi dari data. Dipakai peraga yang banyak skenarionya
// (cara saldo dicatat, teknologi inti, siklus hidup token, dark web, deanonimisasi), supaya
// setiap skenario cukup ditulis sebagai simpul, garis, gerakan koin, dan keterangan fase.
//
// Koordinat simpul dan zona dalam pecahan lebar/tinggi kanvas (0..1). Waktu dalam pecahan satu
// putaran adegan (0..1), lama putaran = adegan.durasi detik.
//
// adegan = {
//   durasi: 7,
//   zona:   [{ x, y, w, h, label, warna, putus }],
//   simpul: { id: { x, y, jenis, label, sub, warna, w, nilai: [[t, "teks"], ...], muncul, hilang, sorot: [t0, t1] } },
//   garis:  [[dari, ke, { warna, putus, label, muncul }]],
//   gerak:  [{ dari, ke, t: [t0, t1], warna, teks, label, lengkung, n }],
//   fase:   [[t, "keterangan"], ...],
// }
// jenis: wallet, orang, kontrak, db, server, blok, kunci, awan, dokumen, gembok, label.
import { WARNA, kurangi, bulatan, partikel, tulis, kotak, lembut } from "./peraga-mesin.js";

const lerp = (a, b, t) => a + (b - a) * t;
const klem = (v) => Math.max(0, Math.min(1, v));
const RGBA = (hex, a) => {
  const m = /^rgba?\(([^,]+),([^,]+),([^,)]+)/.exec(String(hex || "").replace(/\s/g, ""));
  if (m) return `rgba(${m[1]},${m[2]},${m[3]},${a})`;
  if (!hex?.startsWith("#")) return hex;
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

function nilaiPada(nilai, f) {
  if (!nilai?.length) return null;
  let v = nilai[0][1];
  for (const [t, s] of nilai) if (f >= t) v = s;
  return v;
}

function ukuranSimpul(s, W, kk) {
  const kotakJenis = ["kontrak", "db", "server", "kunci", "gembok", "awan", "dokumen", "label", "blok"];
  if (!kotakJenis.includes(s.jenis)) return { bentuk: "bulat", r: (s.r || 21) * kk };
  const w = s.w ? s.w * W : (s.jenis === "blok" ? 56 : 150) * kk;
  const h = (s.h || (s.jenis === "blok" ? 40 : s.sub ? 54 : 42)) * kk;
  return { bentuk: "kotak", w, h };
}

/** Titik di tepi simpul menuju titik lain, supaya koin keluar dari tepi, bukan dari tengah. */
function tepi(p, uk, menuju) {
  const dx = menuju.x - p.x, dy = menuju.y - p.y, d = Math.hypot(dx, dy) || 1;
  if (uk.bentuk === "bulat") return { x: p.x + (dx / d) * uk.r, y: p.y + (dy / d) * uk.r };
  const sx = uk.w / 2 / Math.abs(dx || 1e-9), sy = uk.h / 2 / Math.abs(dy || 1e-9), s = Math.min(sx, sy);
  return { x: p.x + dx * s, y: p.y + dy * s };
}

function gambarSimpul(ctx, s, p, uk, { k, kk, f, waktu }) {
  const warna = s.warna || WARNA.kripto;
  const u = Math.max(11, 14 * k), kecil = Math.max(10, 12 * k);
  const sorot = s.sorot && f >= s.sorot[0] && f <= s.sorot[1];
  if (sorot) {
    const g = 0.5 + 0.5 * Math.sin(waktu * 6);
    ctx.save(); ctx.shadowColor = warna; ctx.shadowBlur = 10 + g * 14;
  }
  const nilai = nilaiPada(s.nilai, f);
  if (uk.bentuk === "bulat") {
    bulatan(ctx, p.x, p.y, uk.r, RGBA(warna, 0.12), warna, sorot ? 2.6 : 1.8);
    if (s.jenis === "orang") {
      bulatan(ctx, p.x, p.y - uk.r * 0.28, uk.r * 0.26, warna);
      ctx.beginPath(); ctx.arc(p.x, p.y + uk.r * 0.42, uk.r * 0.46, Math.PI, 0); ctx.fillStyle = warna; ctx.fill();
    } else if (s.ikon) tulis(ctx, s.ikon, p.x, p.y + 0.5, { ukuran: Math.max(10, uk.r * 0.8), tebal: 800, warna });
    if (sorot) ctx.restore();
    const lebar = Math.max(uk.r * 5, 120 * kk);
    tulis(ctx, s.label || "", p.x, p.y + uk.r + 13 * kk, { ukuran: u, tebal: 700, warna: WARNA.teks, maks: lebar });
    const bawah = nilai ?? s.sub;
    if (bawah) tulis(ctx, bawah, p.x, p.y + uk.r + 29 * kk, { ukuran: kecil, tebal: nilai ? 800 : 600, warna: nilai ? warna : WARNA.teks2, maks: lebar });
    return;
  }
  const x = p.x - uk.w / 2, y = p.y - uk.h / 2;
  if (s.jenis === "awan") {
    ctx.save(); ctx.setLineDash([5, 5]); kotak(ctx, x, y, uk.w, uk.h, uk.h / 2, RGBA(warna, 0.08), warna); ctx.restore();
  } else if (s.jenis === "db") {
    kotak(ctx, x, y, uk.w, uk.h, 8 * kk, RGBA(warna, 0.12), warna);
    ctx.strokeStyle = RGBA(warna, 0.4); ctx.lineWidth = 1;
    // ciri basis data: dua garis tipis dekat tepi atas dan bawah, tidak memotong teks
    for (const yy of [y + 5 * kk, y + uk.h - 5 * kk]) { ctx.beginPath(); ctx.moveTo(x + 10, yy); ctx.lineTo(x + uk.w - 10, yy); ctx.stroke(); }
  } else if (s.jenis === "dokumen") {
    kotak(ctx, x, y, uk.w, uk.h, 4 * kk, RGBA("#FFFFFF", 0.06), warna);
    ctx.fillStyle = warna; ctx.beginPath(); ctx.moveTo(x + uk.w - 12 * kk, y); ctx.lineTo(x + uk.w, y + 12 * kk); ctx.lineTo(x + uk.w - 12 * kk, y + 12 * kk); ctx.fill();
  } else if (s.jenis === "kunci" || s.jenis === "gembok") {
    kotak(ctx, x, y, uk.w, uk.h, 10 * kk, RGBA(warna, 0.16), warna);
  } else if (s.jenis === "label") {
    kotak(ctx, x, y, uk.w, uk.h, uk.h / 2, warna);
  } else {
    kotak(ctx, x, y, uk.w, uk.h, (s.jenis === "blok" ? 6 : 10) * kk, RGBA(warna, s.jenis === "kontrak" ? 0.12 : 0.08), warna);
  }
  if (sorot) ctx.restore();
  const warnaTeks = s.jenis === "label" ? "#0B1B2E" : WARNA.teks;
  const bawah = nilai ?? s.sub;
  const maks = uk.w - 12 * kk;
  if (bawah) {
    tulis(ctx, s.label || "", p.x, p.y - uk.h * 0.2, { ukuran: u, tebal: 700, warna: warnaTeks, maks });
    const wb = s.jenis === "label" ? "rgba(11,27,46,.78)" : nilai ? warna : WARNA.teks2;
    tulis(ctx, bawah, p.x, p.y + uk.h * 0.22, { ukuran: kecil, tebal: nilai ? 800 : 600, warna: wb, maks });
  } else tulis(ctx, s.label || "", p.x, p.y, { ukuran: u, tebal: 700, warna: warnaTeks, maks });
}

/** Kotak yang ditempati sebuah simpul beserta labelnya, untuk mencegah teks lain menimpanya. */
function wilayahSimpul(s, p, uk, kk) {
  if (uk.bentuk === "bulat") {
    const lebar = Math.max(uk.r * 5, 120 * kk) * 0.8;
    return { x0: p.x - Math.max(uk.r, lebar / 2), x1: p.x + Math.max(uk.r, lebar / 2), y0: p.y - uk.r - 2, y1: p.y + uk.r + ((s.sub || s.nilai) ? 36 : 21) * kk };
  }
  return { x0: p.x - uk.w / 2 - 3, x1: p.x + uk.w / 2 + 3, y0: p.y - uk.h / 2 - 3, y1: p.y + uk.h / 2 + 3 };
}
const iris = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;

/** Label kecil dengan latar gelap tipis; garis di belakangnya tidak memotong huruf. */
function labelBerlatar(ctx, teks, x, y, o) {
  ctx.font = `${o.tebal || 600} ${o.ukuran}px Jakarta, system-ui`;
  let w = ctx.measureText(teks).width, uk = o.ukuran;
  if (o.maks && w > o.maks) { uk = Math.max(7, (o.ukuran * o.maks) / w); w = o.maks; }
  ctx.save(); ctx.fillStyle = "rgba(11,27,46,.82)"; ctx.beginPath(); ctx.roundRect(x - w / 2 - 5, y - uk * 0.7 - 2, w + 10, uk * 1.4 + 4, 5); ctx.fill(); ctx.restore();
  tulis(ctx, teks, x, y, { ...o, ukuran: uk, maks: 0 });
}

/** Cari letak label di sekitar sebuah garis yang tidak menimpa simpul mana pun. */
function letakLabelGaris(ctx, teks, p1, q1, o, rintangan) {
  ctx.font = `${o.tebal || 600} ${o.ukuran}px Jakarta, system-ui`;
  const w = Math.min(ctx.measureText(teks).width, o.maks || Infinity) + 10, h = o.ukuran * 1.4 + 4;
  const dx = q1.x - p1.x, dy = q1.y - p1.y, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d;
  const geser = h * 0.5 + 6;
  for (const u of [0.5, 0.38, 0.62, 0.28, 0.72]) for (const s of [-1, 1, 0]) {
    const cx = p1.x + dx * u + nx * geser * s * (ny < 0 ? -1 : 1), cy = p1.y + dy * u + ny * geser * s * (ny < 0 ? -1 : 1);
    const r = { x0: cx - w / 2, x1: cx + w / 2, y0: cy - h / 2, y1: cy + h / 2 };
    if (!rintangan.some((b) => iris(r, b))) { rintangan.push(r); return { x: cx, y: cy }; }
  }
  return { x: p1.x + dx * 0.5, y: p1.y + dy * 0.5 - geser };
}

/**
 * Gambar satu adegan. f = posisi dalam putaran (0..1), waktu = detik berjalan (untuk denyut).
 * Mengembalikan keterangan fase yang aktif.
 */
export function gambarSketsa(ctx, W, H, k, a, f, waktu = 0) {
  const kk = Math.max(0.8, k * 1.2);
  const atas = 0, bawahKet = a.fase?.length ? 34 * Math.max(0.85, k) : 0;
  const Hs = H - bawahKet;
  const pos = (s) => ({ x: s.x * W, y: atas + s.y * Hs });
  const tampil = (s) => (s.muncul == null || f >= s.muncul) && (s.hilang == null || f < s.hilang);
  // zona
  for (const z of a.zona || []) {
    if (z.muncul != null && f < z.muncul) continue;
    const x = z.x * W, y = z.y * Hs, w = z.w * W, h = z.h * Hs, w0 = z.warna || "#9FB1FF";
    if (z.putus) { ctx.save(); ctx.setLineDash([6, 6]); kotak(ctx, x, y, w, h, 14, RGBA(w0, 0.05), RGBA(w0, 0.5)); ctx.restore(); }
    else kotak(ctx, x, y, w, h, 14, RGBA(w0, 0.06), RGBA(w0, 0.42));
    if (z.label) tulis(ctx, z.label, x + 12 * kk, y + 14 * kk, { ukuran: Math.max(10, 11.5 * k), tebal: 700, warna: w0, rata: "left", maks: w - 24 * kk });
  }
  const S = a.simpul || {};
  const uk = Object.fromEntries(Object.entries(S).map(([id, s]) => [id, ukuranSimpul(s, W, kk)]));
  const rintangan = Object.entries(S).filter(([, s]) => tampil(s)).map(([id, s]) => wilayahSimpul(s, pos(s), uk[id], kk));
  // garis (labelnya digambar setelah simpul supaya tetap di atas)
  const labelGaris = [];
  for (const [d, kId, o = {}] of a.garis || []) {
    if (!S[d] || !S[kId] || !tampil(S[d]) || !tampil(S[kId]) || (o.muncul != null && f < o.muncul)) continue;
    const p = pos(S[d]), q = pos(S[kId]);
    const p1 = tepi(p, uk[d], q), q1 = tepi(q, uk[kId], p);
    ctx.save();
    if (o.putus) ctx.setLineDash([4, 5]);
    ctx.strokeStyle = o.warna ? RGBA(o.warna, 0.6) : "rgba(255,255,255,.22)"; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(q1.x, q1.y); ctx.stroke(); ctx.restore();
    if (o.label) {
      const gaya = { ukuran: Math.max(9.5, 10.5 * k), warna: o.warna || WARNA.teks2, maks: Math.max(60, Math.hypot(q1.x - p1.x, q1.y - p1.y) - 10) };
      labelGaris.push([o.label, letakLabelGaris(ctx, o.label, p1, q1, gaya, rintangan), gaya]);
    }
  }
  // simpul
  for (const [id, s] of Object.entries(S)) {
    if (!tampil(s)) continue;
    const alfa = s.muncul != null ? klem((f - s.muncul) / 0.05) : 1;
    ctx.globalAlpha = alfa;
    gambarSimpul(ctx, s, pos(s), uk[id], { k, kk, f, waktu });
    ctx.globalAlpha = 1;
  }
  for (const [teks, q, gaya] of labelGaris) labelBerlatar(ctx, teks, q.x, q.y, gaya);
  // gerakan koin
  for (const g of a.gerak || []) {
    if (!S[g.dari] || !S[g.ke]) continue;
    const [t0, t1] = g.t;
    if (f < t0 || f > t1) continue;
    const p = pos(S[g.dari]), q = pos(S[g.ke]);
    const p0 = tepi(p, uk[g.dari], q), q0 = tepi(q, uk[g.ke], p);
    // koin berhenti tepat di luar tepi simpul, tidak masuk menembus kotak
    const rr = (g.bentuk === "paket" ? (g.r || 9) * 1.4 : (g.r || 9)) * kk + 3;
    const dd = Math.hypot(q0.x - p0.x, q0.y - p0.y) || 1, ux = (q0.x - p0.x) / dd, uy = (q0.y - p0.y) / dd, sus = Math.min(rr, dd * 0.3);
    const p1 = { x: p0.x + ux * sus, y: p0.y + uy * sus }, q1 = { x: q0.x - ux * sus, y: q0.y - uy * sus };
    const n = g.n || 1;
    for (let i = 0; i < n; i++) {
      const u = lembut(klem(((f - t0) / (t1 - t0)) * (1 + (n - 1) * 0.18) - i * 0.18));
      if (u <= 0 || u >= 1) continue;
      const x = lerp(p1.x, q1.x, u), y = lerp(p1.y, q1.y, u) - Math.sin(Math.PI * u) * (g.lengkung ?? 18) * kk;
      const r = (g.r || 9) * kk, w = g.warna || WARNA.kuning;
      if (g.bentuk === "paket") { kotak(ctx, x - r * 1.3, y - r * 0.9, r * 2.6, r * 1.8, 3, w); }
      else bulatan(ctx, x, y, r, w, "rgba(255,255,255,.7)", 1.2);
      if (g.teks && r > 6) tulis(ctx, g.teks, x, y + 0.5, { ukuran: Math.max(8, r * 0.95), tebal: 800, warna: "#0B1B2E" });
      if (g.label && i === 0 && u > 0.1 && u < 0.9) {
        const gaya = { ukuran: Math.max(9.5, 10.5 * k), tebal: 700, warna: w, maks: 200 * kk };
        ctx.font = `700 ${gaya.ukuran}px Jakarta, system-ui`;
        const lw = Math.min(ctx.measureText(g.label).width, gaya.maks) + 10, lh = gaya.ukuran * 1.4 + 4;
        const calon = [y - r - 10 * kk, y + r + 12 * kk].find((cy) => !rintangan.some((b2) => iris({ x0: x - lw / 2, x1: x + lw / 2, y0: cy - lh / 2, y1: cy + lh / 2 }, b2)));
        if (calon != null) labelBerlatar(ctx, g.label, x, calon, gaya);
      }
    }
    if (g.jejak) partikel(ctx, { x: q1.x, y: q1.y }, g.warna || WARNA.kuning, 0.5, 3);
  }
  // keterangan fase
  let ket = null;
  for (const [t, s] of a.fase || []) if (f >= t) ket = s;
  if (ket) tulis(ctx, ket, W / 2, H - bawahKet / 2, { ukuran: Math.max(11.5, 14.5 * k), tebal: 700, warna: WARNA.kuning, maks: W - 30 });
  return ket;
}

/** Posisi putaran untuk adegan: f dalam 0..1. Saat gerak dikurangi, tampilkan potret akhir. */
export function posisi(waktu, durasi = 7) {
  return kurangi() ? 0.92 : (waktu % durasi) / durasi;
}
