// Kerangka antarmuka bersama: kepala, laci seluler, kaki, efek, dan status jalan data.
// Dipanggil sekali per halaman: pasang({ halaman: "ringkasan" | "analisis" | "pajak" | "panduan" | "metodologi" | "jelajah" }).
import { el } from "./umum.js";

export const REPO = (() => {
  const m = location.hostname.match(/^([^.]+)\.github\.io$/);
  const repo = location.pathname.split("/").filter(Boolean)[0];
  return m && repo ? `${m[1]}/${repo}` : "mojolaban/neraca-kripto";
})();
const GITHUB = `https://github.com/${REPO}`;
const kurangiGerak = matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------------------------------------------------------------------------
// Ikon (garis 1,75 px, 24×24)
const JALUR = {
  menu: "M4 7h16M4 12h16M4 17h16",
  tutup: "M6 6l12 12M18 6L6 18",
  atas: "M12 19V5M5 12l7-7 7 7",
  github: "M9 19c-4.3 1.4-4.3-2.5-6-3m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12.3 12.3 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21",
  centang: "M5 12.5l4.5 4.5L19 7.5",
  info: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 8h.01",
  label: "M3 12V4h8l10 10-8 8zM7.5 7.5h.01",
  salin: "M9 9h10v10H9zM5 15V5h10",
  tautan: "M10 14a5 5 0 0 0 7.1 0l3-3a5 5 0 0 0-7.1-7.1l-1 1M14 10a5 5 0 0 0-7.1 0l-3 3a5 5 0 0 0 7.1 7.1l1-1",
  panah: "M6 9l6 6 6-6",
  urut: "M12 5v14M7 14l5 5 5-5",
  cari: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4",
  perisai: "M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z",
  rantai: "M10 14a5 5 0 0 0 7.1 0l3-3a5 5 0 0 0-7.1-7.1l-1 1M14 10a5 5 0 0 0-7.1 0l-3 3a5 5 0 0 0 7.1 7.1l1-1",
  kode: "M8 7l-5 5 5 5M16 7l5 5-5 5",
  roda: "M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1",
  jam: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2",
  buku: "M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 21V5M8 7h7",
  mata: "M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  tempel: "M9 4h6v3H9zM8 5H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1h-2",
  target: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 12h.01",
  dompet: "M3 7a2 2 0 0 1 2-2h13v4M3 7v11a2 2 0 0 0 2 2h15V9H5a2 2 0 0 1-2-2zM16 14.5h.01",
  unduh: "M12 4v11M7 10l5 5 5-5M5 20h14",
  jaringan: "M5 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0M15 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0M15 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0M8.8 11l6.4-3.9M8.8 13l6.4 3.9",
  globe: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c2.5 2.8 3.8 5.8 3.8 9s-1.3 6.2-3.8 9c-2.5-2.8-3.8-5.8-3.8-9S9.5 5.8 12 3z",
  kalender: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
  pajak: "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6M9 16h3",
  tukar: "M4 8h13M14 5l3 3-3 3M20 16H7M10 13l-3 3 3 3",
  cocok: "M9 6a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM15 12a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM11.5 10.5l1 1M4 20h16",
  kabut: "M4 9h10M7 13h13M4 17h9M17 9h3",
  kunci: "M14.5 9.5a4.5 4.5 0 1 0-4 4.47V21h3v-2h2v-2h-2v-3.03a4.5 4.5 0 0 0 1-8.47z",
  lapis: "M12 3l9 5-9 5-9-5zM3 13l9 5 9-5",
  timbang: "M12 4v16M6 20h12M5 8h14M5 8l-2.5 6a3 3 0 0 0 5 0zM19 8l-2.5 6a3 3 0 0 0 5 0z",
  pena: "M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16zM13.5 6.5l4 4",
  bank: "M3 10h18M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20.5h18M12 3l9 5H3z",
  koin: "M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18zM12 7v10M14.5 9.5h-3.5a1.5 1.5 0 0 0 0 3h2a1.5 1.5 0 0 1 0 3H9.5",
  orang: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0",
  grafik: "M3 3v18h18M7 15l4-4 3 3 5-6",
  peringatan: "M12 3.5l9.5 17h-19zM12 10v4.5M12 17.5h.01",
  gedung: "M4 21V6l8-3 8 3v15M9.5 21v-5h5v5M8 9h.01M12 9h.01M16 9h.01M8 12.5h.01M12 12.5h.01M16 12.5h.01",
  topeng: "M3 6.5c3 0 6-1.5 9-1.5s6 1.5 9 1.5V11c0 5-4 8.5-9 9.5C7 19.5 3 16 3 11zM7.5 10.5c1 .8 2 .8 3 0M13.5 10.5c1 .8 2 .8 3 0",
  toga: "M2 9.5l10-5 10 5-10 5zM6 11.5v4.5c3.5 2.2 8.5 2.2 12 0v-4.5M22 9.5v5",
  acak: "M3 7h4l10 10h4M3 17h4l3-3M14 10l3-3h4M18 4l3 3-3 3M18 14l3 3-3 3",
  jembatan: "M3 17h18M5 17V10M19 17V10M3 10c4 0 5-4 9-4s5 4 9 4M9 17v-4M15 17v-4",
};
export function ikon(nama, ukuran = 18) {
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("width", ukuran); s.setAttribute("height", ukuran);
  s.setAttribute("fill", "none"); s.setAttribute("stroke", "currentColor"); s.setAttribute("stroke-width", "1.75");
  s.setAttribute("stroke-linecap", "round"); s.setAttribute("stroke-linejoin", "round"); s.setAttribute("aria-hidden", "true");
  const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
  p.setAttribute("d", JALUR[nama] || "");
  s.append(p);
  return s;
}

/** Lambang: monogram N dari dua pilar (masuk biru, keluar jingga) yang dihubungkan garis diagonal. */
let nomorLambang = 0;
export function lambang() {
  const n = ++nomorLambang;
  const t = document.createElement("template");
  t.innerHTML = `<svg class="lambang" viewBox="0 0 32 32" aria-hidden="true"><defs><linearGradient id="ld${n}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#14325A"/><stop offset="1" stop-color="#07152A"/></linearGradient><linearGradient id="lg${n}" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#2FC4AE"/><stop offset="1" stop-color="#4C9BFF"/></linearGradient></defs><rect width="32" height="32" rx="9" fill="url(#ld${n})"/><rect x=".5" y=".5" width="31" height="31" rx="8.5" fill="none" stroke="#fff" stroke-opacity=".12"/><path d="M16.4 4.5c-3.2 5.6 3.4 9.4 0 14.6-1.8 2.8-1.2 5.6.3 8.4" fill="none" stroke="#fff" stroke-opacity=".38" stroke-width="1.3" stroke-dasharray="1.4 2.1" stroke-linecap="round"/><path d="M9.6 20.6 12.2 10.4M22.6 11 23.2 22.4M9.6 20.6 23.2 22.4" stroke="#9FC3EC" stroke-opacity=".45" stroke-width="1.2" stroke-linecap="round"/><path d="M9.6 20.6 22.6 11" stroke="url(#lg${n})" stroke-width="2.6" stroke-linecap="round"/><circle cx="12.2" cy="10.4" r="1.7" fill="#DCE9F8"/><circle cx="23.2" cy="22.4" r="1.7" fill="#DCE9F8"/><circle cx="9.6" cy="20.6" r="3.3" fill="#2FC4AE" stroke="#07152A" stroke-width="1.2"/><circle cx="22.6" cy="11" r="3.3" fill="#4C9BFF" stroke="#07152A" stroke-width="1.2"/></svg>`;
  return t.content.firstChild;
}

const MENU = [
  ["ringkasan", "./", "Ringkasan"],
  ["analisis", "analisis.html", "Analisis"],
  ["pajak", "pajak.html", "Pajak"],
  ["panduan", "panduan.html", "Panduan"],
  ["metodologi", "metodologi.html", "Metodologi"],
  ["jelajah", "jelajah.html", "Cek Wallet"],
];

function kepala(halaman) {
  const nav = el("nav", { class: "utama", "aria-label": "Halaman" },
    MENU.map(([id, href, teks]) => el("a", { href, "aria-current": id === halaman ? "page" : null }, teks)));
  const status = el("a", { class: "pil-status", id: "pil-status", href: `${GITHUB}/actions`, rel: "noopener", "data-s": "netral", title: "Status pembaruan data di GitHub Actions" },
    el("span", { class: "titik" }), el("span", { class: "teks" }, "Memeriksa status data"));
  const tombolMenu = el("button", { class: "tombol-ikon tombol-menu", type: "button", "aria-label": "Buka menu", "aria-expanded": "false", "aria-controls": "laci" }, ikon("menu", 20));
  const h = el("header", { class: "kepala-situs", "data-gaya": "gelap" },
    el("div", { class: "wadah" },
      el("a", { class: "merek", href: "./", "aria-label": "Lintas, beranda" }, lambang(), el("span", { class: "nama-merek" }, "Lintas", el("small", {}, "Arus kripto Indonesia"))),
      nav,
      el("div", { class: "kanan-kepala" }, status,
        el("a", { class: "tombol-ikon tombol-github", href: GITHUB, rel: "noopener", "aria-label": "Source code di GitHub" }, ikon("github", 19)),
        tombolMenu)));
  const laci = el("div", { class: "laci", id: "laci", "aria-hidden": "true" },
    el("div", { class: "tirai" }),
    el("div", { class: "panel-laci", role: "dialog", "aria-modal": "true", "aria-label": "Menu" },
      el("button", { class: "tombol-ikon tutup", type: "button", "aria-label": "Tutup menu" }, ikon("tutup", 20)),
      MENU.map(([id, href, teks]) => el("a", { href, "aria-current": id === halaman ? "page" : null }, teks)),
      el("a", { href: GITHUB, rel: "noopener" }, "Source code")));
  const buka = (ya) => {
    laci.classList.toggle("buka", ya);
    laci.setAttribute("aria-hidden", String(!ya));
    tombolMenu.setAttribute("aria-expanded", String(ya));
    document.body.style.overflow = ya ? "hidden" : "";
    if (ya) laci.querySelector(".tutup").focus(); else tombolMenu.focus({ preventScroll: true });
  };
  tombolMenu.addEventListener("click", () => buka(true));
  laci.querySelector(".tirai").addEventListener("click", () => buka(false));
  laci.querySelector(".tutup").addEventListener("click", () => buka(false));
  laci.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => buka(false)));
  addEventListener("keydown", (e) => { if (e.key === "Escape" && laci.classList.contains("buka")) buka(false); });
  return [h, laci];
}

function kaki() {
  const kol = (judul, tautan) => el("div", {}, el("h4", {}, judul), el("ul", {}, tautan.map(([t, h]) => el("li", {}, el("a", { href: h, rel: h.startsWith("http") ? "noopener" : null }, t)))));
  return el("footer", { class: "kaki" },
    el("div", { class: "wadah" },
      el("div", { class: "kisi-kaki" },
        el("div", {}, el("a", { class: "merek", href: "./", "aria-label": "Lintas, beranda" }, lambang(), el("span", { class: "nama-merek" }, "Lintas", el("small", {}, "Arus kripto Indonesia"))),
          el("p", {}, "Alat kajian open-source untuk mendukung analisis Direktorat Jenderal Pajak. Situs ini bukan publikasi resmi pemerintah. Semua datanya berasal dari blockchain publik dan sumber terbuka, tanpa data wajib pajak.")),
        kol("Situs", [["Ringkasan", "./"], ["Analisis", "analisis.html"], ["Potensi pajak", "pajak.html"], ["Panduan dasar", "panduan.html"], ["Metodologi", "metodologi.html"], ["Cek Wallet", "jelajah.html"]]),
        kol("Data", [["Katalog data terbuka", "data.html"], ["Semua unduhan", "./#data"], ["neraca.json", "data/neraca.json"], ["Estimasi tahunan (CSV)", "data/unduh/neraca-tahunan.csv"], ["Arus bulanan (arus.json)", "data/arus.json"], ["Registri label", "data/label/alamat.json"]]),
        kol("Proyek", [["Source code", GITHUB], ["Status pembaruan data", "metodologi.html#pembaruan"], ["Status workflow", `${GITHUB}/actions`], ["Usulkan label wallet", "./#usul-label"], ["Lisensi MIT", `${GITHUB}/blob/main/LICENSE`]])),
      el("div", { class: "bawah-kaki" },
        el("span", {}, "Dirancang dan dikembangkan oleh ", el("b", {}, "Jema"), ", pegawai Direktorat Jenderal Pajak."),
        el("span", {}, "© 2026 Jema · ", el("a", { href: `${GITHUB}/blob/main/LICENSE`, rel: "noopener" }, "Lisensi MIT")))));
}

// ---------------------------------------------------------------------------
// Efek

/** Riak pada tombol. */
function riak(e) {
  const b = e.target.closest(".tombol");
  if (!b || kurangiGerak || b.disabled) return;
  const r = b.getBoundingClientRect();
  const d = Math.max(r.width, r.height);
  const s = el("span", { class: "riak", style: `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px` });
  b.append(s);
  s.addEventListener("animationend", () => s.remove());
}

/** Bagian muncul saat digulir. */
export function pasangUngkap(akar = document) {
  const daftar = akar.querySelectorAll(".ungkap:not(.terlihat)");
  if (kurangiGerak || !("IntersectionObserver" in window)) { daftar.forEach((x) => x.classList.add("terlihat")); return; }
  const io = new IntersectionObserver((ent) => ent.forEach((x) => {
    if (x.isIntersecting) { x.target.classList.add("terlihat"); io.unobserve(x.target); }
  }), { rootMargin: "0px 0px -8% 0px", threshold: 0.06 });
  daftar.forEach((x) => io.observe(x));
}

/** Panggil f sekali saat elemen masuk layar. */
export function saatTerlihat(elemen, f) {
  if (!("IntersectionObserver" in window)) return f();
  const io = new IntersectionObserver((ent) => { if (ent.some((x) => x.isIntersecting)) { io.disconnect(); f(); } }, { threshold: 0.15 });
  io.observe(elemen);
}

/** Hitung naik untuk angka. */
export function hitungNaik(elemen, akhir, format, durasi = 1400) {
  if (kurangiGerak || !Number.isFinite(akhir)) { elemen.textContent = format(akhir); return; }
  const awal = performance.now();
  const dari = Number(elemen.dataset.nilai || 0);
  elemen.dataset.nilai = String(akhir);
  const langkah = (t) => {
    const p = Math.min(1, (t - awal) / durasi);
    const e = 1 - Math.pow(1 - p, 4);
    elemen.textContent = format(dari + (akhir - dari) * e);
    if (p < 1) requestAnimationFrame(langkah);
  };
  requestAnimationFrame(langkah);
}

/** Kontrol segmen dengan penanda geser. */
export function pasangSegmen(segmen, ubah) {
  const ibu = el("span", { class: "ibu", "aria-hidden": "true" });
  segmen.prepend(ibu);
  const tombol = [...segmen.querySelectorAll("button")];
  const letakkan = () => {
    const a = tombol.find((b) => b.getAttribute("aria-pressed") === "true") || tombol[0];
    ibu.style.width = `${a.offsetWidth}px`;
    ibu.style.transform = `translateX(${a.offsetLeft}px)`;
  };
  tombol.forEach((b) => b.addEventListener("click", () => {
    tombol.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    letakkan();
    ubah(b);
  }));
  requestAnimationFrame(letakkan);
  addEventListener("resize", letakkan);
  document.fonts?.ready.then(letakkan);
}

/** Tab dengan garis penanda geser dan navigasi panah. */
export function pasangTab(daftarTab, ubah = () => {}) {
  const garis = el("span", { class: "garis-tab", "aria-hidden": "true" });
  daftarTab.append(garis);
  const tombol = [...daftarTab.querySelectorAll('[role="tab"]')];
  const letakkan = () => {
    const a = tombol.find((b) => b.getAttribute("aria-selected") === "true");
    garis.style.width = `${a.offsetWidth}px`;
    garis.style.transform = `translateX(${a.offsetLeft}px)`;
  };
  const pilih = (b, fokus) => {
    tombol.forEach((x) => {
      const ya = x === b;
      x.setAttribute("aria-selected", String(ya));
      x.tabIndex = ya ? 0 : -1;
      const p = document.getElementById(x.getAttribute("aria-controls"));
      p.hidden = !ya;
      p.classList.toggle("aktif", ya);
    });
    if (fokus) b.focus();
    letakkan();
    ubah(b.id);
  };
  tombol.forEach((b, i) => {
    b.addEventListener("click", () => pilih(b));
    b.addEventListener("keydown", (e) => {
      const j = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : null;
      if (j != null) { e.preventDefault(); pilih(tombol[(j + tombol.length) % tombol.length], true); }
    });
  });
  requestAnimationFrame(letakkan);
  addEventListener("resize", letakkan);
  document.fonts?.ready.then(letakkan);
}

let waktuRoti;
export function roti(teks) {
  let r = document.getElementById("roti");
  if (!r) { r = el("div", { id: "roti", role: "status", "aria-live": "polite" }); document.body.append(r); }
  r.replaceChildren(ikon("centang", 18), el("span", {}, teks));
  requestAnimationFrame(() => r.classList.add("tampil"));
  clearTimeout(waktuRoti);
  waktuRoti = setTimeout(() => r.classList.remove("tampil"), 2200);
}

export async function salin(teks, pesan = "Berhasil disalin") {
  try { await navigator.clipboard.writeText(teks); roti(pesan); }
  catch { roti("Teks gagal disalin. Pilih dan salin secara manual."); }
}

/** Bilah muat tipis di atas halaman. */
export const muat = (() => {
  let b;
  return {
    mulai() { b = el("div", { id: "muat" }, el("i")); document.body.prepend(b); requestAnimationFrame(() => (b.firstChild.style.width = "65%")); },
    selesai() { if (!b) return; b.classList.add("selesai"); setTimeout(() => b?.remove(), 900); },
  };
})();

// ---------------------------------------------------------------------------
// Status alur kerja data (API publik GitHub, tanpa kunci)

function relatif(iso) {
  const d = (Date.now() - Date.parse(iso)) / 1000;
  if (d < 90) return "baru saja";
  if (d < 3600) return `${Math.round(d / 60)} menit lalu`;
  if (d < 86400) return `${Math.round(d / 3600)} jam lalu`;
  return `${Math.round(d / 86400)} hari lalu`;
}

export async function statusData(cadanganIso) {
  const pil = document.getElementById("pil-status");
  const atur = (s, teks) => { pil.dataset.s = s; pil.querySelector(".teks").textContent = teks; pil.title = teks; };
  try {
    const r = await fetch(`https://api.github.com/repos/${REPO}/actions/workflows/data.yml/runs?per_page=1`, { headers: { Accept: "application/vnd.github+json" } });
    if (!r.ok) throw new Error(r.status);
    const jalan = (await r.json()).workflow_runs?.[0];
    if (!jalan) throw new Error("kosong");
    if (jalan.status !== "completed") { atur("berjalan", `Pembaruan data sedang berjalan sejak ${relatif(jalan.run_started_at || jalan.created_at)}`); return { berjalan: true, jalan }; }
    if (jalan.conclusion === "success") { atur("segar", `Diperbarui ${relatif(jalan.updated_at)}`); return { berjalan: false, jalan }; }
    atur("gagal", "Pembaruan data terakhir gagal"); return { berjalan: false, jalan };
  } catch {
    if (cadanganIso) atur("segar", `Diperbarui ${relatif(cadanganIso)}`); else atur("netral", "Status data tidak tersedia");
    return { berjalan: false };
  }
}

// ---------------------------------------------------------------------------

export function pasang({ halaman }) {
  requestAnimationFrame(() => pasangMuncul());
  const kepalaKecil = document.querySelector(".pahlawan.kecil");
  if (kepalaKecil) latarJaringan(kepalaKecil);
  import("./singkatan.js").then((m) => { m.pasangSingkatan(); setTimeout(() => m.pasangSingkatan(), 2500); setTimeout(() => m.pasangSingkatan(), 7000); }).catch(() => {});
  const [h, laci] = kepala(halaman);
  document.body.prepend(h, laci);
  document.body.append(kaki());
  const keAtas = el("button", { id: "ke-atas", type: "button", "aria-label": "Kembali ke atas" }, ikon("atas", 20));
  keAtas.addEventListener("click", () => scrollTo({ top: 0, behavior: kurangiGerak ? "auto" : "smooth" }));
  document.body.append(keAtas);
  let tunda = false;
  const gulir = () => {
    tunda = false;
    const y = scrollY;
    h.classList.toggle("tergulir", y > 24);
    keAtas.classList.toggle("tampil", y > 900);
  };
  addEventListener("scroll", () => { if (!tunda) { tunda = true; requestAnimationFrame(gulir); } }, { passive: true });
  gulir();
  document.addEventListener("pointerdown", riak);
  // urutan masuk pahlawan
  const p = document.querySelector(".pahlawan");
  if (p) { p.classList.add("siap"); requestAnimationFrame(() => requestAnimationFrame(() => p.classList.add("jalan"))); }
  pasangUngkap();
  if (halaman !== "ringkasan") statusData();
  // Formulir usulan label wallet: dimuat hanya ketika dibutuhkan.
  const bukaUsul = (opsi = {}) => import("./usul.js").then((m) => m.buka(opsi));
  document.addEventListener("click", (e) => {
    const t = e.target.closest('[data-usul-label], a[href$="#usul-label"]');
    if (!t) return;
    // Tautan dari halaman lain menuju Ringkasan dibiarkan berpindah halaman; Ringkasan membukanya lewat hash.
    if (!t.hasAttribute("data-usul-label") && halaman !== "ringkasan") return;
    e.preventDefault();
    history.replaceState(null, "", "#usul-label");
    bukaUsul({ entitas: t.dataset.entitas || "" });
  });
  if (location.hash === "#usul-label") bukaUsul();
  // Tautan ke berkas data dibuka di penampil Data terbuka; unduhan (atribut download) dan tautan "mentah" tetap langsung.
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[href]");
    if (!a || a.hasAttribute("download") || a.dataset.mentah != null || a.target === "_blank" || e.metaKey || e.ctrlKey) return;
    const m = a.getAttribute("href").match(/^(?:\.\/)?data\/([a-z0-9\-/]+\.(?:json|csv))$/i);
    if (!m || /label\/alamat\.json|harga\//.test(m[1])) return;
    e.preventDefault();
    location.href = `data.html?berkas=${encodeURIComponent(m[1])}`;
  });
}

// ---------------------------------------------------------------------------
// Kemunculan bertahap untuk kisi kartu saat pertama kali terlihat

export function pasangMuncul(selektor = ".kisi-ikon > li, .kartu-guna > li, .tiga-sifat > li, .kisi-mitos > li, .tingkat-yakin > li, .banding-definisi > li, .bidang > li, .dua-catatan > div, .kisi-konsep > li, .porsi-simpan > div") {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
  const el2 = [...document.querySelectorAll(selektor)];
  const io = new IntersectionObserver((entri) => {
    for (const e of entri) if (e.isIntersecting) { e.target.classList.add("muncul"); io.unobserve(e.target); }
  }, { rootMargin: "0px 0px -8% 0px" });
  el2.forEach((x) => {
    const r = x.getBoundingClientRect();
    if (r.top < innerHeight) return; // yang sudah terlihat saat halaman dibuka tidak dianimasikan
    const urut = [...x.parentElement.children].indexOf(x);
    x.style.setProperty("--tunda", `${Math.min(urut, 8) * 60}ms`);
    x.classList.add("siap-muncul");
    io.observe(x);
  });
}

// Latar jaringan di kepala halaman: simpul yang bergeser pelan dan paket yang berpindah antarsimpul.
// Selaras dengan lambang (simpul teal dan biru yang terhubung melintasi batas).
export function latarJaringan(wadah) {
  if (!wadah || wadah.querySelector(".jaring-latar")) return;
  const kanvas = document.createElement("canvas");
  kanvas.className = "jaring-latar";
  kanvas.setAttribute("aria-hidden", "true");
  wadah.prepend(kanvas);
  const ctx = kanvas.getContext("2d");
  const diam = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let W = 0, H = 0, simpul = [], paket = [], jalan = true;
  const acak = (a, b) => a + Math.random() * (b - a);
  const ukur = () => {
    const r = wadah.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
    W = r.width; H = r.height; kanvas.width = W * d; kanvas.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
    const n = Math.round(Math.min(70, Math.max(24, (W * H) / 16000)));
    simpul = Array.from({ length: n }, () => ({ x: acak(W * 0.35, W), y: acak(0, H), vx: acak(-0.12, 0.12), vy: acak(-0.08, 0.08), r: acak(1.2, 2.6), t: Math.random() < 0.5 ? 0 : 1 }));
  };
  const BATAS = 150;
  const gambar = () => {
    ctx.clearRect(0, 0, W, H);
    for (const s of simpul) {
      if (!diam) { s.x += s.vx; s.y += s.vy; if (s.x < W * 0.3 || s.x > W) s.vx *= -1; if (s.y < 0 || s.y > H) s.vy *= -1; }
    }
    for (let i = 0; i < simpul.length; i++) for (let j = i + 1; j < simpul.length; j++) {
      const a = simpul[i], b = simpul[j], d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d < BATAS) { ctx.strokeStyle = `rgba(143,194,255,${0.16 * (1 - d / BATAS)})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
    }
    for (const s of simpul) { ctx.fillStyle = s.t ? "rgba(76,155,255,.75)" : "rgba(47,196,174,.75)"; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill(); }
    if (!diam) {
      if (paket.length < 6 && Math.random() < 0.04) {
        const a = simpul[Math.floor(Math.random() * simpul.length)];
        const b = simpul.filter((x) => x !== a && Math.hypot(a.x - x.x, a.y - x.y) < BATAS).sort(() => Math.random() - 0.5)[0];
        if (b) paket.push({ a, b, t: 0 });
      }
      paket = paket.filter((p) => (p.t += 0.012) < 1);
      for (const p of paket) {
        const x = p.a.x + (p.b.x - p.a.x) * p.t, y = p.a.y + (p.b.y - p.a.y) * p.t;
        ctx.fillStyle = "rgba(255,255,255,.9)"; ctx.beginPath(); ctx.arc(x, y, 1.8, 0, Math.PI * 2); ctx.fill();
      }
    }
  };
  const putar = () => { if (jalan && !document.hidden) gambar(); if (!diam) requestAnimationFrame(putar); };
  ukur(); gambar();
  new ResizeObserver(() => { ukur(); gambar(); }).observe(wadah);
  new IntersectionObserver(([e]) => { jalan = e.isIntersecting; }).observe(wadah);
  if (!diam) requestAnimationFrame(putar);
}
