// Halaman ringkasan: membaca data/neraca.json dan menggambar seluruh bagian.
import { rupiah, dolar, sumbu, bilangan, persen, persenPorsi, tanggal, el, svg, yakin, ambilJson, buatTip, barisTip } from "./umum.js";
import { pasang, ikon, hitungNaik, pasangSegmen, pasangTab, pasangUngkap, saatTerlihat, salin, muat, statusData, REPO } from "./antarmuka.js";
import { arusPahlawan } from "./arus.js";
import { pIdEfektif } from "../inti/model.js";

const SK = ["rendah", "tengah", "tinggi"];
const NAMA_RANTAI = { ethereum: "Ethereum", polygon: "Polygon", arbitrum: "Arbitrum", base: "Base", optimism: "OP Mainnet", bsc: "BNB Chain", avalanche: "Avalanche", tron: "TRON", solana: "Solana", bitcoin: "Bitcoin", litecoin: "Litecoin", stellar: "Stellar", xrpl: "XRP Ledger", algorand: "Algorand", cardano: "Cardano" };
const JENIS = { asing: "Exchange luar negeri", id: "Exchange lokal", protokol: "Protokol", risiko: "Risiko" };
const keadaan = { def: "A", mata: "idr" };
let N = null;

const $ = (id) => document.getElementById(id);
const $k = (k) => document.querySelector(`[data-k="${k}"]`);
const uang = (x) => (keadaan.mata === "idr" ? rupiah(x) : dolar(x));
const kursT = (t) => (keadaan.mata === "idr" ? t.kurs_rata || 0 : 1);
const nilaiT = (t, arah, s) => t[keadaan.def][arah][s] * kursT(t);
const sisi = (o) => (keadaan.mata === "idr" ? [o.masuk_idr, o.keluar_idr] : [o.masuk, o.keluar]);
const kumulatif = (arah, s) => (keadaan.mata === "idr" ? N.kumulatif_idr : N.kumulatif)[keadaan.def][arah][s];

// ---------------------------------------------------------------------------
// Strip angka

function gambarStrip() {
  for (const [arah, warna] of [["masuk", "var(--masuk)"], ["keluar", "var(--keluar)"], ["bruto", "var(--tinta)"]]) {
    const [lo, mid, hi] = SK.map((s) => kumulatif(arah, s));
    hitungNaik($k(arah), mid, uang);
    $k(`${arah}-sub`).textContent = `rentang ${uang(lo)} sampai ${uang(hi)}`;
    const skala = hi * 1.2 || 1;
    const pita = $k(`${arah}-pita`);
    pita.replaceChildren(el("b", { style: `background:${warna};left:${(lo / skala) * 100}%;width:${((hi - lo) / skala) * 100}%` }), el("em", { style: `background:${warna};left:calc(${(mid / skala) * 100}% - 1.5px)` }));
    pita.title = "Posisi skenario tengah di antara skenario rendah dan tinggi";
  }
  const d = N.cakupan.dompet_id || [];
  const total = d.reduce((a, x) => a + x.alamat, 0), selesai = d.reduce((a, x) => a + x.selesai, 0);
  const p = total ? selesai / total : 0;
  hitungNaik($k("cakupan"), p, (x) => persenPorsi(x, 0));
  $k("cakupan-sub").textContent = `${bilangan(selesai)} dari ${bilangan(total)} wallet, ${bilangan(N.cakupan.transfer_dicatat)} transfer`;
  $k("cakupan-pita").replaceChildren(el("b", { style: `background:var(--hijau);opacity:1;left:0;width:${p * 100}%` }));
}

function stripKosong(berjalan) {
  for (const k of ["masuk", "keluar", "bruto", "cakupan"]) {
    $k(k).replaceChildren(el("span", { style: "color:var(--tinta-3);font-size:22px" }, berjalan ? "Sedang diproses" : "Belum ada data"));
    $k(`${k}-sub`).textContent = berjalan ? "tampil setelah proses selesai" : "menunggu pembaruan data pertama";
    $k(`${k}-pita`).replaceChildren(...(berjalan ? [el("b", { class: "kerangka-muat", style: "left:0;width:100%;opacity:1" })] : []));
  }
}

// ---------------------------------------------------------------------------
// Grafik tahunan: kolom cermin dengan kumis rentang

function gambarTahunan() {
  const wadah = $("grafik-tahunan");
  wadah.replaceChildren();
  const T = N.tahunan;
  const W = Math.max(320, wadah.clientWidth || 1000), H = W < 600 ? 320 : 400;
  const kiri = W < 600 ? 46 : 64, kanan = 8, atas = 18, bawah = 34;
  const tinggiSisi = (H - atas - bawah) / 2, nol = atas + tinggiSisi;
  const maks = Math.max(1, ...T.flatMap((t) => [nilaiT(t, "masuk", "tinggi"), nilaiT(t, "keluar", "tinggi")]));
  const langkah = langkahBulat(maks / 3), puncak = Math.ceil(maks / langkah) * langkah;
  const y = (v) => (v / puncak) * tinggiSisi;
  const pita = (W - kiri - kanan) / T.length, lebar = Math.min(28, pita * 0.46);
  const s = svg("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "Estimasi arus masuk dan keluar per tahun. Angka lengkapnya tersedia di tab Tabel." });
  for (let v = langkah; v <= puncak + 1e-9; v += langkah) for (const tanda of [-1, 1]) {
    const yy = nol - tanda * y(v);
    s.append(svg("line", { class: "kisi-garis", x1: kiri, x2: W - kanan, y1: yy, y2: yy }), svg("text", { x: kiri - 10, y: yy + 4, "text-anchor": "end" }, sumbu(v, keadaan.mata)));
  }
  s.append(svg("text", { class: "label-sisi", x: kiri + 6, y: atas + 12 }, "Masuk"), svg("text", { class: "label-sisi", x: kiri + 6, y: H - bawah - 8 }, "Keluar"));
  const tip = buatTip(wadah);
  const iMax = { masuk: argmax(T, (t) => nilaiT(t, "masuk", "tengah")), keluar: argmax(T, (t) => nilaiT(t, "keluar", "tengah")) };
  T.forEach((t, i) => {
    const cx = kiri + pita * i + pita / 2;
    const g = svg("g", { class: "kolom", tabindex: 0, "aria-label": `${t.tahun}: masuk ${uang(nilaiT(t, "masuk", "tengah"))}, keluar ${uang(nilaiT(t, "keluar", "tengah"))}` });
    g.append(svg("rect", { class: "latar", x: cx - pita / 2 + 3, y: atas, width: pita - 6, height: H - atas - bawah, rx: 8 }));
    for (const [arah, tanda, warna] of [["masuk", 1, "var(--masuk)"], ["keluar", -1, "var(--keluar)"]]) {
      const h = y(nilaiT(t, arah, "tengah"));
      if (h > 0.5) g.append(svg("path", { class: `batang ${tanda > 0 ? "tumbuh-atas" : "tumbuh-bawah"}`, style: `--i:${i}`, fill: warna, d: kolom(cx - lebar / 2, nol - tanda, lebar, Math.max(0.5, h - 1), tanda) }));
      const lo = nol - tanda * y(nilaiT(t, arah, "rendah")), hi = nol - tanda * y(nilaiT(t, arah, "tinggi"));
      if (Math.abs(hi - lo) > 1) g.append(svg("g", { class: "kumis" }, svg("line", { x1: cx, x2: cx, y1: lo, y2: hi }), svg("line", { x1: cx - 4, x2: cx + 4, y1: hi, y2: hi }), svg("line", { x1: cx - 4, x2: cx + 4, y1: lo, y2: lo })));
      if (iMax[arah] === i && h > 0.5) g.append(svg("text", { class: "label-nilai", x: cx, y: tanda > 0 ? Math.min(hi, nol - h) - 8 : Math.max(hi, nol + h) + 18, "text-anchor": "middle" }, uang(nilaiT(t, arah, "tengah"))));
    }
    g.append(svg("rect", { class: "target", x: cx - pita / 2, y: atas, width: pita, height: H - atas - bawah }));
    s.append(g, svg("text", { x: cx, y: H - 10, "text-anchor": "middle" }, pita < 34 ? `’${String(t.tahun).slice(2)}` : t.tahun));
    const tampil = () => {
      wadah.classList.add("redam");
      const k = wadah.getBoundingClientRect(), r = g.getBoundingClientRect();
      const cx0 = r.left - k.left + r.width / 2;
      const geser = r.width / 2 + 128;
      tip.tampil(isiTip(t), cx0 > k.width / 2 ? cx0 - geser : cx0 + geser, Math.max(10, (nol * k.width) / W - 70));
    };
    const sembunyi = () => { wadah.classList.remove("redam"); tip.sembunyi(); };
    g.addEventListener("pointerenter", tampil); g.addEventListener("focus", tampil);
    g.addEventListener("pointerleave", sembunyi); g.addEventListener("blur", sembunyi);
  });
  s.append(svg("line", { class: "dasar", x1: kiri, x2: W - kanan, y1: nol, y2: nol }));
  wadah.prepend(s);
  const th = T.map((t) => t.tahun);
  $("ket-satuan").textContent = `${th[0]}–${th[th.length - 1]}, ${keadaan.mata === "idr" ? "dalam rupiah dengan kurs harian" : "dalam dolar AS nominal"}`;
}

function isiTip(t) {
  const r = (arah) => `${uang(nilaiT(t, arah, "rendah"))} – ${uang(nilaiT(t, arah, "tinggi"))}`;
  return [
    el("div", { class: "judul" }, `Tahun ${t.tahun}`),
    barisTip("var(--masuk-gelap)", "Masuk", uang(nilaiT(t, "masuk", "tengah"))), el("div", { class: "catatan" }, r("masuk")),
    barisTip("var(--keluar-gelap)", "Keluar", uang(nilaiT(t, "keluar", "tengah"))), el("div", { class: "catatan" }, r("keluar")),
    el("div", { class: "kaki-tip" }, `${t.sumber_rasio.includes("sampel") ? `Rasio dihitung dari sampel ${bilangan(t.n_sampel)} counterparty` : "Memakai rasio prior karena belum ada sampel"}. Tingkat keyakinan: ${t.keyakinan}.`),
  ];
}

function kolom(x, y0, w, h, arah) {
  const r = Math.min(5, h, w / 2);
  if (arah > 0) { const yt = y0 - h; return `M${x},${y0}V${yt + r}Q${x},${yt} ${x + r},${yt}H${x + w - r}Q${x + w},${yt} ${x + w},${yt + r}V${y0}Z`; }
  const yb = y0 + h; return `M${x},${y0}V${yb - r}Q${x},${yb} ${x + r},${yb}H${x + w - r}Q${x + w},${yb} ${x + w},${yb - r}V${y0}Z`;
}
const argmax = (a, f) => a.reduce((m, x, i) => (f(x) > f(a[m]) ? i : m), 0);
function langkahBulat(x) { const p = 10 ** Math.floor(Math.log10(x)); const m = x / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p; }

// ---------------------------------------------------------------------------
// Grafik bulanan: dua garis dengan garis silang

function gambarBulanan() {
  const wadah = $("grafik-bulanan");
  wadah.replaceChildren();
  const B = N.bulanan;
  if (!B.length) return;
  const W = Math.max(320, wadah.clientWidth || 1000), H = W < 600 ? 260 : 320;
  const kiri = W < 600 ? 46 : 64, kanan = 12, atas = 14, bawah = 30;
  const maks = Math.max(1, ...B.flatMap((b) => [b.asing_masuk, b.asing_keluar]));
  const langkah = langkahBulat(maks / 4), puncak = Math.ceil(maks / langkah) * langkah;
  const x = (i) => kiri + (B.length === 1 ? 0.5 : i / (B.length - 1)) * (W - kiri - kanan);
  const y = (v) => H - bawah - (v / puncak) * (H - atas - bawah);
  const s = svg("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "Arus bulanan yang teramati dengan exchange luar negeri berlabel, dalam dolar AS" });
  for (let v = 0; v <= puncak + 1e-9; v += langkah) s.append(svg("line", { class: v ? "kisi-garis" : "dasar", x1: kiri, x2: W - kanan, y1: y(v), y2: y(v) }), svg("text", { x: kiri - 10, y: y(v) + 4, "text-anchor": "end" }, sumbu(v, "usd")));
  let xAkhir = -Infinity;
  const tahunAda = new Set();
  B.forEach((b, i) => {
    const th = b.bulan.slice(0, 4);
    if (tahunAda.has(th)) return;
    tahunAda.add(th);
    if (x(i) - xAkhir < 38) return;
    xAkhir = x(i);
    s.append(svg("text", { x: x(i), y: H - 8, "text-anchor": i === 0 ? "start" : "middle" }, th));
  });
  for (const [k, warna] of [["asing_masuk", "var(--masuk)"], ["asing_keluar", "var(--keluar)"]]) {
    const d = B.map((b, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(b[k]).toFixed(1)}`).join("");
    if (k === "asing_masuk") s.append(svg("path", { d: `${d}L${x(B.length - 1)},${y(0)}L${x(0)},${y(0)}Z`, fill: warna, opacity: 0.06 }));
    const p = svg("path", { class: "gambar-garis", d, fill: "none", stroke: warna, "stroke-width": 2, "stroke-linejoin": "round", "stroke-linecap": "round" });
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
  let aktif = B.length - 1;
  const bulanNama = (b) => new Date(`${b.bulan}-01T00:00:00Z`).toLocaleDateString("id-ID", { month: "long", year: "numeric", timeZone: "UTC" });
  const tampil = (i) => {
    aktif = Math.max(0, Math.min(B.length - 1, i));
    const b = B[aktif], xx = x(aktif);
    silang.setAttribute("x1", xx); silang.setAttribute("x2", xx);
    tm.setAttribute("cx", xx); tm.setAttribute("cy", y(b.asing_masuk));
    tk.setAttribute("cx", xx); tk.setAttribute("cy", y(b.asing_keluar));
    const skala = wadah.clientWidth / W;
    const px = xx * skala, gs = 140;
    tip.tampil([el("div", { class: "judul" }, bulanNama(b)), barisTip("var(--masuk-gelap)", "Masuk", dolar(b.asing_masuk)), barisTip("var(--keluar-gelap)", "Keluar", dolar(b.asing_keluar)),
      el("div", { class: "kaki-tip" }, `Transfer dengan wallet tanpa label: masuk ${dolar(b.tak_masuk)}, keluar ${dolar(b.tak_keluar)}`)], px > wadah.clientWidth / 2 ? px - gs : px + gs, 6);
    [silang, tm, tk].forEach((e) => (e.style.opacity = 1));
  };
  const lepas = () => { tip.sembunyi(); [silang, tm, tk].forEach((e) => (e.style.opacity = "")); };
  tangkap.addEventListener("pointermove", (e) => { const r = s.getBoundingClientRect(); const px = ((e.clientX - r.left) / r.width) * W; tampil(Math.round(((px - kiri) / (W - kiri - kanan)) * (B.length - 1))); });
  tangkap.addEventListener("pointerleave", lepas);
  tangkap.addEventListener("focus", () => tampil(aktif));
  tangkap.addEventListener("blur", lepas);
  tangkap.addEventListener("keydown", (e) => { if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); tampil(aktif + (e.key === "ArrowRight" ? 1 : -1)); } });
}

// ---------------------------------------------------------------------------
// Tabel

function gambarTabelTahunan() {
  $("tabel-tahunan").replaceChildren(
    el("caption", {}, `Definisi ${keadaan.def === "A" ? "lokasi exchange" : "domisili pengguna"} dalam ${keadaan.mata === "idr" ? "rupiah" : "dolar AS"}.`),
    el("thead", {}, el("tr", {}, ["Tahun", "Masuk (tengah)", "Rentang masuk", "Keluar (tengah)", "Rentang keluar", "Domestik", "Sumber rasio", "Keyakinan", "Evidence hash"].map((h, i) => el("th", { class: i && i < 6 ? "ka" : null }, h)))),
    el("tbody", {}, N.tahunan.map((r) => el("tr", {},
      el("td", { class: "nama" }, r.tahun),
      el("td", { class: "ka" }, uang(nilaiT(r, "masuk", "tengah"))),
      el("td", { class: "ka redup" }, `${uang(nilaiT(r, "masuk", "rendah"))} – ${uang(nilaiT(r, "masuk", "tinggi"))}`),
      el("td", { class: "ka" }, uang(nilaiT(r, "keluar", "tengah"))),
      el("td", { class: "ka redup" }, `${uang(nilaiT(r, "keluar", "rendah"))} – ${uang(nilaiT(r, "keluar", "tinggi"))}`),
      el("td", { class: "ka" }, uang(r.domestik.tengah * kursT(r))),
      el("td", {}, r.sumber_rasio.includes("sampel") ? `Sampel ${bilangan(r.n_sampel)} counterparty` : "Prior"),
      el("td", {}, yakin(r.keyakinan)),
      el("td", {}, el("button", { class: "salin", type: "button", title: `Salin ${r.bukti_sha256}`, onclick: () => salin(r.bukti_sha256, "Evidence hash berhasil disalin") }, r.bukti_sha256.slice(0, 10), ikon("salin", 14))),
    ))),
  );
}

function gambarAsal() {
  const jumlah = (f) => N.tahunan.reduce((a, t) => a + f(t) * kursT(t), 0);
  const berlabel = jumlah((t) => t.berlabel_asing.masuk + t.berlabel_asing.keluar);
  const totalA = jumlah((t) => t.A.masuk.tengah + t.A.keluar.tengah);
  const baris = [
    ["lintas", "Exchange luar negeri berlabel", "Tercatat langsung di blockchain dan dihitung penuh pada definisi lokasi exchange.", berlabel],
    ["lintas-model", "Wallet tanpa label yang terhubung ke luar negeri", "Mencakup deposit address exchange luar negeri dan wallet pribadi milik bukan penduduk. Nilainya diperkirakan dari sampel.", Math.max(0, totalA - berlabel)],
    ["dikecualikan", "Arus domestik", "Transfer antar-exchange lokal dan ke wallet pribadi milik penduduk. Tidak dihitung sebagai arus lintas negara.", jumlah((t) => t.domestik.tengah)],
    ["dikecualikan", "Arus dengan protokol", "Transfer dengan bridge, DeFi, mixer, dan alamat berisiko. Negara asal atau tujuannya tidak dapat ditentukan.", jumlah((t) => t.protokol.masuk + t.protokol.keluar)],
  ];
  const maks = Math.max(1, ...baris.map((b) => b[3]));
  const daftar = baris.map(([jenis, nama, ket, v]) => {
    const isi = el("div", { class: "isi" });
    const li = el("li", { "data-jenis": jenis }, el("div", { class: "lbl" }, nama, el("small", {}, ket)), el("div", { class: "jalur", "aria-hidden": "true" }, isi), el("div", { class: "nilai" }, uang(v)));
    li._lebar = `${(v / maks) * 100}%`; li._isi = isi;
    return li;
  });
  $("asal").replaceChildren(...daftar);
  saatTerlihat($("asal"), () => daftar.forEach((li, i) => setTimeout(() => (li._isi.style.width = li._lebar), i * 90)));
}

const urutLawan = { kunci: "total", turun: true };
function gambarLawan() {
  const cari = $("cari-lawan").value.trim().toLowerCase();
  const jenis = document.querySelector('#saring-lawan [aria-pressed="true"]').dataset.j;
  let baris = N.lawan_terbesar.map((l) => { const [m, k] = sisi(l); return { ...l, m, k, total: m + k, tampil: l.jenis === "protokol" ? `Protokol ${l.id}` : l.nama }; });
  baris = baris.filter((l) => (!jenis || l.jenis === jenis) && (!cari || `${l.tampil} ${l.yurisdiksi}`.toLowerCase().includes(cari)));
  baris.sort((a, b) => { const va = a[urutLawan.kunci], vb = b[urutLawan.kunci]; const c = typeof va === "string" ? va.localeCompare(vb) : va - vb; return urutLawan.turun ? -c : c; });
  const maks = Math.max(1, ...N.lawan_terbesar.map((l) => Math.max(...sisi(l))));
  const kepala = (teks, kunci, ka) => el("th", { class: ka ? "ka" : null, "aria-sort": urutLawan.kunci === kunci ? (urutLawan.turun ? "descending" : "ascending") : null },
    el("button", { type: "button", onclick: () => { urutLawan.turun = urutLawan.kunci === kunci ? !urutLawan.turun : true; urutLawan.kunci = kunci; gambarLawan(); } }, teks, ikon("urut", 14)));
  $("tabel-lawan").replaceChildren(
    el("thead", {}, el("tr", {}, kepala("Counterparty", "tampil"), el("th", {}, "Jenis"), kepala("Negara", "yurisdiksi"), kepala("Masuk ke exchange lokal", "m", true), kepala("Keluar dari exchange lokal", "k", true))),
    el("tbody", {}, baris.length ? baris.map((l) => el("tr", {},
      el("td", { class: "nama" }, l.tampil),
      el("td", {}, el("span", { class: "lencana", "data-s": l.jenis }, JENIS[l.jenis] || l.jenis)),
      el("td", {}, l.yurisdiksi),
      el("td", { class: "ka" }, el("div", { class: "batang-sel" }, uang(l.m), el("i", { style: `width:${Math.max(2, (l.m / maks) * 90)}px` }))),
      el("td", { class: "ka" }, el("div", { class: "batang-sel" }, uang(l.k), el("i", { class: "keluar", style: `width:${Math.max(2, (l.k / maks) * 90)}px` })))))
      : el("tr", {}, el("td", { colspan: 5, class: "kosong-tabel" }, N.lawan_terbesar.length ? "Tidak ada counterparty yang sesuai dengan kata kunci ini." : "Riwayat yang sudah terkumpul belum memuat transfer dengan exchange atau protokol berlabel."))),
  );
}

function gambarCakupan() {
  const c = N.cakupan, d = c.dompet_id || [];
  const metrik = [
    ["Transfer tercatat", bilangan(c.transfer_dicatat)],
    ["Transfer yang belum memiliki data harga", bilangan(c.transfer_tak_bernilai)],
    ["Alamat berlabel dalam registri", bilangan(c.label_total)],
    ["Counterparty dalam sampel", c.sampel ? bilangan((c.sampel.baru || 0) + (c.sampel.tersimpan || 0)) : "–"],
  ];
  $("metrik-cakupan").replaceChildren(...metrik.map(([k, v]) => el("div", {}, el("dt", {}, k), el("dd", {}, v))));
  const meter = [];
  $("kemajuan-entitas").replaceChildren(...[...d].sort((a, b) => b.alamat - a.alamat).map((x) => {
    const i = el("i");
    meter.push([i, x.alamat ? x.selesai / x.alamat : 0]);
    return el("li", {}, el("div", { class: "atas" }, el("b", {}, x.nama), el("span", {}, `${bilangan(x.selesai)} dari ${bilangan(x.alamat)} wallet selesai`)), el("div", { class: "meter" }, i));
  }));
  saatTerlihat($("kemajuan-entitas"), () => meter.forEach(([i, p], k) => setTimeout(() => (i.style.width = `${p * 100}%`), k * 70)));
  ambilJson("data/audit.json").then((a) => {
    const NAMA = { lengkap: "Lengkap", sebagian: "Sebagian", gagal: "Gagal", "tidak diketahui": "Tidak diketahui" };
    const w = $("ringkas-audit");
    w.replaceChildren(
      el("div", { class: "ra-kepala" }, el("b", {}, "Pembaruan terakhir"), el("span", { class: "lencana-audit", "data-s": a.status }, NAMA[a.status] || a.status)),
      el("p", {}, a.judul),
      el("ol", { class: "ra-riwayat", "aria-label": "Status jalan-jalan terakhir" }, ...a.riwayat.slice(-30).map((r) => el("li", { "data-s": r.status, title: `${tanggal(r.tanggal)}: ${NAMA[r.status] || r.status}` }))),
      el("a", { href: "audit.html", class: "tautan-panah" }, "Lihat audit: sumber, panggilan gagal, dan dampaknya"));
    w.hidden = false;
  }).catch(() => {});
  const rantai = Object.entries(N.per_rantai).sort((a, b) => b[1].masuk + b[1].keluar - a[1].masuk - a[1].keluar);
  $("tabel-rantai").replaceChildren(
    el("thead", {}, el("tr", {}, el("th", {}, "Chain"), el("th", { class: "ka" }, "Masuk"), el("th", { class: "ka" }, "Keluar"), el("th", { class: "ka" }, "Transfer"))),
    el("tbody", {}, rantai.map(([r, v]) => { const [m, k] = sisi(v); return el("tr", {}, el("td", { class: "nama" }, NAMA_RANTAI[r] || r), el("td", { class: "ka" }, uang(m)), el("td", { class: "ka" }, uang(k)), el("td", { class: "ka" }, bilangan(v.n))); })));
  const total = N.per_aset.reduce((a, x) => a + x.usd, 0);
  $("tabel-aset").replaceChildren(
    el("thead", {}, el("tr", {}, el("th", {}, "Aset"), el("th", { class: "ka" }, "Porsi nilai"))),
    el("tbody", {}, N.per_aset.slice(0, 8).map((a) => { const p = total ? a.usd / total : 0; return el("tr", {}, el("td", { class: "nama" }, a.simbol), el("td", { class: "ka" }, el("div", { class: "batang-sel" }, persen(p, 1), el("i", { style: `width:${Math.max(2, p * 120)}px;background:var(--tinta-2)` })))); })));
}

// ---------------------------------------------------------------------------
// Pembanding: dari nilai transaksi OJK ke arus lintas negara

const kebalikan = { rendah: "tinggi", tengah: "tengah", tinggi: "rendah" };
const K = { parameter: null, pembanding: null, entitas: null, taksiran: null, label: null };
const seriPembanding = () => K.pembanding?.seri || N?.pembanding || [];
const paramM = () => K.parameter?.pangsa_volume_tercakup || null;
const keUang = (idr, kurs) => (keadaan.mata === "idr" ? idr : kurs ? idr / kurs : null);
const tampil = (x) => (x == null || !Number.isFinite(x) ? el("span", { class: "redup" }, "–") : uang(x));
const rentangUang = (a, b) => `${uang(a)} – ${uang(b)}`;
// dalam kalimat, rentang ditulis dengan "sampai"; tanda pisah hanya di sel tabel dan label
const rentangKalimat = (a, b) => `${uang(a)} sampai ${uang(b)}`;

/** Bruto on-chain teramati per tahun (IDR) dan faktor untuk memotong tahun berjalan sampai bulan tertentu. */
function brutoTahun(th, sampai = null) {
  const t = N.tahunan.find((x) => x.tahun === th);
  if (!t) return null;
  const bln = (N.bulanan || []).filter((b) => b.bulan.startsWith(th));
  const total = (b) => b.asing_masuk + b.asing_keluar + b.id + b.protokol + b.tak_masuk + b.tak_keluar;
  const semua = bln.reduce((a, b) => a + total(b), 0);
  const potong = sampai ? bln.filter((b) => b.bulan <= sampai).reduce((a, b) => a + total(b), 0) : semua;
  const f = semua > 0 ? potong / semua : 1;
  const usd = (t.bruto_teramati?.usd ?? semua) * f;
  return { t, f, usd, idr: (t.bruto_teramati?.idr ?? semua * (t.kurs_rata || 0)) * f };
}

function barisBanding() {
  const ojk = seriPembanding().find((x) => x.id === "ojk-transaksi");
  const m = paramM();
  if (!ojk) return [];
  return ojk.nilai.map((v) => {
    const b = brutoTahun(v.periode, v.sampai || null);
    if (!b || !b.t.kurs_rata) return { tahun: v.periode, v, ada: false };
    const t = b.t, kurs = t.kurs_rata;
    const X = Object.fromEntries(SK.map((s) => [s, (t[keadaan.def].masuk[s] + t[keadaan.def].keluar[s]) * kurs * b.f]));
    const pasar = m ? Object.fromEntries(SK.map((s) => [s, X[s] / m[s]])) : null;
    return { tahun: v.periode, v, ada: true, kurs, V: v.nilai, G: b.idr, X, pasar, m, catatan: v.catatan || null };
  });
}

function gambarTangga(r) {
  const wadah = $("tangga-banding");
  if (!r?.ada) { wadah.replaceChildren(el("li", { class: "kosong-tabel" }, "Data on-chain untuk tahun ini belum tersedia.")); $("simpul-banding").hidden = true; return; }
  const k = r.kurs, m = r.m;
  const langkah = [
    { nama: "Nilai transaksi di seluruh exchange berizin", ket: `Laporan OJK${r.catatan ? `, ${r.catatan}` : ""}. Sebagian besar terjadi di order book, bukan di blockchain.`, x: r.V, warna: "var(--banding)" },
    m && { nama: "Bagian yang terjadi di exchange dengan wallet berlabel", ket: `Indodax, Reku, dan Pluang, sekitar ${persen(m.tengah, 0)} dari volume nasional (asumsi, keyakinan rendah).`, x: r.V * m.tengah, warna: "#C79BC4" },
    { nama: "Arus on-chain bruto di wallet exchange itu", ket: "Seluruh setoran dan penarikan yang tercatat di blockchain, dari dan ke pihak mana pun.", x: r.G, warna: "var(--tinta-2)" },
    { nama: "Estimasi arus lintas negara dari wallet yang teramati", ket: `Definisi ${keadaan.def === "A" ? "lokasi exchange" : "domisili pengguna"}, skenario tengah.`, x: r.X.tengah, warna: "var(--masuk)" },
    r.pasar && { nama: "Estimasi arus lintas negara untuk seluruh pasar", ket: `Lintas negara teramati dibagi porsi pasar yang tercakup. Rentangnya ${rentangKalimat(keUang(r.pasar.rendah, k), keUang(r.pasar.tinggi, k))}.`, x: r.pasar.tengah, rendah: r.pasar.rendah, tinggi: r.pasar.tinggi, warna: "var(--keluar)", sorot: true },
  ].filter(Boolean);
  const maks = Math.log10(r.V), min = Math.log10(Math.max(1, Math.min(...langkah.map((l) => l.rendah || l.x))) / 3);
  const lebar = (x) => `${Math.max(1.5, ((Math.log10(Math.max(x, 1)) - min) / (maks - min)) * 100)}%`;
  wadah.replaceChildren(...langkah.map((l, i) => el("li", { class: l.sorot ? "sorot" : "", style: `--i:${i}` },
    el("div", { class: "tangga-teks" }, el("b", {}, l.nama), el("small", {}, l.ket)),
    el("div", { class: "tangga-batang" },
      el("div", { class: "rel" },
        l.rendah ? el("span", { class: "rentang", style: `left:${lebar(l.rendah)};width:calc(${lebar(l.tinggi)} - ${lebar(l.rendah)})` }) : null,
        el("i", { style: `--w:${lebar(l.x)};background:${l.warna}` }))),
    el("div", { class: "tangga-nilai" }, el("b", {}, uang(keUang(l.x, k))), el("small", {}, i === 0 ? "100%" : `${persenKecil(l.x / r.V)} dari nilai transaksi`)))));
  requestAnimationFrame(() => wadah.classList.add("jalan"));
  const s = $("simpul-banding");
  s.hidden = false;
  s.replaceChildren(el("p", {},
    el("strong", {}, `Pada ${r.tahun}, `),
    `arus on-chain yang teramati setara ${persenKecil(r.G / (r.V * (m?.tengah || 1)))} dari nilai transaksi exchange yang tercakup. Selisih sebesar ini terutama karena beda konsep: jual beli di order book tidak tercatat di blockchain. `,
    r.pasar ? `Setelah diskalakan ke seluruh pasar, arus lintas negara diperkirakan ${rentangKalimat(keUang(r.pasar.rendah, k), keUang(r.pasar.tinggi, k))}, atau ${persenKecil(r.pasar.rendah / r.V)} sampai ${persenKecil(r.pasar.tinggi / r.V)} dari nilai transaksi nasional. Keyakinannya rendah karena angka ini bergantung pada asumsi porsi pasar.` : ""));
}
const persenKecil = (x) => (x >= 0.1 ? persen(x, 0) : x >= 0.01 ? persen(x, 1) : persen(x, 2));

function gambarBanding() {
  const R = barisBanding();
  const pilih = $("pilih-tahun-banding");
  if (!pilih.options.length) {
    const ada = R.filter((r) => r.ada);
    const lengkap = ada.filter((r) => !r.catatan);
    pilih.replaceChildren(...ada.map((r) => el("option", { value: r.tahun }, r.catatan ? `${r.tahun} (${r.catatan})` : r.tahun)));
    pilih.value = (lengkap.at(-1) || ada.at(-1))?.tahun || "";
    pilih.addEventListener("change", () => gambarTangga(barisBanding().find((r) => r.tahun === pilih.value)));
  }
  gambarTangga(R.find((r) => r.tahun === pilih.value));
  const ojk = seriPembanding().find((x) => x.id === "ojk-transaksi");
  $("tabel-banding").replaceChildren(
    el("caption", {}, `Nilai transaksi menurut ${ojk?.sumber || "OJK"}. Estimasi on-chain memakai definisi ${keadaan.def === "A" ? "lokasi exchange" : "domisili pengguna"}; ${keadaan.mata === "idr" ? "nilai dolar dikonversi dengan kurs rata-rata tahunan" : "nilai rupiah dikonversi ke dolar dengan kurs rata-rata tahunan"}. ${(() => { const s = R.find((r) => r.v?.sampai); if (!s) return ""; const [th, bl] = s.v.sampai.split("-"); return `Untuk ${th}, arus on-chain dipotong sampai ${["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"][+bl - 1]} agar periodenya sama dengan data OJK.`; })()}`),
    el("thead", {}, el("tr", {}, el("th", {}, "Tahun"), el("th", { class: "ka" }, "Nilai transaksi exchange berizin"), el("th", { class: "ka" }, "Arus on-chain teramati"), el("th", { class: "ka" }, "Lintas negara teramati"), el("th", { class: "ka" }, "Lintas negara, seluruh pasar"), el("th", { class: "ka" }, "Terhadap nilai transaksi"), el("th", {}, "Sumber"))),
    el("tbody", {}, R.map((r) => {
      const k = r.kurs;
      return el("tr", {}, el("td", { class: "nama" }, r.tahun, r.catatan ? el("small", { class: "sub-sel", title: r.v.rincian || null }, r.catatan) : null),
        el("td", { class: "ka" }, keadaan.mata === "idr" ? rupiah(r.v.nilai) : k ? dolar(r.v.nilai / k) : el("span", { class: "redup" }, "–")),
        el("td", { class: "ka" }, r.ada ? tampil(keUang(r.G, k)) : el("span", { class: "redup" }, "belum tersedia")),
        el("td", { class: "ka" }, r.ada ? tampil(keUang(r.X.tengah, k)) : "–"),
        el("td", { class: "ka" }, r.ada && r.pasar ? el("span", {}, el("b", {}, uang(keUang(r.pasar.tengah, k))), el("small", { class: "sub-sel" }, rentangUang(keUang(r.pasar.rendah, k), keUang(r.pasar.tinggi, k)))) : "–"),
        el("td", { class: "ka" }, r.ada && r.pasar ? el("div", { class: "batang-sel" }, persenKecil(r.pasar.tengah / r.V), el("i", { style: `width:${Math.min(90, (r.pasar.tengah / r.V) * 900)}px;background:var(--keluar)` })) : "–"),
        el("td", {}, el("a", { href: r.v.url, rel: "noopener" }, new URL(r.v.url).hostname.replace(/^www\./, ""))));
    })));
  gambarSebab(R);
  gambarBandingLain();
}

function gambarSebab(R) {
  const r = R.filter((x) => x.ada && !x.catatan).at(-1);
  const lokal = (K.entitas?.entitas || []).filter((e) => e.yurisdiksi === "ID" && e.jenis === "pedagang" && e.izin && !/tidak tercantum/.test(e.izin));
  const d = N.cakupan?.dompet_id || [];
  const berlabel = d.filter((x) => x.alamat > 0);
  const selesai = d.reduce((a, x) => a + x.selesai, 0), total = d.reduce((a, x) => a + x.alamat, 0);
  const chain = K.pembanding?.cakupan_chain;
  const butir = [
    ["Beda konsep", `Nilai transaksi OJK menghitung setiap jual beli di order book, termasuk perdagangan berulang dengan dana yang sama. Hanya setoran dan penarikan yang tercatat di blockchain. ${r ? `Pada ${r.tahun}, arus on-chain teramati hanya ${persenKecil(r.G / (r.V * (r.m?.tengah || 1)))} dari nilai transaksi exchange yang tercakup.` : ""} Bagian ini bukan kekurangan data, melainkan sifat datanya.`],
    ["Cakupan exchange", `Baru ${berlabel.length} dari ${lokal.length || 28} exchange berizin yang wallet-nya memiliki label publik. Tokocrypto menyimpan aset di wallet Binance sejak 2023, sementara aset nasabah exchange lain semakin banyak dititipkan di kustodian (ICC dan Arganis, sebelumnya juga Tennet sampai izinnya dicabut pada Maret 2026) yang wallet-nya belum berlabel.`],
    ["Cakupan chain", chain?.teks || "Situs ini belum menarik data Dogecoin, Sui, EOS, dan Linea, padahal exchange lokal juga memakai chain itu."],
    ["Kelengkapan riwayat", total ? `Riwayat transaksi sudah lengkap untuk ${bilangan(selesai)} dari ${bilangan(total)} wallet berlabel (${persenPorsi(selesai / total, 0)}). Sisanya ditarik bertahap setiap hari.` : "Riwayat transaksi masih ditarik bertahap setiap hari."],
    ["Saluran di luar exchange lokal", "Transaksi P2P, pembelian dengan kartu, dan jual beli langsung di exchange luar negeri tidak pernah lewat wallet exchange lokal, jadi tidak tertangkap metode ini. Saluran ini dihitung terpisah di halaman Pajak lewat pendekatan pangsa platform."],
  ];
  // Visual kecil per sebab: angka yang mendasari kalimatnya, supaya besar-kecilnya langsung terbaca.
  const rasioKonsep = r ? r.G / (r.V * (r.m?.tengah || 1)) : null;
  const meter = (nilai, label, warna) => nilai == null ? null : el("div", { class: "sebab-meter", style: `--p:${Math.max(0.02, Math.min(1, nilai))};--w:${warna}` },
    el("span", { class: "sebab-meter-isi" }), el("small", {}, label));
  const titik = (ada, semua) => el("div", { class: "sebab-titik", role: "img", "aria-label": `${ada} dari ${semua}` },
    ...Array.from({ length: semua }, (_, i) => el("i", { class: i < ada ? "ada" : null, style: `--i:${i}` })));
  const CHAIN_BARU = ["BNB Chain", "Avalanche", "Solana", "Litecoin", "Stellar", "XRP Ledger", "Algorand", "Cardano"];
  const CHAIN_BELUM = ["Dogecoin", "Sui", "EOS", "Linea"];
  const visual = [
    { ikon: "timbang", warna: "var(--masuk)", sifat: "Sifat data", v: meter(rasioKonsep, rasioKonsep == null ? "" : `on-chain ${persenKecil(rasioKonsep)} dari nilai transaksi`, "var(--masuk)") },
    { ikon: "gedung", warna: "var(--lokal)", sifat: "Cakupan", v: titik(berlabel.length, lokal.length || 28) },
    { ikon: "rantai", warna: "var(--banding)", sifat: "Cakupan", v: el("div", { class: "sebab-chip" }, ...CHAIN_BARU.map((c) => el("span", { class: "baru", title: "Ditarik sejak 17 Desember 2026" }, c)), ...CHAIN_BELUM.map((c) => el("span", { class: "belum", title: "Belum ditarik" }, c))) },
    { ikon: "jam", warna: "var(--keluar)", sifat: "Cakupan", v: total ? meter(selesai / total, `${persenPorsi(selesai / total, 0)} wallet lengkap`, "var(--keluar)") : null },
    { ikon: "jaringan", warna: "var(--tinta-2)", sifat: "Sifat data", v: el("div", { class: "sebab-chip" }, ...["P2P", "Kartu", "Exchange luar negeri langsung"].map((c) => el("span", { class: "luar" }, c))) },
  ];
  $("sebab-selisih").replaceChildren(...butir.map(([j, t], i) => el("li", { style: `--warna:${visual[i].warna};--i:${i}` },
      el("div", { class: "sebab-kepala" }, el("span", { class: "sebab-ikon" }, ikon(visual[i].ikon, 20)), el("span", { class: "sebab-no" }, `0${i + 1}`), el("span", { class: "sebab-jenis" }, visual[i].sifat)),
      el("b", {}, j), visual[i].v, el("p", {}, t))),
    el("li", { class: "solusi" }, el("span", { class: "sebab-ikon" }, ikon("centang", 22)), el("div", {}, el("b", {}, "Yang dilakukan"), el("p", {}, "Estimasi sekarang diskalakan ke seluruh pasar berdasarkan porsi volume exchange yang tercakup, lengkap dengan rentang dan tingkat keyakinannya. Selisih ini paling cepat tertutup bila daftar wallet diminta dari OJK, exchange, dan kustodian, atau ditambahkan lewat formulir usulan label."))));
}

const KELOMPOK_BANDING = {
  "chainalysis-diterima": "riset", "chainalysis-peringkat": "riset",
  "ojk-konsumen": "ojk", "ojk-derivatif": "ojk",
  "ppatk-judol": "hukum", "ppatk-penipuan": "hukum",
  "por-lokal": "por",
};
const NAMA_KELOMPOK = { semua: "Semua", riset: "Riset on-chain", ojk: "Statistik OJK", por: "Proof of Reserves", hukum: "PPATK" };
let saringBanding = "semua";

function gambarBandingLain() {
  const tahun = new Map(N.tahunan.map((t) => [t.tahun, t]));
  const kursRata = (...th) => { const k = th.map((x) => tahun.get(x)?.kurs_rata).filter(Boolean); return k.length ? k.reduce((a, b) => a + b, 0) / k.length : null; };
  const seri = seriPembanding().filter((x) => !["ojk-transaksi", "ojk-transaksi-bulanan"].includes(x.id));
  $("ket-banding-lain").textContent = `Semua nilai ditampilkan dalam ${keadaan.mata === "idr" ? "rupiah" : "dolar AS"} sesuai pilihan mata uang di atas. Konversi memakai kurs rata-rata periode yang sama, dan nilai aslinya ditampilkan di bawah angka.`;
  const kartu = [];
  for (const sr of seri) for (const v of sr.nilai) {
    if (sr.satuan === "peringkat") {
      // Satu kartu: peringkat terakhir, riwayatnya, dan catatan metodologi.
      if (v !== sr.nilai.at(-1)) continue;
      kartu.push(el("li", { class: "kb-peringkat", "data-k": KELOMPOK_BANDING[sr.id] || "riset" },
        el("div", { class: "kb-kepala" }, el("span", { class: "kb-periode" }, v.periode), el("a", { href: v.url, rel: "noopener" }, v.sumber || sr.sumber)),
        el("b", { class: "kb-nilai" }, `ke-${v.nilai}${v.dari ? ` dari ${v.dari} negara` : ""}`),
        el("p", {}, sr.nama),
        el("ol", { class: "kb-riwayat", "aria-label": "Peringkat per tahun" }, ...sr.nilai.map((x) => el("li", { class: x === v ? "kini" : null }, el("a", { href: x.url, rel: "noopener" }, el("small", {}, x.periode.slice(0, 4)), el("b", {}, `ke-${x.nilai}`))))),
        v.catatan ? el("p", { class: "kb-banding" }, v.catatan) : null,
        el("p", { class: "kb-banding" }, sr.catatan)));
      continue;
    }
    let kurs = null, est = null, ketEst = null;
    if (sr.id === "chainalysis-diterima") {
      kurs = kursRata("2023", "2024");
      const t23 = tahun.get("2023"), t24 = tahun.get("2024");
      if (t23 && t24 && v.nilai) {
        const m = (t) => t[keadaan.def].masuk.tengah;
        est = (m(t23) + m(t24)) / 2; // perkiraan Jul 2023–Jun 2024 dari dua setengah tahun
        ketEst = `Arus masuk lintas negara situs ini pada periode yang kira-kira sama (separuh 2023 ditambah separuh 2024): ${uang(keadaan.mata === "idr" ? est * kurs : est)}, atau ${persenKecil(est / v.nilai)} dari angka Chainalysis.`;
      }
    } else if (sr.id === "ppatk-judol") kurs = kursRata(v.periode);
    else if (sr.id === "por-lokal") kurs = v.kurs || kursRata((v.periode.match(/20\d\d/) || [])[0]);
    else if (sr.satuan === "IDR") kurs = kursRata((String(v.periode).match(/20\d\d/) || [])[0]);
    const asli = sr.satuan === "USD" ? dolar(v.nilai) : sr.satuan === "IDR" ? rupiah(v.nilai) : null;
    const nilaiTampil = v.nilai == null ? (v.nilai_teks || "–")
      : sr.satuan === "peringkat" ? `ke-${v.nilai}${v.dari ? ` dari ${v.dari} negara` : ""}`
      : sr.satuan === "orang" ? `${bilangan(v.nilai / 1e6)} juta ${/akun/.test(v.periode) ? "akun" : "orang"}`
      : sr.satuan === "USD" ? (keadaan.mata === "idr" ? (kurs ? rupiah(v.nilai * kurs) : asli) : asli)
      : (keadaan.mata === "idr" ? asli : kurs ? dolar(v.nilai / kurs) : asli);
    const dikonversi = v.nilai != null && kurs && ((sr.satuan === "USD" && keadaan.mata === "idr") || (sr.satuan === "IDR" && keadaan.mata === "usd"));
    kartu.push(el("li", { "data-k": KELOMPOK_BANDING[sr.id] || "riset" },
      el("div", { class: "kb-kepala" }, el("span", { class: "kb-periode" }, v.periode), el("a", { href: v.url, rel: "noopener" }, v.sumber || sr.sumber)),
      el("b", { class: "kb-nilai" }, nilaiTampil),
      dikonversi ? el("small", { class: "kb-asli" }, v.kurs ? `nilai asli ${asli}, ${v.catatan_kurs || `kurs Rp${bilangan(Math.round(kurs))} per dolar`}` : `nilai asli ${asli}, kurs rata-rata Rp${bilangan(Math.round(kurs))} per dolar`) : null,
      el("p", {}, sr.nama),
      ketEst ? el("p", { class: "kb-banding" }, ketEst) : sr.id === "ppatk-judol" ? el("p", { class: "kb-banding" }, "Tidak bisa dibandingkan langsung dengan estimasi situs ini karena juga mencakup kripto yang dibeli di dalam negeri.") : sr.id === "ojk-konsumen" ? el("p", { class: "kb-banding" }, "Dipakai sebagai salah satu dasar asumsi residensi wallet tanpa label.") : v.catatan && sr.satuan === "peringkat" ? el("p", { class: "kb-banding" }, `${v.catatan} ${sr.catatan}`) : sr.satuan === "peringkat" ? null : sr.catatan ? el("p", { class: "kb-banding" }, sr.catatan) : null));
  }
  const daftar = $("tabel-banding-lain");
  daftar.replaceChildren(...kartu);
  const terap = () => kartu.forEach((k, i) => {
    const tampil = saringBanding === "semua" || k.dataset.k === saringBanding;
    k.hidden = !tampil;
    if (tampil) { k.style.setProperty("--i", String(i)); k.classList.remove("muncul-kartu"); void k.offsetWidth; k.classList.add("muncul-kartu"); }
  });
  const seg = $("saring-banding");
  if (seg && !seg.dataset.siap) {
    seg.dataset.siap = "1";
    const ada = new Set(kartu.map((k) => k.dataset.k));
    seg.replaceChildren(...Object.entries(NAMA_KELOMPOK).filter(([k]) => k === "semua" || ada.has(k)).map(([k, n]) =>
      el("button", { type: "button", "data-k": k, "aria-pressed": String(k === saringBanding) }, n,
        k === "semua" ? null : el("small", { class: "jumlah-k" }, String(kartu.filter((x) => x.dataset.k === k).length)))));
    pasangSegmen(seg, (b) => { saringBanding = b.dataset.k; gambarBandingLain(); });
  }
  terap();
}

// ---------------------------------------------------------------------------
// Asumsi

function asal(teks, rujukan = []) {
  return el("details", { class: "asal-asumsi" }, el("summary", {}, "Asal angka", el("small", {}, "klik untuk membuka")),
    el("p", {}, teks),
    rujukan.length ? el("ul", {}, ...rujukan.map((r) => el("li", {}, el("a", { href: r.url, rel: "noopener" }, r.judul)))) : null);
}

// Arti label di bawah nama exchange pada tabel porsi pengguna Indonesia.
const JENIS_BUKTI = {
  teramati: { label: "Indonesia terlihat di data", ket: "Indonesia muncul langsung di daftar lima negara pengunjung terbanyak, jadi angka tengah adalah pangsa yang teramati." },
  "batas-global": { label: "Indonesia di luar lima besar", ket: "Indonesia tidak masuk lima besar, jadi porsinya pasti lebih kecil dari negara peringkat kelima. Angka itu dipakai sebagai batas atas." },
  "batas-barat": { label: "Pengunjung didominasi negara Barat", ket: "Lima besar pengunjungnya negara Barat, jadi porsi Indonesia dianggap sangat kecil." },
  "tanpa-data": { label: "Tanpa data kunjungan", ket: "Data pangsa kunjungan per negara tidak tersedia, jadi angka memakai asumsi umum." },
};
const ARTI_YAKIN = { tinggi: "Keyakinan tinggi", sedang: "Keyakinan sedang", rendah: "Keyakinan rendah" };
function selNamaExchange(l) {
  const b = l.bukti_p;
  if (!b) return el("td", { class: "nama" }, l.nama);
  const j = JENIS_BUKTI[b.aturan] || { label: b.aturan, ket: "" };
  return el("td", { class: "nama sel-exchange" }, el("b", {}, l.nama),
    el("span", { class: "label-bukti" },
      el("span", { class: "lencana-yakin", "data-y": b.keyakinan, title: `${ARTI_YAKIN[b.keyakinan] || b.keyakinan}. ${j.ket}` }, ARTI_YAKIN[b.keyakinan] || b.keyakinan),
      el("small", { title: j.ket }, j.label)));
}

function rataSampel(kelas) {
  const T = K.taksiran?.taksiran || {};
  const out = { masuk: { n: 0, t: 0, x: 0 }, keluar: { n: 0, t: 0, x: 0 } };
  for (const [kunci, v] of Object.entries(T)) {
    const arah = kunci.split("|")[2];
    if (!out[arah] || !(v.total > 0)) continue;
    out[arah].n += 1; out[arah].t += v.total; out[arah].x += (v.kelas?.[kelas]?.total || 0);
  }
  return { masuk: out.masuk.t ? out.masuk.x / out.masuk.t : null, keluar: out.keluar.t ? out.keluar.x / out.keluar.t : null, n: out.masuk.n + out.keluar.n };
}

/** Grafik mini lima negara teratas dan posisi Indonesia untuk satu exchange. */
function buktiPid(l) {
  const b = l.bukti_p;
  if (!b?.lima_besar) return null;
  const maks = Math.max(...b.lima_besar.map((x) => x[1]));
  const skala = (v) => `${Math.max(1.5, (Math.sqrt(v) / Math.sqrt(maks)) * 100)}%`;
  const baris = b.lima_besar.map(([n, v]) => el("li", { class: n === "Indonesia" ? "id" : null }, el("span", {}, n), el("i", { style: `--w:${skala(v)}` }), el("b", {}, `${v.toLocaleString("id-ID")}%`)));
  if (b.indonesia == null) baris.push(el("li", { class: "id batas" }, el("span", {}, "Indonesia"), el("i", { style: `--w:${skala(b.batas_atas)}` }), el("b", {}, `< ${b.batas_atas.toLocaleString("id-ID")}%`)));
  return el("details", { class: "bukti-pid" }, el("summary", {}, "Lihat data kunjungan"),
    el("ol", { class: "lima-besar" }, ...baris),
    el("p", {}, "Panjang batang memakai skala akar agar negara kecil tetap terlihat. ", el("a", { href: b.url, rel: "noopener" }, `${b.sumber}, ${b.periode}`)));
}

const tahunKini = new Date().getFullYear();
/** Kalimat singkat untuk exchange grup yang punya exchange lokal anggota grup. */
function catatanGrup(l) {
  const c = (l.cabang_lokal || []).filter((x) => !x.tercakup_p && x.porsi);
  if (!c.length) return null;
  const nama = new Map((K.entitas?.entitas || []).map((e) => [e.id, e.nama]));
  return el("p", { class: "catatan-grup" }, `Termasuk ${[...new Set(c.map((x) => nama.get(x.id) || x.id))].join(", ")}, exchange lokal yang berbagi wallet dengan grup ini (lihat aturan wallet grup di bawah tabel).`);
}

function gambarAsumsi() {
  const P = K.parameter || N.parameter;
  const SKN = P.skenario || {};
  const ikonSk = { rendah: "↓", tengah: "•", tinggi: "↑" };
  $("kartu-skenario").replaceChildren(...SK.map((s) => el("li", { "data-s": s },
    el("span", { class: "sk-ikon", "aria-hidden": "true" }, ikonSk[s]),
    el("b", {}, `Skenario ${s}`), el("p", {}, SKN[s] || ""))));
  $("catatan-skenario").textContent = SKN.catatan || "";
  const kepala = (pertama, tambahan = []) => el("thead", {}, el("tr", {}, el("th", {}, pertama), ...SK.map((s) => el("th", { class: "ka" }, `Skenario ${s}`)), ...tambahan.map((t) => el("th", {}, t))));
  const ent = (K.entitas?.entitas?.filter((e) => e.yurisdiksi !== "ID") || P.p_id_layanan || []).slice().sort((a, b) => (b.bukti_p?.lima_besar ? 1 : 0) - (a.bukti_p?.lima_besar ? 1 : 0) || (b.p_id?.tengah || 0) - (a.p_id?.tengah || 0));
  $("tabel-asumsi").replaceChildren(
    el("caption", {}, "Nilai di setiap skenario. Makin besar porsi pengguna Indonesia, makin kecil arus yang dihitung lintas negara. Karena itu skenario rendah memakai porsi terbesar."),
    kepala("Exchange", ["Dasar"]),
    el("tbody", {}, ent.map((l) => el("tr", {}, selNamaExchange(l), ...SK.map((s) => {
      const dasar = l.p_id?.[kebalikan[s]], efektif = pIdEfektif(l, tahunKini, kebalikan[s]);
      return el("td", { class: "ka" }, persen(efektif, 1), efektif - (dasar || 0) > 1e-9 ? el("small", { class: "tambah-grup", title: "Termasuk tambahan dari exchange lokal yang mungkin berbagi wallet dengan grup ini" }, `+${persen(efektif - dasar, 1)} grup`) : null);
    }), el("td", { class: "kecil" }, l.dasar_p || "", catatanGrup(l), buktiPid(l))))));
  const AG = K.entitas?.aturan_grup;
  if (AG) {
    const nama = new Map((K.entitas.entitas || []).map((e) => [e.id, e.nama]));
    const pasangan = (K.entitas.entitas || []).flatMap((g) => (g.cabang_lokal || []).map((c) => ({ g, c })));
    const ARTI = { terbukti: "Berbagi wallet terbukti", mungkin: "Mungkin berbagi wallet", terpisah: "Wallet terpisah" };
    $("aturan-grup")?.replaceChildren(el("h4", {}, AG.judul), el("p", {}, AG.teks),
      el("div", { class: "gulir" }, el("table", { class: "data tabel-grup" },
        el("thead", {}, el("tr", {}, el("th", {}, "Exchange lokal"), el("th", {}, "Grup"), el("th", {}, "Status wallet"), el("th", {}, "Sudah terhitung di porsi grup?"), el("th", { class: "ka" }, "Tambahan porsi"), el("th", {}, "Dasar"))),
        el("tbody", {}, ...pasangan.map(({ g, c }) => el("tr", {},
          el("td", { class: "nama" }, nama.get(c.id) || c.id), el("td", {}, g.nama),
          el("td", {}, el("span", { class: "lencana-yakin", "data-y": c.kustodi === "terbukti" ? "tinggi" : c.kustodi === "mungkin" ? "sedang" : "rendah" }, ARTI[c.kustodi] || c.kustodi)),
          el("td", {}, c.tercakup_p ? "Ya" : "Belum"),
          el("td", { class: "ka" }, c.tercakup_p || !c.porsi ? "–" : c.kustodi === "terbukti" ? `${persen(c.porsi.rendah, 2)}–${persen(c.porsi.tinggi, 1)}${c.sejak ? `, sejak ${c.sejak}` : ""}` : `${persen(c.porsi.tinggi, 1)}, skenario porsi tertinggi${c.sejak ? `, ${c.sejak}${c.sampai ? `–${c.sampai}` : ""}` : ""}`),
          el("td", { class: "kecil" }, c.dasar, ...(c.sumber || []).map((u, i) => [" ", el("a", { href: u, rel: "noopener" }, `[${i + 1}]`)]).flat())))))));
  }
  const mp = K.entitas?.metode_p_id;
  const legenda = el("dl", { class: "legenda-bukti" },
    el("dt", {}, "Label di bawah nama exchange"), el("dd", {}, "Baris pertama adalah tingkat keyakinan angka porsinya, baris kedua jenis bukti yang dipakai."),
    ...Object.entries(JENIS_BUKTI).map(([k, v]) => [el("dt", {}, v.label), el("dd", {}, v.ket, " ", el("span", { class: "lencana-yakin", "data-y": k === "teramati" ? "sedang" : "rendah" }, k === "teramati" ? "Keyakinan sedang" : "Keyakinan rendah"))]).flat());
  if (mp) $("asal-asumsi-pid").replaceChildren(legenda, asal(mp.teks, mp.rujukan || []));
  else $("asal-asumsi-pid").replaceChildren(legenda);
  const pn = P.p_nasabah;
  let sa = 0, sb = 0;
  for (const v of Object.values(K.taksiran?.taksiran || {})) { sa += v.kelas?.["pribadi_id:tengah"]?.total || 0; sb += v.kelas?.pribadi?.total || 0; }
  const empiris = sb > 0 ? sa / sb : null;
  $("asal-asumsi-p").replaceChildren(asal(pn.dasar, pn.rujukan || []));
  $("tabel-asumsi-p").replaceChildren(kepala("Parameter"), el("tbody", {},
    el("tr", {}, el("td", { class: "nama" }, "Peluang awal sebelum koreksi zona waktu"), ...SK.map((s) => el("td", { class: "ka" }, persen(pn[kebalikan[s]], 0)))),
    empiris ? el("tr", { class: "baris-empiris" }, el("td", { class: "nama" }, "Hasil sampling setelah koreksi zona waktu (rata-rata tertimbang nilai)"), el("td", { class: "ka", colspan: 3 }, persen(empiris, 0))) : null));
  const rp = P.rasio_prior;
  $("asal-asumsi-r").replaceChildren(asal(rp.dasar));
  const KELAS = { layanan_asing: "Exchange luar negeri", layanan_id: "Exchange lokal lain", protokol: "Protokol", pribadi: "Wallet pribadi" };
  $("tabel-asumsi-r").replaceChildren(
    el("thead", {}, el("tr", {}, el("th", {}, "Asal atau tujuan akhir dana"), el("th", { class: "ka" }, "Prior masuk"), el("th", { class: "ka" }, "Sampling masuk"), el("th", { class: "ka" }, "Prior keluar"), el("th", { class: "ka" }, "Sampling keluar"))),
    el("tbody", {}, Object.entries(KELAS).map(([k, nama]) => {
      const e = rataSampel(k);
      return el("tr", {}, el("td", { class: "nama" }, nama), el("td", { class: "ka" }, persen(rp.masuk[k], 0)), el("td", { class: "ka" }, e.masuk == null ? "–" : persen(e.masuk, 0)), el("td", { class: "ka" }, persen(rp.keluar[k], 0)), el("td", { class: "ka" }, e.keluar == null ? "–" : persen(e.keluar, 0)));
    })),
    el("caption", {}, `Kolom sampling adalah rata-rata tertimbang nilai dari ${bilangan(rataSampel("pribadi").n)} kombinasi tahun, chain, dan arah yang sudah memiliki sampel. Prior hanya dipakai untuk kombinasi yang belum memiliki sampel.`));
  const m = P.pangsa_volume_tercakup;
  if (m) {
    $("asal-asumsi-m").replaceChildren(asal(m.dasar, m.rujukan || []));
    $("tabel-asumsi-m").replaceChildren(kepala("Parameter"), el("tbody", {}, el("tr", {}, el("td", { class: "nama" }, "Porsi volume nasional di exchange yang wallet-nya berlabel"), ...SK.map((s) => el("td", { class: "ka" }, persen(m[s], 0))))));
  }
}

// ---------------------------------------------------------------------------
// Cakupan exchange lokal

const NAMA_SUMBER = { defillama: "DefiLlama", "blockscout-metadata": "Blockscout", "cmc-por": "PoR CoinMarketCap", manual: "Manual bertanda bukti", "eth-labels": "eth-labels", "etherscan-labels": "Etherscan (2023)", "tronscan-tag": "Tronscan", heuristik: "Heuristik on-chain", nansen: "Nansen" };
const RANTAI_PENDEK = { ...NAMA_RANTAI, optimism: "OP", evm: "EVM lain" };
let depositTerbit = null;

function gambarCakupanLokal() {
  const lokal = (K.entitas?.entitas || []).filter((e) => e.yurisdiksi === "ID" && e.jenis !== "penerbit" && !/tidak tercantum|ditolak|dicabut/.test(e.izin || ""));
  if (!lokal.length) { $("cakupan-lokal").hidden = true; return; }
  const d = new Map((N?.cakupan?.dompet_id || []).map((x) => [x.id, x]));
  const per = K.label?.per_entitas || {};
  const rinci = K.label?.lokal || {};
  const arus = new Map((N?.per_entitas_id || []).map((x) => [x.id, x]));
  const dep = depositTerbit || {};
  const baris = lokal.map((e) => {
    const x = d.get(e.id), jumlah = x?.alamat || Object.values(per[e.id] || {}).reduce((a, b) => a + b, 0);
    const a = arus.get(e.id);
    return { e, jumlah, selesai: x?.selesai || 0, rantai: per[e.id] || {}, r: rinci[e.id] || null, dep: dep[e.id] || 0, nilai: a ? (keadaan.mata === "idr" ? a.masuk_idr + a.keluar_idr : a.masuk + a.keluar) : 0 };
  }).sort((a, b) => (b.jumlah + b.dep) - (a.jumlah + a.dep) || a.e.nama.localeCompare(b.e.nama));
  const ada = baris.filter((b) => b.jumlah > 0);
  const pedagang = lokal.filter((e) => e.jenis === "pedagang"), kustodian = lokal.length - pedagang.length;
  const totalWallet = baris.reduce((s, b) => s + b.jumlah, 0), totalDep = baris.reduce((s, b) => s + b.dep, 0);
  $("ringkas-cakupan-lokal").textContent = `${ada.length} dari ${lokal.length} entitas sudah punya wallet berlabel: ${bilangan(totalWallet)} alamat layanan${totalDep ? ` ditambah ${bilangan(totalDep)} deposit address hasil indikasi on-chain` : ""}. Daftar mengikuti izin OJK (${pedagang.length} exchange dan ${["nol", "satu", "dua", "tiga", "empat"][kustodian] ?? kustodian} kustodian). Entitas yang belum berlabel tetap tercatat, sehingga label yang ditemukan kemudian langsung terpakai.`;
  const tingkat = (b) => (b.jumlah >= 50 ? "kuat" : b.jumlah >= 5 ? "sedang" : b.jumlah > 0 ? "awal" : "kosong");
  const KET_TINGKAT = { kuat: "Cakupan kuat", sedang: "Cakupan sedang", awal: "Cakupan awal", kosong: "Belum terlacak" };
  const tercakup = baris.filter((b) => b.jumlah || b.dep), belum = baris.filter((b) => !b.jumlah && !b.dep);
  const kisi = $("kisi-cakupan-lokal");
  kisi.replaceChildren(...tercakup.map((b, i) => {
    const t = tingkat(b);
    const rantai = Object.entries(b.rantai).sort((x, y) => y[1] - x[1]);
    const sumber = Object.entries(b.r?.sumber || {}).sort((x, y) => y[1] - x[1]);
    const peranDep = b.r?.peran?.deposit || 0;
    return el("article", { class: `ent-cakupan t-${t}`, style: `--i:${i}` },
      el("div", { class: "ent-atas" }, el("b", {}, b.e.nama), el("span", { class: "ent-jenis", title: b.e.izin || "" }, b.e.jenis === "kustodian" ? "Kustodian" : /CPAKD/.test(b.e.izin || "") ? "CPAKD" : "PAKD")),
      el("div", { class: "ent-tingkat" }, el("i", { "aria-hidden": "true" }), KET_TINGKAT[t]),
      b.jumlah || b.dep
        ? el("dl", { class: "ent-angka" },
          el("div", {}, el("dt", {}, "Wallet layanan"), el("dd", {}, bilangan(b.jumlah))),
          el("div", {}, el("dt", { title: "Deposit address yang ditandai sumber publik ditambah hasil indikasi mesin pencocokan multibukti" }, "Deposit address"), el("dd", {}, bilangan(peranDep + b.dep))),
          b.nilai ? el("div", {}, el("dt", {}, "Arus teramati"), el("dd", {}, uang(b.nilai))) : null)
        : null,
      rantai.length ? el("ul", { class: "ent-rantai", "aria-label": "Chain" }, ...rantai.slice(0, 5).map(([r, n]) => el("li", { title: `${bilangan(n)} wallet di ${RANTAI_PENDEK[r] || r}` }, RANTAI_PENDEK[r] || r, el("small", {}, bilangan(n))))) : null,
      sumber.length ? el("p", { class: "ent-sumber" }, "Sumber: ", sumber.slice(0, 3).map(([s]) => NAMA_SUMBER[s] || s).join(", ")) : null,
      b.e.catatan ? el("p", { class: "ent-catatan" }, b.e.catatan) : null,
      b.jumlah ? el("div", { class: "meter tipis", title: "Wallet yang riwayatnya sudah selesai ditarik" }, el("i", { style: `width:${(b.selesai / b.jumlah) * 100}%` })) : null,
      !b.jumlah ? el("button", { type: "button", class: "ent-usul", "data-usul-label": "", "data-entitas": b.e.id }, ikon("label", 14), "Belum ada label publik. Usulkan label") : null);
  }));
  // entitas yang belum terlacak diringkas menjadi daftar ringkas agar kisi tidak dipenuhi kartu kosong
  document.getElementById("belum-cakupan-lokal")?.remove();
  if (belum.length) kisi.after(el("div", { class: "ent-belum", id: "belum-cakupan-lokal" },
    el("p", { class: "ent-belum-kepala" }, el("b", {}, `Belum terlacak · ${belum.length} entitas`), el("span", {}, "Belum ada wallet berlabel dari sumber publik. Klik nama untuk mengusulkan label beserta buktinya.")),
    el("ul", {}, ...belum.map((b, i) => el("li", { style: `--i:${i}` }, el("button", { type: "button", "data-usul-label": "", "data-entitas": b.e.id, title: b.e.catatan || b.e.izin || "" },
      b.e.nama, el("small", {}, b.e.jenis === "kustodian" ? "Kustodian" : /CPAKD/.test(b.e.izin || "") ? "CPAKD" : "PAKD")))))));
  $("ket-cakupan-lokal").textContent = "Wallet layanan adalah hot wallet, cold wallet, dan wallet internal yang ditandai sumber publik atau ditemukan lewat heuristik on-chain. Deposit address dihitung terpisah karena satu nasabah biasanya punya satu alamat. Batang tipis menunjukkan berapa wallet yang riwayatnya sudah selesai ditarik sampai transfer pertamanya.";
  if (depositTerbit == null) {
    depositTerbit = {};
    ambilJson("data/label/turunan.json").then((j) => { depositTerbit = j?.deposit_total || {}; if (Object.keys(depositTerbit).length) gambarCakupanLokal(); }).catch(() => {});
  }
}

function gambarUnduh() {
  const berkas = [
    ["data/neraca.json", "JSON", "Seluruh estimasi beserta rinciannya, cakupan data, dan evidence hash"],
    ["data/unduh/neraca-tahunan.csv", "CSV", "Estimasi tahunan untuk dua definisi dan tiga skenario"],
    ["data/unduh/arus-bulanan.csv", "CSV", "Arus bulanan yang teramati, dikelompokkan menurut jenis counterparty"],
    ["data/unduh/lawan-berlabel.csv", "CSV", "Daftar exchange dan protokol berlabel dengan nilai transfer terbesar"],
    ["data/sampel/taksiran.json", "JSON", "Rasio hasil sampling beserta standard error-nya"],
    ["data/label/alamat.json", "JSON", "Registri label alamat lengkap dengan sumbernya"],
  ];
  $("unduh").replaceChildren(...berkas.map(([jalur, jenis, ket]) => el("li", {},
    el("span", { class: "ikon-berkas", "data-j": jenis.toLowerCase() }, jenis),
    el("div", {}, el("a", { class: "utama", href: `data.html?berkas=${encodeURIComponent(jalur.replace(/^data\//, ""))}` }, jalur.split("/").pop()), el("small", {}, ket)),
    el("a", { class: "tombol-ikon salin-tautan", href: jalur, download: "", "aria-label": `Unduh ${jalur.split("/").pop()}`, title: "Unduh berkas mentah" }, ikon("unduh", 17)), el("button", { class: "tombol-ikon salin-tautan", type: "button", "aria-label": `Salin tautan ${jalur}`, onclick: (e) => { e.stopPropagation(); salin(new URL(jalur, location.href).href, "Tautan berhasil disalin"); } }, ikon("tautan", 17)))));
}

function gambarData() {
  gambarStrip(); gambarTahunan(); gambarBulanan(); gambarTabelTahunan(); gambarAsal(); gambarLawan(); gambarCakupan();
}

// ---------------------------------------------------------------------------

async function mulai() {
  pasang({ halaman: "ringkasan" });
  document.querySelectorAll("[data-ikon]").forEach((s) => s[s.classList.contains("panah") ? "append" : "prepend"](ikon(s.dataset.ikon, s.classList.contains("panah") ? 18 : s.classList.contains("ikon-fitur") ? 22 : 16)));
  document.querySelector(".cari-tabel").append(ikon("cari", 17));
  muat.mulai();
  try { N = await ambilJson("data/neraca.json"); } catch { N = null; }
  const [kp, kb, ke, kt, kl] = await Promise.allSettled(["data/konfigurasi/parameter.json", "data/konfigurasi/pembanding.json", "data/konfigurasi/entitas.json", "data/sampel/taksiran.json", "data/label/ringkas.json"].map((u) => ambilJson(u)));
  Object.assign(K, { parameter: kp.value || null, pembanding: kb.value || null, entitas: ke.value || null, taksiran: kt.value || null, label: kl.value || null });
  muat.selesai();
  const st = await statusData(N?.status === "berisi" ? N.dibuat : null);
  const berisi = N?.status === "berisi";

  const asing = berisi ? N.lawan_terbesar.filter((l) => l.jenis === "asing").slice(0, 6) : [];
  const simpul = asing.length >= 2 ? asing.map((l) => ({ nama: l.nama, yurisdiksi: l.yurisdiksi, masuk: l.masuk, keluar: l.keluar }))
    : (N?.parameter?.p_id_layanan || []).filter((l) => ["binance", "okx", "bybit", "kucoin", "gate", "bitget"].includes(l.id)).map((l) => ({ nama: l.nama, masuk: 1, keluar: 1 }));
  arusPahlawan($("kanvas-arus"), { simpul: simpul.length ? simpul : [{ nama: "Luar negeri", masuk: 1, keluar: 1 }], ilustrasi: asing.length < 2, teksIlustrasi: berisi ? "Ilustrasi. Belum ada transfer dengan exchange berlabel." : "Ilustrasi. Data belum tersedia." });

  for (const id of ["panel-grafik", "bagian-asal", "bagian-lawan", "bagian-cakupan"]) $(id).hidden = !berisi;
  $("panel-kosong").hidden = berisi;
  if (!N) {
    stripKosong(false);
    $("judul-kosong").textContent = "Berkas data gagal dimuat";
    $("teks-kosong").textContent = "Muat ulang halaman ini. Bila masih gagal, coba lagi beberapa saat kemudian.";
    $("batang-kosong").hidden = true;
    return;
  }
  if (!berisi) {
    stripKosong(st.berjalan);
    if (!st.berjalan) {
      $("judul-kosong").textContent = "Data on-chain belum tersedia";
      $("teks-kosong").textContent = "Estimasi belum terbit. Situs ini tidak memasang angka contoh.";
      $("batang-kosong").hidden = true;
    }
    $("ikon-kosong").append(ikon(st.berjalan ? "roda" : "jam", 24));
    $("kendali").hidden = false;
  } else {
    saatTerlihat($("strip"), gambarStrip);
    const d = N.cakupan.dompet_id || [];
    const total = d.reduce((a, x) => a + x.alamat, 0), selesai = d.reduce((a, x) => a + x.selesai, 0);
    if (total && selesai / total < 0.9) {
      const p = el("div", { class: "sorotan waspada ungkap", role: "note", style: "margin:0 0 24px" },
        el("p", {}, el("strong", {}, "Estimasi sementara. "), `Riwayat transaksi baru terkumpul lengkap untuk ${bilangan(selesai)} dari ${bilangan(total)} wallet exchange lokal yang diketahui (${persenPorsi(selesai / total, 0)}). Jadi, angka di halaman ini masih batas bawah dan belum mencerminkan seluruh arus. Cakupannya bertambah setiap kali data diperbarui.`));
      $("panel-grafik").before(p);
    }
    gambarTahunan(); gambarBulanan(); gambarTabelTahunan(); gambarAsal(); gambarLawan(); gambarCakupan(); gambarCakupanLokal();
  }
  if (berisi) gambarBanding(); else $("bagian-banding").hidden = true;
  gambarAsumsi(); gambarUnduh();
  pasangUngkap();

  const ubah = () => { if (berisi) { gambarData(); gambarCakupanLokal(); gambarBanding(); } };
  pasangSegmen($("seg-def"), (b) => { keadaan.def = b.dataset.def; ubah(); });
  pasangSegmen($("seg-mata"), (b) => { keadaan.mata = b.dataset.mata; ubah(); });
  pasangTab(document.querySelector('[role="tablist"]'), (id) => { if (id === "tab-bulanan" && berisi) gambarBulanan(); });
  $("cari-lawan").addEventListener("input", () => berisi && gambarLawan());
  document.querySelectorAll("#saring-lawan button").forEach((b) => b.addEventListener("click", () => {
    document.querySelectorAll("#saring-lawan button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    if (berisi) gambarLawan();
  }));
  let tunda;
  addEventListener("resize", () => { clearTimeout(tunda); tunda = setTimeout(() => { if (berisi) { gambarTahunan(); gambarBulanan(); } }, 180); });
}

mulai();
