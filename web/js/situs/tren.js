// Grafik garis indikator Google Trends (data/osint/tren.json), dipakai halaman Analisis dan Pajak.
import { el, svg, buatTip, barisTip, persen } from "./umum.js";

const BLN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const namaBulan = (b) => { const [y, m] = b.split("-"); return `${BLN[Number(m) - 1]} ${y}`; };

/**
 * seri: [{ nama, nilai: number[] (null = kosong), warna }]
 * penanda: [{ bulan: "YYYY-MM", label }]
 * format: fungsi angka → teks untuk sumbu dan tooltip
 */
export function grafikGaris(wadah, { bulan, seri, penanda = [], format = (v) => String(Math.round(v)), maks = null, aria }) {
  wadah.replaceChildren();
  if (!bulan?.length) return;
  const W = Math.max(300, wadah.clientWidth || 640), H = W < 520 ? 220 : 260;
  const kiri = 44, kanan = 10, atas = 18, bawah = 28;
  const semua = seri.flatMap((s) => s.nilai).filter((v) => v != null);
  const puncak = maks ?? Math.max(1, ...semua) * 1.05;
  const x = (i) => kiri + (i / Math.max(1, bulan.length - 1)) * (W - kiri - kanan);
  const y = (v) => H - bawah - (v / puncak) * (H - atas - bawah);
  const s = svg("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": aria });
  for (let k = 0; k <= 4; k++) {
    const v = (puncak * k) / 4, yy = y(v);
    s.append(svg("line", { class: "kisi-garis", x1: kiri, x2: W - kanan, y1: yy, y2: yy }), svg("text", { x: kiri - 8, y: yy + 4, "text-anchor": "end" }, format(v)));
  }
  // label tahun di sumbu x
  const langkah = Math.max(1, Math.ceil(bulan.length / 12 / (W < 520 ? 4 : 10)));
  bulan.forEach((b, i) => {
    if (!b.endsWith("-01")) return;
    const th = Number(b.slice(0, 4));
    if (th % langkah) return;
    s.append(svg("text", { x: x(i), y: H - 8, "text-anchor": "middle" }, String(th)));
  });
  for (const p of penanda) {
    const i = bulan.indexOf(p.bulan);
    if (i < 0) continue;
    s.append(svg("line", { x1: x(i), x2: x(i), y1: atas - 4, y2: H - bawah, stroke: "var(--tinta-3)", "stroke-dasharray": "3 3", "stroke-width": 1 }),
      svg("text", { x: x(i) + 4, y: atas + 6, class: "label-penanda" }, p.label));
  }
  for (const sr of seri) {
    let d = "", buka = false;
    sr.nilai.forEach((v, i) => {
      if (v == null) { buka = false; return; }
      d += `${buka ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`; buka = true;
    });
    s.append(svg("path", { d, fill: "none", stroke: sr.warna, "stroke-width": 2, "stroke-linejoin": "round", "stroke-linecap": "round", class: "garis-seri" }));
  }
  const silang = svg("line", { class: "silang", x1: 0, x2: 0, y1: atas, y2: H - bawah, stroke: "var(--tinta-3)", "stroke-width": 1, opacity: 0 });
  const titik = seri.map((sr) => svg("circle", { r: 4.5, fill: sr.warna, stroke: "var(--putih)", "stroke-width": 2, opacity: 0 }));
  const sasaran = svg("rect", { x: kiri, y: atas, width: W - kiri - kanan, height: H - atas - bawah, fill: "transparent", tabindex: 0, "aria-label": "Arahkan kursor atau gunakan tombol panah untuk melihat nilai setiap bulan" });
  s.append(silang, ...titik, sasaran);
  wadah.prepend(s);
  const tip = buatTip(wadah);
  let aktif = bulan.length - 1;
  const tampil = (i) => {
    aktif = Math.max(0, Math.min(bulan.length - 1, i));
    const xx = x(aktif);
    silang.setAttribute("x1", xx); silang.setAttribute("x2", xx); silang.setAttribute("opacity", 1);
    seri.forEach((sr, k) => {
      const v = sr.nilai[aktif];
      titik[k].setAttribute("opacity", v == null ? 0 : 1);
      if (v != null) { titik[k].setAttribute("cx", xx); titik[k].setAttribute("cy", y(v)); }
    });
    const skala = wadah.getBoundingClientRect().width / W;
    tip.tampil([el("div", { class: "judul" }, namaBulan(bulan[aktif])), ...seri.map((sr) => barisTip(sr.warna, sr.nama, sr.nilai[aktif] == null ? "–" : format(sr.nilai[aktif])))], xx * skala, atas * skala + 20);
  };
  const sembunyi = () => { silang.setAttribute("opacity", 0); titik.forEach((t) => t.setAttribute("opacity", 0)); tip.sembunyi(); };
  sasaran.addEventListener("pointermove", (e) => {
    const r = s.getBoundingClientRect();
    tampil(Math.round((((e.clientX - r.left) / r.width) * W - kiri) / ((W - kiri - kanan) / Math.max(1, bulan.length - 1))));
  });
  sasaran.addEventListener("pointerleave", sembunyi);
  sasaran.addEventListener("focus", () => tampil(aktif));
  sasaran.addEventListener("blur", sembunyi);
  sasaran.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") { e.preventDefault(); tampil(aktif - 1); }
    if (e.key === "ArrowRight") { e.preventDefault(); tampil(aktif + 1); }
  });
}

export const formatPorsi = (v) => persen(v, 0);
export { namaBulan };

/**
 * Grafik deret waktu bulanan dengan pita rezim pajak (latar berselang), seri bertumpuk atau garis,
 * rata-rata bergerak opsional, label akhir di kanan, anotasi puncak, dan tooltip.
 * seri: [{nama, nilai[], warna}]. mode: "tumpuk" | "porsi" (dua seri, porsi seri pertama dari total).
 */
export function grafikRezim(wadah, { bulan, seri, rezim = [], mode = "tumpuk", rata = 3, format = (v) => String(Math.round(v)), sumbuY = null, anotasi = [], aria, labelAkhir = true }) {
  wadah.replaceChildren();
  const n = bulan.length;
  if (!n) return;
  const W = Math.max(300, wadah.clientWidth || 640), sempit = W < 560, H = sempit ? 280 : 340;
  const kiri = 40, kanan = labelAkhir && !sempit ? 118 : 12, atas = 44, bawah = 30;
  const x = (i) => kiri + (n === 1 ? 0 : i / (n - 1)) * (W - kiri - kanan);
  // nilai bertumpuk
  const tumpuk = [];
  let dasar = Array(n).fill(0);
  if (mode === "porsi") {
    const tot = bulan.map((_, i) => seri.reduce((a, sr) => a + (sr.nilai[i] || 0), 0));
    for (const sr of seri) { const atasN = dasar.map((d, i) => d + (tot[i] > 0 ? (sr.nilai[i] || 0) / tot[i] : 0)); tumpuk.push({ ...sr, bawah: dasar, atas: atasN }); dasar = atasN; }
  } else {
    for (const sr of seri) { const atasN = dasar.map((d, i) => d + (sr.nilai[i] || 0)); tumpuk.push({ ...sr, bawah: dasar, atas: atasN }); dasar = atasN; }
  }
  const total = dasar;
  const bulatAtas = (v) => { const p = 10 ** Math.floor(Math.log10(v)); const m = v / p; return (m <= 1 ? 1 : m <= 1.5 ? 1.5 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 3 ? 3 : m <= 4 ? 4 : m <= 5 ? 5 : m <= 6 ? 6 : m <= 8 ? 8 : 10) * p; };
  const langkahNilai = mode === "porsi" ? 0.25 : bulatAtas(Math.max(1, ...total) * 1.05 / 4);
  const puncak = sumbuY ?? (mode === "porsi" ? 1 : Math.ceil((Math.max(1, ...total) * 1.05) / langkahNilai) * langkahNilai);
  const y = (v) => atas + (1 - v / puncak) * (H - atas - bawah);
  const s = svg("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": aria, class: "grafik-rezim" });
  // pita rezim
  const garisBatas = [];
  rezim.forEach((r, k) => {
    const i0 = Math.max(0, bulan.findIndex((b) => b >= r.mulai)), i1 = r.akhir ? bulan.findLastIndex((b) => b <= r.akhir) : n - 1;
    if (i0 < 0 || i1 < i0 || bulan[n - 1] < r.mulai) return;
    const xa = k === 0 ? kiri : x(i0) - (W - kiri - kanan) / (2 * Math.max(1, n - 1)), xb = i1 === n - 1 ? x(n - 1) : x(i1) + (W - kiri - kanan) / (2 * Math.max(1, n - 1));
    s.append(svg("rect", { class: `pita-rezim r${k % 3}`, x: xa, y: atas - 30, width: Math.max(0, xb - xa), height: H - bawah - atas + 30 }));
    const lebar = xb - xa;
    if (lebar > 58) {
      s.append(svg("text", { class: "nama-rezim", x: xa + 6, y: atas - 16 }, lebar > 130 || !r.pendek ? r.nama : r.pendek));
      if (r.ringkas && lebar > 175) s.append(svg("text", { class: "ringkas-rezim", x: xa + 8, y: atas - 3 }, r.ringkas));
    }
    if (k > 0) garisBatas.push(xa);
  });
  // kisi
  const langkahY = []; for (let v = 0; v <= puncak + 1e-9; v += langkahNilai) langkahY.push(v);
  for (const v of langkahY) s.append(svg("line", { class: v ? "kisi-garis" : "dasar", x1: kiri, x2: W - kanan, y1: y(v), y2: y(v) }), svg("text", { class: "label-sumbu", x: kiri - 8, y: y(v) + 4, "text-anchor": "end" }, mode === "porsi" ? `${Math.round(v * 100)}%` : format(v)));
  let xa = -Infinity;
  bulan.forEach((b, i) => { if (b.endsWith("-01") && x(i) - xa > (sempit ? 46 : 36)) { xa = x(i); s.append(svg("text", { class: "label-sumbu", x: x(i), y: H - 9, "text-anchor": "middle" }, b.slice(0, 4))); } });
  // area
  const jalur = (a) => a.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("");
  for (const t of tumpuk) {
    const d = jalur(t.atas) + t.bawah.map((v, i) => [i, v]).reverse().map(([i, v]) => `L${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("") + "Z";
    s.append(svg("path", { class: "area-rezim", d, fill: t.warna }));
  }
  for (const xb of garisBatas) s.append(svg("line", { class: "batas-rezim", x1: xb, x2: xb, y1: atas - 30, y2: H - bawah }));
  // garis batas antar-lapisan (tipis) dan rata-rata bergerak dari batas pertama
  const rataBergerak = (a) => a.map((_, i) => { const j0 = Math.max(0, i - rata + 1); const sl = a.slice(j0, i + 1); return sl.reduce((p, q) => p + q, 0) / sl.length; });
  if (mode === "porsi") {
    s.append(svg("path", { class: "garis-bulanan", d: jalur(tumpuk[0].atas) }));
    if (rata > 1) s.append(svg("path", { class: "garis-rata", d: jalur(rataBergerak(tumpuk[0].atas)) }));
  } else {
    s.append(svg("path", { class: "garis-total", d: jalur(total) }));
  }
  // anotasi (lingkaran + teks)
  for (const a of sempit ? [] : anotasi) {
    const i = bulan.indexOf(a.bulan); if (i < 0) continue;
    const yy = y(mode === "porsi" ? tumpuk[0].atas[i] : total[i]);
    const kananSisi = x(i) > (W - kanan) * 0.72;
    s.append(svg("circle", { class: "titik-anotasi", cx: x(i), cy: yy, r: 4 }),
      svg("text", { class: "teks-anotasi", x: x(i) + (kananSisi ? -8 : 8), y: Math.max(atas + 12, yy - 8), "text-anchor": kananSisi ? "end" : "start" }, a.teks));
  }
  // label akhir
  if (labelAkhir && !sempit) {
    const akhir = tumpuk.map((t) => ({ nama: t.nama, warna: t.warna, tengah: (t.atas[n - 1] + t.bawah[n - 1]) / 2, nilai: t.atas[n - 1] - t.bawah[n - 1] }));
    // label ujung disusun dari bawah ke atas dengan jarak tetap, lalu digeser naik bila melewati dasar grafik
    const JARAK = 34, dasarY = H - bawah - 14;
    const posY = []; let terakhir = Infinity;
    akhir.forEach((a) => { let yy = Math.min(y(a.tengah), dasarY); if (terakhir - yy < JARAK) yy = terakhir - JARAK; posY.push(yy); terakhir = yy; });
    akhir.forEach((a, i) => {
      const yy = posY[i];
      s.append(svg("text", { class: "label-akhir", x: W - kanan + 10, y: yy - 2 }, a.nama), svg("text", { class: "nilai-akhir", x: W - kanan + 10, y: yy + 13, style: `fill:${a.warna}` }, mode === "porsi" ? persen(a.nilai, 0) : format(a.nilai)));
    });
  }
  const silang = svg("line", { class: "silang", y1: atas, y2: H - bawah });
  const tangkap = svg("rect", { x: kiri, y: atas - 30, width: W - kiri - kanan, height: H - atas - bawah + 30, fill: "transparent", tabindex: 0, "aria-label": "Arahkan kursor atau gunakan tombol panah untuk melihat setiap bulan" });
  s.append(silang, tangkap);
  wadah.append(s);
  const tip = buatTip(wadah);
  let aktif = n - 1;
  const tampil = (i) => {
    aktif = Math.max(0, Math.min(n - 1, i));
    const xx = x(aktif), skala = wadah.clientWidth / W;
    silang.setAttribute("x1", xx); silang.setAttribute("x2", xx); silang.style.opacity = 1;
    const r = rezim.filter((z) => bulan[aktif] >= z.mulai && (!z.akhir || bulan[aktif] <= z.akhir)).at(-1);
    const baris = [...tumpuk].reverse().map((t) => barisTip(t.warna, t.nama, mode === "porsi" ? persen(t.atas[aktif] - t.bawah[aktif], 0) : format(t.atas[aktif] - t.bawah[aktif])));
    if (mode !== "porsi" && seri.length > 1) baris.push(barisTip("transparent", "Jumlah", format(total[aktif])));
    tip.tampil([el("div", { class: "judul" }, `${namaBulan(bulan[aktif])}${r ? ` · ${r.pendek || r.nama}` : ""}`), ...baris], xx * skala > wadah.clientWidth / 2 ? xx * skala - 130 : xx * skala + 130, 40);
  };
  const lepas = () => { tip.sembunyi(); silang.style.opacity = ""; };
  tangkap.addEventListener("pointermove", (e) => { const r = s.getBoundingClientRect(); tampil(Math.round((((e.clientX - r.left) / r.width) * W - kiri) / ((W - kiri - kanan) / Math.max(1, n - 1)))); });
  tangkap.addEventListener("pointerleave", lepas); tangkap.addEventListener("focus", () => tampil(aktif)); tangkap.addEventListener("blur", lepas);
  tangkap.addEventListener("keydown", (e) => { if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); tampil(aktif + (e.key === "ArrowRight" ? 1 : -1)); } });
}

/**
 * Grafik satu porsi (0–1) per bulan: garis bulanan tipis, rata-rata bergerak tebal dengan area lembut,
 * garis 50% sebagai titik seimbang, latar masa aturan, dan rata-rata setiap masa sebagai garis putus.
 */
export function grafikPorsi(wadah, { bulan, porsi, rezim = [], rataMasa = {}, rata = 3, nama = "Porsi", namaLawan = "Sisanya", warna = "var(--masuk)", aria }) {
  wadah.replaceChildren();
  const n = bulan.length;
  if (!n) return;
  const W = Math.max(300, wadah.clientWidth || 640), sempit = W < 560, H = sempit ? 300 : 360;
  const kiri = 44, kanan = sempit ? 14 : 96, atas = 52, bawah = 30;
  const lebarX = W - kiri - kanan, sel = lebarX / Math.max(1, n - 1);
  const x = (i) => kiri + (n === 1 ? 0 : i / (n - 1)) * lebarX;
  const y = (v) => atas + (1 - v) * (H - atas - bawah);
  const id = `gp${Math.random().toString(36).slice(2, 8)}`;
  const s = svg("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": aria, class: "grafik-porsi" });
  s.append(svg("defs", {}, svg("linearGradient", { id, x1: 0, y1: 0, x2: 0, y2: 1 },
    svg("stop", { offset: "0%", "stop-color": warna, "stop-opacity": 0.22 }), svg("stop", { offset: "100%", "stop-color": warna, "stop-opacity": 0.02 }))));
  const rataBergerak = porsi.map((_, i) => { const sl = porsi.slice(Math.max(0, i - rata + 1), i + 1).filter((v) => v != null); return sl.length ? sl.reduce((a, b) => a + b, 0) / sl.length : null; });
  // masa aturan
  const masa = [];
  rezim.forEach((r, k) => {
    const i0 = Math.max(0, bulan.findIndex((b) => b >= r.mulai)), i1 = r.akhir ? bulan.findLastIndex((b) => b <= r.akhir) : n - 1;
    if (i1 < i0 || bulan[n - 1] < r.mulai) return;
    const xa = k === 0 ? kiri : x(i0) - sel / 2, xb = i1 === n - 1 ? x(n - 1) : x(i1) + sel / 2;
    const nilai = porsi.slice(i0, i1 + 1).filter((v) => v != null);
    masa.push({ ...r, k, i0, i1, xa, xb, rata: rataMasa[r.nama] ?? (nilai.length ? nilai.reduce((a, b) => a + b, 0) / nilai.length : null) });
  });
  for (const m of masa) {
    s.append(svg("rect", { class: `masa m${m.k % 3}`, x: m.xa, y: atas - 40, width: Math.max(0, m.xb - m.xa), height: H - bawah - atas + 40 }));
    if (m.k > 0) s.append(svg("line", { class: "batas-masa", x1: m.xa, x2: m.xa, y1: atas - 40, y2: H - bawah }));
    const lebar = m.xb - m.xa;
    if (lebar > 60) {
      s.append(svg("text", { class: "nama-masa", x: m.xa + 8, y: atas - 24 }, lebar > 130 || !m.pendek ? m.nama : m.pendek));
      if (m.ringkas && lebar > 170) s.append(svg("text", { class: "ringkas-masa", x: m.xa + 8, y: atas - 10 }, m.ringkas));
    }
  }
  // kisi dan sumbu
  for (const v of [0, 0.25, 0.5, 0.75, 1]) {
    s.append(svg("line", { class: v === 0.5 ? "garis-seimbang" : v ? "kisi" : "dasar", x1: kiri, x2: W - kanan, y1: y(v), y2: y(v) }),
      svg("text", { class: "sumbu", x: kiri - 8, y: y(v) + 4, "text-anchor": "end" }, `${Math.round(v * 100)}%`));
  }
  if (!sempit) s.append(svg("text", { class: "keterangan-seimbang", x: kiri + 6, y: y(0.5) - 6 }, "garis seimbang: separuh minat ke luar negeri"));
  let xl = -Infinity;
  bulan.forEach((b, i) => { if (b.endsWith("-01") && x(i) - xl > (sempit ? 46 : 36)) { xl = x(i); s.append(svg("text", { class: "sumbu", x: x(i), y: H - 9, "text-anchor": "middle" }, b.slice(0, 4))); } });
  // garis dan area
  const jalur = (a) => { let d = "", mulai = true; a.forEach((v, i) => { if (v == null) { mulai = true; return; } d += `${mulai ? "M" : "L"}${x(i).toFixed(1)},${y(v).toFixed(1)}`; mulai = false; }); return d; };
  const area = jalur(rataBergerak) + `L${x(n - 1).toFixed(1)},${y(0)}L${x(rataBergerak.findIndex((v) => v != null)).toFixed(1)},${y(0)}Z`;
  s.append(svg("path", { class: "area-porsi", d: area, fill: `url(#${id})` }),
    svg("path", { class: "garis-bulan", d: jalur(porsi), style: `stroke:${warna}` }),
    svg("path", { class: "garis-utama", d: jalur(rataBergerak), style: `stroke:${warna}` }));
  // rata-rata tiap masa
  for (const m of masa) {
    if (m.rata == null || m.xb - m.xa < 40) continue;
    const xa = Math.max(kiri, m.xa + 4), xb = m.xb - 4, yy = y(m.rata);
    s.append(svg("line", { class: "rata-masa", x1: xa, x2: xb, y1: yy, y2: yy }));
    if (m.xb - m.xa > 90) s.append(svg("text", { class: "label-rata-masa", x: xb - 4, y: yy + (m.rata > 0.85 ? 16 : -7), "text-anchor": "end" }, `rata-rata ${persen(m.rata, 0)}`));
  }
  // titik akhir
  const iAkhir = rataBergerak.findLastIndex((v) => v != null);
  if (iAkhir >= 0) {
    s.append(svg("circle", { class: "titik-akhir", cx: x(iAkhir), cy: y(rataBergerak[iAkhir]), r: 5, style: `fill:${warna}` }));
    if (!sempit) s.append(svg("text", { class: "nilai-akhir-porsi", x: W - kanan + 12, y: y(rataBergerak[iAkhir]) + 5, style: `fill:${warna}` }, persen(rataBergerak[iAkhir], 0)),
      svg("text", { class: "label-akhir-porsi", x: W - kanan + 12, y: y(rataBergerak[iAkhir]) + 22 }, "bulan terakhir"));
  }
  const silang = svg("line", { class: "silang", y1: atas, y2: H - bawah });
  const titik = svg("circle", { class: "titik-tunjuk", r: 4.5, cx: -10, cy: -10, style: `fill:${warna}` });
  const tangkap = svg("rect", { x: kiri, y: atas - 40, width: lebarX, height: H - atas - bawah + 40, fill: "transparent", tabindex: 0, "aria-label": "Arahkan kursor atau gunakan tombol panah untuk melihat setiap bulan" });
  s.append(silang, titik, tangkap);
  wadah.append(s);
  const tip = buatTip(wadah);
  let aktif = n - 1;
  const tampil = (i) => {
    aktif = Math.max(0, Math.min(n - 1, i));
    const xx = x(aktif), skala = wadah.clientWidth / W, v = porsi[aktif];
    silang.setAttribute("x1", xx); silang.setAttribute("x2", xx); silang.style.opacity = 1;
    if (v != null) { titik.setAttribute("cx", xx); titik.setAttribute("cy", y(v)); titik.style.opacity = 1; }
    const m = masa.filter((z) => aktif >= z.i0 && aktif <= z.i1).at(-1);
    tip.tampil([el("div", { class: "judul" }, `${namaBulan(bulan[aktif])}${m ? ` · ${m.pendek || m.nama}` : ""}`),
      barisTip(warna, nama, v == null ? "–" : persen(v, 0)),
      barisTip("var(--lokal)", namaLawan, v == null ? "–" : persen(1 - v, 0)),
      barisTip("transparent", `Rata-rata ${rata} bulan`, rataBergerak[aktif] == null ? "–" : persen(rataBergerak[aktif], 0))],
      xx * skala > wadah.clientWidth / 2 ? xx * skala - 140 : xx * skala + 140, 40);
  };
  const lepas = () => { tip.sembunyi(); silang.style.opacity = ""; titik.style.opacity = ""; };
  tangkap.addEventListener("pointermove", (e) => { const r = s.getBoundingClientRect(); tampil(Math.round((((e.clientX - r.left) / r.width) * W - kiri) / sel)); });
  tangkap.addEventListener("pointerleave", lepas); tangkap.addEventListener("focus", () => tampil(aktif)); tangkap.addEventListener("blur", lepas);
  tangkap.addEventListener("keydown", (e) => { if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); tampil(aktif + (e.key === "ArrowRight" ? 1 : -1)); } });
}
