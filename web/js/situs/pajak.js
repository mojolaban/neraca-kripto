// Halaman Potensi pajak: ketentuan, realisasi penerimaan, dan simulasi potensi pajak
// atas dana yang berpindah ke exchange luar negeri. Semua tarif dan asumsi dibaca dari pajak.json.
import { pasang, ikon, pasangSegmen, pasangUngkap, muat, saatTerlihat } from "./antarmuka.js";
import { pasangBacaan } from "./bacaan.js";
import { el, svg, rupiah, persen, bilangan, ambilJson, buatTip, barisTip, sumbu } from "./umum.js";
import { grafikGaris } from "./tren.js";

const $ = (id) => document.getElementById(id);
const BLN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const tgl = (iso) => { const [y, m, d] = iso.split("-").map(Number); return `${d} ${BLN[m - 1]} ${y}`; };

let K, N, OJK;
const rupiahRinci = (x) => x >= 1e12 ? `Rp${(x / 1e12).toLocaleString("id-ID", { maximumFractionDigits: 2 })} triliun` : `Rp${(x / 1e9).toLocaleString("id-ID", { maximumFractionDigits: 2 })} miliar`;
const S = { dasar: "penduduk", sk: "tengah", k: 2 };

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
      ...["pph_dalam", "ppn_dalam", "pph_luar", "ppn_luar"].map((k) => el("td", { class: "ka" }, r[k] ? persen(r[k], 2) : "–"))))));
}

function gambarPenerimaan() {
  const P = K.penerimaan;
  const data = P.per_tahun.map((x) => ({ label: x.tahun, nilai: x.nilai, catatan: x.catatan ? `Periode ${x.catatan}` : null }));
  const gambar = () => batang($("grafik-penerimaan"), data, { warna: "var(--banding)", aria: "Realisasi penerimaan pajak aset kripto per tahun", judulTip: (d) => `Tahun ${d.label}`, namaNilai: "Penerimaan" });
  saatTerlihat($("grafik-penerimaan"), gambar);
  addEventListener("resize", () => { clearTimeout(gambarPenerimaan.t); gambarPenerimaan.t = setTimeout(gambar, 180); });
  $("ket-penerimaan").replaceChildren("Sumber: ", el("a", { href: P.url, rel: "noopener" }, P.sumber), ". ", ...P.per_tahun.filter((x) => x.catatan).map((x) => `Angka ${x.tahun} mencakup ${x.catatan}. `));

  const nilaiOjk = new Map((OJK?.nilai || []).map((v) => [v.periode, v]));
  const baris = P.per_tahun.filter((x) => nilaiOjk.has(x.tahun)).map((x) => {
    const o = nilaiOjk.get(x.tahun);
    return el("tr", {}, el("td", { class: "nama" }, x.tahun),
      el("td", { class: "ka" }, el("a", { href: o.url, rel: "noopener" }, rupiah(o.nilai))),
      el("td", { class: "ka" }, rupiah(x.nilai)),
      el("td", { class: "ka" }, persen(x.nilai / o.nilai, 3)),
      el("td", { class: "redup" }, x.tahun === "2022" ? "Penerimaan hanya mencakup Mei–Desember, sedangkan nilai transaksi mencakup setahun penuh." : x.tahun === "2025" ? "Tarif lama berlaku Januari–Juli dan tarif baru berlaku Agustus–Desember." : ""));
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

function hitungSimulasi() {
  const penerimaan = new Map(K.penerimaan.per_tahun.map((x) => [x.tahun, x]));
  const danaSkenario = (t, sk) => {
    const a = t.A.keluar[sk], b = t.B.keluar[sk];
    return (S.dasar === "penduduk" ? Math.max(0, a - b) : a) * (t.kurs_rata || 0);
  };
  return N.tahunan.map((t) => {
    const dana = danaSkenario(t, S.sk);
    const { tarif, rezim } = tarifTahun(t.tahun);
    const ujung = ["rendah", "tinggi"].map((sk) => danaSkenario(t, sk) * S.k * tarif);
    const real = penerimaan.get(t.tahun);
    return { tahun: t.tahun, dana, tarif, rezim, pajak: dana * S.k * tarif, bawah: Math.min(...ujung), atas: Math.max(...ujung),
      penerimaan: real?.nilai ?? null, catatanPenerimaan: real?.catatan ?? null,
      // perputaran yang membuat indikasi potensi setara dengan penerimaan tahun itu
      kSetara: real && dana * tarif > 0 ? real.nilai / (dana * tarif) : null, keyakinan: t.keyakinan };
  });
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
    if (!sempit && d.penerimaan && d.pajak > 0) g.append(svg("text", { x: W - kanan + 14, y: y + 4, class: "label-rasio" }, `${persenRasio(d.pajak / d.penerimaan)} dari realisasi`));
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

function gambarSimulasi() {
  if (!N?.tahunan?.length) return;
  const H = hitungSimulasi().filter((x) => x.tarif > 0);
  const total = H.reduce((a, x) => a + x.pajak, 0), dana = H.reduce((a, x) => a + x.dana, 0);
  const riil = H.reduce((a, x) => a + (x.penerimaan || 0), 0);
  $("total-simulasi").textContent = rupiah(total);
  $("sub-simulasi").textContent = `dari dana keluar sebesar ${rupiah(dana)} dengan perputaran ${bilangan(S.k)}× per tahun, skenario ${S.sk}`;
  $("nilai-perputaran").textContent = `${bilangan(S.k)}×`;
  dumbbell($("grafik-simulasi"), H);

  // Acuan penerimaan: rasio terhadap realisasi dan perputaran yang membuat keduanya setara.
  const acuan = [...H].reverse().find((x) => x.penerimaan && !x.catatanPenerimaan && x.kSetara) || H.find((x) => x.kSetara);
  $("acuan-simulasi").replaceChildren(
    el("div", {}, el("span", {}, "Realisasi penerimaan pada tahun yang sama"), el("b", {}, rupiah(riil))),
    el("div", {}, el("span", {}, "Indikasi potensi dibanding realisasi"), el("b", {}, riil ? persenRasio(total / riil) : "–")),
    acuan ? el("div", {}, el("span", {}, `Perputaran agar setara penerimaan ${acuan.tahun}`), el("b", {}, `${acuan.kSetara >= 1000 ? Math.round(acuan.kSetara).toLocaleString("id-ID") : bilangan(Math.round(acuan.kSetara * 10) / 10)}×`)) : null);

  $("tabel-simulasi").replaceChildren(
    el("thead", {}, el("tr", {}, el("th", {}, "Tahun"), el("th", { class: "ka" }, S.dasar === "penduduk" ? "Dana milik penduduk yang keluar" : "Seluruh arus keluar"), el("th", {}, "Ketentuan"), el("th", { class: "ka" }, "Tarif rata-rata"), el("th", { class: "ka" }, "Indikasi pajak"), el("th", { class: "ka" }, "Rentang skenario"), el("th", { class: "ka" }, "Penerimaan DJP"), el("th", { class: "ka" }, "Rasio"), el("th", {}, "Keyakinan"))),
    el("tbody", {}, H.map((x) => el("tr", {}, el("td", { class: "nama" }, x.tahun), el("td", { class: "ka" }, rupiah(x.dana)),
      el("td", {}, x.rezim.join(" dan ")),
      el("td", { class: "ka" }, persen(x.tarif, 2)), el("td", { class: "ka" }, rupiah(x.pajak)),
      el("td", { class: "ka redup" }, `${rupiah(x.bawah)} – ${rupiah(x.atas)}`),
      el("td", { class: "ka" }, x.penerimaan ? rupiah(x.penerimaan) : "–", x.catatanPenerimaan ? el("small", { class: "catatan-sel" }, x.catatanPenerimaan) : null),
      el("td", { class: "ka" }, x.penerimaan ? persenRasio(x.pajak / x.penerimaan) : "–"),
      el("td", {}, x.keyakinan)))),
    el("tfoot", {}, el("tr", {}, el("td", { class: "nama" }, "Jumlah"), el("td", { class: "ka" }, rupiah(dana)), el("td"), el("td"), el("td", { class: "ka" }, rupiah(total)), el("td"), el("td", { class: "ka" }, rupiah(riil)), el("td", { class: "ka" }, riil ? persenRasio(total / riil) : "–"), el("td"))));
}

function pasangSimulasi() {
  const A = K.simulasi;
  S.dasar = A.dasar_awal; S.sk = A.skenario_awal; S.k = A.perputaran.awal;
  const r = $("perputaran");
  Object.assign(r, { min: A.perputaran.min, max: A.perputaran.maks, step: A.perputaran.langkah, value: A.perputaran.awal });
  const isi = () => r.style.setProperty("--p", `${((r.value - r.min) / (r.max - r.min)) * 100}%`);
  isi();
  r.addEventListener("input", () => { S.k = Number(r.value); isi(); gambarSimulasi(); });
  pasangSegmen($("seg-dasar"), (b) => { S.dasar = b.dataset.dasar; gambarSimulasi(); });
  pasangSegmen($("seg-skenario"), (b) => { S.sk = b.dataset.sk; gambarSimulasi(); });
  if (!N?.tahunan?.length) {
    $("peringatan-simulasi").hidden = false;
    $("peringatan-simulasi").replaceChildren(el("p", {}, el("strong", {}, "Estimasi arus belum tersedia. "), "Simulasi akan berjalan setelah workflow data menghasilkan estimasi tahunan."));
    return;
  }
  const d = N.cakupan?.dompet_id || [];
  const total = d.reduce((a, x) => a + x.alamat, 0), selesai = d.reduce((a, x) => a + x.selesai, 0);
  if (total && selesai / total < 0.9) {
    $("peringatan-simulasi").hidden = false;
    $("peringatan-simulasi").replaceChildren(el("p", {}, el("strong", {}, "Hasil masih batas bawah. "), `Riwayat transaksi baru terkumpul lengkap untuk ${bilangan(selesai)} dari ${bilangan(total)} wallet exchange lokal yang diketahui. Nilai simulasi akan bertambah seiring bertambahnya cakupan data.`));
  }
  gambarSimulasi();
  addEventListener("resize", () => { clearTimeout(pasangSimulasi.t); pasangSimulasi.t = setTimeout(gambarSimulasi, 180); });
}

async function gambarMinat() {
  let T = null, P = null;
  try { [T, P] = await Promise.all([ambilJson("data/osint/tren.json"), ambilJson("data/konfigurasi/periode.json")]); } catch { T = null; }
  const g = T?.kelompok?.find((k) => k.id === "pajak");
  if (!g) {
    $("panel-minat").replaceChildren(el("div", { class: "kosong tunggal" }, el("div", {}, el("h3", {}, "Data minat pencarian belum tersedia"),
      el("p", { class: "bantu" }, "Indikator ini diambil dari Google Trends melalui SerpApi setiap bulan. Data akan tampil setelah workflow tren pencarian dijalankan untuk pertama kali."))));
    return;
  }
  const warna = ["var(--banding)", "var(--masuk)", "var(--keluar)"];
  const seri = g.kueri.map((k, i) => ({ nama: k.q, nilai: g.nilai[k.q] || [], warna: warna[i % warna.length] }));
  $("legenda-minat").replaceChildren(...seri.map((x) => el("span", {}, el("i", { style: `background:${x.warna}` }), x.nama)), el("span", { class: "kanan" }, "Skala relatif 0–100"));
  const penanda = (P?.peristiwa || []).filter((p) => /PMK/.test(p.nama)).map((p) => ({ bulan: p.tanggal.slice(0, 7), label: p.nama.replace(" mulai berlaku", "") }));
  const gambar = () => grafikGaris($("grafik-minat"), { bulan: g.bulan, seri, penanda, maks: 100, aria: "Minat pencarian topik pajak kripto di Indonesia per bulan" });
  saatTerlihat($("grafik-minat"), gambar);
  addEventListener("resize", () => { clearTimeout(gambarMinat.t); gambarMinat.t = setTimeout(gambar, 180); });
  $("ket-minat").replaceChildren(`Sumber: ${T.sumber}, wilayah Indonesia. Nilai 100 adalah titik minat tertinggi dalam rentang waktu ini. Tingkat keyakinan: ${T.keyakinan}.`);
}

async function mulai() {
  pasang({ halaman: "pajak" });
  document.querySelectorAll("[data-ikon]").forEach((x) => x.prepend(ikon(x.dataset.ikon, x.classList.contains("ikon-fitur") ? 20 : 16)));
  pasangBacaan();
  muat.mulai();
  const [konf, pembanding, neraca] = await Promise.all([
    ambilJson("data/konfigurasi/pajak.json"),
    ambilJson("data/konfigurasi/pembanding.json").catch(() => null),
    ambilJson("data/neraca.json").catch(() => null)]);
  muat.selesai();
  K = konf; N = neraca; OJK = pembanding?.seri?.find((s) => s.id === "ojk-transaksi");
  gambarKonteks();
  gambarRezim();
  gambarPenerimaan();
  pasangSimulasi();
  gambarMinat();
  pasangUngkap();
}

mulai();
