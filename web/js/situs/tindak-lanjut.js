// Halaman Tindak lanjut: berkas kasus per exchange dari data terbuka, berjalan dari profil sampai
// konsep Kertas Kerja Analisis. Fakta, skenario, dan teks KKA dibaca dari tindak-lanjut.json;
// angka on-chain dihitung dari arus.json saat halaman dibuka. Tidak ada data wajib pajak.
import { pasang, ikon, pasangUngkap, muat } from "./antarmuka.js";
import { el, dolar, bilangan, ambilJson, yakin, tanggal as tglPanjang } from "./umum.js";
import { aturData, $, pct, rp, pendek, grafikAliran, gambarKasus, gambarBunga, gambarTabelTetap, pasangHitung, pasangUji, hitungPasangan, NAMA_H } from "./alat-uji.js";
import { aliranPasangan, rentangBunga } from "../inti/pinjaman.js";
import { ringkasEntitas, ketergantungan, paparan, cakupanKustodi, kisaranPph22, imbalTitipan, buatIndikasi, usd } from "../inti/tindak.js";
import { potensiKoreksi, hashBukti } from "../inti/pinjaman.js";
import { angka, daftarAngka, rpS, pctS, ujiPph22, ujiPpnKomisi, ujiOmzet, ujiPeretasan, ujiJasaAfiliasi, ujiDer, ujiTnmm, ujiBiayaPlus, ujiBagiLaba, ujiBursaAfiliasi, ujiNasional } from "../inti/uji-pajak.js";

const tenang = matchMedia("(prefers-reduced-motion: reduce)").matches;
const NAMA_HEURISTIK = { ...NAMA_H, biaya_bursa_terafiliasi: "Biaya bursa kepada bursa terafiliasi", ekualisasi_ppn_komisi: "Ekualisasi PPN atas komisi", ekualisasi_omzet: "Ekualisasi peredaran usaha", imbalan_afiliasi_luar_negeri: "Imbalan kepada afiliasi luar negeri", perbandingan_utang_modal: "Perbandingan utang dan modal", laba_bersih_transaksional: "Laba bersih transaksional", biaya_plus: "Biaya-plus", pembagian_laba: "Pembagian laba", ekualisasi_nasional: "Ekualisasi nasional", perbandingan_harga: "Perbandingan harga", aset_di_kustodi_grup: "Aset di kustodi grup", sumber_likuiditas_luar_negeri: "Sumber likuiditas luar negeri", paparan_alamat_berisiko: "Paparan alamat berisiko", ekualisasi_pph22: "Ekualisasi PPh Pasal 22", kerugian_luar_biasa: "Kerugian luar biasa" };
let T, P, ARUS, BUNGA, KURS, olahan = new Map(), aktif = null, formatKka = "tunggal";
// Isian data internal hanya hidup di tab ini (sessionStorage) dan tidak dikirim ke mana pun.
const KUNCI_ISIAN = "rasi-tl-isian";
let ISIAN = (() => { try { return JSON.parse(sessionStorage.getItem(KUNCI_ISIAN)) || {}; } catch { return {}; } })();
const simpanIsian = () => { try { sessionStorage.setItem(KUNCI_ISIAN, JSON.stringify(ISIAN)); } catch { /* abaikan */ } };
const butirIsian = (k) => T.isian.filter((g) => !g.kasus || g.kasus.includes(k.id)).map((g) => ({ ...g, butir: g.butir.filter((b) => !b.kasus || b.kasus.includes(k.id)) }));
const SATUAN = { rp: "Rp miliar", usd: "US$ juta", persen: "%", daftar: "%", teks: "" };
/** Isian mentah (teks) menjadi angka dalam satuan dasar: rupiah, dolar, pecahan. */
function nilaiIsian(k) {
  const mentah = ISIAN[k.id] || {}, o = {};
  for (const g of butirIsian(k)) for (const b of g.butir) {
    const t = mentah[b.k];
    if (t == null || String(t).trim() === "") continue;
    if (b.jenis === "teks") o[b.k] = String(t).trim();
    else if (b.jenis === "daftar") { const d = daftarAngka(t).map((x) => x / 100); if (d.length) o[b.k] = d; }
    else { const n = angka(t); if (n != null) o[b.k] = b.jenis === "rp" ? n * 1e9 : b.jenis === "usd" ? n * 1e6 : n / 100; }
  }
  return o;
}

const BLN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const blnTeks = (b) => (/^\d{4}-\d{2}$/.test(b || "") ? `${BLN[+b.slice(5) - 1]} ${b.slice(0, 4)}` : b);
const isi = (teks, v) => String(teks).replace(/\{\{(\w+)\}\}/g, (_, k) => (v[k] ?? "–"));
const sumberEl = (s) => (s ? el("a", { class: "tl-sumber", href: s[1], rel: "noopener" }, s[0]) : null);
const INTERNAL = () => el("span", { class: "tl-internal" }, "data internal");
const selInternal = (x) => (/^data internal$/i.test(String(x)) ? INTERNAL() : x);
function tbl(kepala, baris, kelas = "data") {
  return el("div", { class: "gulir" }, el("table", { class: kelas }, el("thead", {}, el("tr", {}, kepala.map((k) => el("th", {}, k)))),
    el("tbody", {}, baris.map((r) => el("tr", {}, r.map((c, i) => el("td", { class: i ? null : "nama" }, selInternal(c))))))));
}

// ---------------------------------------------------------------------------
// Hitungan per kasus

function olah(k) {
  if (olahan.has(k.id)) return olahan.get(k.id);
  const r = ringkasEntitas(ARUS, k.entitas), prm = T.parameter;
  const x = r.lawan.find((l) => l.lawan === k.lawan_utama) || { masuk: 0, keluar: 0, n: 0, awal: "–", akhir: "–" };
  const seri = aliranPasangan(ARUS, k.entitas, k.lawan_utama);
  const fakta = (kunci) => k.fakta.find((f) => f.label.toLowerCase().includes(kunci))?.angka;
  const kurs = KURS || 16500;
  const usdtBunga = BUNGA?.seri?.USDT || {};
  const bulanBunga = Object.keys(usdtBunga).filter((b) => b !== "terkini").sort();
  const rentang = rentangBunga(bulanBunga.map((b) => ({ bulan: b, apr_pinjam: usdtBunga[b].apr_pinjam })));
  const akhirR = rentang[rentang.length - 1];
  const aprSimpan = usdtBunga.terkini?.apr_simpan ?? (bulanBunga.length ? usdtBunga[bulanBunga[bulanBunga.length - 1]].apr_simpan : null);
  const kt = ketergantungan(r, k.lawan_utama, prm, { entitas: k.nama, lawan: k.nama_lawan });
  const v = {
    arus_lawan: usd(x.masuk), keluar_lawan: usd(x.keluar), n_lawan: bilangan(x.n), awal_lawan: x.awal, akhir_lawan: x.akhir,
    porsi_banding: (() => { const rb = k.banding ? ringkasEntitas(ARUS, k.banding) : null; const xb = rb?.lawan.find((l) => l.lawan === k.lawan_utama); return rb && rb.total.masuk ? pct((xb?.masuk || 0) / rb.total.masuk, 1) : "–"; })(),
    porsi_lawan: pct(kt.porsi, 1), keluar_total: usd(r.total.keluar), masuk_total: usd(r.total.masuk), masuk_lain: usd(r.total.masuk - x.masuk),
    arus_2025: usd(seri.filter((s) => s.bulan.startsWith("2025")).reduce((a, s) => a + s.masuk_usd, 0)),
    tahun_bunga: akhirR?.tahun ?? "–", median_bunga: akhirR ? pct(akhirR.median, 2) : "–", apr_simpan: aprSimpan != null ? pct(aprSimpan, 2) : "–",
  };
  const ind = {};
  const por = fakta("proof of reserves");
  if (por) v.por = usd(por);
  if (k.skenario.some((s) => s.hitung === "kustodi") && por) {
    ind.kustodi = cakupanKustodi({ terpantau_usd: x.masuk + x.keluar, por_usd: por, nama: k.nama, kustodian: k.nama_lawan, diumumkan: true }).indikasi;
    if (aprSimpan != null) { const t = imbalTitipan({ saldo_usd: 75.52e6, apr_simpan: aprSimpan, kurs, tarif_badan: prm.tarif_pph_badan }); v.imbal_rp = rp(t.rp); v.imbal_pph = rp(t.pph_badan_rp); }
  }
  if (k.skenario.some((s) => s.hitung === "pinjaman")) {
    const ps = P.pasangan.find((p) => p.entitas === k.entitas && p.lawan === k.lawan_utama);
    if (ps) ind.pinjaman = hitungPasangan(ps).indikasi[0] || null;
  }
  if (k.skenario.some((s) => s.hitung === "ketergantungan")) ind.ketergantungan = kt.indikasi;
  if (k.skenario.some((s) => s.hitung === "paparan")) { const pp = paparan(r, k.nama); ind.paparan = pp.indikasi; v.paparan = pp.indikasi ? pp.indikasi.uraian : `Tidak ada arus antara wallet berlabel ${k.nama} dan alamat berlabel risiko.`; }
  const volume = fakta("nilai transaksi 2025");
  if (k.skenario.some((s) => s.hitung === "pph22") && volume) {
    const h = kisaranPph22({ volume_idr: volume, tarif_lama: prm.tarif_pph22_lama, tarif_baru: prm.tarif_pph22_baru, porsi_baru: 5 / 12 });
    Object.assign(v, { pph22_bawah: rp(h.bawah), pph22_atas: rp(h.atas), pph22_tengah: rp(h.tengah) });
    ind.pph22 = buatIndikasi("P1", "ekualisasi_pph22", "sedang", `PPh Pasal 22 atas nilai transaksi 2025 yang diumumkan ${k.nama} semestinya berada di antara ${v.pph22_bawah} dan ${v.pph22_atas}. Setoran di luar kisaran ini perlu dijelaskan.`, [k.id, volume, prm.tarif_pph22_lama, prm.tarif_pph22_baru]);
  }
  const retas = fakta("peretasan");
  if (k.skenario.some((s) => s.hitung === "peretasan") && retas) {
    const ph = r.lawan.find((l) => l.lawan === "protokol:phishing") || { keluar: 0, n: 0 };
    const rugi = retas * (k.kurs_peretasan || kurs);
    Object.assign(v, { phishing: usd(ph.keluar), n_phishing: bilangan(ph.n), rugi_pph: rp(rugi * prm.tarif_pph_badan) });
    ind.peretasan = buatIndikasi("B1", "kerugian_luar_biasa", "sedang", `Kerugian peretasan yang diumumkan setara ${rp(rugi)}; ${v.phishing} di antaranya terlihat on-chain menuju alamat berlabel phishing. Perlakuan fiskalnya perlu diuji.`, [k.id, retas, Math.round(ph.keluar), ph.n]);
  }
  if (k.bursa && volume) {
    const hb = ujiBursaAfiliasi({ volume, tarif_bursa: k.bursa.tarif, tarif_sebelum: k.bursa.sebelum, p: prm });
    v.bursa_setahun = rpS(hb.nilai);
    ind.bursa = buatIndikasi("T8", "biaya_bursa_terafiliasi", "rendah", hb.uraian, [k.id, volume, k.bursa.tarif]);
  }
  const hasil = { r, x, seri, v, ind, kt, volume, retas, aprSimpan, bungaMedian: akhirR?.median ?? null, kurs };
  olahan.set(k.id, hasil);
  return hasil;
}

// ---------------------------------------------------------------------------
// Bagian-bagian berkas

function hitungNaik(node, akhir, format) {
  if (tenang || !("IntersectionObserver" in window)) { node.textContent = format(akhir); return; }
  node.textContent = format(0);
  const io = new IntersectionObserver((e) => {
    if (!e[0].isIntersecting) return;
    io.disconnect();
    const t0 = performance.now(), lama = 900;
    const langkah = (t) => { const p = Math.min(1, (t - t0) / lama), q = 1 - Math.pow(1 - p, 3); node.textContent = format(akhir * q); if (p < 1) requestAnimationFrame(langkah); };
    requestAnimationFrame(langkah);
  }, { threshold: 0.4 });
  io.observe(node);
}

function indikasiEl(i) {
  if (!i) return null;
  return el("div", { class: "tl-indikasi" },
    el("div", { class: "tl-ind-kepala" }, el("b", {}, NAMA_HEURISTIK[i.heuristik] || i.heuristik), yakin(i.keyakinan)),
    el("p", {}, i.uraian),
    el("p", { class: "pj-bukti" }, "Hash bukti ", el("code", { class: "pj-hash", title: i.bukti[0] }, pendek(i.bukti[0])), ` · heuristik ${i.heuristik}`));
}

function bagian(id, no, judul, anak) {
  return el("section", { class: `tl-langkah tl-l-${id} ungkap`, id: `l-${id}`, "aria-labelledby": `jl-${id}` },
    el("header", {}, el("span", { class: "tl-no", "aria-hidden": "true" }, String(no)), el("div", {}, el("h3", { id: `jl-${id}` }, judul[0]), el("p", {}, judul[1]))), el("div", { class: "tl-isi-langkah" }, ...anak.filter(Boolean)));
}

function profil(k, o) {
  const alir = (i) => el("div", { class: "tl-alir", style: `--w:${k.warna}` }, el("span", {}, isi(k.tepi[i][0], o.v)), el("i", { "aria-hidden": "true" }), el("small", {}, isi(k.tepi[i][1], o.v)));
  const simpul = ([jenis, nama, sub]) => el("div", { class: "tl-simpul", "data-j": jenis }, el("b", {}, nama), el("small", {}, sub));
  return [
    el("div", { class: "tl-identitas" }, el("div", {}, el("span", { class: "tl-chip", style: `--w:${k.warna}` }, k.jenis), el("h4", {}, `${k.nama} · ${k.badan_hukum}`), el("p", {}, k.izin)),
      el("dl", {}, el("div", {}, el("dt", {}, "Grup"), el("dd", {}, k.grup.induk)), el("div", {}, el("dt", {}, "Hubungan"), el("dd", {}, k.grup.hubungan)), el("div", {}, el("dt", {}, "Catatan"), el("dd", {}, k.grup.dasar)))),
    el("div", { class: "tl-diagram", role: "img", "aria-label": `Hubungan ${k.simpul.map((s) => s[1]).join(", ")}` }, simpul(k.simpul[0]), alir(0), simpul(k.simpul[1]), alir(1), simpul(k.simpul[2])),
    el("div", { class: "tl-fakta" }, k.fakta.map((f) => el("article", {}, el("span", {}, f.label), el("b", {}, f.nilai), el("p", {}, f.ket), sumberEl(f.sumber)))),
    el("ol", { class: "tl-linimasa" }, k.linimasa.map(([t, j, ket]) => el("li", {}, el("time", {}, t), el("b", {}, j), el("span", {}, ket)))),
  ];
}

function jejak(k, o) {
  const kartu = (nama, nilai, sub) => { const b = el("b", {}); hitungNaik(b, nilai, dolar); return el("div", {}, el("span", {}, nama), b, el("small", {}, sub)); };
  const wadah = el("div", { class: "grafik" });
  const berlabel = o.r.lawan.filter((l) => l.lawan !== "tak-berlabel" && l.masuk + l.keluar > 0).slice(0, 7);
  const maks = Math.max(1, ...berlabel.map((l) => l.masuk + l.keluar));
  const tak = o.r.lawan.find((l) => l.lawan === "tak-berlabel");
  const NAMA_G = { asing: "exchange luar negeri", id: "exchange lokal", protokol: "alamat berisiko" };
  const batang = el("ul", { class: "tl-batang" }, berlabel.map((l) => { const [g, n] = l.lawan.split(":"); return el("li", {},
    el("span", { class: "nm" }, el("b", {}, n), el("small", {}, NAMA_G[g] || g)),
    el("span", { class: "bt", title: `Masuk ${dolar(l.masuk)}, keluar ${dolar(l.keluar)}` }, el("i", { class: "m", style: `--p:${(l.masuk / maks) * 100}%` }), el("i", { class: "k", style: `--p:${(l.keluar / maks) * 100}%` })),
    el("span", { class: "nl" }, usd(l.masuk + l.keluar), el("small", {}, `${bilangan(l.n)} transfer`))); }));
  const usang = Number(o.r.akhir.slice(0, 4)) < new Date().getFullYear() - 1;
  queueMicrotask(() => grafikAliran(wadah, o.seri, { entitas: k.nama, lawan: k.nama_lawan }));
  return [
    usang ? el("div", { class: "sorotan waspada" }, el("p", {}, `Wallet berlabel ${k.nama} yang tersedia di registri terbuka tidak lagi bertransaksi setelah ${o.r.akhir}. Arus sesudahnya tidak terpantau, sehingga angka di bawah menggambarkan masa lalu dan cakupannya terbatas.`)) : null,
    el("div", { class: "pj-ringkas tl-ringkas" }, kartu("Seluruh arus masuk wallet berlabel", o.r.total.masuk, `${blnTeks(o.r.awal)} sampai ${blnTeks(o.r.akhir)}`), kartu("Seluruh arus keluar", o.r.total.keluar, `${bilangan(o.r.total.n)} transfer`), kartu(`Masuk dari ${k.nama_lawan}`, o.x.masuk, `${o.v.porsi_lawan} dari arus masuk`)),
    el("div", { class: "panel isi" }, el("h4", { class: "tl-sub" }, `Arus bulanan dengan ${k.nama_lawan}`),
      el("div", { class: "legenda" }, el("span", {}, el("i", { style: "background:var(--masuk)" }), `Diterima ${k.nama}`), el("span", {}, el("i", { style: "background:var(--keluar)" }), `Dikirim ${k.nama}`), el("span", { class: "kanan" }, "US$ per bulan")), wadah),
    el("div", { class: "panel isi" }, el("h4", { class: "tl-sub" }, "Counterparty berlabel terbesar"),
      el("div", { class: "legenda" }, el("span", {}, el("i", { style: "background:var(--masuk)" }), "Masuk"), el("span", {}, el("i", { style: "background:var(--keluar)" }), "Keluar")), batang,
      el("p", { class: "bantu pj-kaki" }, tak ? `Di luar daftar ini, ${usd(tak.masuk)} masuk dari dan ${usd(tak.keluar)} keluar ke alamat tak berlabel, sebagian besar alamat nasabah. Alamat itu tidak diterbitkan.` : "", o.r.rantai.length ? ` Chain terbesar: ${o.r.rantai.filter((c) => c.nilai >= 1e4).slice(0, 3).map((c) => `${c.nama} (${usd(c.nilai)})`).join(", ")}.` : "")),
  ];
}

function skenario(k, o) {
  return [el("div", { class: "tl-skenario" }, k.skenario.map((s, i) => {
    const d = el("details", { open: i === 0 ? "" : null },
      el("summary", {}, el("span", { class: "tl-kode" }, s.kode), el("b", {}, s.judul), s.hitung && o.ind[s.hitung] ? yakin(o.ind[s.hitung].keyakinan) : el("span", { class: "tl-internal" }, "menunggu data internal")),
      el("div", { class: "tl-sk-isi" },
        el("div", {}, el("h5", {}, "Yang diuji"), el("p", {}, s.uji)),
        el("div", {}, el("h5", {}, "Yang terlihat dari data terbuka"), el("p", {}, isi(s.temuan, o.v)), indikasiEl(s.hitung ? o.ind[s.hitung] : null)),
        el("div", {}, el("h5", {}, "Data internal yang dibutuhkan"), el("p", {}, s.butuh)),
        el("ul", { class: "tl-dasar" }, s.dasar.map((x) => el("li", {}, x)))));
    return d;
  }))];
}

function pembanding(k) {
  const semua = T.kasus.map((c) => ({ c, o: olah(c) }));
  const baris = (judul, f, fmt) => el("div", { class: "tl-banding" }, el("h4", { class: "tl-sub" }, judul), el("ul", {}, (() => { const maks = Math.max(1e-9, ...semua.map((s) => f(s))); return semua.map((s) => el("li", { class: s.c.id === k.id ? "ini" : null },
    el("span", {}, s.c.nama), el("span", { class: "bt" }, el("i", { style: `--p:${(f(s) / maks) * 100}%;--w:${s.c.warna}` })), el("b", {}, fmt(f(s))))); })()));
  const por = (c) => c.fakta.find((f) => f.label.toLowerCase().includes("proof of reserves"))?.nilai || "tidak terbit";
  return [
    el("div", { class: "tl-dua" }, baris(`Porsi arus masuk yang berasal dari Binance`, (s) => s.o.kt.porsi, (x) => pct(x, 1)), baris("Seluruh arus masuk wallet berlabel", (s) => s.o.r.total.masuk, usd)),
    tbl(["Exchange", "Jenis", "Transfer berlabel", "Masuk dari Binance", "Keluar ke Binance", "Aset nasabah diumumkan"], semua.map((s) => [s.c.nama, s.c.jenis, bilangan(s.o.r.total.n), usd(s.o.x.masuk), usd(s.o.x.keluar), por(s.c)])),
    el("p", { class: "bantu pj-kaki" }, "Perbandingan ini memakai ukuran yang sama untuk semua exchange. Porsi yang tinggi pada exchange menengah dan rendah pada exchange besar menunjukkan model usaha yang berbeda, dan arus yang nyaris nihil pada anak usaha grup asing menunjukkan batas kustodi."),
  ];
}

// ---------------------------------------------------------------------------
// Uji potensi: angka terbit digabung dengan isian data internal

function hitungUji(k, o) {
  const d = nilaiIsian(k), prm = T.parameter, volume = d.volume ?? o.volume ?? null, kurs = o.kurs;
  const satu = (id) => {
    switch (id) {
      case "pph22": return ujiPph22({ volume, volume_lama: d.volume_lama, volume_baru: d.volume_baru, disetor: d.pph22_disetor, p: prm });
      case "ppn": return ujiPpnKomisi({ volume, tarif: k.tarif_komisi, komisi: d.komisi, ppn_disetor: d.ppn_disetor, p: prm });
      case "omzet": return ujiOmzet({ volume, tarif: k.tarif_komisi, peredaran: d.peredaran_usaha, p: prm });
      case "peretasan": return ujiPeretasan({ rugi: o.retas ? o.retas * (k.kurs_peretasan || kurs) : null, dibebankan: d.rugi_dibebankan, penggantian: d.penggantian, p: prm });
      case "jasa": return ujiJasaAfiliasi({ jasa: d.biaya_jasa_afiliasi, royalti: d.royalti_afiliasi, tarif_p3b: d.tarif_p3b, dipotong: d.pph26_dipotong, p: prm });
      case "der": return ujiDer({ utang: d.utang_berbunga, modal: d.modal, biaya_pinjaman: d.biaya_pinjaman, p: prm });
      case "tnmm": return ujiTnmm({ penjualan: d.peredaran_usaha, laba_usaha: d.laba_usaha, pembanding: d.margin_pembanding, p: prm });
      case "cpm": return ujiBiayaPlus({ biaya: d.biaya_jasa_diberikan, imbalan: d.imbalan_jasa_diterima, markup_pembanding: d.markup_pembanding, p: prm });
      case "psm": return ujiBagiLaba({ laba_gabungan: d.laba_gabungan, laba_entitas: d.laba_entitas, porsi: d.porsi_kontribusi, p: prm });
      case "bursa": return ujiBursaAfiliasi({ volume, tarif_bursa: k.bursa?.tarif, tarif_sebelum: k.bursa?.sebelum, kepemilikan: d.kepemilikan_bursa, p: prm });
      case "titipan": {
        if (o.aprSimpan == null) return null;
        const t = imbalTitipan({ saldo_usd: 75.52e6, apr_simpan: o.aprSimpan, kurs, tarif_badan: prm.tarif_pph_badan });
        return { kode: "T5", heuristik: "perbandingan_harga", status: "indikasi", keyakinan: "rendah", terbuka: `Saldo 75,52 juta USDT × bunga simpan ${pctS(o.aprSimpan)}`, nilai: t.rp, spt: null, selisih: null, pajak: t.pph_badan_rp, kurang: [], uraian: `Bila saldo USDT nasabah ditempatkan pada bunga simpan pasar terbuka, imbal hasilnya ${rpS(t.rp)} setahun, dengan pengaruh PPh Badan ${rpS(t.pph_badan_rp)} bila imbal itu tidak dialokasikan ke Indonesia. Batas atas ilustratif.`, bukti: [hashBukti([k.id, "titipan", Math.round(t.rp)])] };
      }
      case "pinjaman": {
        const wajar = d.bunga_wajar ?? o.bungaMedian;
        if (d.pinjaman_pokok == null || d.bunga_dibebankan == null || wajar == null) return { kode: "T4", heuristik: "perbandingan_harga", status: "kurang_data", keyakinan: "rendah", terbuka: wajar != null ? `Bunga pasar terbuka ${pctS(wajar)}` : null, nilai: null, spt: null, selisih: null, pajak: null, kurang: ["pinjaman_pokok", "bunga_dibebankan"], uraian: "Isi pokok pinjaman afiliasi dan bunga yang dibebankan. Bunga wajar memakai median bunga pinjam USDT di Aave v3 bila tidak diisi.", bukti: [hashBukti([k.id, "pinjaman", null])] };
        const h = potensiKoreksi({ pokok_usd: d.pinjaman_pokok, bunga_dibebankan: d.bunga_dibebankan, bunga_wajar: wajar, kurs, tarif_badan: prm.tarif_pph_badan, tarif_pph26_bunga: d.tarif_p3b ?? prm.tarif_pph26, tarif_pph26_dividen: prm.tarif_pph26 });
        const [sel, , modal] = h.skenario;
        return { kode: "T4", heuristik: "perbandingan_harga", status: sel.koreksi_rp > 0 ? "indikasi" : "selaras", keyakinan: "sedang", terbuka: `Bunga pasar terbuka ${pctS(wajar)}`, nilai: h.beban_bunga_rp, spt: h.beban_bunga_rp, selisih: sel.koreksi_rp, pajak: sel.pph_badan_rp, kurang: [], rinci: h,
          uraian: sel.koreksi_rp > 0 ? `Beban bunga ${rpS(h.beban_bunga_rp)} setahun pada ${pctS(d.bunga_dibebankan)}. Pada bunga wajar ${pctS(wajar)}, koreksinya ${rpS(sel.koreksi_rp)} dengan PPh Badan ${rpS(sel.pph_badan_rp)}; bila pinjaman didelineasi sebagai modal, koreksinya ${rpS(modal.koreksi_rp)} dengan PPh Badan ${rpS(modal.pph_badan_rp)}.` : `Bunga yang dibebankan ${pctS(d.bunga_dibebankan)} tidak melebihi bunga wajar ${pctS(wajar)}.`, bukti: [hashBukti([k.id, "pinjaman", Math.round(h.beban_bunga_rp), wajar])] };
      }
      default: return null;
    }
  };
  return (k.uji || []).map((id) => ({ id, def: T.uji[id], h: satu(id) })).filter((x) => x.h && x.def);
}
const teksNilai = (h) => (h.nilai == null ? "Menunggu isian" : typeof h.nilai === "object" ? (h.nilai.bawah === h.nilai.atas ? rpS(h.nilai.bawah) : `${rpS(h.nilai.bawah)} sampai ${rpS(h.nilai.atas)}`) : Math.abs(h.nilai) < 10 ? pctS(h.nilai) : rpS(h.nilai));
const teksSpt = (h) => (h.spt == null ? null : Math.abs(h.spt) < 10 ? pctS(h.spt) : rpS(h.spt));
const LABEL_STATUS = { kurang_data: "menunggu isian", indikasi: "perlu diuji", selaras: "selaras" };
const statusEl = (h) => el("span", { class: `tl-status s-${h.status}` }, LABEL_STATUS[h.status]);

function isian(k) {
  const mentah = (ISIAN[k.id] ||= {});
  const kabar = el("span", { class: "bantu", "aria-live": "polite" });
  let t;
  const ubah = () => { clearTimeout(t); t = setTimeout(() => { simpanIsian(); segarkan(); hitungTerisi(); }, 220); };
  const terisi = el("b", {});
  const hitungTerisi = () => { const n = Object.values(mentah).filter((x) => String(x).trim() !== "").length; terisi.textContent = `${n} isian terisi`; };
  const grup = butirIsian(k).map((g) => el("fieldset", { class: "tl-grup-isian" }, el("legend", {}, g.grup, el("small", {}, g.sumber)),
    el("div", { class: "tl-kisi-isian" }, g.butir.map((b) => { const id = `is-${k.id}-${b.k}`; return el("label", { class: `tl-isian j-${b.jenis}`, for: id },
      el("span", {}, b.label, SATUAN[b.jenis] ? el("i", {}, SATUAN[b.jenis]) : null),
      el("input", { id, type: "text", inputmode: b.jenis === "teks" || b.jenis === "daftar" ? "text" : "decimal", autocomplete: "off", spellcheck: "false", placeholder: " ", value: mentah[b.k] ?? "", "data-k": b.k, oninput: (e) => { mentah[b.k] = e.target.value; e.target.classList.toggle("salah", b.jenis !== "teks" && b.jenis !== "daftar" && e.target.value.trim() !== "" && angka(e.target.value) == null); ubah(); } }),
      b.bantu ? el("small", {}, b.bantu) : null); }))));
  const berkas = el("input", { type: "file", accept: "application/json,.json", hidden: "", onchange: async (e) => { try { const j = JSON.parse(await e.target.files[0].text()); if (j.kasus !== k.id) throw new Error(`Berkas ini untuk ${j.kasus || "kasus lain"}.`); ISIAN[k.id] = j.isian || {}; simpanIsian(); tampil(k.id); } catch (er) { kabar.textContent = `Berkas tidak dapat dibaca. ${er.message || ""}`; } e.target.value = ""; } });
  hitungTerisi();
  return [
    el("div", { class: "sorotan" }, el("p", {}, "Isi yang diketahui saja. Setiap angka langsung dipakai pada langkah Metode uji, Potensi, dan KKA. Isian hanya tersimpan di tab ini dan hilang ketika tab ditutup; tidak ada yang dikirim ke server. Untuk data wajib pajak yang sesungguhnya, jalankan halaman ini dari jaringan internal.")),
    el("form", { class: "tl-form-isian", onsubmit: (e) => e.preventDefault() }, ...grup),
    el("div", { class: "tl-aksi" }, terisi,
      el("button", { class: "tombol kedua kecil", type: "button", onclick: () => { const a = el("a", { download: `isian-${k.id}.json`, href: URL.createObjectURL(new Blob([JSON.stringify({ kasus: k.id, dibuat: new Date().toISOString(), isian: mentah }, null, 2)], { type: "application/json" })) }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); } }, "Unduh isian"),
      el("button", { class: "tombol kedua kecil", type: "button", onclick: () => berkas.click() }, "Muat isian"), berkas,
      el("button", { class: "tombol kedua kecil", type: "button", onclick: () => { ISIAN[k.id] = {}; simpanIsian(); tampil(k.id); } }, "Kosongkan"), kabar),
  ];
}

function metode(k, o) {
  const rows = hitungUji(k, o), per = Object.fromEntries(rows.map((r) => [r.id, r]));
  const kartu = (r) => el("article", { class: `tl-uji s-${r.h.status}` },
    el("header", {}, el("b", {}, r.def.pokok), statusEl(r.h)),
    el("p", {}, r.h.uraian),
    r.h.rentang ? el("p", { class: "tl-rentang" }, `Pembanding: kuartil pertama ${pctS(r.h.rentang.q1)}, median ${pctS(r.h.rentang.median)}, kuartil ketiga ${pctS(r.h.rentang.q3)} dari ${r.h.rentang.n} data.`) : null,
    r.h.status !== "kurang_data" ? el("p", { class: "pj-bukti" }, "Hash bukti ", el("code", { class: "pj-hash", title: r.h.bukti[0] }, pendek(r.h.bukti[0])), ` · heuristik ${r.h.heuristik} · keyakinan ${r.h.keyakinan}`) : null);
  const tabelMetode = (def, kepala) => tbl(kepala, def.butir.map(([kode, nama, untuk, uji]) => { const ada = (uji || []).map((u) => per[u]).filter(Boolean); const st = ada.some((r) => r.h.status === "indikasi") ? "perlu diuji" : ada.some((r) => r.h.status === "selaras") ? "selaras" : ada.length ? "menunggu isian" : "tidak dihitung di sini"; return [kode, nama, untuk, ada.length ? ada.map((r) => r.def.pokok).join("; ") : "–", st]; }), "data tl-metode");
  return [
    el("h4", { class: "tl-sub" }, "Metode transfer pricing"), el("p", { class: "bantu" }, `Menurut ${T.metode.dasar}. Kolom terakhir berubah mengikuti isian data internal.`),
    tabelMetode(T.metode, ["Metode", "Nama", "Dipakai untuk", "Uji pada berkas ini", "Keadaan"]),
    el("h4", { class: "tl-sub" }, "Teknik pemeriksaan"), el("p", { class: "bantu" }, `Menurut ${T.teknik.dasar}.`),
    tbl(["Teknik", "Penerapan pada exchange", "Uji pada berkas ini"], T.teknik.butir.map(([nama, ket, uji]) => [nama, ket, (uji || []).map((u) => per[u]?.def.pokok).filter(Boolean).join("; ") || "–"]), "data tl-metode"),
    el("h4", { class: "tl-sub" }, "Hasil uji"),
    el("div", { class: "tl-uji-kisi" }, rows.map(kartu)),
    k.tarif_komisi_ket ? el("p", { class: "bantu pj-kaki" }, `Tarif komisi yang dipakai: ${pctS(k.tarif_komisi[0])} sampai ${pctS(k.tarif_komisi[1])}. ${k.tarif_komisi_ket}`) : null,
  ];
}

const barisPotensi = (k, o) => hitungUji(k, o).map((r) => [r.def.jenis, r.def.pokok, r.h.terbuka || "Tidak terlihat dari data terbuka", teksSpt(r.h) ?? "Data internal", teksNilai(r.h), r.h.selisih == null ? "–" : rpS(r.h.selisih), r.h.keyakinan, r]);
function potensi(k, o) {
  const b = barisPotensi(k, o), jml = b.reduce((a, x) => a + (x[7].h.status === "indikasi" && x[7].h.pajak ? x[7].h.pajak : 0), 0), nInd = b.filter((x) => x[7].h.status === "indikasi" && x[7].h.selisih != null).length, tunggu = b.filter((x) => x[7].h.status === "kurang_data").length;
  return [
    el("div", { class: "pj-ringkas tl-ringkas" }, el("div", {}, el("span", {}, "Uji yang dijalankan"), el("b", {}, String(b.length)), el("small", {}, `${tunggu} menunggu isian`)), el("div", {}, el("span", {}, "Uji dengan selisih"), el("b", {}, String(nInd)), el("small", {}, "setelah data internal diisi")), el("div", {}, el("span", {}, "Pengaruh pajak yang masih perlu diuji"), el("b", {}, jml ? rpS(jml) : "–"), el("small", {}, "indikasi, bukan kekurangan pajak"))),
    el("div", { class: "gulir" }, el("table", { class: "data tl-rekap" },
      el("thead", {}, el("tr", {}, ["Jenis pajak", "Pokok uji", "Menurut data terbuka", "Menurut SPT", "Nilai uji", "Selisih", "Keadaan"].map((t) => el("th", {}, t)))),
      el("tbody", {}, b.map((x) => el("tr", { class: `s-${x[7].h.status}` }, el("td", { class: "nama" }, x[0]), el("td", {}, x[1], el("small", {}, x[7].def.metode)), el("td", {}, x[2]), el("td", {}, selInternal(x[3])), el("td", { class: "nilai" }, x[4]), el("td", { class: "nilai" }, x[5]), el("td", {}, statusEl(x[7].h), yakin(x[6]))))))),
    el("div", { class: "sorotan" }, el("p", {}, "Nilai uji adalah nilai yang perlu dicocokkan, bukan kekurangan pajak. Kolom Menurut SPT dan Selisih terisi dari langkah Data internal; sebelum itu barisnya menunggu isian.")),
  ];
}

function kka(k, o) {
  const kv = (baris) => el("table", { class: "kka-kv" }, el("tbody", {}, baris.map(([a, b]) => el("tr", {}, el("th", {}, a), el("td", {}, ":"), el("td", {}, selInternal(b))))));
  const h = (t) => el("h4", {}, t), hh = (t) => el("h5", {}, t), p = (t) => el("p", {}, t);
  const sumberData = `Sumber: Rasi, data on-chain publik per ${tglPanjang(ARUS.dibuat)}.`;
  const di = nilaiIsian(k), bp = barisPotensi(k, o);
  const kertas = el("article", { class: "kka-kertas", id: "kka-kertas" },
    el("div", { class: "kka-pita" }, "Konsep · disusun dari data terbuka · bukan dokumen dinas"),
    el("p", { class: "kka-kop" }, "(Kop surat sesuai unit kerja)"),
    el("h3", {}, "KERTAS KERJA ANALISIS WAJIB PAJAK"),
    h("I. PROFIL WAJIB PAJAK"), hh("A. Identitas Wajib Pajak"),
    kv([["Nama Wajib Pajak", k.badan_hukum], ["NPWP", di.npwp || "Data internal"], ["Alamat", di.alamat || "Data internal"], ["KLU", di.klu || "Data internal"], ["Jenis Wajib Pajak", "Badan"], ["Grup Usaha", di.grup_usaha || k.kka.grup], ["Sektor", k.kka.sektor]]),
    hh("B. Detail Usulan Pemeriksaan"),
    kv([["Tujuan Pemeriksaan", k.kka.tujuan], ["Kriteria Pemeriksaan", k.kka.kriteria], ["Jenis Pajak", k.kka.jenis_pajak], ["Masa/Tahun Pajak", k.kka.tahun]]),
    hh("C. Identitas Penanggung Pajak"), p("Daftar pengurus dan pemegang saham diisi dari Lampiran V SPT Tahunan PPh Badan dan data Ditjen AHU."),
    hh("D. Pihak-Pihak Terafiliasi dengan Wajib Pajak"),
    tbl(["Nama", "Kedudukan", "Kegiatan usaha", "Bentuk hubungan"], k.kka.afiliasi, "data kka-t"),
    k.kka.transaksi.length ? tbl(["Nama mitra transaksi", "Jenis transaksi", "Nilai transaksi (Rp)", "Metode"], k.kka.transaksi, "data kka-t") : null,
    el("p", { class: "kka-sumber" }, `Sumber: ${k.fakta[0].sumber[0]}; Lampiran 3A/3B SPT Tahunan (data internal).`),
    hh("E. Kegiatan Usaha"), p(k.kka.kegiatan),
    h("II. KRITERIA PENENTUAN WAJIB PAJAK"), hh("A. Penelitian Awal"),
    p("1. CRM Fungsi Pemeriksaan dan Pengawasan serta CRM Transfer Pricing: diisi dari sistem informasi DJP."),
    p("2. Data terbuka yang telah dihimpun:"),
    tbl(["Data", "Nilai", "Keterangan", "Sumber"], k.fakta.map((f) => [f.label, f.nilai, f.ket, f.sumber[0]]), "data kka-t"),
    tbl(["Jejak on-chain wallet berlabel", "Nilai"], [["Periode", `${blnTeks(o.r.awal)} sampai ${blnTeks(o.r.akhir)}`], ["Seluruh arus masuk", usd(o.r.total.masuk)], ["Seluruh arus keluar", usd(o.r.total.keluar)], ["Jumlah transfer", bilangan(o.r.total.n)], [`Masuk dari ${k.nama_lawan}`, `${o.v.arus_lawan} (${o.v.porsi_lawan} dari arus masuk)`], [`Keluar ke ${k.nama_lawan}`, o.v.keluar_lawan]], "data kka-t"),
    el("p", { class: "kka-sumber" }, sumberData),
    hh("B. Variabel-Variabel Usulan Pemeriksaan"),
    p("1. Indikasi modus ketidakpatuhan yang perlu diuji:"), el("ol", { class: "kka-abjad" }, k.kka.modus.map((m) => el("li", {}, m))),
    p("2. Penjelasan dan analisis per skenario:"),
    ...k.skenario.flatMap((s) => { const i = s.hitung ? o.ind[s.hitung] : null; return [el("p", { class: "kka-sk" }, el("b", {}, `${s.kode}. ${s.judul}. `), isi(s.temuan, o.v), i ? ` Keyakinan ${i.keyakinan}; heuristik ${i.heuristik}; hash bukti ${i.bukti[0].slice(0, 16)}.` : " Belum ada indikasi dari data terbuka."), el("p", { class: "kka-butuh" }, el("i", {}, "Data yang perlu dilengkapi: "), s.butuh)]; }),
    p("3. Rekapitulasi variabel usulan pemeriksaan:"),
    tbl(["Jenis pajak", "Pokok uji", "cfm. data terbuka", "cfm. SPT", "Nilai uji", "Selisih", "Keyakinan"], bp.map((b) => b.slice(0, 7)), "data kka-t"),
    p("4. Metode dan teknik yang dipakai:"),
    tbl(["Pokok uji", "Metode atau teknik", "Hasil"], bp.map((b) => [b[1], b[7].def.metode, b[7].h.uraian]), "data kka-t"),
    p("Seluruh nilai di atas belum dapat dianggap sebagai pajak yang kurang dibayar. Nilai tersebut perlu diuji dengan dokumen sumber dan keadaan sebenarnya."),
    hh("C. Atensi Pemeriksaan Lainnya"), p(k.kka.atensi),
    h("III. KETERTAGIHAN"), p(k.kka.ketertagihan),
    h("IV. KESIMPULAN DAN USULAN"), hh("A. Kesimpulan"), p(k.kka.kesimpulan), hh("B. Usulan"), p(k.kka.usulan),
    kv([["NPWP", di.npwp || "Data internal"], ["Nama", k.badan_hukum], ["Tahun Pajak", k.kka.tahun], ["Pemeriksaan Grup", k.kka.pemeriksaan_grup], ["Terdapat Potensi Pengujian PKKU", k.kka.pkku], ["Unit Pengusul dan UP2 Tujuan", "Diisi unit pengusul"]]),
    el("div", { class: "kka-ttd" }, ...["Dibuat oleh, Analis I", "Dibuat oleh, Analis II", "Menyetujui, Atasan Langsung", "Mengetahui, Pejabat Administrator"].map((t) => el("div", {}, el("span", {}, t), el("i", {})))),
    el("p", { class: "kka-kaki" }, `Disusun dari data terbuka pada ${tglPanjang(new Date().toISOString())}. Data on-chain per ${tglPanjang(ARUS.dibuat)}. Setiap indikasi menyimpan hash bukti, nama heuristik, dan tingkat keyakinan.`));
  const kertasPakai = formatKka === "grup" ? kkaGrup(k, o, { kv, h, hh, p, di, bp, sumberData }) : kertas;
  const kabar = el("span", { class: "bantu", "aria-live": "polite" });
  const pilih = el("div", { class: "segmen tl-format", role: "group", "aria-label": "Format kertas kerja" },
    ...[["tunggal", "KKA wajib pajak"], ["grup", "KKA analisis risiko grup"]].map(([v, t]) => el("button", { type: "button", "aria-pressed": String(v === formatKka), onclick: () => { if (formatKka === v) return; formatKka = v; segarkan(); } }, t)));
  const aksi = el("div", { class: "tl-aksi" }, pilih,
    el("button", { class: "tombol kecil", type: "button", onclick: () => window.print() }, "Cetak atau simpan PDF"),
    el("button", { class: "tombol kedua kecil", type: "button", onclick: async () => { try { await navigator.clipboard.writeText(kertasPakai.innerText); kabar.textContent = "Teks KKA disalin."; } catch { kabar.textContent = "Peramban menolak menyalin; blok teksnya secara manual."; } } }, "Salin teks"), kabar);
  return [aksi, kertasPakai];
}

/** Format kedua: kertas kerja analisis risiko untuk satu grup usaha, berurutan dari profil grup, analisis risiko, sampai usulan. */
function kkaGrup(k, o, { kv, h, hh, p, di, bp, sumberData }) {
  const K = k.kka, isiTd = (v) => v ?? "Data internal";
  const anggota = [[k.badan_hukum, "Pedagang aset keuangan digital berizin OJK"], ...K.afiliasi.map((a) => [a[0], a[2]])];
  const nInd = bp.filter((b) => b[7].h.status === "indikasi").length;
  const jml = bp.reduce((a, b) => a + (b[7].h.status === "indikasi" && b[7].h.pajak ? b[7].h.pajak : 0), 0);
  return el("article", { class: "kka-kertas", id: "kka-kertas" },
    el("div", { class: "kka-pita" }, "Konsep · disusun dari data terbuka · bukan dokumen dinas"),
    el("p", { class: "kka-kop" }, "(Kop surat sesuai unit kerja)"),
    el("h3", {}, "KERTAS KERJA ANALISIS RISIKO PEMERIKSAAN WAJIB PAJAK"),
    el("p", { class: "kka-subjudul" }, `${(di.grup_usaha || K.grup).toUpperCase()} · TAHUN PAJAK ${K.tahun}`),
    h("I. PROFIL WAJIB PAJAK GRUP"),
    hh("A. Gambaran Umum Wajib Pajak Grup"), p(K.kegiatan), p(k.ringkas),
    hh("B. Identitas Anggota Wajib Pajak Grup Terpilih"),
    tbl(["No.", "Nama", "NPWP", "KPP", "Kanwil DJP", "KLU", "Fungsi"], anggota.map(([nama, fungsi], i) => [String(i + 1), nama, i === 0 ? isiTd(di.npwp) : "Data internal", "Data internal", "Data internal", i === 0 ? isiTd(di.klu) : "Data internal", fungsi]), "data kka-t"),
    el("p", { class: "kka-sumber" }, "Fungsi menurut informasi terbit; NPWP, KPP, Kanwil, dan KLU diisi dari sistem informasi DJP."),
    hh("C. Reviu Kinerja Keuangan"),
    p("Diisi dari SPT Tahunan PPh Badan dan laporan keuangan audit setiap anggota grup: peredaran usaha, laba bruto, laba usaha, beban usaha, PPh terutang, dan CTTOR per tahun pajak. Isian peredaran usaha dan laba pada langkah Data internal ikut dipakai di bagian Perkiraan Total Potensi."),
    hh("D. Kepemilikan dan Kepengurusan"),
    tbl(["Nama", "Kedudukan", "Kegiatan usaha", "Bentuk hubungan"], K.afiliasi, "data kka-t"),
    el("p", { class: "kka-sumber" }, "Struktur kepemilikan sampai pemilik manfaat diisi dari Lampiran V SPT Tahunan, data Ditjen AHU, dan data pemilik manfaat."),
    hh("E. Skema Transaksi"),
    K.transaksi.length ? tbl(["Mitra transaksi", "Jenis transaksi", "Nilai transaksi (Rp)", "Metode"], K.transaksi, "data kka-t") : p("Belum ada transaksi afiliasi yang teridentifikasi dari data terbuka."),
    p(`Jejak on-chain: arus masuk ${usd(o.r.total.masuk)} dan arus keluar ${usd(o.r.total.keluar)} pada ${blnTeks(o.r.awal)} sampai ${blnTeks(o.r.akhir)}; ${o.v.porsi_lawan} arus masuk berasal dari ${k.nama_lawan}.`),
    h("II. ANALISIS RISIKO WAJIB PAJAK GRUP"),
    hh("A. Data Transaksi Afiliasi Wajib Pajak Grup"),
    tbl(["Jejak on-chain wallet berlabel", "Nilai"], [["Periode", `${blnTeks(o.r.awal)} sampai ${blnTeks(o.r.akhir)}`], ["Seluruh arus masuk", usd(o.r.total.masuk)], ["Seluruh arus keluar", usd(o.r.total.keluar)], ["Jumlah transfer", bilangan(o.r.total.n)], [`Masuk dari ${k.nama_lawan}`, `${o.v.arus_lawan} (${o.v.porsi_lawan} dari arus masuk)`], [`Keluar ke ${k.nama_lawan}`, o.v.keluar_lawan]], "data kka-t"),
    el("p", { class: "kka-sumber" }, sumberData),
    hh("B. Analisis Modus Ketidakpatuhan Wajib Pajak Grup"),
    el("ol", { class: "kka-abjad" }, K.modus.map((m) => el("li", {}, m))),
    ...k.skenario.flatMap((s) => { const i = s.hitung ? o.ind[s.hitung] : null; return [el("p", { class: "kka-sk" }, el("b", {}, `${s.kode}. ${s.judul}. `), isi(s.temuan, o.v), i ? ` Keyakinan ${i.keyakinan}; heuristik ${i.heuristik}; hash bukti ${i.bukti[0].slice(0, 16)}.` : " Belum ada indikasi dari data terbuka."), el("p", { class: "kka-butuh" }, el("i", {}, "Data yang perlu dilengkapi: "), s.butuh)]; }),
    hh("C. Data/Informasi Lain"),
    tbl(["Data", "Nilai", "Keterangan", "Sumber"], k.fakta.map((f) => [f.label, f.nilai, f.ket, f.sumber[0]]), "data kka-t"),
    p(K.atensi),
    hh("D. Perkiraan Total Potensi"),
    tbl(["Jenis pajak", "Pokok uji", "cfm. data terbuka", "cfm. SPT", "Nilai uji", "Selisih", "Keyakinan"], bp.map((b) => b.slice(0, 7)), "data kka-t"),
    p(nInd ? `Dari ${bp.length} uji, ${nInd} menunjukkan selisih dengan pengaruh pajak yang masih perlu diuji sekitar ${rpS(jml)}. Angka ini indikasi, bukan kekurangan pajak.` : `Belum ada uji yang menunjukkan selisih. Nilai potensi terisi setelah data internal pada langkah kelima dilengkapi.`),
    hh("E. Indikasi Tindak Pidana"),
    p("Belum dapat disimpulkan dari data terbuka. Bila pengujian menemukan SPT yang isinya tidak benar atau tidak lengkap, rujukannya Pasal 39 ayat (1) huruf d UU KUP, dan pihak yang turut serta atau membantu dapat dimintai pertanggungjawaban menurut Pasal 43 UU KUP. Indikasi pencucian uang dikoordinasikan dengan PPATK."),
    h("III. USULAN"),
    p(`KKA ini disusun dari informasi publik dan data on-chain. Simpulannya bersifat awal dan masih memerlukan pengujian Prinsip Kewajaran dan Kelaziman Usaha. ${K.kesimpulan}`),
    p(K.usulan),
    tbl(["No.", "Nama", "NPWP", "KPP", "Kanwil DJP", "Usulan P2", "Kode RIK"], [["1", k.badan_hukum, isiTd(di.npwp), "Data internal", "Data internal", "Diisi unit pengusul", "Diisi unit pengusul"]], "data kka-t"),
    p(`Ketertagihan: ${K.ketertagihan}`),
    el("div", { class: "kka-ttd" }, ...["Dibuat oleh, Analis I", "Dibuat oleh, Analis II", "Menyetujui, Atasan Langsung", "Mengetahui, Pejabat Administrator"].map((t) => el("div", {}, el("span", {}, t), el("i", {})))),
    h("LAMPIRAN. Dokumen Pendukung"),
    el("ol", { class: "kka-lampiran" }, k.fakta.filter((f) => f.sumber?.[1]).map((f) => el("li", {}, `${f.label}: `, el("a", { href: f.sumber[1], rel: "noopener" }, f.sumber[0])))),
    el("p", { class: "kka-kaki" }, `Disusun dari data terbuka pada ${tglPanjang(new Date().toISOString())}. Data on-chain per ${tglPanjang(ARUS.dibuat)}. Setiap indikasi menyimpan hash bukti, nama heuristik, dan tingkat keyakinan.`));
}

// ---------------------------------------------------------------------------
// Rangka halaman

const PEMBUAT = { profil, jejak, skenario, pembanding, isian, metode, potensi, kka };
/** Hitung ulang langkah yang bergantung pada isian tanpa menggeser halaman. */
function segarkan() {
  const k = T.kasus.find((c) => c.id === aktif); if (!k) return;
  const o = olah(k);
  for (const id of ["metode", "potensi", "kka"]) { const w = document.querySelector(`#l-${id} .tl-isi-langkah`); if (w) w.replaceChildren(...PEMBUAT[id](k, o).filter(Boolean)); }
}

function nasional() {
  const N = T.nasional, w = $("nasional"); if (!N || !w) return;
  const h = ujiNasional({ volume_lama: N.volume_lama, volume_baru: N.volume_2025 - N.volume_lama, realisasi: N.realisasi_2025, p: T.parameter });
  const batang = (nama, nilai, maks, kelas) => el("li", {}, el("span", {}, nama), el("span", { class: "bt" }, el("i", { class: kelas, style: `--p:${(nilai / maks) * 100}%` })), el("b", {}, rpS(nilai)));
  w.append(el("div", { class: "tl-fakta tl-nas-fakta" }, N.butir.map(([a, b, c, s]) => el("article", {}, el("span", {}, a), el("b", {}, b), el("p", {}, c), sumberEl(s)))),
    el("div", { class: "panel isi tl-nas-uji" }, el("h3", { class: "tl-sub" }, "Ekualisasi nasional 2025"),
      el("ul", { class: "tl-nas-batang" }, batang("PPh Pasal 22 tersirat", h.rinci.pph22, h.nilai, "m"), batang("PPN tersirat (Januari sampai Juli)", h.rinci.ppn, h.nilai, "m"), batang("Realisasi pajak kripto", h.spt, h.nilai, "k"), batang("Selisih", h.selisih, h.nilai, "s")),
      el("p", {}, h.uraian), el("p", { class: "pj-bukti" }, "Hash bukti ", el("code", { class: "pj-hash", title: h.bukti[0] }, pendek(h.bukti[0])), ` · heuristik ${h.heuristik} · keyakinan ${h.keyakinan} · `, sumberEl(N.sumber_volume_lama))),
    el("p", { class: "bantu pj-kaki" }, N.ditimbang));
}
let pengamat;
function tampil(id, gulir = false) {
  const k = T.kasus.find((c) => c.id === id) || T.kasus[0], o = olah(k), wadah = $("berkas");
  aktif = k.id;
  document.querySelectorAll("#daftar-kasus [role=tab]").forEach((b) => { const ya = b.dataset.id === k.id; b.setAttribute("aria-selected", String(ya)); b.tabIndex = ya ? 0 : -1; });
  const pasangIsi = () => {
    wadah.replaceChildren(el("div", { class: "tl-pembuka", style: `--w:${k.warna}` }, el("p", { class: "tl-tanya" }, k.pertanyaan), el("p", {}, k.ringkas)),
      ...T.langkah.map(([lid, nama, ket], i) => bagian(lid, i + 1, [nama, ket], PEMBUAT[lid](k, o))));
    wadah.classList.remove("ganti");
    pasangUngkap();
    pengamat?.disconnect();
    const tombol = [...document.querySelectorAll("#jalur button")];
    pengamat = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { const n = T.langkah.findIndex((l) => `l-${l[0]}` === e.target.id); tombol.forEach((b, j) => { b.classList.toggle("lewat", j < n); b.setAttribute("aria-current", j === n ? "step" : "false"); }); $("jalur").style.setProperty("--maju-angka", String(n / (T.langkah.length - 1))); } }, { rootMargin: "-35% 0px -55% 0px" });
    wadah.querySelectorAll(".tl-langkah").forEach((s) => pengamat.observe(s));
    if (gulir) $("jalur").scrollIntoView({ behavior: tenang ? "auto" : "smooth", block: "start" });
  };
  if (tenang || !wadah.children.length) pasangIsi(); else { wadah.classList.add("ganti"); setTimeout(pasangIsi, 180); }
  try { history.replaceState(null, "", `#${k.id}`); } catch { /* abaikan */ }
}

function kartuKasus() {
  const w = $("daftar-kasus");
  for (const k of T.kasus) {
    const o = olah(k), nilai = o.seri.map((s) => s.masuk_usd + s.keluar_usd), maks = Math.max(1, ...nilai);
    const titik = nilai.map((v, i) => `${(i / Math.max(1, nilai.length - 1)) * 120},${30 - (v / maks) * 26}`).join(" ");
    const garis = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    garis.setAttribute("viewBox", "0 0 120 32"); garis.setAttribute("aria-hidden", "true"); garis.innerHTML = `<polyline points="${titik}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>`;
    w.append(el("button", { type: "button", role: "tab", class: "tl-kartu", "data-id": k.id, style: `--w:${k.warna}`, "aria-selected": "false", onclick: () => tampil(k.id, true) },
      el("span", { class: "tl-chip" }, k.jenis), el("b", {}, k.nama), el("small", {}, k.badan_hukum), el("p", {}, k.pertanyaan),
      el("span", { class: "tl-kartu-kaki" }, el("span", {}, el("strong", {}, o.v.arus_lawan), ` dari ${k.nama_lawan}`), garis)));
  }
  w.addEventListener("keydown", (e) => {
    if (!["ArrowRight", "ArrowLeft"].includes(e.key)) return;
    const b = [...w.children], i = b.findIndex((x) => x.dataset.id === aktif), n = (i + (e.key === "ArrowRight" ? 1 : -1) + b.length) % b.length;
    e.preventDefault(); tampil(b[n].dataset.id); b[n].focus();
  });
}

function jalur() {
  const j = $("jalur");
  j.append(el("ol", {}, T.langkah.map(([id, nama], i) => el("li", {}, el("button", { type: "button", "aria-current": "false", onclick: () => document.getElementById(`l-${id}`)?.scrollIntoView({ behavior: tenang ? "auto" : "smooth", block: "start" }) }, el("i", {}, String(i + 1)), el("span", {}, nama))))));
}

/** Navigasi bagian: menandai bagian yang sedang dibaca. */
function pasangSubnav() {
  const nav = document.querySelector(".tl-subnav");
  if (!nav || !("IntersectionObserver" in window)) return;
  const tautan = [...nav.querySelectorAll("a")];
  const io = new IntersectionObserver((ent) => {
    for (const e of ent) if (e.isIntersecting) tautan.forEach((a) => a.classList.toggle("aktif", a.getAttribute("href") === `#${e.target.id}`));
  }, { rootMargin: "-35% 0px -60% 0px" });
  tautan.forEach((a) => { const s = document.querySelector(a.getAttribute("href")); if (s) io.observe(s); });
}

async function mulai() {
  pasang({ halaman: "tindak" });
  document.querySelectorAll("[data-ikon]").forEach((x) => x.prepend(ikon(x.dataset.ikon, 16)));
  import("./proses-djp.js").then((m) => m.pasangProsesDjp()).catch((e) => console.error(e));
  import("./skenario-djp.js").then((m) => m.pasangSkenario()).catch((e) => console.error(e));
  pasangSubnav();
  muat.mulai();
  let kasusPinjam, kurs;
  [T, P, ARUS, BUNGA, kasusPinjam, kurs] = await Promise.all([
    ambilJson("data/konfigurasi/tindak-lanjut.json"), ambilJson("data/konfigurasi/pinjaman.json"), ambilJson("data/arus.json"),
    ambilJson("data/pinjaman/bunga.json").catch(() => null), ambilJson("data/pinjaman/kasus.json").catch(() => null), ambilJson("data/harga/kurs.json").catch(() => null)]);
  muat.selesai();
  KURS = kurs?.seri ? Math.round(kurs.seri[Object.keys(kurs.seri).sort().pop()]) : null;
  aturData({ K: P, ARUS, BUNGA, KASUS: kasusPinjam });
  const coba = (f) => { try { return f(); } catch (e) { console.error(e); return null; } };
  coba(nasional); coba(kartuKasus); coba(jalur);
  coba(() => tampil(location.hash.slice(1)));
  coba(gambarTabelTetap); coba(gambarKasus); coba(pasangUji);
  const usdt = BUNGA?.seri?.USDT, bl = usdt ? Object.keys(usdt).filter((b) => b !== "terkini").sort() : [];
  const rr = rentangBunga(bl.map((b) => ({ bulan: b, apr_pinjam: usdt[b].apr_pinjam }))).pop();
  coba(() => pasangHitung(rr ? { median: rr.median } : null, KURS));
  let sudah = false;
  const gambar = () => { if (!sudah) { sudah = true; coba(gambarBunga); } };
  let pgDigambar = false;
  const bukaPengunjung = (buka, gulir = false) => {
    const s = $("pengunjung"); if (!s) return;
    s.hidden = !buka;
    if (!buka) return;
    if (!pgDigambar) { pgDigambar = true; ambilJson("data/konfigurasi/pengunjung.json").catch(() => null).then((k) => import("./pengunjung.js").then((m) => m.gambarPengunjung($("panel-pengunjung"), k))).catch((e) => console.error(e)); }
    if (gulir) s.scrollIntoView({ behavior: tenang ? "auto" : "smooth", block: "start" });
  };
  addEventListener("rasi:pengunjung", (e) => bukaPengunjung(e.detail.buka, e.detail.gulir));
  try { if (sessionStorage.getItem("rasi-pg") === "1") bukaPengunjung(true); } catch { /* abaikan */ }
  $("alat-bunga").addEventListener("toggle", (e) => { if (e.target.open) gambar(); });
  let t; addEventListener("resize", () => { clearTimeout(t); t = setTimeout(() => { const w = document.querySelector("#l-jejak .grafik"); const k = T.kasus.find((c) => c.id === aktif); if (w && k) grafikAliran(w, olah(k).seri, { entitas: k.nama, lawan: k.nama_lawan }); }, 200); });
}

mulai();
