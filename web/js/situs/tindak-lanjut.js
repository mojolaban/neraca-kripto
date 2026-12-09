// Halaman Tindak lanjut: berkas kasus per exchange dari data terbuka, berjalan dari profil sampai
// konsep Kertas Kerja Analisis. Fakta, skenario, dan teks KKA dibaca dari tindak-lanjut.json;
// angka on-chain dihitung dari arus.json saat halaman dibuka. Tidak ada data wajib pajak.
import { pasang, ikon, pasangUngkap, muat } from "./antarmuka.js";
import { el, dolar, bilangan, ambilJson, yakin, tanggal as tglPanjang } from "./umum.js";
import { aturData, $, pct, rp, pendek, grafikAliran, gambarKasus, gambarBunga, gambarTabelTetap, pasangHitung, pasangUji, hitungPasangan, NAMA_H } from "./alat-uji.js";
import { aliranPasangan, rentangBunga } from "../inti/pinjaman.js";
import { ringkasEntitas, ketergantungan, paparan, cakupanKustodi, kisaranPph22, imbalTitipan, buatIndikasi, usd } from "../inti/tindak.js";

const tenang = matchMedia("(prefers-reduced-motion: reduce)").matches;
const NAMA_HEURISTIK = { ...NAMA_H, aset_di_kustodi_grup: "Aset di kustodi grup", sumber_likuiditas_luar_negeri: "Sumber likuiditas luar negeri", paparan_alamat_berisiko: "Paparan alamat berisiko", ekualisasi_pph22: "Ekualisasi PPh Pasal 22", kerugian_luar_biasa: "Kerugian luar biasa" };
let T, P, ARUS, BUNGA, KURS, olahan = new Map(), aktif = null;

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
  const hasil = { r, x, seri, v, ind, kt };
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
    el("header", {}, el("span", { class: "tl-no", "aria-hidden": "true" }, String(no)), el("div", {}, el("h3", { id: `jl-${id}` }, judul[0]), el("p", {}, judul[1]))), ...anak.filter(Boolean));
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
    el("div", { class: "pj-ringkas tl-ringkas" }, kartu("Seluruh arus masuk wallet berlabel", o.r.total.masuk, `${o.r.awal} sampai ${o.r.akhir}`), kartu("Seluruh arus keluar", o.r.total.keluar, `${bilangan(o.r.total.n)} transfer`), kartu(`Masuk dari ${k.nama_lawan}`, o.x.masuk, `${o.v.porsi_lawan} dari arus masuk`)),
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
    el("p", { class: "bantu pj-kaki" }, "Perbandingan ini memakai ukuran yang sama untuk ketiga exchange. Porsi yang tinggi pada exchange menengah dan rendah pada exchange besar menunjukkan model usaha yang berbeda, dan arus yang nyaris nihil pada anak usaha grup asing menunjukkan batas kustodi."),
  ];
}

const barisPotensi = (k, o) => k.potensi.map((p) => [p.jenis, p.pokok, isi(p.terbuka, o.v), "Data internal", isi(p.nilai, o.v), p.keyakinan, p.catatan]);
function potensi(k, o) {
  return [
    el("div", { class: "gulir" }, el("table", { class: "data tl-rekap" },
      el("thead", {}, el("tr", {}, ["Jenis pajak", "Pokok uji", "Menurut data terbuka", "Menurut SPT", "Indikasi nilai", "Keyakinan"].map((t) => el("th", {}, t)))),
      el("tbody", {}, barisPotensi(k, o).map((b) => el("tr", {}, el("td", { class: "nama" }, b[0]), el("td", {}, b[1], el("small", {}, b[6])), el("td", {}, b[2]), el("td", {}, INTERNAL()), el("td", { class: "nilai" }, b[4]), el("td", {}, yakin(b[5]))))))),
    el("div", { class: "sorotan" }, el("p", {}, "Kolom Menurut SPT sengaja kosong. Angka di kolom Indikasi nilai adalah nilai yang perlu dicocokkan, bukan kekurangan pajak. Selisih baru bisa disimpulkan setelah data internal dimasukkan.")),
  ];
}

function kka(k, o) {
  const kv = (baris) => el("table", { class: "kka-kv" }, el("tbody", {}, baris.map(([a, b]) => el("tr", {}, el("th", {}, a), el("td", {}, ":"), el("td", {}, selInternal(b))))));
  const h = (t) => el("h4", {}, t), hh = (t) => el("h5", {}, t), p = (t) => el("p", {}, t);
  const sumberData = `Sumber: Rasi, data on-chain publik per ${tglPanjang(ARUS.dibuat)}.`;
  const kertas = el("article", { class: "kka-kertas", id: "kka-kertas" },
    el("div", { class: "kka-pita" }, "Konsep · disusun dari data terbuka · bukan dokumen dinas"),
    el("p", { class: "kka-kop" }, "(Kop surat sesuai unit kerja)"),
    el("h3", {}, "KERTAS KERJA ANALISIS WAJIB PAJAK"),
    h("I. PROFIL WAJIB PAJAK"), hh("A. Identitas Wajib Pajak"),
    kv([["Nama Wajib Pajak", k.badan_hukum], ["NPWP", "Data internal"], ["Alamat", "Data internal"], ["KLU", "Data internal"], ["Jenis Wajib Pajak", "Badan"], ["Grup Usaha", k.kka.grup], ["Sektor", k.kka.sektor]]),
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
    tbl(["Jejak on-chain wallet berlabel", "Nilai"], [["Periode", `${o.r.awal} sampai ${o.r.akhir}`], ["Seluruh arus masuk", usd(o.r.total.masuk)], ["Seluruh arus keluar", usd(o.r.total.keluar)], ["Jumlah transfer", bilangan(o.r.total.n)], [`Masuk dari ${k.nama_lawan}`, `${o.v.arus_lawan} (${o.v.porsi_lawan} dari arus masuk)`], [`Keluar ke ${k.nama_lawan}`, o.v.keluar_lawan]], "data kka-t"),
    el("p", { class: "kka-sumber" }, sumberData),
    hh("B. Variabel-Variabel Usulan Pemeriksaan"),
    p("1. Indikasi modus ketidakpatuhan yang perlu diuji:"), el("ol", { class: "kka-abjad" }, k.kka.modus.map((m) => el("li", {}, m))),
    p("2. Penjelasan dan analisis per skenario:"),
    ...k.skenario.flatMap((s) => { const i = s.hitung ? o.ind[s.hitung] : null; return [el("p", { class: "kka-sk" }, el("b", {}, `${s.kode}. ${s.judul}. `), isi(s.temuan, o.v), i ? ` Keyakinan ${i.keyakinan}; heuristik ${i.heuristik}; hash bukti ${i.bukti[0].slice(0, 16)}.` : " Belum ada indikasi dari data terbuka."), el("p", { class: "kka-butuh" }, el("i", {}, "Data yang perlu dilengkapi: "), s.butuh)]; }),
    p("3. Rekapitulasi variabel usulan pemeriksaan:"),
    tbl(["Jenis pajak", "Pokok uji", "cfm. data terbuka", "cfm. SPT", "Indikasi nilai", "Keyakinan"], barisPotensi(k, o).map((b) => b.slice(0, 6)), "data kka-t"),
    p("Seluruh nilai di atas belum dapat dianggap sebagai pajak yang kurang dibayar. Nilai tersebut perlu diuji dengan dokumen sumber dan keadaan sebenarnya."),
    hh("C. Atensi Pemeriksaan Lainnya"), p(k.kka.atensi),
    h("III. KETERTAGIHAN"), p(k.kka.ketertagihan),
    h("IV. KESIMPULAN DAN USULAN"), hh("A. Kesimpulan"), p(k.kka.kesimpulan), hh("B. Usulan"), p(k.kka.usulan),
    kv([["NPWP", "Data internal"], ["Nama", k.badan_hukum], ["Tahun Pajak", k.kka.tahun], ["Pemeriksaan Grup", k.kka.pemeriksaan_grup], ["Terdapat Potensi Pengujian PKKU", k.kka.pkku], ["Unit Pengusul dan UP2 Tujuan", "Diisi unit pengusul"]]),
    el("div", { class: "kka-ttd" }, ...["Dibuat oleh, Analis I", "Dibuat oleh, Analis II", "Menyetujui, Atasan Langsung", "Mengetahui, Pejabat Administrator"].map((t) => el("div", {}, el("span", {}, t), el("i", {})))),
    el("p", { class: "kka-kaki" }, `Disusun otomatis dari data terbuka pada ${tglPanjang(new Date().toISOString())}. Data on-chain per ${tglPanjang(ARUS.dibuat)}. Setiap indikasi menyimpan hash bukti, nama heuristik, dan tingkat keyakinan.`));
  const kabar = el("span", { class: "bantu", "aria-live": "polite" });
  const aksi = el("div", { class: "tl-aksi" },
    el("button", { class: "tombol kecil", type: "button", onclick: () => window.print() }, "Cetak atau simpan PDF"),
    el("button", { class: "tombol kedua kecil", type: "button", onclick: async () => { try { await navigator.clipboard.writeText(kertas.innerText); kabar.textContent = "Teks KKA disalin."; } catch { kabar.textContent = "Peramban menolak menyalin; blok teksnya secara manual."; } } }, "Salin teks"), kabar);
  return [aksi, kertas];
}

// ---------------------------------------------------------------------------
// Rangka halaman

const PEMBUAT = { profil, jejak, skenario, pembanding, potensi, kka };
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

async function mulai() {
  pasang({ halaman: "tindak" });
  document.querySelectorAll("[data-ikon]").forEach((x) => x.prepend(ikon(x.dataset.ikon, 16)));
  muat.mulai();
  let kasusPinjam, kurs;
  [T, P, ARUS, BUNGA, kasusPinjam, kurs] = await Promise.all([
    ambilJson("data/konfigurasi/tindak-lanjut.json"), ambilJson("data/konfigurasi/pinjaman.json"), ambilJson("data/arus.json"),
    ambilJson("data/pinjaman/bunga.json").catch(() => null), ambilJson("data/pinjaman/kasus.json").catch(() => null), ambilJson("data/harga/kurs.json").catch(() => null)]);
  muat.selesai();
  KURS = kurs?.seri ? Math.round(kurs.seri[Object.keys(kurs.seri).sort().pop()]) : null;
  aturData({ K: P, ARUS, BUNGA, KASUS: kasusPinjam });
  const coba = (f) => { try { return f(); } catch (e) { console.error(e); return null; } };
  coba(kartuKasus); coba(jalur);
  coba(() => tampil(location.hash.slice(1)));
  coba(gambarTabelTetap); coba(gambarKasus); coba(pasangUji);
  const usdt = BUNGA?.seri?.USDT, bl = usdt ? Object.keys(usdt).filter((b) => b !== "terkini").sort() : [];
  const rr = rentangBunga(bl.map((b) => ({ bulan: b, apr_pinjam: usdt[b].apr_pinjam }))).pop();
  coba(() => pasangHitung(rr ? { median: rr.median } : null, KURS));
  let sudah = false;
  const gambar = () => { if (!sudah) { sudah = true; coba(gambarBunga); } };
  $("alat-bunga").addEventListener("toggle", (e) => { if (e.target.open) gambar(); });
  let t; addEventListener("resize", () => { clearTimeout(t); t = setTimeout(() => { const w = document.querySelector("#l-jejak .grafik"); const k = T.kasus.find((c) => c.id === aktif); if (w && k) grafikAliran(w, olah(k).seri, { entitas: k.nama, lawan: k.nama_lawan }); }, 200); });
}

mulai();
