// Halaman Panduan dasar: kerangka situs, daftar isi aktif, dan kemajuan membaca.
import { pasang, ikon } from "./antarmuka.js";
import { pasangBacaan } from "./bacaan.js";

pasang({ halaman: "panduan" });
document.querySelectorAll("[data-ikon]").forEach((s) => s.prepend(ikon(s.dataset.ikon, 16)));
pasangBacaan();
