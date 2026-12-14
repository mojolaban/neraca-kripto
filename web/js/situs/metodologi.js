// Halaman metodologi: daftar isi aktif, kemajuan membaca, salin rumus.
import { pasang, ikon } from "./antarmuka.js";
import { pasangBacaan } from "./bacaan.js";

pasang({ halaman: "metodologi" });
document.querySelectorAll("[data-ikon]").forEach((s) => s.prepend(ikon(s.dataset.ikon, 16)));
pasangBacaan();
import("./pembaruan.js").then((m) => m.gambarPembaruan(document.getElementById("tabel-segar"), document.getElementById("ket-segar"))).catch((e) => console.error(e));

import("./peraga-metode.js").then((m) => {
  const pasangan = [["peraga-arus", m.peragaArus], ["peraga-definisi", m.peragaDefinisi], ["peraga-lapisan", m.peragaLapisan], ["peraga-valuasi", m.peragaValuasi], ["peraga-hhi", m.peragaHhi], ["peraga-rentang", m.peragaRentang]];
  for (const [id, f] of pasangan) { const f2 = document.getElementById(id); if (f2) try { f(f2); } catch (e) { console.error(e); } }
}).catch((e) => console.error(e));

import("./pencocokan.js").then((m) => m.pasangPencocokan(document.getElementById("peraga-pencocokan"), document.getElementById("evaluasi-pencocokan"))).catch((e) => console.error(e));

import("./peraga-pelajaran.js").then(async (m) => {
  const $ = (id) => document.getElementById(id);
  const json = (u) => fetch(u).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  try { m.peragaSampling($("peraga-sampling")); } catch (e) { console.error(e); }
  const [N, acuan] = await Promise.all([json("data/neraca.json"), json("data/sampel/acuan.json")]);
  try { m.alurModel($("peraga-alur-model"), N); } catch (e) { console.error(e); }
  try { m.peragaZona($("peraga-zona"), acuan); } catch (e) { console.error(e); }
}).catch((e) => console.error(e));
