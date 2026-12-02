// Halaman ringkasan: membaca data/neraca.json dan menggambar seluruh bagian.
import { rupiah, dolar, sumbu, bilangan, persen, tanggal, el, svg, yakin, ambilJson, buatTip, barisTip } from "./umum.js";
import { pasang, ikon, hitungNaik, pasangSegmen, pasangTab, pasangUngkap, saatTerlihat, salin, muat, statusData, REPO } from "./antarmuka.js";
import { arusPahlawan } from "./arus.js";

const SK = ["rendah", "tengah", "tinggi"];
const NAMA_RANTAI = { ethereum: "Ethereum", polygon: "Polygon", arbitrum: "Arbitrum", tron: "TRON", bitcoin: "Bitcoin" };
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
  hitungNaik($k("cakupan"), p, (x) => persen(x, 0));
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
    s.append(g, svg("text", { x: cx, y: H - 10, "text-anchor": "middle" }, t.tahun));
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
    ["dikecualikan", "Arus domestik", "Transfer antar-exchange lokal dan dengan wallet pribadi milik penduduk. Arus ini tidak dihitung sebagai arus lintas negara.", jumlah((t) => t.domestik.tengah)],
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
  const rantai = Object.entries(N.per_rantai).sort((a, b) => b[1].masuk + b[1].keluar - a[1].masuk - a[1].keluar);
  $("tabel-rantai").replaceChildren(
    el("thead", {}, el("tr", {}, el("th", {}, "Chain"), el("th", { class: "ka" }, "Masuk"), el("th", { class: "ka" }, "Keluar"), el("th", { class: "ka" }, "Transfer"))),
    el("tbody", {}, rantai.map(([r, v]) => { const [m, k] = sisi(v); return el("tr", {}, el("td", { class: "nama" }, NAMA_RANTAI[r] || r), el("td", { class: "ka" }, uang(m)), el("td", { class: "ka" }, uang(k)), el("td", { class: "ka" }, bilangan(v.n))); })));
  const total = N.per_aset.reduce((a, x) => a + x.usd, 0);
  $("tabel-aset").replaceChildren(
    el("thead", {}, el("tr", {}, el("th", {}, "Aset"), el("th", { class: "ka" }, "Porsi nilai"))),
    el("tbody", {}, N.per_aset.slice(0, 8).map((a) => { const p = total ? a.usd / total : 0; return el("tr", {}, el("td", { class: "nama" }, a.simbol), el("td", { class: "ka" }, el("div", { class: "batang-sel" }, persen(p, 1), el("i", { style: `width:${Math.max(2, p * 120)}px;background:var(--tinta-2)` })))); })));
}

function gambarBanding() {
  const ojk = N.pembanding.find((s) => s.id === "ojk-transaksi");
  const per = new Map(N.tahunan.map((t) => [t.tahun, t]));
  $("tabel-banding").replaceChildren(
    el("caption", {}, `${ojk.nama} menurut ${ojk.sumber}. Estimasi on-chain menggunakan skenario tengah dengan definisi ${keadaan.def === "A" ? "lokasi exchange" : "domisili pengguna"}.`),
    el("thead", {}, el("tr", {}, el("th", {}, "Tahun"), el("th", { class: "ka" }, "Nilai transaksi exchange berizin"), el("th", { class: "ka" }, "Estimasi on-chain lintas negara"), el("th", { class: "ka" }, "Rasio"), el("th", {}, "Sumber"))),
    el("tbody", {}, ojk.nilai.map((v) => {
      const t = per.get(v.periode);
      const est = t && t.kurs_rata ? (t[keadaan.def].masuk.tengah + t[keadaan.def].keluar.tengah) * t.kurs_rata : null;
      return el("tr", {}, el("td", { class: "nama" }, v.periode), el("td", { class: "ka" }, rupiah(v.nilai)),
        el("td", { class: "ka" }, est == null ? el("span", { class: "redup" }, "belum tersedia") : rupiah(est)),
        el("td", { class: "ka" }, est == null ? "–" : el("div", { class: "batang-sel" }, persen(est / v.nilai, 0), el("i", { style: `width:${Math.min(90, (est / v.nilai) * 90)}px;background:var(--banding)` }))),
        el("td", {}, el("a", { href: v.url, rel: "noopener" }, new URL(v.url).hostname.replace(/^www\./, ""))));
    })));
  $("tabel-banding-lain").replaceChildren(
    el("thead", {}, el("tr", {}, el("th", {}, "Ukuran"), el("th", {}, "Periode"), el("th", { class: "ka" }, "Nilai"), el("th", {}, "Sumber"))),
    el("tbody", {}, N.pembanding.filter((s) => s.id !== "ojk-transaksi").flatMap((s) => s.nilai.map((v) => el("tr", {},
      el("td", {}, s.nama), el("td", { style: "white-space:nowrap" }, v.periode),
      el("td", { class: "ka" }, v.nilai == null ? v.nilai_teks || "–" : s.satuan === "USD" ? dolar(v.nilai) : rupiah(v.nilai)),
      el("td", {}, el("a", { href: v.url, rel: "noopener" }, s.sumber)))))));
}

function gambarAsumsi() {
  const P = N.parameter;
  const kepala = (pertama) => el("thead", {}, el("tr", {}, el("th", {}, pertama), ...SK.map((s) => el("th", { class: "ka" }, `Skenario ${s}`))));
  $("tabel-asumsi").replaceChildren(kepala("Layanan"), el("tbody", {}, P.p_id_layanan.map((l) => el("tr", {}, el("td", { class: "nama" }, l.nama), ...SK.map((s) => el("td", { class: "ka" }, persen(l.p_id?.[s], 1)))))));
  $("tabel-asumsi-p").replaceChildren(kepala("Parameter"), el("tbody", {},
    el("tr", {}, el("td", { class: "nama" }, "Wallet pribadi yang pernah bertransaksi dengan exchange lokal"), ...SK.map((s) => el("td", { class: "ka" }, persen(P.p_nasabah[s], 0)))),
    el("tr", {}, el("td", { class: "nama" }, "Wallet tanpa label pada umumnya"), ...SK.map((s) => el("td", { class: "ka" }, persen(P.p_tak_berlabel[s], 0))))));
  $("tabel-asumsi-r").replaceChildren(el("thead", {}, el("tr", {}, el("th", {}, "Asal atau tujuan dana"), el("th", { class: "ka" }, "Arus masuk"), el("th", { class: "ka" }, "Arus keluar"))),
    el("tbody", {}, Object.entries({ layanan_asing: "Exchange luar negeri", layanan_id: "Exchange lokal lain", protokol: "Protokol", pribadi: "Wallet pribadi" }).map(([k, nama]) =>
      el("tr", {}, el("td", { class: "nama" }, nama), el("td", { class: "ka" }, persen(P.rasio_prior.masuk[k], 0)), el("td", { class: "ka" }, persen(P.rasio_prior.keluar[k], 0))))));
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
    el("div", {}, el("a", { class: "utama", href: jalur, download: jalur.endsWith(".csv") ? "" : null }, jalur.split("/").pop()), el("small", {}, ket)),
    el("button", { class: "tombol-ikon salin-tautan", type: "button", "aria-label": `Salin tautan ${jalur}`, onclick: (e) => { e.stopPropagation(); salin(new URL(jalur, location.href).href, "Tautan berhasil disalin"); } }, ikon("tautan", 17)))));
}

function gambarData() {
  gambarStrip(); gambarTahunan(); gambarBulanan(); gambarTabelTahunan(); gambarAsal(); gambarLawan(); gambarCakupan();
}

// ---------------------------------------------------------------------------

async function mulai() {
  pasang({ halaman: "ringkasan" });
  document.querySelectorAll("[data-ikon]").forEach((s) => s[s.classList.contains("panah") ? "append" : "prepend"](ikon(s.dataset.ikon, s.classList.contains("panah") ? 18 : s.classList.contains("ikon-fitur") ? 22 : 16)));
  document.querySelector(".cari-tabel").append(ikon("cari", 17));
  $("tautan-label").href = `https://github.com/${REPO}/blob/main/web/data/konfigurasi/alamat-manual.csv`;
  muat.mulai();
  try { N = await ambilJson("data/neraca.json"); } catch { N = null; }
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
    $("teks-kosong").textContent = "Silakan muat ulang halaman ini. Jika masih gagal, periksa status workflow di GitHub Actions.";
    $("batang-kosong").hidden = true;
    return;
  }
  if (!berisi) {
    stripKosong(st.berjalan);
    if (!st.berjalan) {
      $("judul-kosong").textContent = "Data on-chain belum tersedia";
      $("teks-kosong").textContent = "Situs sudah aktif, tetapi workflow data belum menghasilkan estimasi. Situs ini tidak menampilkan angka contoh atau hasil simulasi.";
      $("langkah-kosong").hidden = false;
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
        el("p", {}, el("strong", {}, "Estimasi sementara. "), `Riwayat transaksi baru terkumpul lengkap untuk ${bilangan(selesai)} dari ${bilangan(total)} wallet exchange lokal yang diketahui (${persen(selesai / total, 0)}). Dengan demikian, angka di halaman ini masih merupakan batas bawah dan belum mencerminkan seluruh arus. Cakupannya akan bertambah setiap kali data diperbarui.`));
      $("panel-grafik").before(p);
    }
    gambarTahunan(); gambarBulanan(); gambarTabelTahunan(); gambarAsal(); gambarLawan(); gambarCakupan();
  }
  gambarBanding(); gambarAsumsi(); gambarUnduh();
  pasangUngkap();

  const ubah = () => { if (berisi) gambarData(); gambarBanding(); };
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
