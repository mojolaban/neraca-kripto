// Fungsi bersama halaman situs: format angka, pembuat elemen, tooltip.
// Teks dari data selalu dimasukkan lewat textContent.

const fmtDes = (n, d) => n.toLocaleString("id-ID", { minimumFractionDigits: d, maximumFractionDigits: d });

/** Rupiah ringkas: Rp 12,3 T / Rp 450 M / Rp 3,2 jt */
export function rupiah(x) {
  if (x == null || !Number.isFinite(x)) return "–";
  const a = Math.abs(x);
  if (a >= 1e12) return `Rp ${fmtDes(x / 1e12, a >= 1e14 ? 0 : 1)} T`;
  if (a >= 1e9) return `Rp ${fmtDes(x / 1e9, a >= 1e11 ? 0 : 1)} M`;
  if (a >= 1e6) return `Rp ${fmtDes(x / 1e6, 1)} jt`;
  return `Rp ${fmtDes(x, 0)}`;
}

/** Dolar AS ringkas: US$12,3 miliar / US$450 juta */
export function dolar(x) {
  if (x == null || !Number.isFinite(x)) return "–";
  const a = Math.abs(x);
  if (a >= 1e9) return `US$${fmtDes(x / 1e9, a >= 1e11 ? 0 : 1)} miliar`;
  if (a >= 1e6) return `US$${fmtDes(x / 1e6, a >= 1e8 ? 0 : 1)} juta`;
  if (a >= 1e3) return `US$${fmtDes(x / 1e3, 1)} ribu`;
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
export function buatTip(wadah) {
  const tip = el("div", { class: "tip", role: "status", "aria-live": "polite" });
  wadah.append(tip);
  const letak = (x, y) => {
    const lebar = wadah.clientWidth;
    const w = tip.offsetWidth;
    tip.style.left = `${Math.min(Math.max(0, x - w / 2), Math.max(0, lebar - w))}px`;
    tip.style.top = `${Math.max(0, y - tip.offsetHeight - 12)}px`;
  };
  return {
    elemen: tip,
    tampil(isi, x, y) {
      if (!tip.isConnected) wadah.append(tip);
      tip.replaceChildren(...isi);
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
