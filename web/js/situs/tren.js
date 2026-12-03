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
    s.append(svg("path", { d, fill: "none", stroke: sr.warna, "stroke-width": 2, "stroke-linejoin": "round", "stroke-linecap": "round", class: "garis-tren" }));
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
