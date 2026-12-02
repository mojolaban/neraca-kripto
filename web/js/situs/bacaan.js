// Perilaku bersama halaman bacaan panjang (Metodologi, Pajak, Panduan):
// daftar isi yang mengikuti posisi gulir, bilah kemajuan membaca, dan tombol salin rumus.
import { salin } from "./antarmuka.js";

export function pasangBacaan() {
  document.querySelectorAll(".rumus").forEach((r) => {
    const teks = r.textContent;
    const b = document.createElement("button");
    b.type = "button"; b.className = "salin-rumus"; b.textContent = "Salin";
    b.addEventListener("click", () => salin(teks, "Rumus berhasil disalin"));
    r.append(b);
  });

  const tautan = [...document.querySelectorAll("nav.daftar-isi a")];
  const bagian = tautan.map((a) => document.querySelector(a.getAttribute("href"))).filter(Boolean);
  const tandai = (id) => tautan.forEach((a) => a.classList.toggle("aktif", a.getAttribute("href") === `#${id}`));
  if ("IntersectionObserver" in window && bagian.length) {
    const terlihat = new Map();
    const io = new IntersectionObserver((ent) => {
      ent.forEach((e) => terlihat.set(e.target.id, e.isIntersecting));
      const pertama = bagian.find((b) => terlihat.get(b.id));
      if (pertama) tandai(pertama.id);
    }, { rootMargin: "-90px 0px -55% 0px" });
    bagian.forEach((b) => io.observe(b));
  }

  const prosa = document.querySelector(".prosa");
  const pita = document.getElementById("kemajuan-baca");
  if (!prosa || !pita) return;
  let tunda = false;
  const perbarui = () => {
    tunda = false;
    const r = prosa.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, (innerHeight * 0.3 - r.top) / (r.height - innerHeight * 0.5)));
    pita.style.width = `${p * 100}%`;
  };
  addEventListener("scroll", () => { if (!tunda) { tunda = true; requestAnimationFrame(perbarui); } }, { passive: true });
  perbarui();
}
