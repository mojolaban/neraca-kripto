// Kerangka antarmuka bersama: kepala, menu samping seluler, kaki, efek, dan status jalan data.
// Dipanggil sekali per halaman: pasang({ halaman: "ringkasan" | "analisis" | "pajak" | "tindak" | "panduan" | "metodologi" | "jelajah" }).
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
// Lambang Rasi: rasi Gubuk Penceng (Crux, Bintang Pari), penunjuk arah selatan
// bagi pelaut dan petani Nusantara. Empat bintang dihubungkan dua garis silang;
// Gacrux di puncak berwarna emas.
const bintang4 = (x, y, r) => `M${x} ${y - r}C${x + r * 0.16} ${y - r * 0.16} ${x + r * 0.16} ${y - r * 0.16} ${x + r} ${y}C${x + r * 0.16} ${y + r * 0.16} ${x + r * 0.16} ${y + r * 0.16} ${x} ${y + r}C${x - r * 0.16} ${y + r * 0.16} ${x - r * 0.16} ${y + r * 0.16} ${x - r} ${y}C${x - r * 0.16} ${y - r * 0.16} ${x - r * 0.16} ${y - r * 0.16} ${x} ${y - r}Z`;
export function lambang() {
  const t = document.createElement("template");
  t.innerHTML = `<svg class="lambang" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#0B1B2E"/><rect x=".5" y=".5" width="31" height="31" rx="7.5" fill="none" stroke="#fff" stroke-opacity=".14"/><path d="M16.6 6.4 14.8 25.4M7.6 15.4 24.4 13.4" stroke="#fff" stroke-opacity=".32" stroke-width="1"/><path d="${bintang4(16.6, 5.8, 3.4)}" fill="#F1C96B"/><path d="${bintang4(14.8, 26, 3.6)}" fill="#fff"/><path d="${bintang4(7.4, 15.4, 2.8)}" fill="#fff"/><path d="${bintang4(24.6, 13.4, 2.4)}" fill="#fff"/><circle cx="21" cy="20.4" r="1" fill="#fff" fill-opacity=".8"/></svg>`;
  return t.content.firstChild;
}
/** Tanda kata "rasi": titik huruf i diganti bintang emas. */
export function tandaKata() {
  const t = document.createElement("template");
  t.innerHTML = `<span class="nama-merek" aria-hidden="true">ras<span class="i-bintang">ı<svg viewBox="-1 -1 2 2"><path d="${bintang4(0, 0, 1)}"/></svg></span></span>`;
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

// Menu Tindak lanjut tidak tampil secara bawaan. Ia muncul di peramban yang sudah membukanya:
// lima kali klik lambang Rasi di kaki halaman Pajak. Ini penyamaran antarmuka, bukan pengaman akses.
const KUNCI_TL = "rasi-tl";
const MENU_TL = ["tindak", "tindak-lanjut.html", "Tindak lanjut"];
const tlTerbuka = () => { try { return localStorage.getItem(KUNCI_TL) === "1"; } catch { return false; } };
const menu = () => (tlTerbuka() ? [...MENU.slice(0, 3), MENU_TL, ...MENU.slice(3)] : MENU);

function pasangPintu(h, laci, kakiEl) {
  const merek = kakiEl.querySelector(".merek");
  if (!merek) return;
  let hitung = 0, tunda;
  merek.addEventListener("click", (e) => {
    e.preventDefault();
    hitung++;
    clearTimeout(tunda);
    if (hitung >= 5) {
      hitung = 0;
      const buka = !tlTerbuka();
      try { buka ? localStorage.setItem(KUNCI_TL, "1") : localStorage.removeItem(KUNCI_TL); } catch { return; }
      for (const w of [h.querySelector("nav.utama"), laci.querySelector(".panel-laci")]) {
        w.querySelector('a[href="tindak-lanjut.html"]')?.remove();
        if (buka) w.querySelector('a[href="pajak.html"]').after(el("a", { href: MENU_TL[1], class: "menu-baru" }, MENU_TL[2]));
      }
      document.querySelector(".kabar-pintu")?.remove();
      const kabar = el("div", { class: "kabar-pintu", role: "status" }, buka ? "Menu Tindak lanjut dibuka di peramban ini." : "Menu Tindak lanjut disembunyikan lagi.");
      document.body.append(kabar);
      setTimeout(() => kabar.remove(), 4200);
      return;
    }
    tunda = setTimeout(() => { const n = hitung; hitung = 0; if (n === 1) location.href = merek.getAttribute("href"); }, 650);
  });
}

const KUNCI_PG = "rasi-pg";
/** Halaman Tindak lanjut: lima klik pada lambang di kaki halaman membuka atau menutup rekap kunjungan. */
function pasangPintuPengunjung(kakiEl) {
  const merek = kakiEl.querySelector(".merek");
  if (!merek) return;
  const terbuka = () => { try { return sessionStorage.getItem(KUNCI_PG) === "1"; } catch { return false; } };
  const kabari = (buka) => dispatchEvent(new CustomEvent("rasi:pengunjung", { detail: { buka, gulir: buka } }));
  let hitung = 0, tunda;
  merek.addEventListener("click", (e) => {
    e.preventDefault();
    hitung++;
    clearTimeout(tunda);
    if (hitung >= 5) {
      hitung = 0;
      const buka = !terbuka();
      try { buka ? sessionStorage.setItem(KUNCI_PG, "1") : sessionStorage.removeItem(KUNCI_PG); } catch { /* abaikan */ }
      kabari(buka);
      return;
    }
    tunda = setTimeout(() => { const n = hitung; hitung = 0; if (n === 1) location.href = merek.getAttribute("href"); }, 650);
  });
}

function kepala(halaman) {
  const nav = el("nav", { class: "utama", "aria-label": "Halaman" },
    menu().map(([id, href, teks]) => el("a", { href, "aria-current": id === halaman ? "page" : null }, teks)));
  const status = el("a", { class: "pil-status", id: "pil-status", href: "audit.html", "data-s": "netral", title: "Audit pembaruan data: sumber, hasil, dan implikasinya" },
    el("span", { class: "titik" }), el("span", { class: "teks" }, "Memeriksa status data"));
  const tombolMenu = el("button", { class: "tombol-ikon tombol-menu", type: "button", "aria-label": "Buka menu", "aria-expanded": "false", "aria-controls": "laci" }, ikon("menu", 20));
  const h = el("header", { class: "kepala-situs", "data-gaya": "gelap" },
    el("div", { class: "wadah" },
      el("a", { class: "merek", href: "./", "aria-label": "Rasi, beranda" }, lambang(), tandaKata()),
      nav,
      el("div", { class: "kanan-kepala" }, status,
        el("a", { class: "tombol-ikon tombol-github", href: GITHUB, rel: "noopener", "aria-label": "Source code di GitHub" }, ikon("github", 19)),
        tombolMenu)));
  const laci = el("div", { class: "laci", id: "laci", "aria-hidden": "true" },
    el("div", { class: "tirai" }),
    el("div", { class: "panel-laci", role: "dialog", "aria-modal": "true", "aria-label": "Menu" },
      el("button", { class: "tombol-ikon tutup", type: "button", "aria-label": "Tutup menu" }, ikon("tutup", 20)),
      menu().map(([id, href, teks]) => el("a", { href, "aria-current": id === halaman ? "page" : null }, teks)),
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
        el("div", {}, el("a", { class: "merek", href: "./", "aria-label": "Rasi, beranda" }, lambang(), tandaKata()),
          el("p", { class: "kepanjangan", lang: "id" }, el("b", {}, "R"), "antai ", el("b", {}, "A"), "nalisis ", el("b", {}, "S"), "irkulasi Aset Kripto ", el("b", {}, "I"), "ndonesia"),
          el("p", {}, "Alat kajian open-source untuk mendukung analisis Direktorat Jenderal Pajak. Situs ini bukan publikasi resmi pemerintah. Semua datanya berasal dari blockchain publik dan sumber terbuka, tanpa data wajib pajak.")),
        kol("Situs", [["Ringkasan", "./"], ["Analisis", "analisis.html"], ["Potensi pajak", "pajak.html"], ["Panduan dasar", "panduan.html"], ["Metodologi", "metodologi.html"], ["Cek Wallet", "jelajah.html"]]),
        kol("Data", [["Katalog data terbuka", "data.html"], ["Audit pembaruan data", "audit.html"], ["Semua unduhan", "./#data"], ["neraca.json", "data/neraca.json"], ["Estimasi tahunan (CSV)", "data/unduh/neraca-tahunan.csv"], ["Arus bulanan (arus.json)", "data/arus.json"], ["Registri label", "data/label/alamat.json"]]),
        kol("Proyek", [["Source code", GITHUB], ["Jadwal pembaruan", "metodologi.html#pembaruan"], ["Status workflow", `${GITHUB}/actions`], ["Usulkan label wallet", "./#usul-label"], ["Lisensi MIT", `${GITHUB}/blob/main/LICENSE`]])),
      el("div", { class: "bawah-kaki" },
        el("span", {}, "Data dari blockchain publik dan sumber terbuka."),
        el("span", { class: "hak-cipta" }, "© 2026 Yayan Puji R. · ", el("a", { href: `${GITHUB}/blob/main/LICENSE`, rel: "noopener" }, "MIT")))));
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

/**
 * Penghitung pengunjung GoatCounter: tanpa cookie dan tanpa alamat IP. Hanya dimuat bila kode situs sudah diisi
 * di konfigurasi/pengunjung.json, dan tidak dimuat di localhost maupun di browser pengelola (menu Tindak lanjut terbuka).
 */
function pasangPenghitung() {
  if (tlTerbuka() || location.protocol === "file:") return;
  fetch("data/konfigurasi/pengunjung.json").then((r) => (r.ok ? r.json() : null)).then((k) => {
    if (!k?.kode || !/^[a-z0-9-]+$/.test(k.kode) || (k.abaikan_host || []).includes(location.hostname)) return;
    document.head.append(el("script", { async: true, "data-goatcounter": `https://${k.kode}.goatcounter.com/count`, src: "https://gc.zgo.at/count.js" }));
  }).catch(() => {});
}

/**
 * Peraga tanpa kanvas yang lebih tinggi dari layar diperkecil sedikit (CSS zoom, paling kecil 0,8)
 * supaya seluruh isinya terlihat tanpa menggulir. Peraga berkanvas mengatur tingginya sendiri.
 */
function pasangPasLayar() {
  // Layar penuh: isi peraga diperbesar (paling besar 1,5×) atau diperkecil (paling kecil 0,7×) sampai
  // tingginya mengisi layar, supaya peraga yang pendek tidak hanya memakai separuh atas layar.
  const pasPenuh = (f) => {
    const atas = f.querySelector(":scope > .peraga-atas");
    const z = Number(f.style.getPropertyValue("--pp")) || 1;
    let isi = 0;
    for (const c of f.children) if (c !== atas && !c.classList.contains("peraga-penuh")) isi += c.getBoundingClientRect().height + 8;
    const alami = isi / z;
    const ruang = innerHeight - (atas?.getBoundingClientRect().height || 0) - 56;
    if (!(alami > 40)) return;
    const baru = Math.max(0.7, Math.min(1.5, ruang / alami));
    if (Math.abs(baru - z) < 0.03) return;
    f.style.setProperty("--pp", baru.toFixed(3)); f.classList.add("penuh-pas");
    dispatchEvent(new Event("resize"));
  };
  const ukur = () => {
    const desktop = innerWidth >= 900;
    for (const f of document.querySelectorAll("figure.peraga, .peraga")) {
      const dlmPenuh = f.classList.contains("layar-penuh") || document.fullscreenElement === f;
      if (dlmPenuh && desktop) { f.style.removeProperty("--pas"); f.classList.remove("pas-layar"); pasPenuh(f); continue; }
      if (f.classList.contains("penuh-pas")) { f.style.removeProperty("--pp"); f.classList.remove("penuh-pas"); }
      if (f.querySelector("canvas") || dlmPenuh) { f.style.removeProperty("--pas"); f.classList.remove("pas-layar"); continue; }
      const z = Number(f.style.getPropertyValue("--pas")) || 1;
      const alami = f.getBoundingClientRect().height / z;
      const ruang = innerHeight - 92;
      const baru = desktop && alami > ruang ? Math.max(0.8, ruang / alami) : 1;
      if (Math.abs(baru - z) < 0.02) continue;
      if (baru === 1) { f.style.removeProperty("--pas"); f.classList.remove("pas-layar"); }
      else { f.style.setProperty("--pas", baru.toFixed(3)); f.classList.add("pas-layar"); }
    }
  };
  let t;
  const jadwal = () => { clearTimeout(t); t = setTimeout(ukur, 250); };
  addEventListener("resize", jadwal);
  document.addEventListener("fullscreenchange", () => { jadwal(); setTimeout(ukur, 900); });
  document.addEventListener("click", (e) => { if (e.target.closest?.(".peraga-penuh")) { setTimeout(ukur, 450); setTimeout(ukur, 1200); } });
  setTimeout(ukur, 1500); setTimeout(ukur, 4000);
  document.addEventListener("click", (e) => { if (e.target.closest?.(".peraga")) jadwal(); });
}

/** Semua figura animasi mendapat tombol layar penuh, termasuk yang digambar tanpa bingkai peraga. */
function pasangPenuhSemua() {
  const PILIH = "figure.peraga, .fig-penuh";
  let tunda = 0;
  const periksa = () => {
    tunda = 0;
    const daftar = [...document.querySelectorAll(PILIH)].filter((f) => !f.dataset.penuhSiap && f.childElementCount);
    if (!daftar.length) return;
    import("./peraga-mesin.js").then((m) => daftar.forEach((f) => { try { m.tambahPenuh(f); } catch (e) { console.error(e); } })).catch(() => {});
  };
  new MutationObserver(() => { if (!tunda) tunda = setTimeout(periksa, 400); }).observe(document.body, { childList: true, subtree: true });
  setTimeout(periksa, 800);
}

export function pasang({ halaman }) {
  pasangPenghitung();
  pasangPenuhSemua();
  import("./hidup-grafik.js").then((m) => m.pasangHidupGrafik()).catch(() => {});
  requestAnimationFrame(() => pasangMuncul());
  document.querySelectorAll(".pahlawan").forEach(latarBintang);
  import("./singkatan.js").then((m) => { m.pasangSingkatan(); setTimeout(() => m.pasangSingkatan(), 2500); setTimeout(() => m.pasangSingkatan(), 7000); }).catch(() => {});
  import("./istilah.js").then((m) => { m.pasangIstilah(); setTimeout(() => m.pasangIstilah(), 2600); setTimeout(() => m.pasangIstilah(), 7200); }).catch(() => {});
  const [h, laci] = kepala(halaman);
  document.body.prepend(h, laci);
  const kakiEl = kaki();
  document.body.append(kakiEl);
  if (halaman === "pajak") pasangPintu(h, laci, kakiEl);
  if (halaman === "tindak") pasangPintuPengunjung(kakiEl);
  const keAtas = el("button", { id: "ke-atas", type: "button", "aria-label": "Kembali ke atas" }, ikon("atas", 20));
  keAtas.addEventListener("click", () => scrollTo({ top: 0, behavior: kurangiGerak ? "auto" : "smooth" }));
  document.body.append(keAtas);
  // bilah kemajuan baca di bawah kepala situs, hanya untuk halaman panjang
  const kemajuan = el("div", { class: "kemajuan-baca", "aria-hidden": "true" }, el("i"));
  h.append(kemajuan);
  let tunda = false, yLalu = 0, waktuDiam = 0;
  const gulir = () => {
    tunda = false;
    const y = scrollY;
    h.classList.toggle("tergulir", y > 24);
    // Tombol ke atas muncul saat pembaca menggulir naik atau berhenti sejenak, supaya tidak menutupi
    // teks di sisi kanan selama membaca ke bawah.
    const naik = y < yLalu - 4;
    yLalu = y;
    keAtas.classList.toggle("tampil", y > 900 && (naik || keAtas.matches(":hover")));
    clearTimeout(waktuDiam);
    if (y > 900) waktuDiam = setTimeout(() => keAtas.classList.add("tampil"), 1400);
    const tinggi = document.documentElement.scrollHeight - innerHeight;
    const panjang = tinggi > innerHeight * 2.5;
    kemajuan.classList.toggle("tampil", panjang && y > 24);
    if (panjang) kemajuan.firstChild.style.transform = `scaleX(${Math.min(1, y / tinggi).toFixed(4)})`;
  };
  addEventListener("scroll", () => { if (!tunda) { tunda = true; requestAnimationFrame(gulir); } }, { passive: true });
  gulir();
  document.addEventListener("pointerdown", riak);
  // urutan masuk bagian pembuka
  const p = document.querySelector(".pahlawan");
  if (p) { p.classList.add("siap"); requestAnimationFrame(() => requestAnimationFrame(() => p.classList.add("jalan"))); }
  pasangUngkap();
  pasangPasLayar();
  pasangLompat(halaman);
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
  else jagaJangkar();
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
/**
 * Latar hero: peta langit. Garis lintang dan bujur langit seperti planisfer,
 * bintang kecil yang berkelip pelan, dan beberapa bintang terang. Statis bila
 * pengguna memilih mengurangi gerakan.
 */
export function latarBintang(wadah) {
  if (!wadah || wadah.querySelector(".langit-latar")) return;
  const kanvas = document.createElement("canvas");
  kanvas.className = "langit-latar";
  kanvas.setAttribute("aria-hidden", "true");
  wadah.prepend(kanvas);
  const ctx = kanvas.getContext("2d");
  const diam = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let W = 0, H = 0, bintang = [], terang = [], jalan = true, akhir = 0;
  const prng = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const ukur = () => {
    const r = wadah.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
    W = r.width; H = r.height; kanvas.width = W * d; kanvas.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
    const acak = prng(20201206);
    const n = Math.round(Math.min(260, (W * H) / 4200));
    bintang = Array.from({ length: n }, () => {
      const x = acak() * W, y = acak() * H;
      const redup = x < W * 0.45 ? 0.45 : 1;
      return { x, y, r: 0.35 + acak() ** 3 * 1.1, a: (0.18 + acak() * 0.6) * redup, k: acak() < 0.18 ? 0.6 + acak() * 1.4 : 0, f: acak() * 6.28, emas: acak() < 0.07 };
    });
    terang = Array.from({ length: W > 900 ? 6 : 3 }, () => ({ x: W * (0.52 + acak() * 0.46), y: H * (0.08 + acak() * 0.8), r: 2.2 + acak() * 2.2, f: acak() * 6.28 }));
  };
  const kilau = (x, y, r, a) => {
    ctx.globalAlpha = a; ctx.fillStyle = "#fff"; ctx.beginPath();
    ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.quadraticCurveTo(x, y, x, y + r); ctx.quadraticCurveTo(x, y, x - r, y); ctx.quadraticCurveTo(x, y, x, y - r); ctx.fill();
    ctx.globalAlpha = a * 0.25; ctx.beginPath(); ctx.arc(x, y, r * 0.9, 0, Math.PI * 2); ctx.fill();
  };
  const gambar = (t) => {
    ctx.clearRect(0, 0, W, H);
    // planisfer: kutub di bawah kanan, lingkar lintang dan garis bujur
    const kx = W * 0.74, ky = H * 1.75, R = Math.max(W, H);
    ctx.lineWidth = 1; ctx.strokeStyle = "rgba(190,210,235,.07)";
    for (let i = 1; i <= 6; i++) { ctx.beginPath(); ctx.arc(kx, ky, R * (0.55 + i * 0.16), Math.PI * 1.05, Math.PI * 1.95); ctx.stroke(); }
    for (let i = 0; i <= 12; i++) { const s = Math.PI * (1.08 + i * 0.07); ctx.beginPath(); ctx.moveTo(kx + Math.cos(s) * R * 0.6, ky + Math.sin(s) * R * 0.6); ctx.lineTo(kx + Math.cos(s) * R * 1.6, ky + Math.sin(s) * R * 1.6); ctx.stroke(); }
    // skala derajat di satu lingkar
    const rs = R * 1.03; ctx.strokeStyle = "rgba(241,201,107,.22)";
    for (let i = 0; i <= 90; i++) { const s = Math.PI * (1.1 + i * 0.0088), p = i % 5 === 0 ? 7 : 3.5; ctx.beginPath(); ctx.moveTo(kx + Math.cos(s) * rs, ky + Math.sin(s) * rs); ctx.lineTo(kx + Math.cos(s) * (rs + p), ky + Math.sin(s) * (rs + p)); ctx.stroke(); }
    for (const b of bintang) {
      const a = b.k && !diam ? b.a * (0.55 + 0.45 * Math.sin(t * b.k + b.f)) : b.a;
      ctx.globalAlpha = a; ctx.fillStyle = b.emas ? "#F1C96B" : "#DCE7F5";
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
    }
    for (const b of terang) kilau(b.x, b.y, b.r * (diam ? 1 : 0.85 + 0.15 * Math.sin(t * 0.7 + b.f)), 0.55);
    ctx.globalAlpha = 1;
  };
  const putar = (ms) => {
    if (jalan && !document.hidden && ms - akhir > 60) { akhir = ms; gambar(ms / 1000); }
    requestAnimationFrame(putar);
  };
  ukur(); gambar(0);
  new ResizeObserver(() => { ukur(); gambar(performance.now() / 1000); }).observe(wadah);
  new IntersectionObserver(([e]) => { jalan = e.isIntersecting; }).observe(wadah);
  if (!diam) requestAnimationFrame(putar);
}

/**
 * Tautan ke #bagian dari halaman lain: peramban menggulir ke sasaran sebelum grafik dan
 * tabel di atasnya selesai dimuat, lalu isi yang tumbuh mendorong sasaran ke bawah sehingga
 * pembaca mendarat di bagian lain. Selama beberapa detik pertama, selama pembaca belum
 * menggulir sendiri, sasaran dikembalikan ke atas layar setiap kali tinggi halaman berubah.
 */
export function jagaJangkar(batasMs = 6000) {
  const id = decodeURIComponent(location.hash.slice(1));
  if (!id) return;
  const sasaran = () => document.getElementById(id);
  let selesai = false;
  const henti = () => { selesai = true; ro.disconnect(); ["wheel", "touchstart", "keydown", "mousedown"].forEach((e) => removeEventListener(e, henti)); };
  ["wheel", "touchstart", "keydown", "mousedown"].forEach((e) => addEventListener(e, henti, { passive: true }));
  let jadwal = 0;
  const luruskan = () => {
    if (selesai) return;
    cancelAnimationFrame(jadwal);
    jadwal = requestAnimationFrame(() => {
      const t = sasaran();
      if (!t) return;
      const atas = t.getBoundingClientRect().top;
      if (Math.abs(atas - 84) > 6) window.scrollTo({ top: scrollY + atas - 84, behavior: "instant" });
    });
  };
  const ro = new ResizeObserver(luruskan);
  ro.observe(document.body);
  luruskan();
  setTimeout(henti, batasMs);
}

// Navigasi lompat antarbagian untuk halaman panjang yang tidak punya daftar isi samping.
const LOMPAT = {
  ringkasan: [["estimasi", "Estimasi"], ["bagian-asal", "Asal-usul angka"], ["bagian-lawan", "Counterparty"], ["bagian-cakupan", "Kelengkapan data"], ["bagian-banding", "Angka resmi"], ["bagian-asumsi", "Asumsi"], ["data", "Unduh"]],
  analisis: [["jaringan", "Hubungan antarpihak"], ["yurisdiksi", "Negara"], ["periode", "Antarperiode"], ["aset", "Jenis aset"], ["risiko", "Alamat berisiko"], ["tren", "Minat pencarian"]],
};
function pasangLompat(halaman) {
  const daftar = LOMPAT[halaman];
  const pahlawan = document.querySelector(".pahlawan");
  if (!daftar || !pahlawan || document.querySelector(".tl-subnav")) return;
  const tautan = daftar.map(([id, nama], i) => el("a", { href: `#${id}`, "data-ke": id }, el("i", {}, String(i + 1)), nama));
  const nav = el("nav", { class: "tl-subnav lompat", "aria-label": "Bagian halaman" }, el("div", { class: "wadah" }, ...tautan));
  const bilah = document.querySelector(".bilah-saring");
  // Kartu ringkasan (.strip) sengaja naik menumpuk ke bagian pahlawan; navigasi diletakkan sesudahnya
  // agar tidak menutupi angka di kartu itu.
  const strip = document.querySelector(".strip");
  if (bilah) { nav.classList.add("dalam-bilah"); bilah.append(nav); }
  else if (strip && strip.previousElementSibling === pahlawan) strip.after(nav);
  else pahlawan.after(nav);
  const segarkan = () => tautan.forEach((a) => { const s = document.getElementById(a.dataset.ke); a.hidden = !s || s.hidden; });
  segarkan(); setTimeout(segarkan, 2500); setTimeout(segarkan, 6000);
  if (!("IntersectionObserver" in window)) return;
  const io = new IntersectionObserver((ent) => {
    for (const e of ent) if (e.isIntersecting) tautan.forEach((a) => a.classList.toggle("aktif", a.dataset.ke === e.target.id));
  }, { rootMargin: "-35% 0px -60% 0px" });
  daftar.forEach(([id]) => { const s = document.getElementById(id); if (s) io.observe(s); });
}
