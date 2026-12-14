// Peta skenario pemajakan aset kripto menurut proses bisnis DJP (dipindahkan dari halaman Pajak).
import { el, ambilJson } from "./umum.js";

const $ = (id) => document.getElementById(id);

export async function pasangSkenario() {
  if (!$("daftar-proses")) return;
  const PB = await ambilJson("data/konfigurasi/proses-bisnis.json").catch(() => null);
  gambarProses(PB);
  if (PB) import("./peraga-pelajaran.js").then((m) => m.alurProses($("alur-proses"), PB, (id) => document.querySelector(`#peta-proses .pilih-tahap[data-t="${id}"]`)?.click())).catch((e) => console.error(e));
}

const WARNA_KERUMITAN = { 1: "#CFE0F6", 2: "#8DB5E8", 3: "#3F7FD3", 4: "#174A8C" };
function gambarProses(P) {
  if (!P) { $("daftar-proses").append(el("p", { class: "bantu" }, "Peta skenario belum dapat dimuat.")); return; }
  const F = { tahap: null, k: null, cari: "", buka: false };
  const namaK = Object.fromEntries(P.kerumitan.map((k) => [k.id, k.nama]));
  const hitung = (t, k) => P.skenario.filter((x) => x.tahap === t && x.kerumitan === k).length;
  const maks = Math.max(...P.tahap.flatMap((t) => P.kerumitan.map((k) => hitung(t.id, k.id))));
  const peta = $("peta-proses");
  const sel = [];
  // statistik atas, juga berfungsi sebagai saringan kerumitan
  const statK = P.kerumitan.map((k) => el("button", { type: "button", class: "stat-k", "data-k": k.id, "aria-pressed": "false" },
    el("i", { style: `background:${WARNA_KERUMITAN[k.id]}` }), el("b", {}, String(P.skenario.filter((x) => x.kerumitan === k.id).length)), el("span", {}, k.nama)));
  $("statistik-proses").replaceChildren(
    el("div", { class: "stat-utama" }, el("b", {}, String(P.skenario.length)), el("span", {}, `skenario di ${P.tahap.length} proses bisnis`)), ...statK);
  peta.replaceChildren(
    el("thead", {}, el("tr", {}, el("th", { scope: "col" }, "Proses bisnis"), ...P.kerumitan.map((k) => el("th", { scope: "col" }, el("i", { class: "titik-k", style: `background:${WARNA_KERUMITAN[k.id]}` }), k.nama)), el("th", { scope: "col", class: "angka" }, "Jumlah"))),
    el("tbody", {}, ...P.tahap.map((t, ti) => el("tr", {},
      el("th", { scope: "row" }, el("button", { type: "button", class: "pilih-tahap", "data-t": t.id }, el("span", { class: "no-tahap" }, String(ti + 1)), t.nama)),
      ...P.kerumitan.map((k) => {
        const n = hitung(t.id, k.id);
        if (!n) return el("td", { class: "kosong-sel" }, el("span", { "aria-label": "tidak ada" }, "·"));
        const b = el("button", { type: "button", class: "sel-proses", "data-t": t.id, "data-k": k.id, "aria-label": `${t.nama}, ${k.nama}: ${n} skenario`,
          style: `--isi:${WARNA_KERUMITAN[k.id]};--ukuran:${16 + (n / maks) * 18}px;--teks:${k.id >= 3 ? "#fff" : "var(--tinta)"}` }, el("i", {}, String(n)));
        sel.push(b); return el("td", {}, b);
      }),
      el("td", { class: "angka" }, String(P.skenario.filter((x) => x.tahap === t.id).length))))));
  $("legenda-kerumitan").replaceChildren(...P.kerumitan.flatMap((k) => [
    el("dt", {}, el("i", { style: `background:${WARNA_KERUMITAN[k.id]}` }), k.nama), el("dd", {}, k.arti)]));
  const normal = (x) => x.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const cocok = (x) => !F.cari || normal([x.judul, x.situasi, x.data, x.langkah, ...x.dasar].join(" ")).includes(normal(F.cari));
  const sorot = (teks) => {
    if (!F.cari) return teks;
    const i = normal(teks).indexOf(normal(F.cari));
    return i < 0 ? teks : el("span", {}, teks.slice(0, i), el("mark", {}, teks.slice(i, i + F.cari.length)), teks.slice(i + F.cari.length));
  };
  const gambarDaftar = () => {
    const pilih = P.skenario.filter((x) => (!F.tahap || x.tahap === F.tahap) && (!F.k || x.kerumitan === F.k) && cocok(x));
    const kelompok = P.tahap.map((t, ti) => [t, ti, pilih.filter((x) => x.tahap === t.id).sort((a, b) => a.kerumitan - b.kerumitan)]).filter(([, , x]) => x.length);
    $("daftar-proses").replaceChildren(...(kelompok.length ? kelompok.map(([t, ti, xs]) => el("div", { class: "grup-tahap" },
      el("header", {}, el("span", { class: "no-tahap besar" }, String(ti + 1)), el("div", {}, el("h3", {}, t.nama), el("p", {}, t.ringkas || "")), el("span", { class: "jumlah-tahap" }, `${xs.length} skenario`)),
      ...xs.map((x, i) => el("details", { class: "akordeon skenario", style: `--i:${i}`, open: F.buka || (F.cari && pilih.length <= 6) ? true : null },
        el("summary", {}, el("span", { class: "tingkat", "data-k": x.kerumitan }, namaK[x.kerumitan]), el("span", { class: "judul-skenario" }, sorot(x.judul)), el("span", { class: "panah", "aria-hidden": "true" }, "⌄")),
        el("div", { class: "isi-akordeon" }, el("dl", { class: "rincian-skenario" },
          el("dt", {}, "Situasi"), el("dd", {}, sorot(x.situasi)),
          el("dt", {}, "Dasar hukum"), el("dd", {}, el("ul", { class: "keping-dasar" }, ...x.dasar.map((d) => el("li", {}, sorot(d))))),
          el("dt", {}, "Data dan indikasi"), el("dd", {}, sorot(x.data)),
          el("dt", {}, "Langkah DJP"), el("dd", {}, sorot(x.langkah)),
          ...(x.situs ? [el("dt", {}, "Bantuan situs ini"), el("dd", { class: "bantuan-situs" }, x.situs.teks, " ", el("a", { href: x.situs.tautan }, "Buka"))] : []))))))) 
      : [el("div", { class: "kosong-proses" }, el("b", {}, "Tidak ada skenario yang cocok."), el("p", {}, "Coba kata kunci lain atau tampilkan semua skenario."))]));
    const kata = [];
    if (F.tahap) kata.push(`pada ${P.tahap.find((t) => t.id === F.tahap).nama.toLowerCase()}`);
    if (F.k) kata.push(`dengan kerumitan ${namaK[F.k].toLowerCase()}`);
    if (F.cari) kata.push(`yang memuat "${F.cari}"`);
    $("ringkas-proses").textContent = kata.length ? `Menampilkan ${pilih.length} dari ${P.skenario.length} skenario ${kata.join(", ")}.` : `Menampilkan seluruh ${P.skenario.length} skenario, diurutkan menurut proses bisnis lalu tingkat kerumitan.`;
    $("reset-proses").hidden = !(F.tahap || F.k || F.cari);
    sel.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.t === F.tahap && Number(b.dataset.k) === F.k)));
    peta.querySelectorAll(".pilih-tahap").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.t === F.tahap && !F.k)));
    statK.forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.k) === F.k && !F.tahap)));
  };
  const gulirKeDaftar = () => $("ringkas-proses").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  sel.forEach((b) => b.addEventListener("click", () => {
    const sama = F.tahap === b.dataset.t && F.k === Number(b.dataset.k);
    F.tahap = sama ? null : b.dataset.t; F.k = sama ? null : Number(b.dataset.k); gambarDaftar(); if (!sama) gulirKeDaftar();
  }));
  peta.querySelectorAll(".pilih-tahap").forEach((b) => b.addEventListener("click", () => {
    const sama = F.tahap === b.dataset.t && !F.k;
    F.tahap = sama ? null : b.dataset.t; F.k = null; gambarDaftar(); if (!sama) gulirKeDaftar();
  }));
  statK.forEach((b) => b.addEventListener("click", () => { const k = Number(b.dataset.k); const sama = F.k === k && !F.tahap; F.k = sama ? null : k; F.tahap = null; gambarDaftar(); }));
  let tunda;
  $("cari-proses").addEventListener("input", (e) => { clearTimeout(tunda); tunda = setTimeout(() => { F.cari = e.target.value.trim(); gambarDaftar(); }, 150); });
  $("buka-semua-proses").addEventListener("click", (e) => {
    F.buka = !F.buka; e.currentTarget.setAttribute("aria-pressed", String(F.buka)); e.currentTarget.textContent = F.buka ? "Tutup semua" : "Buka semua";
    $("daftar-proses").querySelectorAll("details").forEach((d) => (d.open = F.buka));
  });
  $("reset-proses").addEventListener("click", () => { F.tahap = null; F.k = null; F.cari = ""; $("cari-proses").value = ""; gambarDaftar(); });
  gambarDaftar();
}

