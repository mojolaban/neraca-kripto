// Halaman ringkasan: membaca data/neraca.json dan menggambar seluruh bagian.
import { rupiah, dolar, sumbu, bilangan, persen, tanggal, el, svg, yakin, ambilJson, buatTip, barisTip } from "./umum.js";

const SK = ["rendah", "tengah", "tinggi"];
const NAMA_RANTAI = { ethereum: "Ethereum", polygon: "Polygon", arbitrum: "Arbitrum", tron: "TRON", bitcoin: "Bitcoin" };
const keadaan = { def: "A", mata: "idr" };
let N = null;

const $ = (id) => document.getElementById(id);
const uang = (x) => (keadaan.mata === "idr" ? rupiah(x) : dolar(x));
/** Nilai tahunan dalam mata uang terpilih. */
const kursT = (t) => (keadaan.mata === "idr" ? t.kurs_rata || 0 : 1);
const nilaiT = (t, arah, s) => t[keadaan.def][arah][s] * kursT(t);
const sisi = (o) => (keadaan.mata === "idr" ? [o.masuk_idr, o.keluar_idr] : [o.masuk, o.keluar]);

function kumulatif(arah, s) {
  const k = keadaan.mata === "idr" ? N.kumulatif_idr : N.kumulatif;
  return k[keadaan.def][arah][s];
}

function gambarRentang() {
  const kotak = [
    ["masuk", "Masuk ke Indonesia", "var(--masuk)"],
    ["keluar", "Keluar dari Indonesia", "var(--keluar)"],
    ["bruto", "Bruto lintas batas", null],
  ];
  const th = N.tahunan.map((t) => t.tahun);
  $("rentang").replaceChildren(...kotak.map(([arah, nama, warna]) => el("div", {},
    el("div", { class: "nama" }, warna ? el("i", { style: `background:${warna}` }) : null, nama),
    el("div", { class: "tengah" }, uang(kumulatif(arah, "tengah"))),
    el("div", { class: "batas" }, `rentang ${uang(kumulatif(arah, "rendah"))} sampai ${uang(kumulatif(arah, "tinggi"))}`),
  )));
  $("ket-satuan").textContent = `${th[0]}–${th[th.length - 1]}, ${keadaan.mata === "idr" ? "rupiah pada kurs harian" : "dolar AS nominal"}`;
}

/** Kolom cermin: masuk di atas garis dasar, keluar di bawah, kumis rentang. */
function gambarTahunan() {
  const wadah = $("grafik-tahunan");
  wadah.replaceChildren();
  const T = N.tahunan;
  const W = Math.max(300, wadah.clientWidth || 960), H = W < 600 ? 300 : 360;
  const kiri = W < 600 ? 44 : 64, kanan = 8, atas = 14, bawah = 30;
  const tinggiSisi = (H - atas - bawah) / 2;
  const nol = atas + tinggiSisi;
  const maks = Math.max(1, ...T.flatMap((t) => [nilaiT(t, "masuk", "tinggi"), nilaiT(t, "keluar", "tinggi")]));
  const langkah = langkahBulat(maks / 3);
  const puncak = Math.ceil(maks / langkah) * langkah;
  const y = (v) => (v / puncak) * tinggiSisi;
  const pita = (W - kiri - kanan) / T.length;
  const lebar = Math.min(24, pita * 0.5);
  const s = svg("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "Estimasi arus masuk dan keluar per tahun; rincian ada di tabel" });

  for (let v = langkah; v <= puncak + 1e-9; v += langkah) {
    for (const tanda of [-1, 1]) {
      const yy = nol - tanda * y(v);
      s.append(svg("line", { class: "kisi-garis", x1: kiri, x2: W - kanan, y1: yy, y2: yy }));
      s.append(svg("text", { x: kiri - 8, y: yy + 4, "text-anchor": "end" }, sumbu(v, keadaan.mata)));
    }
  }
  s.append(svg("text", { class: "label-sisi", x: kiri + 4, y: atas + 4, "dominant-baseline": "hanging" }, "Masuk"));
  s.append(svg("text", { class: "label-sisi", x: kiri + 4, y: H - bawah - 6 }, "Keluar"));

  const tip = buatTip(wadah);
  const iMax = { masuk: argmax(T, (t) => nilaiT(t, "masuk", "tengah")), keluar: argmax(T, (t) => nilaiT(t, "keluar", "tengah")) };
  T.forEach((t, i) => {
    const cx = kiri + pita * i + pita / 2;
    const g = svg("g", { class: "kolom", tabindex: 0, "aria-label": `${t.tahun}: masuk ${uang(nilaiT(t, "masuk", "tengah"))}, keluar ${uang(nilaiT(t, "keluar", "tengah"))}` });
    g.append(svg("rect", { class: "target", x: cx - pita / 2, y: atas, width: pita, height: H - atas - bawah }));
    for (const [arah, tanda, warna] of [["masuk", 1, "var(--masuk)"], ["keluar", -1, "var(--keluar)"]]) {
      const h = y(nilaiT(t, arah, "tengah"));
      if (h > 0.5) g.append(svg("path", { class: "batang", fill: warna, d: kolom(cx - lebar / 2, nol - (tanda > 0 ? 1 : -1), lebar, h - 1, tanda) }));
      const lo = nol - tanda * y(nilaiT(t, arah, "rendah"));
      const hi = nol - tanda * y(nilaiT(t, arah, "tinggi"));
      if (Math.abs(hi - lo) > 1) {
        g.append(svg("g", { class: "kumis" },
          svg("line", { x1: cx, x2: cx, y1: lo, y2: hi }),
          svg("line", { x1: cx - 4, x2: cx + 4, y1: hi, y2: hi }),
          svg("line", { x1: cx - 4, x2: cx + 4, y1: lo, y2: lo })));
      }
      if (iMax[arah] === i && h > 0.5) {
        const yl = tanda > 0 ? Math.min(hi, nol - h) - 6 : Math.max(hi, nol + h) + 14;
        g.append(svg("text", { class: "label-nilai", x: cx, y: yl, "text-anchor": "middle" }, uang(nilaiT(t, arah, "tengah"))));
      }
    }
    g.append(svg("rect", { class: "bingkai", x: cx - pita / 2 + 2, y: atas, width: pita - 4, height: H - atas - bawah, fill: "none", rx: 4 }));
    s.append(g);
    s.append(svg("text", { x: cx, y: H - 8, "text-anchor": "middle" }, t.tahun));
    const tampilkan = () => {
      const kotak = wadah.getBoundingClientRect();
      const r = g.getBoundingClientRect();
      tip.tampil(isiTip(t), r.left - kotak.left + r.width / 2, Math.max(0, nol * kotak.width / W - 40));
    };
    g.addEventListener("pointerenter", tampilkan);
    g.addEventListener("focus", tampilkan);
    g.addEventListener("pointerleave", () => tip.sembunyi());
    g.addEventListener("blur", () => tip.sembunyi());
  });
  s.append(svg("line", { class: "dasar", x1: kiri, x2: W - kanan, y1: nol, y2: nol }));
  wadah.prepend(s);
}

function isiTip(t) {
  const r = (arah) => `${uang(nilaiT(t, arah, "rendah"))} sampai ${uang(nilaiT(t, arah, "tinggi"))}`;
  return [
    el("div", { class: "judul" }, `Tahun ${t.tahun}`),
    barisTip("var(--masuk)", "Masuk", uang(nilaiT(t, "masuk", "tengah"))),
    el("div", { class: "catatan" }, r("masuk")),
    barisTip("var(--keluar)", "Keluar", uang(nilaiT(t, "keluar", "tengah"))),
    el("div", { class: "catatan" }, r("keluar")),
    el("div", { class: "catatan" }, `Rasio dari ${t.sumber_rasio.includes("sampel") ? `sampel (${bilangan(t.n_sampel)} pihak)` : "prior, belum ada sampel"}. Keyakinan ${t.keyakinan}.`),
  ];
}

function kolom(x, y0, w, h, arah) {
  // ujung data membulat 4px, persegi di garis dasar
  const r = Math.min(4, h, w / 2);
  if (arah > 0) {
    const yt = y0 - h;
    return `M${x},${y0}V${yt + r}Q${x},${yt} ${x + r},${yt}H${x + w - r}Q${x + w},${yt} ${x + w},${yt + r}V${y0}Z`;
  }
  const yb = y0 + h;
  return `M${x},${y0}V${yb - r}Q${x},${yb} ${x + r},${yb}H${x + w - r}Q${x + w},${yb} ${x + w},${yb - r}V${y0}Z`;
}
const argmax = (a, f) => a.reduce((m, x, i) => (f(x) > f(a[m]) ? i : m), 0);
function langkahBulat(x) {
  const p = 10 ** Math.floor(Math.log10(x));
  const m = x / p;
  return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p;
}

function gambarTabelTahunan() {
  const D = keadaan.def;
  const t = $("tabel-tahunan");
  t.replaceChildren(
    el("caption", {}, `Definisi ${D === "A" ? "yurisdiksi layanan" : "residensi pengguna"}; ${keadaan.mata === "idr" ? "rupiah" : "dolar AS"}.`),
    el("thead", {}, el("tr", {}, ["Tahun", "Masuk, tengah", "Masuk, rentang", "Keluar, tengah", "Keluar, rentang", "Domestik, tengah", "Sumber rasio", "Keyakinan", "Hash bukti"].map((h, i) => el("th", { class: i && i < 6 ? "ka" : null }, h)))),
    el("tbody", {}, N.tahunan.map((r) => el("tr", {},
      el("td", { class: "nama" }, r.tahun),
      el("td", { class: "ka" }, uang(nilaiT(r, "masuk", "tengah"))),
      el("td", { class: "ka redup" }, `${uang(nilaiT(r, "masuk", "rendah"))} – ${uang(nilaiT(r, "masuk", "tinggi"))}`),
      el("td", { class: "ka" }, uang(nilaiT(r, "keluar", "tengah"))),
      el("td", { class: "ka redup" }, `${uang(nilaiT(r, "keluar", "rendah"))} – ${uang(nilaiT(r, "keluar", "tinggi"))}`),
      el("td", { class: "ka" }, uang(r.domestik.tengah * kursT(r))),
      el("td", {}, r.sumber_rasio.includes("sampel") ? `Sampel, ${bilangan(r.n_sampel)} pihak` : "Prior"),
      el("td", {}, yakin(r.keyakinan)),
      el("td", { class: "kode redup", title: r.bukti_sha256 }, r.bukti_sha256.slice(0, 12)),
    ))),
  );
}

function gambarAsal() {
  const kurs = (t) => (keadaan.mata === "idr" ? t.kurs_rata || 0 : 1);
  const jumlah = (f) => N.tahunan.reduce((a, t) => a + f(t) * kurs(t), 0);
  const berlabel = jumlah((t) => t.berlabel_asing.masuk + t.berlabel_asing.keluar);
  const totalA = jumlah((t) => t.A.masuk.tengah + t.A.keluar.tengah);
  const baris = [
    ["masuk-model", "Arus dengan layanan luar negeri berlabel", "Teramati langsung; dihitung penuh pada definisi yurisdiksi layanan", berlabel],
    ["masuk-model", "Arus dengan dompet tak berlabel yang diatribusikan ke luar negeri", "Alamat setoran bursa luar negeri dan dompet pribadi bukan penduduk, dari sampel", Math.max(0, totalA - berlabel)],
    ["dikecualikan", "Arus domestik", "Antarpedagang Indonesia dan dompet pribadi penduduk Indonesia; tidak dihitung lintas batas", jumlah((t) => t.domestik.tengah)],
    ["dikecualikan", "Arus dengan protokol", "Jembatan, DeFi, pencampur; yurisdiksi tidak dapat ditetapkan, dilaporkan terpisah", jumlah((t) => t.protokol.masuk + t.protokol.keluar)],
  ];
  const maks = Math.max(1, ...baris.map((b) => b[3]));
  $("asal").replaceChildren(...baris.map(([jenis, nama, ket, v]) => el("li", { "data-jenis": jenis },
    el("div", { class: "lbl" }, nama, el("small", {}, ket)),
    el("div", { class: "jalur", "aria-hidden": "true" }, el("div", { class: "isi", style: `width:${(v / maks) * 100}%` })),
    el("div", { class: "nilai" }, uang(v)),
  )));
}

function gambarLawan() {
  const JENIS = { asing: "Layanan luar negeri", id: "Pedagang Indonesia", protokol: "Protokol" };
  $("tabel-lawan").replaceChildren(
    el("thead", {}, el("tr", {}, el("th", {}, "Pihak lawan"), el("th", {}, "Jenis"), el("th", {}, "Yurisdiksi"), el("th", { class: "ka" }, "Masuk ke pedagang Indonesia"), el("th", { class: "ka" }, "Keluar dari pedagang Indonesia"))),
    el("tbody", {}, N.lawan_terbesar.map((l) => {
      const [m, k] = sisi(l);
      return el("tr", {},
        el("td", { class: "nama" }, l.jenis === "protokol" ? `Protokol ${l.id}` : l.nama),
        el("td", {}, el("span", { class: "lencana", "data-s": l.jenis }, JENIS[l.jenis] || l.jenis)),
        el("td", {}, l.yurisdiksi),
        el("td", { class: "ka" }, uang(m)), el("td", { class: "ka" }, uang(k)));
    })),
  );
}

function gambarCakupan() {
  const c = N.cakupan;
  const dompet = c.dompet_id || [];
  const fakta = [
    ["Transfer yang dicatat", bilangan(c.transfer_dicatat)],
    ["Transfer tanpa harga (tidak dinilai)", bilangan(c.transfer_tak_bernilai)],
    ["Dompet pedagang Indonesia ditarik", `${bilangan(dompet.reduce((a, d) => a + d.selesai, 0))} dari ${bilangan(dompet.reduce((a, d) => a + d.alamat, 0))} selesai`],
    ["Label alamat layanan", bilangan(c.label_total)],
    ["Pihak tak berlabel ditafsirkan", c.sampel ? bilangan((c.sampel.baru || 0) + (c.sampel.tersimpan || 0)) : "–"],
  ];
  $("fakta-cakupan").replaceChildren(...fakta.flatMap(([k, v]) => [el("dt", {}, k), el("dd", {}, v)]));
  const perEnt = new Map(N.per_entitas_id.map((e) => [e.id, e]));
  $("tabel-entitas").replaceChildren(
    el("thead", {}, el("tr", {}, el("th", {}, "Pedagang"), el("th", { class: "ka" }, "Dompet"), el("th", { class: "ka" }, "Selesai"), el("th", { class: "ka" }, "Arus teramati"))),
    el("tbody", {}, dompet.sort((a, b) => b.transfer - a.transfer).map((d) => {
      const e = perEnt.get(d.id);
      const [m, k] = e ? sisi(e) : [0, 0];
      return el("tr", {}, el("td", { class: "nama" }, d.nama), el("td", { class: "ka" }, bilangan(d.alamat)), el("td", { class: "ka" }, bilangan(d.selesai)), el("td", { class: "ka" }, uang(m + k)));
    })),
  );
  const rantai = Object.entries(N.per_rantai).sort((a, b) => b[1].masuk + b[1].keluar - a[1].masuk - a[1].keluar);
  $("tabel-rantai").replaceChildren(
    el("thead", {}, el("tr", {}, el("th", {}, "Rantai"), el("th", { class: "ka" }, "Masuk"), el("th", { class: "ka" }, "Keluar"), el("th", { class: "ka" }, "Transfer"))),
    el("tbody", {}, rantai.map(([r, v]) => { const [m, k] = sisi(v); return el("tr", {}, el("td", { class: "nama" }, NAMA_RANTAI[r] || r), el("td", { class: "ka" }, uang(m)), el("td", { class: "ka" }, uang(k)), el("td", { class: "ka" }, bilangan(v.n))); })),
  );
  const total = N.per_aset.reduce((a, x) => a + x.usd, 0);
  $("tabel-aset").replaceChildren(
    el("thead", {}, el("tr", {}, el("th", {}, "Aset"), el("th", { class: "ka" }, "Porsi nilai"))),
    el("tbody", {}, N.per_aset.slice(0, 8).map((a) => el("tr", {}, el("td", { class: "nama" }, a.simbol), el("td", { class: "ka" }, persen(total ? a.usd / total : 0, 1))))),
  );
}

function gambarBanding(pembanding) {
  const ojk = pembanding.find((s) => s.id === "ojk-transaksi");
  const per = new Map((N?.tahunan || []).map((t) => [t.tahun, t]));
  $("tabel-banding").replaceChildren(
    el("caption", {}, `${ojk.nama}. Sumber: ${ojk.sumber}. Estimasi on-chain memakai skenario tengah, definisi ${keadaan.def === "A" ? "yurisdiksi layanan" : "residensi pengguna"}.`),
    el("thead", {}, el("tr", {}, el("th", {}, "Tahun"), el("th", { class: "ka" }, "Nilai transaksi pedagang berizin"), el("th", { class: "ka" }, "Estimasi bruto lintas batas on-chain"), el("th", { class: "ka" }, "Rasio"), el("th", {}, "Sumber"))),
    el("tbody", {}, ojk.nilai.map((v) => {
      const t = per.get(v.periode);
      const est = t && t.kurs_rata ? (t[keadaan.def].masuk.tengah + t[keadaan.def].keluar.tengah) * t.kurs_rata : null;
      return el("tr", {},
        el("td", { class: "nama" }, v.periode),
        el("td", { class: "ka" }, rupiah(v.nilai)),
        el("td", { class: "ka" }, est == null ? "belum ada" : rupiah(est)),
        el("td", { class: "ka" }, est == null ? "–" : persen(est / v.nilai, 0)),
        el("td", {}, el("a", { href: v.url, rel: "noopener" }, new URL(v.url).hostname.replace(/^www\./, ""))));
    })),
  );
  const lain = pembanding.filter((s) => s.id !== "ojk-transaksi");
  $("tabel-banding-lain").replaceChildren(
    el("thead", {}, el("tr", {}, el("th", {}, "Ukuran"), el("th", {}, "Periode"), el("th", { class: "ka" }, "Nilai"), el("th", {}, "Sumber"))),
    el("tbody", {}, lain.flatMap((s) => s.nilai.map((v) => el("tr", {},
      el("td", {}, s.nama), el("td", {}, v.periode),
      el("td", { class: "ka" }, v.nilai == null ? v.nilai_teks || "–" : s.satuan === "USD" ? dolar(v.nilai) : rupiah(v.nilai)),
      el("td", {}, el("a", { href: v.url, rel: "noopener" }, s.sumber)))))),
  );
}

function gambarAsumsi(parameter) {
  $("tabel-asumsi").replaceChildren(
    el("thead", {}, el("tr", {}, el("th", {}, "Layanan"), ...SK.map((s) => el("th", { class: "ka" }, `Skenario ${s}`)))),
    el("tbody", {}, parameter.p_id_layanan.map((l) => el("tr", {}, el("td", { class: "nama" }, l.nama), ...SK.map((s) => el("td", { class: "ka" }, persen(l.p_id?.[s], 1)))))),
  );
}

function gambarSemua() {
  if (N.status === "berisi") {
    gambarRentang(); gambarTahunan(); gambarTabelTahunan(); gambarAsal(); gambarLawan(); gambarCakupan();
  }
  gambarBanding(N.pembanding);
}

async function mulai() {
  try {
    N = await ambilJson("data/neraca.json");
  } catch {
    $("kosong").hidden = false;
    $("kosong").querySelector("h2").textContent = "Berkas data tidak dapat dibaca";
    return;
  }
  const berisi = N.status === "berisi";
  $("kosong").hidden = berisi;
  $("kendali").hidden = !berisi;
  for (const id of ["utama", "bagian-asal", "bagian-lawan", "bagian-cakupan"]) $(id).hidden = !berisi;
  $("status-atas").textContent = berisi ? `Diperbarui ${tanggal(N.dibuat)}` : "Menunggu jalan data pertama";
  gambarAsumsi(N.parameter);
  gambarSemua();

  document.querySelectorAll("#kendali button").forEach((b) => b.addEventListener("click", () => {
    const [k, v] = b.dataset.def ? ["def", b.dataset.def] : ["mata", b.dataset.mata];
    keadaan[k] = v;
    b.parentElement.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    gambarSemua();
  }));
  let tunda;
  addEventListener("resize", () => { clearTimeout(tunda); tunda = setTimeout(() => berisi && gambarTahunan(), 150); });
}

mulai();
