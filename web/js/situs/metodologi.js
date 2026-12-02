// Halaman metodologi: daftar isi aktif, kemajuan membaca, salin rumus.
import { pasang, ikon, salin } from "./antarmuka.js";

pasang({ halaman: "metodologi" });
document.querySelectorAll("[data-ikon]").forEach((s) => s.prepend(ikon(s.dataset.ikon, 16)));

// salin rumus
document.querySelectorAll(".rumus").forEach((r) => {
  const teks = r.textContent;
  const b = document.createElement("button");
  b.type = "button"; b.className = "salin-rumus"; b.textContent = "Salin";
  b.addEventListener("click", () => salin(teks, "Rumus disalin"));
  r.append(b);
});

// daftar isi aktif
const tautan = [...document.querySelectorAll("nav.daftar-isi a")];
const bagian = tautan.map((a) => document.querySelector(a.getAttribute("href")));
const tandai = (id) => tautan.forEach((a) => a.classList.toggle("aktif", a.getAttribute("href") === `#${id}`));
if ("IntersectionObserver" in window) {
  const terlihat = new Map();
  const io = new IntersectionObserver((ent) => {
    ent.forEach((e) => terlihat.set(e.target.id, e.isIntersecting));
    const pertama = bagian.find((b) => terlihat.get(b.id));
    if (pertama) tandai(pertama.id);
  }, { rootMargin: "-90px 0px -55% 0px" });
  bagian.forEach((b) => io.observe(b));
}

// kemajuan membaca
const prosa = document.querySelector(".prosa");
const pita = document.getElementById("kemajuan-baca");
let tunda = false;
const perbarui = () => {
  tunda = false;
  const r = prosa.getBoundingClientRect();
  const p = Math.min(1, Math.max(0, (innerHeight * 0.3 - r.top) / (r.height - innerHeight * 0.5)));
  pita.style.width = `${p * 100}%`;
};
addEventListener("scroll", () => { if (!tunda) { tunda = true; requestAnimationFrame(perbarui); } }, { passive: true });
perbarui();
