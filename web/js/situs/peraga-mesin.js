// Mesin bersama untuk peraga interaktif: kanvas responsif, layar penuh, pemutar langkah, dan alat gambar.
import { el } from "./umum.js";

export const WARNA = {
  kripto: "#4C9BFF", keluar: "#E46A2E", fiat: "#2FC4AE", ungu: "#D08ACB", kuning: "#F5C542", merah: "#FF5A6E",
  teks: "#DCE6F2", teks2: "rgba(143,163,188,.95)", garis: "rgba(255,255,255,.16)", redup: "rgba(255,255,255,.06)",
};
export const kurangi = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Sedang dalam mode layar penuh (API asli atau cadangan CSS)? */
export const penuh = (wadah) => document.fullscreenElement === wadah || wadah.classList.contains("layar-penuh");

/**
 * Kanvas yang mengikuti lebar wadahnya. rasio(w, penuh) mengembalikan tinggi/lebar.
 * gambar(s, dt) dipanggil setiap bingkai saat terlihat; s.k = skala x (1000 satuan), s.ky = skala y (s.tinggiMaya satuan).
 */
/** lebarMin: di layar sempit kanvas tidak diperkecil di bawah lebar ini; wadahnya bisa digeser ke samping. */
export function panggung(kanvas, gambar, { rasio = 0.52, tinggiMaya = 520, figura = null, lebarMin = 0 } = {}) {
  const ctx = kanvas.getContext("2d");
  const s = { W: 0, H: 0, k: 1, ky: 1, ctx, hidup: true, terlihat: true, t: 0, jeda: false };
  let akhir = 0;
  let jejak = "";
  const ukur = () => {
    const r = kanvas.parentElement.getBoundingClientRect();
    // dalam layar penuh yang diperbesar (zoom CSS), resolusi kanvas ikut dinaikkan agar tetap tajam
    const zoomPenuh = Number((figura || kanvas.closest(".peraga"))?.style.getPropertyValue("--pp")) || 1;
    const dpr = Math.min(3, (devicePixelRatio || 1) * zoomPenuh);
    const p = figura && penuh(figura);
    const kunci = `${Math.round(r.width)}|${p}|${innerHeight}|${innerWidth < 760}|${dpr}|${zoomPenuh}`;
    if (kunci === jejak) return;
    jejak = kunci;
    // geser ke samping hanya di layar kecil; di desktop kanvas mengikuti kolomnya
    const sempit = lebarMin > 0 && r.width < lebarMin && !p && innerWidth < 760;
    s.W = sempit ? lebarMin : r.width;
    kanvas.style.width = sempit ? `${lebarMin}px` : "";
    kanvas.parentElement.classList.toggle("gulir-x", sempit);
    let h = s.W * (typeof rasio === "function" ? rasio(sempit ? r.width : s.W, p) : rasio);
    if (p) h = Math.min(h, Math.max(240, (innerHeight - (figura.querySelector(".peraga-atas")?.offsetHeight || 0) - 150) / zoomPenuh));
    // Di desktop seluruh peraga harus muat satu layar: tinggi kanvas dikurangi bila bagian lain sudah memakan ruang.
    const fig = figura || kanvas.closest(".peraga");
    if (!p && fig && innerWidth >= 900) {
      const tinggiK = parseFloat(kanvas.style.height) || 0;
      const kol = kanvas.closest(".peraga-layar") || kanvas.parentElement;
      const induk = kol.parentElement;
      const duaKolom = induk && induk !== fig && getComputedStyle(induk).gridTemplateColumns.trim().split(/\s+/).length > 1;
      // dalam tata dua kolom, tinggi kanvas hanya bersaing dengan isi di atas dan di bawah kolomnya
      const lain = duaKolom
        ? fig.getBoundingClientRect().height - induk.getBoundingClientRect().height + (kol.getBoundingClientRect().height - tinggiK)
        : fig.getBoundingClientRect().height - tinggiK;
      const ruang = innerHeight - 92 - lain;
      h = Math.min(h, Math.max(h * 0.4, 180, ruang));
    }
    s.H = h;
    kanvas.style.height = `${s.H}px`;
    kanvas.width = Math.round(s.W * dpr); kanvas.height = Math.round(s.H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    s.k = s.W / 1000; s.ky = s.H / tinggiMaya;
    if (kurangi() || s.jeda) gambar(s, 0);
  };
  const putar = (t) => {
    if (!s.hidup) return;
    const dt = akhir ? Math.min(0.05, (t - akhir) / 1000) : 0;
    akhir = t;
    if (s.terlihat && !document.hidden && !s.jeda) { s.t += dt; gambar(s, dt); } else akhir = 0;
    requestAnimationFrame(putar);
  };
  new ResizeObserver(ukur).observe(kanvas.parentElement);
  addEventListener("resize", ukur);
  document.addEventListener("fullscreenchange", () => setTimeout(() => { jejak = ""; ukur(); }, 60));
  if ("IntersectionObserver" in window) new IntersectionObserver((e) => (s.terlihat = e[0].isIntersecting)).observe(kanvas);
  ukur();
  document.fonts?.ready.then(() => { jejak = ""; ukur(); });
  setTimeout(() => { jejak = ""; ukur(); }, 1200);
  if (!kurangi()) requestAnimationFrame(putar);
  s.gambarUlang = () => gambar(s, 0);
  s.ukur = () => { jejak = ""; ukur(); };
  return s;
}

/** Bingkai peraga: judul kecil, tombol layar penuh, dan wadah isi. */
export function bingkai(figura, { judul }) {
  const tombol = tombolPenuh();
  const atas = el("div", { class: "peraga-atas" }, el("span", { class: "peraga-judul" }, judul), tombol);
  const isi = el("div", { class: "peraga-isi" });
  figura.replaceChildren(atas, isi);
  aturPenuh(figura, tombol);
  return isi;
}

/** Tombol layar penuh baku. */
export function tombolPenuh() {
  return el("button", { type: "button", class: "peraga-penuh", "aria-label": "Tampilkan layar penuh", title: "Layar penuh (F)" }, ikonPenuh(false), el("span", {}, "Layar penuh"));
}

/**
 * Pasang perilaku layar penuh pada sebuah figura: API Fullscreen bila ada, cadangan CSS bila ditolak
 * (misalnya di iPhone), tombol F untuk beralih, Escape untuk keluar. Aman dipanggil sekali per figura.
 */
export function aturPenuh(figura, tombol) {
  if (figura.dataset.penuhSiap) return;
  figura.dataset.penuhSiap = "1";
  figura.tabIndex = -1;
  const set = (ya) => {
    tombol.replaceChildren(ikonPenuh(ya), el("span", {}, ya ? "Keluar" : "Layar penuh"));
    tombol.setAttribute("aria-label", ya ? "Keluar dari layar penuh" : "Tampilkan layar penuh");
  };
  tombol.addEventListener("click", async () => {
    if (penuh(figura)) {
      if (document.fullscreenElement) await document.exitFullscreen().catch(() => {});
      figura.classList.remove("layar-penuh"); document.body.classList.remove("ada-layar-penuh"); set(false);
    } else if (figura.requestFullscreen) {
      try { await figura.requestFullscreen(); set(true); }
      catch { figura.classList.add("layar-penuh"); document.body.classList.add("ada-layar-penuh"); set(true); }
    } else { figura.classList.add("layar-penuh"); document.body.classList.add("ada-layar-penuh"); set(true); }
    figura.focus({ preventScroll: true });
    dispatchEvent(new Event("resize"));
  });
  document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement && !figura.classList.contains("layar-penuh")) set(false); dispatchEvent(new Event("resize")); });
  figura.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && figura.classList.contains("layar-penuh")) { figura.classList.remove("layar-penuh"); document.body.classList.remove("ada-layar-penuh"); set(false); dispatchEvent(new Event("resize")); }
    if ((e.key === "f" || e.key === "F") && !e.target.matches("input,textarea,select")) tombol.click();
  });
}

/**
 * Tambahkan tombol layar penuh ke figura yang dibangun tanpa bingkai(): masuk ke .peraga-atas bila ada,
 * selain itu sebagai tombol mengambang di pojok kanan atas.
 */
export function tambahPenuh(figura) {
  if (!figura || figura.dataset.penuhSiap || figura.querySelector(":scope > .peraga-atas .peraga-penuh, :scope > .peraga-penuh")) return;
  const tombol = tombolPenuh();
  const atas = figura.querySelector(":scope > .peraga-atas");
  if (atas) atas.append(tombol);
  else { tombol.classList.add("mengambang"); figura.classList.add("ada-penuh-mengambang"); figura.prepend(tombol); }
  aturPenuh(figura, tombol);
}

function ikonPenuh(keluar) {
  const t = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  t.setAttribute("viewBox", "0 0 24 24"); t.setAttribute("width", "16"); t.setAttribute("height", "16"); t.setAttribute("aria-hidden", "true");
  t.innerHTML = keluar
    ? '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'
    : '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>';
  return t;
}

/**
 * Pemutar langkah: tombol mundur, putar/jeda, maju, titik kemajuan, dan pilihan kecepatan.
 * ubah(i) dipanggil setiap langkah berganti. Mengembalikan objek kendali.
 */
export function pemutar({ jumlah, ubah, onJeda }) {
  const S = { i: 0, n: jumlah, jalan: !kurangi(), cepat: 1 };
  const titik = el("div", { class: "pm-titik", role: "tablist", "aria-label": "Langkah" });
  const bJalan = el("button", { type: "button", class: "pm-tombol utama", "aria-label": "Jeda" });
  const bMundur = el("button", { type: "button", class: "pm-tombol", "aria-label": "Langkah sebelumnya" }, "‹");
  const bMaju = el("button", { type: "button", class: "pm-tombol", "aria-label": "Langkah berikutnya" }, "›");
  const bCepat = el("button", { type: "button", class: "pm-cepat", title: "Kecepatan" }, "1×");
  const label = el("span", { class: "pm-label" });
  const akar = el("div", { class: "pm" }, bMundur, bJalan, bMaju, titik, label, bCepat);
  const gambarTombol = () => { bJalan.textContent = S.jalan ? "❚❚" : "▶"; bJalan.setAttribute("aria-label", S.jalan ? "Jeda" : "Putar"); };
  const gambarTitik = () => {
    titik.replaceChildren(...Array.from({ length: S.n }, (_, i) => el("button", { type: "button", role: "tab", "aria-selected": String(i === S.i), "aria-label": `Langkah ${i + 1}`, class: i < S.i ? "lewat" : null, onclick: () => ke(i, true) })));
    label.textContent = S.n ? `Langkah ${S.i + 1} dari ${S.n}` : "";
  };
  const ke = (i, manual = false) => { S.i = (i + S.n) % S.n; if (manual && S.jalan) { S.jalan = false; gambarTombol(); onJeda?.(true); } gambarTitik(); ubah(S.i); };
  bJalan.addEventListener("click", () => { S.jalan = !S.jalan; gambarTombol(); onJeda?.(!S.jalan); });
  bMundur.addEventListener("click", () => ke(S.i - 1, true));
  bMaju.addEventListener("click", () => ke(S.i + 1, true));
  bCepat.addEventListener("click", () => { S.cepat = S.cepat === 1 ? 1.6 : S.cepat === 1.6 ? 0.6 : 1; bCepat.textContent = `${String(S.cepat).replace(".", ",")}×`; });
  gambarTombol(); gambarTitik();
  return {
    akar, S, ke,
    setJumlah(n) { S.n = n; S.i = 0; gambarTitik(); },
    maju() { if (S.n) ke(S.i + 1); },
    pasangKunci(figura) {
      figura.addEventListener("keydown", (e) => {
        if (e.target.matches("input,textarea,select")) return;
        if (e.key === "ArrowRight") { e.preventDefault(); bMaju.click(); }
        if (e.key === "ArrowLeft") { e.preventDefault(); bMundur.click(); }
        if (e.key === " ") { e.preventDefault(); bJalan.click(); }
      });
    },
  };
}

// --- alat gambar --------------------------------------------------------------

export const bezier = (a, c, b, t) => { const u = 1 - t; return { x: u * u * a.x + 2 * u * t * c.x + t * t * b.x, y: u * u * a.y + 2 * u * t * c.y + t * t * b.y }; };
export const lembut = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

export function bulatan(ctx, x, y, r, isi, garis, lebar = 1.5) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  if (isi) { ctx.fillStyle = isi; ctx.fill(); }
  if (garis) { ctx.strokeStyle = garis; ctx.lineWidth = lebar; ctx.stroke(); }
}

export function partikel(ctx, q, warna, alfa = 1, r = 2.2) {
  ctx.globalAlpha = alfa * 0.3; ctx.fillStyle = warna;
  ctx.beginPath(); ctx.arc(q.x, q.y, r * 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = alfa; ctx.beginPath(); ctx.arc(q.x, q.y, r, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;
}

/** Tulis teks; dengan `maks` ukuran huruf diperkecil agar lebarnya tidak melewati batas. */
export function tulis(ctx, teks, x, y, { ukuran = 12, tebal = 600, warna = WARNA.teks2, rata = "center", dasar = "middle", maks = 0 } = {}) {
  ctx.font = `${tebal} ${ukuran}px Jakarta, system-ui`;
  if (maks > 0) {
    const w = ctx.measureText(teks).width;
    if (w > maks) ctx.font = `${tebal} ${Math.max(7, ukuran * maks / w)}px Jakarta, system-ui`;
  }
  ctx.fillStyle = warna; ctx.textAlign = rata; ctx.textBaseline = dasar; ctx.fillText(teks, x, y);
}

export function kotak(ctx, x, y, w, h, r, isi, garis) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  if (isi) { ctx.fillStyle = isi; ctx.fill(); }
  if (garis) { ctx.strokeStyle = garis; ctx.lineWidth = 1.2; ctx.stroke(); }
}

/** Kartu info langkah: judul, teks, lalu baris jejak data dan pajak. */
export function kartuLangkah({ judul, teks, jejak, pajak, tambahan }) {
  return el("div", { class: "pm-kartu" },
    judul ? el("h4", {}, judul) : null,
    el("p", {}, teks),
    jejak || pajak || tambahan ? el("dl", {},
      jejak ? [el("dt", {}, "Jejak data"), el("dd", {}, jejak)] : null,
      pajak ? [el("dt", {}, "Pajak"), el("dd", {}, pajak)] : null,
      tambahan ? tambahan.flatMap(([k, v]) => [el("dt", {}, k), el("dd", {}, v)]) : null) : null);
}
