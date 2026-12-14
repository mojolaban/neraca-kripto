// Halaman Potensi pajak: ketentuan, realisasi penerimaan, dan simulasi potensi pajak
// atas dana yang berpindah ke exchange luar negeri. Semua tarif dan asumsi dibaca dari pajak.json.
import { pasang, ikon, pasangSegmen, pasangUngkap, muat, saatTerlihat } from "./antarmuka.js";
import { pasangBacaan } from "./bacaan.js";
import { el, svg, rupiah, persen, bilangan, dolar, ambilJson, buatTip, barisTip, sumbu } from "./umum.js";
import { grafikGaris, grafikRezim, namaBulan } from "./tren.js";
import { petaRamp, peragaPengaburan } from "./peraga.js";

const $ = (id) => document.getElementById(id);
const BLN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const tgl = (iso) => { const [y, m, d] = iso.split("-").map(Number); return `${d} ${BLN[m - 1]} ${y}`; };

let K, N, OJK;
const rupiahRinci = (x) => x >= 1e12 ? `Rp ${(x / 1e12).toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} T` : `Rp ${(x / 1e9).toLocaleString("id-ID", { maximumFractionDigits: 1 })} M`;
const S = { dasar: "exchange", sk: "tengah", mode: "kalibrasi", k: 2 };
let TREN = null;

function kolom(x, y0, w, h) {
  const r = Math.min(5, h, w / 2), yt = y0 - h;
  return `M${x},${y0}V${yt + r}Q${x},${yt} ${x + r},${yt}H${x + w - r}Q${x + w},${yt} ${x + w},${yt + r}V${y0}Z`;
}
function langkahBulat(x) { const p = 10 ** Math.floor(Math.log10(x)); const m = x / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p; }

/** Grafik batang satu seri, dengan tooltip per batang. */
function batang(wadah, data, { warna, aria, judulTip, namaNilai }) {
  wadah.replaceChildren();
  if (!data.length) return;
  const W = Math.max(300, wadah.clientWidth || 640), H = W < 520 ? 220 : 260;
  const kiri = 54, kanan = 6, atas = 22, bawah = 30;
  const maks = Math.max(1, ...data.map((d) => d.nilai));
  const langkah = langkahBulat(maks / 3), puncak = Math.ceil(maks / langkah) * langkah;
  const y = (v) => (v / puncak) * (H - atas - bawah);
  const pita = (W - kiri - kanan) / data.length, lebar = Math.min(40, pita * 0.56);
  const s = svg("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": aria });
  for (let v = langkah; v <= puncak + 1e-9; v += langkah) {
    const yy = H - bawah - y(v);
    s.append(svg("line", { class: "kisi-garis", x1: kiri, x2: W - kanan, y1: yy, y2: yy }), svg("text", { x: kiri - 10, y: yy + 4, "text-anchor": "end" }, sumbu(v, "idr")));
  }
  const tip = buatTip(wadah);
  const iMaks = data.reduce((m, d, i) => (d.nilai > data[m].nilai ? i : m), 0);
  data.forEach((d, i) => {
    const cx = kiri + pita * i + pita / 2, h = y(d.nilai);
    const g = svg("g", { class: "kolom", tabindex: 0, "aria-label": `${d.label}: ${rupiah(d.nilai)}` });
    g.append(svg("rect", { class: "latar", x: cx - pita / 2 + 3, y: atas, width: pita - 6, height: H - atas - bawah, rx: 8 }));
    if (h > 0.5) g.append(svg("path", { class: "batang tumbuh-atas", style: `--i:${i}`, fill: warna, d: kolom(cx - lebar / 2, H - bawah - 1, lebar, Math.max(0.5, h - 1)) }));
    if (i === iMaks && h > 0.5) g.append(svg("text", { class: "label-nilai", x: cx, y: H - bawah - h - 8, "text-anchor": "middle" }, rupiah(d.nilai)));
    g.append(svg("rect", { class: "target", x: cx - pita / 2, y: atas, width: pita, height: H - atas - bawah }));
    s.append(g, svg("text", { x: cx, y: H - 9, "text-anchor": "middle" }, d.label));
    const tampil = () => {
      wadah.classList.add("redam");
      const k = wadah.getBoundingClientRect(), r = g.getBoundingClientRect();
      tip.tampil([el("div", { class: "judul" }, judulTip(d)), barisTip(warna, namaNilai, rupiah(d.nilai)), d.catatan ? el("div", { class: "kaki-tip" }, d.catatan) : null], r.left - k.left + r.width / 2, Math.max(60, (H - bawah - h) * k.width / W));
    };
    const sembunyi = () => { wadah.classList.remove("redam"); tip.sembunyi(); };
    g.addEventListener("pointerenter", tampil); g.addEventListener("focus", tampil);
    g.addEventListener("pointerleave", sembunyi); g.addEventListener("blur", sembunyi);
  });
  s.append(svg("line", { class: "dasar", x1: kiri, x2: W - kanan, y1: H - bawah, y2: H - bawah }));
  wadah.prepend(s);
}

// ---------------------------------------------------------------------------

function gambarKonteks() {
  const P = K.penerimaan.kumulatif;
  document.querySelector('[data-k="kumulatif"]').textContent = rupiahRinci(P.total);
  const nm = document.querySelector('[data-k="kumulatif-nama"]');
  if (nm && P.sampai) nm.textContent = `Penerimaan pajak kripto sampai ${new Date(P.sampai).toLocaleDateString("id-ID", { month: "long", year: "numeric" })}`;
  document.querySelector('[data-k="kumulatif-sub"]').textContent = `terdiri atas PPh Pasal 22 ${rupiahRinci(P.pph22)} dan PPN ${rupiahRinci(P.ppn_dn)}`;
}

function gambarRezim() {
  $("daftar-rezim").replaceChildren(...K.rezim.map((r, i) => el("li", { style: `--i:${i}` },
    el("div", { class: "kepala-rezim" }, el("span", { class: "nomor" }, String(i + 1)),
      el("div", {}, el("h3", {}, r.nama), el("small", {}, `${tgl(r.mulai)} – ${r.akhir.startsWith("2099") ? "sekarang" : tgl(r.akhir)}`))),
    el("p", {}, r.ringkas),
    el("a", { href: r.sumber, rel: "noopener" }, "Lihat sumber"))));
  $("tabel-tarif").replaceChildren(
    el("thead", {}, el("tr", {}, el("th", {}, "Periode"), el("th", { class: "ka" }, "PPh, dalam negeri"), el("th", { class: "ka" }, "PPN, dalam negeri"), el("th", { class: "ka" }, "PPh, luar negeri"), el("th", { class: "ka" }, "PPN, luar negeri"))),
    el("tbody", {}, K.rezim.map((r) => el("tr", {}, el("td", { class: "nama" }, r.nama),
      ...["pph_dalam", "ppn_dalam", "pph_luar", "ppn_luar"].map((k) => {
        const u = r.tarif_umum?.[k];
        if (u) return el("td", { class: "ka sel-tarif" }, el("b", {}, u.angka), el("small", {}, u.ket));
        return el("td", { class: "ka sel-tarif" }, el("b", {}, r[k] ? persen(r[k], 2) : "–"), el("small", {}, r[k] ? "final, dari nilai transaksi" : ""));
      })))));
}

/**
 * Realisasi per tahun: batang dengan label nilai, pita latar per masa ketentuan, arsiran untuk tahun yang
 * belum penuh, perubahan dari tahun penuh sebelumnya, dan tarif efektif (penerimaan ÷ nilai transaksi OJK)
 * di bawah setiap tahun. Tarif efektif ditulis sebagai teks, bukan sumbu kedua.
 */
function grafikPenerimaan(wadah, data) {
  wadah.replaceChildren();
  if (!data.length) return;
  const W = Math.max(300, wadah.clientWidth || 640), sempit = W < 520, H = sempit ? 280 : 320;
  const kiri = 54, kanan = 8, atas = 46, bawah = sempit ? 52 : 56;
  const maks = Math.max(1, ...data.map((d) => d.nilai));
  const langkah = langkahBulat(maks / 3), puncak = Math.ceil((maks * 1.08) / langkah) * langkah;
  const tinggi = H - atas - bawah;
  const y = (v) => (v / puncak) * tinggi;
  const pita = (W - kiri - kanan) / data.length, lebar = Math.min(sempit ? 34 : 54, pita * 0.56);
  const s = svg("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "Realisasi penerimaan pajak aset kripto per tahun, dengan masa ketentuan dan tarif efektif" });
  const defs = svg("defs");
  defs.append(svg("pattern", { id: "arsir-penerimaan", width: 6, height: 6, patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" }, svg("rect", { width: 6, height: 6, fill: "var(--banding)", opacity: 0.35 }), svg("line", { x1: 0, y1: 0, x2: 0, y2: 6, stroke: "var(--banding)", "stroke-width": 3 })));
  s.append(defs);
  // pita masa ketentuan: tahun dikelompokkan menurut rezim yang berlaku sepanjang tahun itu
  const rezimTahun = (th) => {
    // hanya ketentuan pajak khusus kripto; penerimaan baru ada sejak PMK 68/2022 berlaku (Mei 2022)
    const r = K.rezim.filter((z) => (z.id === "pmk68" || z.id === "pmk50") && z.mulai.slice(0, 4) <= th && z.akhir.slice(0, 4) >= th);
    return r.length > 1 ? "peralihan" : r[0]?.id || null;
  };
  const kelompok = [];
  data.forEach((d, i) => { const id = rezimTahun(d.label); if (kelompok.at(-1)?.id === id) kelompok.at(-1).akhir = i; else kelompok.push({ id, mulai: i, akhir: i }); });
  const nama = sempit ? { pmk68: "PMK 68", pmk50: "PMK 50", peralihan: "Transisi" } : { pmk68: "PMK 68/2022", pmk50: "PMK 50/2025", peralihan: "Peralihan tarif" };
  kelompok.forEach((k, j) => {
    if (!k.id) return;
    const x0 = kiri + pita * k.mulai, x1 = kiri + pita * (k.akhir + 1);
    s.append(svg("rect", { class: `pita-rezim r-${k.id}`, x: x0, y: atas - 26, width: x1 - x0, height: tinggi + 26, opacity: j % 2 ? 0.55 : 0.3 }),
      svg("text", { class: "label-rezim", x: sempit ? (x0 + x1) / 2 : x0 + 8, y: atas - 10, "text-anchor": sempit ? "middle" : "start", style: sempit ? "font-size:10px" : null }, nama[k.id] || k.id));
  });
  for (let v = langkah; v <= puncak + 1e-9; v += langkah) {
    const yy = H - bawah - y(v);
    s.append(svg("line", { class: "kisi-garis", x1: kiri, x2: W - kanan, y1: yy, y2: yy }), svg("text", { x: kiri - 10, y: yy + 4, "text-anchor": "end" }, sumbu(v, "idr")));
  }
  const tip = buatTip(wadah);
  data.forEach((d, i) => {
    const cx = kiri + pita * i + pita / 2, h = y(d.nilai), sebagian = Boolean(d.catatan);
    const g = svg("g", { class: "kolom", tabindex: 0, "aria-label": `${d.label}: ${rupiah(d.nilai)}${sebagian ? `, ${d.catatan}` : ""}${d.efektif ? `, tarif efektif ${persen(d.efektif, 3)}` : ""}` });
    g.append(svg("rect", { class: "latar", x: cx - pita / 2 + 3, y: atas, width: pita - 6, height: tinggi, rx: 8 }));
    if (h > 0.5) g.append(svg("path", { class: "batang tumbuh-atas", style: `--i:${i}`, fill: sebagian ? "url(#arsir-penerimaan)" : "var(--banding)", stroke: sebagian ? "var(--banding)" : "none", "stroke-width": sebagian ? 1.5 : 0, d: kolom(cx - lebar / 2, H - bawah - 1, lebar, Math.max(0.5, h - 1)) }));
    g.append(svg("text", { class: "label-nilai", x: cx, y: H - bawah - h - 8, "text-anchor": "middle" }, sempit ? sumbu(d.nilai, "idr") : rupiah(d.nilai)));
    // perubahan dari tahun sebelumnya, hanya bila keduanya tahun penuh
    const sebelum = data[i - 1];
    if (sebelum && !sebelum.catatan && !sebagian && sebelum.nilai > 0 && !sempit) {
      const ubah = d.nilai / sebelum.nilai - 1;
      g.append(svg("text", { class: `label-ubah ${ubah >= 0 ? "naik" : "turun"}`, x: cx, y: H - bawah - h - 24, "text-anchor": "middle" }, `${ubah >= 0 ? "▲" : "▼"} ${persen(Math.abs(ubah), 0)}`));
    }
    g.append(svg("rect", { class: "target", x: cx - pita / 2, y: atas, width: pita, height: tinggi }));
    s.append(g, svg("text", { class: "label-tahun", x: cx, y: H - bawah + 18, "text-anchor": "middle" }, d.label));
    if (sebagian && !sempit) s.append(svg("text", { class: "label-sebagian", x: cx, y: H - bawah + 32, "text-anchor": "middle" }, d.catatan));
    if (sebagian && sempit) s.append(svg("text", { class: "label-sebagian", x: cx, y: H - bawah + 32, "text-anchor": "middle" }, "sebagian"));
    if (d.efektif) s.append(svg("text", { class: "label-efektif", x: cx, y: H - bawah + (sebagian ? 46 : 32), "text-anchor": "middle" }, sempit ? persen(d.efektif, 2) : `efektif ${persen(d.efektif, 3)}`));
    const tampil = () => {
      wadah.classList.add("redam");
      const k = wadah.getBoundingClientRect(), r = g.getBoundingClientRect();
      tip.tampil([el("div", { class: "judul" }, `Tahun ${d.label}`), barisTip("var(--banding)", "Penerimaan", rupiah(d.nilai)),
        d.ojk ? barisTip("var(--tinta-3)", "Nilai transaksi OJK", rupiah(d.ojk)) : null,
        d.efektif ? barisTip("var(--tinta-3)", "Tarif efektif", persen(d.efektif, 3)) : null,
        sebagian ? el("div", { class: "kaki-tip" }, `Periode ${d.catatan}; tidak dibandingkan dengan tahun penuh.`) : null],
      r.left - k.left + r.width / 2, Math.max(60, (H - bawah - h) * k.width / W));
    };
    const sembunyi = () => { wadah.classList.remove("redam"); tip.sembunyi(); };
    g.addEventListener("pointerenter", tampil); g.addEventListener("focus", tampil);
    g.addEventListener("pointerleave", sembunyi); g.addEventListener("blur", sembunyi);
  });
  s.append(svg("line", { class: "dasar", x1: kiri, x2: W - kanan, y1: H - bawah, y2: H - bawah }));
  wadah.prepend(s);
}

function gambarPenerimaan() {
  const P = K.penerimaan;
  const ojkTahun = new Map((OJK?.nilai || []).map((v) => [v.periode, v]));
  const data = P.per_tahun.map((x) => {
    const o = ojkTahun.get(x.tahun);
    // tarif efektif hanya bila periode penerimaan dan nilai transaksi sama
    const setara = o && (x.tahun !== "2022");
    return { label: x.tahun, nilai: x.nilai, catatan: x.catatan || null, ojk: o?.nilai, efektif: setara ? x.nilai / o.nilai : null };
  });
  const gambar = () => grafikPenerimaan($("grafik-penerimaan"), data);
  saatTerlihat($("grafik-penerimaan"), gambar);
  addEventListener("resize", () => { clearTimeout(gambarPenerimaan.t); gambarPenerimaan.t = setTimeout(gambar, 180); });
  $("ket-penerimaan").replaceChildren("Batang berarsir mencakup sebagian tahun. Tarif efektif adalah penerimaan dibagi nilai transaksi di exchange berizin menurut OJK; untuk 2022 tidak dihitung karena periodenya berbeda. Sumber: ", el("a", { href: P.url, rel: "noopener" }, P.sumber), ". ", ...P.per_tahun.filter((x) => x.catatan).map((x) => `Angka ${x.tahun} mencakup ${x.catatan}. `));

  const nilaiOjk = new Map((OJK?.nilai || []).map((v) => [v.periode, v]));
  const baris = P.per_tahun.filter((x) => nilaiOjk.has(x.tahun)).map((x) => {
    const o = nilaiOjk.get(x.tahun);
    return el("tr", {}, el("td", { class: "nama" }, x.tahun),
      el("td", { class: "ka" }, el("a", { href: o.url, rel: "noopener" }, rupiah(o.nilai))),
      el("td", { class: "ka" }, rupiah(x.nilai)),
      el("td", { class: "ka" }, persen(x.nilai / o.nilai, 3)),
      el("td", { class: "redup" }, x.tahun === "2022" ? "Penerimaan hanya mencakup Mei–Desember, sedangkan nilai transaksi mencakup setahun penuh." : x.tahun === "2025" ? "Tarif lama berlaku Januari–Juli dan tarif baru berlaku Agustus–Desember." : o.sampai ? `Nilai transaksi dan penerimaan sama-sama sampai ${["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"][+o.sampai.slice(5, 7) - 1]}.` : ""));
  });
  $("tabel-efektif").replaceChildren(
    el("thead", {}, el("tr", {}, el("th", {}, "Tahun"), el("th", { class: "ka" }, "Nilai transaksi di exchange berizin"), el("th", { class: "ka" }, "Penerimaan pajak"), el("th", { class: "ka" }, "Tarif efektif"), el("th", {}, "Catatan"))),
    el("tbody", {}, baris));
}

// ---------------------------------------------------------------------------
// Simulasi

/** Tarif rata-rata per tahun untuk transaksi di platform luar negeri, ditimbang per bulan. */
function tarifTahun(tahun) {
  const s = K.simulasi.porsi_jual;
  let jumlah = 0;
  const dipakai = new Set();
  for (let m = 1; m <= 12; m++) {
    const t = `${tahun}-${String(m).padStart(2, "0")}-15`;
    const r = K.rezim.find((x) => x.mulai <= t && t <= x.akhir);
    if (!r) continue;
    jumlah += s * r.pph_luar + (1 - s) * r.ppn_luar;
    if (r.pph_luar || r.ppn_luar) dipakai.add(r.singkat || r.nama);
  }
  return { tarif: jumlah / 12, rezim: [...dipakai] };
}

/** Tarif satu sisi rata-rata per tahun di exchange dalam negeri (PPh atas porsi jual, PPN atas porsi beli). */
function tarifDalamTahun(tahun) {
  const s = K.simulasi.porsi_jual;
  let jumlah = 0;
  for (let m = 1; m <= 12; m++) {
    const t = `${tahun}-${String(m).padStart(2, "0")}-15`;
    const r = K.rezim.find((x) => x.mulai <= t && t <= x.akhir);
    if (r) jumlah += s * r.pph_dalam + (1 - s) * r.ppn_dalam;
  }
  return jumlah / 12;
}

/**
 * Faktor sisi per tahun: realisasi ÷ (nilai transaksi OJK × tarif satu sisi). Nilai 1 berarti setiap rupiah nilai
 * transaksi dikenai pajak di satu sisi; nilai 2 berarti di kedua sisi. Periode nilai transaksi dan realisasi harus sama.
 */
function faktorSisi() {
  const tahun = K.simulasi.kalibrasi_sisi?.tahun || [];
  const nilai = new Map((OJK?.nilai || []).filter((v) => v.nilai).map((v) => [v.periode, v]));
  const hasil = [];
  for (const th of tahun) {
    const o = nilai.get(th), real = K.penerimaan.per_tahun.find((x) => x.tahun === th), tarif = tarifDalamTahun(th);
    if (!o || !real || !tarif) continue;
    const bulanOjk = o.sampai ? +o.sampai.slice(5, 7) : 12;
    const bulanReal = /Januari–(\w+)/.exec(real.catatan || "") ? ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"].indexOf(/Januari–(\w+)/.exec(real.catatan)[1]) + 1 : 12;
    if (bulanOjk !== bulanReal) continue; // periode tidak sama, tidak dipakai
    hasil.push({ tahun: th, f: real.nilai / (o.nilai * tarif), efektif: real.nilai / o.nilai, tarif });
  }
  const urut = hasil.map((x) => x.f).sort((a, b) => a - b);
  const median = urut.length ? (urut.length % 2 ? urut[(urut.length - 1) / 2] : (urut[urut.length / 2 - 1] + urut[urut.length / 2]) / 2) : null;
  return { tahun: hasil, median };
}

/** Apakah neraca terbit sudah memuat rincian arus ke exchange luar negeri dan arus bruto (model ≥ Desember 2026). */
const rinciTersedia = () => N?.tahunan?.some((t) => t.ke_exchange_asing && t.bruto_teramati);

/** Perputaran per tahun. Kalibrasi: nilai transaksi exchange berizin dibagi arus on-chain bruto teramati. */
function perputaran(t, mode = S.mode) {
  if (mode === "manual" || !rinciTersedia()) return { k: S.k, sumber: "manual" };
  const nilai = new Map((OJK?.nilai || []).filter((v) => v.nilai).map((v) => [v.periode, v.nilai]));
  const k = (th) => { const x = N.tahunan.find((y) => y.tahun === th); return x?.bruto_teramati?.idr > 0 && nilai.has(th) ? nilai.get(th) / x.bruto_teramati.idr : null; };
  const langsung = k(t.tahun);
  if (langsung != null) return { k: langsung, sumber: `OJK ${t.tahun}` };
  const cadangan = [...nilai.keys()].sort().reverse().find((th) => k(th) != null);
  return cadangan ? { k: k(cadangan), sumber: `OJK ${cadangan} (cadangan)` } : { k: S.k, sumber: "manual" };
}

/** Dana yang keluar per tahun dalam rupiah, menurut dasar dan skenario. */
function danaKeluar(t, sk, dasar = S.dasar) {
  const kurs = t.kurs_rata || 0;
  const q = K.simulasi.q_milik?.[sk] ?? 1;
  if (dasar === "dua_arah" && t.ke_exchange_asing) return (t.ke_exchange_asing.keluar[sk] + t.ke_exchange_asing.masuk[sk]) * q * kurs;
  if (dasar === "exchange" && t.ke_exchange_asing) return t.ke_exchange_asing.keluar[sk] * q * kurs;
  if (dasar === "batas_bawah" || ((dasar === "exchange" || dasar === "dua_arah") && !t.ke_exchange_asing)) return Math.max(0, t.A.keluar[sk] - t.B.keluar[sk]) * kurs;
  return t.A.keluar[sk] * kurs;
}

function hitungSimulasi({ dasar = S.dasar, mode = S.mode } = {}) {
  if (dasar === "triangulasi") return hitungTriangulasi(mode);
  const penerimaan = new Map(K.penerimaan.per_tahun.map((x) => [x.tahun, x]));
  return N.tahunan.map((t) => {
    const dana = danaKeluar(t, S.sk, dasar);
    const { k, sumber } = perputaran(t, mode);
    const { tarif, rezim } = tarifTahun(t.tahun);
    const ujung = ["rendah", "tinggi"].map((sk) => danaKeluar(t, sk, dasar) * k * tarif);
    const real = penerimaan.get(t.tahun);
    return { tahun: t.tahun, dana, k, sumberK: sumber, tarif, rezim, pajak: dana * k * tarif, bawah: Math.min(...ujung), atas: Math.max(...ujung),
      penerimaan: real?.nilai ?? null, catatanPenerimaan: real?.catatan ?? null,
      // perputaran yang membuat indikasi potensi setara dengan penerimaan tahun itu
      kSetara: real && dana * tarif > 0 ? real.nilai / (dana * tarif) : null, keyakinan: t.keyakinan };
  });
}

/**
 * Triangulasi: rata-rata geometrik estimasi on-chain dua arah dan pendekatan pangsa platform pada
 * tahun yang keduanya tersedia; rentang = nilai terkecil dan terbesar dari kedua metode.
 */
function hitungTriangulasi(mode = S.mode) {
  const dasar = K.simulasi.triangulasi?.komponen?.[0] || "dua_arah";
  const H = hitungSimulasi({ dasar, mode });
  const pangsa = new Map((hitungPangsa() || []).map((x) => [x.tahun, x]));
  return H.map((x) => {
    const p = pangsa.get(x.tahun);
    if (!p || !(x.pajak > 0)) return { ...x, metode: "on-chain saja" };
    const g = Math.sqrt(x.pajak * p.pajak);
    return { ...x, pajak: g, bawah: Math.min(x.bawah, p.pajak), atas: Math.max(x.atas, p.pajak), metode: "on-chain dan pangsa", pajakOnchain: x.pajak, pajakPangsa: p.pajak,
      kSetara: x.kSetara != null ? x.kSetara * (x.pajak / g) : null };
  });
}

/** Pendekatan pangsa platform: nilai transaksi domestik × s/(1−s), s = porsi minat pencarian ke exchange luar negeri. */
function hitungPangsa() {
  const g = TREN?.kelompok?.find((k) => k.id === "exchange");
  if (!g?.turunan || !OJK) return null;
  const nilai = new Map((OJK.nilai || []).filter((v) => v.nilai).map((v) => [v.periode, v.nilai]));
  const hasil = [];
  for (const th of nilai.keys()) {
    const { tarif } = tarifTahun(th);
    if (!tarif) continue;
    const idx = g.bulan.map((b, i) => (b.startsWith(th) ? i : -1)).filter((i) => i >= 0);
    const p = idx.map((i) => g.turunan.porsi_asing[i]).filter((v) => v != null);
    if (!p.length) continue;
    const sAsing = p.reduce((a, b) => a + b, 0) / p.length;
    hasil.push({ tahun: th, s: sAsing, pajak: nilai.get(th) * (sAsing / (1 - sAsing)) * tarif });
  }
  return hasil.length ? hasil : null;
}

/** Dumbbell berskala log: penerimaan DJP (ungu) dan indikasi potensi (jingga, dengan rentang skenario) per tahun. */
function dumbbell(wadah, H) {
  wadah.replaceChildren();
  const baris = H.filter((x) => x.pajak > 0 || x.penerimaan);
  if (!baris.length) return;
  const W = Math.max(300, wadah.clientWidth || 640), sempit = W < 440;
  const kiri = 52, kanan = sempit ? 12 : 132, atas = 30, tinggiBaris = 42, H0 = atas + baris.length * tinggiBaris + 8;
  const nilai = baris.flatMap((x) => [x.bawah, x.atas, x.pajak, x.penerimaan]).filter((v) => v > 0);
  const lo = Math.floor(Math.log10(Math.min(...nilai))), hi = Math.ceil(Math.log10(Math.max(...nilai)));
  const x = (v) => kiri + ((Math.log10(v) - lo) / Math.max(1, hi - lo)) * (W - kiri - kanan);
  const s = svg("svg", { viewBox: `0 0 ${W} ${H0}`, role: "img", "aria-label": "Perbandingan indikasi potensi pajak dengan realisasi penerimaan pajak kripto per tahun, skala logaritmik" });
  const lompat = Math.max(1, Math.ceil((hi - lo + 1) / (sempit ? 4 : 7)));
  for (let p = lo; p <= hi; p++) {
    const xx = x(10 ** p);
    s.append(svg("line", { class: "kisi-garis", x1: xx, x2: xx, y1: atas - 8, y2: H0 - 6 }));
    if ((hi - p) % lompat === 0) s.append(svg("text", { x: xx, y: atas - 14, "text-anchor": "middle" }, dekade(p)));
  }
  const tip = buatTip(wadah);
  baris.forEach((d, i) => {
    const y = atas + i * tinggiBaris + tinggiBaris / 2;
    const g = svg("g", { class: "kolom", tabindex: 0, "aria-label": `${d.tahun}: indikasi ${rupiah(d.pajak)}, penerimaan ${d.penerimaan ? rupiah(d.penerimaan) : "tidak tersedia"}` });
    g.append(svg("rect", { class: "latar", x: kiri - 46, y: y - tinggiBaris / 2 + 3, width: W - kiri + 46 - 4, height: tinggiBaris - 6, rx: 8 }));
    g.append(svg("text", { x: kiri - 12, y: y + 4, "text-anchor": "end", class: "label-baris" }, d.tahun));
    if (d.pajak > 0 && d.penerimaan) g.append(svg("line", { x1: x(d.pajak), x2: x(d.penerimaan), y1: y, y2: y, stroke: "var(--garis)", "stroke-width": 2 }));
    if (d.atas > 0 && d.bawah > 0) g.append(svg("rect", { x: x(d.bawah), y: y - 5, width: Math.max(2, x(d.atas) - x(d.bawah)), height: 10, rx: 5, fill: "var(--keluar)", opacity: 0.22 }));
    if (d.pajak > 0) g.append(svg("circle", { cx: x(d.pajak), cy: y, r: 6.5, fill: "var(--keluar)", stroke: "var(--putih)", "stroke-width": 2 }));
    if (d.penerimaan) g.append(svg("circle", { cx: x(d.penerimaan), cy: y, r: 6.5, fill: "var(--banding)", stroke: "var(--putih)", "stroke-width": 2 }));
    if (!sempit && d.penerimaan && d.pajak > 0) g.append(svg("text", { x: W - kanan + 14, y: y + 4, class: `label-rasio ${d.pajak > d.penerimaan ? "lebih" : "kurang"}` }, `${persenRasio(d.pajak / d.penerimaan)} dari realisasi`));
    s.append(g);
    const tampil = () => {
      wadah.classList.add("redam");
      const k = wadah.getBoundingClientRect(), r = g.getBoundingClientRect();
      tip.tampil([el("div", { class: "judul" }, `Tahun ${d.tahun}`),
        barisTip("var(--keluar)", "Indikasi potensi", rupiah(d.pajak)),
        barisTip("var(--keluar)", "Rentang skenario", `${rupiah(d.bawah)} – ${rupiah(d.atas)}`),
        d.penerimaan ? barisTip("var(--banding)", "Penerimaan DJP", rupiah(d.penerimaan)) : null,
        d.catatanPenerimaan ? el("div", { class: "kaki-tip" }, `Penerimaan ${d.catatanPenerimaan}`) : null],
      r.left - k.left + r.width / 2, r.top - k.top + 4);
    };
    const sembunyi = () => { wadah.classList.remove("redam"); tip.sembunyi(); };
    g.addEventListener("pointerenter", tampil); g.addEventListener("focus", tampil);
    g.addEventListener("pointerleave", sembunyi); g.addEventListener("blur", sembunyi);
  });
  wadah.prepend(s);
}
/** Label sumbu logaritmik dalam satuan rupiah yang lazim: rb, jt, M (miliar), T (triliun). */
function dekade(p) {
  const [n, u] = p >= 12 ? [10 ** (p - 12), "T"] : p >= 9 ? [10 ** (p - 9), "M"] : p >= 6 ? [10 ** (p - 6), "jt"] : p >= 3 ? [10 ** (p - 3), "rb"] : [10 ** p, ""];
  return `${n.toLocaleString("id-ID")}${u ? " " + u : ""}`;
}
const persenRasio = (r) => r >= 0.1 ? persen(r, 0) : r >= 0.001 ? persen(r, 2) : `${(r * 100).toLocaleString("id-ID", { maximumSignificantDigits: 2 })}%`;

const formatK = (k) => `${k >= 1000 ? Math.round(k).toLocaleString("id-ID") : bilangan(Math.round(k * 10) / 10)}×`;
const LABEL_DASAR = { triangulasi: "Dasar on-chain dua arah (triangulasi)", dua_arah: "Arus dua arah dengan exchange luar negeri", exchange: "Dana ke exchange luar negeri", batas_bawah: "Dana milik penduduk (batas bawah)", seluruh: "Seluruh arus keluar" };

function gambarSimulasi() {
  if (!N?.tahunan?.length) return;
  const H = hitungSimulasi().filter((x) => x.tarif > 0);
  const total = H.reduce((a, x) => a + x.pajak, 0), dana = H.reduce((a, x) => a + x.dana, 0);
  const riil = H.reduce((a, x) => a + (x.penerimaan || 0), 0);
  $("total-simulasi").textContent = rupiah(total);
  const kTeks = S.mode === "manual" || !rinciTersedia() ? `perputaran ${bilangan(S.k)}× per tahun` : "perputaran terkalibrasi OJK";
  const namaDana = S.dasar === "dua_arah" || S.dasar === "triangulasi" ? "arus dua arah dengan exchange luar negeri" : "dana keluar";
  $("sub-simulasi").textContent = S.dasar === "triangulasi" ? `rata-rata geometrik estimasi on-chain (${namaDana} ${rupiah(dana)}, ${kTeks}) dan pangsa platform, skenario ${S.sk}` : `dari ${namaDana} sebesar ${rupiah(dana)} dengan ${kTeks}, skenario ${S.sk}`;
  $("nilai-perputaran").textContent = `${bilangan(S.k)}×`;
  dumbbell($("grafik-simulasi"), H);

  const acuan = [...H].reverse().find((x) => x.penerimaan && !x.catatanPenerimaan && x.kSetara) || H.find((x) => x.kSetara);
  $("acuan-simulasi").replaceChildren(
    el("div", {}, el("span", {}, "Realisasi penerimaan pada tahun yang sama"), el("b", {}, rupiah(riil))),
    el("div", {}, el("span", {}, "Indikasi potensi dibanding realisasi"), el("b", {}, riil ? persenRasio(total / riil) : "–")),
    acuan ? el("div", {}, el("span", {}, `Perputaran agar setara penerimaan ${acuan.tahun}`), el("b", {}, formatK(acuan.kSetara))) : null);

  $("tabel-simulasi").replaceChildren(
    el("thead", {}, el("tr", {}, el("th", {}, "Tahun"), el("th", { class: "ka" }, LABEL_DASAR[S.dasar]), el("th", { class: "ka" }, "Perputaran"), el("th", {}, "Ketentuan"), el("th", { class: "ka" }, "Tarif rata-rata"), el("th", { class: "ka" }, "Indikasi pajak"), el("th", { class: "ka" }, "Rentang skenario"), el("th", { class: "ka" }, "Penerimaan DJP"), el("th", { class: "ka" }, "Rasio"), el("th", {}, "Keyakinan"))),
    el("tbody", {}, H.map((x) => el("tr", {}, el("td", { class: "nama" }, x.tahun), el("td", { class: "ka" }, rupiah(x.dana)),
      el("td", { class: "ka" }, formatK(x.k), x.sumberK !== "manual" ? el("small", { class: "catatan-sel" }, x.sumberK) : null),
      el("td", {}, x.rezim.join(" dan ")),
      el("td", { class: "ka" }, persen(x.tarif, 2)), el("td", { class: "ka" }, rupiah(x.pajak)),
      el("td", { class: "ka redup" }, `${rupiah(x.bawah)} – ${rupiah(x.atas)}`),
      el("td", { class: "ka" }, x.penerimaan ? rupiah(x.penerimaan) : "–", x.catatanPenerimaan ? el("small", { class: "catatan-sel" }, x.catatanPenerimaan) : null),
      el("td", { class: "ka" }, x.penerimaan ? persenRasio(x.pajak / x.penerimaan) : "–"),
      el("td", {}, x.keyakinan)))),
    el("tfoot", {}, el("tr", {}, el("td", { class: "nama" }, "Jumlah"), el("td", { class: "ka" }, rupiah(dana)), el("td"), el("td"), el("td"), el("td", { class: "ka" }, rupiah(total)), el("td"), el("td", { class: "ka" }, rupiah(riil)), el("td", { class: "ka" }, riil ? persenRasio(total / riil) : "–"), el("td"))));
  gambarKumulasi(H);
  gambarGali(H);
}

/** Potensi yang masih terbuka: jendela penetapan (5 tahun) dan pidana (10 tahun) per tahun pajak. */
function gambarGali(H) {
  const D = K.daluwarsa;
  if (!D || !$("lini-gali")) return;
  const kini = new Date(), thKini = kini.getFullYear();
  const hari = (a, b) => Math.ceil((b - a) / 864e5);
  const potensi = new Map(H.map((x) => [x.tahun, x]));
  const nilaiOjk = new Map((OJK?.nilai || []).filter((v) => v.nilai).map((v) => [v.periode, v.nilai]));
  const baris = [];
  for (let th = Math.max(D.tahun_awal, thKini - D.pidana_tahun); th <= thKini; th++) {
    const tetap = new Date(th + D.penetapan_tahun, 11, 31, 23, 59), pidana = new Date(th + D.pidana_tahun, 11, 31, 23, 59);
    const sisa = hari(kini, tetap);
    const status = sisa < 0 ? "pidana" : sisa <= D.hampir_tutup_hari ? "hampir" : "terbuka";
    const p = potensi.get(String(th));
    baris.push({ th, tetap, pidana, sisa, status, p, ojk: nilaiOjk.get(String(th)) });
  }
  const fmtT = (d) => d.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
  $("hari-ini-gali").textContent = `Dihitung per ${fmtT(kini)}`;
  $("lini-gali").replaceChildren(...baris.map((b) => {
    const total = D.penetapan_tahun * 365, lewat = Math.min(1, Math.max(0, 1 - b.sisa / total));
    return el("div", { class: `baris-gali ${b.status}` },
      el("b", { class: "th" }, String(b.th)),
      el("div", { class: "jendela" }, el("i", { style: `--isi:${(lewat * 100).toFixed(1)}%` })),
      el("div", { class: "ket" },
        el("span", { class: "status" }, b.status === "pidana" ? "Hanya jalur pidana" : b.status === "hampir" ? `Sisa ${bilangan(b.sisa)} hari` : `Sisa ${bilangan(Math.floor(b.sisa / 365))} tahun lebih`),
        el("small", {}, b.status === "pidana" ? `penetapan sudah lewat; penuntutan pidana sampai ${fmtT(b.pidana)}` : `penetapan sampai ${fmtT(b.tetap)}`)),
      el("div", { class: "nilai" },
        b.p?.pajak > 0 ? [el("b", {}, rupiah(b.p.pajak)), el("small", {}, "indikasi potensi platform luar negeri")]
          : b.ojk ? [el("b", {}, rupiah(b.ojk)), el("small", {}, "nilai transaksi exchange berizin; keuntungan kena tarif umum")]
          : [el("b", {}, "–"), el("small", {}, "belum ada data")]));
  }));
  const terbuka = baris.filter((b) => b.status !== "pidana" && b.p?.pajak > 0);
  const jumlah = terbuka.reduce((a, b) => a + b.p.pajak, 0);
  const genting = baris.filter((b) => b.status === "hampir");
  $("ket-gali").textContent = `Indikasi potensi pada tahun pajak yang masih dapat ditetapkan: ${rupiah(jumlah)}, mengikuti pilihan simulasi di atas. Batas waktu dihitung dari akhir tahun pajak; untuk PPh final yang dipungut per masa, batasnya dihitung dari akhir setiap bulan sehingga sedikit lebih awal.`;
  $("prioritas-gali").textContent = genting.length ? `Tahun pajak ${genting.map((b) => b.th).join(" dan ")} tinggal ${genting.map((b) => `${bilangan(b.sisa)} hari`).join(" dan ")} lagi sebelum surat ketetapan tidak bisa diterbitkan.` : "Saat ini tidak ada tahun pajak yang jendela penetapannya tinggal kurang dari setahun.";
}

/** Batang ganda kumulatif per tahun: realisasi (ungu) dan indikasi potensi (jingga) dengan kumis rentang skenario. */
function gambarKumulasi(H) {
  const tahun = H.map((x) => x.tahun);
  let r = 0, p = 0, lo = 0, hi = 0;
  const data = H.map((x) => { r += x.penerimaan || 0; p += x.pajak; lo += x.bawah; hi += x.atas; return { tahun: x.tahun, r, p, lo, hi }; });
  const akhir = data.at(-1) || { r: 0, p: 0, lo: 0, hi: 0 };
  const sampai = K.penerimaan.kumulatif?.sampai ? tgl(K.penerimaan.kumulatif.sampai) : tahun.at(-1);
  $("angka-kumulasi").replaceChildren(
    el("div", { class: "kartu-angka" }, el("div", { class: "nama" }, `Realisasi sejak Mei 2022 sampai ${sampai}`), el("div", { class: "nilai" }, rupiahRinci(akhir.r)), el("div", { class: "sub" }, "PPh Pasal 22 dan PPN atas transaksi di dalam negeri")),
    el("div", { class: "kartu-angka" }, el("div", { class: "nama" }, "Indikasi potensi pada periode yang sama"), el("div", { class: "nilai" }, rupiah(akhir.p)), el("div", { class: "sub" }, `rentang ${rupiah(akhir.lo)} – ${rupiah(akhir.hi)}`)),
    el("div", { class: "kartu-angka" }, el("div", { class: "nama" }, "Potensi dibanding realisasi"), el("div", { class: "nilai" }, akhir.r ? persenRasio(akhir.p / akhir.r) : "–"), el("div", { class: "sub" }, "mengikuti pilihan pada simulasi")));
  const gambar = () => grafikKumulasi($("grafik-kumulasi"), data);
  gambar();
  if (!gambarKumulasi.dipasang) { gambarKumulasi.dipasang = true; addEventListener("resize", () => { clearTimeout(gambarKumulasi.t); gambarKumulasi.t = setTimeout(() => gambarKumulasi.akhir && grafikKumulasi($("grafik-kumulasi"), gambarKumulasi.akhir), 180); }); }
  gambarKumulasi.akhir = data;
  $("ket-kumulasi").textContent = `Realisasi bersumber dari ${K.penerimaan.sumber}. Angka 2022 hanya Mei–Desember. Untuk tahun berjalan, realisasi mencakup periode yang sudah dilaporkan, sedangkan potensi mencakup data on-chain sampai pembaruan terakhir.`;
}

/**
 * Kumulasi sebagai garis: titik awal nol pada Mei 2022, lalu nilai kumulatif setiap akhir tahun.
 * Pita menunjukkan rentang skenario potensi; area di antara potensi dan realisasi diberi warna samar
 * sebagai selisih yang belum tergali. Label nilai ditulis langsung di ujung garis.
 */
function grafikKumulasi(wadah, data) {
  wadah.replaceChildren();
  if (!data.length) return;
  const titik = [{ tahun: "Mei 2022", r: 0, p: 0, lo: 0, hi: 0, awal: true }, ...data];
  const n = titik.length;
  const W = Math.max(300, wadah.clientWidth || 640), sempit = W < 560, H = sempit ? 260 : 320;
  const kiri = 56, kanan = sempit ? 14 : 132, atas = 18, bawah = 30;
  const maks = Math.max(1, ...titik.flatMap((d) => [d.r, d.hi]));
  const langkah = langkahBulat(maks / 3), puncak = Math.ceil(maks / langkah) * langkah;
  const x = (i) => kiri + (i / (n - 1)) * (W - kiri - kanan);
  const y = (v) => H - bawah - (v / puncak) * (H - atas - bawah);
  const s = svg("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": `Realisasi penerimaan dan indikasi potensi kumulatif sejak Mei 2022: realisasi ${rupiah(data.at(-1).r)}, potensi ${rupiah(data.at(-1).p)}` });
  for (let v = langkah; v <= puncak + 1e-9; v += langkah) s.append(svg("line", { class: "kisi-garis", x1: kiri, x2: W - kanan, y1: y(v), y2: y(v) }), svg("text", { x: kiri - 10, y: y(v) + 4, "text-anchor": "end" }, sumbu(v, "idr")));
  const garis = (f) => titik.map((d, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(f(d)).toFixed(1)}`).join("");
  const pita = `${garis((d) => d.hi)}${titik.map((d, i) => `L${x(n - 1 - i).toFixed(1)},${y(titik[n - 1 - i].lo).toFixed(1)}`).join("")}Z`;
  const selisih = `${garis((d) => d.p)}${titik.map((d, i) => `L${x(n - 1 - i).toFixed(1)},${y(titik[n - 1 - i].r).toFixed(1)}`).join("")}Z`;
  s.append(svg("path", { class: "kum-pita", d: pita }), svg("path", { class: "kum-selisih", d: selisih }),
    svg("path", { class: "kum-garis potensi ", d: garis((d) => d.p) }), svg("path", { class: "kum-garis realisasi ", d: garis((d) => d.r) }));
  titik.forEach((d, i) => {
    if (d.awal) return;
    s.append(svg("circle", { class: "kum-titik potensi", cx: x(i), cy: y(d.p), r: 4.5 }), svg("circle", { class: "kum-titik realisasi", cx: x(i), cy: y(d.r), r: 4.5 }));
  });
  titik.forEach((d, i) => s.append(svg("text", { x: x(i), y: H - 9, "text-anchor": i === 0 ? "start" : i === n - 1 ? "end" : "middle" }, d.awal ? (sempit ? "Mei" : d.tahun) : sempit ? `’${d.tahun.slice(2)}` : `s.d. ${d.tahun}`)));
  const akhir = titik.at(-1), xa = x(n - 1);
  if (!sempit) {
    let ya = y(akhir.p), yb = y(akhir.r);
    if (yb - ya < 34) { const m = (ya + yb) / 2; ya = m - 17; yb = m + 17; }
    s.append(svg("text", { class: "kum-label potensi", x: xa + 12, y: ya - 2 }, "Indikasi potensi"), svg("text", { class: "kum-nilai potensi", x: xa + 12, y: ya + 14 }, rupiah(akhir.p)),
      svg("text", { class: "kum-label realisasi", x: xa + 12, y: yb - 2 }, "Realisasi"), svg("text", { class: "kum-nilai realisasi", x: xa + 12, y: yb + 14 }, rupiah(akhir.r)));
  }
  s.append(svg("line", { class: "dasar", x1: kiri, x2: W - kanan, y1: H - bawah, y2: H - bawah }));
  // garis bantu dan tooltip mengikuti kursor
  const bantu = svg("line", { class: "kum-bantu", x1: 0, x2: 0, y1: atas, y2: H - bawah, opacity: 0 });
  const tangkap = svg("rect", { x: kiri, y: atas, width: W - kiri - kanan, height: H - atas - bawah, fill: "transparent", tabindex: 0, "aria-label": "Geser untuk melihat angka per tahun" });
  s.append(bantu, tangkap);
  const tip = buatTip(wadah);
  const tampil = (i) => {
    i = Math.max(1, Math.min(n - 1, i));
    const d = titik[i];
    bantu.setAttribute("x1", x(i)); bantu.setAttribute("x2", x(i)); bantu.setAttribute("opacity", 1);
    const k = wadah.getBoundingClientRect();
    tip.tampil([el("div", { class: "judul" }, `Kumulatif sampai ${d.tahun}`), barisTip("var(--keluar)", "Indikasi potensi", rupiah(d.p)), barisTip("var(--keluar)", "Rentang skenario", `${rupiah(d.lo)} – ${rupiah(d.hi)}`), barisTip("var(--banding)", "Realisasi", rupiah(d.r)), d.r ? el("div", { class: "kaki-tip" }, `Potensi ${persenRasio(d.p / d.r)} dari realisasi`) : null], (x(i) / W) * k.width, (y(d.p) / H) * k.height);
  };
  tangkap.addEventListener("pointermove", (e) => { const r = s.getBoundingClientRect(); tampil(Math.round(((((e.clientX - r.left) / r.width) * W - kiri) / (W - kiri - kanan)) * (n - 1))); });
  tangkap.addEventListener("pointerleave", () => { bantu.setAttribute("opacity", 0); tip.sembunyi(); });
  let fokus = n - 1;
  tangkap.addEventListener("focus", () => tampil(fokus));
  tangkap.addEventListener("blur", () => { bantu.setAttribute("opacity", 0); tip.sembunyi(); });
  tangkap.addEventListener("keydown", (e) => { if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); fokus = Math.max(1, Math.min(n - 1, fokus + (e.key === "ArrowRight" ? 1 : -1))); tampil(fokus); } });
  wadah.prepend(s);
}

/** Tabel jembatan: pengaruh tiap perubahan metodologi terhadap potensi kumulatif (skenario tengah). */
/** Pola arus dengan exchange luar negeri pada tahun penuh terakhir: masuk dibanding keluar. */
function gambarPolaArus() {
  const t = [...(N?.tahunan || [])].reverse().find((x) => x.ke_exchange_asing && Number(x.tahun) < new Date().getFullYear()) || N?.tahunan?.find((x) => x.ke_exchange_asing);
  if (!t || !$("pola-arus")) return;
  const m = t.ke_exchange_asing.masuk.tengah, k = t.ke_exchange_asing.keluar.tengah;
  $("pola-arus").textContent = m > k
    ? `Pada ${t.tahun}, arus dari exchange luar negeri ke exchange lokal (${dolar(m)}) justru ${bilangan(Math.round((m / k) * 10) / 10)} kali arus sebaliknya (${dolar(k)}). Pola ini khas pengguna yang berdagang di platform luar negeri lalu menjual hasilnya ke rupiah lewat exchange lokal; menghitung arus keluar saja melewatkan sebagian besar aktivitas itu.`
    : `Pada ${t.tahun}, arus ke exchange luar negeri ${dolar(k)} dan arus sebaliknya ${dolar(m)}; keduanya mencerminkan aktivitas di platform luar negeri.`;
}

function gambarJembatan() {
  if (!N?.tahunan?.length || !$("tabel-jembatan")) return;
  const sk = S.sk; S.sk = "tengah";
  const kLama = S.k; S.k = 2;
  const jumlah = (H) => H.filter((x) => x.tarif > 0).reduce((a, x) => a + x.pajak, 0);
  const riil = K.penerimaan.per_tahun.reduce((a, x) => a + x.nilai, 0);
  const baris = [
    ["Dasar paling sempit", "Milik penduduk (batas bawah)", "2× (tetap)", jumlah(hitungSimulasi({ dasar: "batas_bawah", mode: "manual" }))],
    ["Hanya arus keluar ke exchange luar negeri", "Ke exchange luar negeri", "2× (tetap)", jumlah(hitungSimulasi({ dasar: "exchange", mode: "manual" }))],
    ["Perputaran dikalibrasi nilai transaksi OJK", "Ke exchange luar negeri", "Kalibrasi OJK", jumlah(hitungSimulasi({ dasar: "exchange", mode: "kalibrasi" }))],
    ["Arus dua arah, sesuai definisi perputaran", "Bolak-balik dengan exchange luar negeri", "Kalibrasi OJK", jumlah(hitungSimulasi({ dasar: "dua_arah", mode: "kalibrasi" }))],
    ["Pembanding atas: seluruh arus keluar", "Seluruh arus keluar", "Kalibrasi OJK", jumlah(hitungSimulasi({ dasar: "seluruh", mode: "kalibrasi" }))],
  ];
  const pangsa = hitungPangsa();
  if (pangsa) {
    baris.push(["Pendekatan pangsa platform (Google Trends)", "Nilai transaksi OJK × pangsa minat luar negeri", "Tidak dipakai", pangsa.reduce((a, x) => a + x.pajak, 0)]);
    baris.push(["Triangulasi: rata-rata geometrik keduanya", "On-chain dua arah dan pangsa platform", "Kalibrasi OJK", jumlah(hitungSimulasi({ dasar: "triangulasi", mode: "kalibrasi" }))]);
  }
  const fs = faktorSisi();
  if (fs.median) baris.push([`Pembanding: tarif per rupiah dikalibrasi dari pemungutan dalam negeri (faktor sisi ${bilangan(Math.round(fs.median * 100) / 100)})`, baris.at(-1)[1], "Kalibrasi OJK", baris.at(-1)[3] * fs.median]);
  S.sk = sk; S.k = kLama;
  const kalibrasiSiap = rinciTersedia();
  const cs = $("catatan-sisi");
  if (cs && fs.tahun.length) cs.replaceChildren(el("b", {}, "Satu sisi atau dua sisi? "), `Simulasi mengenakan tarif satu sisi pada setiap rupiah nilai transaksi: PPh atas porsi jual, PPN atas porsi beli. Data dalam negeri memberi petunjuk bahwa satu rupiah nilai transaksi OJK menghasilkan pajak lebih dari satu sisi. Realisasi pajak dibagi nilai transaksi OJK menghasilkan tarif efektif ${fs.tahun.map((x) => `${persen(x.efektif, 3)} (${x.tahun})`).join(", ")}, sedangkan tarif satu sisi pada tahun yang sama sekitar ${persen(fs.tahun[0].tarif, 3)}. Faktor sisinya ${fs.tahun.map((x) => bilangan(Math.round(x.f * 100) / 100)).join("; ")}, dengan median ${bilangan(Math.round(fs.median * 100) / 100)}. Bila faktor ini juga berlaku untuk transaksi di platform luar negeri, potensinya ${fs.median >= 1 ? "lebih besar" : "lebih kecil"} sekitar ${persen(Math.abs(fs.median - 1), 0)} dari angka utama. Angka utama tetap memakai tarif satu sisi karena penyebab selisihnya belum dapat dipisahkan: cara OJK mencatat transaksi, transaksi pedagang untuk dirinya sendiri, PPN atas penambangan yang ikut dalam realisasi, dan jeda penyetoran.`);
  $("tabel-jembatan").replaceChildren(
    el("thead", {}, el("tr", {}, el("th", {}, "Langkah"), el("th", {}, "Dasar"), el("th", {}, "Perputaran"), el("th", { class: "ka" }, "Potensi kumulatif"), el("th", { class: "ka" }, "Terhadap realisasi"))),
    el("tbody", {}, baris.map(([a, b, c, v], i) => el("tr", {}, el("td", { class: "nama" }, a), el("td", {}, b),
      el("td", {}, c, !kalibrasiSiap && c === "Kalibrasi OJK" ? el("small", { class: "catatan-sel" }, "menunggu neraca disusun ulang") : null),
      el("td", { class: "ka" }, rupiah(v)), el("td", { class: "ka" }, persenRasio(v / riil))))));
}

/** Konteks semesta: arus on-chain yang teramati dibanding estimasi Chainalysis untuk Indonesia. */
function gambarSemesta(pembanding) {
  const c = pembanding?.seri?.find((x) => x.id === "chainalysis-diterima");
  const v = c?.nilai?.find((x) => x.nilai);
  const t23 = N?.tahunan?.find((x) => x.tahun === "2023"), t = N?.tahunan?.find((x) => x.tahun === "2024");
  if (!v || !t?.bruto_teramati || !t23?.bruto_teramati) return;
  const bruto = (t23.bruto_teramati.usd + t.bruto_teramati.usd) / 2; // periode Juli 2023–Juni 2024
  const rasio = bruto / v.nilai;
  $("konteks-semesta").replaceChildren(`Sebagai gambaran skala, Chainalysis memperkirakan nilai aset kripto yang diterima pengguna di Indonesia sekitar ${dolarRinci(v.nilai)} pada periode ${v.periode}. Arus on-chain bruto yang teramati situs ini di wallet exchange lokal pada periode yang kira-kira sama (separuh 2023 ditambah separuh 2024) baru sekitar ${dolarRinci(bruto)}, atau ${persenRasio(rasio)} dari angka tersebut. Cara mengukur keduanya berbeda, jadi perbandingan ini hanya gambaran kasar. ${rasio < 0.5 ? "Selisih sebesar ini menandakan sebagian besar aktivitas kripto pengguna Indonesia belum terlihat dari wallet exchange lokal yang sudah berlabel." : rasio < 1.5 ? "Besarnya sebanding. Wallet berlabel tampaknya sudah menangkap sebagian besar aktivitas, meski komposisinya belum tentu sama." : "Angka situs ini justru lebih besar, kemungkinan karena arus bruto ikut menghitung perpindahan internal antar-wallet exchange yang tidak masuk angka Chainalysis."} `, el("a", { href: c.url || v.url, rel: "noopener" }, "Sumber Chainalysis"), ".");
}
const dolarRinci = (x) => x >= 1e9 ? `US$${(x / 1e9).toLocaleString("id-ID", { maximumFractionDigits: 1 })} miliar` : `US$${(x / 1e6).toLocaleString("id-ID", { maximumFractionDigits: 1 })} juta`;

function pasangSimulasi() {
  const A = K.simulasi;
  S.dasar = A.dasar_awal; S.sk = A.skenario_awal; S.k = A.perputaran.awal; S.mode = A.mode_perputaran_awal || "manual";
  const r = $("perputaran");
  Object.assign(r, { min: A.perputaran.min, max: A.perputaran.maks, step: A.perputaran.langkah, value: A.perputaran.awal });
  const isi = () => r.style.setProperty("--p", `${((r.value - r.min) / (r.max - r.min)) * 100}%`);
  isi();
  r.addEventListener("input", () => { S.k = Number(r.value); isi(); gambarSimulasi(); });
  pasangSegmen($("seg-dasar"), (b) => { S.dasar = b.dataset.dasar; gambarSimulasi(); });
  pasangSegmen($("seg-skenario"), (b) => { S.sk = b.dataset.sk; gambarSimulasi(); });
  pasangSegmen($("seg-mode"), (b) => { S.mode = b.dataset.mode; $("kendali-manual").hidden = S.mode !== "manual"; gambarSimulasi(); });
  if (!N?.tahunan?.length) {
    $("peringatan-simulasi").hidden = false;
    $("peringatan-simulasi").replaceChildren(el("p", {}, el("strong", {}, "Estimasi arus belum tersedia. "), "Simulasi akan berjalan begitu workflow data menghasilkan estimasi tahunan."));
    return;
  }
  const pesan = [];
  if (!rinciTersedia()) {
    pesan.push(el("p", {}, el("strong", {}, "Rincian baru belum tersedia. "), "Estimasi yang terbit belum memisahkan arus ke exchange luar negeri dan belum memuat arus bruto per tahun. Sampai neraca disusun ulang, dasar \"ke exchange luar negeri\" memakai batas bawah dan perputaran memakai angka manual."));
    S.mode = "manual"; $("kendali-manual").hidden = false;
    $("seg-mode").querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mode === "manual")));
  }
  const d = N.cakupan?.dompet_id || [];
  const total = d.reduce((a, x) => a + x.alamat, 0), selesai = d.reduce((a, x) => a + x.selesai, 0);
  if (total && selesai / total < 0.9) pesan.push(el("p", {}, el("strong", {}, "Hasil masih batas bawah. "), `Riwayat transaksi baru terkumpul lengkap untuk ${bilangan(selesai)} dari ${bilangan(total)} wallet exchange lokal yang diketahui.`));
  if (pesan.length) { $("peringatan-simulasi").hidden = false; $("peringatan-simulasi").replaceChildren(...pesan); }
  gambarSimulasi();
  gambarJembatan();
  gambarPolaArus();
  addEventListener("resize", () => { clearTimeout(pasangSimulasi.t); pasangSimulasi.t = setTimeout(gambarSimulasi, 180); });
}

async function gambarMinat() {
  const T = TREN;
  const g = T?.kelompok?.find((k) => k.id === "pajak");
  if (!g) {
    $("panel-minat").replaceChildren(el("div", { class: "kosong tunggal" }, el("div", {}, el("h3", {}, "Data minat pencarian belum tersedia"),
      el("p", { class: "bantu" }, "Indikator ini diambil dari Google Trends lewat SerpApi setiap bulan. Grafiknya muncul setelah workflow tren pencarian dijalankan pertama kali."))));
    return;
  }
  const warna = ["var(--banding)", "var(--masuk)", "var(--keluar)"];
  const seriPenuh = g.kueri.map((k, i) => ({ nama: k.q, nilai: (g.nilai[k.q] || []).map((v) => v ?? 0), warna: warna[i % warna.length] }));
  const bln = (d) => d.slice(0, 7);
  const rezim = K.rezim.map((r, i) => ({ mulai: bln(r.mulai), akhir: r.akhir.startsWith("2099") ? null : bln(r.akhir), nama: r.singkat || r.nama, pendek: r.id === "umum" ? "Umum" : (r.singkat || r.nama).replace(/\/20(\d\d)$/, ""),
    ringkas: r.id === "umum" ? "tarif umum, tanpa pemungutan" : `PPh ${persen(r.pph_dalam, 2)} lokal · ${persen(r.pph_luar, 2)} luar` }));
  const total = g.bulan.map((_, i) => seriPenuh.reduce((a, x) => a + x.nilai[i], 0));
  // dampak setiap aturan: puncak di sekitar berlakunya (2 bulan sebelum, saat aturan diumumkan, sampai 2 bulan sesudah)
  // dibanding rata-rata 6 bulan sebelum jendela itu
  const dampak = K.rezim.filter((r) => r.id !== "umum").map((r) => {
    const i = g.bulan.indexOf(bln(r.mulai)); if (i < 8) return null;
    const a = i - 2, b = Math.min(total.length, i + 3);
    const dasar = total.slice(a - 6, a).reduce((p, q) => p + q, 0) / 6;
    let pi = a; for (let j = a; j < b; j++) if (total[j] > total[pi]) pi = j;
    return { nama: r.singkat || r.nama, kali: dasar > 0 ? total[pi] / dasar : null, puncak: g.bulan[pi] };
  }).filter(Boolean);
  const kini = total.slice(-6).reduce((a, b) => a + b, 0) / 6, lalu = total.slice(-12, -6).reduce((a, b) => a + b, 0) / 6;
  $("kpi-minat").replaceChildren(
    ...dampak.map((d) => el("div", { class: "metrik-kartu" }, el("span", {}, `Lonjakan saat ${d.nama}`), el("b", {}, d.kali == null ? "–" : `${bilangan(Math.round(d.kali * 10) / 10)}×`), el("small", {}, `puncak minat (${namaBulan(d.puncak)}) dibanding rata-rata 6 bulan sebelum aturan diumumkan`))),
    el("div", { class: "metrik-kartu" }, el("span", {}, "Perhatian 6 bulan terakhir"), el("b", {}, lalu > 0 ? `${kini >= lalu ? "+" : "−"}${persen(Math.abs(kini / lalu - 1), 0)}` : "–"), el("small", {}, "dibanding 6 bulan sebelumnya")));
  $("legenda-minat").replaceChildren(...seriPenuh.map((x) => el("span", {}, el("i", { style: `background:${x.warna}` }), `"${x.nama}"`)), el("span", { class: "kanan" }, "Indeks relatif, ditumpuk"));
  let rentang = "2021";
  const gambar = () => {
    const i0 = rentang === "semua" ? 0 : Math.max(0, g.bulan.findIndex((b) => b >= "2021-01"));
    const bulan = g.bulan.slice(i0);
    const seri = seriPenuh.map((x) => ({ ...x, nilai: x.nilai.slice(i0) }));
    grafikRezim($("grafik-minat"), { bulan, seri, mode: "tumpuk", rezim: rezim.map((z, k) => (k === 0 ? { ...z, mulai: bulan[0] } : z)).filter((z) => !z.akhir || z.akhir >= bulan[0]),
      anotasi: dampak.map((d) => ({ bulan: d.puncak, teks: `Puncak ${namaBulan(d.puncak)}` })), aria: "Minat pencarian topik pajak kripto di Indonesia per bulan, ditumpuk per kata kunci, dengan latar masa aturan pajak" });
  };
  pasangSegmen($("seg-minat"), (b) => { rentang = b.dataset.r; gambar(); });
  saatTerlihat($("grafik-minat"), gambar);
  addEventListener("resize", () => { clearTimeout(gambarMinat.t); gambarMinat.t = setTimeout(gambar, 180); });
  $("ket-minat").replaceChildren(`Cara membaca: Google Trends memberi indeks 0–100 untuk setiap kata kunci, dengan 100 sebagai puncak tertinggi di antara ketiganya dalam satu permintaan, sehingga ketiganya bisa dibandingkan dan dijumlahkan. Angka ini menggambarkan perhatian relatif, bukan jumlah orang. Sebelum 2021 volume pencarian terlalu kecil sehingga Google mencatatnya nol; pilih "Semua" untuk melihatnya. Sumber: ${T.sumber}, wilayah Indonesia. Tingkat keyakinan: ${T.keyakinan}.`);
}

// ---------------------------------------------------------------------------
// Proses bisnis DJP
// ---------------------------------------------------------------------------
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

async function mulai() {
  pasang({ halaman: "pajak" });
  try { petaRamp(document.getElementById("peraga-ramp")); peragaPengaburan(document.getElementById("peraga-kabur")); } catch (e) { console.error(e); }
  document.querySelectorAll("[data-ikon]").forEach((x) => x.prepend(ikon(x.dataset.ikon, x.classList.contains("ikon-fitur") ? 20 : 16)));
  pasangBacaan();
  muat.mulai();
  const [konf, pembanding, neraca] = await Promise.all([
    ambilJson("data/konfigurasi/pajak.json"),
    ambilJson("data/konfigurasi/pembanding.json").catch(() => null),
    ambilJson("data/neraca.json").catch(() => null)]);
  muat.selesai();
  K = konf; N = neraca; OJK = pembanding?.seri?.find((s) => s.id === "ojk-transaksi");
  TREN = await ambilJson("data/osint/tren.json").catch(() => null);
  gambarKonteks();
  gambarRezim();
  gambarPenerimaan();
  pasangSimulasi();
  gambarSemesta(pembanding);
  gambarMinat();
  const PB = await ambilJson("data/konfigurasi/proses-bisnis.json").catch(() => null);
  gambarProses(PB);
  import("./peraga-telusur.js").then((m) => {
    for (const [f, id] of [[m.peragaDeanonim, "peraga-deanonim"], [m.katalogDeanonim, "katalog-deanonim"]]) { try { if ($(id)) f($(id)); } catch (e) { console.error(e); } }
  }).catch((e) => console.error(e));
  if (PB) import("./peraga-pelajaran.js").then((m) => m.alurProses(document.getElementById("alur-proses"), PB, (id) => document.querySelector(`#peta-proses .pilih-tahap[data-t="${id}"]`)?.click())).catch((e) => console.error(e));
  pasangUngkap();
}

mulai();
