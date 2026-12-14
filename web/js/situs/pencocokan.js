// Peraga Metodologi #pencocokan: siklus deposit address, grafik air terjun penggabungan bukti,
// perluasan bertahap lewat poros, dan tabel uji silang dari jalan terakhir.
import { el, svg, ambilJson, persen, bilangan } from "./umum.js";

const BUKTI = [
  { k: "porsi", nama: "≥ 90% dana diteruskan ke satu exchange", en: "sweep ratio", bobot: (W) => W.porsi_dasar + W.porsi_sapuan * 0.8, awal: true },
  { k: "gas", nama: "Diisi biaya gas, lalu dikosongkan", en: "gas top-up, then sweep", bobot: (W) => W.gas_lalu_sapu, awal: true },
  { k: "gas_khas", nama: "Nominal biaya gas sama dengan pola exchange", en: "gas-amount fingerprint", bobot: (W) => W.gas_khas, awal: false },
  { k: "kolektor", nama: "Bermuara di wallet penampung yang sama", en: "shared consolidation wallet", bobot: (W) => W.kolektor, awal: false },
  { k: "pengisi", nama: "Biaya gas dari pemasok yang sama", en: "shared gas funder", bobot: (W) => W.pengisi_bersama ?? W.gas_lalu_sapu, awal: false },
  { k: "irama", nama: "Jeda sebelum diteruskan mirip kebiasaan exchange", en: "sweep latency", bobot: (W) => W.irama, awal: false },
  { k: "jam", nama: "Jam dana diteruskan mirip profil exchange", en: "hour-of-day profile", bobot: (W) => W.jam, awal: false },
  { k: "pengirim", nama: "Menerima dari banyak pengirim", en: "fan-in", bobot: (W) => W.pengirim, awal: true },
  { k: "penarikan", nama: "Menerima penarikan besar dari exchange", en: "counter-evidence: withdrawal", bobot: (W) => W.menerima_penarikan, awal: false, tolak: true },
  { k: "lain", nama: "Mengirim ke layanan lain", en: "counter-evidence: other service", bobot: (W) => W.ke_layanan_lain, awal: false, tolak: true },
  { k: "tahan", nama: "Menahan saldo lebih dari 30 hari", en: "counter-evidence: long holding", bobot: (W) => W.tahan_lama, awal: false, tolak: true },
];

const logit = (p) => Math.log(p / (1 - p));
const sigmoid = (x) => 1 / (1 + Math.exp(-x));
const des = (x, d = 2) => x.toLocaleString("id-ID", { minimumFractionDigits: d, maximumFractionDigits: d });
const tanda = (x, d = 1) => `${x >= 0 ? "+" : "−"}${des(Math.abs(x), d)}`;
const kurangiGerak = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

export async function pasangPencocokan(figura, wadahEvaluasi) {
  const [konf, turunan] = await Promise.all([ambilJson("data/konfigurasi/deteksi.json").catch(() => null), ambilJson("data/label/turunan.json").catch(() => null)]);
  const siklus = document.getElementById("peraga-siklus");
  if (siklus) gambarLangkah(siklus, SIKLUS);
  const poros = document.getElementById("peraga-poros");
  if (poros) gambarLangkah(poros, POROS);
  if (figura && konf) gambarPeraga(figura, konf);
  if (wadahEvaluasi) gambarEvaluasi(wadahEvaluasi, turunan?.multi_bukti, konf);
}

// ---------------------------------------------------------------------------------------------
// Diagram langkah: simpul, panah, dan keterangan per langkah. Dipakai untuk siklus dan poros.
// Setiap simpul punya koordinat untuk tata lebar dan tata sempit (layar ponsel).

const SIKLUS = {
  judul: "Siklus deposit address",
  vb: { lebar: [760, 250], sempit: [360, 500] },
  simpul: {
    nasabah: { nama: "Wallet nasabah", sub: "di luar exchange", lebar: [90, 165], sempit: [100, 40], jenis: "luar" },
    deposit: { nama: "Deposit address", sub: "satu per nasabah", lebar: [320, 165], sempit: [100, 205], jenis: "deposit" },
    gas: { nama: "Pemasok biaya gas", sub: "gas funder", lebar: [320, 45], sempit: [272, 95], jenis: "internal" },
    kolektor: { nama: "Wallet penampung", sub: "consolidation wallet", lebar: [545, 165], sempit: [100, 335], jenis: "internal" },
    hot: { nama: "Hot wallet", sub: "berlabel publik", lebar: [690, 60], sempit: [100, 460], jenis: "label" },
  },
  panah: [
    { dari: "nasabah", ke: "deposit", teks: "USDT", langkah: 1 },
    { dari: "gas", ke: "deposit", teks: "ETH kecil", teksSempit: "ETH", langkah: 2, tipis: true },
    { dari: "deposit", ke: "kolektor", teks: "diteruskan", langkah: 3 },
    { dari: "kolektor", ke: "hot", teks: "dikumpulkan", langkah: 4 },
  ],
  langkah: [
    { judul: "Setoran", en: "deposit", teks: "Nasabah mengirim USDT ke deposit address, yaitu alamat yang dibuat exchange khusus untuk akunnya. Karena nasabah bisa memakai beberapa wallet, pengirimnya sering beragam.", bukti: ["Menerima dari banyak pengirim"], aktif: ["nasabah", "deposit"] },
    { judul: "Pengisian biaya gas", en: "gas top-up", teks: "Untuk memindahkan USDT, alamat itu butuh sedikit ETH sebagai biaya transaksi (gas fee). Wallet pemasok biaya gas milik exchange mengirimnya, sering dengan nominal yang persis sama setiap kali.", bukti: ["Nominal biaya gas yang sama", "Pemasok biaya gas yang sama"], aktif: ["gas", "deposit"] },
    { judul: "Dana diteruskan", en: "sweep", teks: "Beberapa menit sampai beberapa jam kemudian, seluruh USDT dipindahkan keluar secara otomatis dan saldonya kembali nol. Jeda dan jamnya mengikuti jadwal sistem exchange.", bukti: ["Porsi dana yang diteruskan", "Diisi gas lalu dikosongkan", "Jeda sebelum diteruskan", "Jam dana diteruskan"], aktif: ["deposit", "kolektor"] },
    { judul: "Dikumpulkan ke wallet utama", en: "consolidation", teks: "Wallet penampung mengumpulkan dana dari ribuan deposit address, lalu meneruskannya ke hot wallet, yaitu wallet operasional exchange yang selalu terhubung ke internet. Hot wallet inilah yang biasanya sudah berlabel di sumber terbuka.", bukti: ["Wallet penampung yang sama"], aktif: ["kolektor", "hot"] },
  ],
};

const POROS = {
  judul: "Penelusuran berantai",
  vb: { lebar: [760, 300], sempit: [360, 350] },
  simpul: {
    hot: { nama: "Hot wallet", sub: "berlabel", lebar: [660, 70], sempit: [180, 40], jenis: "label" },
    d1: { nama: "D1–D6", sub: "deposit, sudah dikenali", lebar: [420, 70], sempit: [80, 170], jenis: "deposit" },
    gf: { nama: "Pemasok biaya gas", sub: "belum berlabel", lebar: [140, 150], sempit: [80, 300], jenis: "tanya" },
    d7: { nama: "D7–D10", sub: "deposit, belum dikenali", lebar: [420, 230], sempit: [280, 300], jenis: "tanya" },
    col: { nama: "Wallet penampung", sub: "belum berlabel", lebar: [660, 230], sempit: [280, 170], jenis: "tanya" },
  },
  panah: [
    { dari: "d1", ke: "hot", teks: "diteruskan", langkah: 1 },
    { dari: "gf", ke: "d1", teks: "gas", langkah: 2, tipis: true },
    { dari: "gf", ke: "d7", teks: "gas", langkah: 3, tipis: true },
    { dari: "d7", ke: "col", teks: "diteruskan", langkah: 3 },
    { dari: "col", ke: "hot", teks: "", langkah: 4 },
  ],
  langkah: [
    { judul: "Titik awal", en: "seed", teks: "Hot wallet berlabel menjadi titik awal. Enam deposit address dikenali karena meneruskan dananya ke sana dan lolos penilaian multi-bukti.", bukti: ["Keyakinan sedang atau tinggi"], aktif: ["hot", "d1"], label: ["d1"] },
    { judul: "Putaran 1: pemasok gas", en: "pivot on gas funder", teks: "Satu alamat tanpa label membayari biaya gas keenam deposit address itu dan tidak melayani exchange lain. Alamat ini diberi label pemasok biaya gas exchange tersebut.", bukti: ["Minimal 3 deposit address", "Hanya satu exchange"], aktif: ["gf", "d1"], label: ["d1", "gf"] },
    { judul: "Putaran 2: deposit baru", en: "new deposit addresses", teks: "Pemasok biaya gas yang sama juga membayari D7–D10. Keempatnya meneruskan dana ke alamat tanpa label, tetapi kini punya dua bukti baru: pemasok gas yang sama, serta pola diisi gas lalu dikosongkan. Karena itu keempatnya ikut dikenali.", bukti: ["Pemasok biaya gas yang sama", "Diisi gas lalu dikosongkan"], aktif: ["gf", "d7", "col"], label: ["d1", "gf", "d7"] },
    { judul: "Putaran 3: wallet penampung", en: "pivot on consolidation wallet", teks: "Alamat yang menampung dana D7–D10 kini terbukti melayani banyak deposit address yang sudah dikenali, jadi diberi label wallet penampung. Pembaruan data berikutnya menarik riwayat alamat itu untuk menemukan deposit address lain.", bukti: ["Wallet penampung yang sama", "Riwayat ditarik pada pembaruan berikutnya"], aktif: ["col", "hot"], label: ["d1", "gf", "d7", "col"] },
  ],
};

function gambarLangkah(figura, D) {
  let langkah = 0, putar = null, tata = null;
  const panggung = el("div", { class: "lk-panggung" });
  const tombol = el("div", { class: "lk-tombol", role: "tablist", "aria-label": "Pilih langkah" });
  const ket = el("div", { class: "lk-ket", "aria-live": "polite" });
  const btnPutar = el("button", { type: "button", class: "lk-putar", onclick: () => mulaiPutar() }, "▶ Putar dari awal");
  const tb = D.langkah.map((L, i) => el("button", { type: "button", role: "tab", class: "lk-btn", onclick: () => { henti(); pilih(i + 1); } }, el("b", {}, i + 1), L.judul));
  tombol.append(...tb);

  const gambar = () => {
    tata = figura.clientWidth < 560 ? "sempit" : "lebar";
    const [w, h] = D.vb[tata];
    const s = svg("svg", { viewBox: `0 0 ${w} ${h}`, class: `lk-svg lk-${tata}`, role: "img", "aria-label": D.judul });
    const ukur = (k) => D.simpul[k][tata];
    const lebarSimpul = tata === "sempit" ? 144 : 170, tinggiSimpul = 54;
    for (const [i, p] of D.panah.entries()) {
      const [x1, y1] = ukur(p.dari), [x2, y2] = ukur(p.ke);
      // potong garis di tepi kotak simpul
      const potong = (x, y, dx, dy) => {
        const tx = Math.abs(dx) > 1e-6 ? (lebarSimpul / 2 + 6) / Math.abs(dx) : Infinity;
        const ty = Math.abs(dy) > 1e-6 ? (tinggiSimpul / 2 + 6) / Math.abs(dy) : Infinity;
        const t = Math.min(tx, ty);
        return [x + dx * t, y + dy * t];
      };
      const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1;
      const [ax, ay] = potong(x1, y1, dx / L, dy / L), [bx, by] = potong(x2, y2, -dx / L, -dy / L);
      const g = svg("g", { class: `lk-panah${p.tipis ? " tipis" : ""}`, "data-l": p.langkah, "data-i": i });
      // kepala panah digambar sebagai segitiga supaya warnanya ikut status panah
      const ux = (bx - ax) / (Math.hypot(bx - ax, by - ay) || 1), uy = (by - ay) / (Math.hypot(bx - ax, by - ay) || 1);
      const kx = bx - ux * 11, ky = by - uy * 11;
      g.append(svg("line", { x1: ax, y1: ay, x2: kx, y2: ky }),
        svg("polygon", { class: "lk-kepala", points: `${bx},${by} ${kx - uy * 6},${ky + ux * 6} ${kx + uy * 6},${ky - ux * 6}` }));
      const teks = tata === "sempit" && p.teksSempit ? p.teksSempit : p.teks;
      if (teks) {
        const mx = (ax + bx) / 2, my = (ay + by) / 2;
        const datar = Math.abs(uy) < 0.2, tegak = Math.abs(ux) < 0.2;
        // label digeser tegak lurus dari garis agar tidak menimpa garis
        const nx = datar ? 0 : tegak ? 10 : -uy * 14 * Math.sign(ux || 1), ny = datar ? -9 : tegak ? 4 : ux * 14 * Math.sign(ux || 1) - 4;
        g.append(svg("text", { x: mx + nx, y: my + ny, "text-anchor": datar ? "middle" : tegak ? "start" : (nx < 0 ? "end" : "start"), class: "lk-teks-panah" }, teks));
      }
      g.append(svg("circle", { class: "lk-titik", r: 5.5, cx: ax, cy: ay, "data-ax": ax, "data-ay": ay, "data-bx": bx, "data-by": by }));
      s.append(g);
    }
    for (const [k, n] of Object.entries(D.simpul)) {
      const [x, y] = n[tata];
      s.append(svg("g", { class: `lk-simpul j-${n.jenis}`, "data-k": k, transform: `translate(${x - lebarSimpul / 2} ${y - tinggiSimpul / 2})` },
        svg("rect", { width: lebarSimpul, height: tinggiSimpul, rx: 10 }),
        svg("text", { x: lebarSimpul / 2, y: 23, "text-anchor": "middle", class: "lk-nama" }, n.nama),
        svg("text", { x: lebarSimpul / 2, y: 41, "text-anchor": "middle", class: "lk-sub" }, n.sub)));
    }
    panggung.replaceChildren(s);
    terapkan(false);
  };

  const terapkan = (gerak = true) => {
    const s = panggung.firstChild;
    if (!s) return;
    const L = D.langkah[langkah - 1];
    s.querySelectorAll(".lk-panah").forEach((g) => {
      const l = Number(g.dataset.l);
      g.classList.toggle("lalu", l < langkah);
      g.classList.toggle("kini", l === langkah);
      const c = g.querySelector(".lk-titik");
      if (l === langkah && gerak && !kurangiGerak()) jalankanTitik(c);
      else { c.setAttribute("cx", c.dataset.bx); c.setAttribute("cy", c.dataset.by); }
    });
    s.querySelectorAll(".lk-simpul").forEach((g) => {
      g.classList.toggle("aktif", !!L?.aktif.includes(g.dataset.k));
      g.classList.toggle("redup", !!L && !L.aktif.includes(g.dataset.k));
      if (L?.label) g.classList.toggle("dilabel", L.label.includes(g.dataset.k));
    });
  };

  const jalankanTitik = (c) => {
    const [ax, ay, bx, by] = ["ax", "ay", "bx", "by"].map((k) => Number(c.dataset[k]));
    const t0 = performance.now(), dur = 900;
    const f = (t) => {
      const u = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - u, 3);
      c.setAttribute("cx", ax + (bx - ax) * e); c.setAttribute("cy", ay + (by - ay) * e);
      if (u < 1) requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  };

  const pilih = (i) => {
    langkah = i;
    tb.forEach((b, j) => { b.classList.toggle("pilih", j === i - 1); b.setAttribute("aria-selected", j === i - 1 ? "true" : "false"); });
    const L = D.langkah[i - 1];
    ket.replaceChildren(
      el("p", { class: "lk-judul" }, el("b", {}, `${i}. ${L.judul}`), " ", el("i", {}, `(${L.en})`)),
      el("p", {}, L.teks),
      el("p", { class: "lk-bukti" }, el("span", {}, "Bukti yang terlihat:"), ...L.bukti.map((b) => el("span", { class: "lk-chip" }, b))));
    terapkan(true);
  };
  const henti = () => { if (putar) { clearTimeout(putar); putar = null; } btnPutar.textContent = "▶ Putar dari awal"; };
  const mulaiPutar = () => {
    henti();
    let i = 1;
    btnPutar.textContent = "Sedang diputar…";
    const maju = () => { pilih(i); i++; if (i <= D.langkah.length) putar = setTimeout(maju, 3200); else { putar = null; btnPutar.textContent = "▶ Putar dari awal"; } };
    maju();
  };

  figura.replaceChildren(
    el("div", { class: "peraga-atas" }, el("span", { class: "peraga-judul" }, D.judul), btnPutar),
    tombol, el("div", { class: "lk-tata" }, panggung, ket));
  gambar();
  pilih(1);
  let lebarLama = figura.clientWidth;
  if ("ResizeObserver" in window) new ResizeObserver(() => { const w = figura.clientWidth; if ((w < 560) !== (lebarLama < 560)) { gambar(); } lebarLama = w; }).observe(figura);
  // putar sekali saat pertama kali terlihat
  if (!kurangiGerak() && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((e) => { if (e[0].isIntersecting) { io.disconnect(); mulaiPutar(); } }, { threshold: 0.5 });
    io.observe(figura);
  }
}

// ---------------------------------------------------------------------------------------------
// Grafik air terjun: setiap bukti menggeser log-odds dari prior ke posterior.

function gambarPeraga(figura, konf) {
  const W = konf.bobot, A = konf.ambang;
  const aktif = new Set(BUKTI.filter((b) => b.awal).map((b) => b.k));
  const MIN = -7, MAKS = 13;
  const posisi = (x) => `${((Math.max(MIN, Math.min(MAKS, x)) - MIN) / (MAKS - MIN)) * 100}%`;

  // sumbu log-odds dengan padanan peluang
  const sumbu = el("div", { class: "at-sumbu", "aria-hidden": "true" });
  for (const p of [0.02, 0.5, 0.88, 0.98, 0.999]) {
    const x = logit(p);
    sumbu.append(el("span", { style: `left:${posisi(x)}`, class: p === 0.02 || p === 0.88 || p === 0.999 ? "kecil" : null }, el("b", {}, persen(p, p > 0.99 ? 1 : 0)), el("i", {}, tanda(x, 0))));
  }
  const lapis = el("div", { class: "at-lapis" }, el("i", { class: "at-nol", style: `left:${posisi(0)}` }),
    ...[["sedang", A.sedang], ["tinggi", A.tinggi]].map(([n, v]) => el("i", { class: `at-ambang a-${n}`, style: `left:${posisi(logit(v))}`, title: `ambang ${n} ${persen(v, 0)}` })));
  const baris = new Map();
  const rows = [el("div", { class: "at-baris prior" }, el("span", { class: "at-kotak" }), el("span", { class: "at-nama" }, "Peluang awal (prior)"), el("div", { class: "at-jalur" }, el("i", { class: "at-titik", style: `left:${posisi(logit(konf.prior))}` })), el("span", { class: "at-nilai" }, persen(konf.prior, 0)))];
  for (const b of BUKTI) {
    const id = `pc-${b.k}`;
    const kotak = el("input", { type: "checkbox", id, onchange: (e) => { e.target.checked ? aktif.add(b.k) : aktif.delete(b.k); segar(); } });
    kotak.checked = aktif.has(b.k);
    const batang = el("i", { class: `at-batang ${b.bobot(W) >= 0 ? "dukung" : "tolak"}` });
    const r = el("div", { class: `at-baris bisa${b.tolak ? " tolak" : ""}` }, el("span", { class: "at-kotak" }, kotak), el("label", { class: "at-nama", for: id }, b.nama, el("small", {}, b.en)), el("div", { class: "at-jalur" }, batang), el("span", { class: "at-nilai" }, tanda(b.bobot(W))));
    baris.set(b.k, { r, batang, kotak });
    rows.push(r);
  }
  const titikAkhir = el("i", { class: "at-titik akhir" });
  const nilaiAkhir = el("span", { class: "at-nilai" });
  rows.push(el("div", { class: "at-baris akhir" }, el("span", { class: "at-kotak" }), el("span", { class: "at-nama" }, "Peluang akhir (posterior)"), el("div", { class: "at-jalur" }, titikAkhir), nilaiAkhir));
  const grafik = el("div", { class: "at-grafik" }, el("div", { class: "at-kepala" }, el("span", {}), el("span", { class: "at-nama" }, "Bukti", el("small", {}, "centang untuk menyertakan")), sumbu, el("span", {})), el("div", { class: "at-badan" }, lapis, ...rows));

  const angka = el("p", { class: "pc-angka", "aria-live": "polite" });
  const rumus = el("p", { class: "pc-rumus" });
  const segar = () => {
    let x = logit(konf.prior);
    const pilih = [];
    for (const b of BUKTI) {
      const { r, batang, kotak } = baris.get(b.k);
      const on = aktif.has(b.k), w = b.bobot(W);
      kotak.checked = on;
      r.classList.toggle("mati", !on);
      const z = on ? x + w : x;
      batang.style.left = posisi(Math.min(x, z));
      batang.style.width = `calc(${posisi(Math.max(x, z))} - ${posisi(Math.min(x, z))})`;
      if (on) { pilih.push(b); x = z; }
    }
    const p = sigmoid(x);
    const tingkat = p >= A.tinggi ? "keyakinan tinggi, diterbitkan" : p >= A.sedang ? "keyakinan sedang, diterbitkan" : p >= A.rendah ? "keyakinan rendah, disimpan dan dinilai ulang" : "ditolak";
    const t = p >= A.sedang ? "terbit" : p >= A.rendah ? "kandidat" : "tolak";
    titikAkhir.style.left = posisi(x);
    titikAkhir.dataset.t = t;
    nilaiAkhir.textContent = persen(p, 1);
    angka.replaceChildren(el("b", { "data-t": t }, persen(p, 1)), el("span", {}, `peluang deposit address: ${tingkat}`));
    rumus.textContent = `log-odds ${des(logit(konf.prior), 1)} ${pilih.map((b) => `${b.bobot(W) >= 0 ? "+" : "−"} ${des(Math.abs(b.bobot(W)), 1)}`).join(" ")} = ${des(x, 2)}  →  σ(${des(x, 2)}) = ${persen(p, 1)}`;
  };
  const pola = el("div", { class: "pc-pola" },
    el("span", {}, "Coba contoh:"),
    ...[["Deposit address pada umumnya", ["porsi", "gas", "gas_khas", "kolektor", "irama", "jam", "pengirim"]], ["Deposit address tanpa pengisian gas", ["porsi", "kolektor", "irama", "pengirim"]], ["Wallet pribadi", ["porsi", "pengirim", "penarikan", "lain"]]].map(([n, ks]) =>
      el("button", { type: "button", onclick: () => { aktif.clear(); ks.forEach((k) => aktif.add(k)); segar(); } }, n)));
  figura.replaceChildren(
    el("div", { class: "peraga-atas" }, el("span", { class: "peraga-judul" }, "Menghitung peluang dari bukti"), pola),
    el("div", { class: "pc-hasil" }, angka, rumus),
    grafik,
    el("p", { class: "at-legenda" }, el("span", { class: "dukung" }, "menambah keyakinan"), el("span", { class: "tolak" }, "mengurangi keyakinan"), el("span", { class: "garis" }, "ambang terbit 85% dan tinggi 97%")),
    el("figcaption", {}, "Setiap batang mulai dari ujung batang sebelumnya, sehingga posisi titik akhir adalah jumlah semua bobot. Satu bukti penolak bisa menghapus beberapa bukti pendukung sekaligus. Sumbu memakai log-odds; angka persen di atasnya adalah padanan peluangnya. Bobot diambil dari deteksi.json."));
  segar();
}

function gambarEvaluasi(wadah, M, konf) {
  const ev = M && typeof M === "object" ? M.evaluasi || {} : {};
  const baris = Object.entries(ev);
  if (!baris.length) {
    wadah.replaceChildren(el("p", { class: "bantu" }, `Tabel uji silang muncul setelah jalan data mengumpulkan minimal ${konf?.ambang?.min_uji_silang ?? 5} deposit address acuan untuk satu exchange.`));
    return;
  }
  const t = el("table", { class: "data" },
    el("thead", {}, el("tr", {}, ...["Exchange", "Acuan", "Recall (leave-one-out)", "Kontrol negatif", "Salah pasang (FPR)", "Nominal gas yang sama", "Wallet penampung"].map((h) => el("th", {}, h)))),
    el("tbody", {}, ...baris.map(([e, x]) => el("tr", {}, el("td", { class: "nama" }, e), el("td", {}, bilangan(x.acuan)), el("td", {}, persen(x.recall, 1)), el("td", {}, bilangan(x.kontrol_negatif)), el("td", {}, `${bilangan(x.salah_pasang)} (${persen(x.fpr ?? 0, 2)})`), el("td", {}, bilangan(x.gas_khas)), el("td", {}, bilangan(x.kolektor))))));
  const r = M.per_keyakinan || {};
  const P = M.poros;
  wadah.replaceChildren(t, el("p", { class: "bantu" },
    `Jalan terakhir menilai ${bilangan(M.dinilai)} kandidat: ${bilangan(r.tinggi || 0)} keyakinan tinggi, ${bilangan(r.sedang || 0)} sedang, dan ${bilangan(r.rendah || 0)} rendah. Ada ${bilangan(M.baru || 0)} label baru, ${bilangan(M.naik || 0)} naik keyakinan, dan ${bilangan(M.turun || 0)} dicabut.`,
    P ? ` Penelusuran berantai menemukan ${bilangan(P.ditemukan)} wallet internal; ${bilangan(P.pengisi)} pemasok biaya gas dan ${bilangan(P.kolektor)} wallet penampung baru diterbitkan.` : ""));
}
