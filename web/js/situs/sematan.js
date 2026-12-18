// Kartu mengambang yang bisa disematkan: dipakai bersama oleh kartu istilah dan tooltip grafik.
// Kartu tetap di layar saat halaman digulir, bisa digeser lewat pegangannya, dan ditutup dengan × atau Esc.
import { el } from "./umum.js";

const KUNCI_ALPHA = "rasi-tip-alpha";
const BATAS = 4;

export function bacaAlpha() {
  try { const v = Number(localStorage.getItem(KUNCI_ALPHA)); return v >= 0.35 && v <= 1 ? v : 0.92; } catch { return 0.92; }
}
export function aturAlpha(v) {
  document.documentElement.style.setProperty("--tip-alpha", String(v));
  try { localStorage.setItem(KUNCI_ALPHA, String(v)); } catch {}
  document.querySelectorAll(".ti-alpha input").forEach((i) => { if (Number(i.value) !== Math.round(v * 100)) i.value = String(Math.round(v * 100)); });
}
if (typeof document !== "undefined") document.documentElement.style.setProperty("--tip-alpha", String(bacaAlpha()));

/** Penggeser kepekatan latar, sama untuk semua kartu. */
export function penggeserAlpha() {
  const alpha = el("input", { type: "range", min: "35", max: "100", step: "5", value: String(Math.round(bacaAlpha() * 100)), "aria-label": "Kepekatan latar kartu", title: "Geser ke kiri supaya isi di belakang kartu tetap terbaca" });
  alpha.addEventListener("input", () => aturAlpha(Number(alpha.value) / 100));
  alpha.addEventListener("click", (e) => e.stopPropagation());
  return el("label", { class: "ti-alpha" }, el("span", {}, "Latar"), alpha);
}

/** Jadikan kartu bisa digeser lewat elemen .ti-pegangan di dalamnya. */
export function pasangGeser(k) {
  let ax = 0, ay = 0, geser = false;
  k.addEventListener("pointerdown", (e) => {
    if (!e.target.closest(".ti-pegangan") || e.target.closest("button")) return;
    geser = true; ax = e.clientX - k.offsetLeft; ay = e.clientY - k.offsetTop; k.setPointerCapture(e.pointerId); k.classList.add("digeser");
  });
  k.addEventListener("pointermove", (e) => {
    if (!geser) return;
    k.style.left = `${Math.max(0, Math.min(innerWidth - 60, e.clientX - ax))}px`;
    k.style.top = `${Math.max(0, Math.min(innerHeight - 40, e.clientY - ay))}px`;
  });
  const lepas = () => { geser = false; k.classList.remove("digeser"); };
  k.addEventListener("pointerup", lepas);
  k.addEventListener("pointercancel", lepas);
  k.addEventListener("click", (e) => e.stopPropagation());
  k.addEventListener("keydown", (e) => { if (e.key === "Escape") tutup(k); });
}

function tutup(k) {
  k.classList.remove("tampak");
  setTimeout(() => k.remove(), 160);
}

/**
 * Buat kartu tersemat berisi salinan isi tooltip.
 * label: teks di pegangan; isi: daftar Node; dari: DOMRect posisi awal (opsional).
 */
export function sematkan({ label = "Detail", isi = [], dari = null, kelas = "" } = {}) {
  const ada = [...document.querySelectorAll(".tip-istilah.dipin")];
  if (ada.length >= BATAS) ada[0].remove();
  const tombolTutup = el("button", { type: "button", class: "ti-tutup", "aria-label": "Tutup" }, "×");
  const k = el("div", { class: `tip-istilah dipin ${kelas}`.trim(), role: "dialog", "aria-label": label },
    el("div", { class: "ti-pegangan", title: "Geser kartu" }, el("span", {}, label), tombolTutup),
    el("div", { class: "ti-isi" }, ...isi),
    el("div", { class: "ti-bawah" }, penggeserAlpha()));
  document.body.append(k);
  const w = Math.min(Math.max(240, dari?.width || 300), 360, innerWidth - 24);
  const n = document.querySelectorAll(".tip-istilah.dipin").length - 1;
  k.style.width = `${w}px`;
  k.style.left = `${Math.max(12, Math.min(innerWidth - w - 12, (dari?.left ?? innerWidth - w - 24) + n * 14))}px`;
  k.style.top = `${Math.max(76, Math.min(innerHeight - 200, (dari?.top ?? 96) + n * 14))}px`;
  tombolTutup.addEventListener("click", (e) => { e.stopPropagation(); tutup(k); });
  pasangGeser(k);
  requestAnimationFrame(() => k.classList.add("tampak"));
  tombolTutup.focus({ preventScroll: true });
  return k;
}

// Esc menutup kartu tersemat yang paling akhir dibuka.
if (typeof document !== "undefined") {
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    const semua = document.querySelectorAll(".tip-istilah.dipin");
    if (semua.length && !document.activeElement?.closest(".tip-istilah.dipin")) tutup(semua[semua.length - 1]);
  });
}
