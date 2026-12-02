// Halaman metodologi: daftar isi aktif, kemajuan membaca, salin rumus.
import { pasang, ikon } from "./antarmuka.js";
import { pasangBacaan } from "./bacaan.js";

pasang({ halaman: "metodologi" });
document.querySelectorAll("[data-ikon]").forEach((s) => s.prepend(ikon(s.dataset.ikon, 16)));
pasangBacaan();
