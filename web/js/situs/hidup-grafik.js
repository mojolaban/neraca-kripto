// Lapisan hidup untuk semua grafik: gradien halus pada batang dan area, garis yang tergambar saat
// grafik pertama kali terlihat, sapuan masuk untuk grafik garis dan area, serta sorotan saat kursor
// berada di atas satu batang. Tidak mengubah data atau skala; grafik yang digambar ulang (ganti filter,
// mata uang, tahun) ikut dihidupkan lagi lewat MutationObserver.

const NS = "http://www.w3.org/2000/svg";
const kurangi = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
let nomor = 0;

/** rgb(a) atau hex → [r,g,b] */
function rgb(c) {
  if (!c || c === "none" || c.startsWith("url(")) return null;
  const m = c.match(/rgba?\(([^)]+)\)/);
  if (m) { const p = m[1].split(",").map((x) => parseFloat(x)); if (p.length > 3 && p[3] < 0.6) return null; return p.slice(0, 3); }
  return null;
}
const jenuh = ([r, g, b]) => (Math.max(r, g, b) - Math.min(r, g, b)) / 255;
const terang = (c, k) => c.map((v) => Math.round(v + (255 - v) * k));
const gelap = (c, k) => c.map((v) => Math.round(v * (1 - k)));
const hex = (c) => `rgb(${c.join(",")})`;

/** Kelas yang bukan tanda data: latar, sasaran sentuh, pita periode, dan sejenisnya. */
const BUKAN_DATA = /latar|target|pita|kolom|masa|rezim|area-|kum-|kisi|sumbu|silang|label|teks|dasar|garis-seimbang|batas/;

function gradien(svgEl, warna, arah) {
  let defs = svgEl.querySelector(":scope > defs.hidup-defs");
  if (!defs) { defs = document.createElementNS(NS, "defs"); defs.setAttribute("class", "hidup-defs"); svgEl.prepend(defs); }
  const kunci = `${warna.join("-")}-${arah}`;
  const ada = defs.querySelector(`[data-k="${kunci}"]`);
  if (ada) return ada.id;
  const id = `hg${++nomor}`;
  const g = document.createElementNS(NS, "linearGradient");
  g.id = id; g.dataset.k = kunci;
  // vertikal: atas lebih terang; horizontal: ujung kanan lebih terang (arah tumbuh batang)
  if (arah === "v") { g.setAttribute("x1", "0"); g.setAttribute("y1", "0"); g.setAttribute("x2", "0"); g.setAttribute("y2", "1"); }
  else { g.setAttribute("x1", "0"); g.setAttribute("y1", "0"); g.setAttribute("x2", "1"); g.setAttribute("y2", "0"); }
  const s = (o, c) => { const e = document.createElementNS(NS, "stop"); e.setAttribute("offset", o); e.setAttribute("stop-color", hex(c)); return e; };
  if (arah === "v") g.append(s("0", terang(warna, 0.18)), s("1", gelap(warna, 0.04)));
  else g.append(s("0", gelap(warna, 0.04)), s("1", terang(warna, 0.16)));
  defs.append(g);
  return id;
}

/** Hidupkan satu SVG grafik. */
function hidupkan(svgEl) {
  // tanda = jumlah elemen gambar; grafik yang isinya diganti di SVG yang sama ikut dihidupkan ulang
  const tanda = String(svgEl.querySelectorAll("rect,path,circle").length);
  if (svgEl.dataset.hidup === tanda) return;
  const kotak = svgEl.getBoundingClientRect();
  if (!kotak.width || tanda === "0") return;
  svgEl.dataset.hidup = tanda;
  // 1. Batang berwarna: gradien halus searah batangnya.
  const batang = [];
  for (const r of svgEl.querySelectorAll("rect")) {
    const kelas = r.getAttribute("class") || "";
    if (BUKAN_DATA.test(kelas) || r.closest("defs")) continue;
    const w = +r.getAttribute("width") || 0, h = +r.getAttribute("height") || 0;
    if (w < 2 || h < 2) continue;
    const c = rgb(getComputedStyle(r).fill);
    if (!c || jenuh(c) < 0.12 && Math.max(...c) > 200) continue; // abu-abu terang: latar, bukan data
    r.style.fill = `url(#${gradien(svgEl, c, h >= w ? "v" : "h")})`;
    r.classList.add("hidup-batang");
    if (/tumbuh/.test(kelas) || r.closest(".tumbuh, [class*='tumbuh']")) r.classList.add("sudah-tumbuh");
    r.style.setProperty("--i", String(Math.min(batang.length, 40)));
    r.classList.add(h >= w ? "tegak" : "datar");
    batang.push(r);
  }
  // 1b. Batang berbentuk path (ujung membulat): kelas batang/seg dengan isi berwarna.
  for (const p of svgEl.querySelectorAll("path[class*='batang'], path[class*='seg']")) {
    const c = rgb(getComputedStyle(p).fill);
    if (!c) continue;
    let bb; try { bb = p.getBBox(); } catch { continue; }
    if (bb.width < 2 || bb.height < 2) continue;
    p.style.fill = `url(#${gradien(svgEl, c, bb.height >= bb.width ? "v" : "h")})`;
    p.classList.add("hidup-batang", bb.height >= bb.width ? "tegak" : "datar");
    if (/tumbuh/.test(p.getAttribute("class") || "")) p.classList.add("sudah-tumbuh");
    p.style.setProperty("--i", String(Math.min(batang.length, 40)));
    batang.push(p);
  }
  // 2. Garis data: tergambar dari kiri ke kanan.
  const garis = [];
  for (const p of svgEl.querySelectorAll("path, polyline")) {
    const gs = getComputedStyle(p);
    if (gs.fill !== "none" && rgb(gs.fill)) continue; // area berisi, bukan garis
    const kelas = p.getAttribute("class") || "";
    if (/kisi|silang|dasar|sisi-jaringan|kumis|batas|putus/.test(kelas) || p.closest("defs")) continue;
    if ((parseFloat(gs.strokeWidth) || 0) < 1.4 || !rgb(gs.stroke)) continue;
    if (p.getTotalLength && p.getTotalLength() < 60) continue;
    p.setAttribute("pathLength", "1");
    p.classList.add("hidup-garis");
    garis.push(p);
  }
  // 3. Area berisi: sapuan masuk dari kiri untuk seluruh grafik garis/area.
  const area = [...svgEl.querySelectorAll("path")].filter((p) => /area|pita|kum-pita/.test(p.getAttribute("class") || ""));
  if ((garis.length || area.length) && batang.length < 6) svgEl.classList.add("hidup-sapu");
  if (batang.length >= 2) svgEl.classList.add("hidup-batangan");
  const mainkan = () => {
    if (kurangi()) return;
    svgEl.classList.remove("hidup-main"); void svgEl.getBoundingClientRect(); svgEl.classList.add("hidup-main");
  };
  if (!("IntersectionObserver" in window)) return mainkan();
  const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { io.disconnect(); mainkan(); } }, { rootMargin: "0px 0px -12% 0px" });
  io.observe(svgEl);
}

/** Grafik berbasis elemen HTML (kalender, aset, yurisdiksi): ditandai supaya CSS memberi kilau dan gerak. */
function hidupkanHtml(wadah) {
  if (wadah.querySelector("svg") || wadah.dataset.hidupHtml === String(wadah.childElementCount)) return;
  wadah.dataset.hidupHtml = String(wadah.childElementCount);
  if (kurangi() || !("IntersectionObserver" in window)) return;
  const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { io.disconnect(); wadah.classList.remove("hidup-main"); void wadah.offsetWidth; wadah.classList.add("hidup-main"); } }, { rootMargin: "0px 0px -12% 0px" });
  io.observe(wadah);
}

export function pasangHidupGrafik() {
  let tunda = 0;
  const periksa = () => {
    tunda = 0;
    for (const w of document.querySelectorAll(".grafik, [id^='grafik-']")) {
      const s = w.querySelector(":scope > svg, :scope svg.grafik-porsi, :scope svg.grafik-rezim");
      if (s) hidupkan(s); else hidupkanHtml(w);
    }
  };
  new MutationObserver((daftar) => {
    // grafik yang digambar ulang membawa SVG baru tanpa tanda, jadi cukup periksa ulang
    if (daftar.some((m) => [...m.addedNodes].some((n) => n.nodeType === 1 && (n.tagName === "svg" || n.querySelector?.("svg") || n.closest?.(".grafik, [id^='grafik-']"))))) {
      if (!tunda) tunda = setTimeout(periksa, 120);
    }
  }).observe(document.body, { childList: true, subtree: true });
  setTimeout(periksa, 600);
  setTimeout(periksa, 2500);
  addEventListener("scroll", () => { if (!tunda) tunda = setTimeout(periksa, 300); }, { passive: true });
  document.addEventListener("click", () => { if (!tunda) tunda = setTimeout(periksa, 300); });
}
