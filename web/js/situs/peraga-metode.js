// Peraga halaman Metodologi: apa yang diukur, dua definisi lintas negara, model berlapis,
// valuasi, konsentrasi (HHI), dan rentang skenario. Semua angka di sini ilustrasi, bukan hasil model.
import { el, bilangan } from "./umum.js";
import { WARNA, kurangi, panggung, bingkai, pemutar, bezier, lembut, bulatan, partikel, tulis, kotak } from "./peraga-mesin.js";

const ABU = "#6E819A";
const des = (x, d = 1) => x.toLocaleString("id-ID", { minimumFractionDigits: d, maximumFractionDigits: d });
const kartu = (judul, teks, catatan) => el("div", { class: "pm-kartu" }, el("h4", {}, judul), el("p", {}, teks), catatan ? el("p", { class: "pm-catatan" }, catatan) : null);

/** Tata letak: kanvas selebar peraga, pemutar di bawahnya, lalu kartu dan panel tambahan. */
function tata(isi, kanvas, pm, kartuW, tambahan) {
  isi.append(el("div", { class: "peraga-layar" }, kanvas), el("div", { class: "metode-kendali" }, pm.akar),
    el("div", { class: `metode-bawah${tambahan ? " dua" : ""}` }, kartuW, tambahan));
}

/** Pola arsir untuk bagian yang berasal dari model, bukan pengamatan langsung. */
function arsir(ctx, warna) {
  const c = document.createElement("canvas"); c.width = c.height = 8;
  const g = c.getContext("2d");
  g.fillStyle = "rgba(255,255,255,.05)"; g.fillRect(0, 0, 8, 8);
  g.strokeStyle = warna; g.lineWidth = 2; g.beginPath(); g.moveTo(-2, 10); g.lineTo(10, -2); g.moveTo(-2, 2); g.lineTo(2, -2); g.moveTo(6, 10); g.lineTo(10, 6); g.stroke();
  return ctx.createPattern(c, "repeat");
}

// ---------------------------------------------------------------------------
// 1. Apa yang diukur: order book, setor-tarik, lintas negara, arus versus saldo

export function peragaArus(figura) {
  const isi = bingkai(figura, { judul: "Apa yang tercatat di blockchain, dan apa yang tidak" });
  const LANGKAH = [
    ["Jual beli di order book", "Nasabah A menjual bitcoin kepada nasabah B di dalam exchange yang sama. Pertukaran ini cukup dicatat di pembukuan internal exchange, jadi tidak ada satu pun transaksi yang masuk ke blockchain. Nilai transaksi versi OJK naik, sedangkan arus on-chain tetap nol."],
    ["Setor dan tarik", "Nasabah menarik aset ke wallet pribadi atau menyetor dari sana. Perpindahan antaralamat ini tercatat di blockchain, lengkap dengan waktu, jumlah, dan hash-nya. Inilah bahan baku situs ini."],
    ["Arus lintas negara", "Aset dikirim dari wallet exchange lokal ke exchange luar negeri, atau sebaliknya. Transfer ini juga tercatat, dan karena counterparty-nya berada di luar negeri, nilainya dihitung sebagai arus lintas negara."],
    ["Arus, bukan saldo", "Bila dalam sebulan masuk 10 dan keluar 10, saldo exchange tidak berubah, tetapi arusnya 20: masuk 10 dan keluar 10. Yang diukur situs ini adalah nilai setiap perpindahan pada tanggal terjadinya, bukan posisi akhir."],
  ];
  const kanvas = el("canvas", { class: "peraga-kanvas", role: "img", "aria-label": "Animasi perbedaan transaksi order book dan transfer on-chain" });
  const kartuW = el("div", { class: "peraga-kartu-wadah", "aria-live": "polite" });
  const angka = {};
  const meter = el("dl", { class: "peraga-meter" }, ...[
    ["ojk", "Nilai transaksi versi OJK", "order book ditambah transfer"],
    ["rantai", "Arus on-chain teramati", "yang dihitung situs ini"],
    ["lintas", "Di antaranya lintas negara", "counterparty di luar negeri"],
    ["saldo", "Perubahan saldo exchange lokal", "masuk dikurangi keluar"],
  ].map(([k, j, s]) => el("div", { "data-k": k }, el("dt", {}, j, el("small", {}, s)), (angka[k] = el("dd", {}, "0")))));
  const pm = pemutar({ jumlah: LANGKAH.length, ubah: (i) => { S.i = i; S.t = 0; reset(); tulisK(); } });
  tata(isi, kanvas, pm, kartuW, meter);
  pm.pasangKunci(figura);
  const S = { i: 0, t: 0, p: [], blok: [], n: { ojk: 0, rantai: 0, lintas: 0, saldo: 0 }, jeda: {} };
  const reset = () => { S.p = []; S.blok = []; S.n = { ojk: 0, rantai: 0, lintas: 0, saldo: 0 }; S.jeda = {}; tulisAngka(); };
  const tulisK = () => kartuW.replaceChildren(kartu(`${S.i + 1}. ${LANGKAH[S.i][0]}`, LANGKAH[S.i][1], S.i === 0 ? "Inilah sebab nilai transaksi OJK selalu jauh lebih besar daripada arus on-chain. Keduanya mengukur hal yang berbeda." : null));
  const tulisAngka = () => { for (const k of Object.keys(S.n)) angka[k].textContent = (k === "saldo" && S.n[k] > 0 ? "+" : "") + bilangan(Math.round(S.n[k])); };
  // titik simpul dalam satuan maya (1000 × 440)
  const P = { a: { x: 130, y: 150 }, b: { x: 330, y: 150 }, lokal: { x: 230, y: 215 }, wallet: { x: 230, y: 395 }, ln: { x: 790, y: 170 } };
  const SALUR = {
    ob: { dari: "a", ke: "b", w: "#9FB0C4", rantai: false, c: { x: 230, y: 95 } },
    ob2: { dari: "b", ke: "a", w: "#9FB0C4", rantai: false, c: { x: 230, y: 205 } },
    tarik: { dari: "lokal", ke: "wallet", w: WARNA.fiat, rantai: true, c: { x: 140, y: 310 }, saldo: -1 },
    setor: { dari: "wallet", ke: "lokal", w: WARNA.fiat, rantai: true, c: { x: 320, y: 310 }, saldo: 1 },
    keluar: { dari: "lokal", ke: "ln", w: WARNA.keluar, rantai: true, lintas: true, c: { x: 510, y: 330 }, saldo: -1 },
    masuk: { dari: "ln", ke: "lokal", w: WARNA.kripto, rantai: true, lintas: true, c: { x: 510, y: 250 }, saldo: 1 },
  };
  const aktif = () => [["ob", "ob2"], ["ob", "tarik", "setor"], ["ob", "keluar", "masuk", "setor"], ["keluar", "masuk"]][S.i];
  let akhirAngka = 0;
  panggung(kanvas, (s, dt) => {
    const { ctx, W, H, k, ky } = s;
    const X = (v) => v * k, Y = (v) => v * ky;
    const q = (n) => ({ x: X(P[n].x), y: Y(P[n].y) });
    ctx.clearRect(0, 0, W, H);
    S.t += dt;
    if (!kurangi() && pm.S.jalan && S.t > 7 / pm.S.cepat) pm.maju();
    // kotak exchange
    kotak(ctx, X(40), Y(40), X(380), Y(215), 14, "rgba(47,196,174,.07)", "rgba(47,196,174,.45)");
    tulis(ctx, "Exchange lokal berizin", X(60), Y(62), { ukuran: Math.max(10, 13 * k), rata: "left", warna: "#BFEFE6" });
    kotak(ctx, X(80), Y(110), X(300), Y(80), 10, "rgba(255,255,255,.03)", "rgba(255,255,255,.12)");
    tulis(ctx, "order book internal", X(230), Y(122), { ukuran: Math.max(8, 10 * k), warna: WARNA.teks2 });
    kotak(ctx, X(620), Y(60), X(340), Y(180), 14, "rgba(228,106,46,.08)", "rgba(228,106,46,.5)");
    tulis(ctx, "Exchange luar negeri", X(790), Y(84), { ukuran: Math.max(10, 13 * k), warna: "#F7C3A6" });
    bulatan(ctx, X(P.ln.x), Y(P.ln.y), 18 * Math.max(0.7, k), "rgba(228,106,46,.35)", WARNA.keluar);
    bulatan(ctx, X(P.lokal.x), Y(P.lokal.y), 10 * Math.max(0.7, k), "rgba(47,196,174,.45)", WARNA.fiat);
    for (const n of ["a", "b"]) { bulatan(ctx, X(P[n].x), Y(P[n].y), 13 * Math.max(0.7, k), "rgba(255,255,255,.08)", "rgba(255,255,255,.45)"); tulis(ctx, n.toUpperCase(), X(P[n].x), Y(P[n].y), { ukuran: Math.max(9, 12 * k), warna: "#fff" }); }
    bulatan(ctx, X(P.wallet.x), Y(P.wallet.y), 15 * Math.max(0.7, k), "rgba(76,155,255,.22)", WARNA.kripto);
    tulis(ctx, "Wallet pribadi", X(P.wallet.x + 26), Y(P.wallet.y), { ukuran: Math.max(9, 12 * k), rata: "left", warna: "#BFD8FF" });
    // pita blockchain
    const by = Y(290), bh = Y(34);
    kotak(ctx, X(440), by, X(520), bh, 8, "rgba(255,255,255,.04)", "rgba(255,255,255,.14)");
    tulis(ctx, "Blockchain publik: satu kotak untuk setiap transfer yang tercatat", X(446), by - 10, { ukuran: Math.max(8, 10.5 * k), rata: "left", maks: X(510) });
    const lebarBlok = X(9);
    S.blok.forEach((b, i) => { const x = X(446) + i * (lebarBlok + 2); if (x < X(950)) kotak(ctx, x, by + 6, lebarBlok, bh - 12, 2, b, null); });
    if (S.i === 0) tulis(ctx, "kosong: jual beli di order book tidak dikirim ke blockchain", X(700), by + bh / 2, { ukuran: Math.max(8, 11 * k), warna: "rgba(220,230,242,.6)", maks: X(500) });
    // partikel
    if (!kurangi()) for (const id of aktif()) {
      S.jeda[id] = (S.jeda[id] ?? Math.random()) - dt * pm.S.cepat * (id.startsWith("ob") ? 2.4 : 1.4);
      if (S.jeda[id] <= 0) { S.jeda[id] = 1; S.p.push({ id, t: 0, v: 5 + Math.round(Math.random() * 10) }); }
    }
    for (const p of S.p) {
      const c = SALUR[p.id];
      p.t += dt * 0.7 * pm.S.cepat;
      const u = lembut(Math.min(1, p.t));
      const titik = bezier(q(c.dari), { x: X(c.c.x), y: Y(c.c.y) }, q(c.ke), u);
      partikel(ctx, titik, c.w, Math.sin(Math.PI * Math.min(1, p.t)) * 0.9 + 0.1, 2.6 * Math.max(0.8, k));
      if (p.t >= 1 && !p.selesai) {
        p.selesai = true;
        S.n.ojk += p.v;
        if (c.rantai) { S.n.rantai += p.v; S.blok.push(c.w); if (S.blok.length > 52) S.blok.shift(); }
        if (c.lintas) S.n.lintas += p.v;
        if (c.saldo) S.n.saldo += c.saldo * p.v;
      }
    }
    S.p = S.p.filter((p) => p.t < 1.05);
    if (S.i === 3) {
      tulis(ctx, "arus = masuk + keluar", X(700), Y(372), { ukuran: Math.max(10, 13 * k), warna: "#fff" });
      tulis(ctx, "perubahan saldo = masuk − keluar", X(700), Y(398), { ukuran: Math.max(9, 12 * k), warna: WARNA.teks2 });
    }
    if (s.t - akhirAngka > 0.15) { akhirAngka = s.t; tulisAngka(); }
  }, { rasio: (w, p) => (p ? 0.46 : 0.44), tinggiMaya: 440, figura, lebarMin: 560 });
  tulisK();
  if (kurangi()) { S.n = { ojk: 120, rantai: 0, lintas: 0, saldo: 0 }; tulisAngka(); }
}

// ---------------------------------------------------------------------------
// 2. Dua definisi lintas negara

export function peragaDefinisi(figura) {
  const isi = bingkai(figura, { judul: "Definisi A dan B pada transfer yang sama" });
  const geser = el("input", { type: "range", min: 0, max: 80, step: 1, value: 20, "aria-label": "Perkiraan porsi pengguna Indonesia di exchange luar negeri" });
  const nilaiP = el("output", {}, "20%");
  const pilih = el("div", { class: "peraga-pilih kedua" }, ...[[2, "Exchange global besar"], [20, "Exchange yang populer di Asia Tenggara"], [55, "Exchange yang banyak dipakai orang Indonesia"]].map(([v, n]) => el("button", { type: "button", "aria-pressed": "false", onclick: () => { geser.value = v; ubah(); } }, n)));
  const ringkas = el("p", { class: "peraga-ringkas besar", "aria-live": "polite" });
  const kanvas = el("canvas", { class: "peraga-kanvas", role: "img", "aria-label": "Animasi transfer ke exchange luar negeri yang dihitung menurut definisi A dan B" });
  isi.append(
    el("div", { class: "peraga-pilihan" }, el("label", { class: "peraga-geser" }, el("span", {}, "Porsi pengguna Indonesia di exchange tujuan, p", el("sub", {}, "ID"), ": ", nilaiP), geser), pilih),
    el("div", { class: "peraga-layar" }, kanvas), ringkas);
  const S = { p: 0.2, q: [], jeda: 0 };
  function ubah() {
    S.p = geser.value / 100; nilaiP.textContent = `${geser.value}%`;
    geser.style.setProperty("--p", `${(geser.value / 80) * 100}%`);
    pilih.querySelectorAll("button").forEach((b, i) => b.setAttribute("aria-pressed", String([2, 20, 55][i] === +geser.value)));
    const b = 100 * (1 - S.p);
    ringkas.textContent = `Dari setiap US$100 yang dikirim ke exchange tersebut, definisi A mencatat US$100 sebagai arus lintas negara. Definisi B hanya mencatat US$${des(b, 0)}, karena sekitar US$${des(100 - b, 0)} diperkirakan tetap milik pengguna Indonesia yang menaruh asetnya di sana.`;
  }
  geser.addEventListener("input", ubah);
  ubah();
  const pola = {};
  panggung(kanvas, (s, dt) => {
    const { ctx, W, H, k, ky } = s;
    const X = (v) => v * k, Y = (v) => v * ky;
    ctx.clearRect(0, 0, W, H);
    pola.biru ??= arsir(ctx, "rgba(76,155,255,.75)");
    const a = { x: X(140), y: Y(95) }, b = { x: X(860), y: Y(95) }, c = { x: X(500), y: Y(20) };
    ctx.strokeStyle = "rgba(255,255,255,.12)"; ctx.lineWidth = 1.5; ctx.setLineDash([5, 6]);
    ctx.beginPath(); ctx.moveTo(X(500), Y(10)); ctx.lineTo(X(500), Y(175)); ctx.stroke(); ctx.setLineDash([]);
    tulis(ctx, "Indonesia", X(470), Y(170), { ukuran: Math.max(8, 10 * k), rata: "right" });
    tulis(ctx, "luar negeri", X(530), Y(170), { ukuran: Math.max(8, 10 * k), rata: "left" });
    bulatan(ctx, a.x, a.y, 24 * Math.max(0.7, k), "rgba(47,196,174,.3)", WARNA.fiat);
    tulis(ctx, "Exchange lokal", a.x, a.y + 44 * Math.max(0.7, k), { ukuran: Math.max(9, 12 * k), warna: "#BFEFE6" });
    bulatan(ctx, b.x, b.y, 24 * Math.max(0.7, k), "rgba(228,106,46,.3)", WARNA.keluar);
    tulis(ctx, "Exchange luar negeri", b.x, b.y + 44 * Math.max(0.7, k), { ukuran: Math.max(9, 12 * k), warna: "#F7C3A6" });
    if (!kurangi()) { S.jeda -= dt; if (S.jeda <= 0) { S.jeda = 0.12; S.q.push({ t: 0, id: Math.random() < S.p, o: (Math.random() - 0.5) * 30 }); } }
    for (const p of S.q) {
      p.t += dt * 0.45;
      const t = bezier(a, { x: c.x, y: c.y + p.o * ky }, b, lembut(Math.min(1, p.t)));
      partikel(ctx, t, p.id ? WARNA.kripto : WARNA.keluar, Math.min(1, (1 - p.t) * 4), 2.6 * Math.max(0.8, k));
    }
    S.q = S.q.filter((p) => p.t < 1);
    // dua batang
    const x0 = X(250), lebar = X(700), h = Math.max(16, Y(30));
    const baris = [["Definisi A", "lokasi exchange", 1], ["Definisi B", "domisili pengguna", 1 - S.p]];
    baris.forEach(([n, sub, v], i) => {
      const y = Y(205 + i * 62);
      tulis(ctx, n, X(30), y + h / 2 - 7, { ukuran: Math.max(10, 13 * k), rata: "left", warna: "#fff" });
      tulis(ctx, sub, X(30), y + h / 2 + 9, { ukuran: Math.max(8, 10.5 * k), rata: "left" });
      kotak(ctx, x0, y, lebar, h, 6, "rgba(255,255,255,.05)", null);
      kotak(ctx, x0, y, lebar * v, h, 6, WARNA.keluar, null);
      if (i === 1 && S.p > 0) { kotak(ctx, x0 + lebar * v + 2, y, lebar * S.p - 2, h, 6, pola.biru, "rgba(76,155,255,.7)"); if (lebar * S.p > 150) tulis(ctx, "dikeluarkan: tetap milik pengguna ID", x0 + lebar * (v + S.p / 2), y + h / 2, { ukuran: Math.max(8, 10.5 * k), warna: "#fff", maks: lebar * S.p - 8 }); }
      tulis(ctx, `US$${des(100 * v, 0)}`, x0 + lebar * v - 8, y + h / 2, { ukuran: Math.max(9, 12 * k), rata: "right", warna: "#fff" });
    });
  }, { rasio: (w, p) => (p ? 0.42 : w < 560 ? 0.62 : 0.36), tinggiMaya: 340, figura });
}

// ---------------------------------------------------------------------------
// 3. Model berlapis

export function peragaLapisan(figura) {
  const isi = bingkai(figura, { judul: "Lima lapisan, dari yang teramati ke yang dimodelkan" });
  // Komposisi ilustrasi: 100 satuan transfer di wallet exchange lokal.
  const B = { asing: 30, lokal: 10, prot: 6, idrt: 2, tak: 52 }, L2 = { depLN: 18, depID: 6, pribadi: 28 }, pID = 0.2, zona = 0.8;
  const A = B.asing + L2.depLN + L2.pribadi * (1 - zona), Bdef = (B.asing + L2.depLN) * (1 - pID) + L2.pribadi * (1 - zona), Dom = B.lokal + L2.depID + L2.pribadi * zona;
  const LANGKAH = [
    ["L1 · Wallet exchange lokal dan counterparty-nya", "Riwayat semua wallet exchange lokal yang berlabel ditarik. Setiap transfer dipilah menurut counterparty-nya: exchange luar negeri berlabel, exchange lokal lain, protokol, penerbit stablecoin rupiah, atau alamat tanpa label. Bagian berlabel adalah pengamatan langsung.", "tinggi"],
    ["L2 · Menelaah counterparty tanpa label", "Counterparty tanpa label diperiksa lewat sampel. Alamat yang meneruskan dana ke exchange luar negeri dianggap deposit address exchange itu; yang meneruskan ke exchange lokal dianggap deposit address lokal; sisanya wallet pribadi.", "sedang"],
    ["L3 · Porsi pengguna Indonesia di exchange luar negeri", `Khusus definisi B, arus ke exchange luar negeri dikurangi porsi yang diperkirakan masih milik pengguna Indonesia. Di peraga ini porsinya ${des(pID * 100, 0)}%, sehingga bagian berarsir tidak dihitung sebagai lintas negara.`, "sedang"],
    ["L4 · Domisili wallet pribadi", `Wallet pribadi yang berhubungan dengan exchange lokal kemungkinan besar milik penduduk Indonesia. Peluang itu dikoreksi dengan pola jam transaksinya. Di peraga ini ${des(zona * 100, 0)}% dinilai domestik.`, "rendah"],
    ["L5 · Stablecoin rupiah", "Pencetakan dan penebusan IDRT atau XIDR oleh penerbitnya bukan perpindahan dana ke luar negeri. Transfer dengan penerbit dipisahkan agar tidak ikut dihitung.", "tinggi"],
    ["Hasil", `Dari 100 satuan transfer, definisi A mencatat ${des(A)} sebagai lintas negara dan definisi B ${des(Bdef)}. Sebanyak ${des(Dom)} tergolong domestik. Protokol dan penerbit stablecoin dilaporkan terpisah. Bagian polos berasal dari pengamatan; bagian berarsir berasal dari model.`, "campuran"],
  ];
  const kanvas = el("canvas", { class: "peraga-kanvas", role: "img", "aria-label": "Batang bertingkat yang menunjukkan kontribusi setiap lapisan model" });
  const kartuW = el("div", { class: "peraga-kartu-wadah", "aria-live": "polite" });
  const pm = pemutar({ jumlah: LANGKAH.length, ubah: (i) => { S.i = i; S.t = 0; tulisK(); } });
  tata(isi, kanvas, pm, kartuW);
  pm.pasangKunci(figura);
  const S = { i: 0, t: 0 };
  const tulisK = () => {
    const [j, t, y] = LANGKAH[S.i];
    kartuW.replaceChildren(el("div", { class: "pm-kartu" }, el("h4", {}, j), el("p", {}, t),
      el("p", { class: "pm-catatan" }, y === "campuran" ? "Angka di peraga ini ilustrasi. Nilai sebenarnya setiap tahun ada di halaman Ringkasan." : `Ketergantungan pada asumsi: ${y === "tinggi" ? "rendah, karena berasal dari label" : y === "sedang" ? "sedang" : "lebih tinggi, karena memakai inferensi perilaku"}.`)));
  };
  const pola = {};
  panggung(kanvas, (s, dt) => {
    const { ctx, W, H, k, ky } = s;
    const X = (v) => v * k, Y = (v) => v * ky;
    ctx.clearRect(0, 0, W, H);
    S.t += dt;
    if (!kurangi() && pm.S.jalan && S.t > 7.5 / pm.S.cepat) pm.maju();
    for (const [n, w] of [["oranye", "rgba(228,106,46,.85)"], ["hijau", "rgba(47,196,174,.85)"], ["biru", "rgba(76,155,255,.85)"], ["abu", "rgba(159,176,196,.7)"]]) pola[n] ??= arsir(ctx, w);
    const x0 = X(230), skala = X(720) / 100, h = Math.max(18, Y(34));
    const muncul = kurangi() ? 1 : Math.min(1, S.t * 1.6);
    const seg = (y, x, v, isiW, label, garis) => {
      const w = v * skala;
      kotak(ctx, x0 + x * skala + 1, y, Math.max(1, w - 2), h, 5, isiW, garis);
      if (label && w > 44 * k) tulis(ctx, label, x0 + (x + v / 2) * skala, y + h / 2, { ukuran: Math.max(8, 11 * k), warna: "#fff", maks: w - 6 });
    };
    const judulBaris = (y, a, b, nyala) => { tulis(ctx, a, X(20), y + h / 2 - 7, { ukuran: Math.max(9, 12 * k), rata: "left", warna: nyala ? "#fff" : WARNA.teks2, maks: X(200) }); tulis(ctx, b, X(20), y + h / 2 + 8, { ukuran: Math.max(8, 10 * k), rata: "left", maks: X(200) }); };
    const rows = [];
    // baris 1: L1
    rows.push((y, n) => {
      judulBaris(y, "Semua transfer", "L1 · label", n);
      let x = 0;
      for (const [v, w, l] of [[B.asing, WARNA.keluar, "LN berlabel"], [B.lokal, WARNA.fiat, "lokal"], [B.prot, WARNA.ungu, "protokol"], [B.idrt, WARNA.kuning, ""], [B.tak, ABU, "tanpa label"]]) { seg(y, x, v, S.i === 4 && w === WARNA.kuning ? "#fff" : w, l); x += v; }
    });
    // baris 2: L2
    rows.push((y, n) => {
      judulBaris(y, "Tanpa label dipilah", "L2 · sampel", n);
      const x = B.asing + B.lokal + B.prot + B.idrt;
      ctx.strokeStyle = "rgba(255,255,255,.2)"; ctx.setLineDash([3, 4]);
      ctx.beginPath(); ctx.moveTo(x0 + x * skala, y - Y(14)); ctx.lineTo(x0 + x * skala, y); ctx.stroke(); ctx.setLineDash([]);
      seg(y, x, L2.depLN * muncul, pola.oranye, "deposit LN", "rgba(228,106,46,.7)");
      seg(y, x + L2.depLN * muncul, L2.depID * muncul, pola.hijau, "", "rgba(47,196,174,.7)");
      seg(y, x + (L2.depLN + L2.depID) * muncul, L2.pribadi * muncul, pola.biru, "wallet pribadi", "rgba(76,155,255,.7)");
    });
    // baris 3: L3
    rows.push((y, n) => {
      judulBaris(y, "Arus ke exchange LN", "L3 · porsi pengguna ID", n);
      const f = B.asing + L2.depLN, m = S.i === 2 ? muncul : 1;
      seg(y, 0, B.asing * (1 - pID * m), WARNA.keluar, "lintas (B)");
      seg(y, B.asing * (1 - pID * m), L2.depLN * (1 - pID * m), pola.oranye, "", "rgba(228,106,46,.7)");
      seg(y, f * (1 - pID * m), f * pID * m, pola.biru, "milik pengguna ID", "rgba(76,155,255,.8)");
    });
    // baris 4: L4
    rows.push((y, n) => {
      judulBaris(y, "Wallet pribadi", "L4 · zona waktu", n);
      const m = S.i === 3 ? muncul : 1;
      seg(y, 0, L2.pribadi * zona * m, pola.hijau, "penduduk ID", "rgba(47,196,174,.7)");
      seg(y, L2.pribadi * zona * m, L2.pribadi * (1 - zona * m), pola.oranye, "luar negeri", "rgba(228,106,46,.7)");
    });
    // baris 5: L5
    rows.push((y, n) => {
      judulBaris(y, "Penerbit stablecoin rupiah", "L5 · dipisahkan", n);
      seg(y, 0, B.idrt * 4, WARNA.kuning, "mint/burn");
      tulis(ctx, "tidak dihitung sebagai lintas negara", x0 + B.idrt * 4 * skala + X(12), y + h / 2, { ukuran: Math.max(8, 11 * k), rata: "left" });
    });
    // baris 6: hasil
    rows.push((y, n) => {
      judulBaris(y, "Hasil (definisi A)", "polos: teramati, arsir: model", n);
      seg(y, 0, B.asing, WARNA.keluar, "teramati");
      seg(y, B.asing, A - B.asing, pola.oranye, "dimodelkan", "rgba(228,106,46,.7)");
      seg(y, A, B.lokal, WARNA.fiat, "");
      seg(y, A + B.lokal, Dom - B.lokal, pola.hijau, "domestik", "rgba(47,196,174,.7)");
      seg(y, A + Dom, B.prot, WARNA.ungu, "");
      seg(y, A + Dom + B.prot, B.idrt, WARNA.kuning, "");
    });
    const jarak = (H - Y(28)) / 6;
    const nama = [["Semua transfer", "L1 · label"], ["Tanpa label dipilah", "L2 · sampel"], ["Arus ke exchange LN", "L3 · porsi pengguna ID"], ["Wallet pribadi", "L4 · zona waktu"], ["Penerbit stablecoin rupiah", "L5 · dipisahkan"], ["Hasil (definisi A)", "polos: teramati, arsir: model"]];
    rows.forEach((f, i) => {
      if (i > S.i) {
        const y = Y(16) + i * jarak;
        ctx.globalAlpha = 0.35; judulBaris(y, ...nama[i], false); kotak(ctx, x0, y, X(720), h, 5, null, "rgba(255,255,255,.18)"); ctx.globalAlpha = 1;
        return;
      }
      const y = Y(16) + i * jarak;
      if (i === S.i) kotak(ctx, X(8), y - Y(8), X(984), h + Y(16), 10, "rgba(76,155,255,.08)", "rgba(76,155,255,.3)");
      ctx.globalAlpha = i === S.i ? 1 : 0.55; f(y, i === S.i); ctx.globalAlpha = 1;
    });
  }, { rasio: (w, p) => (p ? 0.46 : 0.5), tinggiMaya: 440, figura, lebarMin: 580 });
  tulisK();
}

// ---------------------------------------------------------------------------
// 4. Valuasi

export function peragaValuasi(figura) {
  const isi = bingkai(figura, { judul: "Dari jumlah token ke dolar dan rupiah" });
  const KURS = 15600;
  const KASUS = [
    { j: "Harga tersedia pada tanggal transfer", tok: "ETH", jml: 1.5, tgl: 12, harga: { 12: 4050, 11: 3990, 10: 3920, 9: 3870, 8: 3810, 7: 3790, 6: 3760, 5: 3700 }, t: "Harga harian ETH pada tanggal transfer diambil dari DefiLlama, lalu dikalikan dengan jumlah token. Hasilnya dikonversi ke rupiah dengan kurs harian." },
    { j: "Harga kosong, dicari mundur", tok: "LINK", jml: 400, tgl: 12, harga: { 9: 19.2, 8: 19.6, 7: 19.4, 6: 18.9, 5: 18.7 }, t: "Harga pada tanggal transfer tidak tersedia. Pencarian mundur satu hari demi satu hari, paling jauh tujuh hari, sampai ditemukan harga terdekat." },
    { j: "Stablecoin dolar", tok: "USDT", jml: 10000, tgl: 12, stabil: 1, t: "Stablecoin dolar seperti USDT dan USDC dinilai satu dolar per token. Tidak perlu mencari harga." },
    { j: "Stablecoin rupiah", tok: "IDRT", jml: 50000000, tgl: 12, rupiah: true, t: "Stablecoin rupiah dinilai satu rupiah per token, lalu dikonversi ke dolar dengan kurs harian yang sama." },
    { j: "Token di luar daftar aset", tok: "TOKENX", jml: 1e9, tgl: 12, tolak: true, t: "Token yang tidak ada di daftar aset.json tidak diberi nilai. Siapa pun bisa membuat token dengan nama mirip dan mengklaim harga tinggi; tanpa saringan ini, token sampah bisa menggelembungkan estimasi hingga miliaran dolar." },
  ];
  const kanvas = el("canvas", { class: "peraga-kanvas", role: "img", "aria-label": "Animasi pencarian harga dan konversi nilai transfer" });
  const kartuW = el("div", { class: "peraga-kartu-wadah", "aria-live": "polite" });
  const pm = pemutar({ jumlah: KASUS.length, ubah: (i) => { S.i = i; S.t = 0; tulisK(); } });
  tata(isi, kanvas, pm, kartuW);
  pm.pasangKunci(figura);
  const S = { i: 0, t: 0 };
  const hasil = (c) => {
    if (c.tolak) return null;
    if (c.stabil) return { hari: c.tgl, h: 1, usd: c.jml };
    if (c.rupiah) return { hari: c.tgl, h: 1 / KURS, usd: c.jml / KURS };
    for (let d = c.tgl; d >= c.tgl - 7; d--) if (c.harga[d] != null) return { hari: d, h: c.harga[d], usd: c.jml * c.harga[d] };
    return null;
  };
  const tulisK = () => {
    const c = KASUS[S.i], r = hasil(c);
    const rumus = c.tolak ? "Nilai: tidak dihitung. Dicatat sebagai transfer tanpa data harga." : c.rupiah ? `${bilangan(c.jml)} IDRT = Rp${bilangan(c.jml)} ÷ ${bilangan(KURS)} = US$${bilangan(Math.round(r.usd))}` : `${bilangan(c.jml)} ${c.tok} × US$${bilangan(r.h)} = US$${bilangan(Math.round(r.usd))} ≈ Rp${des(r.usd * KURS / 1e6)} juta`;
    kartuW.replaceChildren(el("div", { class: "pm-kartu" }, el("h4", {}, `${S.i + 1}. ${c.j}`), el("p", {}, c.t), el("p", { class: "pm-rumus" }, rumus), el("p", { class: "pm-catatan" }, "Harga, tanggal, dan kurs di peraga ini ilustrasi. Penghitungan pajak tetap memakai kurs yang ditetapkan Menteri Keuangan.")));
  };
  panggung(kanvas, (s, dt) => {
    const { ctx, W, H, k, ky } = s;
    const X = (v) => v * k, Y = (v) => v * ky;
    ctx.clearRect(0, 0, W, H);
    S.t += dt;
    if (!kurangi() && pm.S.jalan && S.t > 7 / pm.S.cepat) pm.maju();
    const c = KASUS[S.i], r = hasil(c);
    // kartu transfer
    kotak(ctx, X(30), Y(30), X(260), Y(110), 12, "rgba(76,155,255,.12)", "rgba(76,155,255,.5)");
    tulis(ctx, "Transfer teramati", X(48), Y(52), { ukuran: Math.max(8, 10.5 * k), rata: "left" });
    tulis(ctx, `${bilangan(c.jml)} ${c.tok}`, X(48), Y(86), { ukuran: Math.max(12, 22 * k), rata: "left", warna: "#fff", tebal: 700, maks: X(225) });
    tulis(ctx, `tanggal ${c.tgl} Maret`, X(48), Y(118), { ukuran: Math.max(9, 12 * k), rata: "left", warna: "#BFD8FF" });
    // deret tanggal
    const hari = Array.from({ length: 8 }, (_, i) => c.tgl - 7 + i);
    const lebarSel = X(76), x0 = X(320);
    tulis(ctx, c.stabil || c.rupiah ? "Harga tidak perlu dicari" : c.tolak ? "Token tidak dikenal: harga tidak dicari" : "Harga harian DefiLlama, paling jauh 7 hari ke belakang", x0, Y(40), { ukuran: Math.max(8, 10.5 * k), rata: "left", maks: X(640) });
    const pindai = c.stabil || c.rupiah || c.tolak ? -1 : Math.min(c.tgl - (r?.hari ?? c.tgl - 7), Math.floor(S.t * 1.6));
    hari.forEach((d, i) => {
      const x = x0 + i * (lebarSel + X(4)), y = Y(58);
      const ada = c.harga?.[d] != null, mundur = c.tgl - d;
      const dipindai = pindai >= 0 && mundur >= 0 && mundur <= pindai;
      const terpilih = r && d === r.hari && pindai >= c.tgl - r.hari && !c.stabil && !c.rupiah;
      kotak(ctx, x, y, lebarSel, Y(70), 8, terpilih ? "rgba(47,196,174,.3)" : dipindai ? "rgba(255,255,255,.08)" : "rgba(255,255,255,.03)", terpilih ? WARNA.fiat : d === c.tgl ? "rgba(76,155,255,.8)" : "rgba(255,255,255,.12)");
      tulis(ctx, String(d), x + lebarSel / 2, y + Y(18), { ukuran: Math.max(8, 11 * k), warna: d === c.tgl ? "#BFD8FF" : WARNA.teks2 });
      tulis(ctx, c.stabil ? "1" : c.rupiah || c.tolak ? "·" : ada ? (c.harga[d] >= 100 ? bilangan(c.harga[d]) : des(c.harga[d])) : "kosong", x + lebarSel / 2, y + Y(46), { ukuran: Math.max(8, 11.5 * k), warna: ada || c.stabil ? "#fff" : "rgba(255,90,110,.8)", maks: lebarSel - 6 });
    });
    if (pindai >= 0) { const x = x0 + (7 - Math.min(pindai, 7)) * (lebarSel + X(4)); ctx.strokeStyle = WARNA.kuning; ctx.lineWidth = 2; ctx.strokeRect(x - 2, Y(56), lebarSel + 4, Y(74)); }
    // hasil
    const yh = Y(190);
    const siap = c.stabil || c.rupiah || c.tolak || pindai >= c.tgl - (r?.hari ?? 0);
    if (siap) {
      const tampil = kurangi() ? 1 : Math.min(1, (S.t - (c.stabil || c.rupiah || c.tolak ? 0.3 : (c.tgl - r.hari) / 1.6 + 0.3)) * 2);
      ctx.globalAlpha = Math.max(0, tampil);
      if (c.tolak) {
        kotak(ctx, X(30), yh, X(940), Y(110), 12, "rgba(255,90,110,.1)", "rgba(255,90,110,.6)");
        tulis(ctx, "Tidak diberi nilai", X(500), yh + Y(40), { ukuran: Math.max(12, 20 * k), warna: "#FFB3BD", tebal: 700 });
        tulis(ctx, "masuk kelompok \"transfer tanpa data harga\", tidak ikut dijumlahkan", X(500), yh + Y(76), { ukuran: Math.max(9, 12 * k), warna: "#DCE6F2", maks: X(900) });
      } else {
        const kol = c.rupiah
          ? [["Nilai dalam rupiah", `Rp${des(c.jml / 1e6)} juta`, WARNA.fiat], ["Kurs harian (Frankfurter)", `Rp${bilangan(KURS)}`, WARNA.teks2], ["Nilai dalam dolar", `US$${bilangan(Math.round(r.usd))}`, WARNA.kripto]]
          : [["Nilai dalam dolar", `US$${bilangan(Math.round(r.usd))}`, WARNA.kripto], ["Kurs harian (Frankfurter)", `Rp${bilangan(KURS)}`, WARNA.teks2], ["Nilai dalam rupiah", `Rp${des(r.usd * KURS / 1e6)} juta`, WARNA.fiat]];
        kol.forEach(([a, b, w], i) => {
          const x = X(30 + i * 320);
          kotak(ctx, x, yh, X(300), Y(110), 12, "rgba(255,255,255,.04)", "rgba(255,255,255,.14)");
          tulis(ctx, a, x + X(150), yh + Y(30), { ukuran: Math.max(8, 11 * k) });
          tulis(ctx, b, x + X(150), yh + Y(70), { ukuran: Math.max(11, 20 * k), warna: w === WARNA.teks2 ? "#fff" : w, tebal: 700, maks: X(280) });
          if (i < 2) tulis(ctx, i === 0 ? (c.rupiah ? "÷" : "×") : "=", x + X(310), yh + Y(55), { ukuran: Math.max(12, 18 * k), warna: "#fff" });
        });
      }
      ctx.globalAlpha = 1;
    }
  }, { rasio: (w, p) => (p ? 0.4 : 0.36), tinggiMaya: 330, figura, lebarMin: 600 });
  tulisK();
}

// ---------------------------------------------------------------------------
// 5. Konsentrasi counterparty (HHI)

export function peragaHhi(figura) {
  const isi = bingkai(figura, { judul: "Menghitung konsentrasi counterparty (HHI)" });
  const POLA = {
    tersebar: [14, 13, 13, 12, 12, 12, 12, 12],
    sedang: [32, 22, 14, 10, 8, 6, 5, 3],
    terpusat: [68, 12, 7, 5, 3, 2, 2, 1],
  };
  const pilih = el("div", { class: "peraga-pilih" });
  const batang = el("ol", { class: "hhi-batang" });
  const jarum = el("i", { class: "hhi-jarum" });
  const nilaiH = el("b", {}, "0");
  const kat = el("span", { class: "hhi-kat" });
  const lima = el("span", {});
  const rumus = el("p", { class: "hhi-rumus", "aria-live": "polite" });
  isi.append(
    el("p", { class: "peraga-ringkas" }, "Setiap batang adalah porsi satu counterparty terhadap seluruh arus. HHI adalah jumlah kuadrat porsi dalam persen, sehingga nilainya antara hampir 0 (sangat tersebar) dan 10.000 (satu counterparty menguasai semuanya)."),
    pilih,
    el("div", { class: "hhi-badan" }, batang,
      el("div", { class: "hhi-panel" },
        el("div", { class: "hhi-angka" }, el("small", {}, "HHI"), nilaiH, kat),
        el("div", { class: "hhi-skala" }, el("span", { "data-z": "rendah" }), el("span", { "data-z": "sedang" }), el("span", { "data-z": "tinggi" }), jarum),
        el("div", { class: "hhi-label" }, el("span", {}, "0"), el("span", { style: "right:0" }, "10.000")),
        el("ul", { class: "hhi-zona" }, el("li", { "data-z": "rendah" }, "di bawah 1.500: tidak terkonsentrasi"), el("li", { "data-z": "sedang" }, "1.500 sampai 2.500: sedang"), el("li", { "data-z": "tinggi" }, "di atas 2.500: sangat terkonsentrasi")),
        el("p", { class: "hhi-lima" }, "Porsi lima terbesar: ", lima))),
    rumus);
  let kini = POLA.sedang;
  const gambar = (porsi) => {
    kini = porsi;
    const tot = porsi.reduce((a, b) => a + b, 0), s = porsi.map((v) => (v / tot) * 100);
    const h = s.reduce((a, v) => a + v * v, 0);
    batang.replaceChildren(...s.map((v, i) => el("li", {}, el("span", { class: "hhi-nama" }, `Counterparty ${String.fromCharCode(65 + i)}`), el("span", { class: "hhi-isi" }, el("i", { style: `width:${v}%` })), el("span", { class: "hhi-nilai" }, `${des(v, 0)}%`, el("small", {}, ` → ${bilangan(Math.round(v * v))}`)))));
    nilaiH.textContent = bilangan(Math.round(h));
    const z = h < 1500 ? ["tidak terkonsentrasi", "rendah"] : h <= 2500 ? ["konsentrasi sedang", "sedang"] : ["sangat terkonsentrasi", "tinggi"];
    kat.textContent = z[0]; kat.dataset.z = z[1];
    jarum.style.left = `${Math.min(100, h / 100)}%`;
    lima.textContent = `${des(s.slice().sort((a, b) => b - a).slice(0, 5).reduce((a, b) => a + b, 0), 0)}%`;
    rumus.textContent = `HHI = ${s.slice(0, 4).map((v) => `${des(v, 0)}²`).join(" + ")} + … = ${bilangan(Math.round(h))}`;
  };
  const tombol = [["tersebar", "Tersebar"], ["sedang", "Sedang"], ["terpusat", "Satu counterparty dominan"], ["acak", "Acak"]].map(([id, n]) => el("button", { type: "button", role: "tab", "aria-selected": String(id === "sedang"), onclick: (e) => {
    tombol.forEach((b) => b.setAttribute("aria-selected", "false")); e.currentTarget.setAttribute("aria-selected", "true");
    if (id === "acak") { const a = Array.from({ length: 8 }, () => Math.random() ** 2.5 * 100 + 1).sort((x, y) => y - x); gambar(a); } else gambar(POLA[id]);
  } }, n));
  pilih.append(...tombol);
  gambar(kini);
}

// ---------------------------------------------------------------------------
// 6. Rentang skenario

export function peragaRentang(figura) {
  const isi = bingkai(figura, { judul: "Dari mana rentang rendah sampai tinggi berasal" });
  const SUMBER = [
    ["pid", "Porsi pengguna Indonesia di exchange luar negeri", "Nilai tertinggi dipakai di skenario rendah, nilai terendah di skenario tinggi.", 0.08, 0.06],
    ["dom", "Peluang domisili Indonesia wallet pribadi", "Peluang domisili yang lebih tinggi membuat lebih banyak arus tergolong domestik.", 0.1, 0.07],
    ["se", "Galat sampling", "Rasio hasil sampel digeser ±1,645 standard error, setara rentang keyakinan 90%.", 0.07, 0.07],
  ];
  const aktif = new Set(["pid", "dom", "se"]);
  const pil = el("div", { class: "peraga-pilih kedua" });
  const garis = el("div", { class: "rentang-garis" });
  const ket = el("p", { class: "peraga-ringkas besar", "aria-live": "polite" });
  isi.append(el("p", { class: "peraga-ringkas" }, "Nyalakan atau matikan setiap sumber ketidakpastian untuk melihat sumbangannya pada lebar rentang. Angka di sini ilustrasi untuk satu tahun dengan nilai tengah 100."), pil, garis, ket);
  const gambar = () => {
    let bawah = 0, atas = 0;
    for (const [id, , , b, a] of SUMBER) if (aktif.has(id)) { bawah += b; atas += a; }
    const rendah = 100 * (1 - bawah), tinggi = 100 * (1 + atas);
    const pos = (v) => `${((v - 60) / 80) * 100}%`;
    garis.replaceChildren(
      el("span", { class: "rentang-sumbu" }),
      el("span", { class: "rentang-pita", style: `left:${pos(rendah)};right:calc(100% - ${pos(tinggi)})` }),
      ...[["Rendah", rendah], ["Tengah", 100], ["Tinggi", tinggi]].map(([n, v]) => el("span", { class: `rentang-titik ${n.toLowerCase()}`, style: `left:${pos(v)}` }, el("b", {}, des(v, 0)), el("small", {}, n))));
    ket.textContent = aktif.size
      ? `Dengan ${aktif.size} sumber aktif, rentangnya ${des(rendah, 0)} sampai ${des(tinggi, 0)}. Rentang ini belum memperhitungkan kemungkinan label yang keliru.`
      : "Tanpa sumber ketidakpastian, ketiga skenario sama dengan nilai tengah. Di dunia nyata keadaan ini tidak pernah terjadi.";
  };
  pil.append(...SUMBER.map(([id, n, t]) => el("button", { type: "button", "aria-pressed": "true", title: t, onclick: (e) => { aktif.has(id) ? aktif.delete(id) : aktif.add(id); e.currentTarget.setAttribute("aria-pressed", String(aktif.has(id))); gambar(); } }, n)));
  gambar();
}
