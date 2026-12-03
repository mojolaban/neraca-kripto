// Halaman Panduan dasar: kerangka situs, daftar isi aktif, dan kemajuan membaca.
import { pasang, ikon } from "./antarmuka.js";
import { pasangBacaan } from "./bacaan.js";

pasang({ halaman: "panduan" });
document.querySelectorAll("[data-ikon]").forEach((s) => s.prepend(ikon(s.dataset.ikon, 16)));
pasangBacaan();

import("./peraga-pelajaran.js").then((m) => {
  const $ = (id) => document.getElementById(id);
  for (const [f, id] of [[m.linimasa, "linimasa"], [m.rantaiBlok, "peraga-rantai"], [m.teknologi, "peraga-teknologi"], [m.kategoriToken, "kategori-token"]]) {
    try { if ($(id)) f($(id)); } catch (e) { console.error(e); }
  }
}).catch((e) => console.error(e));

import("./peraga-token.js").then((m) => {
  const $ = (id) => document.getElementById(id);
  for (const [f, id] of [[m.nilaiFiat, "peraga-nilai"], [m.siklusToken, "peraga-siklus"], [m.peragaNft, "peraga-nft"]]) {
    try { if ($(id)) f($(id)); } catch (e) { console.error(e); }
  }
}).catch((e) => console.error(e));
