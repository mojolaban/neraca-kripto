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

import("./peraga-kontrak.js").then((m) => { const f = document.getElementById("peraga-kontrak"); if (f) try { m.peragaKontrak(f); } catch (e) { console.error(e); } }).catch((e) => console.error(e));
import("./peraga-token.js").then((m) => {
  const $ = (id) => document.getElementById(id);
  for (const [f, id] of [[m.nilaiFiat, "peraga-nilai"], [m.siklusToken, "peraga-siklus"], [m.peragaNft, "peraga-nft"]]) {
    try { if ($(id)) f($(id)); } catch (e) { console.error(e); }
  }
}).catch((e) => console.error(e));

import("./panduan-dasar.js").then((m) => {
  const $ = (id) => document.getElementById(id);
  for (const [f, id] of [[m.tumpukanTeknologi, "peraga-tumpukan"], [m.mitosFakta, "mitos-fakta"], [m.alurTercatat, "alur-tercatat"], [m.ekosistemSro, "ekosistem-sro"], [m.peragaAlurSro, "peraga-alur-sro"], [m.peragaPencatatan, "peraga-pencatatan"], [m.peragaDao, "peraga-dao"]]) {
    try { if ($(id)) f($(id)); } catch (e) { console.error(e); }
  }
  try { const ul = document.querySelector("#konsep .kisi-konsep"); if (ul) m.glosarium(ul); } catch (e) { console.error(e); }
}).catch((e) => console.error(e));

import("./peraga-telusur.js").then((m) => {
  const $ = (id) => document.getElementById(id);
  for (const [f, id] of [[m.lapisanWeb, "lapisan-web"], [m.peragaDarkweb, "peraga-darkweb"]]) {
    try { if ($(id)) f($(id)); } catch (e) { console.error(e); }
  }
}).catch((e) => console.error(e));
