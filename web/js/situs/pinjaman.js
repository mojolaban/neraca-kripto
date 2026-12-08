// Halaman Uji pinjaman afiliasi. Semua ambang, tarif, dan rujukan dibaca dari pinjaman.json;
// arus dari arus.json; bunga dan kasus dari data/pinjaman/ (ditarik workflow dari Ethereum).
import { pasang, ikon, pasangSegmen, pasangUngkap, muat } from "./antarmuka.js";
import { pasangBacaan } from "./bacaan.js";
import { el, svg, rupiah, persen, dolar, bilangan, ambilJson, buatTip, barisTip, sumbu, yakin, tanggal as tglPanjang } from "./umum.js";
import { grafikGaris, namaBulan } from "./tren.js";
import { uji, aliranPasangan, indikasiAgregat, rentangBunga, aprKeApy, potensiKoreksi, bungaTakDipungut, risikoHarga } from "../inti/pinjaman.js";

const $ = (id) => document.getElementById(id);
const pct = (x, d = 1) => persen(x, d).replace(".", ",");
const rp = (x) => {
  const a = Math.abs(x), f = (v) => v.toLocaleString("id-ID", { maximumFractionDigits: 2 });
  return a >= 1e12 ? `Rp${f(x / 1e12)} triliun` : a >= 1e9 ? `Rp${f(x / 1e9)} miliar` : a >= 1e6 ? `Rp${f(x / 1e6)} juta` : `Rp${f(x)}`;
};
const pendek = (h) => (h.length > 22 ? `${h.slice(0, 10)}…${h.slice(-6)}` : h);
const NAMA_H = {
  pencocokan_pencairan: "Pencocokan pencairan", putar_balik_pasca_pencairan: "Putar balik setelah pencairan", kepatuhan_jadwal: "Kepatuhan jadwal",
  sumber_dana_pembayaran: "Sumber dana pembayaran", pelunasan_pokok: "Pelunasan pokok", dana_tak_terdokumentasi: "Dana di luar klaim",
  arus_searah: "Arus searah", putar_balik_bulanan: "Putar balik bulanan", arus_saat_tekanan: "Arus saat pasar tertekan",
};
let K, ARUS, BUNGA, KASUS;

function buktiEl(b) {
  if (/^0x[0-9a-f]{64}$/i.test(b)) return el("a", { class: "pj-hash", href: `https://etherscan.io/tx/${b}`, rel: "noopener", title: b }, pendek(b));
  return el("code", { class: "pj-hash", title: `SHA-256 baris data yang diperiksa: ${b}` }, pendek(b.replace(/^sha256:/, "")));
}

function daftarIndikasi(wadah, daftar, kosong) {
  wadah.replaceChildren();
  if (!daftar.length) { wadah.append(el("li", { class: "pj-kosong" }, kosong)); return; }
  for (const i of daftar) {
    wadah.append(el("li", {},
      el("div", { class: "pj-ind-kepala" }, el("b", {}, NAMA_H[i.heuristik] || i.heuristik), el("span", { class: "pj-unsur-tag" }, `Unsur ${i.unsur}`), yakin(i.keyakinan)),
      el("p", {}, i.uraian),
      el("p", { class: "pj-bukti" }, "Hash bukti: ", ...i.bukti.slice(0, 4).flatMap((b, n) => [n ? ", " : "", buktiEl(b)]), i.bukti.length > 4 ? ` dan ${i.bukti.length - 4} lainnya` : "", el("span", {}, ` · heuristik ${i.heuristik}`))));
  }
}

// ---------------------------------------------------------------------------
// Arus antar-exchange

const sumbuUsd = (v) => (v === 0 ? "0" : v >= 1e9 ? `${(v / 1e9).toLocaleString("id-ID", { maximumFractionDigits: 1 })} mlr` : v >= 1e6 ? `${(v / 1e6).toLocaleString("id-ID", { maximumFractionDigits: 1 })} jt` : `${(v / 1e3).toLocaleString("id-ID", { maximumFractionDigits: 0 })} rb`);
function langkahBulat(x) { const p = 10 ** Math.floor(Math.log10(x)); const m = x / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p; }

function grafikAliran(wadah, seri, nama) {
  wadah.replaceChildren();
  if (!seri.length) { wadah.append(el("p", { class: "pj-kosong" }, "Belum ada transfer berlabel untuk pasangan ini.")); return; }
  // isi bulan kosong agar sumbu waktu jujur
  const bulan = [];
  for (let d = new Date(seri[0].bulan + "-01T00:00:00Z"), akhir = new Date(seri[seri.length - 1].bulan + "-01T00:00:00Z"); d <= akhir; d.setUTCMonth(d.getUTCMonth() + 1)) bulan.push(d.toISOString().slice(0, 7));
  const peta = new Map(seri.map((r) => [r.bulan, r]));
  const W = Math.max(300, wadah.clientWidth || 640), H = W < 520 ? 230 : 280;
  const kiri = 52, kanan = 8, atas = 14, bawah = 28;
  const maksM = Math.max(1, ...seri.map((r) => r.masuk_usd)), maksK = Math.max(0, ...seri.map((r) => r.keluar_usd));
  const langkah = langkahBulat(Math.max(maksM, maksK) / 2.5);
  const puncakM = Math.ceil(maksM / langkah) * langkah, puncakK = Math.ceil(maksK / langkah) * langkah;
  const tinggi = H - atas - bawah, nol = atas + tinggi * (puncakM / (puncakM + puncakK || 1));
  const y = (v) => (v / (puncakM + puncakK)) * tinggi;
  const pita = (W - kiri - kanan) / bulan.length, lebar = Math.max(1.5, Math.min(14, pita - 2));
  const s = svg("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": `Arus bulanan ${nama.entitas} dengan ${nama.lawan}: diterima di atas garis nol, dikirim di bawahnya` });
  for (let v = -puncakK; v <= puncakM + 1e-9; v += langkah) {
    const yy = nol - y(v);
    s.append(svg("line", { class: "kisi-garis", x1: kiri, x2: W - kanan, y1: yy, y2: yy }), svg("text", { x: kiri - 8, y: yy + 4, "text-anchor": "end" }, sumbuUsd(Math.abs(v))));
  }
  const jarakTahun = Math.max(1, Math.ceil(bulan.length / 12 / (W < 520 ? 4 : 9)));
  const g = svg("g");
  bulan.forEach((b, i) => {
    const x = kiri + i * pita + (pita - lebar) / 2, r = peta.get(b);
    if (b.endsWith("-01") && !(Number(b.slice(0, 4)) % jarakTahun)) s.append(svg("text", { x: kiri + i * pita + pita / 2, y: H - 8, "text-anchor": "middle" }, b.slice(0, 4)));
    if (!r) return;
    if (r.masuk_usd > 0) g.append(svg("rect", { x, y: nol - Math.max(1.5, y(r.masuk_usd)), width: lebar, height: Math.max(1.5, y(r.masuk_usd)) - 1, rx: Math.min(2, lebar / 2), fill: "var(--masuk)" }));
    if (r.keluar_usd > 0) g.append(svg("rect", { x, y: nol + 1, width: lebar, height: Math.max(1.5, y(r.keluar_usd)) - 1, rx: Math.min(2, lebar / 2), fill: "var(--keluar)" }));
  });
  const silang = svg("rect", { x: 0, y: atas, width: Math.max(lebar + 4, pita), height: tinggi, fill: "var(--masuk)", opacity: 0 });
  const sasaran = svg("rect", { x: kiri, y: atas, width: W - kiri - kanan, height: tinggi, fill: "transparent", tabindex: 0, "aria-label": "Arahkan kursor atau gunakan tombol panah untuk melihat nilai setiap bulan" });
  s.append(silang, g, svg("line", { x1: kiri, x2: W - kanan, y1: nol, y2: nol, stroke: "var(--tinta-3)", "stroke-width": 1 }), sasaran);
  wadah.append(s);
  const tip = buatTip(wadah);
  let aktif = bulan.length - 1;
  const tampil = (i) => {
    aktif = Math.max(0, Math.min(bulan.length - 1, i));
    const r = peta.get(bulan[aktif]) || { masuk_usd: 0, keluar_usd: 0, n: 0 };
    silang.setAttribute("x", kiri + aktif * pita + (pita - Math.max(lebar + 4, pita)) / 2); silang.setAttribute("opacity", 0.08);
    const skala = wadah.getBoundingClientRect().width / W;
    tip.tampil([el("div", { class: "judul" }, namaBulan(bulan[aktif])), barisTip("var(--masuk)", "Diterima", dolar(r.masuk_usd)), barisTip("var(--keluar)", "Dikirim", dolar(r.keluar_usd)), barisTip("transparent", "Transfer", bilangan(r.n))], (kiri + aktif * pita + pita / 2) * skala, atas * skala + 24);
  };
  const sembunyi = () => { silang.setAttribute("opacity", 0); tip.sembunyi(); };
  sasaran.addEventListener("pointermove", (e) => { const r = s.getBoundingClientRect(); tampil(Math.floor((((e.clientX - r.left) / r.width) * W - kiri) / pita)); });
  sasaran.addEventListener("pointerleave", sembunyi);
  sasaran.addEventListener("focus", () => tampil(aktif));
  sasaran.addEventListener("blur", sembunyi);
  sasaran.addEventListener("keydown", (e) => { if (e.key === "ArrowLeft") { e.preventDefault(); tampil(aktif - 1); } if (e.key === "ArrowRight") { e.preventDefault(); tampil(aktif + 1); } });
}

function hitungPasangan(p) {
  const seri = aliranPasangan(ARUS, p.entitas, p.lawan);
  const nama = { entitas: p.nama_entitas, lawan: p.nama_lawan };
  return { seri, nama, ...indikasiAgregat(seri, { afiliasi: p.afiliasi, mulaiAfiliasi: p.mulai_afiliasi || null, peristiwa: K.peristiwa_tekanan, parameter: K.parameter_agregat, nama }) };
}

function gambarPasangan(p) {
  const h = hitungPasangan(p);
  const semua = h.seri.reduce((a, r) => ({ m: a.m + r.masuk_usd, k: a.k + r.keluar_usd, n: a.n + r.n }), { m: 0, k: 0, n: 0 });
  $("dasar-pasangan").replaceChildren(el("span", { class: "pj-lencana", "data-a": p.afiliasi ? "ya" : "tidak" }, p.afiliasi ? "Terafiliasi" : "Pembanding independen"), " ", p.dasar_afiliasi,
    ...(p.sumber || []).flatMap(([t, u], i) => [i ? ", " : " Sumber: ", el("a", { href: u, rel: "noopener" }, t)]), p.sumber ? "." : "");
  const kartu = (n, v, s) => el("div", {}, el("span", {}, n), el("b", {}, v), el("small", {}, s));
  $("ringkas-pasangan").replaceChildren(
    kartu(`Diterima ${p.nama_entitas} dari ${p.nama_lawan}`, dolar(semua.m), h.seri.length ? `${h.seri[0].bulan} sampai ${h.seri[h.seri.length - 1].bulan}` : "tidak ada data"),
    kartu(`Dikirim ${p.nama_entitas} ke ${p.nama_lawan}`, dolar(semua.k), `${bilangan(semua.n)} transfer berlabel`),
    kartu(p.afiliasi ? "Sejak terafiliasi" : "Bulan dengan arus", p.afiliasi ? dolar(h.ringkas.masuk_usd + h.ringkas.keluar_usd) : bilangan(h.seri.length), p.afiliasi ? `${h.ringkas.bulan} bulan, mulai ${tglPanjang(p.mulai_afiliasi)}` : "dari seluruh periode pantauan"));
  $("skala-aliran").textContent = "US$ per bulan";
  grafikAliran($("grafik-aliran"), h.seri, h.nama);
  daftarIndikasi($("indikasi-aliran"), h.indikasi, p.afiliasi
    ? "Pola bulanan pasangan ini tidak melewati ambang indikasi mana pun."
    : "Pola bulanan pasangan ini tidak melewati ambang indikasi mana pun. Arusnya tampak seperti perpindahan dana nasabah biasa.");
  if (!p.afiliasi && h.indikasi.length) $("indikasi-aliran").prepend(el("li", { class: "pj-kosong" }, "Pasangan ini tidak terafiliasi, jadi pola di bawah bukan indikasi pinjaman. Pola yang sama ternyata muncul juga pada arus nasabah biasa; itulah sebabnya pola bulanan saja tidak cukup dan keyakinannya rendah."));
}

function pasangAliran() {
  const seg = $("seg-pasangan");
  K.pasangan.forEach((p, i) => seg.append(el("button", { type: "button", "data-id": p.id, "aria-pressed": String(i === 0) }, `${p.nama_entitas}–${p.nama_lawan}`)));
  pasangSegmen(seg, (b) => gambarPasangan(K.pasangan.find((p) => p.id === b.dataset.id)));
  gambarPasangan(K.pasangan[0]);
  let t; addEventListener("resize", () => { clearTimeout(t); t = setTimeout(() => gambarPasangan(K.pasangan.find((p) => p.id === seg.querySelector('[aria-pressed="true"]').dataset.id)), 200); });
}

// ---------------------------------------------------------------------------
// Hasil uji klaim (dipakai kasus terbit dan berkas sendiri)

function tabel(kepala, baris, kelas = "data") {
  return el("div", { class: "gulir" }, el("table", { class: kelas },
    el("thead", {}, el("tr", {}, kepala.map((k) => el("th", { class: k.ka ? "ka" : null }, k.t)))),
    el("tbody", {}, baris.map((r) => el("tr", {}, r.map((c, i) => el("td", { class: kepala[i].ka ? "ka" : i === 0 ? "nama" : null }, c)))))));
}

function hasilUji(wadah, data, hasil, label = new Map()) {
  const k = data.klaim, n = (x) => x.toLocaleString("id-ID", { maximumFractionDigits: 4 });
  const siapa = (a) => label.get(a) || pendek(a);
  const semua = [...hasil.masuk.map((t) => ({ ...t, arah: "Pemberi pinjaman ke peminjam" })), ...hasil.keluar.map((t) => ({ ...t, arah: "Peminjam ke pemberi pinjaman" }))].sort((a, b) => a.waktu.localeCompare(b.waktu));
  wadah.replaceChildren(
    el("h3", { class: "pj-sub" }, "Transfer yang diperiksa"),
    semua.length ? tabel([{ t: "Waktu (UTC)" }, { t: "Arah" }, { t: "Dari" }, { t: "Ke" }, { t: `Jumlah (${k.aset})`, ka: 1 }, { t: "Transaksi" }],
      semua.map((t) => [t.waktu.slice(0, 16).replace("T", " "), t.arah, siapa(t.dari), siapa(t.ke), n(t.jumlah), buktiEl(t.tx)]))
      : el("p", { class: "pj-kosong" }, "Tidak ada transfer antara wallet kedua pihak pada aset ini."),
    el("h3", { class: "pj-sub" }, "Jadwal menurut klaim dan kenyataannya"),
    tabel([{ t: "Angsuran" }, { t: "Jatuh tempo" }, { t: `Jumlah (${k.aset})`, ka: 1 }, { t: "Terbayar", ka: 1 }, { t: "Tanggal lunas" }, { t: "Status" }],
      hasil.jadwal.map((a) => [`${a.ke}. ${a.jenis === "pokok" ? "Pokok" : "Bunga"}`, a.jatuh, n(a.jumlah), n(a.terbayar), a.tanggal_lunas || "–", el("span", { class: "pj-status", "data-s": a.status.split(" ")[0] }, a.status + (a.sumber_dana ? `, ${a.sumber_dana}` : ""))])),
    el("h3", { class: "pj-sub" }, "Indikasi per unsur"));
  const ol = el("ol", { class: "pj-indikasi" });
  daftarIndikasi(ol, hasil.indikasi, "Tidak ada indikasi.");
  wadah.append(ol);
}

function gambarKasus() {
  const C = K.kasus;
  $("ringkas-kasus").replaceChildren(C.ringkas, ...C.sumber.flatMap(([t, u], i) => [i ? ", " : " Sumber: ", el("a", { href: u, rel: "noopener" }, t)]), ".");
  const k = C.klaim, dl = $("klaim-kasus");
  const butir = (a, b) => dl.append(el("div", {}, el("dt", {}, a), el("dd", {}, b)));
  butir("Klaim yang diuji", C.judul);
  butir("Pokok", `${bilangan(k.pokok)} ${k.aset}`);
  butir("Bunga", k.bunga_per_tahun ? pct(k.bunga_per_tahun) : "Tanpa bunga");
  butir("Pencairan", tglPanjang(k.tanggal_cair));
  butir("Jatuh tempo", tglPanjang(k.jatuh_tempo));
  const isi = $("isi-kasus");
  if (!KASUS) {
    isi.append(el("p", { class: "pj-kosong" }, "Transfer kasus ini belum ditarik. Datanya diambil dari Ethereum oleh workflow situs."));
    return;
  }
  if (!KASUS.transfer.length) {
    const d = KASUS.diperiksa;
    isi.append(el("p", { class: "pj-kosong" }, `Penarikan ${tglPanjang(KASUS.dibuat)} tidak menemukan transfer sebesar ${bilangan(C.nilai_minimum)} ${C.aset} atau lebih antara wallet berlabel Bitget dan wallet berlabel Bybit pada ${tglPanjang(C.jendela.mulai)} sampai ${tglPanjang(C.jendela.akhir)}${d ? ` (${bilangan(d.transfer_di_atas_ambang)} transfer besar pada ${d.alamat_ditelusuri} wallet Bitget yang ditelusuri, semuanya perpindahan antar-wallet Bitget sendiri)` : ""}. Registri label terbuka belum memuat wallet yang dipakai kedua exchange untuk pinjaman ini, sehingga mesin memberi indikasi di bawah.`));
    const kosong = uji({ klaim: KASUS.klaim, atribusi: [], transfer: [], tanggal_uji: C.jendela.akhir }, K.parameter_uji);
    const ol = el("ol", { class: "pj-indikasi" });
    daftarIndikasi(ol, kosong.indikasi.filter((i) => i.heuristik === "pencocokan_pencairan"), "");
    isi.append(el("h3", { class: "pj-sub" }, "Indikasi"), ol, el("p", { class: "bantu pj-kaki" }, "Hasil ini memperlihatkan batas atribusi. Pinjaman yang diumumkan terbuka pun tidak bisa diuji sebelum wallet kedua pihak dikenali. Dalam pemeriksaan, wallet itu diminta langsung kepada wajib pajak atau diperoleh dari OJK, lalu dicatat dalam register atribusi."));
    return;
  }
  const label = new Map(KASUS.atribusi.map((a) => [a.alamat, a.label || a.entitas]));
  const data = { klaim: KASUS.klaim, atribusi: KASUS.atribusi, transfer: KASUS.transfer, tanggal_uji: C.jendela.akhir };
  const h = uji(data, K.parameter_uji);
  hasilUji(isi, data, h, label);
  isi.append(el("p", { class: "bantu pj-kaki" }, `${C.catatan_klaim} Jendela putar balik untuk kasus ini ${h.jendela_putar_balik_hari} hari karena tenornya pendek. Wallet kedua pihak berlabel publik (${[...new Set(KASUS.atribusi.map((a) => a.sumber))].join(", ")}) dengan tingkat atribusi "mungkin". Data ditarik ${tglPanjang(KASUS.dibuat)}.`));
}

// ---------------------------------------------------------------------------
// Bunga

const WARNA_ASET = { USDT: "var(--lokal)", USDC: "var(--masuk)" };

function gambarBunga() {
  const B = K.bunga;
  $("catatan-bunga").textContent = B.catatan;
  const acuan = (judul) => el("ul", { class: "pj-acuan" }, B.acuan_terbit.map((a) => el("li", {}, el("b", {}, pct(a.nilai, 2)), " ", a.nama, " (", el("a", { href: a.sumber[1], rel: "noopener" }, a.sumber[0]), `, per ${tglPanjang(a.per)})`)));
  const simbol = B.aset.map((a) => a.simbol).filter((s) => BUNGA?.seri?.[s] && Object.keys(BUNGA.seri[s]).some((k) => k !== "terkini"));
  if (!simbol.length) {
    $("grafik-bunga").replaceWith(el("p", { class: "pj-kosong" }, "Deret bunga dari log Aave belum tersedia. Datanya ditarik dari Ethereum oleh workflow situs dan akan tampil setelah penarikan berikutnya selesai. Sementara itu, angka terbit berikut bisa dipakai sebagai acuan."), acuan());
    $("tabel-bunga").remove(); $("legenda-bunga").remove();
    $("kaki-bunga").textContent = `Sumber deret: ${B.protokol}.`;
    return null;
  }
  const bulan = [...new Set(simbol.flatMap((s) => Object.keys(BUNGA.seri[s]).filter((k) => k !== "terkini")))].sort();
  const seri = simbol.map((s) => ({ nama: `Pinjam ${s}`, warna: WARNA_ASET[s] || "var(--banding)", nilai: bulan.map((b) => BUNGA.seri[s][b]?.apr_pinjam ?? null) }));
  $("legenda-bunga").replaceChildren(...seri.map((s) => el("span", {}, el("i", { class: "garis-l", style: `background:${s.warna}` }), s.nama)), el("span", { class: "kanan" }, "APR variabel, awal bulan"));
  const gambar = () => grafikGaris($("grafik-bunga"), { bulan, seri, maks: Math.ceil(Math.max(...seri.flatMap((x) => x.nilai).filter((v) => v != null)) * 50) / 50, format: (v) => pct(v, v < 0.1 ? 1 : 0), aria: "Bunga pinjam variabel USDT dan USDC di Aave v3 Ethereum per awal bulan" });
  gambar();
  let t; addEventListener("resize", () => { clearTimeout(t); t = setTimeout(gambar, 200); });
  const utama = simbol[0];
  const r = rentangBunga(bulan.map((b) => ({ bulan: b, apr_pinjam: BUNGA.seri[utama][b]?.apr_pinjam })));
  $("tabel-bunga").replaceChildren(
    el("caption", {}, `Rentang bunga pinjam ${utama} per tahun, dari titik awal bulan`),
    el("thead", {}, el("tr", {}, ["Tahun", "Titik", "Kuartil 1", "Median", "Kuartil 3", "Terendah", "Tertinggi"].map((t, i) => el("th", { class: i ? "ka" : null }, t)))),
    el("tbody", {}, r.map((x) => el("tr", {}, el("td", { class: "nama" }, x.tahun), ...[x.n, pct(x.q1, 2), pct(x.median, 2), pct(x.q3, 2), pct(x.min, 2), pct(x.maks, 2)].map((v) => el("td", { class: "ka" }, String(v)))))));
  const kini = BUNGA.seri[utama].terkini;
  $("kaki-bunga").replaceChildren(`Sumber: ${BUNGA.sumber}. Diperbarui ${tglPanjang(BUNGA.dibuat)}. Setiap titik adalah bunga sesaat pada awal bulan, sehingga lonjakan singkat bisa ikut terekam; median dan kuartil lebih tahan terhadap lonjakan itu.`, kini ? ` Bunga terkini ${utama}: APR ${pct(kini.apr_pinjam, 2)}, setara APY ${pct(aprKeApy(kini.apr_pinjam), 2)} (blok ${bilangan(kini.blok)}).` : "");
  const akhir = r[r.length - 1];
  return { median: akhir.median, q1: akhir.q1, q3: akhir.q3, tahun: akhir.tahun, kini: kini?.apr_pinjam ?? null, simbol: utama };
}

// ---------------------------------------------------------------------------
// Matriks, tangga bukti, atribusi

const NAMA_UJI = { penuh: "Penuh", sebagian: "Sebagian", tidak: "Tidak" };
function gambarTabelTetap() {
  $("tabel-unsur").replaceChildren(
    el("thead", {}, el("tr", {}, ["No.", "Unsur", "Jejak on-chain", "Data penguji publik", "Dokumen pasangannya"].map((t) => el("th", {}, t)))),
    el("tbody", {}, K.unsur.map(([no, nama, u, data, dok]) => el("tr", {}, el("td", {}, String(no)), el("td", { class: "nama" }, nama), el("td", {}, el("span", { class: "pj-uji", "data-u": u }, NAMA_UJI[u])), el("td", {}, data), el("td", {}, dok)))));
  const hit = (u) => K.unsur.filter((x) => x[2] === u).length;
  $("simpul-unsur").textContent = `Dari dua belas unsur, ${hit("penuh")} dapat diuji penuh, ${hit("sebagian")} dapat diuji sebagian, dan ${hit("tidak")} tidak meninggalkan jejak on-chain. Artinya data publik melengkapi dokumen, bukan menggantikannya. Daya uji terkuat muncul setelah pencairan: pembayaran bunga, pelunasan pokok, dan sikap grup saat peminjam gagal bayar baru terlihat seiring waktu, sehingga pemeriksaan atas tahun pajak yang sudah lewat justru paling diuntungkan.`;
  const isi = (id, kepala, baris) => $(id).replaceChildren(el("thead", {}, el("tr", {}, kepala.map((t) => el("th", {}, t)))), el("tbody", {}, baris.map((r) => el("tr", {}, r.map((c, i) => el("td", { class: i ? null : "nama" }, c))))));
  isi("tabel-bukti", ["Tingkat", "Fungsi", "Syarat minimum"], K.tangga_bukti);
  isi("tabel-atribusi", ["Tingkat", "Dasar", "Perlakuan"], K.tingkat_atribusi);
}

// ---------------------------------------------------------------------------
// Kalkulator

const ISIAN = {
  pinjaman: [["pokok_usd", "Pokok pinjaman (US$)", 1], ["bunga_dibebankan", "Bunga yang dibebankan (% setahun)", 100], ["bunga_wajar", "Bunga wajar (% setahun)", 100], ["porsi_kembali", "Porsi pokok yang kembali ke grup (%)", 100], ["kurs", "Kurs (Rp per US$)", 1]],
  tanpa_bunga: [["jumlah_aset", "Jumlah aset yang dipinjamkan", 1], ["harga_usd", "Harga aset (US$)", 1], ["imbal_wajar", "Imbal hasil wajar (% setahun)", 100], ["kurs", "Kurs (Rp per US$)", 1]],
  risiko_harga: [["jumlah_aset", "Jumlah aset yang dipinjam", 1], ["harga_cair_usd", "Harga saat pencairan (US$)", 1], ["harga_lunas_usd", "Harga saat pelunasan (US$)", 1], ["kurs", "Kurs (Rp per US$)", 1]],
};

function pasangHitung(acuanBunga, kursKini) {
  const T = K.tarif, form = $("form-hitung"), seg = $("seg-ilustrasi");
  const pilihan = [...K.ilustrasi];
  if (acuanBunga) pilihan.unshift({ id: "pasar", nama: "Bunga wajar dari Aave", jenis: "pinjaman", pokok_usd: 20000000, bunga_dibebankan: 0.12, bunga_wajar: Math.round(acuanBunga.median * 1e4) / 1e4, porsi_kembali: 0, kurs: kursKini || K.ilustrasi[0].kurs, sorot: "selisih" });
  let aktif = pilihan[0];
  const baca = () => Object.fromEntries(ISIAN[aktif.jenis].map(([k, , kali]) => [k, Number(String(form.elements[k].value).replace(/\./g, "").replace(",", ".")) / kali]));
  const hitung = () => {
    const v = baca(), hasil = $("hasil-hitung");
    const kartu = (nama, a, b, sorot) => el("div", { class: sorot ? "sorot" : null }, el("span", {}, nama), el("b", {}, a), el("small", {}, b));
    try {
      if (aktif.jenis === "pinjaman") {
        const h = potensiKoreksi({ ...v, tarif_badan: T.pph_badan.tarif, tarif_pph26_bunga: T.pph26_bunga.tarif, tarif_pph26_dividen: T.pph26_dividen.tarif });
        hasil.replaceChildren(...h.skenario.map((s) => kartu(s.nama, rp(s.koreksi_rp), `Indikasi PPh Badan ${rp(s.pph_badan_rp)}`, s.id === aktif.sorot)));
        $("kaki-hitung").textContent = `Beban bunga setahun ${rp(h.beban_bunga_rp)}; PPh Pasal 26 atas bunga itu ${rp(h.pph26_bunga_rp)}. Tarif PPh Badan ${pct(T.pph_badan.tarif, 0)} (${T.pph_badan.dasar}); PPh Pasal 26 ${pct(T.pph26_bunga.tarif, 0)} (${T.pph26_bunga.dasar}). Pada entitas yang merugi, koreksi mengurangi saldo kerugian fiskal dan pajaknya baru terasa ketika entitas berlaba.`;
      } else if (aktif.jenis === "tanpa_bunga") {
        const h = bungaTakDipungut({ ...v, tarif_badan: T.pph_badan.tarif });
        hasil.replaceChildren(kartu("Penghasilan bunga yang semestinya diakui", rp(h.penghasilan_rp), `Indikasi PPh Badan ${rp(h.pph_badan_rp)}`, true));
        $("kaki-hitung").textContent = "Arah risikonya terbalik: entitas Indonesia yang meminjamkan aset kepada grup tanpa imbalan. Bila aset itu berasal dari wallet gabungan nasabah, persoalannya juga menyentuh kewajiban penyimpanan menurut POJK 27/2024.";
      } else {
        const h = risikoHarga({ ...v, tarif_badan: T.pph_badan.tarif });
        hasil.replaceChildren(kartu("Selisih nilai antara pencairan dan pelunasan", rp(h.selisih_rp), `Bila dibebankan, PPh Badan berkurang sampai ${rp(h.pph_badan_rp)}`, true));
        $("kaki-hitung").textContent = "Pada pinjaman berdenominasi kripto, kenaikan harga memindahkan nilai ke pemberi pinjaman tanpa melewati pos bunga. Siapa yang secara ekonomis menanggung risiko harga bisa lebih menentukan daripada tingkat bunga.";
      }
    } catch (e) { hasil.replaceChildren(el("p", { class: "pj-kosong" }, e.message)); }
  };
  const isi = () => {
    form.replaceChildren(...ISIAN[aktif.jenis].map(([k, label, kali]) => el("label", {}, el("span", {}, label),
      el("input", { name: k, inputmode: "decimal", value: (Math.round(aktif[k] * kali * 1e6) / 1e6).toLocaleString("id-ID", { maximumFractionDigits: 4 }) }))));
    hitung();
  };
  pilihan.forEach((p, i) => seg.append(el("button", { type: "button", "data-id": p.id, "aria-pressed": String(i === 0) }, p.nama)));
  pasangSegmen(seg, (b) => { aktif = pilihan.find((p) => p.id === b.dataset.id); isi(); });
  form.addEventListener("input", hitung);
  form.addEventListener("submit", (e) => e.preventDefault());
  isi();
}

// ---------------------------------------------------------------------------
// Uji berkas sendiri

function pasangUji() {
  const jalankan = (data, nama) => {
    try {
      const h = uji(data, K.parameter_uji);
      $("kabar-uji").textContent = `${nama}: ${h.jumlah_transfer.total} transfer dibaca, ${h.jumlah_transfer.masuk + h.jumlah_transfer.keluar} di antaranya antara wallet kedua pihak. Seluruh hasil adalah indikasi.`;
      hasilUji($("hasil-uji"), data, h);
    } catch (e) {
      $("hasil-uji").replaceChildren();
      $("kabar-uji").textContent = `Berkas tidak bisa diuji: ${e.message} Periksa susunannya dengan berkas format yang bisa diunduh.`;
    }
  };
  $("berkas-uji").addEventListener("change", async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    try { jalankan(JSON.parse(await f.text()), f.name); } catch { $("kabar-uji").textContent = "Berkas bukan JSON yang sah."; }
  });
  $("muat-sintetis").addEventListener("click", async () => jalankan(await ambilJson("data/konfigurasi/pinjaman-contoh.json"), "Contoh sintetis"));
}

async function mulai() {
  pasang({ halaman: "pinjaman" });
  document.querySelectorAll("[data-ikon]").forEach((x) => x.prepend(ikon(x.dataset.ikon, 16)));
  pasangBacaan();
  muat.mulai();
  let kurs;
  [K, ARUS, BUNGA, KASUS, kurs] = await Promise.all([
    ambilJson("data/konfigurasi/pinjaman.json"),
    ambilJson("data/arus.json").catch(() => null),
    ambilJson("data/pinjaman/bunga.json").catch(() => null),
    ambilJson("data/pinjaman/kasus.json").catch(() => null),
    ambilJson("data/harga/kurs.json").catch(() => null)]);
  muat.selesai();
  const lapor = (f) => { try { return f(); } catch (e) { console.error(e); return null; } };
  lapor(gambarTabelTetap);
  if (ARUS) lapor(pasangAliran); else $("grafik-aliran").append(el("p", { class: "pj-kosong" }, "Data arus belum tersedia."));
  lapor(gambarKasus);
  const acuan = lapor(gambarBunga);
  const kursKini = kurs?.seri ? Math.round(kurs.seri[Object.keys(kurs.seri).sort().pop()]) : null;
  lapor(() => pasangHitung(acuan, kursKini));
  lapor(pasangUji);
  // angka pembuka
  const set = (k, v) => { const e = document.querySelector(`#angka-gagasan [data-k="${k}"]`); if (e) e.textContent = v; };
  if (ARUS) {
    const semua = K.pasangan.map((p) => aliranPasangan(ARUS, p.entitas, p.lawan)).flat();
    set("arus", dolar(semua.reduce((s, r) => s + r.masuk_usd + r.keluar_usd, 0)));
    set("arus-sub", `${K.pasangan.length} pasangan, dua arah, sejak ${semua.map((r) => r.bulan).sort()[0].slice(0, 4)}`);
  }
  if (acuan) { set("bunga", pct(acuan.kini ?? acuan.median, 1)); set("bunga-sub", acuan.kini != null ? `APR terkini; median ${acuan.tahun} ${pct(acuan.median, 1)}` : `median ${acuan.tahun}, dari log on-chain`); }
  else { const a = K.bunga.acuan_terbit[0]; set("bunga", pct(a.nilai, 1)); set("bunga-sub", `rata-rata 30 hari menurut ${a.sumber[0]}`); }
  const ada = K.unsur.filter((u) => u[2] !== "tidak").length;
  set("unsur", `${ada} dari ${K.unsur.length}`); set("unsur-sub", "satu teruji penuh, sisanya sebagian");
  pasangUngkap();
}

mulai();
