// Tindak lanjut: kaitan data blockchain publik dengan proses bisnis DJP.
// Ikhtisar rantai nilai (sumber data → produk Rasi → proses bisnis), matriks keterkaitan,
// dan rincian setiap proses sampai ke dasar hukum, unit, PIC, alur, dan dokumen.
import { el, svg, ambilJson } from "./umum.js";

const SUMBER = [
  { id: "S1", tautan: "metodologi.html#sumber", nama: "Blockchain publik", isi: "Transfer di Ethereum, TRON, Bitcoin, dan chain lain", ke: ["R1", "R3", "R4", "R5", "R7", "R8"] },
  { id: "S2", tautan: "metodologi.html#lapisan", nama: "Label terbuka", isi: "Label penjelajah, adapter DefiLlama, Proof of Reserves, daftar sanksi", ke: ["R2", "R3", "R5"] },
  { id: "S3", tautan: "metodologi.html#sumber", nama: "Sumber terbit", isi: "Izin OJK, peraturan, laporan perusahaan dan otoritas", ke: ["R7", "R9", "R10"] },
  { id: "S4", tautan: "metodologi.html#nilai", nama: "Harga dan kurs", isi: "Harga harian lintas sumber dan kurs rupiah", ke: ["R6", "R1", "R9"] },
];
const NAMA_JENJANG = { pusat: "Kantor Pusat", kanwil: "Kanwil", kpp: "KPP", luar: "Di luar DJP" };
const kurangiGerak = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export async function pasangProsesDjp() {
  const [D, S] = await Promise.all([ambilJson("data/konfigurasi/proses-djp.json").catch(() => null), ambilJson("data/konfigurasi/proses-bisnis.json").catch(() => null)]);
  if (!D) return;
  const P = new Map(D.produk.map((p) => [p.id, p]));
  gambarIkhtisar(D, P);
  gambarRincian(D, P, S);
  gambarZoom(D, S);
}

// ---------------------------------------------------------------------------------------------
function gambarIkhtisar(D, P) {
  const wadah = document.getElementById("rantai-djp");
  const prinsip = document.getElementById("prinsip-djp");
  if (prinsip) prinsip.replaceChildren(...D.prinsip.map((x) => el("li", {}, el("b", {}, x.j), el("span", {}, x.t))));
  if (!wadah) return;
  const kolom = (judul, sub, item, kelas) => el("div", { class: `rn-kolom ${kelas}` }, el("p", { class: "rn-judul" }, judul, el("small", {}, sub)), el("ul", {}, ...item));
  // sisi: sumber→produk dan produk→proses
  const sisi = [];
  for (const s of SUMBER) for (const r of s.ke) sisi.push([s.id, r]);
  for (const x of D.proses) for (const m of x.masuk) sisi.push([m.p, x.id]);
  const masuk = (id) => sisi.filter(([, z]) => z === id).length, keluar = (id) => sisi.filter(([a]) => a === id).length;
  const derajat = (teks) => el("span", { class: "rn-derajat", "aria-hidden": "true" }, teks);
  const iS = SUMBER.map((s, i) => el("li", { class: "rn-simpul s", "data-id": s.id, "data-tautan": s.tautan, role: "link", tabindex: "0", style: `--d:${i * 90}`, title: "Klik untuk membuka sumbernya di Metodologi." }, el("b", {}, s.nama), el("small", {}, s.isi), derajat(`→ ${keluar(s.id)} produk`)));
  const iR = D.produk.map((p, i) => el("li", { class: "rn-simpul r", "data-id": p.id, "data-tautan": p.tautan, role: "link", tabindex: "0", style: `--d:${300 + i * 60}`, title: `${p.isi} Klik untuk membuka.` }, el("em", {}, p.id), el("b", {}, p.nama), derajat(`${masuk(p.id)}→${keluar(p.id)}`), el("span", { class: "rn-buka", "aria-hidden": "true" }, "↗")));
  const iP = D.proses.map((x, i) => el("li", { class: "rn-simpul p", "data-id": x.id, tabindex: "0", style: `--d:${700 + i * 45}` }, el("em", {}, String(i + 1).padStart(2, "0")), el("b", {}, x.nama), derajat(`← ${masuk(x.id)}`)));
  const kanvas = svg("svg", { class: "rn-garis", "aria-hidden": "true" });
  const KET_AWAL = "Arahkan kursor atau ketuk salah satu kotak untuk melihat jalurnya, atau putar tur untuk melihat jalur satu per satu.";
  const ket = el("p", { class: "rn-ket", "aria-live": "polite" }, KET_AWAL);
  const bTur = el("button", { type: "button", class: "rn-tur", "aria-pressed": "false" }, el("span", { class: "rn-tur-ikon", "aria-hidden": "true" }, "▶"), el("span", {}, "Putar tur"));
  const ringkas = el("ul", { class: "rn-ringkas", "aria-label": "Ringkasan diagram" },
    ...[[SUMBER.length, "sumber data terbuka"], [D.produk.length, "produk Rasi"], [D.proses.length, "proses bisnis DJP"], [sisi.length, "jalur keterkaitan"]].map(([n, t]) => el("li", {}, el("b", { "data-n": n }, "0"), el("span", {}, t))));
  wadah.replaceChildren(
    el("div", { class: "peraga-atas" }, el("span", { class: "peraga-judul" }, "Dari data terbuka ke proses bisnis"), el("span", { class: "rn-legenda" }, el("i", { class: "s" }), "sumber", el("i", { class: "r" }), "produk Rasi", el("i", { class: "p" }), "proses DJP"), bTur),
    ringkas,
    el("div", { class: "rn-tata" }, kanvas, kolom("Sumber data", "data source", iS, "k-s"), kolom("Produk Rasi", "output", iR, "k-r"), kolom("Proses bisnis DJP", "business process", iP, "k-p")),
    ket);
  const garis = new Map();
  const simpul = (id) => wadah.querySelector(`.rn-simpul[data-id="${id}"]`);
  const gambarGaris = () => {
    const tata = wadah.querySelector(".rn-tata");
    const b = tata.getBoundingClientRect();
    kanvas.setAttribute("viewBox", `0 0 ${b.width} ${b.height}`);
    kanvas.replaceChildren();
    garis.clear();
    if (b.width < 760) return; // tata bertumpuk di layar sempit: tanpa garis
    for (const [a, z] of sisi) {
      const A = simpul(a)?.getBoundingClientRect(), Z = simpul(z)?.getBoundingClientRect();
      if (!A || !Z) continue;
      const x1 = A.right - b.left, y1 = A.top + A.height / 2 - b.top, x2 = Z.left - b.left, y2 = Z.top + Z.height / 2 - b.top;
      const c = (x2 - x1) * 0.5;
      const d = `M${x1} ${y1} C${x1 + c} ${y1} ${x2 - c} ${y2} ${x2} ${y2}`;
      const kelas = a.startsWith("S") ? "rn-sisi tahap-1" : "rn-sisi tahap-2";
      const p = svg("path", { d, class: kelas });
      // lapisan aliran: garis putus-putus yang bergerak searah data
      const alir = svg("path", { d, class: `rn-alir ${a.startsWith("S") ? "tahap-1" : "tahap-2"}` });
      kanvas.append(p, alir);
      garis.set(`${a}>${z}`, p);
      garis.set(`${a}>${z}#alir`, alir);
    }
  };
  // menyorot jalur: hulu dan hilir dari simpul yang dipilih
  const sorot = (id) => {
    const aktif = new Set([id]);
    const hulu = (n) => sisi.filter(([, z]) => z === n).forEach(([a]) => { if (!aktif.has(a)) { aktif.add(a); hulu(a); } });
    const hilir = (n) => sisi.filter(([a]) => a === n).forEach(([, z]) => { if (!aktif.has(z)) { aktif.add(z); hilir(z); } });
    hulu(id); hilir(id);
    wadah.classList.add("menyorot");
    wadah.querySelectorAll(".rn-simpul").forEach((s) => s.classList.toggle("nyala", aktif.has(s.dataset.id)));
    for (const [k, p] of garis) { const [a, z] = k.replace("#alir", "").split(">"); p.classList.toggle("nyala", aktif.has(a) && aktif.has(z)); }
    const x = D.proses.find((q) => q.id === id), r = P.get(id), s = SUMBER.find((q) => q.id === id);
    ket.textContent = x ? `${x.nama}: ${x.masuk.length} produk Rasi menjadi titik masuk. Klik untuk membuka rinciannya.` : r ? `${r.id} ${r.nama}: ${r.isi} Klik untuk membuka.` : s ? `${s.nama}: ${s.isi}. Klik untuk membuka sumbernya.` : "";
  };
  const lepas = () => { if (tur.jalan) return; wadah.classList.remove("menyorot"); wadah.querySelectorAll(".nyala").forEach((n) => n.classList.remove("nyala")); ket.textContent = KET_AWAL; };
  // Tur: setiap sumber, lalu setiap produk, disorot bergiliran beserta seluruh jalur hulu dan hilirnya.
  const urutTur = [...SUMBER.map((s) => s.id), ...D.produk.map((p) => p.id)];
  const tur = { jalan: false, i: 0, t: 0 };
  const langkahTur = () => {
    if (!tur.jalan) return;
    sorot(urutTur[tur.i % urutTur.length]);
    wadah.querySelectorAll(".rn-simpul.fokus-tur").forEach((n) => n.classList.remove("fokus-tur"));
    wadah.querySelector(`.rn-simpul[data-id="${urutTur[tur.i % urutTur.length]}"]`)?.classList.add("fokus-tur");
    tur.i++;
    tur.t = setTimeout(langkahTur, 2600);
  };
  const setTur = (ya) => {
    tur.jalan = ya; clearTimeout(tur.t);
    bTur.setAttribute("aria-pressed", String(ya));
    bTur.replaceChildren(el("span", { class: "rn-tur-ikon", "aria-hidden": "true" }, ya ? "❚❚" : "▶"), el("span", {}, ya ? "Hentikan tur" : "Putar tur"));
    if (ya) langkahTur(); else { wadah.querySelectorAll(".fokus-tur").forEach((n) => n.classList.remove("fokus-tur")); lepas(); }
  };
  bTur.addEventListener("click", () => setTur(!tur.jalan));
  wadah.querySelectorAll(".rn-simpul").forEach((s) => {
    s.addEventListener("mouseenter", () => { if (tur.jalan) setTur(false); sorot(s.dataset.id); });
    s.addEventListener("focus", () => { if (tur.jalan) setTur(false); sorot(s.dataset.id); });
    s.addEventListener("mouseleave", lepas);
    s.addEventListener("blur", lepas);
    const buka = () => (s.classList.contains("p") ? bukaProses(s.dataset.id) : bukaTautan(s.dataset.tautan));
    s.addEventListener("click", buka);
    s.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); buka(); } });
  });
  const hitungRingkas = () => ringkas.querySelectorAll("b[data-n]").forEach((b) => {
    const n = Number(b.dataset.n);
    if (kurangiGerak()) { b.textContent = String(n); return; }
    const t0 = performance.now();
    const f = (t) => { const p = Math.min(1, (t - t0) / 900); b.textContent = String(Math.round(n * (1 - (1 - p) ** 3))); if (p < 1) requestAnimationFrame(f); };
    requestAnimationFrame(f);
  });
  if (kurangiGerak() || !("IntersectionObserver" in window)) hitungRingkas();
  requestAnimationFrame(gambarGaris);
  let t; addEventListener("resize", () => { clearTimeout(t); t = setTimeout(gambarGaris, 150); });
  if ("ResizeObserver" in window) new ResizeObserver(() => { clearTimeout(t); t = setTimeout(gambarGaris, 80); }).observe(wadah.querySelector(".rn-tata"));
  document.fonts?.ready?.then(gambarGaris);
  // gerak masuk sekali saat terlihat
  if (!kurangiGerak() && "IntersectionObserver" in window) {
    wadah.classList.add("rn-siap");
    const io = new IntersectionObserver((e) => { if (e[0].isIntersecting) { io.disconnect(); wadah.classList.add("rn-masuk"); hitungRingkas(); } }, { threshold: 0, rootMargin: "0px 0px -20% 0px" });
    io.observe(wadah);
  }
}

function bukaTautan(h) {
  if (!h) return;
  if (h.startsWith("#")) {
    const t = document.querySelector(h);
    if (t) { t.scrollIntoView({ behavior: kurangiGerak() ? "auto" : "smooth", block: "start" }); history.replaceState(null, "", h); t.classList.remove("kilat"); void t.offsetWidth; t.classList.add("kilat"); }
    return;
  }
  location.href = h;
}

function bukaProses(id) {
  const d = document.getElementById(`pd-${id}`);
  if (!d) return;
  d.open = true;
  d.scrollIntoView({ behavior: kurangiGerak() ? "auto" : "smooth", block: "start" });
  d.classList.remove("kilat"); void d.offsetWidth; d.classList.add("kilat");
}

// ---------------------------------------------------------------------------------------------
// Rincian proses: kartu berlapis dengan tab, stepper alur, dan contoh dokumen per tahap.

const WARNA_K = { 1: "#CFE0F6", 2: "#8DB5E8", 3: "#3F7FD3", 4: "#174A8C" };
const TAB = [["alur", "Alur dan dokumen"], ["unit", "Unit dan PIC"], ["skenario", "Skenario kripto"], ["masuk", "Titik masuk Rasi"]];
const normal = (x) => String(x || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

function dokumen(c, x) {
  if (!c) return el("div", { class: "dk-kosong" }, "Tidak ada contoh dokumen untuk tahap ini.");
  const unit = c.dari || x.kop || (x.unit?.kpp?.[0] ? "KPP Madya Contoh" : "Kantor Pusat DJP");
  // dokumen buatan wajib pajak atau pihak luar tidak memakai kop DJP
  const luar = c.dari && !/^(Direktorat|KPP|Kanwil|Kantor|AR|DJP|Seksi|Bidang|Sub)/.test(c.dari);
  return el("article", { class: `dk-kertas${luar ? " dk-luar" : ""}`, "aria-label": `Contoh ${c.judul}` },
    el("header", { class: "dk-kop" },
      el("div", { class: "dk-lambang", "aria-hidden": "true" }),
      luar ? el("div", {}, el("b", {}, c.dari), el("span", {}, "Dokumen dari wajib pajak atau pihak luar"))
        : el("div", {}, el("b", {}, "Direktorat Jenderal Pajak"), el("span", {}, unit))),
    el("div", { class: "dk-meta" }, el("span", { class: "dk-jenis" }, c.jenis), el("span", {}, c.nomor), c.tgl ? el("span", {}, c.tgl) : null),
    el("h5", { class: "dk-judul" }, c.judul),
    c.kepada ? el("p", { class: "dk-alamat" }, el("span", {}, "Kepada"), c.kepada) : null,
    el("ol", { class: "dk-isi" }, ...c.isi.map((s) => el("li", {}, s))),
    c.tabel ? el("div", { class: "dk-tabel" }, el("table", {}, el("thead", {}, el("tr", {}, ...c.tabel.kolom.map((k) => el("th", {}, k)))), el("tbody", {}, ...c.tabel.baris.map((b) => el("tr", {}, ...b.map((v) => el("td", {}, v))))))) : null,
    c.ttd ? el("p", { class: "dk-ttd" }, el("span", {}, c.ttd), el("i", { "aria-hidden": "true" })) : null,
    el("p", { class: "dk-cap", "aria-hidden": "true" }, "Contoh"));
}

function panelAlur(x) {
  let pilih = 0;
  const n = x.alur.length;
  const isiLangkah = el("div", { class: "pa-langkah", "aria-live": "polite" });
  const wadahDok = el("div", { class: "pa-dok" });
  const isi = el("div", { class: "pa-jalur-isi" });
  const tombol = x.alur.map((a, j) => el("button", { type: "button", class: "pa-titik", role: "tab", "aria-selected": "false", style: `--j:${j}`, onclick: () => ganti(j) },
    el("i", {}, String(j + 1)), el("b", {}, a.l, a.cabang?.length ? el("span", { class: "pa-garpu", title: `${a.cabang.length} kemungkinan arah`, "aria-label": `${a.cabang.length} kemungkinan arah` }) : null), a.waktu ? el("small", {}, a.waktu) : null));
  const jalur = el("div", { class: "pa-jalur", role: "tablist", "aria-label": `Tahap ${x.nama}`, style: `--n:${n}` }, el("span", { class: "pa-rel", "aria-hidden": "true" }, isi), ...tombol);
  jalur.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") ganti(Math.min(n - 1, pilih + 1), true); if (e.key === "ArrowLeft") ganti(Math.max(0, pilih - 1), true); });
  const sebelum = el("button", { type: "button", class: "tombol-teks", onclick: () => ganti(Math.max(0, pilih - 1)) }, "‹ Tahap sebelumnya");
  const sesudah = el("button", { type: "button", class: "tombol-teks", onclick: () => ganti(Math.min(n - 1, pilih + 1)) }, "Tahap berikutnya ›");
  function ganti(j, fokus) {
    const arah = j >= pilih ? 1 : -1;
    pilih = j;
    tombol.forEach((b, k) => { b.setAttribute("aria-selected", String(k === j)); b.classList.toggle("lalu", k < j); b.tabIndex = k === j ? 0 : -1; });
    if (fokus) tombol[j].focus({ preventScroll: true });
    if (jalur.scrollWidth > jalur.clientWidth) jalur.scrollTo({ left: tombol[j].offsetLeft - jalur.clientWidth / 2 + tombol[j].offsetWidth / 2, behavior: kurangiGerak() ? "auto" : "smooth" });
    isi.style.transform = `scaleX(${n > 1 ? j / (n - 1) : 1})`;
    const a = x.alur[j];
    isiLangkah.replaceChildren(...[
      el("p", { class: "pa-no" }, `Tahap ${j + 1} dari ${n}`),
      el("h5", {}, a.l, a.waktu ? el("span", { class: "pd-waktu" }, a.waktu) : null),
      el("p", {}, a.d),
      a.dok?.length ? el("div", {}, el("p", { class: "pa-label" }, "Dokumen di tahap ini"), el("ul", { class: "pd-dok" }, ...a.dok.map((d) => el("li", {}, d)))) : null,
      a.cabang?.length ? el("div", { class: "pa-cabang" }, el("p", { class: "pa-label" }, j === n - 1 ? "Kemungkinan hasil" : "Kemungkinan arah"),
        el("ul", {}, ...a.cabang.map((c, k) => el("li", { style: `--k:${k}` }, c)))) : null,
      el("div", { class: "pa-nav" }, sebelum, sesudah)].filter(Boolean));
    sebelum.disabled = j === 0; sesudah.disabled = j === n - 1;
    const baru = dokumen(a.contoh, x);
    if (kurangiGerak() || !wadahDok.firstChild) wadahDok.replaceChildren(baru);
    else {
      baru.classList.add(arah > 0 ? "masuk-kanan" : "masuk-kiri");
      wadahDok.replaceChildren(baru);
      requestAnimationFrame(() => requestAnimationFrame(() => baru.classList.remove("masuk-kanan", "masuk-kiri")));
    }
  }
  // putar alur: berjalan otomatis dari tahap pertama sampai terakhir; berhenti bila pengguna memilih tahap sendiri
  let putar = null;
  const tPutar = el("button", { type: "button", class: "pa-putar", "aria-pressed": "false" }, el("i", { "aria-hidden": "true" }), el("span", {}, "Putar alur"));
  const hentiPutar = () => { clearInterval(putar); putar = null; tPutar.setAttribute("aria-pressed", "false"); tPutar.lastChild.textContent = "Putar alur"; panelEl.classList.remove("memutar"); };
  tPutar.addEventListener("click", () => {
    if (putar) return hentiPutar();
    tPutar.setAttribute("aria-pressed", "true"); tPutar.lastChild.textContent = "Jeda"; panelEl.classList.add("memutar");
    ganti(0);
    putar = setInterval(() => { if (pilih >= n - 1) return hentiPutar(); ganti(pilih + 1); }, kurangiGerak() ? 4500 : 3400);
  });
  jalur.addEventListener("click", (e) => { if (e.isTrusted && putar) hentiPutar(); }, true);
  const panelEl = el("div", { class: "pa" }, el("div", { class: "pa-atas" }, el("span", { class: "pa-judul" }, `${n} tahap`), tPutar), jalur, el("div", { class: "pa-tata" }, isiLangkah, el("div", {}, el("p", { class: "pa-label" }, "Contoh dokumen", el("small", {}, "ilustratif")), wadahDok)),
    x.hasil?.length ? el("div", { class: "pa-hasil" }, el("p", { class: "pa-label" }, "Hasil proses ini", el("small", {}, "outputs")), el("ul", {}, ...x.hasil.map((h) => el("li", {}, h)))) : null);
  ganti(0);
  return panelEl;
}

function panelUnit(x) {
  const lajur = Object.entries(x.unit || {});
  return el("div", { class: "pu" },
    el("ol", { class: "pu-lajur" }, ...lajur.map(([k, v], i) => el("li", { "data-j": k, style: `--i:${i}` },
      el("span", { class: "pu-jenjang" }, NAMA_JENJANG[k] || k),
      el("ul", {}, ...v.map((u) => el("li", {}, u)))))),
    el("div", { class: "pu-bawah" },
      el("section", {}, el("h5", {}, "Penanggung jawab", el("small", {}, "PIC")), el("ul", { class: "pu-pic" }, ...x.pic.map((s) => el("li", {}, s)))),
      el("section", {}, el("h5", {}, "Dasar hukum", el("small", {}, "legal basis")), el("ul", { class: "pd-dasar" }, ...x.dasar.map((d) => el("li", {}, el("b", {}, d.kode), el("span", {}, d.judul))))),
      x.sistem ? el("section", {}, el("h5", {}, "Sistem yang dipakai", el("small", {}, "systems")), el("ul", { class: "pd-dok" }, ...x.sistem.map((s) => el("li", {}, s)))) : null));
}

function panelSkenario(x, S, F) {
  const daftar = (S?.skenario || []).filter((s) => (x.tahap_skenario || []).includes(s.tahap));
  const namaK = Object.fromEntries((S?.kerumitan || []).map((k) => [k.id, k.nama]));
  const wadah = el("div", { class: "ps" });
  const gambar = () => {
    const pilih = daftar.filter((s) => (!F.k || s.kerumitan === F.k) && (!F.cari || normal([s.judul, s.situasi, s.data, s.langkah, ...(s.dasar || [])].join(" ")).includes(normal(F.cari)))).sort((a, b) => a.kerumitan - b.kerumitan);
    if (!daftar.length) { wadah.replaceChildren(el("p", { class: "ps-kosong" }, "Skenario untuk proses ini sedang disusun.")); return 0; }
    wadah.replaceChildren(
      el("div", { class: "ps-batang", "aria-hidden": "true" }, ...[1, 2, 3, 4].map((k) => { const c = daftar.filter((s) => s.kerumitan === k).length; return c ? el("i", { style: `flex:${c};background:${WARNA_K[k]}`, title: `${namaK[k]}: ${c}` }) : null; })),
      pilih.length ? el("div", {}, ...pilih.map((s, i) => el("details", { class: "akordeon skenario", style: `--i:${i}` },
        el("summary", {}, el("span", { class: "tingkat", "data-k": s.kerumitan }, namaK[s.kerumitan]), el("span", { class: "judul-skenario" }, s.judul), el("span", { class: "panah", "aria-hidden": "true" }, "⌄")),
        el("div", { class: "isi-akordeon" }, el("dl", { class: "rincian-skenario" },
          el("dt", {}, "Situasi"), el("dd", {}, s.situasi),
          el("dt", {}, "Dasar hukum"), el("dd", {}, el("ul", { class: "keping-dasar" }, ...(s.dasar || []).map((d) => el("li", {}, d)))),
          el("dt", {}, "Data dan indikasi"), el("dd", {}, s.data),
          el("dt", {}, "Langkah DJP"), el("dd", {}, s.langkah),
          ...(s.situs ? [el("dt", {}, "Bantuan situs ini"), el("dd", { class: "bantuan-situs" }, s.situs.teks, " ", el("a", { href: s.situs.tautan }, "Buka"))] : [])))))) : el("p", { class: "ps-kosong" }, "Tidak ada skenario yang cocok dengan saringan."));
    return pilih.length;
  };
  return { wadah, gambar, jumlah: daftar.length };
}

function panelMasuk(x, P) {
  return el("div", { class: "pmk" },
    el("ul", { class: "pmk-produk" }, ...x.masuk.map((m, k) => { const p = P.get(m.p); return el("li", { class: k === 0 ? "utama" : "", style: `--i:${k}` }, el("a", { class: "pd-produk", href: p?.tautan || "#" }, el("em", {}, m.p), p?.nama || m.p), el("p", {}, m.c)); })),
    el("div", { class: "pmk-samping" },
      el("h5", {}, "Keluaran yang diperkaya", el("small", {}, "outputs")), el("ul", {}, ...x.keluaran.map((k) => el("li", {}, k))),
      el("h5", {}, "Batas dan pengaman", el("small", {}, "limits and safeguards")), el("ul", { class: "pd-batas" }, ...x.batas.map((k) => el("li", {}, k))),
      x.id === "tp" ? el("a", { class: "pmk-mikro", href: "#mikro" }, el("b", {}, "Lihat kasus mikro"), el("span", {}, "Berkas kasus per exchange, alat uji, dan konsep KKA untuk proses ini")) : null));
}

function gambarRincian(D, P, S) {
  const wadah = document.getElementById("daftar-djp");
  if (!wadah) return;
  const F = { k: null, cari: "" };
  const kartu = D.proses.map((x, i) => {
    const sk = panelSkenario(x, S, F);
    const nDok = x.alur.filter((a) => a.contoh).length;
    const tabBtn = TAB.map(([id, nama]) => el("button", { type: "button", role: "tab", class: "pt-tab", "data-t": id, "aria-selected": id === "alur" ? "true" : "false" }, nama, id === "skenario" ? el("span", { class: "pt-n" }, String(sk.jumlah)) : null));
    const penanda = el("span", { class: "pt-penanda", "aria-hidden": "true" });
    const panel = { alur: null, unit: null, skenario: sk.wadah, masuk: null };
    const isi = el("div", { class: "pt-isi" });
    const buat = { alur: () => panelAlur(x), unit: () => panelUnit(x), skenario: () => { sk.gambar(); return sk.wadah; }, masuk: () => panelMasuk(x, P) };
    const bar = el("div", { class: "pt-bar", role: "tablist", "aria-label": `Lapisan ${x.nama}` }, ...tabBtn, penanda);
    const pilihTab = (id) => {
      tabBtn.forEach((b) => b.setAttribute("aria-selected", String(b.dataset.t === id)));
      const b = tabBtn.find((q) => q.dataset.t === id);
      penanda.style.transform = `translateX(${b.offsetLeft}px)`; penanda.style.width = `${b.offsetWidth}px`;
      panel[id] ||= buat[id]();
      if (id === "skenario") sk.gambar();
      isi.classList.remove("tampil"); isi.replaceChildren(panel[id]);
      requestAnimationFrame(() => isi.classList.add("tampil"));
    };
    tabBtn.forEach((b) => b.addEventListener("click", () => pilihTab(b.dataset.t)));
    const d = el("details", { class: "pd-kartu", id: `pd-${x.id}`, style: `--i:${i}` },
      el("summary", {},
        el("span", { class: "pd-no" }, String(i + 1).padStart(2, "0")),
        el("span", { class: "pd-judul" }, el("b", {}, x.nama), el("i", {}, x.en), el("span", {}, x.ringkas)),
        el("span", { class: "pd-meta" }, el("span", {}, `${x.alur.length} tahap · ${nDok} contoh dokumen`), el("span", { class: "pd-meta-sk" }, sk.jumlah ? `${sk.jumlah} skenario kripto` : "tanpa skenario khusus")),
        el("span", { class: "pd-panah", "aria-hidden": "true" })),
      el("div", { class: "pd-badan" }, bar, isi));
    d.addEventListener("toggle", () => { if (d.open && !isi.firstChild) pilihTab("alur"); else if (d.open) { const b = tabBtn.find((q) => q.getAttribute("aria-selected") === "true"); penanda.style.transform = `translateX(${b.offsetLeft}px)`; penanda.style.width = `${b.offsetWidth}px`; } });
    d.bukaTab = (id) => { d.open = true; requestAnimationFrame(() => pilihTab(id)); };
    d.saring = () => {
      const teks = normal([x.nama, x.en, x.ringkas, ...x.alur.flatMap((a) => [a.l, a.d, ...(a.dok || []), a.contoh?.judul, ...(a.contoh?.isi || [])]), ...x.pic, ...Object.values(x.unit || {}).flat(), ...x.dasar.map((q) => q.kode)].join(" "));
      const nSk = sk.gambar();
      const cocokTeks = !F.cari || teks.includes(normal(F.cari));
      const tampil = cocokTeks || (F.cari && nSk > 0);
      d.hidden = !tampil;
      d.querySelector(".pd-meta-sk").textContent = sk.jumlah ? (F.k || F.cari ? `${nSk} dari ${sk.jumlah} skenario` : `${sk.jumlah} skenario kripto`) : "tanpa skenario khusus";
      if (F.cari && tampil && !cocokTeks) d.bukaTab("skenario");
      return tampil;
    };
    return d;
  });
  // kelompokkan menurut fase siklus kepatuhan
  const fase = (D.fase || [{ id: "semua", nama: "", p: D.proses.map((x) => x.id) }]).map((f, i) => {
    const isi = kartu.filter((d) => f.p.includes(d.id.slice(3)));
    const sec = el("section", { class: "pd-fase", id: `fase-${f.id}`, style: `--i:${i}` },
      el("header", { class: "pd-fase-kepala" }, el("span", { class: "pd-fase-no" }, String(i + 1)),
        el("div", {}, el("h3", {}, f.nama), el("p", {}, f.r)), el("span", { class: "pd-fase-n" }, `${isi.length} proses`)),
      el("div", { class: "pd-fase-isi" }, ...isi));
    sec.cek = () => { sec.hidden = isi.every((d) => d.hidden); };
    return sec;
  });
  const navFase = document.getElementById("fase-djp");
  if (navFase && D.fase) {
    const tautan = fase.map((s, i) => el("a", { href: `#${s.id}`, style: `--i:${i}`, onclick: (e) => { e.preventDefault(); s.scrollIntoView({ behavior: kurangiGerak() ? "auto" : "smooth", block: "start" }); } }, el("i", {}, String(i + 1)), D.fase[i].nama));
    navFase.replaceChildren(...tautan);
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { const j = fase.indexOf(e.target); tautan.forEach((a, k) => a.classList.toggle("aktif", k === j)); if (navFase.scrollWidth > navFase.clientWidth) navFase.scrollTo({ left: tautan[j].offsetLeft - navFase.clientWidth / 2 + tautan[j].offsetWidth / 2 }); } }), { rootMargin: "-30% 0px -60% 0px" });
    fase.forEach((s) => io.observe(s));
  }
  wadah.replaceChildren(...fase);
  kartu[0].open = true;
  const ringkas = document.getElementById("ringkas-djp");
  const saringSemua = () => {
    const n = kartu.filter((d) => d.saring()).length;
    fase.forEach((s) => s.cek());
    if (ringkas) ringkas.textContent = F.cari || F.k ? `${n} dari ${kartu.length} proses cocok dengan saringan.` : "";
  };
  // saring kerumitan skenario
  const saring = document.getElementById("saring-djp");
  if (saring && S) saring.replaceChildren(el("span", { class: "pd-saring-label" }, "Kerumitan skenario"), ...S.kerumitan.map((k) => {
    const b = el("button", { type: "button", "aria-pressed": "false", title: k.arti }, el("i", { style: `background:${WARNA_K[k.id]}` }), k.nama);
    b.addEventListener("click", () => { F.k = F.k === k.id ? null : k.id; saring.querySelectorAll("button").forEach((q) => q.setAttribute("aria-pressed", String(q === b && F.k === k.id))); saringSemua(); });
    return b;
  }));
  let tunda;
  document.getElementById("cari-djp")?.addEventListener("input", (e) => { clearTimeout(tunda); tunda = setTimeout(() => { F.cari = e.target.value.trim(); saringSemua(); }, 160); });
  const tombol = document.getElementById("buka-semua-djp");
  tombol?.addEventListener("click", () => {
    const buka = tombol.getAttribute("aria-pressed") !== "true";
    tombol.setAttribute("aria-pressed", String(buka)); tombol.textContent = buka ? "Tutup semua" : "Buka semua";
    kartu.forEach((d) => (d.open = buka));
  });
}

// ---------------------------------------------------------------------------------------------
// Penyempitan dari makro ke mikro

function gambarZoom(D, S) {
  const f = document.getElementById("zoom-djp");
  if (!f) return;
  const nTp = (S?.skenario || []).filter((s) => s.tahap === "afiliasi").length;
  const no = (id) => String(D.proses.findIndex((x) => x.id === id) + 1).padStart(2, "0");
  const nPem = D.proses.find((x) => x.id === "pemeriksaan")?.alur.length || 5;
  const tingkat = [
    { j: `${D.proses.length} proses bisnis DJP`, s: "seluruh siklus kepatuhan", ke: "#proses-djp" },
    { j: "Pemeriksaan", s: `proses ${no("pemeriksaan")}, ${nPem} tahap dari usulan sampai LHP`, ke: "pd-pemeriksaan" },
    { j: "Transaksi afiliasi dan transfer pricing", s: `proses ${no("tp")}, ${nTp} skenario kripto`, ke: "pd-tp" },
    { j: "Tiga berkas exchange", s: "Tokocrypto (anak usaha grup Binance), Indodax, dan Reku sebagai pembanding lokal", ke: "#pilih" },
    { j: "Delapan langkah per berkas", s: "profil, jejak on-chain, skenario, pembanding, data internal, metode, potensi, KKA", ke: "#jalur" },
    { j: "Konsep Kertas Kerja Analisis", s: "keluaran paling mikro, siap dilengkapi data internal", ke: "#l-kka" },
  ];
  const daftar = el("ol", { class: "zm-tangga" }, ...tingkat.map((t, i) => el("li", { style: `--i:${i};--w:${100 - i * 11}%` },
    el("a", { href: t.ke.startsWith("#") ? t.ke : `#${t.ke}`, onclick: (e) => { if (!t.ke.startsWith("#")) { e.preventDefault(); const d = document.getElementById(t.ke); if (d) { d.bukaTab ? d.bukaTab(i === 2 ? "skenario" : "alur") : (d.open = true); d.scrollIntoView({ behavior: kurangiGerak() ? "auto" : "smooth", block: "start" }); } } } },
      el("em", {}, i === 0 ? "makro" : i === tingkat.length - 1 ? "mikro" : String(i + 1)), el("b", {}, t.j), el("span", {}, t.s)))));
  f.replaceChildren(el("div", { class: "peraga-atas" }, el("span", { class: "peraga-judul" }, "Dari makro ke mikro"), el("span", { class: "zm-ket" }, "Klik satu tingkat untuk melompat")), daftar,
    el("figcaption", {}, "Setiap tingkat adalah bagian kecil dari tingkat di atasnya. Berkas kasus dan alat bantu di bawah bekerja di tiga tingkat terbawah."));
  if (!kurangiGerak() && "IntersectionObserver" in window) {
    f.classList.add("zm-siap");
    const io = new IntersectionObserver((e) => { if (e[0].isIntersecting) { io.disconnect(); f.classList.add("zm-masuk"); } }, { threshold: 0, rootMargin: "0px 0px -25% 0px" });
    io.observe(f);
  }
}
