// Halaman Potensi pajak: ketentuan, realisasi penerimaan, dan simulasi potensi pajak
// atas dana yang berpindah ke exchange luar negeri. Semua tarif dan asumsi dibaca dari pajak.json.
import { pasang, ikon, pasangSegmen, pasangUngkap, muat, saatTerlihat } from "./antarmuka.js";
import { pasangBacaan } from "./bacaan.js";
import { el, svg, rupiah, persen, bilangan, ambilJson, buatTip, barisTip, sumbu } from "./umum.js";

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
  $("ket-penerimaan").replaceChildren("Sumber: ", el("a", { href: P.url, rel: "noopener" }, P.sumber), ". Angka 2022 mencakup Mei–Desember dan angka 2026 mencakup Januari–Agustus.");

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
  return N.tahunan.map((t) => {
    const a = t.A.keluar[S.sk], b = t.B.keluar[S.sk];
    const usd = S.dasar === "penduduk" ? Math.max(0, a - b) : a;
    const dana = usd * (t.kurs_rata || 0);
    const { tarif, rezim } = tarifTahun(t.tahun);
    return { tahun: t.tahun, dana, tarif, rezim, pajak: dana * S.k * tarif, keyakinan: t.keyakinan };
  });
}

function gambarSimulasi() {
  if (!N?.tahunan?.length) return;
  const H = hitungSimulasi().filter((x) => x.tarif > 0);
  const total = H.reduce((a, x) => a + x.pajak, 0), dana = H.reduce((a, x) => a + x.dana, 0);
  $("total-simulasi").textContent = rupiah(total);
  $("sub-simulasi").textContent = `dari dana keluar sebesar ${rupiah(dana)} dengan perputaran ${bilangan(S.k)}× per tahun, skenario ${S.sk}`;
  $("nilai-perputaran").textContent = `${bilangan(S.k)}×`;
  const data = H.map((x) => ({ label: x.tahun, nilai: x.pajak, catatan: `Dana keluar ${rupiah(x.dana)}, tarif rata-rata ${persen(x.tarif, 2)}` }));
  batang($("grafik-simulasi"), data, { warna: "var(--keluar)", aria: "Indikasi potensi pajak per tahun hasil simulasi", judulTip: (d) => `Tahun ${d.label}`, namaNilai: "Indikasi pajak" });
  $("tabel-simulasi").replaceChildren(
    el("thead", {}, el("tr", {}, el("th", {}, "Tahun"), el("th", { class: "ka" }, S.dasar === "penduduk" ? "Dana milik penduduk yang keluar" : "Seluruh arus keluar"), el("th", {}, "Ketentuan"), el("th", { class: "ka" }, "Tarif rata-rata"), el("th", { class: "ka" }, "Indikasi pajak"), el("th", {}, "Keyakinan"))),
    el("tbody", {}, H.map((x) => el("tr", {}, el("td", { class: "nama" }, x.tahun), el("td", { class: "ka" }, rupiah(x.dana)),
      el("td", {}, x.rezim.join(" dan ")),
      el("td", { class: "ka" }, persen(x.tarif, 2)), el("td", { class: "ka" }, rupiah(x.pajak)), el("td", {}, x.keyakinan)))),
    el("tfoot", {}, el("tr", {}, el("td", { class: "nama" }, "Jumlah"), el("td", { class: "ka" }, rupiah(dana)), el("td"), el("td"), el("td", { class: "ka" }, rupiah(total)), el("td"))));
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
  saatTerlihat($("grafik-simulasi"), gambarSimulasi);
  addEventListener("resize", () => { clearTimeout(pasangSimulasi.t); pasangSimulasi.t = setTimeout(gambarSimulasi, 180); });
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
  pasangUngkap();
}

mulai();
