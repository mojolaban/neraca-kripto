// Fungsi bersama halaman situs: format angka, pembuat elemen, tooltip.
// Teks dari data selalu dimasukkan lewat textContent.

const fmtDes = (n, d) => n.toLocaleString("id-ID", { minimumFractionDigits: d, maximumFractionDigits: d });

/** Rupiah ringkas: Rp 12,3 T / Rp 450 M / Rp 3,2 jt */
export function rupiah(x) {
  if (x == null || !Number.isFinite(x)) return "–";
  const a = Math.abs(x);
  // EYD V: lambang Rp ditulis rapat dengan angka; satuan besar ditulis lengkap seperti pada dolar()
  if (a >= 1e12) return `Rp${fmtDes(x / 1e12, a >= 1e14 ? 0 : 1)}\u00a0triliun`;
  if (a >= 1e9) return `Rp${fmtDes(x / 1e9, a >= 1e11 ? 0 : 1)}\u00a0miliar`;
  if (a >= 1e6) return `Rp${fmtDes(x / 1e6, 1)}\u00a0juta`;
  return `Rp${fmtDes(x, 0)}`;
}

/** Dolar AS ringkas: US$12,3 miliar / US$450 juta */
export function dolar(x) {
  if (x == null || !Number.isFinite(x)) return "–";
  const a = Math.abs(x);
  if (a >= 1e9) return `US$${fmtDes(x / 1e9, a >= 1e11 ? 0 : 1)}\u00a0miliar`;
  if (a >= 1e6) return `US$${fmtDes(x / 1e6, a >= 1e8 ? 0 : 1)}\u00a0juta`;
  if (a >= 1e3) return `US$${fmtDes(x / 1e3, 1)}\u00a0ribu`;
  return `US$${fmtDes(x, 0)}`;
}

/** Label sumbu yang lebih pendek. */
export function sumbu(x, mata) {
  if (mata === "idr") {
    if (x === 0) return "0";
    if (Math.abs(x) >= 1e12) return `${fmtDes(x / 1e12, 0)} T`;
    return `${fmtDes(x / 1e9, 0)} M`;
  }
  if (x === 0) return "0";
  if (Math.abs(x) >= 1e9) return `${fmtDes(x / 1e9, Math.abs(x) < 1e10 && x % 1e9 ? 1 : 0)} mlr`;
  return `${fmtDes(x / 1e6, 0)} jt`;
}

export const bilangan = (x) => (x == null ? "–" : x.toLocaleString("id-ID"));
export const persen = (x, d = 0) => (x == null || !Number.isFinite(x) ? "–" : `${fmtDes(x * 100, d)}%`);
/**
 * Persen porsi yang tidak menyesatkan: porsi yang belum genap tidak dibulatkan menjadi 100%, dan
 * porsi di atas nol tidak dibulatkan menjadi 0%; keduanya lalu ditulis dengan satu desimal.
 */
export function persenPorsi(x, d = 0) {
  if (x == null || !Number.isFinite(x)) return "–";
  const k = 10 ** d;
  if (x < 1 && Math.round(x * 100 * k) / k >= 100) { const r = Math.round(x * 1000) / 1000; return persen(r >= 1 ? Math.floor(x * 1000) / 1000 : r, 1); }
  if (x > 0 && Math.round(x * 100 * k) / k <= 0) { const r = Math.round(x * 1000) / 1000; return persen(r <= 0 ? Math.ceil(x * 1000) / 1000 : r, 1); }
  return persen(x, d);
}
export const tanggal = (iso) => (iso ? new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }) : "–");

/** el("td", {class: "ka"}, "teks", anak...) */
export function el(tag, atr = {}, ...anak) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(atr || {})) {
    if (v == null || v === false) continue;
    if (k === "class") e.className = v;
    else if (k === "style") e.style.cssText = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? "" : v);
  }
  for (const a of anak.flat()) if (a != null && a !== false) e.append(a instanceof Node ? a : document.createTextNode(String(a)));
  return e;
}

const SVG = "http://www.w3.org/2000/svg";
export function svg(tag, atr = {}, ...anak) {
  const e = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(atr)) if (v != null) e.setAttribute(k, v);
  for (const a of anak.flat()) if (a != null) e.append(a instanceof Node ? a : document.createTextNode(String(a)));
  return e;
}

export function yakin(y) {
  return el("span", { class: "yakin", "data-y": y }, el("i", { "aria-hidden": "true" }, el("b"), el("b"), el("b")), `Keyakinan ${y}`);
}

export async function ambilJson(url) {
  const r = await fetch(url, { cache: "no-cache" });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.json();
}

/** Tooltip bersama untuk satu wadah grafik. */
// Tooltip grafik memakai perilaku yang sama dengan kartu istilah: muncul saat ditunjuk,
// bisa disematkan dengan klik (lalu digeser dan diatur transparansinya), ditutup dengan × atau Esc.
const halusPenunjuk = typeof matchMedia !== "undefined" && matchMedia("(pointer:fine)").matches;
export function buatTip(wadah, { label } = {}) {
  const tip = el("div", { class: "tip", role: "status", "aria-live": "polite" });
  wadah.append(tip);
  const petunjuk = () => el("div", { class: "tip-petunjuk" }, halusPenunjuk ? "Klik untuk menyematkan" : "Ketuk lagi untuk menyematkan");
  let ketukTerakhir = 0;
  wadah.addEventListener("click", (e) => {
    if (!tip.classList.contains("tampil") || e.target.closest("button,a,input,select,textarea,label,summary,[role=tab]")) return;
    // di layar sentuh, ketukan pertama menampilkan tooltip; ketukan kedua di tempat yang sama menyematkannya
    if (!halusPenunjuk && Date.now() - ketukTerakhir > 1600) { ketukTerakhir = Date.now(); return; }
    const judul = tip.querySelector(".judul")?.textContent?.trim();
    // judul tooltip menjadi label pegangan kartu, jadi tidak diulang di isinya
    const isi = [...tip.childNodes].filter((n) => !n.classList?.contains("tip-petunjuk") && !(judul && n.classList?.contains("judul"))).map((n) => n.cloneNode(true));
    import("./sematan.js").then((m) => m.sematkan({ label: label || judul || wadah.closest("figure,section")?.querySelector("h2,h3,figcaption,.peraga-judul")?.textContent?.trim()?.slice(0, 60) || "Detail grafik", isi, dari: tip.getBoundingClientRect(), kelas: "tip-grafik" }));
  });
  // Tooltip diletakkan di samping penunjuk, bukan di atasnya, supaya batang atau titik
  // yang sedang ditunjuk tetap terlihat. Bila ruang di kanan tidak cukup, pindah ke kiri.
  const letak = (x, y) => {
    const lebar = wadah.clientWidth, tinggi = wadah.clientHeight || 0;
    const w = tip.offsetWidth, h = tip.offsetHeight, jarak = 18;
    let kiri = x + jarak;
    if (kiri + w > lebar) kiri = x - jarak - w;
    if (kiri < 0) kiri = Math.min(Math.max(0, x - w / 2), Math.max(0, lebar - w));
    let atas = y - h / 2;
    if (tinggi) atas = Math.min(atas, tinggi - h);
    tip.style.left = `${kiri}px`;
    tip.style.top = `${Math.max(0, atas)}px`;
    tip.classList.toggle("di-kiri", kiri < x);
  };
  return {
    elemen: tip,
    tampil(isi, x, y) {
      if (!tip.isConnected) wadah.append(tip);
      tip.replaceChildren(...isi.filter((x) => x != null && x !== false && x !== ""), petunjuk());
      tip.classList.add("tampil");
      letak(x, y);
    },
    geser: letak,
    sembunyi() { tip.classList.remove("tampil"); },
  };
}

export function barisTip(warna, nama, nilai) {
  return el("div", { class: "baris" }, el("i", { style: `background:${warna}` }), el("span", {}, nama), el("b", {}, nilai));
}
