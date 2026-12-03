// Halaman metodologi: daftar isi aktif, kemajuan membaca, salin rumus.
import { pasang, ikon } from "./antarmuka.js";
import { pasangBacaan } from "./bacaan.js";

pasang({ halaman: "metodologi" });
document.querySelectorAll("[data-ikon]").forEach((s) => s.prepend(ikon(s.dataset.ikon, 16)));
pasangBacaan();
import("./pembaruan.js").then((m) => m.gambarPembaruan(document.getElementById("tabel-segar"), document.getElementById("ket-segar"))).catch((e) => console.error(e));
