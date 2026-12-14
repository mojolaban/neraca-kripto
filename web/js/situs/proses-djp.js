// Tindak lanjut: kaitan data blockchain publik dengan proses bisnis DJP.
// Ikhtisar rantai nilai (sumber data → produk Rasi → proses bisnis), matriks keterkaitan,
// dan rincian setiap proses sampai ke dasar hukum, unit, PIC, alur, dan dokumen.
import { el, svg, ambilJson } from "./umum.js";

const SUMBER = [
  { id: "S1", nama: "Blockchain publik", isi: "Transfer di Ethereum, TRON, Bitcoin, dan chain lain", ke: ["R1", "R3", "R4", "R5", "R7", "R8"] },
  { id: "S2", nama: "Label terbuka", isi: "Label penjelajah, adapter DefiLlama, Proof of Reserves, daftar sanksi", ke: ["R2", "R3", "R5"] },
  { id: "S3", nama: "Sumber terbit", isi: "Izin OJK, peraturan, laporan perusahaan dan otoritas", ke: ["R7", "R9", "R10"] },
  { id: "S4", nama: "Harga dan kurs", isi: "Harga harian lintas sumber dan kurs rupiah", ke: ["R6", "R1", "R9"] },
];
const NAMA_JENJANG = { pusat: "Kantor Pusat", kanwil: "Kanwil", kpp: "KPP", luar: "Di luar DJP" };
const kurangiGerak = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export async function pasangProsesDjp() {
  const D = await ambilJson("data/konfigurasi/proses-djp.json").catch(() => null);
  if (!D) return;
  const P = new Map(D.produk.map((p) => [p.id, p]));
  gambarIkhtisar(D, P);
  gambarMatriks(D, P);
  gambarRincian(D, P);
}

// ---------------------------------------------------------------------------------------------
function gambarIkhtisar(D, P) {
  const wadah = document.getElementById("rantai-djp");
  const angka = document.getElementById("angka-djp");
  const prinsip = document.getElementById("prinsip-djp");
  if (angka) angka.replaceChildren(...D.angka.map((a, i) => el("a", { class: "kaca-angka", href: a.sumber, rel: "noopener", target: "_blank", style: `--i:${i}` }, el("b", {}, a.nilai), el("span", {}, a.label))));
  if (prinsip) prinsip.replaceChildren(...D.prinsip.map((x) => el("li", {}, el("b", {}, x.j), el("span", {}, x.t))));
  if (!wadah) return;
  const kolom = (judul, sub, item, kelas) => el("div", { class: `rn-kolom ${kelas}` }, el("p", { class: "rn-judul" }, judul, el("small", {}, sub)), el("ul", {}, ...item));
  const iS = SUMBER.map((s) => el("li", { class: "rn-simpul s", "data-id": s.id, tabindex: "0" }, el("b", {}, s.nama), el("small", {}, s.isi)));
  const iR = D.produk.map((p) => el("li", { class: "rn-simpul r", "data-id": p.id, tabindex: "0", title: p.isi }, el("em", {}, p.id), el("b", {}, p.nama)));
  const iP = D.proses.map((x, i) => el("li", { class: "rn-simpul p", "data-id": x.id, tabindex: "0" }, el("em", {}, String(i + 1).padStart(2, "0")), el("b", {}, x.nama)));
  const kanvas = svg("svg", { class: "rn-garis", "aria-hidden": "true" });
  const ket = el("p", { class: "rn-ket", "aria-live": "polite" }, "Arahkan kursor atau ketuk salah satu kotak untuk melihat jalurnya.");
  wadah.replaceChildren(
    el("div", { class: "peraga-atas" }, el("span", { class: "peraga-judul" }, "Dari data terbuka ke proses bisnis"), el("span", { class: "rn-legenda" }, el("i", { class: "s" }), "sumber", el("i", { class: "r" }), "produk Rasi", el("i", { class: "p" }), "proses DJP")),
    el("div", { class: "rn-tata" }, kanvas, kolom("Sumber data", "data source", iS, "k-s"), kolom("Produk Rasi", "output", iR, "k-r"), kolom("Proses bisnis DJP", "business process", iP, "k-p")),
    ket);
  // sisi: sumber→produk dan produk→proses
  const sisi = [];
  for (const s of SUMBER) for (const r of s.ke) sisi.push([s.id, r]);
  for (const x of D.proses) for (const m of x.masuk) sisi.push([m.p, x.id]);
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
      const p = svg("path", { d: `M${x1} ${y1} C${x1 + c} ${y1} ${x2 - c} ${y2} ${x2} ${y2}`, class: "rn-sisi" });
      kanvas.append(p);
      garis.set(`${a}>${z}`, p);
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
    for (const [k, p] of garis) { const [a, z] = k.split(">"); p.classList.toggle("nyala", aktif.has(a) && aktif.has(z)); }
    const x = D.proses.find((q) => q.id === id), r = P.get(id), s = SUMBER.find((q) => q.id === id);
    ket.textContent = x ? `${x.nama}: ${x.masuk.length} produk Rasi menjadi titik masuk. ${x.ringkas}` : r ? `${r.id} ${r.nama}: ${r.isi}` : s ? `${s.nama}: ${s.isi}` : "";
  };
  const lepas = () => { wadah.classList.remove("menyorot"); wadah.querySelectorAll(".nyala").forEach((n) => n.classList.remove("nyala")); ket.textContent = "Arahkan kursor atau ketuk salah satu kotak untuk melihat jalurnya."; };
  wadah.querySelectorAll(".rn-simpul").forEach((s) => {
    s.addEventListener("mouseenter", () => sorot(s.dataset.id));
    s.addEventListener("focus", () => sorot(s.dataset.id));
    s.addEventListener("mouseleave", lepas);
    s.addEventListener("blur", lepas);
    if (s.classList.contains("p")) s.addEventListener("click", () => bukaProses(s.dataset.id));
    s.addEventListener("keydown", (e) => { if (e.key === "Enter" && s.classList.contains("p")) bukaProses(s.dataset.id); });
  });
  requestAnimationFrame(gambarGaris);
  let t; addEventListener("resize", () => { clearTimeout(t); t = setTimeout(gambarGaris, 150); });
  document.fonts?.ready?.then(gambarGaris);
  // gerak masuk sekali saat terlihat
  if (!kurangiGerak() && "IntersectionObserver" in window) {
    wadah.classList.add("rn-siap");
    const io = new IntersectionObserver((e) => { if (e[0].isIntersecting) { io.disconnect(); wadah.classList.add("rn-masuk"); } }, { threshold: 0, rootMargin: "0px 0px -20% 0px" });
    io.observe(wadah);
  }
}

function bukaProses(id) {
  const d = document.getElementById(`pd-${id}`);
  if (!d) return;
  d.open = true;
  d.scrollIntoView({ behavior: kurangiGerak() ? "auto" : "smooth", block: "start" });
  d.classList.remove("kilat"); void d.offsetWidth; d.classList.add("kilat");
}

// ---------------------------------------------------------------------------------------------
function gambarMatriks(D, P) {
  const t = document.getElementById("matriks-djp");
  if (!t) return;
  t.replaceChildren(
    el("thead", {}, el("tr", {}, el("th", { scope: "col" }, "Proses bisnis"), ...D.produk.map((p) => el("th", { scope: "col", title: p.nama }, el("abbr", { title: p.nama }, p.id))))),
    el("tbody", {}, ...D.proses.map((x, i) => el("tr", {},
      el("th", { scope: "row" }, el("button", { type: "button", class: "mx-proses", onclick: () => bukaProses(x.id) }, el("span", {}, String(i + 1).padStart(2, "0")), x.nama)),
      ...D.produk.map((p) => {
        const k = x.masuk.findIndex((m) => m.p === p.id);
        if (k < 0) return el("td", { class: "mx-kosong" }, el("span", { "aria-label": "tidak terkait" }, ""));
        const m = x.masuk[k];
        return el("td", {}, el("i", { class: `mx-titik ${k === 0 ? "utama" : "dukung"}`, tabindex: "0", title: `${p.nama}: ${m.c}`, "aria-label": `${p.nama}, ${k === 0 ? "titik masuk utama" : "pendukung"}` }));
      })))),
    el("caption", {}, "Titik besar menandai produk yang menjadi titik masuk utama; titik kecil menandai produk pendukung. Arahkan kursor ke titik untuk membaca perannya, atau klik nama proses untuk membuka rinciannya."));
  const ket = document.getElementById("produk-djp");
  if (ket) ket.replaceChildren(...D.produk.map((p) => el("li", {}, el("b", {}, p.id), el("a", { href: p.tautan }, p.nama), el("small", {}, p.en))));
}

// ---------------------------------------------------------------------------------------------
function gambarRincian(D, P) {
  const wadah = document.getElementById("daftar-djp");
  if (!wadah) return;
  wadah.replaceChildren(...D.proses.map((x, i) => {
    const unit = Object.entries(x.unit || {});
    return el("details", { class: "pd-kartu", id: `pd-${x.id}`, open: i === 0 ? "" : null },
      el("summary", {},
        el("span", { class: "pd-no" }, String(i + 1).padStart(2, "0")),
        el("span", { class: "pd-judul" }, el("b", {}, x.nama), el("i", {}, x.en), el("span", {}, x.ringkas)),
        el("span", { class: "pd-meta" }, el("span", {}, `${x.alur.length} tahap`), el("span", {}, `${x.masuk.length} titik masuk`)),
        el("span", { class: "pd-panah", "aria-hidden": "true" })),
      el("div", { class: "pd-isi" },
        el("section", { class: "pd-alur", "aria-label": "Alur kerja dan dokumen" },
          el("h4", {}, "Alur kerja dan dokumen", el("small", {}, "workflow and documents")),
          el("ol", {}, ...x.alur.map((a, j) => el("li", { style: `--j:${j}` },
            el("span", { class: "pd-titik", "aria-hidden": "true" }, String(j + 1)),
            el("div", {}, el("b", {}, a.l), a.waktu ? el("span", { class: "pd-waktu" }, a.waktu) : null, el("p", {}, a.d),
              a.dok?.length ? el("ul", { class: "pd-dok", "aria-label": "Dokumen" }, ...a.dok.map((d) => el("li", {}, d))) : null))))),
        el("div", { class: "pd-samping" },
          el("section", {}, el("h4", {}, "Unit dan penanggung jawab", el("small", {}, "units and PIC")),
            el("dl", { class: "pd-unit" }, ...unit.flatMap(([k, v]) => [el("dt", {}, NAMA_JENJANG[k] || k), el("dd", {}, el("ul", {}, ...v.map((u) => el("li", {}, u))))])),
            el("p", { class: "pd-pic" }, el("span", { class: "pd-label" }, "PIC"), x.pic.join("; "))),
          el("section", {}, el("h4", {}, "Dasar hukum", el("small", {}, "legal basis")),
            el("ul", { class: "pd-dasar" }, ...x.dasar.map((d) => el("li", {}, el("b", {}, d.kode), el("span", {}, d.judul))))),
          x.sistem ? el("section", {}, el("h4", {}, "Sistem yang dipakai", el("small", {}, "systems")), el("ul", { class: "pd-dok" }, ...x.sistem.map((s) => el("li", {}, s)))) : null)),
      el("div", { class: "pd-bawah" },
        el("section", { class: "pd-masuk" }, el("h4", {}, "Titik masuk Rasi", el("small", {}, "where this site plugs in")),
          el("ul", {}, ...x.masuk.map((m, k) => { const p = P.get(m.p); return el("li", { class: k === 0 ? "utama" : "" }, el("a", { class: "pd-produk", href: p?.tautan || "#" }, el("em", {}, m.p), p?.nama || m.p), el("p", {}, m.c)); }))),
        el("section", { class: "pd-hasil" }, el("h4", {}, "Keluaran yang diperkaya", el("small", {}, "outputs")), el("ul", {}, ...x.keluaran.map((k) => el("li", {}, k))),
          el("h4", {}, "Batas dan pengaman", el("small", {}, "limits and safeguards")), el("ul", { class: "pd-batas" }, ...x.batas.map((k) => el("li", {}, k))))));
  }));
  const tombol = document.getElementById("buka-semua-djp");
  tombol?.addEventListener("click", () => {
    const buka = tombol.getAttribute("aria-pressed") !== "true";
    tombol.setAttribute("aria-pressed", String(buka)); tombol.textContent = buka ? "Tutup semua" : "Buka semua";
    wadah.querySelectorAll("details.pd-kartu").forEach((d) => (d.open = buka));
  });
}
