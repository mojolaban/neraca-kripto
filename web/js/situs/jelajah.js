// Halaman Jelajah: menerapkan label dan heuristik pipeline pada satu alamat, di peramban.
// Kunci API hanya hidup di variabel memori; tidak ditulis ke penyimpanan apa pun.
import { etherscan, trongrid, mempool, buatPembatas, klienBlockscout, klienEvm } from "../inti/sumber.js";
import { riwayatPihak } from "../inti/riwayat.js";
import { indeks } from "../inti/label.js";
import { buatPenilai } from "../inti/nilai.js";
import { buatKlasifikasi } from "../inti/agregat.js";
import { peluangIndonesia, zonaTerbaik, histogramJam, ACUAN_BAWAAN } from "../inti/zona.js";
import { normal } from "../inti/kode.js";
import { dolar, bilangan, persen, el, svg, yakin, ambilJson, buatTip, barisTip } from "./umum.js";
import { pasang, ikon, roti, pasangUngkap } from "./antarmuka.js";
import { verifikasiSilang } from "./verifikasi.js";

const $ = (id) => document.getElementById(id);
const EVM = ["ethereum", "polygon", "arbitrum", "base", "optimism"];
// chain yang dibaca lewat Blockscout publik tidak memerlukan API key
const TANPA_KUNCI = new Set(["base", "optimism"]);
const HALAMAN = 2;
let data = null;

async function muatData(kabar) {
  if (data) return data;
  kabar("Memuat registri label dan konfigurasi…");
  const [aset, entitas, parameter, label, harga, kurs, acuan] = await Promise.all([
    ambilJson("data/konfigurasi/aset.json"),
    ambilJson("data/konfigurasi/entitas.json"),
    ambilJson("data/konfigurasi/parameter.json"),
    ambilJson("data/label/alamat.json"),
    ambilJson("data/harga/harga.json").catch(() => ({ seri: {} })),
    ambilJson("data/harga/kurs.json").catch(() => ({ seri: {} })),
    ambilJson("data/sampel/acuan.json").catch(() => null),
  ]);
  const cari = indeks(label.label);
  data = {
    aset, entitas, parameter, cari, hargaAda: Object.keys(harga.seri || {}).length > 0,
    kelas: buatKlasifikasi(entitas, cari),
    nilai: buatPenilai({ aset, harga: harga.seri || {}, kurs: kurs.seri || {} }),
    acuan: acuan?.kurva || ACUAN_BAWAAN,
  };
  return data;
}

const rantaiTerpilih = () => document.querySelector('input[name="rantai"]:checked').value;
const POLA = { evm: /^0x[0-9a-fA-F]{40}$/, tron: /^T[1-9A-HJ-NP-Za-km-z]{33}$/, bitcoin: /^(bc1[02-9ac-hj-np-z]{11,71}|[13][1-9A-HJ-NP-Za-km-z]{25,34})$/ };
const CONTOH = { evm: "0x…", tron: "T…", bitcoin: "bc1… atau 1… atau 3…" };
function periksaAlamat() {
  const r = rantaiTerpilih(), v = $("alamat").value.trim();
  const jenis = EVM.includes(r) ? "evm" : r;
  const ok = !v || POLA[jenis].test(v);
  $("alamat").setAttribute("aria-invalid", String(!ok));
  $("pesan-alamat").textContent = ok ? "" : `Format alamat ${r === "tron" ? "TRON" : r === "bitcoin" ? "Bitcoin" : "EVM"} tidak dikenali.`;
  return ok && !!v;
}
function langkah(i, s) { const li = $("langkah").children[i]; li.dataset.s = s; }
function aturKunci() {
  const r = rantaiTerpilih();
  $("alamat").placeholder = CONTOH[EVM.includes(r) ? "evm" : r];
  $("label-kunci").hidden = r === "bitcoin" || TANPA_KUNCI.has(r);
  $("nama-kunci").textContent = r === "tron" ? "TronGrid, opsional" : "Etherscan";
  $("kunci").required = EVM.includes(r) && !TANPA_KUNCI.has(r);
}

function namaPihak(k) {
  if (k.kelas === "id" || k.kelas === "asing") return k.entitas.nama;
  if (k.kelas === "protokol") return `Protokol ${k.label.protokol}`;
  return "Tanpa label";
}

async function telusuri(ev) {
  ev.preventDefault();
  if (!periksaAlamat()) { $("alamat").focus(); if (!$("alamat").value.trim()) $("pesan-alamat").textContent = "Masukkan alamat wallet yang ingin diperiksa."; return; }
  const rantai = rantaiTerpilih();
  if (EVM.includes(rantai) && !TANPA_KUNCI.has(rantai) && !$("kunci").value.trim()) { $("kunci").focus(); $("kunci").setAttribute("aria-invalid", "true"); return; }
  $("kunci").removeAttribute("aria-invalid");
  const alamat = normal($("alamat").value);
  const kunci = $("kunci").value.trim();
  const kabar = (t) => ($("kemajuan").textContent = t);
  $("tombol-cari").disabled = true;
  $("langkah").hidden = false;
  [0, 1, 2].forEach((i) => langkah(i, "tunggu"));
  let tahap = 0;
  try {
    langkah(0, "jalan");
    const d = await muatData(kabar);
    langkah(0, "selesai"); tahap = 1; langkah(1, "jalan");
    const klien = {
      es: EVM.includes(rantai) ? klienEvm({ es: kunci ? etherscan({ kunci, pembatas: buatPembatas({ qps: 2.5, nama: "etherscan" }) }) : null, bs: klienBlockscout({ aset: d.aset, pembatas: buatPembatas({ qps: 2, nama: "blockscout" }) }), aset: d.aset }) : null,
      tg: trongrid({ kunci: kunci || undefined, pembatas: buatPembatas({ qps: 4, nama: "trongrid" }) }),
      mp: mempool({ pembatas: buatPembatas({ qps: 1, nama: "mempool" }) }),
    };
    kabar("Mengambil riwayat transaksi…");
    const transfer = await riwayatPihak({ rantai, alamat, aset: d.aset, klien, halaman: HALAMAN, kabar: (n) => kabar(`Mengambil riwayat transaksi (${bilangan(n)} transfer terbaca)`) });
    langkah(1, "selesai"); tahap = 2; langkah(2, "jalan");
    tampilkan(rantai, alamat, transfer, d);
    $("verif-wadah").replaceChildren(verifikasiSilang({ rantai, alamat, kunci, transfer, labelSendiri: d.cari(rantai, alamat) }));
    langkah(2, "selesai");
    $("hasil").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    kabar(`Selesai. ${bilangan(transfer.length)} transfer terbaca (paling banyak ${HALAMAN} halaman untuk tiap jenis transaksi).`);
  } catch (e) {
    langkah(tahap, "gagal");
    kabar(`Pemeriksaan gagal (${e.message}). Periksa lagi alamat, chain, dan API key-nya. Kalau browser memblokir permintaan, coba dari jaringan lain.`);
  } finally {
    $("tombol-cari").disabled = false;
  }
}

function tampilkan(rantai, alamat, transfer, d) {
  document.getElementById("pengukur")?.remove();
  const labelSendiri = d.cari(rantai, alamat);
  const per = new Map();
  let masuk = 0, keluar = 0, takBernilai = 0;
  const stempelKeluar = [];
  const tujuan = new Map();
  for (const t of transfer) {
    const keluarIni = normal(t.dari) === alamat;
    const lawan = keluarIni ? t.ke : t.dari;
    const k = d.kelas(rantai, lawan);
    const v = d.nilai(t);
    if (keluarIni) stempelKeluar.push(t.waktu);
    if (!v) { takBernilai++; continue; }
    const kunciP = k.kunci;
    const o = per.get(kunciP) || { k, masuk: 0, keluar: 0, n: 0 };
    o[keluarIni ? "keluar" : "masuk"] += v.usd; o.n++;
    per.set(kunciP, o);
    if (keluarIni) { keluar += v.usd; const x = tujuan.get(kunciP) || { k, nilai: 0, n: 0 }; x.nilai += v.usd; x.n++; tujuan.set(kunciP, x); }
    else masuk += v.usd;
  }

  $("hasil").hidden = false;
  $("pratinjau")?.setAttribute("hidden", "");
  $("judul-hasil").textContent = labelSendiri?.entitas || labelSendiri?.protokol ? `Alamat berlabel: ${labelSendiri.nama}` : "Alamat tanpa label";
  $("ringkas-hasil").replaceChildren(el("button", { class: "salin", type: "button", title: "Salin alamat", onclick: () => navigator.clipboard?.writeText(alamat).then(() => roti("Alamat berhasil disalin")) }, alamat, ikon("salin", 14)));
  const waktu = transfer.map((t) => t.waktu).filter(Boolean).sort((a, b) => a - b);
  const tgl = (s) => new Date(s * 1000).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
  const fakta = [
    ["Transfer terbaca", bilangan(transfer.length)],
    ["Rentang waktu", waktu.length ? `${tgl(waktu[0])} sampai ${tgl(waktu[waktu.length - 1])}` : "–"],
    ["Nilai masuk", dolar(masuk)],
    ["Nilai keluar", dolar(keluar)],
    ["Transfer tanpa data harga", `${bilangan(takBernilai)}${d.hargaAda ? "" : " (data harga belum tersedia sehingga hanya stablecoin yang dinilai)"}`],
  ];
  if (labelSendiri) fakta.push(["Sumber label", `${labelSendiri.sumber} (keyakinan ${labelSendiri.keyakinan})`]);
  $("fakta-hasil").replaceChildren(...fakta.map(([k, v]) => el("div", {}, el("dt", {}, k), el("dd", { style: String(v).length > 18 ? "font-size:15px;font-weight:650" : null }, v))));

  // indikasi peran
  const dominan = [...tujuan.values()].sort((a, b) => b.nilai - a.nilai)[0];
  const porsi = dominan && keluar > 0 ? dominan.nilai / keluar : 0;
  const ambang = d.parameter.ambang.porsi_terusan;
  const kotak = $("peran");
  if (dominan && dominan.k.kelas !== "tak-berlabel" && porsi >= ambang && dominan.n >= d.parameter.ambang.min_transfer_terusan) {
    const jenis = dominan.k.kelas === "id" ? "exchange lokal" : dominan.k.kelas === "asing" ? `exchange luar negeri (${dominan.k.entitas.yurisdiksi})` : "protokol";
    kotak.replaceChildren(el("div", { class: "peran-kartu" }, el("span", { class: "ikon-peran" }, ikon("target", 24)), el("div", {},
      el("h4", {}, `Indikasi deposit address ${namaPihak(dominan.k)}`),
      el("p", {}, `Sebanyak ${persen(porsi)} nilai keluar diteruskan ke ${jenis} melalui ${bilangan(dominan.n)} transfer. Kemungkinan besar pemilik alamat ini nasabah exchange tersebut.`),
      yakin(porsi >= 0.95 && dominan.n >= 5 ? "sedang" : "rendah"))));
  } else {
    kotak.replaceChildren(el("div", { class: "peran-kartu netral" }, el("span", { class: "ikon-peran" }, ikon("dompet", 24)), el("div", {},
      el("h4", {}, "Tidak menunjukkan pola deposit address"),
      el("p", {}, dominan ? `Tujuan terbesar hanya menerima ${persen(porsi)} nilai keluar, masih di bawah ambang ${persen(ambang)}.` : "Tidak ada transfer keluar yang memiliki nilai."))));
  }

  // zona waktu
  const pz = peluangIndonesia(stempelKeluar, 0.5, d.parameter.zona, d.acuan);
  const zona = [...new Set([...Object.keys(d.parameter.zona.w_id), ...Object.keys(d.parameter.zona.w_lain)])];
  const terbaik = stempelKeluar.length >= 8 ? zonaTerbaik(stempelKeluar, zona, d.acuan) : null;
  $("ket-zona").textContent = pz.dipakai
    ? `Berdasarkan ${bilangan(pz.n)} transaksi keluar, zona waktu yang paling sesuai adalah UTC${Number(terbaik) >= 0 ? "+" : ""}${terbaik}. Dengan peluang awal 50%, pola jam transaksinya menghasilkan peluang ${persen(pz.p)} bahwa pemiliknya berada di zona waktu Indonesia (likelihood ratio ${pz.rasio.toFixed(2)}). Zona UTC+7 dan UTC+8 juga mencakup negara tetangga, jadi hasil ini hanya indikasi dan bukan bukti domisili.`
    : `Baru ada ${bilangan(pz.n)} transaksi keluar. Inferensi zona waktu butuh sedikitnya ${d.parameter.zona.min_stempel} transaksi.`;
  gambarJam(histogramJam(stempelKeluar));
  if (pz.dipakai) {
    const r = 26, kel = 2 * Math.PI * r;
    const isi = svg("circle", { class: "isi-c", cx: 32, cy: 32, r, "stroke-dasharray": kel, "stroke-dashoffset": kel, transform: "rotate(-90 32 32)" });
    $("ket-zona").after(el("div", { class: "pengukur", id: "pengukur" }, svg("svg", { class: "cincin", viewBox: "0 0 64 64", "aria-hidden": "true" }, svg("circle", { class: "jalur-c", cx: 32, cy: 32, r }), isi),
      el("div", {}, el("b", {}, persen(pz.p)), el("div", { class: "redup", style: "font-size:13px" }, "indikasi peluang berada di zona waktu Indonesia (peluang awal 50%)"))));
    requestAnimationFrame(() => requestAnimationFrame(() => isi.setAttribute("stroke-dashoffset", kel * (1 - pz.p))));
  }

  // tabel counterparty
  const baris = [...per.values()].sort((a, b) => b.masuk + b.keluar - a.masuk - a.keluar).slice(0, 25);
  const JENIS = { id: "Exchange lokal", asing: "Exchange luar negeri", protokol: "Protokol", "tak-berlabel": "Tanpa label", lain: "Lainnya" };
  $("tabel-pihak").replaceChildren(
    el("thead", {}, el("tr", {}, el("th", {}, "Counterparty"), el("th", {}, "Jenis"), el("th", {}, "Yurisdiksi"), el("th", { class: "ka" }, "Masuk"), el("th", { class: "ka" }, "Keluar"), el("th", { class: "ka" }, "Transfer"))),
    el("tbody", {}, baris.map((o) => el("tr", {},
      el("td", { class: "nama" }, namaPihak(o.k)),
      el("td", {}, el("span", { class: "lencana", "data-s": o.k.kelas }, JENIS[o.k.kelas] || o.k.kelas)),
      el("td", {}, o.k.entitas?.yurisdiksi || "–"),
      el("td", { class: "ka" }, dolar(o.masuk)), el("td", { class: "ka" }, dolar(o.keluar)), el("td", { class: "ka" }, bilangan(o.n))))),
  );
}

/** Histogram 24 jam dalam WIB; satu seri, tanpa legenda. */
function gambarJam(hist) {
  const wadah = $("grafik-jam");
  wadah.replaceChildren();
  const wib = Array.from({ length: 24 }, (_, h) => hist[(h - 7 + 24) % 24]);
  const W = 520, H = 180, kiri = 28, bawah = 22, atas = 8;
  const maks = Math.max(1, ...wib);
  const pita = (W - kiri) / 24, lebar = Math.min(14, pita - 2);
  const s = svg("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "Jumlah transaksi keluar per jam WIB" });
  const tip = buatTip(wadah);
  for (const v of [Math.round(maks / 2), maks]) {
    const y = H - bawah - (v / maks) * (H - bawah - atas);
    s.append(svg("line", { class: "kisi-garis", x1: kiri, x2: W, y1: y, y2: y }), svg("text", { x: kiri - 6, y: y + 4, "text-anchor": "end" }, v));
  }
  wib.forEach((n, h) => {
    const x = kiri + pita * h + (pita - lebar) / 2;
    const tinggi = (n / maks) * (H - bawah - atas);
    const g = svg("g", { class: "kolom", tabindex: 0, "aria-label": `Pukul ${h}: ${n} transaksi` });
    g.append(svg("rect", { class: "target", x: kiri + pita * h, y: atas, width: pita, height: H - bawah - atas }));
    if (n) g.append(svg("rect", { class: "batang", x, y: H - bawah - tinggi, width: lebar, height: tinggi, rx: Math.min(3, tinggi / 2), fill: "var(--masuk)" }));
    const tampil = () => tip.tampil([el("div", { class: "judul" }, `Pukul ${String(h).padStart(2, "0")}.00–${String(h).padStart(2, "0")}.59 WIB`), barisTip("var(--masuk)", "Transaksi keluar", bilangan(n))], (x + lebar / 2) * wadah.clientWidth / W, 10);
    g.addEventListener("pointerenter", tampil); g.addEventListener("focus", tampil);
    g.addEventListener("pointerleave", () => tip.sembunyi()); g.addEventListener("blur", () => tip.sembunyi());
    s.append(g);
    if (h % 3 === 0) s.append(svg("text", { x: kiri + pita * h + pita / 2, y: H - 6, "text-anchor": "middle" }, String(h).padStart(2, "0")));
  });
  s.append(svg("line", { class: "dasar", x1: kiri, x2: W, y1: H - bawah, y2: H - bawah }));
  wadah.prepend(s);
}

pasang({ halaman: "jelajah" });
document.querySelectorAll("[data-ikon]").forEach((x) => x.prepend(ikon(x.dataset.ikon, 16)));
document.querySelectorAll('input[name="rantai"]').forEach((r) => r.addEventListener("change", () => { aturKunci(); periksaAlamat(); }));
$("alamat").addEventListener("input", () => { if ($("alamat").getAttribute("aria-invalid") === "true") periksaAlamat(); });
$("alamat").addEventListener("blur", periksaAlamat);
$("kunci").addEventListener("input", () => $("kunci").removeAttribute("aria-invalid"));
$("tempel").append(ikon("tempel", 17));
$("tempel").addEventListener("click", async () => {
  try { $("alamat").value = (await navigator.clipboard.readText()).trim(); periksaAlamat(); $("alamat").focus(); }
  catch { roti("Browser tidak mengizinkan akses ke clipboard."); }
});
$("lihat-kunci").append(ikon("mata", 17));
$("lihat-kunci").addEventListener("click", () => {
  const lihat = $("kunci").type === "password";
  $("kunci").type = lihat ? "text" : "password";
  $("lihat-kunci").setAttribute("aria-pressed", String(lihat));
  $("lihat-kunci").setAttribute("aria-label", lihat ? "Sembunyikan API key" : "Tampilkan API key");
});
$("form-cari").addEventListener("submit", telusuri);
aturKunci();
// contoh alamat layanan (hot wallet exchange lokal) dari ringkasan registri label
Promise.all([ambilJson("data/label/ringkas.json"), ambilJson("data/konfigurasi/entitas.json")]).then(([R, E]) => {
  const contoh = R?.contoh || [];
  if (!contoh.length) return;
  const nama = Object.fromEntries(E.entitas.map((e) => [e.id, e.nama || e.id]));
  const NAMA_R = { ethereum: "Ethereum", polygon: "Polygon", arbitrum: "Arbitrum", tron: "TRON", bitcoin: "Bitcoin" };
  $("daftar-coba").replaceChildren(...contoh.map((c) => el("li", {}, el("button", { type: "button", "data-rantai": c.rantai, title: c.alamat, onclick: () => {
    const r = document.querySelector(`input[name="rantai"][value="${c.rantai}"]`);
    if (r) { r.checked = true; r.dispatchEvent(new Event("change", { bubbles: true })); }
    $("alamat").value = c.alamat; periksaAlamat();
    $("alamat").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
    $("alamat").focus({ preventScroll: true });
  } }, el("b", {}, nama[c.entitas] || c.entitas), el("span", {}, NAMA_R[c.rantai] || c.rantai), el("code", {}, `${c.alamat.slice(0, 6)}…${c.alamat.slice(-4)}`)))));
  $("coba-alamat").hidden = false;
}).catch(() => {});
pasangUngkap();
