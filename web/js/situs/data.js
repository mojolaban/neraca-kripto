// Halaman Data terbuka: katalog berkas dan penampil yang mudah dibaca untuk setiap berkas JSON/CSV.
// Tanpa parameter: katalog. Dengan ?berkas=jalur: penampil berkas tersebut.
import { pasang, ikon, pasangUngkap, salin, muat } from "./antarmuka.js";
import { el, svg, bilangan, persen, dolar, ambilJson, yakin } from "./umum.js";

const $ = (id) => document.getElementById(id);
const DASAR = "data/";
const NAMA_KELAS = {
  layanan_asing: "Exchange luar negeri (deposit address)", layanan_id: "Exchange lokal lain", protokol: "Protokol (bridge, DeFi, mixer)",
  pribadi_id: "Wallet pribadi milik penduduk", pribadi_lain: "Wallet pribadi bukan penduduk", internal: "Transfer internal exchange", tak_diketahui: "Belum dapat ditentukan",
};
const WARNA_KELAS = { layanan_asing: "var(--keluar)", layanan_id: "var(--lokal)", protokol: "var(--banding)", pribadi_id: "var(--masuk)", pribadi_lain: "#8FB8EC", internal: "#C3CCD8", tak_diketahui: "#E3E8EF" };
const JENIS_ENT = { pedagang: "Pedagang (exchange)", bursa: "Bursa", kustodian: "Kustodian", penerbit: "Penerbit stablecoin" };
const RANTAI = { ethereum: "Ethereum", polygon: "Polygon", arbitrum: "Arbitrum", base: "Base", optimism: "OP Mainnet", bsc: "BNB Chain", avalanche: "Avalanche", tron: "TRON", solana: "Solana", bitcoin: "Bitcoin", litecoin: "Litecoin", stellar: "Stellar", xrpl: "XRP Ledger", algorand: "Algorand", cardano: "Cardano" };
const tgl = (iso) => new Date(iso).toLocaleString("id-ID", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" }) + " WIB";
const ukuran = (n) => (n == null ? "–" : n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toLocaleString("id-ID", { maximumFractionDigits: 1 })} KB` : `${(n / 1048576).toLocaleString("id-ID", { maximumFractionDigits: 1 })} MB`);
const angka = (v) => (typeof v === "number" ? (Math.abs(v) >= 1000 ? v.toLocaleString("id-ID", { maximumFractionDigits: 0 }) : v.toLocaleString("id-ID", { maximumFractionDigits: 4 })) : v);
const jenisBerkas = (j) => (j.endsWith(".csv") ? "csv" : "json");

// ---------------------------------------------------------------------------
// Katalog

async function katalog(K) {
  const jumlah = (id) => K.berkas.filter((b) => b.kelompok === id).length;
  const nama = (id) => K.kelompok.find((g) => g.id === id)?.nama || id;
  const stasiun = (id, ket) => el("a", { class: "stasiun", href: `#g-${id}` }, el("b", {}, nama(id)), el("span", {}, `${jumlah(id)} berkas`), ket ? el("small", {}, ket) : null);
  // Alur berkas: dari mana setiap kelompok berkas datang dan ke mana ia mengalir
  const alur = el("section", { class: "alur-berkas", "aria-label": "Alur berkas data" },
    el("div", { class: "kolom-alur masukan" }, el("small", { class: "kaki-alur" }, "Masukan"), stasiun("konfigurasi", "disunting manusia, dengan rujukan"), stasiun("osint", "ditarik bulanan dan mingguan")),
    el("div", { class: "kolom-alur mesin" }, el("small", { class: "kaki-alur" }, "Workflow, 02.17 dan 14.17 WIB"),
      el("ol", {}, ...["Registri label", "Harga dan kurs", "Perluasan label", "Riwayat wallet", "Sampling", "Penyusunan neraca"].map((t) => el("li", {}, t))),
      el("a", { class: "tautan-kecil", href: "audit.html" }, "Lihat audit jalan terakhir")),
    el("div", { class: "kolom-alur keluaran" }, el("small", { class: "kaki-alur" }, "Keluaran"), stasiun("hasil", "JSON lengkap dengan evidence hash"), stasiun("unduh", "CSV untuk spreadsheet")));
  const urutan = ["hasil", "unduh", "konfigurasi", "osint"].filter((id) => K.kelompok.some((g) => g.id === id));
  const kelompok = [...urutan.map((id) => K.kelompok.find((g) => g.id === id)), ...K.kelompok.filter((g) => !urutan.includes(g.id))];
  $("isi-data").replaceChildren(alur, ...kelompok.map((g) => el("section", { class: "bagian data-kelompok ungkap", "aria-labelledby": `g-${g.id}` },
    el("div", { class: "kepala-bagian" }, el("div", {}, el("h2", { id: `g-${g.id}` }, g.nama), el("p", {}, g.ket))),
    el("ul", { class: "buku-berkas" }, ...K.berkas.filter((b) => b.kelompok === g.id).map((b) => {
      const tanggal = el("span", {}, "Memeriksa…"), besar = el("span", { class: "besar" });
      fetch(DASAR + b.jalur, { method: "HEAD", cache: "no-cache" }).then((r) => {
        if (!r.ok) { tanggal.textContent = "Belum terbit"; return; }
        const lm = r.headers.get("last-modified"), cl = r.headers.get("content-length");
        tanggal.textContent = lm ? new Date(lm).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }) : "Tersedia";
        besar.textContent = cl ? ukuran(Number(cl)) : "";
      }).catch(() => (tanggal.textContent = "Tersedia"));
      return el("li", {}, el("a", { href: `data.html?berkas=${encodeURIComponent(b.jalur)}` },
        el("span", { class: "ikon-berkas", "data-j": jenisBerkas(b.jalur) }, jenisBerkas(b.jalur).toUpperCase()),
        el("span", { class: "isi-baris" }, el("b", {}, b.judul), el("span", {}, b.ket)),
        el("code", { class: "jalur-berkas" }, b.jalur),
        el("span", { class: "meta-baris" }, tanggal, besar)));
    })))));
  pasangUngkap();
}

// ---------------------------------------------------------------------------
// Kerangka penampil

function kepalaBerkas(b, isi, mentah) {
  document.title = `${b.judul} · Data terbuka · Rasi`;
  $("judul-teks").textContent = b.judul;
  $("lead").textContent = b.ket;
  $("remah-pisah").hidden = false; $("remah-berkas").hidden = false; $("remah-berkas").textContent = b.jalur;
  const url = DASAR + b.jalur;
  const meta = [];
  const dibuat = isi?.dibuat || isi?.diperbarui;
  if (dibuat) meta.push(el("span", { "data-ikon": "jam" }, `Diperbarui ${/T/.test(dibuat) ? tgl(dibuat) : dibuat}`));
  meta.push(el("span", { "data-ikon": "buku" }, ukuran(mentah.length)));
  if (isi?.metode) meta.push(el("span", { "data-ikon": "info" }, isi.metode));
  $("meta-berkas").replaceChildren(...meta);
  $("meta-berkas").querySelectorAll("[data-ikon]").forEach((x) => x.prepend(ikon(x.dataset.ikon, 16)));
  return el("div", { class: "aksi-berkas" },
    el("a", { class: "tombol utama", href: url, download: b.jalur.split("/").pop() }, ikon("unduh", 17), "Unduh berkas"),
    el("a", { class: "tombol kedua", href: url, target: "_blank", rel: "noopener" }, ikon("kode", 17), `Lihat ${jenisBerkas(b.jalur).toUpperCase()} mentah`),
    el("button", { class: "tombol kedua", type: "button", onclick: () => salin(new URL(url, location.href).href, "Tautan berkas disalin") }, ikon("tautan", 17), "Salin tautan berkas"));
}

function panel(judul, ket, ...isi) {
  return el("section", { class: "panel isi panel-data ungkap" }, judul ? el("h3", {}, judul) : null, ket ? el("p", { class: "bantu" }, ket) : null, ...isi);
}

// ---------------------------------------------------------------------------
// Penampil umum: objek → daftar, larik objek → tabel, bersarang → bagian lipat

const adalahUrl = (v) => typeof v === "string" && /^https?:\/\//.test(v);
function nilaiSel(v) {
  if (v == null) return el("span", { class: "redup" }, "–");
  if (adalahUrl(v)) return el("a", { href: v, rel: "noopener" }, new URL(v).hostname.replace(/^www\./, ""));
  if (typeof v === "boolean") return v ? "ya" : "tidak";
  if (typeof v === "number") return angka(v);
  if (Array.isArray(v)) {
    if (v.every((x) => x == null || typeof x !== "object")) return v.join(", ");
    if (v.every((x) => x && typeof x === "object" && !Array.isArray(x))) return el("details", { class: "sel-lipat" }, el("summary", {}, `${v.length} butir`), tabelObjek(v, { batas: 50 }));
    return el("details", { class: "sel-lipat" }, el("summary", {}, `${v.length} butir`), el("pre", { class: "json-mini" }, JSON.stringify(v, null, 1)));
  }
  if (typeof v === "object") return el("details", { class: "sel-lipat" }, el("summary", {}, `${Object.keys(v).length} kolom`),
    el("dl", { class: "dl-data mini" }, ...Object.entries(v).flatMap(([k, x]) => [el("dt", {}, k), el("dd", {}, x && typeof x === "object" ? JSON.stringify(x) : nilaiSel(x))])));
  const s = String(v);
  return s.length > 160 ? el("span", { class: "teks-panjang" }, s) : s;
}

function tabelObjek(arr, { batas = 200 } = {}) {
  const kolom = [...new Set(arr.flatMap((o) => Object.keys(o || {})))].slice(0, 12);
  let urut = null, turun = false, semua = false;
  const tabel = el("table", { class: "data tabel-penampil" });
  const gambar = () => {
    let baris = arr.slice();
    if (urut) baris.sort((a, b) => { const x = a?.[urut], y = b?.[urut]; const c = typeof x === "number" && typeof y === "number" ? x - y : String(x ?? "").localeCompare(String(y ?? "")); return turun ? -c : c; });
    const tampil = semua ? baris : baris.slice(0, batas);
    tabel.replaceChildren(
      el("thead", {}, el("tr", {}, ...kolom.map((k) => el("th", { "aria-sort": urut === k ? (turun ? "descending" : "ascending") : null },
        el("button", { type: "button", onclick: () => { turun = urut === k ? !turun : false; urut = k; gambar(); } }, k, ikon("urut", 13)))))),
      el("tbody", {}, ...tampil.map((o) => el("tr", {}, ...kolom.map((k) => el("td", { class: typeof o?.[k] === "number" ? "ka" : null }, nilaiSel(o?.[k])))))));
    lebih.hidden = semua || baris.length <= batas;
    lebih.textContent = `Tampilkan ${bilangan(baris.length)} baris`;
  };
  const lebih = el("button", { class: "tombol kedua kecil", type: "button", onclick: () => { semua = true; gambar(); } });
  gambar();
  return el("div", {}, el("div", { class: "gulir" }, tabel), lebih);
}

function umum(obj, kedalaman = 0) {
  const keping = [];
  const skalar = Object.entries(obj).filter(([, v]) => v == null || typeof v !== "object");
  const panjang = skalar.filter(([, v]) => typeof v === "string" && v.length > 120);
  const pendek = skalar.filter((x) => !panjang.includes(x));
  for (const [k, v] of panjang) keping.push(el("div", { class: "catatan-data" }, el("b", {}, k), el("p", {}, v)));
  if (pendek.length) keping.push(el("dl", { class: "dl-data" }, ...pendek.flatMap(([k, v]) => [el("dt", {}, k), el("dd", {}, nilaiSel(v))])));
  for (const [k, v] of Object.entries(obj).filter(([, v]) => v && typeof v === "object")) {
    let isi;
    if (Array.isArray(v) && v.length && v.every((x) => x && typeof x === "object" && !Array.isArray(x))) isi = tabelObjek(v);
    else if (Array.isArray(v)) isi = el("p", { class: "kode-pendek" }, v.slice(0, 60).map((x) => (typeof x === "object" ? JSON.stringify(x) : x)).join(", ") + (v.length > 60 ? ` … (${v.length} butir)` : ""));
    else if (kedalaman >= 2) isi = el("pre", { class: "json-mini" }, JSON.stringify(v, null, 2).slice(0, 4000));
    else {
      const nilai = Object.values(v);
      isi = nilai.length > 3 && nilai.every((x) => x && typeof x === "object" && !Array.isArray(x)) ? tabelObjek(Object.entries(v).map(([kk, x]) => ({ kunci: kk, ...Object.fromEntries(Object.entries(x).filter(([, y]) => y == null || typeof y !== "object")) }))) : umum(v, kedalaman + 1);
    }
    const n = Array.isArray(v) ? `${bilangan(v.length)} butir` : `${Object.keys(v).length} kolom`;
    keping.push(el("details", { class: "lipat-data", open: kedalaman === 0 ? true : null }, el("summary", {}, el("b", {}, k), el("small", {}, n)), isi));
  }
  return el("div", { class: "umum-data" }, ...keping);
}

// ---------------------------------------------------------------------------
// CSV

function uraiCsv(t) {
  const baris = []; let sel = "", r = [], kutip = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (kutip) { if (c === '"' && t[i + 1] === '"') { sel += '"'; i++; } else if (c === '"') kutip = false; else sel += c; }
    else if (c === '"') kutip = true;
    else if (c === ",") { r.push(sel); sel = ""; }
    else if (c === "\n") { r.push(sel); baris.push(r); r = []; sel = ""; }
    else if (c !== "\r") sel += c;
  }
  if (sel || r.length) { r.push(sel); baris.push(r); }
  return baris;
}
function tampilCsv(teks) {
  const [kepala, ...isi] = uraiCsv(teks.trim());
  const obj = isi.map((r) => Object.fromEntries(kepala.map((k, i) => [k, r[i] !== "" && !Number.isNaN(Number(r[i])) && !/^0\d/.test(r[i]) && r[i].length < 20 ? Number(r[i]) : r[i]])));
  return panel(`${bilangan(obj.length)} baris × ${kepala.length} kolom`, "Klik judul kolom untuk mengurutkan. Angka ditampilkan dengan pemisah ribuan Indonesia; berkas aslinya memakai titik desimal.", tabelObjek(obj, { batas: 300 }));
}

// ---------------------------------------------------------------------------
// Penampil khusus: hasil sampling

function kelasDari(v) {
  const K = v.kelas || {};
  const r = (k) => K[k]?.rasio || 0, se = (k) => K[k]?.se || 0;
  const pid = r("pribadi_id:tengah"), p = r("pribadi");
  return {
    layanan_asing: [r("layanan_asing"), se("layanan_asing")], layanan_id: [r("layanan_id"), se("layanan_id")], protokol: [r("protokol"), se("protokol")],
    pribadi_id: [pid, se("pribadi_id:tengah")], pribadi_lain: [Math.max(0, p - pid), se("pribadi")], internal: [r("internal"), se("internal")], tak_diketahui: [r("tak_diketahui"), se("tak_diketahui")],
  };
}

function tampilTaksiran(T) {
  const baris = Object.entries(T.taksiran || {}).map(([k, v]) => { const [tahun, rantai, arah] = k.split("|"); return { tahun, rantai, arah, v, kelas: kelasDari(v) }; });
  const rantaiAda = [...new Set(baris.map((b) => b.rantai))];
  const S = { rantai: rantaiAda[0], arah: "keluar" };
  const kontrol = el("div", { class: "kontrol-data" });
  const grafik = el("div", { class: "grafik-taksiran" });
  const tabel = el("div");
  const tombol = (grup, nilai, teks) => el("button", { type: "button", "aria-pressed": String(S[grup] === nilai), onclick: (e) => { S[grup] = nilai; e.currentTarget.parentElement.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === e.currentTarget))); gambar(); } }, teks);
  kontrol.append(el("div", { class: "keping-pilih", role: "group", "aria-label": "Chain" }, ...rantaiAda.map((r) => tombol("rantai", r, RANTAI[r] || r))),
    el("div", { class: "keping-pilih", role: "group", "aria-label": "Arah" }, tombol("arah", "keluar", "Keluar dari exchange lokal"), tombol("arah", "masuk", "Masuk ke exchange lokal")));
  const legenda = el("ul", { class: "legenda-data" }, ...Object.entries(NAMA_KELAS).map(([k, n]) => el("li", {}, el("i", { style: `background:${WARNA_KELAS[k]}` }), n)));
  function gambar() {
    const pilih = baris.filter((b) => b.rantai === S.rantai && b.arah === S.arah).sort((a, b) => a.tahun.localeCompare(b.tahun));
    if (!pilih.length) { grafik.replaceChildren(el("p", { class: "kosong-tabel" }, "Belum ada sampel untuk kombinasi ini.")); tabel.replaceChildren(); return; }
    grafik.replaceChildren(...pilih.map((b) => {
      const seg = Object.entries(b.kelas).filter(([, [r]]) => r > 0.0005);
      return el("div", { class: "baris-taksiran" },
        el("b", {}, b.tahun),
        el("div", { class: "batang-100", role: "img", "aria-label": seg.map(([k, [r]]) => `${NAMA_KELAS[k]} ${persen(r, 0)}`).join(", ") },
          ...seg.map(([k, [r, se]]) => el("span", { style: `flex:${r};background:${WARNA_KELAS[k]}`, title: `${NAMA_KELAS[k]}: ${persen(r, 1)}${se ? ` ± ${persen(1.645 * se, 1)}` : ""}` }, r > 0.08 ? persen(r, 0) : ""))),
        el("small", {}, `n = ${b.v.n}`));
    }));
    tabel.replaceChildren(tabelObjek(pilih.map((b) => ({
      Tahun: b.tahun, "Sampel pasti": b.v.n_pasti, "Sampel acak": b.v.n_acak, "Populasi acak": b.v.N_acak,
      "Nilai kerangka (USD)": Math.round(b.v.nilai_kerangka || b.v.total || 0),
      "Exchange luar negeri": `${persen(b.kelas.layanan_asing[0], 1)} ± ${persen(1.645 * b.kelas.layanan_asing[1], 1)}`,
      "Wallet pribadi penduduk": `${persen(b.kelas.pribadi_id[0], 1)} ± ${persen(1.645 * b.kelas.pribadi_id[1], 1)}`,
      Lengkap: b.v.lengkap,
    }))));
  }
  gambar();
  const ringkas = T.ringkas || {};
  return [
    panel("Cara membaca", null, el("div", { class: "cara-baca" },
      el("p", {}, "Counterparty tanpa label diambil sebagai sampel berstrata: 30 counterparty terbesar selalu diperiksa, lalu 60 lainnya diundi. Setiap sampel ditelusuri satu hop ke depan untuk mengetahui ke mana dananya pergi. Batang di bawah menunjukkan pembagian nilai arus tanpa label menurut tujuan akhirnya; angka ± adalah selang sekitar 90% (1,645 standard error). Nilai ± 0 berarti seluruh populasi strata itu diperiksa, sehingga tidak ada galat sampling."),
      el("dl", { class: "dl-data" }, el("dt", {}, "Metode"), el("dd", {}, T.metode || "–"), el("dt", {}, "Strata"), el("dd", {}, bilangan(ringkas.strata)), el("dt", {}, "Counterparty baru diperiksa"), el("dd", {}, bilangan(ringkas.baru)),
        el("dt", {}, "Panggilan API"), el("dd", {}, Object.entries(ringkas.panggilan || {}).map(([k, v]) => `${k} ${bilangan(v)}`).join(", ") || "–")))),
    panel("Tujuan akhir arus tanpa label", "Pilih chain dan arah. Arahkan kursor ke batang untuk melihat persentase dan selang kepercayaannya.", kontrol, legenda, grafik),
    panel("Tabel sampel", null, tabel),
  ];
}

// ---------------------------------------------------------------------------
// Penampil khusus: parameter, entitas, acuan, neraca

function rentang(r, t, h, maks) {
  const x = (v) => `${Math.min(100, (v / maks) * 100)}%`;
  const f = (v) => (maks === 1 ? persen(v, Math.abs(v * 100 - Math.round(v * 100)) > 1e-9 ? 1 : 0) : angka(v));
  const lo = Math.min(r, h), hi = Math.max(r, h);
  return el("div", { class: "rentang-param" },
    el("div", { class: "rel", role: "img", "aria-label": `rendah ${f(r)}, tengah ${f(t)}, tinggi ${f(h)}` },
      el("i", { class: "jalur" }), el("i", { class: "pita", style: `left:${x(lo)};width:calc(${x(hi)} - ${x(lo)})` }), el("i", { class: "titik", style: `left:${x(t)}` })),
    el("p", { class: "label-rentang" }, el("span", {}, "rendah ", el("b", {}, f(r))), el("span", { class: "t" }, "tengah ", el("b", {}, f(t))), el("span", {}, "tinggi ", el("b", {}, f(h))),
      el("span", { class: "skala" }, maks === 1 ? "skala 0–100%" : `skala 0–${angka(maks)}`)));
}
function tampilParameter(P) {
  const kartu = [];
  for (const [k, v] of Object.entries(P)) {
    if (!v || typeof v !== "object" || Array.isArray(v)) continue;
    const bernilai = ["rendah", "tengah", "tinggi"].every((s) => typeof v[s] === "number");
    kartu.push(el("article", { class: "kartu-param ungkap" },
      el("header", {}, el("code", {}, k), v.keyakinan ? yakin(v.keyakinan) : null),
      bernilai ? rentang(v.rendah, v.tengah, v.tinggi, Math.max(v.rendah, v.tinggi) <= 1 ? 1 : Math.max(v.rendah, v.tinggi) * 1.1) : null,
      v.dasar ? el("p", {}, v.dasar) : null,
      v.rujukan?.length ? el("ul", { class: "rujukan-mini" }, ...v.rujukan.map((r) => el("li", {}, el("a", { href: r.url, rel: "noopener" }, r.judul)))) : null,
      !bernilai ? umum(Object.fromEntries(Object.entries(v).filter(([kk]) => kk !== "dasar" && kk !== "rujukan")), 2) : null));
  }
  return [panel(null, P.catatan, el("div", { class: "kisi-param" }, ...kartu))];
}

function tampilEntitas(E) {
  const S = { cari: "", jenis: "semua" };
  const jenis = [...new Set(E.entitas.map((e) => e.jenis))];
  const hitung = (f) => E.entitas.filter(f).length;
  const angkaRingkas = el("div", { class: "angka-ringkas" },
    ...[["Exchange lokal berizin", hitung((e) => e.yurisdiksi === "ID" && e.jenis === "pedagang" && !/tidak tercantum/.test(e.izin || ""))], ["Exchange luar negeri", hitung((e) => e.yurisdiksi !== "ID")], ["Kustodian dan penerbit", hitung((e) => e.yurisdiksi === "ID" && e.jenis !== "pedagang")], ["Punya bukti kunjungan situs", hitung((e) => e.bukti_p?.lima_besar)]]
      .map(([k, v]) => el("div", {}, el("b", {}, bilangan(v)), el("span", {}, k))));
  const cari = el("input", { class: "cari-data", type: "search", placeholder: "Cari nama, negara, atau izin", "aria-label": "Cari entitas" });
  const pil = el("div", { class: "keping-pilih" }, ...["semua", ...jenis].map((j) => el("button", { type: "button", "aria-pressed": String(j === "semua"), onclick: (e) => { S.jenis = j; pil.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === e.currentTarget))); gambar(); } }, j === "semua" ? "Semua" : JENIS_ENT[j] || j)));
  const wadah = el("div");
  const gambar = () => {
    const q = S.cari.toLowerCase();
    const daftar = E.entitas.filter((e) => (S.jenis === "semua" || e.jenis === S.jenis) && (!q || JSON.stringify([e.nama, e.yurisdiksi, e.izin, e.badan]).toLowerCase().includes(q)));
    wadah.replaceChildren(tabelObjek(daftar.map((e) => ({ Nama: e.nama, Jenis: JENIS_ENT[e.jenis] || e.jenis, Yurisdiksi: e.yurisdiksi, "Badan atau izin": e.izin || e.badan || "", "Porsi pengguna Indonesia (tengah)": e.p_id?.tengah != null ? persen(e.p_id.tengah, 1) : "–", Dasar: e.dasar_p || e.catatan || "" })), { batas: 100 }));
  };
  cari.addEventListener("input", () => { S.cari = cari.value; gambar(); });
  gambar();
  return [panel(null, E.catatan, angkaRingkas), panel("Daftar entitas", null, el("div", { class: "kontrol-data" }, cari, pil), wadah),
    E.metode_p_id ? panel(E.metode_p_id.judul, null, el("p", {}, E.metode_p_id.teks), el("ul", { class: "rujukan-mini" }, ...E.metode_p_id.rujukan.map((r) => el("li", {}, el("a", { href: r.url, rel: "noopener" }, r.judul))))) : null].filter(Boolean);
}

function tampilAcuan(A) {
  const k = A.kurva || [];
  const wib = Array.from({ length: 24 }, (_, h) => k[(h - 7 + 24) % 24] || 0);
  const maks = Math.max(...wib, 0.0001), W = 720, H = 220, ki = 34, ba = 24;
  const lebar = (W - ki) / 24;
  const s = svg("svg", { viewBox: `0 0 ${W} ${H}`, class: "svg-data", role: "img", "aria-label": "Kurva aktivitas acuan per jam WIB" },
    ...wib.map((v, h) => svg("g", {}, svg("rect", { x: ki + h * lebar + 3, y: H - ba - (v / maks) * (H - ba - 10), width: lebar - 6, height: (v / maks) * (H - ba - 10), rx: 3, fill: "var(--masuk)" }, svg("title", {}, `${String(h).padStart(2, "0")}.00 WIB: ${persen(v, 1)} aktivitas`)),
      h % 3 === 0 ? svg("text", { x: ki + h * lebar + lebar / 2, y: H - 6, "text-anchor": "middle" }, String(h).padStart(2, "0")) : null)));
  return [panel("Pola jam setoran pengguna exchange lokal", `Dikalibrasi dari ${bilangan(A.n_stempel)} transaksi milik ${bilangan(A.n_alamat_setoran)} deposit address exchange lokal. Kurva ini dipakai untuk menilai apakah jam transaksi sebuah wallet cocok dengan pola pengguna Indonesia.`, s)];
}

function tampilNeraca(N) {
  const kurs = (t) => t.kurs_rata || 0;
  const baris = (N.tahunan || []).map((t) => ({
    Tahun: t.tahun,
    "A masuk (USD, tengah)": Math.round(t.A.masuk.tengah), "A keluar (USD, tengah)": Math.round(t.A.keluar.tengah),
    "Rentang A keluar": `${angka(Math.round(t.A.keluar.rendah))}–${angka(Math.round(t.A.keluar.tinggi))}`,
    "B keluar (USD, tengah)": Math.round(t.B.keluar.tengah), "Kurs rata-rata": Math.round(kurs(t)), Keyakinan: t.keyakinan, "Evidence hash": (t.bukti_sha256 || "").slice(0, 12),
  }));
  return [panel("Estimasi per tahun", "A = definisi lokasi exchange, B = definisi domisili pengguna. Rincian lain di bawah dapat dibuka satu per satu.", tabelObjek(baris)),
    panel("Isi lengkap berkas", null, umum(Object.fromEntries(Object.entries(N).filter(([k]) => k !== "tahunan")), 1))];
}

// ---------------------------------------------------------------------------

async function penampil(K, jalur) {
  const b = K.berkas.find((x) => x.jalur === jalur) || { jalur, judul: jalur.split("/").pop(), ket: "Berkas data situs ini.", tampilan: jalur.endsWith(".csv") ? "csv" : "umum" };
  const r = await fetch(DASAR + jalur, { cache: "no-cache" });
  if (!r.ok) throw new Error(`Berkas ${jalur} belum terbit (HTTP ${r.status}).`);
  const mentah = await r.text();
  const isi = b.tampilan === "csv" ? null : JSON.parse(mentah);
  const aksi = kepalaBerkas(b, isi, mentah);
  const bagian = b.tampilan === "csv" ? [tampilCsv(mentah)]
    : b.tampilan === "taksiran" ? tampilTaksiran(isi)
    : b.tampilan === "parameter" ? tampilParameter(isi)
    : b.tampilan === "entitas" ? tampilEntitas(isi)
    : b.tampilan === "acuan" ? tampilAcuan(isi)
    : b.tampilan === "neraca" ? tampilNeraca(isi)
    : [panel(null, null, umum(isi))];
  const lain = K.berkas.filter((x) => x.kelompok === b.kelompok && x.jalur !== jalur).slice(0, 6);
  $("isi-data").replaceChildren(aksi, ...bagian,
    el("nav", { class: "berkas-lain", "aria-label": "Berkas lain" }, el("b", {}, "Berkas lain di kelompok ini"), ...lain.map((x) => el("a", { href: `data.html?berkas=${encodeURIComponent(x.jalur)}` }, x.judul)), el("a", { href: "data.html" }, "Semua berkas")));
  pasangUngkap();
}

async function mulai() {
  pasang({ halaman: "data" });
  muat.mulai();
  try {
    const K = await ambilJson("data/konfigurasi/katalog.json");
    const jalur = new URLSearchParams(location.search).get("berkas");
    if (jalur && /^[a-z0-9\-/]+\.(json|csv)$/i.test(jalur) && !jalur.includes("..")) await penampil(K, jalur);
    else await katalog(K);
  } catch (e) {
    $("isi-data").replaceChildren(panel("Berkas tidak dapat dimuat", null, el("p", {}, e.message), el("a", { href: "data.html" }, "Kembali ke katalog")));
  } finally { muat.selesai(); }
}
mulai();
