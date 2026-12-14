// Peraga mesin pencocokan multi-bukti (Metodologi #pencocokan) dan tabel uji silang dari jalan terakhir.
import { el, ambilJson, persen, bilangan } from "./umum.js";

const BUKTI = [
  { k: "porsi", nama: "Porsi sapuan ≥ 90% ke satu exchange", bobot: (W) => W.porsi_dasar + W.porsi_sapuan * 0.8, awal: true },
  { k: "gas", nama: "Diisi gas oleh exchange lalu disapu", bobot: (W) => W.gas_lalu_sapu, awal: true },
  { k: "gas_khas", nama: "Jumlah gas sama dengan pola exchange", bobot: (W) => W.gas_khas, awal: false },
  { k: "kolektor", nama: "Disapu ke kolektor yang sama", bobot: (W) => W.kolektor, awal: false },
  { k: "irama", nama: "Jeda sapuan mirip kebiasaan exchange", bobot: (W) => W.irama, awal: false },
  { k: "jam", nama: "Jam sapuan mirip profil exchange", bobot: (W) => W.jam, awal: false },
  { k: "pengirim", nama: "Menerima dari banyak pengirim", bobot: (W) => W.pengirim, awal: true },
  { k: "penarikan", nama: "Menerima penarikan besar dari exchange", bobot: (W) => W.menerima_penarikan, awal: false, tolak: true },
  { k: "lain", nama: "Mengirim ke layanan lain", bobot: (W) => W.ke_layanan_lain, awal: false, tolak: true },
  { k: "tahan", nama: "Menahan saldo lebih dari 30 hari", bobot: (W) => W.tahan_lama, awal: false, tolak: true },
];

const logit = (p) => Math.log(p / (1 - p));
const sigmoid = (x) => 1 / (1 + Math.exp(-x));
const des = (x, d = 2) => x.toLocaleString("id-ID", { minimumFractionDigits: d, maximumFractionDigits: d });

export async function pasangPencocokan(figura, wadahEvaluasi) {
  const [konf, turunan] = await Promise.all([ambilJson("data/konfigurasi/deteksi.json").catch(() => null), ambilJson("data/label/turunan.json").catch(() => null)]);
  if (figura && konf) gambarPeraga(figura, konf);
  if (wadahEvaluasi) gambarEvaluasi(wadahEvaluasi, turunan?.multi_bukti, konf);
}

function gambarPeraga(figura, konf) {
  const W = konf.bobot, A = konf.ambang;
  const aktif = new Set(BUKTI.filter((b) => b.awal).map((b) => b.k));
  const daftar = el("ul", { class: "pc-bukti" });
  const meter = el("div", { class: "pc-meter", role: "img" });
  const isiMeter = el("i");
  meter.append(isiMeter, ...[["rendah", A.rendah], ["sedang", A.sedang], ["tinggi", A.tinggi]].map(([n, v]) => el("span", { class: `pc-ambang a-${n}`, style: `left:${v * 100}%`, title: `ambang ${n}` }, el("b", {}, n))));
  const angka = el("p", { class: "pc-angka", "aria-live": "polite" });
  const rumus = el("p", { class: "pc-rumus" });
  const segar = () => {
    const pilih = BUKTI.filter((b) => aktif.has(b.k));
    const jumlah = pilih.reduce((s, b) => s + b.bobot(W), 0);
    const p = sigmoid(logit(konf.prior) + jumlah);
    const tingkat = p >= A.tinggi ? "tinggi" : p >= A.sedang ? "sedang" : p >= A.rendah ? "rendah, belum diterbitkan" : "ditolak";
    isiMeter.style.width = `${(p * 100).toFixed(1)}%`;
    isiMeter.dataset.t = p >= A.sedang ? "terbit" : p >= A.rendah ? "kandidat" : "tolak";
    meter.setAttribute("aria-label", `Peluang ${persen(p, 1)}, keyakinan ${tingkat}`);
    angka.replaceChildren(el("b", {}, persen(p, 1)), ` peluang deposit address · keyakinan ${tingkat}`);
    rumus.textContent = `logit(${des(konf.prior)}) ${pilih.map((b) => `${b.bobot(W) >= 0 ? "+" : "−"} ${des(Math.abs(b.bobot(W)), 1)}`).join(" ")} = ${des(logit(konf.prior) + jumlah, 2)} → σ = ${des(p, 3)}`;
  };
  for (const b of BUKTI) {
    const id = `pc-${b.k}`;
    const kotak = el("input", { type: "checkbox", id, checked: aktif.has(b.k) ? "" : null, onchange: (e) => { e.target.checked ? aktif.add(b.k) : aktif.delete(b.k); segar(); } });
    if (!aktif.has(b.k)) kotak.checked = false;
    daftar.append(el("li", { class: b.tolak ? "tolak" : "" }, kotak, el("label", { for: id }, b.nama), el("span", { class: "pc-bobot" }, `${b.bobot(W) >= 0 ? "+" : "−"}${des(Math.abs(b.bobot(W)), 1)}`)));
  }
  figura.replaceChildren(
    el("div", { class: "pc-tata" }, daftar, el("div", { class: "pc-hasil" }, angka, meter, rumus,
      el("p", { class: "bantu" }, `Prior ${des(konf.prior)} karena kandidat sudah disaring lebih dulu. Angka di samping setiap bukti adalah bobotnya (log-likelihood ratio) dari deteksi.json.`))),
    el("figcaption", {}, "Bukti penolak (merah) bisa membatalkan beberapa bukti pendukung sekaligus. Kandidat di antara garis rendah dan sedang disimpan dan dinilai ulang setiap hari."));
  segar();
}

function gambarEvaluasi(wadah, M, konf) {
  const ev = M && typeof M === "object" ? M.evaluasi || {} : {};
  const baris = Object.entries(ev);
  if (!baris.length) {
    wadah.replaceChildren(el("p", { class: "bantu" }, "Hasil uji silang muncul setelah jalan data berikutnya mengumpulkan minimal " + (konf?.ambang?.min_uji_silang ?? 5) + " deposit address acuan untuk satu exchange."));
    return;
  }
  const t = el("table", { class: "data" },
    el("thead", {}, el("tr", {}, ...["Exchange", "Acuan", "Recall (leave-one-out)", "Kontrol negatif", "Salah pasang", "Jumlah gas khas", "Kolektor"].map((h) => el("th", {}, h)))),
    el("tbody", {}, ...baris.map(([e, x]) => el("tr", {}, el("td", { class: "nama" }, e), el("td", {}, bilangan(x.acuan)), el("td", {}, persen(x.recall, 1)), el("td", {}, bilangan(x.kontrol_negatif)), el("td", {}, `${bilangan(x.salah_pasang)} (${persen(x.fpr ?? 0, 2)})`), el("td", {}, bilangan(x.gas_khas)), el("td", {}, bilangan(x.kolektor))))));
  const r = M.per_keyakinan || {};
  wadah.replaceChildren(t, el("p", { class: "bantu" }, `Jalan terakhir menilai ${bilangan(M.dinilai)} kandidat: ${bilangan(r.tinggi || 0)} tinggi, ${bilangan(r.sedang || 0)} sedang, ${bilangan(r.rendah || 0)} rendah. ${bilangan(M.baru || 0)} label baru, ${bilangan(M.naik || 0)} naik keyakinan, dan ${bilangan(M.turun || 0)} dicabut.`));
}
