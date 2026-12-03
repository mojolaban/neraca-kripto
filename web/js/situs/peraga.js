// Peraga interaktif: peta on-ramp/off-ramp dan peragaan teknik pengaburan jejak.
// Digambar di kanvas dengan gaya yang sama seperti animasi di halaman Ringkasan.
// Menghormati prefers-reduced-motion: tanpa gerak, partikel ditampilkan diam.

import { el } from "./umum.js";

const WARNA = { kripto: "#4C9BFF", keluar: "#E46A2E", fiat: "#2FC4AE", redup: "rgba(255,255,255,.08)", teks: "#DCE6F2", teks2: "rgba(143,163,188,.95)" };
const kurangi = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Kerangka kanvas bersama: ukuran, DPR, loop animasi yang berhenti saat tak terlihat. */
function panggung(kanvas, gambar, { rasio = 0.52 } = {}) {
  const ctx = kanvas.getContext("2d");
  const s = { W: 0, H: 0, k: 1, ctx, hidup: true, terlihat: true, t: 0 };
  let akhir = 0, id = 0;
  const ukur = () => {
    const r = kanvas.getBoundingClientRect();
    const dpr = Math.min(2, devicePixelRatio || 1);
    s.W = r.width; s.H = r.width * (typeof rasio === "function" ? rasio(r.width) : rasio);
    kanvas.style.height = `${s.H}px`;
    kanvas.width = Math.round(s.W * dpr); kanvas.height = Math.round(s.H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    s.k = s.W / 1000; s.ky = s.H / 520;
  };
  const putar = (t) => {
    if (!s.hidup) return;
    const dt = akhir ? Math.min(0.05, (t - akhir) / 1000) : 0;
    akhir = t;
    if (s.terlihat && !document.hidden) { s.t += dt; gambar(s, dt); } else akhir = 0;
    id = requestAnimationFrame(putar);
  };
  ukur();
  new ResizeObserver(() => { ukur(); if (kurangi()) gambar(s, 0); }).observe(kanvas);
  if ("IntersectionObserver" in window) new IntersectionObserver((e) => (s.terlihat = e[0].isIntersecting)).observe(kanvas);
  if (kurangi()) { gambar(s, 0); document.fonts?.ready.then(() => gambar(s, 0)); }
  else id = requestAnimationFrame(putar);
  s.gambarUlang = () => gambar(s, 0);
  return s;
}

const bezier = (a, c, b, t) => {
  const u = 1 - t;
  return { x: u * u * a.x + 2 * u * t * c.x + t * t * b.x, y: u * u * a.y + 2 * u * t * c.y + t * t * b.y };
};

function bulatan(ctx, x, y, r, isi, garis) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7);
  if (isi) { ctx.fillStyle = isi; ctx.fill(); }
  if (garis) { ctx.strokeStyle = garis; ctx.lineWidth = 1.5; ctx.stroke(); }
}

function partikel(ctx, q, warna, alfa = 1, r = 2.2) {
  ctx.globalAlpha = alfa * 0.32; ctx.fillStyle = warna;
  ctx.beginPath(); ctx.arc(q.x, q.y, r * 2.4, 0, 7); ctx.fill();
  ctx.globalAlpha = alfa; ctx.beginPath(); ctx.arc(q.x, q.y, r, 0, 7); ctx.fill();
  ctx.globalAlpha = 1;
}

// ---------------------------------------------------------------------------
// 1. Peta on-ramp dan off-ramp

const SIMPUL = {
  bank: { x: 95, y: 270, nama: "Rekening bank", sub: "rupiah", sisi: "id",
    jejak: "Mutasi rekening dan virtual account. Dapat diakses lewat UU 9/2017 atau dalam pemeriksaan.",
    pajak: "Transfer uang tidak dikenai pajak. Sumber dananya diuji terhadap SPT." },
  lokal: { x: 345, y: 135, nama: "Exchange lokal", sub: "berizin OJK", sisi: "id",
    jejak: "KYC lengkap, riwayat setor dan tarik, hash transaksi penarikan, dan data travel rule.",
    pajak: "PPh Pasal 22 final 0,21% dipungut exchange setiap kali nasabah menjual (PMK 50/2025)." },
  p2p: { x: 345, y: 410, nama: "P2P dan OTC", sub: "antarpengguna", sisi: "id",
    jejak: "Mutasi bank di satu sisi dan transfer on-chain di sisi lain. Identitas lawan transaksi sering tidak tercatat.",
    pajak: "Tidak ada pemungut. Penjual wajib menghitung dan melaporkan sendiri." },
  wallet: { x: 610, y: 270, nama: "Wallet pribadi", sub: "di mana saja", sisi: "batas",
    jejak: "Setiap transfer terlihat di blockchain, pemiliknya tidak. Bisa dikaitkan lewat hash penarikan dan pola zona waktu.",
    pajak: "Tidak ada pemungut. Saldo wajib dicantumkan sebagai harta dalam SPT." },
  ln: { x: 880, y: 135, nama: "Exchange luar negeri", sub: "Binance, OKX, dan lainnya", sisi: "ln",
    jejak: "KYC tersimpan di luar negeri. Laporan CARF dari yurisdiksi peserta mulai 2027, atau lewat permintaan informasi.",
    pajak: "PPh Pasal 22 final 1%. Dipungut platform bila sudah ditunjuk; bila belum, disetor sendiri." },
};

const SISI = [
  ["bank", "lokal", "fiat", -60], ["lokal", "bank", "fiat", -60],
  ["lokal", "ln", "kripto", -70], ["ln", "lokal", "kripto", -70],
  ["lokal", "wallet", "kripto", 20], ["wallet", "ln", "kripto", 20],
  ["ln", "p2p", "kripto", 60], ["wallet", "p2p", "kripto", 30],
  ["p2p", "bank", "fiat", 40], ["bank", "ln", "fiat", 230],
].map(([a, b, jenis, lengkung]) => ({ a, b, jenis, lengkung, id: `${a}-${b}` }));

const RUTE = [
  { id: "semua", nama: "Semua jalur", langkah: [] },
  { id: "lokal", nama: "Lewat exchange lokal", langkah: [
    ["bank-lokal", "Rupiah disetor ke exchange lokal lewat virtual account. Nasabah sudah melewati KYC."],
    ["lokal-ln", "Kripto ditarik ke deposit address di exchange luar negeri. Transfer ini tercatat di blockchain dan terukur oleh situs ini."],
    ["ln-lokal", "Setelah diperdagangkan di luar negeri, kripto dikirim kembali ke exchange lokal."],
    ["lokal-bank", "Kripto dijual di exchange lokal dan dipungut PPh 0,21%, lalu rupiahnya ditarik ke bank."] ] },
  { id: "wallet", nama: "Memutar lewat wallet", langkah: [
    ["bank-lokal", "Rupiah masuk ke exchange lokal dan dibelikan kripto."],
    ["lokal-wallet", "Kripto ditarik ke wallet pribadi. Hash penarikannya tersimpan di exchange."],
    ["wallet-ln", "Dari wallet pribadi, dana dikirim ke exchange luar negeri. Satu hop tambahan, tetapi tetap terlihat di blockchain."],
    ["ln-p2p", "Hasilnya dijual lewat pasar P2P kepada pembeli di Indonesia."],
    ["p2p-bank", "Pembeli membayar rupiah langsung ke rekening penjual. Tidak ada pemungut di sepanjang jalur ini."] ] },
  { id: "langsung", nama: "Langsung ke luar negeri", langkah: [
    ["bank-ln", "Kripto dibeli langsung di exchange luar negeri memakai kartu atau agen pembayaran. Tidak menyentuh exchange lokal sama sekali."],
    ["ln-p2p", "Kripto dijual kepada pengguna lain lewat fitur P2P."],
    ["p2p-bank", "Rupiah masuk ke rekening penjual. Saluran ini hanya bisa didekati lewat data pihak ketiga, bukan dari wallet exchange lokal."] ] },
  { id: "stablecoin", nama: "Stablecoin", langkah: [
    ["bank-lokal", "Rupiah ditukar menjadi USDT di exchange lokal."],
    ["lokal-wallet", "USDT ditarik ke wallet pribadi di jaringan TRON yang biayanya murah."],
    ["wallet-p2p", "USDT dipakai langsung untuk membayar atau dijual ke pihak lain tanpa pernah kembali ke rupiah lewat exchange."],
    ["p2p-bank", "Bila akhirnya dicairkan, rupiah masuk lewat transfer bank biasa."] ] },
];

export function petaRamp(wadah) {
  const kanvas = el("canvas", { class: "peraga-kanvas", role: "img", "aria-label": "Peta jalur uang masuk dan keluar dari dunia kripto: rekening bank, exchange lokal, P2P, wallet pribadi, dan exchange luar negeri" });
  const pilih = el("div", { class: "peraga-pilih", role: "group", "aria-label": "Pilih jalur" });
  const langkahEl = el("ol", { class: "peraga-langkah", "aria-live": "polite" });
  const info = el("div", { class: "peraga-info" });
  const legenda = el("div", { class: "peraga-legenda", "aria-hidden": "true" },
    el("span", { "data-w": "fiat" }, "Uang (rupiah)"), el("span", { "data-w": "kripto" }, "Kripto"), el("span", { "data-w": "batas" }, "Batas negara"));
  wadah.replaceChildren(pilih, el("div", { class: "peraga-badan" }, el("div", { class: "peraga-layar" }, kanvas, legenda), el("div", { class: "peraga-samping" }, langkahEl, info)));

  const S = { rute: RUTE[0], i: 0, p: 0, fokus: null, ambien: [], sisa: Object.fromEntries(SISI.map((x) => [x.id, Math.random()])) };
  const kunciSisi = Object.fromEntries(SISI.map((x) => [x.id, x]));
  const titikSisi = (sisi, t, k, ky = k) => {
    const a = SIMPUL[sisi.a], b = SIMPUL[sisi.b];
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1;
    const c = { x: mx + (-dy / L) * sisi.lengkung, y: my + (dx / L) * sisi.lengkung };
    const q = bezier(a, c, b, t);
    return { x: q.x * k, y: q.y * ky };
  };

  function tulisInfo(id) {
    const n = SIMPUL[id];
    if (!n) { info.replaceChildren(el("p", { class: "peraga-petunjuk" }, "Klik sebuah titik di peta untuk melihat jejak data dan perlakuan pajaknya.")); return; }
    info.replaceChildren(el("h4", {}, n.nama), el("dl", {}, el("dt", {}, "Jejak data"), el("dd", {}, n.jejak), el("dt", {}, "Pajak"), el("dd", {}, n.pajak)));
  }
  function tulisLangkah() {
    if (!S.rute.langkah.length) {
      langkahEl.replaceChildren(el("li", { class: "aktif" }, el("p", {}, "Semua jalur yang lazim dipakai, berjalan bersamaan. Pilih salah satu jalur di atas untuk mengikutinya langkah demi langkah.")));
      return;
    }
    langkahEl.replaceChildren(...S.rute.langkah.map(([, t], i) => el("li", { class: i === S.i ? "aktif" : i < S.i ? "lewat" : null }, el("b", {}, String(i + 1)), el("p", {}, t))));
  }
  RUTE.forEach((r, i) => {
    const b = el("button", { type: "button", "aria-pressed": String(i === 0) }, r.nama);
    b.addEventListener("click", () => {
      S.rute = r; S.i = 0; S.p = 0;
      pilih.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      tulisLangkah(); panggungRamp.gambarUlang();
    });
    pilih.append(b);
  });
  kanvas.addEventListener("click", (e) => {
    const r = kanvas.getBoundingClientRect(), k = r.width / 1000, ky = r.height / 520;
    const x = (e.clientX - r.left) / k, y = (e.clientY - r.top) / ky;
    const hit = Object.entries(SIMPUL).find(([, n]) => Math.hypot(n.x - x, n.y - y) < 46);
    S.fokus = hit ? hit[0] : null; tulisInfo(S.fokus); panggungRamp.gambarUlang();
  });
  kanvas.addEventListener("pointermove", (e) => {
    const r = kanvas.getBoundingClientRect(), k = r.width / 1000, ky = r.height / 520;
    const x = (e.clientX - r.left) / k, y = (e.clientY - r.top) / ky;
    kanvas.style.cursor = Object.values(SIMPUL).some((n) => Math.hypot(n.x - x, n.y - y) < 46) ? "pointer" : "default";
  });
  // akses papan ketik: tombol untuk setiap simpul
  const tombolSimpul = el("div", { class: "sr" }, ...Object.entries(SIMPUL).map(([id, n]) => el("button", { type: "button", onclick: () => { S.fokus = id; tulisInfo(id); panggungRamp.gambarUlang(); } }, `Info ${n.nama}`)));
  wadah.append(tombolSimpul);

  const panggungRamp = panggung(kanvas, (s, dt) => {
    const { ctx, W, H, k, ky } = s;
    ctx.clearRect(0, 0, W, H);
    // latar sisi
    const bx = 610 * k;
    ctx.fillStyle = "rgba(76,155,255,.045)"; ctx.fillRect(0, 0, bx, H);
    ctx.fillStyle = "rgba(228,106,46,.04)"; ctx.fillRect(bx, 0, W - bx, H);
    ctx.save(); ctx.setLineDash([3, 6]); ctx.strokeStyle = "rgba(255,255,255,.22)"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(bx, 34 * k); ctx.lineTo(bx, H - 18 * k); ctx.stroke(); ctx.restore();
    ctx.font = `700 ${Math.max(10, 12 * k)}px Jakarta, system-ui`; ctx.fillStyle = WARNA.teks2; ctx.textAlign = "left";
    const yJudul = W < 560 ? H - 12 : 30 * k;
    ctx.fillText("INDONESIA", 24 * k, yJudul); ctx.textAlign = "right"; ctx.fillText("LUAR NEGERI", W - 24 * k, yJudul);

    const aktif = new Set(S.rute.langkah.map(([id]) => id));
    const kini = S.rute.langkah[S.i]?.[0];
    // jalur
    for (const x of SISI) {
      const sorot = !aktif.size || aktif.has(x.id);
      ctx.strokeStyle = x.id === kini ? (x.jenis === "fiat" ? WARNA.fiat : WARNA.kripto) : sorot ? "rgba(255,255,255,.16)" : "rgba(255,255,255,.05)";
      ctx.lineWidth = x.id === kini ? 2 : 1.2;
      ctx.setLineDash(x.jenis === "fiat" ? [5, 5] : []);
      ctx.beginPath();
      for (let i = 0; i <= 24; i++) { const q = titikSisi(x, i / 24, k, ky); i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); }
      ctx.stroke();
    }
    ctx.setLineDash([]);
    // partikel ambien
    const gerak = !kurangi();
    if (!aktif.size) {
      if (gerak) for (const x of SISI) {
        S.sisa[x.id] += dt * (x.jenis === "fiat" ? 0.9 : 1.2);
        while (S.sisa[x.id] >= 1) { S.sisa[x.id] -= 1; S.ambien.push({ x, t: 0, v: 0.22 + Math.random() * 0.1 }); }
      }
      if (!gerak && !S.ambien.length) for (const x of SISI) for (let i = 1; i < 4; i++) S.ambien.push({ x, t: i / 4, v: 0 });
      for (const p of S.ambien) p.t += dt * p.v;
      S.ambien = S.ambien.filter((p) => p.t < 1);
      for (const p of S.ambien) partikel(ctx, titikSisi(p.x, p.t, k, ky), p.x.jenis === "fiat" ? WARNA.fiat : WARNA.kripto, Math.min(1, Math.sin(Math.PI * p.t) * 1.6));
    } else {
      // satu paket dana berjalan sepanjang rute, berhenti sebentar di setiap simpul
      const durasi = 2.2, jeda = 0.9;
      if (gerak) {
        S.p += dt;
        if (S.p > durasi + jeda) { S.p = 0; S.i = (S.i + 1) % S.rute.langkah.length; tulisLangkah(); }
      }
      const x = kunciSisi[kini];
      const t = gerak ? Math.min(1, S.p / durasi) : 0.6;
      const e = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
      for (let j = 0; j < 7; j++) { const tt = Math.max(0, e - j * 0.025); partikel(ctx, titikSisi(x, tt, k, ky), x.jenis === "fiat" ? WARNA.fiat : WARNA.kripto, (1 - j / 7) * 0.9, 3.2 - j * 0.3); }
    }
    // simpul
    for (const [id, n] of Object.entries(SIMPUL)) {
      const x = n.x * k, y = n.y * ky, r = Math.max(9, 13 * k);
      const pakai = !aktif.size || S.rute.langkah.some(([sid]) => sid.split("-").includes(id));
      ctx.globalAlpha = pakai ? 1 : 0.4;
      if (S.fokus === id) bulatan(ctx, x, y, r + 8 * k, "rgba(76,155,255,.18)");
      bulatan(ctx, x, y, r, n.sisi === "ln" ? "#3A2518" : n.sisi === "batas" ? "#1F2C3D" : "#12304F", "rgba(255,255,255,.55)");
      ctx.textAlign = id === "ln" ? "right" : id === "bank" ? "left" : "center"; ctx.textBaseline = "middle";
      const ax = id === "ln" ? x + r : id === "bank" ? x - r : x;
      const f1 = Math.max(12, 14 * k), f2 = Math.max(10.5, 11.5 * k);
      const ly = id === "p2p" ? y + r + f1 : id === "wallet" ? y + r + f1 : y - r - f1 - f2 - 4;
      ctx.font = `700 ${f1}px Jakarta, system-ui`; ctx.fillStyle = WARNA.teks;
      ctx.fillText(n.nama, ax, ly);
      ctx.font = `500 ${f2}px Jakarta, system-ui`; ctx.fillStyle = WARNA.teks2;
      ctx.fillText(n.sub, ax, ly + f1 * 0.6 + f2 * 0.7);
      ctx.globalAlpha = 1;
    }
  }, { rasio: (w) => (w < 560 ? 0.95 : 0.52) });
  tulisLangkah(); tulisInfo(null);
}

// ---------------------------------------------------------------------------
// 2. Peragaan teknik pengaburan

const TEKNIK = [
  { id: "mixer", nama: "Mixer", ket: "Dana dari banyak pengirim masuk ke satu kolam, diaduk, lalu keluar ke alamat baru dengan jeda acak. Hubungan langsung pengirim–penerima putus.",
    terlihat: "Yang tetap terlihat: alamat yang menyetor ke kontrak mixer dan alamat yang menarik darinya. Penarikan tak lama setelah setoran dengan nominal sama tetap bisa dicocokkan." },
  { id: "coinjoin", nama: "CoinJoin", ket: "Beberapa pengguna menggabungkan input dalam satu transaksi Bitcoin dan menerima output bernilai sama. Penelusur tidak tahu output mana milik siapa.",
    terlihat: "Yang tetap terlihat: pola output bernilai sama sangat khas sehingga transaksinya mudah ditandai. Output kembalian (change) sering membuka kembali jejak." },
  { id: "peel", nama: "Peel chain", ket: "Saldo besar dipindah berantai dari alamat ke alamat. Di setiap langkah, sedikit dana dikupas ke tujuan lain, misalnya deposit address exchange.",
    terlihat: "Yang tetap terlihat: rantainya panjang tetapi polanya teratur. Setiap kupasan yang berakhir di exchange membuka peluang permintaan data KYC." },
  { id: "hop", nama: "Chain-hopping", ket: "Dana dipindah ke blockchain lain lewat bridge, misalnya dari Ethereum ke TRON, sering sekalian ditukar jenis asetnya.",
    terlihat: "Yang tetap terlihat: bridge mencatat setoran di chain asal dan penarikan di chain tujuan. Nilai dan waktunya bisa dicocokkan lintas chain." },
];

export function peragaPengaburan(wadah) {
  const kanvas = el("canvas", { class: "peraga-kanvas", role: "img", "aria-label": "Peragaan teknik pengaburan jejak dana kripto" });
  const pilih = el("div", { class: "peraga-pilih", role: "tablist", "aria-label": "Teknik pengaburan" });
  const ket = el("div", { class: "peraga-ket", "aria-live": "polite" });
  wadah.replaceChildren(pilih, el("div", { class: "peraga-layar lebar" }, kanvas), ket);
  const S = { tek: TEKNIK[0], butir: [], jam: 0 };
  const warnaAsal = ["#4C9BFF", "#E46A2E", "#2FC4AE", "#C77DFF", "#F5C542"];

  const tulis = () => ket.replaceChildren(el("p", {}, S.tek.ket), el("p", { class: "terlihat" }, S.tek.terlihat));
  TEKNIK.forEach((t, i) => {
    const b = el("button", { type: "button", role: "tab", "aria-selected": String(i === 0) }, t.nama);
    b.addEventListener("click", () => {
      S.tek = t; S.butir = []; S.jam = 0;
      pilih.querySelectorAll("button").forEach((x) => x.setAttribute("aria-selected", String(x === b)));
      tulis(); pg.gambarUlang();
    });
    pilih.append(b);
  });
  tulis();

  const label = (ctx, teks, x, y, k, rata = "center", warna = WARNA.teks2) => {
    ctx.font = `600 ${Math.max(10, 12 * k)}px Jakarta, system-ui`; ctx.fillStyle = warna; ctx.textAlign = rata; ctx.textBaseline = "middle"; ctx.fillText(teks, x, y);
  };

  const pg = panggung(kanvas, (s, dt) => {
    const { ctx, W, H, k } = s; const gerak = !kurangi();
    ctx.clearRect(0, 0, W, H);
    S.jam += dt;
    const id = S.tek.id;
    if (id === "mixer") {
      const pusat = { x: 500 * k, y: H / 2 }, R = 62 * k;
      const g = ctx.createRadialGradient(pusat.x, pusat.y, 4, pusat.x, pusat.y, R * 1.6);
      g.addColorStop(0, "rgba(255,255,255,.10)"); g.addColorStop(1, "rgba(255,255,255,0)");
      bulatan(ctx, pusat.x, pusat.y, R * 1.6, g); bulatan(ctx, pusat.x, pusat.y, R, "rgba(255,255,255,.04)", "rgba(255,255,255,.25)");
      label(ctx, "Kolam mixer", pusat.x, pusat.y + R + 18 * k, k, "center", WARNA.teks);
      const asal = warnaAsal.map((w, i) => ({ x: 90 * k, y: H * (0.2 + i * 0.15), w }));
      const tujuan = Array.from({ length: 5 }, (_, i) => ({ x: 910 * k, y: asal[i].y }));
      asal.forEach((a) => bulatan(ctx, a.x, a.y, 7 * k + 2, a.w));
      tujuan.forEach((t) => bulatan(ctx, t.x, t.y, 7 * k + 2, "#2A3B52", "rgba(255,255,255,.4)"));
      label(ctx, "Pengirim", 90 * k, 22 * k, k); label(ctx, "Alamat baru", 910 * k, 22 * k, k);
      if (gerak && Math.random() < dt * 4) { const i = (Math.random() * 5) | 0; S.butir.push({ fase: 0, t: 0, a: asal[i], w: warnaAsal[i], sudut: Math.random() * 7, tunda: 0.8 + Math.random() * 2.2, j: (Math.random() * 5) | 0 }); }
      if (!gerak && !S.butir.length) for (let i = 0; i < 5; i++) S.butir.push({ fase: 1, t: 0, a: asal[i], w: warnaAsal[i], sudut: i * 1.3, tunda: 9, j: i });
      for (const b of S.butir) {
        b.t += dt;
        let q, w = b.w;
        if (b.fase === 0) { const t = Math.min(1, b.t / 1.4); q = bezier(b.a, { x: 300 * k, y: b.a.y }, pusat, t); if (t >= 1) { b.fase = 1; b.t = 0; } }
        else if (b.fase === 1) { b.sudut += dt * 2.4; const r = R * 0.62; q = { x: pusat.x + Math.cos(b.sudut) * r, y: pusat.y + Math.sin(b.sudut) * r }; w = "#9FB0C4"; if (b.t > b.tunda) { b.fase = 2; b.t = 0; b.dari = q; } }
        else { const t = Math.min(1, b.t / 1.4); q = bezier(b.dari, { x: 700 * k, y: tujuan[b.j].y }, tujuan[b.j], t); w = "#9FB0C4"; if (t >= 1) b.habis = true; }
        partikel(ctx, q, w, 1, 2.6);
      }
      S.butir = S.butir.filter((b) => !b.habis);
    } else if (id === "coinjoin") {
      const tx = { x: 500 * k, y: H / 2, w: 130 * k, h: H * 0.62 };
      ctx.fillStyle = "rgba(255,255,255,.04)"; ctx.strokeStyle = "rgba(255,255,255,.3)"; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.roundRect(tx.x - tx.w / 2, tx.y - tx.h / 2, tx.w, tx.h, 12 * k); ctx.fill(); ctx.stroke();
      label(ctx, "Satu transaksi", tx.x, tx.y - tx.h / 2 - 14 * k, k, "center", WARNA.teks);
      const masuk = [0.9, 1.6, 0.7, 1.2, 1.0];
      const siklus = 5, f = gerak ? (S.jam % siklus) / siklus : 0.5;
      masuk.forEach((v, i) => {
        const y = tx.y - tx.h / 2 + ((i + 0.5) / 5) * tx.h;
        const a = { x: 110 * k, y };
        bulatan(ctx, a.x, a.y, (6 + v * 5) * k, warnaAsal[i]);
        label(ctx, `${v.toFixed(1).replace(".", ",")} BTC`, a.x - 22 * k, a.y, k, "right");
        const t = Math.min(1, f / 0.45);
        if (f < 0.5) partikel(ctx, bezier(a, { x: 300 * k, y }, { x: tx.x - tx.w / 2, y }, t), warnaAsal[i], 1, 3);
      });
      Array.from({ length: 5 }, (_, i) => {
        const y = tx.y - tx.h / 2 + ((i + 0.5) / 5) * tx.h;
        const b = { x: 890 * k, y };
        bulatan(ctx, b.x, b.y, 11 * k, "#2A3B52", "rgba(255,255,255,.4)");
        label(ctx, "0,7 BTC", b.x + 22 * k, b.y, k, "left");
        if (f > 0.5) partikel(ctx, bezier({ x: tx.x + tx.w / 2, y }, { x: 700 * k, y: tx.y + (y - tx.y) * 0.4 }, b, Math.min(1, (f - 0.5) / 0.45)), "#9FB0C4", 1, 3);
      });
      label(ctx, "Input berbeda", 110 * k, 22 * k, k); label(ctx, "Output sama besar", 890 * k, 22 * k, k);
      label(ctx, "Sisa input kembali sebagai output kembalian (change)", 500 * k, H - 18 * k, k);
    } else if (id === "peel") {
      const n = 7, y0 = H * 0.36, langkah = 780 * k / (n - 1);
      const titik = Array.from({ length: n }, (_, i) => ({ x: 110 * k + i * langkah, y: y0 + (i % 2 ? 18 : -18) * k }));
      for (let i = 0; i < n - 1; i++) { ctx.strokeStyle = "rgba(255,255,255,.18)"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(titik[i].x, titik[i].y); ctx.lineTo(titik[i + 1].x, titik[i + 1].y); ctx.stroke(); }
      const ex = { x: 500 * k, y: H * 0.84 };
      ctx.save(); ctx.setLineDash([3, 5]); ctx.strokeStyle = "rgba(228,106,46,.22)"; ctx.lineWidth = 1;
      for (let j = 1; j < n - 1; j++) { ctx.beginPath(); for (let u = 0; u <= 20; u++) { const q = bezier(titik[j], { x: titik[j].x, y: ex.y - 60 * k }, ex, u / 20); u ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); } ctx.stroke(); }
      ctx.restore();
      ctx.fillStyle = "rgba(228,106,46,.12)"; ctx.strokeStyle = "rgba(228,106,46,.6)"; ctx.beginPath(); ctx.roundRect(ex.x - 120 * k, ex.y - 20 * k, 240 * k, 40 * k, 10 * k); ctx.fill(); ctx.stroke();
      label(ctx, "Deposit address exchange", ex.x, ex.y, k, "center", WARNA.teks);
      const siklus = 7, f = gerak ? (S.jam % siklus) / siklus : 0.55;
      const pos = f * (n - 1), i = Math.min(n - 2, Math.floor(pos)), t = pos - i;
      titik.forEach((p, j) => bulatan(ctx, p.x, p.y, 8 * k + 1, j <= i ? "#2A3B52" : "#18283A", "rgba(255,255,255,.35)"));
      const sisa = 1 - (i + t) / (n - 1) * 0.7;
      const q = { x: titik[i].x + (titik[i + 1].x - titik[i].x) * t, y: titik[i].y + (titik[i + 1].y - titik[i].y) * t };
      partikel(ctx, q, WARNA.kripto, 1, 3 + 4 * sisa);
      for (let j = 1; j <= i; j++) { const u = Math.min(1, (pos - j) / 1.2); if (u > 0 && u < 1) partikel(ctx, bezier(titik[j], { x: titik[j].x, y: ex.y - 60 * k }, ex, u), WARNA.keluar, 1, 2.2); }
      label(ctx, "Saldo makin kecil di setiap hop", 500 * k, 28 * k, k);
    } else {
      const jalur = [{ y: H * 0.32, nama: "Ethereum", w: WARNA.kripto }, { y: H * 0.72, nama: "TRON", w: "#FF5A6E" }];
      jalur.forEach((j) => { ctx.strokeStyle = "rgba(255,255,255,.14)"; ctx.lineWidth = 10 * k; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(90 * k, j.y); ctx.lineTo(910 * k, j.y); ctx.stroke(); label(ctx, j.nama, 90 * k, j.y - 22 * k, k, "left", WARNA.teks); });
      const br = { x: 500 * k };
      ctx.fillStyle = "rgba(255,255,255,.06)"; ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.roundRect(br.x - 40 * k, jalur[0].y - 18 * k, 80 * k, jalur[1].y - jalur[0].y + 36 * k, 12 * k); ctx.fill(); ctx.stroke();
      label(ctx, "Bridge", br.x, (jalur[0].y + jalur[1].y) / 2, k, "center", WARNA.teks);
      const siklus = 5, f = gerak ? (S.jam % siklus) / siklus : 0.3;
      let q, w;
      if (f < 0.4) { q = { x: (90 + (f / 0.4) * 370) * k, y: jalur[0].y }; w = jalur[0].w; }
      else if (f < 0.6) { const t = (f - 0.4) / 0.2; q = { x: br.x, y: jalur[0].y + (jalur[1].y - jalur[0].y) * t }; w = t < 0.5 ? jalur[0].w : jalur[1].w; }
      else { q = { x: (540 + ((f - 0.6) / 0.4) * 370) * k, y: jalur[1].y }; w = jalur[1].w; }
      partikel(ctx, q, w, 1, 4);
      label(ctx, "ETH", 300 * k, jalur[0].y + 26 * k, k); label(ctx, "USDT", 720 * k, jalur[1].y + 26 * k, k);
    }
  }, { rasio: 0.42 });
}
