// Halaman metodologi: daftar isi aktif, kemajuan membaca, salin rumus.
import { pasang, ikon } from "./antarmuka.js";
import { pasangBacaan } from "./bacaan.js";

pasang({ halaman: "metodologi" });
document.querySelectorAll("[data-ikon]").forEach((s) => s.prepend(ikon(s.dataset.ikon, 16)));
pasangBacaan();
import("./pembaruan.js").then((m) => m.gambarPembaruan(document.getElementById("tabel-segar"), document.getElementById("ket-segar"))).catch((e) => console.error(e));

import("./peraga-pelajaran.js").then(async (m) => {
  const $ = (id) => document.getElementById(id);
  const json = (u) => fetch(u).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  try { m.peragaSampling($("peraga-sampling")); } catch (e) { console.error(e); }
  const [N, acuan] = await Promise.all([json("data/neraca.json"), json("data/sampel/acuan.json")]);
  try { m.alurModel($("peraga-alur-model"), N); } catch (e) { console.error(e); }
  try { m.peragaZona($("peraga-zona"), acuan); } catch (e) { console.error(e); }
}).catch((e) => console.error(e));
