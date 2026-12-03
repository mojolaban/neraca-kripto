// Halaman Analisis: jaringan counterparty, negara tujuan, periode kebijakan,
// kalender, komposisi aset, konsentrasi, dan paparan risiko — semuanya dihitung
// di peramban dari data/arus.json (agregat bulanan, tanpa alamat individual).
import { rupiah, dolar, sumbu, bilangan, persen, el, svg, ambilJson, buatTip, barisTip } from "./umum.js";
import { pasang, ikon, pasangSegmen, pasangUngkap, saatTerlihat, hitungNaik, muat, salin } from "./antarmuka.js";
import { grafikGaris, formatPorsi, namaBulan } from "./tren.js";
import { saring, jaringan, metrikJaringan, perYurisdiksi, perPeriode, kalender, kategoriAset, konsentrasiTahunan, paparanRisiko, jenisLawan } from "../inti/analisis.js";

const $ = (id) => document.getElementById(id);
const kurangiGerak = matchMedia("(prefers-reduced-motion: reduce)").matches;
const NAMA_RANTAI = { ethereum: "Ethereum", polygon: "Polygon", arbitrum: "Arbitrum", tron: "TRON", bitcoin: "Bitcoin" };
const NEGARA = {
  GLOBAL: "Global", SC: "Seychelles", AE: "Uni Emirat Arab", SG: "Singapura", US: "Amerika Serikat", KR: "Korea Selatan",
  TH: "Thailand", GB: "Inggris", VG: "British Virgin Islands", LU: "Luksemburg", IN: "India", HK: "Hong Kong", ID: "Indonesia", "?": "Tidak diketahui",
};
const WARNA = { asing: "#1F6FD1", id: "#0E9384", protokol: "#8E5CD9", risiko: "#B42318", tak: "#8392A7", lain: "#B9C3D0" };
const NAMA_JENIS = { asing: "Exchange luar negeri", id: "Exchange lokal lain", protokol: "Protokol (DeFi, bridge, mixer)", risiko: "Alamat berisiko", tak: "Wallet tanpa label", lain: "Lainnya" };
const WARNA_ASET = { "stablecoin-usd": "#1F6FD1", "stablecoin-idr": "#0E9384", btc: "#E0651F", eth: "#8E5CD9", lain: "#8392A7" };

const S = { periode: "semua", rantai: null, mata: "usd", arah: "total", pilih: null };
let D = null; // { baris, aset, entitas, periode, asetKonf, neraca }

const uang = (x) => (S.mata === "idr" ? rupiah(x) : dolar(x));
/** Baris dalam mata uang terpilih: kolom 4/7 selalu berisi nilai yang dipakai. */
function barisMata(B) { return S.mata === "idr" ? B.map((b) => [b[0], b[1], b[2], b[3], b[5], b[5], b[6], b[8], b[8], b[9]]) : B; }
function rentangPeriode() {
  if (S.periode === "semua") return {};
  if (S.periode.startsWith("th-")) { const t = S.periode.slice(3); return { mulai: `${t}-01`, akhir: `${t}-12` }; }
  const p = D.periode.periode.find((x) => x.id === S.periode);
  return { mulai: p.mulai.slice(0, 7), akhir: p.akhir.slice(0, 7) };
}
const barisAktif = () => barisMata(saring(D.baris, { ...rentangPeriode(), rantai: S.rantai }));
const barisSemuaWaktu = () => barisMata(saring(D.baris, { rantai: S.rantai }));
const nilaiArah = (o) => (S.arah === "masuk" ? o.masuk : S.arah === "keluar" ? o.keluar : o.masuk + o.keluar);

// ---------------------------------------------------------------------------
// Bilah filter

function pasangSaring() {
  const pilih = $("pilih-periode");
  const tahun = [...new Set(D.baris.map((b) => b[0].slice(0, 4)))].sort();
  pilih.replaceChildren(
    el("option", { value: "semua" }, "Semua waktu"),
    el("optgroup", { label: "Periode kebijakan" }, D.periode.periode.map((p) => el("option", { value: p.id }, p.nama))),
    el("optgroup", { label: "Tahun" }, tahun.map((t) => el("option", { value: `th-${t}` }, t))));
  pilih.addEventListener("change", () => { S.periode = pilih.value; S.pilih = null; gambarSaring(); });
  const rantai = [...new Set(D.baris.map((b) => b[2]))].sort();
  S.rantai = new Set(rantai);
  const wadah = $("saring-rantai");
  wadah.replaceChildren(...rantai.map((r) => el("button", { type: "button", "aria-pressed": "true", "data-r": r }, NAMA_RANTAI[r] || r)));
  wadah.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
    const aktif = b.getAttribute("aria-pressed") === "true";
    if (aktif && S.rantai.size === 1) return; // minimal satu chain
    b.setAttribute("aria-pressed", String(!aktif));
    S.rantai[aktif ? "delete" : "add"](b.dataset.r);
    S.pilih = null;
    gambarSemua();
  }));
  pasangSegmen($("seg-mata"), (b) => { S.mata = b.dataset.mata; gambarSemua(); });
  pasangSegmen($("seg-arah"), (b) => { S.arah = b.dataset.arah; gambarJaringan(); });
}

function gambarSaring() {
  const B = barisAktif();
  const bulan = new Set(B.map((b) => b[0]));
  $("ringkas-saring").textContent = `${bilangan(bulan.size)} bulan, ${bilangan(S.rantai.size)} chain`;
  gambarKpi(B); gambarJaringan(); gambarYurisdiksi(B); gambarRisiko(B);
}
function gambarSemua() { gambarSaring(); gambarPeriode(); gambarKalender(); gambarAset(); gambarHhi(); }

// ---------------------------------------------------------------------------
// KPI

function tingkatHhi(h) { return h > 2500 ? "sangat terkonsentrasi" : h >= 1500 ? "konsentrasi sedang" : "tidak terkonsentrasi"; }

function gambarKpi(B) {
  const jar = jaringan(B, D.entitas);
  const m = metrikJaringan(jar);
  const total = jar.simpul.filter((s) => s.sisi === "lokal").reduce((a, s) => a + s.masuk + s.keluar, 0);
  const kartu = [
    ["Total arus teramati", total, uang, "seluruh counterparty, masuk dan keluar"],
    ["Exchange lokal aktif", m.simpul_lokal, bilangan, "yang bertransaksi pada periode ini"],
    ["Counterparty berlabel", m.simpul_lawan, bilangan, `kepadatan jaringan sebesar ${persen(m.kepadatan, 0)}`],
    ["HHI counterparty", m.hhi_lawan, (x) => bilangan(Math.round(x)), tingkatHhi(m.hhi_lawan)],
    ["Porsi lima terbesar", m.porsi_top5, (x) => persen(x, 0), "dari nilai counterparty berlabel"],
    ["Melalui wallet tanpa label", m.porsi_tak_berlabel, (x) => persen(x, 0), "dari total arus yang teramati"],
    ["Hubungan dua arah", m.timbal_balik, (x) => persen(x, 0), "exchange luar negeri dengan arus masuk dan keluar"],
    ["Selisih neto dengan luar negeri", m.neto_asing, (x) => `${x >= 0 ? "+" : "−"}${uang(Math.abs(x))}`, m.neto_asing >= 0 ? "arus masuk ke Indonesia lebih besar" : "arus keluar dari Indonesia lebih besar"],
  ];
  $("kpi").replaceChildren(...kartu.map(([nama, v, f, sub]) => {
    const n = el("b", {}, f(0));
    const d = el("div", { class: "metrik-kartu" }, el("span", {}, nama), n, el("small", {}, sub));
    hitungNaik(n, v, f, 1100);
    return d;
  }));
}

// ---------------------------------------------------------------------------
// Peta jaringan (sankey bipartit)

function gambarJaringan() {
  const wadah = $("grafik-jaringan");
  wadah.replaceChildren();
  const B = barisAktif();
  const jar = jaringan(B, D.entitas);
  const lokal = jar.simpul.filter((s) => s.sisi === "lokal" && nilaiArah(s) > 0).sort((a, b) => nilaiArah(b) - nilaiArah(a));
  let lawan = jar.simpul.filter((s) => s.sisi === "lawan" && nilaiArah(s) > 0);
  const URUT = { asing: 0, id: 1, protokol: 2, risiko: 3, lain: 4, tak: 5 };
  const berlabel = lawan.filter((s) => s.jenis !== "tak").sort((a, b) => nilaiArah(b) - nilaiArah(a));
  const MAKS = 16;
  const sisa = berlabel.slice(MAKS);
  lawan = [...berlabel.slice(0, MAKS), ...lawan.filter((s) => s.jenis === "tak")];
  const idSisa = new Set(sisa.map((s) => s.id));
  if (sisa.length) lawan.push({ id: "L|lainnya", sisi: "lawan", jenis: "lain", nama: `${sisa.length} counterparty lain`, yurisdiksi: "", masuk: sisa.reduce((a, s) => a + s.masuk, 0), keluar: sisa.reduce((a, s) => a + s.keluar, 0), n: sisa.reduce((a, s) => a + s.n, 0) });
  lawan.sort((a, b) => URUT[a.jenis] - URUT[b.jenis] || nilaiArah(b) - nilaiArah(a));
  // gabungkan sisi ke "lainnya"
  const sisiMap = new Map();
  for (const x of jar.sisi) {
    const ke = idSisa.has(x.ke) ? "L|lainnya" : x.ke;
    const k = `${x.dari}>${ke}`;
    const o = sisiMap.get(k) || sisiMap.set(k, { dari: x.dari, ke, masuk: 0, keluar: 0, n: 0 }).get(k);
    o.masuk += x.masuk; o.keluar += x.keluar; o.n += x.n;
  }
  const sisi = [...sisiMap.values()].filter((x) => nilaiArah(x) > 0);
  if (!lokal.length || !sisi.length) { wadah.append(el("p", { class: "kosong-tabel" }, "Tidak ada transfer yang sesuai dengan filter ini.")); $("detail-simpul").replaceChildren(); return; }

  const W = Math.max(320, wadah.clientWidth || 800), sempit = W < 640;
  const labelKiri = sempit ? 92 : 150, labelKanan = sempit ? 110 : 210, lebarSimpul = 12, celah = 8;
  const nMaks = Math.max(lokal.length, lawan.length);
  const minT = sempit ? 16 : 24, atasJ = 26;
  const H = Math.max(380, Math.min(900, nMaks * (minT + celah + 10) + atasJ + 20));
  // skala: simpul kecil dijaga minimal setinggi label, sisanya dibagi proporsional
  const skala = (daftar) => {
    const ruang = H - atasJ - 10 - celah * (daftar.length - 1);
    let kecil = new Set(), k = 0;
    for (let i = 0; i < 4; i++) {
      const besar = daftar.filter((s) => !kecil.has(s));
      k = (ruang - kecil.size * minT) / Math.max(1e-9, besar.reduce((a, s) => a + nilaiArah(s), 0));
      kecil = new Set(daftar.filter((s) => nilaiArah(s) * k < minT));
    }
    return k;
  };
  const k = Math.min(skala(lokal), skala(lawan));
  const xKiri = labelKiri, xKanan = W - labelKanan - lebarSimpul;
  const letak = (daftar, x) => {
    const tinggi = daftar.map((s) => Math.max(minT, nilaiArah(s) * k));
    const jumlah = tinggi.reduce((a, b) => a + b, 0) + celah * (daftar.length - 1);
    let y = atasJ + Math.max(0, (H - atasJ - 10 - jumlah) / 2);
    return daftar.map((s, i) => { const o = { s, x, y, h: tinggi[i], pakai: 0 }; y += tinggi[i] + celah; return o; });
  };
  const LK = letak(lokal, xKiri), LN = letak(lawan, xKanan);
  const posisi = new Map([...LK, ...LN].map((p) => [p.s.id, p]));
  const s = svg("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": `Peta jaringan: ${lokal.length} exchange lokal dan ${lawan.length} kelompok counterparty` });
  const gSisi = svg("g", { class: "sisi-jaringan" }), gSimpul = svg("g");
  s.append(gSisi, gSimpul);
  const tip = buatTip(wadah);
  const urutSisi = sisi.sort((a, b) => nilaiArah(b) - nilaiArah(a));
  // tumpuk pita di dalam simpul sesuai urutan tujuan agar tidak saling silang berlebihan
  const urutTujuan = new Map(lawan.map((l, i) => [l.id, i])), urutAsal = new Map(lokal.map((l, i) => [l.id, i]));
  const sisiKiri = [...urutSisi].sort((a, b) => urutTujuan.get(a.ke) - urutTujuan.get(b.ke));
  const sisiKanan = [...urutSisi].sort((a, b) => urutAsal.get(a.dari) - urutAsal.get(b.dari));
  const offKiri = new Map(), offKanan = new Map();
  for (const x of sisiKiri) { const p = posisi.get(x.dari); const t = (nilaiArah(x) / nilaiArah(p.s)) * p.h; offKiri.set(x, [p.y + p.pakai, t]); p.pakai += t; }
  for (const x of sisiKanan) { const p = posisi.get(x.ke); const t = (nilaiArah(x) / nilaiArah(p.s)) * p.h; offKanan.set(x, [p.y + p.pakai, t]); p.pakai += t; }
  const elSisi = [];
  urutSisi.forEach((x, i) => {
    const [y0, t0] = offKiri.get(x), [y1, t1] = offKanan.get(x);
    const x0 = xKiri + lebarSimpul, x1 = xKanan, mx = (x0 + x1) / 2;
    const d = `M${x0},${y0}C${mx},${y0} ${mx},${y1} ${x1},${y1}L${x1},${y1 + t1}C${mx},${y1 + t1} ${mx},${y0 + t0} ${x0},${y0 + t0}Z`;
    const jenis = posisi.get(x.ke).s.jenis;
    const p = svg("path", { class: "pita", d, fill: WARNA[jenis], style: `--i:${i}`, "data-dari": x.dari, "data-ke": x.ke });
    gSisi.append(p);
    if (S.arah !== "total" && !kurangiGerak && t0 > 1.5) {
      const tengah = `M${x0},${y0 + t0 / 2}C${mx},${y0 + t0 / 2} ${mx},${y1 + t1 / 2} ${x1},${y1 + t1 / 2}`;
      gSisi.append(svg("path", { class: `aliran ${S.arah}`, d: tengah, "data-dari": x.dari, "data-ke": x.ke, "stroke-width": Math.min(2, Math.max(1, t0 / 4)) }));
    }
    elSisi.push(p);
    p.addEventListener("pointerenter", (e) => {
      const a = posisi.get(x.dari).s, b = posisi.get(x.ke).s;
      const r = wadah.getBoundingClientRect();
      tip.tampil([el("div", { class: "judul" }, `${a.nama} ↔ ${b.nama}`), barisTip("var(--masuk-gelap)", "Masuk ke exchange lokal", uang(x.masuk)), barisTip("var(--keluar-gelap)", "Keluar dari exchange lokal", uang(x.keluar)), el("div", { class: "kaki-tip" }, `${bilangan(x.n)} transfer`)], e.clientX - r.left, e.clientY - r.top - 20);
    });
    p.addEventListener("pointermove", (e) => { const r = wadah.getBoundingClientRect(); tip.geser(e.clientX - r.left, e.clientY - r.top - 20); });
    p.addEventListener("pointerleave", () => tip.sembunyi());
  });
  const tandai = (id) => {
    wadah.classList.toggle("fokus", !!id);
    gSisi.querySelectorAll("path").forEach((p) => p.classList.toggle("aktif", !!id && (p.dataset.dari === id || p.dataset.ke === id)));
    gSimpul.querySelectorAll(".simpul").forEach((g) => {
      const terkait = !id || g.dataset.id === id || sisi.some((x) => (x.dari === id && x.ke === g.dataset.id) || (x.ke === id && x.dari === g.dataset.id));
      g.classList.toggle("redup", !terkait);
    });
  };
  for (const p of [...LK, ...LN]) {
    const kiri = p.x === xKiri;
    const warna = kiri ? "#0B1B2E" : WARNA[p.s.jenis];
    const g = svg("g", { class: "simpul", tabindex: 0, role: "button", "data-id": p.s.id, "aria-label": `${p.s.nama}: ${uang(nilaiArah(p.s))}` });
    g.append(svg("rect", { x: p.x, y: p.y, width: lebarSimpul, height: p.h, rx: 3, fill: warna }));
    const tx = kiri ? p.x - 10 : p.x + lebarSimpul + 10;
    const nama = p.s.nama.length > (sempit ? 14 : 26) ? p.s.nama.slice(0, sempit ? 13 : 25) + "…" : p.s.nama;
    g.append(svg("text", { class: "label-simpul", x: tx, y: p.y + p.h / 2 - (sempit ? 0 : 1), "text-anchor": kiri ? "end" : "start", "dominant-baseline": sempit ? "middle" : "auto" }, nama));
    if (!sempit) g.append(svg("text", { class: "sub-simpul", x: tx, y: p.y + p.h / 2 + 12, "text-anchor": kiri ? "end" : "start" }, `${uang(nilaiArah(p.s))}${!kiri && p.s.yurisdiksi && p.s.yurisdiksi !== "—" && p.s.yurisdiksi !== "?" ? `  ·  ${NEGARA[p.s.yurisdiksi] || p.s.yurisdiksi}` : ""}`));
    g.append(svg("rect", { class: "target", x: kiri ? 0 : p.x - 4, y: p.y - celah / 2, width: kiri ? p.x + lebarSimpul + 4 : W - p.x + 4, height: p.h + celah }));
    gSimpul.append(g);
    g.addEventListener("pointerenter", () => { if (!S.pilih) tandai(p.s.id); });
    g.addEventListener("pointerleave", () => { if (!S.pilih) tandai(null); });
    const pilih = () => { S.pilih = S.pilih === p.s.id ? null : p.s.id; tandai(S.pilih); detail(S.pilih ? p.s : null, sisi, posisi); };
    g.addEventListener("click", pilih);
    g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pilih(); } });
    g.addEventListener("focus", () => { if (!S.pilih) tandai(p.s.id); });
    g.addEventListener("blur", () => { if (!S.pilih) tandai(null); });
  }
  s.append(svg("text", { class: "label-sisi", x: xKiri + lebarSimpul, y: 12, "text-anchor": "end" }, "Exchange lokal"), svg("text", { class: "label-sisi", x: xKanan, y: 12 }, "Counterparty"));
  wadah.prepend(s);
  if (S.pilih && posisi.has(S.pilih)) { tandai(S.pilih); detail(posisi.get(S.pilih).s, sisi, posisi); } else { S.pilih = null; detail(null, sisi, posisi); }
  const ada = new Set(lawan.map((l) => l.jenis));
  $("legenda-jaringan").replaceChildren(...["asing", "id", "protokol", "risiko", "tak", "lain"].filter((j) => ada.has(j)).map((j) => el("span", {}, el("i", { style: `background:${WARNA[j]}` }), NAMA_JENIS[j])),
    el("span", { class: "kanan" }, S.arah === "total" ? "Ketebalan garis menunjukkan total arus masuk dan keluar" : S.arah === "masuk" ? "Ketebalan garis menunjukkan arus masuk ke exchange lokal" : "Ketebalan garis menunjukkan arus keluar dari exchange lokal"));
}

function detail(simpul, sisi, posisi) {
  const panel = $("detail-simpul");
  if (!simpul) {
    panel.replaceChildren(el("div", { class: "detail-kosong" }, ikon("target", 22), el("p", {}, "Klik salah satu node untuk melihat rincian hubungannya, lalu klik sekali lagi untuk menutupnya.")));
    return;
  }
  const terkait = sisi.filter((x) => x.dari === simpul.id || x.ke === simpul.id).map((x) => ({ x, lain: posisi.get(x.dari === simpul.id ? x.ke : x.dari).s })).sort((a, b) => nilaiArah(b.x) - nilaiArah(a.x));
  const neto = simpul.masuk - simpul.keluar;
  panel.replaceChildren(
    el("div", { class: "detail-kepala" }, el("span", { class: "lencana", "data-s": simpul.sisi === "lokal" ? "id" : simpul.jenis }, simpul.sisi === "lokal" ? "Exchange lokal" : NAMA_JENIS[simpul.jenis]), el("h4", {}, simpul.nama),
      simpul.yurisdiksi && !["—", "?", "ID"].includes(simpul.yurisdiksi) ? el("small", {}, NEGARA[simpul.yurisdiksi] || simpul.yurisdiksi) : null),
    el("dl", { class: "detail-angka" },
      el("div", {}, el("dt", {}, "Masuk ke exchange lokal"), el("dd", {}, uang(simpul.masuk))),
      el("div", {}, el("dt", {}, "Keluar dari exchange lokal"), el("dd", {}, uang(simpul.keluar))),
      el("div", {}, el("dt", {}, "Neto"), el("dd", { class: neto >= 0 ? "naik" : "turun" }, `${neto >= 0 ? "+" : "−"}${uang(Math.abs(neto))}`)),
      el("div", {}, el("dt", {}, "Transfer"), el("dd", {}, bilangan(simpul.n)))),
    el("h5", {}, `Terhubung dengan ${terkait.length} ${simpul.sisi === "lokal" ? "counterparty" : "exchange lokal"}`),
    el("ul", { class: "daftar-terkait" }, terkait.slice(0, 10).map(({ x, lain }) => {
      const p = nilaiArah(simpul) ? nilaiArah(x) / nilaiArah(simpul) : 0;
      return el("li", {}, el("span", {}, lain.nama), el("b", {}, persen(p, 0)), el("i", { style: `width:${p * 100}%;background:${WARNA[lain.jenis] || "#0B1B2E"}` }));
    })));
  panel.classList.remove("muncul-detail"); void panel.offsetWidth; panel.classList.add("muncul-detail");
}

// ---------------------------------------------------------------------------
// Negara tujuan: batang divergen

function gambarYurisdiksi(B) {
  const wadah = $("grafik-yurisdiksi");
  const Y = perYurisdiksi(B, D.entitas);
  if (!Y.length) { wadah.replaceChildren(el("p", { class: "kosong-tabel" }, "Belum ada transfer dengan exchange luar negeri berlabel yang sesuai dengan filter ini.")); return; }
  const maks = Math.max(...Y.map((y) => Math.max(y.masuk, y.keluar)));
  const tip = buatTip(wadah);
  const baris = Y.map((y) => {
    const neto = y.masuk - y.keluar;
    const bk = el("i", { class: "bk" }), bm = el("i", { class: "bm" });
    const r = el("div", { class: "baris-div", tabindex: 0 },
      el("div", { class: "nama-div" }, el("b", {}, NEGARA[y.yurisdiksi] || y.yurisdiksi), el("small", {}, y.layanan.slice(0, 3).join(", ") + (y.layanan.length > 3 ? ` +${y.layanan.length - 3}` : ""))),
      el("div", { class: "sisi-kiri" }, el("span", {}, uang(y.keluar)), bk),
      el("div", { class: "sisi-kanan" }, bm, el("span", {}, uang(y.masuk))),
      el("div", { class: `neto ${neto >= 0 ? "naik" : "turun"}` }, `${neto >= 0 ? "+" : "−"}${uang(Math.abs(neto))}`));
    r._lebar = [y.keluar / maks, y.masuk / maks];
    r._bk = bk; r._bm = bm;
    const tampil = () => { const k = wadah.getBoundingClientRect(), q = r.getBoundingClientRect(); tip.tampil([el("div", { class: "judul" }, NEGARA[y.yurisdiksi] || y.yurisdiksi), barisTip("var(--masuk-gelap)", "Masuk", uang(y.masuk)), barisTip("var(--keluar-gelap)", "Keluar", uang(y.keluar)), el("div", { class: "kaki-tip" }, `${y.layanan.join(", ")}. ${bilangan(y.n)} transfer.`)], q.left - k.left + q.width / 2, q.top - k.top - 8); };
    r.addEventListener("pointerenter", tampil); r.addEventListener("focus", tampil);
    r.addEventListener("pointerleave", () => tip.sembunyi()); r.addEventListener("blur", () => tip.sembunyi());
    return r;
  });
  wadah.replaceChildren(el("div", { class: "kepala-div" }, el("span", {}, "Negara"), el("span", {}, "Keluar"), el("span", {}, "Masuk"), el("span", {}, "Neto")), ...baris, tip.elemen);
  saatTerlihat(wadah, () => baris.forEach((r, i) => setTimeout(() => { r._bk.style.width = `${r._lebar[0] * 100}%`; r._bm.style.width = `${r._lebar[1] * 100}%`; }, kurangiGerak ? 0 : i * 50)));
}

// ---------------------------------------------------------------------------
// Periode: garis waktu dengan pita periode dan penanda peristiwa

function gambarPeriode() {
  const wadah = $("grafik-periode");
  wadah.replaceChildren();
  const K = kalender(barisSemuaWaktu());
  if (!K.length) return;
  // lengkapi bulan kosong agar sumbu waktu jujur
  const bulan = [];
  for (let [y, m] = K[0].bulan.split("-").map(Number); `${y}-${String(m).padStart(2, "0")}` <= K[K.length - 1].bulan; m === 12 ? (y++, m = 1) : m++) bulan.push(`${y}-${String(m).padStart(2, "0")}`);
  const per = new Map(K.map((k) => [k.bulan, k]));
  const data = bulan.map((b) => per.get(b) || { bulan: b, asing_masuk: 0, asing_keluar: 0 });
  const W = Math.max(320, wadah.clientWidth || 1000), H = W < 600 ? 300 : 360;
  const kiri = W < 600 ? 46 : 64, kanan = 12, atas = 34, bawah = 30;
  const maks = Math.max(1, ...data.flatMap((d) => [d.asing_masuk, d.asing_keluar]));
  const langkah = langkahBulat(maks / 4), puncak = Math.ceil(maks / langkah) * langkah;
  const n = data.length;
  const x = (i) => kiri + (n === 1 ? 0.5 : i / (n - 1)) * (W - kiri - kanan);
  const xb = (b) => { const i = bulan.indexOf(b); if (i >= 0) return x(i); return b < bulan[0] ? kiri : W - kanan; };
  const y = (v) => H - bawah - (v / puncak) * (H - atas - bawah);
  const s = svg("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "Garis waktu arus dengan exchange luar negeri, dilengkapi pita periode kebijakan dan penanda peristiwa penting" });
  // pita periode
  D.periode.periode.forEach((p, i) => {
    const a = p.mulai.slice(0, 7), z = p.akhir.slice(0, 7);
    if (z < bulan[0] || a > bulan[n - 1]) return;
    const x0 = xb(a < bulan[0] ? bulan[0] : a), x1 = xb(z > bulan[n - 1] ? bulan[n - 1] : z);
    s.append(svg("rect", { class: `pita-periode p${i % 2}`, x: x0, y: atas - 22, width: Math.max(1, x1 - x0), height: H - bawah - atas + 22 }));
    if (x1 - x0 > 46) s.append(svg("text", { class: "label-periode", x: x0 + 6, y: atas - 8 }, p.singkat));
  });
  for (let v = 0; v <= puncak + 1e-9; v += langkah) s.append(svg("line", { class: v ? "kisi-garis" : "dasar", x1: kiri, x2: W - kanan, y1: y(v), y2: y(v) }), svg("text", { x: kiri - 10, y: y(v) + 4, "text-anchor": "end" }, sumbu(v, S.mata)));
  let xa = -Infinity;
  bulan.forEach((b, i) => { if (b.endsWith("-01") || i === 0) { if (x(i) - xa < 36) return; xa = x(i); s.append(svg("text", { x: x(i), y: H - 8, "text-anchor": i === 0 ? "start" : "middle" }, b.slice(0, 4))); } });
  // penanda peristiwa
  const peristiwa = D.periode.peristiwa.filter((p) => p.tanggal.slice(0, 7) >= bulan[0] && p.tanggal.slice(0, 7) <= bulan[n - 1]);
  peristiwa.forEach((p, i) => {
    const xx = xb(p.tanggal.slice(0, 7));
    s.append(svg("line", { class: `penanda ${p.jenis}`, x1: xx, x2: xx, y1: atas, y2: H - bawah }),
      svg("g", { class: `pin ${p.jenis}` }, svg("circle", { cx: xx, cy: atas + 2, r: 8 }), svg("text", { x: xx, y: atas + 6, "text-anchor": "middle" }, String(i + 1))));
  });
  for (const [k, w] of [["asing_masuk", "var(--masuk)"], ["asing_keluar", "var(--keluar)"]]) {
    const d = data.map((r, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(r[k]).toFixed(1)}`).join("");
    const p = svg("path", { class: "gambar-garis", d, fill: "none", stroke: w, "stroke-width": 2, "stroke-linejoin": "round" });
    s.append(p);
    requestAnimationFrame(() => p.style.setProperty("--p", p.getTotalLength()));
  }
  const silang = svg("line", { class: "silang", y1: atas, y2: H - bawah });
  const tm = svg("circle", { class: "titik-silang", r: 4.5, fill: "var(--masuk)", stroke: "#fff", "stroke-width": 2 });
  const tk = svg("circle", { class: "titik-silang", r: 4.5, fill: "var(--keluar)", stroke: "#fff", "stroke-width": 2 });
  const tangkap = svg("rect", { x: kiri, y: atas, width: W - kiri - kanan, height: H - atas - bawah, fill: "transparent", tabindex: 0, "aria-label": "Arahkan kursor atau gunakan tombol panah untuk melihat nilai setiap bulan" });
  s.append(silang, tm, tk, tangkap);
  wadah.prepend(s);
  const tip = buatTip(wadah);
  let aktif = n - 1;
  const tampil = (i) => {
    aktif = Math.max(0, Math.min(n - 1, i));
    const r = data[aktif], xx = x(aktif), skala = wadah.clientWidth / W;
    silang.setAttribute("x1", xx); silang.setAttribute("x2", xx);
    tm.setAttribute("cx", xx); tm.setAttribute("cy", y(r.asing_masuk)); tk.setAttribute("cx", xx); tk.setAttribute("cy", y(r.asing_keluar));
    const p = D.periode.periode.find((q) => r.bulan >= q.mulai.slice(0, 7) && r.bulan <= q.akhir.slice(0, 7));
    const ev = peristiwa.filter((e) => e.tanggal.slice(0, 7) === r.bulan);
    tip.tampil([el("div", { class: "judul" }, new Date(`${r.bulan}-01T00:00:00Z`).toLocaleDateString("id-ID", { month: "long", year: "numeric", timeZone: "UTC" })),
      barisTip("var(--masuk-gelap)", "Masuk", uang(r.asing_masuk)), barisTip("var(--keluar-gelap)", "Keluar", uang(r.asing_keluar)),
      el("div", { class: "kaki-tip" }, [p ? `Periode: ${p.nama}.` : "", ...ev.map((e) => ` ${e.nama}.`)].join(""))], xx * skala > wadah.clientWidth / 2 ? xx * skala - 150 : xx * skala + 150, 6);
    [silang, tm, tk].forEach((e) => (e.style.opacity = 1));
  };
  const lepas = () => { tip.sembunyi(); [silang, tm, tk].forEach((e) => (e.style.opacity = "")); };
  tangkap.addEventListener("pointermove", (e) => { const r = s.getBoundingClientRect(); const px = ((e.clientX - r.left) / r.width) * W; tampil(Math.round(((px - kiri) / (W - kiri - kanan)) * (n - 1))); });
  tangkap.addEventListener("pointerleave", lepas);
  tangkap.addEventListener("focus", () => tampil(aktif)); tangkap.addEventListener("blur", lepas);
  tangkap.addEventListener("keydown", (e) => { if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); tampil(aktif + (e.key === "ArrowRight" ? 1 : -1)); } });
  $("daftar-peristiwa").replaceChildren(...peristiwa.map((p, i) => el("li", { class: p.jenis },
    el("b", {}, String(i + 1)),
    el("span", {}, new Date(`${p.tanggal}T00:00:00Z`).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })),
    p.sumber ? el("a", { href: p.sumber, rel: "noopener" }, p.nama) : el("span", {}, p.nama))));

  // kartu perbandingan periode
  const P = perPeriode(barisSemuaWaktu(), D.periode.periode).filter((p) => p.bulan > 0);
  const kartu = P.map((p, i) => {
    const sebelum = P[i - 1];
    const delta = (a, b) => (b ? (a - b) / b : null);
    const dm = sebelum ? delta(p.rata_asing_masuk, sebelum.rata_asing_masuk) : null;
    const dk = sebelum ? delta(p.rata_asing_keluar, sebelum.rata_asing_keluar) : null;
    const panah = (d) => d == null ? el("em", { class: "netral" }, "periode pertama") : el("em", { class: d >= 0 ? "naik" : "turun" }, `${d >= 0 ? "▲" : "▼"} ${persen(Math.abs(d), 0)} dibanding periode sebelumnya`);
    const sumberP = D.periode.periode.find((q) => q.id === p.id);
    return el("article", { class: "kartu-p" },
      el("header", {}, el("span", { class: "nomor" }, String(i + 1)), el("div", {}, el("h4", {}, p.nama), el("small", {}, `${tgl(p.mulai)} – ${p.akhir.startsWith("2099") ? "sekarang" : tgl(p.akhir)}, data tersedia untuk ${bilangan(p.bulan)} bulan`))),
      el("p", {}, sumberP.ringkas, " ", sumberP.sumber ? el("a", { href: sumberP.sumber, rel: "noopener" }, "Sumber") : ""),
      el("dl", {},
        el("div", {}, el("dt", {}, "Rata-rata masuk per bulan"), el("dd", {}, uang(p.rata_asing_masuk)), panah(dm)),
        el("div", {}, el("dt", {}, "Rata-rata keluar per bulan"), el("dd", {}, uang(p.rata_asing_keluar)), panah(dk)),
        el("div", {}, el("dt", {}, "Porsi exchange luar negeri"), el("dd", {}, persen(p.porsi_asing, 0)))));
  });
  $("kartu-periode").replaceChildren(...(kartu.length ? kartu : [el("p", { class: "kosong-tabel" }, "Belum ada data yang masuk ke dalam periode mana pun.")]));
}
const tgl = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
function langkahBulat(x) { const p = 10 ** Math.floor(Math.log10(x)); const m = x / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p; }

// ---------------------------------------------------------------------------
// Kalender aktivitas (heatmap tahun × bulan)

const RAMP = ["#EEF4FC", "#C7DCF5", "#8DB8EA", "#4E8FDC", "#1F6FD1", "#164E95"];
function gambarKalender() {
  const wadah = $("grafik-kalender");
  const K = kalender(barisSemuaWaktu());
  if (!K.length) { wadah.replaceChildren(); return; }
  const per = new Map(K.map((k) => [k.bulan, k.total]));
  const tahun = [...new Set(K.map((k) => k.bulan.slice(0, 4)))].sort();
  const nilai = [...per.values()].filter((v) => v > 0).sort((a, b) => a - b);
  const kuantil = (q) => nilai[Math.min(nilai.length - 1, Math.floor(q * nilai.length))];
  const batas = [0.2, 0.4, 0.6, 0.8, 0.95].map(kuantil);
  const kelas = (v) => (v <= 0 ? -1 : batas.findIndex((b) => v <= b) === -1 ? 5 : batas.findIndex((b) => v <= b));
  const BLN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  const tip = buatTip(wadah);
  const sel = [];
  const kisi = el("div", { class: "kisi-kalender", role: "table", "aria-label": "Kalender aktivitas bulanan" },
    el("div", { class: "kepala-kal", role: "row" }, el("span", {}), ...BLN.map((b) => el("span", { role: "columnheader" }, b))),
    ...tahun.map((t) => el("div", { class: "baris-kal", role: "row" }, el("b", { role: "rowheader" }, t), ...BLN.map((_, m) => {
      const b = `${t}-${String(m + 1).padStart(2, "0")}`;
      const v = per.get(b) || 0, c = kelas(v);
      const x = el("span", { class: "sel-kal", role: "cell", tabindex: v > 0 ? 0 : -1, style: `--w:${c < 0 ? "var(--garis-2)" : RAMP[c]}`, "aria-label": `${BLN[m]} ${t}: ${uang(v)}` });
      sel.push(x);
      const tampil = () => { const k = wadah.getBoundingClientRect(), q = x.getBoundingClientRect(); tip.tampil([el("div", { class: "judul" }, `${BLN[m]} ${t}`), barisTip("#4C9BFF", "Total arus teramati", uang(v))], q.left - k.left + q.width / 2, q.top - k.top - 8); };
      x.addEventListener("pointerenter", tampil); x.addEventListener("focus", tampil);
      x.addEventListener("pointerleave", () => tip.sembunyi()); x.addEventListener("blur", () => tip.sembunyi());
      return x;
    }))));
  const skala = el("div", { class: "skala-kal" }, el("span", {}, "Kecil"), ...RAMP.map((w) => el("i", { style: `background:${w}` })), el("span", {}, "Besar"));
  wadah.replaceChildren(kisi, skala, tip.elemen);
  saatTerlihat(kisi, () => sel.forEach((x, i) => setTimeout(() => x.classList.add("tampil"), kurangiGerak ? 0 : (i % 12) * 25 + Math.floor(i / 12) * 40)));
}

// ---------------------------------------------------------------------------
// Komposisi aset (100% bertumpuk per tahun)

function gambarAset() {
  const wadah = $("grafik-aset");
  const kat = D.periode.kategori_aset;
  const asetSaring = Object.fromEntries(Object.entries(D.aset || {}).filter(([k]) => S.rantai.has(k.split("|")[1])));
  const A = kategoriAset(asetSaring, kat, D.asetKonf);
  const id = Object.keys(kat);
  $("legenda-aset").replaceChildren(...id.map((k) => el("span", {}, el("i", { style: `background:${WARNA_ASET[k]}` }), kat[k].nama)), el("span", { class: "kanan" }, "porsi nilai dalam USD"));
  if (!A.length) { wadah.replaceChildren(el("p", { class: "kosong-tabel" }, "Belum ada data aset.")); return; }
  const tip = buatTip(wadah);
  const baris = A.map((r) => {
    const total = id.reduce((a, k) => a + r[k], 0) || 1;
    const seg = id.filter((k) => r[k] > 0).map((k) => {
      const p = r[k] / total;
      const s = el("span", { class: "seg", style: `--l:${p * 100}%;background:${WARNA_ASET[k]}`, tabindex: 0, "aria-label": `${r.tahun} ${kat[k].nama}: ${persen(p, 1)}` }, p >= 0.08 ? persen(p, 0) : "");
      const tampil = () => { const kw = wadah.getBoundingClientRect(), q = s.getBoundingClientRect(); tip.tampil([el("div", { class: "judul" }, `${r.tahun}, ${kat[k].nama}`), barisTip(WARNA_ASET[k], "Porsi", persen(p, 1)), barisTip(WARNA_ASET[k], "Nilai", dolar(r[k]))], q.left - kw.left + q.width / 2, q.top - kw.top - 8); };
      s.addEventListener("pointerenter", tampil); s.addEventListener("focus", tampil);
      s.addEventListener("pointerleave", () => tip.sembunyi()); s.addEventListener("blur", () => tip.sembunyi());
      return s;
    });
    return el("div", { class: "baris-aset" }, el("b", {}, r.tahun), el("div", { class: "tumpuk" }, ...seg), el("small", {}, dolar(total)));
  });
  wadah.replaceChildren(...baris, tip.elemen);
  saatTerlihat(wadah, () => wadah.classList.add("tampil"));
}

// ---------------------------------------------------------------------------
// HHI per tahun

const WARNA_KONS = ["#0B1B2E", "#5B7290", "#CBD5E1"];
function gambarHhi() {
  const wadah = $("grafik-hhi");
  wadah.replaceChildren();
  const T = konsentrasiTahunan(barisSemuaWaktu(), D.entitas).filter((t) => t.total > 0);
  $("legenda-hhi").replaceChildren(
    el("span", {}, el("i", { style: `background:${WARNA_KONS[0]}` }), "Counterparty terbesar"),
    el("span", {}, el("i", { style: `background:${WARNA_KONS[1]}` }), "Peringkat 2–5"),
    el("span", {}, el("i", { style: `background:${WARNA_KONS[2]}` }), "Lainnya"));
  if (!T.length) { wadah.append(el("p", { class: "bantu" }, "Belum ada transfer dengan counterparty berlabel pada filter ini.")); return; }
  const W = Math.max(300, wadah.clientWidth || 700), sempit = W < 560;
  const kiri = 48, kanan = sempit ? 78 : 200, tinggi = sempit ? 22 : 30, jarak = sempit ? 30 : 12, atas = sempit ? 22 : 6;
  const H = atas + T.length * (tinggi + jarak) - (sempit ? 12 : 0);
  const lebar = W - kiri - kanan;
  const s = svg("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "Porsi counterparty terbesar, peringkat 2 sampai 5, dan lainnya per tahun" });
  const tip = buatTip(wadah);
  T.forEach((t, i) => {
    const y = atas + i * (tinggi + jarak);
    const g = svg("g", { class: "kolom", tabindex: 0, "aria-label": `${t.tahun}: ${t.teratas[0]?.nama} ${persen(t.porsi_top1, 0)}, HHI ${bilangan(Math.round(t.hhi))}` });
    g.append(svg("text", { x: kiri - 10, y: y + tinggi / 2 + 4, "text-anchor": "end", class: "label-baris" }, t.tahun));
    let x0 = kiri;
    [t.porsi_top1, t.porsi_2_5, t.porsi_sisa].forEach((p, k) => {
      const w = p * lebar;
      if (w < 0.5) return;
      g.append(svg("rect", { x: x0, y, width: Math.max(0, w - (k < 2 ? 2 : 0)), height: tinggi, rx: 4, fill: WARNA_KONS[k] }));
      if (k === 0 && sempit) g.append(svg("text", { x: kiri, y: y - 6, class: "label-hhi" }, `${t.teratas[0].nama} ${persen(p, 0)}`));
      else if (k === 0 && w > 120) g.append(svg("text", { x: x0 + 10, y: y + tinggi / 2 + 4, class: "label-dalam" }, `${t.teratas[0].nama} ${persen(p, 0)}`));
      x0 += w;
    });
    const tingkat = t.hhi > 2500 ? "Sangat terkonsentrasi" : t.hhi >= 1500 ? "Cukup terkonsentrasi" : "Tersebar";
    g.append(svg("text", { x: W - kanan + 12, y: y + tinggi / 2 - 2, class: "label-tingkat" }, sempit ? bilangan(Math.round(t.hhi)) : tingkat),
      svg("text", { x: W - kanan + 12, y: y + tinggi / 2 + 12, class: "label-hhi" }, sempit ? "HHI" : `HHI ${bilangan(Math.round(t.hhi))} · ${bilangan(t.lawan)} pihak`));
    const tampil = () => {
      const k = wadah.getBoundingClientRect(), r = g.getBoundingClientRect();
      tip.tampil([el("div", { class: "judul" }, `Tahun ${t.tahun}`),
        ...t.teratas.map((x, n) => barisTip(n ? WARNA_KONS[1] : WARNA_KONS[0], x.nama, persen(x.pangsa, 1))),
        t.porsi_sisa > 0 ? barisTip(WARNA_KONS[2], `${bilangan(t.lawan - 5)} counterparty lainnya`, persen(t.porsi_sisa, 1)) : null,
        el("div", { class: "kaki-tip" }, `HHI ${bilangan(Math.round(t.hhi))}, ${tingkat.toLowerCase()}. Total ${uang(t.total)}.`)],
      r.left - k.left + Math.min(r.width / 2, 200), r.top - k.top + 4);
    };
    g.addEventListener("pointerenter", tampil); g.addEventListener("focus", tampil);
    g.addEventListener("pointerleave", () => tip.sembunyi()); g.addEventListener("blur", () => tip.sembunyi());
    s.append(g);
  });
  wadah.prepend(s);
}

// ---------------------------------------------------------------------------
// Paparan risiko

function gambarRisiko(B) {
  const R = paparanRisiko(B, D.entitas);
  const total = R.reduce((a, r) => a + r.masuk + r.keluar, 0);
  const kat = new Set(R.map((r) => r.kategori));
  $("kpi-risiko").replaceChildren(
    el("div", { class: "metrik-kartu" }, el("span", {}, "Nilai transfer dengan alamat berisiko"), el("b", {}, uang(total)), el("small", {}, "masuk dan keluar")),
    el("div", { class: "metrik-kartu" }, el("span", {}, "Exchange lokal yang terpapar"), el("b", {}, bilangan(new Set(R.map((r) => r.entitas)).size)), el("small", {}, "memiliki setidaknya satu kecocokan")),
    el("div", { class: "metrik-kartu" }, el("span", {}, "Kategori"), el("b", {}, kat.size ? [...kat].map((k) => (k === "sanksi" ? "Sanksi OFAC" : "Phishing")).join(", ") : "Tidak ada"), el("small", {}, "bersumber dari daftar publik")));
  $("tabel-risiko").replaceChildren(
    el("thead", {}, el("tr", {}, el("th", {}, "Exchange lokal"), el("th", {}, "Kategori"), el("th", {}, "Chain"), el("th", {}, "Pertama"), el("th", {}, "Terakhir"), el("th", { class: "ka" }, "Masuk"), el("th", { class: "ka" }, "Keluar"), el("th", { class: "ka" }, "Transfer"))),
    el("tbody", {}, R.length ? R.map((r) => el("tr", {},
      el("td", { class: "nama" }, r.entitas),
      el("td", {}, el("span", { class: "lencana", "data-s": "risiko" }, r.kategori === "sanksi" ? "Sanksi OFAC" : "Phishing")),
      el("td", {}, NAMA_RANTAI[r.rantai] || r.rantai), el("td", {}, r.pertama), el("td", {}, r.terakhir),
      el("td", { class: "ka" }, uang(r.masuk)), el("td", { class: "ka" }, uang(r.keluar)), el("td", { class: "ka" }, bilangan(r.n))))
      : el("tr", {}, el("td", { colspan: 8, class: "kosong-tabel" }, "Tidak ditemukan kecocokan dengan daftar sanksi atau darklist pada filter ini."))));
}

// ---------------------------------------------------------------------------

function gambarSumber() {
  const daftar = [
    ["data/arus.json", "JSON", "Agregat arus bulanan per exchange lokal, chain, dan counterparty"],
    ["data/unduh/jaringan-sisi.csv", "CSV", "Daftar hubungan dalam jaringan beserta nilainya"],
    ["data/unduh/yurisdiksi.csv", "CSV", "Arus menurut negara tempat exchange luar negeri beroperasi"],
    ["data/unduh/periode.csv", "CSV", "Ringkasan per periode kebijakan"],
    ["data/konfigurasi/periode.json", "JSON", "Definisi periode, daftar peristiwa, dan dasar regulasinya"],
    ["https://github.com/0xB10C/ofac-sanctioned-digital-currency-addresses", "OSINT", "Daftar alamat yang dikenai sanksi OFAC SDN, diperbarui otomatis dari data Departemen Keuangan AS"],
    ["https://github.com/MyEtherWallet/ethereum-lists", "OSINT", "Darklist alamat phishing dan penipuan yang dihimpun komunitas MyEtherWallet"],
    ["https://github.com/brianleect/etherscan-labels", "OSINT", "Salinan label dari Etherscan, Polygonscan, dan Arbiscan"],
  ];
  $("sumber-analisis").replaceChildren(...daftar.map(([h, j, ket]) => el("li", {},
    el("span", { class: "ikon-berkas", "data-j": j.toLowerCase() }, j),
    el("div", {}, el("a", { class: "utama", href: h, rel: h.startsWith("http") ? "noopener" : null }, h.startsWith("http") ? h.replace("https://github.com/", "") : h.split("/").pop()), el("small", {}, ket)),
    el("button", { class: "tombol-ikon salin-tautan", type: "button", "aria-label": `Salin tautan ${h}`, onclick: (e) => { e.stopPropagation(); salin(new URL(h, location.href).href, "Tautan berhasil disalin"); } }, ikon("tautan", 17)))));
}

// Minat pencarian Google Trends (data/osint/tren.json). Tidak bergantung pada arus.json.
async function gambarTren(periode) {
  let T = null;
  try { T = await ambilJson("data/osint/tren.json"); } catch { T = null; }
  const g = T?.kelompok?.find((k) => k.id === "exchange");
  if (!g?.turunan) {
    $("panel-tren").replaceChildren(el("div", { class: "kosong tunggal" }, el("div", {}, el("h3", {}, "Data minat pencarian belum tersedia"),
      el("p", { class: "bantu" }, "Indikator ini diambil dari Google Trends melalui SerpApi setiap bulan. Data akan tampil setelah workflow tren pencarian dijalankan untuk pertama kali."))));
    return;
  }
  const t = g.turunan, n = g.bulan.length;
  const rata = (arr, a, b) => { const x = arr.slice(a, b).filter((v) => v != null); return x.length ? x.reduce((p, q) => p + q, 0) / x.length : null; };
  const kini = rata(t.porsi_asing, n - 12, n), lalu = rata(t.porsi_asing, n - 24, n - 12);
  $("kpi-tren").replaceChildren(
    el("div", { class: "metrik-kartu" }, el("span", {}, "Porsi minat ke exchange luar negeri"), el("b", {}, kini == null ? "–" : persen(kini, 0)), el("small", {}, "rata-rata 12 bulan terakhir")),
    el("div", { class: "metrik-kartu" }, el("span", {}, "12 bulan sebelumnya"), el("b", {}, lalu == null ? "–" : persen(lalu, 0)), el("small", {}, kini != null && lalu != null ? `${kini >= lalu ? "naik" : "turun"} ${Math.round(Math.abs(kini - lalu) * 100)} poin persentase` : "")),
    el("div", { class: "metrik-kartu" }, el("span", {}, "Periode data"), el("b", {}, `${namaBulan(g.bulan[0])} – ${namaBulan(g.bulan[n - 1])}`), el("small", {}, "resolusi bulanan")));
  const seri = [{ nama: "Exchange luar negeri", nilai: t.porsi_asing, warna: "var(--masuk)" }];
  $("legenda-tren").replaceChildren(el("span", {}, el("i", { style: "background:var(--masuk)" }), "Porsi minat ke exchange luar negeri"), el("span", { class: "kanan" }, "Garis putus-putus menandai perubahan ketentuan pajak"));
  const penanda = (periode?.peristiwa || []).filter((p) => /PMK/.test(p.nama)).map((p) => ({ bulan: p.tanggal.slice(0, 7), label: p.nama.replace(" mulai berlaku", "") }));
  const gambar = () => grafikGaris($("grafik-tren"), { bulan: g.bulan, seri, penanda, format: formatPorsi, maks: 1, aria: "Porsi minat pencarian exchange luar negeri di Indonesia per bulan" });
  saatTerlihat($("grafik-tren"), gambar);
  addEventListener("resize", () => { clearTimeout(gambarTren.t); gambarTren.t = setTimeout(gambar, 180); });
  const pangsa = g.pangsa_12_bulan || [];
  const maksP = Math.max(0.0001, ...pangsa.map((x) => x.pangsa));
  $("legenda-pangsa").replaceChildren(el("span", {}, el("i", { style: "background:var(--lokal)" }), "Exchange lokal"), el("span", {}, el("i", { style: "background:var(--masuk)" }), "Exchange luar negeri"));
  $("daftar-pangsa").replaceChildren(...pangsa.map((x) => el("li", { class: x.pangsa < 0.0005 ? "redup" : null },
    el("span", { class: "nama" }, x.q, g.kueri.find((k) => k.q === x.q)?.ambigu ? el("small", { title: `Dicari sebagai "${g.kueri.find((k) => k.q === x.q).cari}" karena namanya juga kata umum` }, " *") : null),
    el("span", { class: "batang-pangsa" }, el("i", { style: `width:${(x.pangsa / maksP) * 100}%;background:${x.jenis === "asing" ? "var(--masuk)" : "var(--lokal)"}` })),
    el("b", {}, x.pangsa < 0.0005 ? "<0,1%" : persen(x.pangsa, 1)))));
  $("ket-tren").replaceChildren(`Sumber: ${T.sumber}, wilayah Indonesia, diperbarui ${new Date(T.dibuat).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}. ${g.kueri.length} nama exchange, dibandingkan lewat kueri jangkar ${g.jangkar || "–"}. ${g.catatan_daftar || ""} ${g.kueri.some((k) => k.ambigu) ? `Tanda * menandai nama yang juga kata umum (${g.kueri.filter((k) => k.ambigu).map((k) => k.q).join(", ")}). Nama ini dicari dengan tambahan kata seperti "crypto", sehingga minatnya terhitung jauh lebih rendah daripada kenyataan. Pintu termasuk exchange lokal terbesar, jadi porsi exchange luar negeri di sini sebaiknya dibaca sebagai batas atas. ` : ""}Tingkat keyakinan: ${T.keyakinan}. `, el("a", { href: "data/osint/tren.json" }, "Unduh tren.json"));
}

async function mulai() {
  pasang({ halaman: "analisis" });
  document.querySelectorAll("[data-ikon]").forEach((x) => x.prepend(ikon(x.dataset.ikon, 16)));
  muat.mulai();
  let arus = null;
  const [entitas, periode, asetKonf, neraca] = await Promise.all([
    ambilJson("data/konfigurasi/entitas.json"), ambilJson("data/konfigurasi/periode.json"), ambilJson("data/konfigurasi/aset.json"),
    ambilJson("data/neraca.json").catch(() => null)]);
  try { arus = await ambilJson("data/arus.json"); } catch { arus = null; }
  muat.selesai();
  gambarSumber();
  gambarTren(periode);
  if (!arus || !arus.baris?.length) {
    $("panel-kosong").hidden = false;
    $("ikon-kosong").append(ikon("jam", 24));
    $("bilah-saring").hidden = true;
    pasangUngkap();
    return;
  }
  D = { baris: arus.baris, aset: arus.aset, entitas, periode, asetKonf, neraca };
  $("isi-analisis").hidden = false;
  const d = neraca?.cakupan?.dompet_id || [];
  const total = d.reduce((a, x) => a + x.alamat, 0), selesai = d.reduce((a, x) => a + x.selesai, 0);
  if (total && selesai / total < 0.9) {
    const p = $("peringatan-cakupan");
    p.hidden = false;
    p.replaceChildren(el("p", {}, el("strong", {}, "Data belum lengkap. "), `Riwayat transaksi baru terkumpul lengkap untuk ${bilangan(selesai)} dari ${bilangan(total)} wallet exchange lokal yang diketahui (${persen(selesai / total, 0)}). Pola yang terlihat di halaman ini masih dapat berubah cukup jauh seiring bertambahnya data.`));
  }
  pasangSaring();
  gambarSemua();
  pasangUngkap();
  let tunda;
  addEventListener("resize", () => { clearTimeout(tunda); tunda = setTimeout(() => { gambarJaringan(); gambarPeriode(); gambarHhi(); }, 180); });
}

mulai();
