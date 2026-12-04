// Halaman Analisis: jaringan counterparty, negara tujuan, periode kebijakan,
// kalender, komposisi aset, konsentrasi, dan paparan risiko — semuanya dihitung
// di peramban dari data/arus.json (agregat bulanan, tanpa alamat individual).
import { rupiah, dolar, sumbu, bilangan, persen, el, svg, ambilJson, buatTip, barisTip } from "./umum.js";
import { pasang, ikon, pasangSegmen, pasangUngkap, saatTerlihat, hitungNaik, muat, salin } from "./antarmuka.js";
import { namaBulan, grafikRezim, grafikPorsi } from "./tren.js";
import { saring, jaringan, metrikJaringan, perYurisdiksi, perPeriode, kalender, kategoriAset, konsentrasiTahunan, paparanRisiko, jenisLawan } from "../inti/analisis.js";

const $ = (id) => document.getElementById(id);
const kurangiGerak = matchMedia("(prefers-reduced-motion: reduce)").matches;
const NAMA_RANTAI = { ethereum: "Ethereum", polygon: "Polygon", arbitrum: "Arbitrum", base: "Base", optimism: "OP Mainnet", tron: "TRON", bitcoin: "Bitcoin" };
const NEGARA = {
  GLOBAL: "Global", SC: "Seychelles", AE: "Uni Emirat Arab", SG: "Singapura", US: "Amerika Serikat", KR: "Korea Selatan",
  TH: "Thailand", GB: "Inggris", VG: "British Virgin Islands", LU: "Luksemburg", IN: "India", HK: "Hong Kong", ID: "Indonesia", "?": "Tidak diketahui",
};
const WARNA = { asing: "#1F6FD1", id: "#0E9384", protokol: "#A44EA0", risiko: "#B42318", tak: "#8392A7", lain: "#B9C3D0" };
const NAMA_JENIS = { asing: "Exchange luar negeri", id: "Exchange lokal lain", protokol: "Protokol (DeFi, bridge, mixer)", risiko: "Alamat berisiko", tak: "Wallet tanpa label", lain: "Lainnya" };
const WARNA_ASET = { "stablecoin-usd": "#1F6FD1", "stablecoin-idr": "#0E9384", btc: "#E0651F", eth: "#A44EA0", lain: "#8392A7" };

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
    ["Exchange lokal aktif", m.simpul_lokal, bilangan, `dari ${bilangan(jumlahLokal())} yang berizin OJK; hanya yang wallet-nya berlabel yang terlihat`],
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
  gambarGlosarium(m);
}

const jumlahLokal = () => (D.entitas.entitas || []).filter((e) => e.yurisdiksi === "ID" && e.jenis === "pedagang" && !/tidak tercantum/.test(e.izin || "")).length;

function gambarGlosarium(m) {
  const tingkat = (h) => (h > 2500 ? ["merah", "Sangat terkonsentrasi"] : h >= 1500 ? ["kuning", "Cukup terkonsentrasi"] : ["hijau", "Tersebar"]);
  const [wh, th] = tingkat(m.hhi_lawan);
  const kartu = [
    { nama: "HHI counterparty", nilai: bilangan(Math.round(m.hhi_lawan)), status: [wh, th], skala: m.hhi_lawan / 10000,
      arti: "Jumlah kuadrat pangsa setiap counterparty berlabel (dalam persen), dari 0 sampai 10.000. Contoh: satu pihak 70% dan tiga pihak masing-masing 10% menghasilkan 70² + 10² + 10² + 10² = 5.200.",
      baca: "Di atas 2.500 berarti arus bertumpu pada segelintir pihak. Meminta data ke beberapa platform saja sudah mencakup sebagian besar arus." },
    { nama: "Porsi lima terbesar", nilai: persen(m.porsi_top5, 0), skala: m.porsi_top5,
      arti: "Bagian nilai yang mengalir lewat lima counterparty berlabel terbesar.",
      baca: "Bila mendekati 100%, daftar prioritas pengawasan cukup berisi lima nama." },
    { nama: "Hubungan dua arah", nilai: persen(m.timbal_balik, 0), skala: m.timbal_balik,
      arti: "Porsi exchange luar negeri yang mengirim dana ke sekaligus menerima dana dari exchange lokal.",
      baca: "Hubungan dua arah yang rutin biasanya tanda rebalancing likuiditas atau arbitrase antarplatform. Karena arus keluar ke exchange luar negeri umumnya masuk ke deposit address, angka ini cenderung rendah." },
    { nama: "Kepadatan", nilai: persen(m.kepadatan, 0), skala: m.kepadatan,
      arti: "Jumlah hubungan yang benar-benar ada dibagi semua kemungkinan hubungan antara exchange lokal dan counterparty berlabel.",
      baca: "Kepadatan rendah berarti tiap exchange lokal hanya terhubung ke sebagian kecil counterparty." },
    { nama: "Melalui wallet tanpa label", nilai: persen(m.porsi_tak_berlabel, 0), skala: m.porsi_tak_berlabel, status: m.porsi_tak_berlabel > 0.8 ? ["kuning", "Perlu sampling"] : null,
      arti: "Porsi nilai yang lewat alamat tanpa label, kebanyakan wallet pengguna dan deposit address.",
      baca: "Makin besar porsinya, makin besar peran sampling dan inferensi zona waktu dalam estimasi. Caranya dijelaskan di halaman Metodologi." },
  ];
  $("glosarium-jaringan").replaceChildren(...kartu.map((k, i) => el("article", { class: "kartu-glos", style: `--i:${i}` },
    el("header", {}, el("span", {}, k.nama), k.status ? el("em", { "data-w": k.status[0] }, k.status[1]) : null),
    el("b", {}, k.nilai),
    el("div", { class: "meter tipis" }, el("i", { style: `width:${Math.max(0, Math.min(1, k.skala)) * 100}%` })),
    el("p", {}, k.arti), el("p", { class: "baca" }, el("strong", {}, "Cara membaca. "), k.baca))));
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
    panel.replaceChildren(el("div", { class: "detail-kosong" }, ikon("target", 22), el("p", {}, "Klik sebuah node untuk melihat rincian hubungannya. Klik sekali lagi untuk menutup.")));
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
  const tM = Y.reduce((a, y) => a + y.masuk, 0), tK = Y.reduce((a, y) => a + y.keluar, 0);
  const cat = $("catatan-yurisdiksi");
  cat.hidden = !(tK < tM * 0.05);
  const est = estimasiKeluarAsing();
  cat.replaceChildren(el("p", {}, el("strong", {}, "Mengapa arus keluar hampir nol? "),
    "Saat pengguna menarik aset dari exchange lokal ke exchange luar negeri, dananya dikirim ke deposit address milik pengguna di exchange tujuan, bukan ke wallet utama exchange yang berlabel. Karena itu arus keluar tidak bisa dikelompokkan per negara hanya dari label.  ",
    est ? `Lewat sampling deposit address, arus keluar ke exchange luar negeri untuk seluruh periode diperkirakan ${uang(est)} (skenario tengah). ` : "Arus keluar ke exchange luar negeri diperkirakan lewat sampling deposit address dan ditampilkan di halaman Ringkasan. ",
    el("a", { href: "metodologi.html#sampel" }, "Cara kerja sampling")));
  saatTerlihat(wadah, () => baris.forEach((r, i) => setTimeout(() => { r._bk.style.width = `${r._lebar[0] * 100}%`; r._bm.style.width = `${r._lebar[1] * 100}%`; }, kurangiGerak ? 0 : i * 50)));
}

/** Estimasi arus ke exchange luar negeri termasuk deposit address (neraca, skenario tengah). */
function estimasiKeluarAsing() {
  const T = D.neraca?.tahunan || [];
  if (!T.some((t) => t.ke_exchange_asing)) return null;
  return T.reduce((a, t) => a + (t.ke_exchange_asing?.keluar?.tengah || 0) * (S.mata === "idr" ? t.kurs_rata || 0 : 1), 0);
}
/** Rasio per tahun untuk menaksir bagian arus tanpa label yang sebenarnya berasal dari atau menuju exchange luar negeri. */
function rasioDeposit() {
  const out = {};
  for (const t of D.neraca?.tahunan || []) {
    if (!t.ke_exchange_asing || !t.tak_berlabel) continue;
    const r = (arah) => (t.tak_berlabel[arah] > 0 ? Math.max(0, (t.ke_exchange_asing[arah].tengah - t.berlabel_asing[arah]) / t.tak_berlabel[arah]) : 0);
    out[t.tahun] = { masuk: r("masuk"), keluar: r("keluar") };
  }
  return Object.keys(out).length ? out : null;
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
  const R = rasioDeposit();
  const data = bulan.map((b) => {
    const k = per.get(b) || { asing_masuk: 0, asing_keluar: 0, tak_masuk: 0, tak_keluar: 0 };
    const r = R?.[b.slice(0, 4)] || { masuk: 0, keluar: 0 };
    return { bulan: b, label_masuk: k.asing_masuk, label_keluar: k.asing_keluar, masuk: k.asing_masuk + k.tak_masuk * r.masuk, keluar: k.asing_keluar + k.tak_keluar * r.keluar };
  });
  $("legenda-periode").replaceChildren(
    el("span", {}, el("i", { style: "background:var(--masuk)" }), R ? "Masuk dari exchange luar negeri (estimasi)" : "Masuk dari exchange luar negeri berlabel"),
    el("span", {}, el("i", { style: "background:var(--keluar)" }), R ? "Keluar ke exchange luar negeri (estimasi)" : "Keluar ke exchange luar negeri berlabel"),
    el("span", {}, el("i", { class: "penanda-legenda" }), "Peristiwa penting"),
    el("span", { class: "kanan" }, R ? "Estimasi memasukkan deposit address hasil sampling" : "Belum termasuk deposit address; menunggu neraca diperbarui"));
  const W = Math.max(320, wadah.clientWidth || 1000), H = W < 600 ? 320 : 400;
  const kiri = W < 600 ? 52 : 70, kanan = 12, atas = 40, bawah = 30;
  const maks = Math.max(1, ...data.flatMap((d) => [d.masuk, d.keluar]));
  const langkah = langkahBulat(maks / 2.5), puncak = Math.ceil(maks / langkah) * langkah;
  const n = data.length;
  const lb = (W - kiri - kanan) / n;
  const x = (i) => kiri + (i + 0.5) * lb;
  const xb = (b) => { const i = bulan.indexOf(b); if (i >= 0) return x(i); return b < bulan[0] ? kiri : W - kanan; };
  const nol = atas + (H - atas - bawah) / 2;
  const y = (v) => nol - (v / puncak) * ((H - atas - bawah) / 2);
  const s = svg("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "Arus bulanan dengan exchange luar negeri: masuk di atas garis nol, keluar di bawahnya, dengan pita periode kebijakan dan penanda peristiwa" });
  D.periode.periode.forEach((p, i) => {
    const a = p.mulai.slice(0, 7), z = p.akhir.slice(0, 7);
    if (z < bulan[0] || a > bulan[n - 1]) return;
    const x0 = xb(a < bulan[0] ? bulan[0] : a) - lb / 2, x1 = xb(z > bulan[n - 1] ? bulan[n - 1] : z) + lb / 2;
    s.append(svg("rect", { class: `pita-periode p${i % 2}`, x: x0, y: atas - 26, width: Math.max(1, x1 - x0), height: H - bawah - atas + 26 }));
    if (x1 - x0 > 46) s.append(svg("text", { class: "label-periode", x: x0 + 6, y: atas - 12 }, p.singkat));
  });
  for (let v = -puncak; v <= puncak + 1e-9; v += langkah) s.append(svg("line", { class: v ? "kisi-garis" : "dasar", x1: kiri, x2: W - kanan, y1: y(v), y2: y(v) }), svg("text", { x: kiri - 10, y: y(v) + 4, "text-anchor": "end" }, v === 0 ? "0" : `${v > 0 ? "+" : "−"}${sumbu(Math.abs(v), S.mata)}`));
  let xa = -Infinity;
  bulan.forEach((b, i) => { if (b.endsWith("-01") || i === 0) { if (x(i) - xa < 36) return; xa = x(i); s.append(svg("text", { x: x(i), y: H - 8, "text-anchor": i === 0 ? "start" : "middle" }, b.slice(0, 4))); } });
  const batang = svg("g", { class: "batang-cermin" });
  data.forEach((d, i) => {
    const w = Math.max(1, lb - (lb > 6 ? 1.5 : 0.5));
    if (d.masuk > 0) batang.append(svg("rect", { class: "bm", x: x(i) - w / 2, y: y(d.masuk), width: w, height: Math.max(0.5, nol - y(d.masuk)), rx: Math.min(2, w / 3), style: `--d:${i * 6}ms` }));
    if (d.keluar > 0) batang.append(svg("rect", { class: "bk", x: x(i) - w / 2, y: nol, width: w, height: Math.max(0.5, y(-d.keluar) - nol), rx: Math.min(2, w / 3), style: `--d:${i * 6}ms` }));
  });
  s.append(batang);
  s.append(svg("text", { class: "label-arah", x: W - kanan - 4, y: atas + 12, "text-anchor": "end" }, "Masuk"), svg("text", { class: "label-arah", x: W - kanan - 4, y: H - bawah - 6, "text-anchor": "end" }, "Keluar"));
  const peristiwa = D.periode.peristiwa.filter((p) => p.tanggal.slice(0, 7) >= bulan[0] && p.tanggal.slice(0, 7) <= bulan[n - 1]);
  peristiwa.forEach((p, i) => {
    const xx = xb(p.tanggal.slice(0, 7));
    s.append(svg("line", { class: `penanda ${p.jenis}`, x1: xx, x2: xx, y1: atas, y2: H - bawah }),
      svg("g", { class: `pin ${p.jenis}` }, svg("circle", { cx: xx, cy: atas + 2, r: 8 }), svg("text", { x: xx, y: atas + 6, "text-anchor": "middle" }, String(i + 1))));
  });
  const sorot = svg("rect", { class: "sorot-bulan", y: atas, height: H - atas - bawah, width: lb, rx: 2 });
  const tangkap = svg("rect", { x: kiri, y: atas, width: W - kiri - kanan, height: H - atas - bawah, fill: "transparent", tabindex: 0, "aria-label": "Arahkan kursor atau gunakan tombol panah untuk melihat nilai setiap bulan" });
  s.append(sorot, tangkap);
  wadah.prepend(s);
  saatTerlihat(wadah, () => batang.classList.add("tumbuh"));
  const tip = buatTip(wadah);
  let aktif = n - 1;
  const tampil = (i) => {
    aktif = Math.max(0, Math.min(n - 1, i));
    const r = data[aktif], xx = x(aktif), skala = wadah.clientWidth / W;
    sorot.setAttribute("x", xx - lb / 2); sorot.style.opacity = 1;
    const p = D.periode.periode.find((q) => r.bulan >= q.mulai.slice(0, 7) && r.bulan <= q.akhir.slice(0, 7));
    const ev = peristiwa.filter((e) => e.tanggal.slice(0, 7) === r.bulan);
    tip.tampil([el("div", { class: "judul" }, new Date(`${r.bulan}-01T00:00:00Z`).toLocaleDateString("id-ID", { month: "long", year: "numeric", timeZone: "UTC" })),
      barisTip("var(--masuk-gelap)", R ? "Masuk (estimasi)" : "Masuk", uang(r.masuk)), barisTip("var(--keluar-gelap)", R ? "Keluar (estimasi)" : "Keluar", uang(r.keluar)),
      R ? barisTip("#8392A7", "Dari wallet berlabel saja", `${uang(r.label_masuk)} / ${uang(r.label_keluar)}`) : null,
      el("div", { class: "kaki-tip" }, [p ? `Periode: ${p.nama}.` : "", ...ev.map((e) => ` ${e.nama}.`)].join(""))], xx * skala > wadah.clientWidth / 2 ? xx * skala - 150 : xx * skala + 150, 6);
  };
  const lepas = () => { tip.sembunyi(); sorot.style.opacity = ""; };
  tangkap.addEventListener("pointermove", (e) => { const r = s.getBoundingClientRect(); const px = ((e.clientX - r.left) / r.width) * W; tampil(Math.floor((px - kiri) / lb)); });
  tangkap.addEventListener("pointerleave", lepas);
  tangkap.addEventListener("focus", () => tampil(aktif)); tangkap.addEventListener("blur", lepas);
  tangkap.addEventListener("keydown", (e) => { if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); tampil(aktif + (e.key === "ArrowRight" ? 1 : -1)); } });
  $("daftar-peristiwa").replaceChildren(...peristiwa.map((p, i) => el("li", { class: p.jenis },
    el("b", {}, String(i + 1)),
    el("span", {}, new Date(`${p.tanggal}T00:00:00Z`).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })),
    p.sumber ? el("a", { href: p.sumber, rel: "noopener" }, p.nama) : el("span", {}, p.nama))));

  // kartu perbandingan periode (memakai deret estimasi yang sama dengan grafik)
  const P = D.periode.periode.map((q) => {
    const a = q.mulai.slice(0, 7), z = q.akhir.slice(0, 7);
    const isi = data.filter((d) => d.bulan >= a && d.bulan <= z);
    const nb = isi.length;
    const m = isi.reduce((t, d) => t + d.masuk, 0), k = isi.reduce((t, d) => t + d.keluar, 0);
    const total = isi.reduce((t, d) => t + (per.get(d.bulan)?.total || 0), 0);
    return { ...q, bulan: nb, rata_masuk: nb ? m / nb : 0, rata_keluar: nb ? k / nb : 0, porsi: total ? (m + k) / total : 0 };
  }).filter((p) => p.bulan > 0);
  const ubah = (a, b) => {
    if (b == null) return el("em", { class: "netral" }, "periode pertama");
    if (!(b > 0)) return a > 0 ? el("em", { class: "naik" }, "▲ dari nol") : el("em", { class: "netral" }, "sama-sama nol");
    const r = a / b;
    if (!(a > 0)) return el("em", { class: "turun" }, "▼ turun menjadi nol");
    const teks = r > 20 ? "naik lebih dari 20× periode sebelumnya" : r >= 2 ? `${bilangan(Math.round(r * 10) / 10)}× periode sebelumnya` : r < 0.05 ? "turun lebih dari 95%" : `${persen(Math.abs(r - 1), 0)} dibanding periode sebelumnya`;
    return el("em", { class: r >= 1 ? "naik" : "turun" }, `${r >= 1 ? "▲" : "▼"} ${teks}`);
  };
  const maksRata = Math.max(1, ...P.flatMap((p) => [p.rata_masuk, p.rata_keluar]));
  const kartu = P.map((p, i) => {
    const sebelum = P[i - 1];
    return el("article", { class: "kartu-p" },
      el("header", {}, el("span", { class: "nomor" }, String(i + 1)), el("div", {}, el("h4", {}, p.nama), el("small", {}, `${tgl(p.mulai)} – ${p.akhir.startsWith("2099") ? "sekarang" : tgl(p.akhir)}, ${bilangan(p.bulan)} bulan data`))),
      el("p", {}, p.ringkas, " ", p.sumber ? el("a", { href: p.sumber, rel: "noopener" }, "Sumber") : ""),
      el("dl", {},
        el("div", {}, el("dt", {}, "Rata-rata masuk per bulan"), el("dd", {}, uang(p.rata_masuk)), el("span", { class: "batang-p" }, el("i", { class: "m", style: `width:${(p.rata_masuk / maksRata) * 100}%` })), ubah(p.rata_masuk, sebelum?.rata_masuk)),
        el("div", {}, el("dt", {}, "Rata-rata keluar per bulan"), el("dd", {}, uang(p.rata_keluar)), el("span", { class: "batang-p" }, el("i", { class: "k", style: `width:${(p.rata_keluar / maksRata) * 100}%` })), ubah(p.rata_keluar, sebelum?.rata_keluar)),
        el("div", {}, el("dt", {}, "Porsi lintas negara dari seluruh arus"), el("dd", {}, persen(p.porsi, 0)))));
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
  const akhir = A.at(-1), awal = A[0];
  const dominan = (r) => { const t = id.reduce((a, k) => a + r[k], 0) || 1; const k = id.reduce((a, b) => (r[b] > r[a] ? b : a), id[0]); return [k, r[k] / t]; };
  const [kA, pA] = dominan(akhir);
  const stable = (r) => { const t = id.reduce((a, k) => a + r[k], 0) || 1; return (r["stablecoin-usd"] + (r["stablecoin-idr"] || 0)) / t; };
  const puncakStable = A.reduce((a, r) => (stable(r) > stable(a) ? r : a), A[0]);
  $("wawasan-aset").replaceChildren(el("strong", {}, `${akhir.tahun}: `), `${kat[kA].nama} mendominasi dengan ${persen(pA, 0)} nilai transfer. `,
    `Porsi stablecoin tertinggi terjadi pada ${puncakStable.tahun} (${persen(stable(puncakStable), 0)}). `,
    A.length > 1 ? `Data mencakup ${awal.tahun}–${akhir.tahun}.` : "");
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
  const semuaTahun = [...new Set(barisSemuaWaktu().map((b) => b[0].slice(0, 4)))].sort();
  const hilang = semuaTahun.filter((th) => !T.some((t) => t.tahun === th));
  if (hilang.length) wadah.append(el("p", { class: "bantu kecil-bawah" }, `Tahun ${hilang.join(", ")} tidak tampil karena tidak ada transfer dengan counterparty berlabel pada tahun tersebut. Kemungkinan besar wallet layanan yang aktif saat itu belum masuk registri label. Arusnya tetap terhitung lewat sampling deposit address.`));
}

// ---------------------------------------------------------------------------
// Paparan risiko

function gambarRisiko(B) {
  const R = paparanRisiko(B, D.entitas);
  const total = R.reduce((a, r) => a + r.masuk + r.keluar, 0);
  const sum = D.labelRingkas?.sumber || {};
  const nOfac = Object.entries(sum).filter(([k, v]) => k.startsWith("ofac") && typeof v === "number").reduce((a, [, v]) => a + v, 0);
  const nPhish = typeof sum["mew-darklist"] === "number" ? sum["mew-darklist"] : 0;
  $("wawasan-risiko").replaceChildren(R.length
    ? el("span", {}, el("strong", {}, "Ada kecocokan. "), `${bilangan(R.length)} kombinasi exchange dan chain bertransaksi dengan alamat dalam daftar publik. Telaah lanjutan diperlukan sebelum menarik kesimpulan.`)
    : el("span", {}, el("strong", {}, "Tidak ada kecocokan pada filter ini. "), nOfac || nPhish ? `Setiap counterparty dicocokkan dengan ${bilangan(nOfac)} alamat sanksi OFAC dan ${bilangan(nPhish)} alamat phishing. ` : "Setiap counterparty dicocokkan dengan daftar sanksi OFAC dan darklist phishing. ", "Tidak ada kecocokan bukan berarti bebas risiko, karena daftar publik hanya memuat sebagian kecil alamat berisiko."));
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
function korelasi(x, y) {
  const n = x.length, mx = x.reduce((a, b) => a + b, 0) / n, my = y.reduce((a, b) => a + b, 0) / n;
  let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < n; i++) { sxy += (x[i] - mx) * (y[i] - my); sxx += (x[i] - mx) ** 2; syy += (y[i] - my) ** 2; }
  return sxx && syy ? sxy / Math.sqrt(sxx * syy) : null;
}

function sebaranValidasi(wadah, titik, r) {
  wadah.replaceChildren();
  const W = Math.max(280, wadah.clientWidth || 420), H = 300, kiri = 64, kanan = 18, atas = 26, bawah = 46;
  const mx = Math.max(...titik.map((t) => t.x)) * 1.15, my = Math.max(...titik.map((t) => t.y)) * 1.15;
  const x = (v) => kiri + (v / mx) * (W - kiri - kanan), y = (v) => H - bawah - (v / my) * (H - atas - bawah);
  const s = svg("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "Sebaran minat pencarian exchange lokal terhadap nilai transaksi OJK per tahun" });
  const lk = langkahBulat(my / 5);
  for (let v = 0; v <= my; v += lk) s.append(svg("line", { class: v ? "kisi-garis" : "dasar", x1: kiri, x2: W - kanan, y1: y(v), y2: y(v) }), svg("text", { class: "label-sumbu", x: kiri - 8, y: y(v) + 4, "text-anchor": "end" }, `Rp${bilangan(Math.round(v / 1e12))} T`));
  const lx = langkahBulat(mx / 4);
  for (let v = 0; v <= mx; v += lx) s.append(svg("text", { class: "label-sumbu", x: x(v), y: H - bawah + 18, "text-anchor": "middle" }, bilangan(Math.round(v))));
  s.append(svg("text", { class: "judul-sumbu", x: (kiri + W - kanan) / 2, y: H - 6, "text-anchor": "middle" }, "Rata-rata minat pencarian exchange lokal (indeks 0–100)"),
    svg("text", { class: "judul-sumbu", x: kiri - 56, y: atas - 12, "text-anchor": "start" }, "Nilai transaksi exchange berizin (OJK)"));
  const n = titik.length, ax = titik.reduce((a, t) => a + t.x, 0) / n, ay = titik.reduce((a, t) => a + t.y, 0) / n;
  const b = titik.reduce((a, t) => a + (t.x - ax) * (t.y - ay), 0) / (titik.reduce((a, t) => a + (t.x - ax) ** 2, 0) || 1);
  const x0 = Math.min(...titik.map((t) => t.x)), x1 = Math.max(...titik.map((t) => t.x));
  // pita selisih: jarak tiap titik ke garis
  titik.forEach((t) => s.append(svg("line", { class: "sisa-regresi", x1: x(t.x), x2: x(t.x), y1: y(t.y), y2: y(ay + b * (t.x - ax)) })));
  s.append(svg("line", { class: "garis-regresi", x1: x(x0), y1: y(ay + b * (x0 - ax)), x2: x(x1), y2: y(ay + b * (x1 - ax)) }));

  const tip = buatTip(wadah);
  titik.forEach((t, i) => {
    const g = svg("g", { class: "titik-val", style: `--i:${i}`, tabindex: 0 }, svg("circle", { cx: x(t.x), cy: y(t.y), r: 7 }), svg("text", { x: x(t.x) + 11, y: y(t.y) + 4 }, t.label));
    const buka = () => { const k = wadah.clientWidth / W; tip.tampil([el("div", { class: "judul" }, `Tahun ${t.label}`), barisTip("var(--lokal)", "Minat exchange lokal", bilangan(Math.round(t.x))), barisTip("var(--banding)", "Transaksi OJK", `Rp${bilangan(Math.round(t.y / 1e12))} T`)], x(t.x) * k, y(t.y) * k); };
    g.addEventListener("pointerenter", buka); g.addEventListener("focus", buka);
    g.addEventListener("pointerleave", () => tip.sembunyi()); g.addEventListener("blur", () => tip.sembunyi());
    s.append(g);
  });
  wadah.prepend(s);
  wadah.append(el("div", { class: "legenda leg-val" }, el("span", {}, el("i", { style: "background:var(--lokal);border-radius:50%" }), "satu tahun"), el("span", {}, el("i", { class: "putus-ungu" }), "garis kecenderungan"), el("span", {}, el("i", { class: "sisa-ungu" }), "jarak tahun itu dari garis")));
}

function skalaKorelasi(wadah, r) {
  if (r == null) { wadah.replaceChildren(); return; }
  const zona = [[-1, 0, "berlawanan"], [0, 0.4, "lemah"], [0.4, 0.7, "sedang"], [0.7, 1, "kuat"]];
  wadah.replaceChildren(
    el("div", { class: "jalur-korelasi" }, ...zona.map(([a, b, n]) => el("span", { style: `flex:${b - a}`, class: r >= a && r < b + (b === 1 ? 0.001 : 0) ? "aktif" : null }, n)),
      el("i", { class: "jarum-korelasi", style: `--p:${((r + 1) / 2) * 100}%` }, el("b", {}, `r = ${bilangan(Math.round(r * 100) / 100)}`))),
    el("div", { class: "angka-korelasi" }, el("span", {}, "−1"), el("span", {}, "0"), el("span", {}, "1")));
}

async function gambarTren(periode) {
  let T = null, B = null;
  try { [T, B] = await Promise.all([ambilJson("data/osint/tren.json"), ambilJson("data/konfigurasi/pembanding.json").catch(() => null)]); } catch { T = null; }
  const g = T?.kelompok?.find((k) => k.id === "exchange");
  if (!g?.turunan) {
    $("panel-tren").replaceChildren(el("div", { class: "panel isi" }, el("div", { class: "kosong tunggal" }, el("div", {}, el("h3", {}, "Data minat pencarian belum tersedia"),
      el("p", { class: "bantu" }, "Indikator ini diambil dari Google Trends lewat SerpApi setiap bulan. Grafiknya muncul setelah workflow tren pencarian dijalankan pertama kali.")))));
    return;
  }
  const t = g.turunan;
  // Sebelum 2020 volume pencarian sangat kecil sehingga porsi melonjak-lonjak; tampilan dimulai dari 2020.
  const mulaiTampil = g.bulan.findIndex((b) => b >= "2020-01");
  const a0 = mulaiTampil < 0 ? 0 : mulaiTampil;
  const bulan = g.bulan.slice(a0), lokal = t.lokal.slice(a0), asing = t.asing.slice(a0);
  const n = bulan.length;
  const rataPorsi = (a, b) => { let l = 0, x = 0; for (let i = Math.max(0, a); i < b; i++) { l += lokal[i]; x += asing[i]; } return l + x > 0 ? x / (l + x) : null; };
  const kini = rataPorsi(n - 12, n), lalu = rataPorsi(n - 24, n - 12);
  // validasi: minat lokal tahunan vs nilai transaksi OJK
  const ojk = (B?.seri || []).find((x) => x.id === "ojk-transaksi");
  const titik = (ojk?.nilai || []).filter((v) => !v.sampai && v.nilai).map((v) => {
    const idx = bulan.map((b, i) => (b.startsWith(v.periode) ? i : -1)).filter((i) => i >= 0);
    return idx.length ? { label: v.periode, x: idx.reduce((a, i) => a + lokal[i], 0) / idx.length, y: v.nilai } : null;
  }).filter(Boolean);
  const r = titik.length >= 4 ? korelasi(titik.map((p) => p.x), titik.map((p) => p.y)) : null;
  const pangsa = g.pangsa_12_bulan || [];
  const teratas = pangsa[0];
  const kpi = [
    ["Porsi minat ke exchange luar negeri", kini == null ? "–" : persen(kini, 0), "12 bulan terakhir, batas atas"],
    ["Perubahan dalam setahun", kini == null || lalu == null ? "–" : `${kini >= lalu ? "+" : "−"}${Math.round(Math.abs(kini - lalu) * 100)} poin`, lalu == null ? "" : `dari ${persen(lalu, 0)} pada 12 bulan sebelumnya`],
    ["Exchange paling banyak dicari", teratas ? teratas.q : "–", teratas ? `${persen(teratas.pangsa, 0)} dari seluruh minat` : ""],
    ["Kesesuaian dengan transaksi OJK", r == null ? "–" : `r = ${bilangan(Math.round(r * 100) / 100)}`, r == null ? "data belum cukup" : r >= 0.7 ? "korelasi kuat" : r >= 0.4 ? "korelasi sedang" : "korelasi lemah"],
  ];
  $("kpi-tren").replaceChildren(...kpi.map(([a, b, c]) => el("div", { class: "metrik-kartu" }, el("span", {}, a), el("b", {}, b), el("small", {}, c))));
  $("legenda-tren").replaceChildren(el("span", { class: "garis-leg" }, el("i", { class: "tipis" }), "Porsi exchange luar negeri per bulan"), el("span", { class: "garis-leg" }, el("i", { class: "tebal" }), "Rata-rata 3 bulan"), el("span", { class: "garis-leg" }, el("i", { class: "putus" }), "Rata-rata per masa aturan"), el("span", { class: "kanan" }, "Mulai 2020; sebelumnya volume pencarian terlalu kecil"));
  const penanda = (periode?.peristiwa || []).filter((p) => /PMK/.test(p.nama)).map((p) => ({ bulan: p.tanggal.slice(0, 7), label: p.nama.replace(" mulai berlaku", "") }));
  // tiga masa aturan pajak sebagai latar
  const rezim = [
    { mulai: bulan[0], akhir: "2022-04", nama: "Belum ada pajak final", pendek: "Tanpa final", ringkas: "lokal dan luar negeri sama" },
    { mulai: "2022-05", akhir: "2025-07", nama: "PMK 68/2022", pendek: "PMK 68", ringkas: "lokal 0,1% · luar 0,2%" },
    { mulai: "2025-08", akhir: null, nama: "PMK 50/2025", pendek: "PMK 50", ringkas: "lokal 0,21% · luar 1%" },
  ];
  const rataRezim = rezim.map((z) => { const idx = bulan.map((b, i) => (b >= z.mulai && (!z.akhir || b <= z.akhir) ? i : -1)).filter((i) => i >= 0); return idx.length ? { ...z, p: rataPorsi(idx[0], idx.at(-1) + 1), nb: idx.length } : null; }).filter(Boolean);
  $("ringkas-rezim-tren").replaceChildren(...rataRezim.map((z, k) => el("div", { class: `kartu-rezim-tren r${k}` }, el("small", {}, z.nama), el("b", {}, persen(z.p, 0)), el("span", {}, `rata-rata porsi luar negeri, ${z.nb} bulan`))));
  $("langkah-tren").replaceChildren(
    el("li", {}, el("b", {}, "Kumpulkan minat. "), `Google Trends memberi indeks 0–100 per nama exchange per bulan untuk wilayah Indonesia. Satu permintaan hanya memuat lima nama, jadi ${g.kueri.length} nama dibagi ke beberapa kelompok.`),
    el("li", {}, el("b", {}, "Samakan skala. "), `Setiap kelompok memuat ${g.jangkar || "nama jangkar"} sebagai patokan, lalu nilainya diskalakan ulang agar semua nama berada di satu skala.`),
    el("li", {}, el("b", {}, "Hitung porsi. "), "Setiap bulan, minat seluruh exchange luar negeri dibagi minat seluruh exchange. Sisanya adalah porsi exchange lokal."));
  const gambar = () => {
    const porsiAsing = bulan.map((_, i) => { const t = (lokal[i] || 0) + (asing[i] || 0); return t > 0 ? (asing[i] || 0) / t : null; });
    grafikPorsi($("grafik-tren"), { bulan, porsi: porsiAsing, rezim, rataMasa: Object.fromEntries(rataRezim.map((z) => [z.nama, z.p])), rata: 3, nama: "Exchange luar negeri", namaLawan: "Exchange lokal", warna: "var(--masuk)", aria: "Porsi minat pencarian exchange luar negeri per bulan, dengan rata-rata tiga bulan dan latar masa aturan pajak" });
    if (titik.length >= 3) sebaranValidasi($("grafik-validasi"), titik, r);
  };
  skalaKorelasi($("skala-korelasi"), r);
  saatTerlihat($("grafik-tren"), gambar);
  addEventListener("resize", () => { clearTimeout(gambarTren.t); gambarTren.t = setTimeout(gambar, 180); });
  $("wawasan-validasi").replaceChildren(r == null ? "Data nilai transaksi tahunan belum cukup untuk menguji kesesuaian." :
    el("span", {}, el("strong", {}, `Korelasi ${bilangan(Math.round(r * 100) / 100)} dari ${titik.length} tahun. `), r >= 0.7 ? "Tahun dengan minat pencarian exchange lokal yang tinggi juga tahun dengan nilai transaksi yang tinggi. Artinya, grafik porsi di atas cukup layak dibaca sebagai cerminan arah aktivitas, tetapi tidak untuk menaksir nilai rupiahnya." : "Hubungannya belum cukup kuat, jadi minat pencarian sebaiknya dibaca sebagai indikasi kasar saja."));
  // daftar pangsa: yang berarti ditampilkan, sisanya dilipat
  const maksP = Math.max(0.0001, ...pangsa.map((x) => x.pangsa));
  const baris = (x) => el("li", {},
    el("span", { class: "nama" }, x.q, g.kueri.find((k) => k.q === x.q)?.ambigu ? el("small", { title: `Dicari sebagai "${g.kueri.find((k) => k.q === x.q).cari}" karena namanya juga kata umum` }, " *") : null),
    el("span", { class: "batang-pangsa" }, el("i", { style: `--w:${(x.pangsa / maksP) * 100}%;background:${x.jenis === "asing" ? "var(--masuk)" : "var(--lokal)"}` })),
    el("b", {}, x.pangsa < 0.0005 ? "<0,1%" : persen(x.pangsa, 1)));
  const besar = pangsa.filter((x) => x.pangsa >= 0.005), kecil = pangsa.filter((x) => x.pangsa < 0.005);
  $("legenda-pangsa").replaceChildren(el("span", {}, el("i", { style: "background:var(--lokal)" }), "Exchange lokal"), el("span", {}, el("i", { style: "background:var(--masuk)" }), "Exchange luar negeri"));
  $("daftar-pangsa").replaceChildren(...besar.map(baris));
  saatTerlihat($("daftar-pangsa"), () => $("daftar-pangsa").classList.add("tumbuh"));
  const lain = $("lainnya-pangsa");
  lain.hidden = !kecil.length;
  lain.querySelector("summary").textContent = `${kecil.length} exchange lain dengan minat di bawah 0,5% (${kecil.filter((x) => x.jenis === "lokal").length} lokal, ${kecil.filter((x) => x.jenis === "asing").length} luar negeri)`;
  $("daftar-pangsa-kecil").replaceChildren(...kecil.map(baris));
  lain.addEventListener("toggle", () => $("daftar-pangsa-kecil").classList.toggle("tumbuh", lain.open));
  $("ket-tren").replaceChildren(`Sumber: ${T.sumber}, wilayah Indonesia, diperbarui ${new Date(T.dibuat).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}. ${g.kueri.length} nama exchange dibandingkan lewat kueri jangkar ${g.jangkar || "–"}. ${g.catatan_daftar || ""} ${g.kueri.some((k) => k.ambigu) ? `Tanda * menandai nama yang juga kata umum (${g.kueri.filter((k) => k.ambigu).map((k) => k.q).join(", ")}); nama ini dicari dengan tambahan kata seperti "crypto", sehingga minatnya terhitung lebih rendah daripada kenyataan. Karena Pintu termasuk exchange lokal terbesar, porsi exchange luar negeri di sini dibaca sebagai batas atas. ` : ""}Google Trends membulatkan nilai ke bilangan bulat, sehingga exchange yang sangat kecil dapat tampil sebagai <0,1%. Tingkat keyakinan: ${T.keyakinan}. `, el("a", { href: "data/osint/tren.json" }, "Unduh tren.json"));
}

async function mulai() {
  pasang({ halaman: "analisis" });
  document.querySelectorAll("[data-ikon]").forEach((x) => x.prepend(ikon(x.dataset.ikon, 16)));
  muat.mulai();
  let arus = null;
  const [entitas, periode, asetKonf, neraca, labelRingkas] = await Promise.all([
    ambilJson("data/konfigurasi/entitas.json"), ambilJson("data/konfigurasi/periode.json"), ambilJson("data/konfigurasi/aset.json"),
    ambilJson("data/neraca.json").catch(() => null), ambilJson("data/label/ringkas.json").catch(() => null)]);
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
  D = { baris: arus.baris, aset: arus.aset, entitas, periode, asetKonf, neraca, labelRingkas };
  $("isi-analisis").hidden = false;
  const d = neraca?.cakupan?.dompet_id || [];
  const total = d.reduce((a, x) => a + x.alamat, 0), selesai = d.reduce((a, x) => a + x.selesai, 0);
  if (total && selesai / total < 0.9) {
    const p = $("peringatan-cakupan");
    p.hidden = false;
    p.replaceChildren(el("p", {}, el("strong", {}, "Data belum lengkap. "), `Riwayat transaksi baru terkumpul lengkap untuk ${bilangan(selesai)} dari ${bilangan(total)} wallet exchange lokal yang diketahui (${persen(selesai / total, 0)}). Pola di halaman ini masih bisa berubah cukup jauh seiring bertambahnya data.`));
  }
  pasangSaring();
  gambarSemua();
  pasangUngkap();
  let tunda;
  addEventListener("resize", () => { clearTimeout(tunda); tunda = setTimeout(() => { gambarJaringan(); gambarPeriode(); gambarHhi(); }, 180); });
}

mulai();
