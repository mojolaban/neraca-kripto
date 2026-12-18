// Peraga Panduan lanjutan: mengapa token bernilai rupiah, siklus hidup token
// (mint, penawaran, airdrop, staking, wrapping, fork, burn), dan NFT.
import { el } from "./umum.js";
import { WARNA, kurangi, panggung, bingkai, pemutar, lembut, bulatan, partikel, tulis, kotak } from "./peraga-mesin.js";
import { gambarSketsa, posisi } from "./sketsa.js";

const acak = (benih) => { let x = benih >>> 0; return () => { x = (x * 1664525 + 1013904223) >>> 0; return x / 4294967296; }; };
const fmt = (v, d = 0) => v.toLocaleString("id-ID", { minimumFractionDigits: d, maximumFractionDigits: d });

/** Tiga kolom penjelasan: apa yang terjadi, jejak on-chain, catatan pajak. */
function tigaKolom(x) {
  return el("div", { class: "peraga-ket tiga" },
    el("div", {}, el("h4", {}, "Apa yang terjadi"), el("p", {}, x.kerja)),
    el("div", { class: "terlihat" }, el("h4", {}, "Jejak di blockchain"), el("p", {}, x.jejak)),
    el("div", { class: "telusur" }, el("h4", {}, "Catatan pajak"), el("p", {}, x.pajak)));
}

// Gambar dasar: wallet (lingkaran berlabel), kontrak (kotak), koin bergerak.
function wallet(ctx, x, y, r, label, k, warna = WARNA.kripto) {
  bulatan(ctx, x, y, r, "rgba(255,255,255,.05)", warna, 2);
  tulis(ctx, label, x, y + r + 14 * Math.max(0.8, k), { ukuran: Math.max(11, 13 * k) });
}
function kontrak(ctx, x, y, w, h, judul, k, warna = WARNA.ungu) {
  kotak(ctx, x - w / 2, y - h / 2, w, h, 12 * k, "rgba(208,138,203,.10)", warna);
  tulis(ctx, judul, x, y, { ukuran: Math.max(11, 14 * k), tebal: 700, warna: WARNA.teks });
}
function koin(ctx, x, y, r, warna, teks) {
  bulatan(ctx, x, y, r, warna, "rgba(255,255,255,.7)", 1.5);
  if (teks && r > 7) tulis(ctx, teks, x, y + 0.5, { ukuran: Math.max(8, r * 0.9), tebal: 800, warna: "#0B1B2E" });
}
const lerp = (a, b, t) => a + (b - a) * t;
const gerak = (a, b, t, lengkung = 0) => {
  const u = lembut(Math.max(0, Math.min(1, t)));
  return { x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u) - Math.sin(Math.PI * u) * lengkung };
};

// ---------------------------------------------------------------------------
// 1. Dari kode menjadi rupiah

const SUMBER_NILAI = [
  { id: "langka", n: "Kelangkaan yang bisa diperiksa", t: "Jumlah Bitcoin dibatasi 21 juta dan jadwal penerbitannya tertulis di kode. Siapa pun bisa memeriksa total pasokan langsung di blockchain, sehingga kelangkaannya tidak bergantung pada janji siapa pun." },
  { id: "guna", n: "Kegunaan di jaringan", t: "Untuk memakai Ethereum atau TRON, pengguna wajib membayar biaya dengan ETH atau TRX. Makin ramai jaringan dipakai, makin banyak orang yang membutuhkan token itu." },
  { id: "jamin", n: "Jaminan dan hak tebus", t: "Stablecoin seperti USDT bernilai sekitar 1 dolar karena penerbit berjanji menebusnya 1:1 dengan cadangan kas dan surat berharga. Bila harga pasar menyimpang, pelaku arbitrase menarik harganya kembali." },
  { id: "percaya", n: "Kepercayaan dan ekspektasi", t: "Pada akhirnya harga adalah kesepakatan pembeli dan penjual. Memecoin hampir hanya bertumpu pada sentimen, sehingga harganya bisa naik atau jatuh berlipat dalam hitungan hari." },
];

export function nilaiFiat(figura) {
  const isi = bingkai(figura, { judul: "Dari kode menjadi rupiah" });
  const S = { jenis: "kripto", tekanan: 0, harga: 1000, riwayat: [], jam: 0, order: [], transaksi: [], sisa: 0, arb: [] };
  const pilih = el("div", { class: "peraga-pilih", role: "tablist" });
  [["kripto", "Token biasa (mis. BTC)"], ["stable", "Stablecoin (mis. USDT)"]].forEach(([id, n]) => pilih.append(el("button", { type: "button", role: "tab", "data-id": id, "aria-selected": String(id === S.jenis), onclick: () => setJenis(id) }, n)));
  const geser = el("input", { type: "range", min: -100, max: 100, value: 0, step: 1, "aria-label": "Tekanan beli atau jual" });
  const label = el("output", {}, "Seimbang");
  geser.addEventListener("input", () => { S.tekanan = Number(geser.value) / 100; label.textContent = S.tekanan > 0.15 ? "Lebih banyak pembeli" : S.tekanan < -0.15 ? "Lebih banyak penjual" : "Seimbang"; });
  const kejut = (v) => { S.tekanan = v; geser.value = String(v * 100); geser.dispatchEvent(new Event("input")); };
  const tombol = el("div", { class: "peraga-pilih kedua" },
    el("button", { type: "button", onclick: () => kejut(0.8) }, "Kabar baik: pembeli berdatangan"),
    el("button", { type: "button", onclick: () => kejut(-0.8) }, "Panik: semua ingin menjual"),
    el("button", { type: "button", onclick: () => kejut(0) }, "Kembali seimbang"));
  const kanvas = el("canvas", { class: "peraga-kanvas", role: "img", "aria-label": "Animasi order book: pesanan beli dan jual bertemu dan membentuk harga" });
  const ket = el("p", { class: "peraga-ringkas besar", "aria-live": "polite" });
  const kartu = el("ul", { class: "kartu-nilai" }, ...SUMBER_NILAI.map((s) => el("li", { "data-id": s.id }, el("b", {}, s.n), el("p", {}, s.t))));
  isi.append(el("p", { class: "peraga-ringkas" }, "Blockchain hanya mencatat siapa memegang berapa token; di dalamnya tidak ada harga rupiah. Harga lahir di luar blockchain, di exchange, ketika orang yang ingin membeli bertemu orang yang ingin menjual. Geser tekanan pasar dan lihat harga terbentuk."),
    pilih, el("div", { class: "zona-kendali" }, el("label", { class: "geser" }, "Tekanan pasar ", label, geser), tombol), el("div", { class: "peraga-layar" }, kanvas), ket, kartu);
  const tulisKet = () => {
    ket.textContent = S.jenis === "stable"
      ? "Stablecoin juga diperdagangkan bebas, tetapi bila harganya naik di atas Rp16.000 (setara 1 dolar), pelaku arbitrase membeli dari penerbit lalu menjual di pasar; bila turun, mereka membeli murah di pasar lalu menebusnya ke penerbit. Arus inilah (titik kuning) yang menarik harga kembali ke patokan, selama penerbit dipercaya sanggup menebus."
      : "Setiap titik hijau adalah pesanan beli dan setiap titik oranye pesanan jual. Saat keduanya bertemu di harga yang sama, terjadi transaksi dan harga terakhir itulah yang disebut harga pasar. Inilah harga yang dipakai situs ini untuk mengubah jumlah token menjadi dolar dan rupiah, dengan harga harian dari penyedia data harga.";
    kartu.querySelectorAll("li").forEach((li) => li.classList.toggle("sorot", S.jenis === "stable" ? li.dataset.id === "jamin" : li.dataset.id !== "jamin"));
  };
  const setJenis = (id) => { S.jenis = id; S.harga = id === "stable" ? 16000 : 1000; S.riwayat = []; S.order = []; pilih.querySelectorAll("button").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.id === id))); tulisKet(); };
  const r = acak(5);
  tulisKet();
  panggung(kanvas, (s, dt) => {
    const { ctx, W, H, k } = s;
    S.jam += dt;
    const patok = 16000;
    // dinamika harga
    if (!kurangi()) {
      const derau = (r() - 0.5) * 0.004;
      if (S.jenis === "stable") {
        S.harga *= 1 + derau * 0.4 + S.tekanan * 0.0025 * dt * 10;
        const selisih = (S.harga - patok) / patok;
        S.harga -= selisih * patok * Math.min(1, dt * 1.6); // arbitrase menarik ke patokan
        if (Math.abs(selisih) > 0.002 && r() < dt * 6) S.arb.push({ t: 0, naik: selisih > 0 });
      } else S.harga *= 1 + derau + S.tekanan * 0.012 * dt;
      S.sisa += dt;
      if (S.sisa > 0.22) { S.sisa = 0; S.riwayat.push(S.harga); if (S.riwayat.length > 90) S.riwayat.shift(); }
      // pesanan baru
      const laju = 9 * dt;
      if (r() < laju * (0.5 + Math.max(0, S.tekanan) * 0.8)) S.order.push({ sisi: "beli", t: 0, y: r() });
      if (r() < laju * (0.5 + Math.max(0, -S.tekanan) * 0.8)) S.order.push({ sisi: "jual", t: 0, y: r() });
    }
    ctx.clearRect(0, 0, W, H);
    const lebarBuku = Math.min(W * 0.46, 420 * Math.max(1, k)), x0 = 24, tengah = x0 + lebarBuku / 2, atas = 34, bawah = H - 24;
    const yHarga = (atas + bawah) / 2;
    // pesanan bergerak ke garis harga (digambar lebih dulu agar label harga tetap terbaca)
    S.order = S.order.filter((o) => {
      o.t += dt * 0.8;
      const yAwal = o.sisi === "beli" ? bawah : atas;
      const xx = x0 + 20 + o.y * (lebarBuku - 40);
      const yy = lerp(yAwal, yHarga, lembut(Math.min(1, o.t)));
      partikel(ctx, { x: xx, y: yy }, o.sisi === "beli" ? WARNA.fiat : WARNA.keluar, 1 - Math.max(0, o.t - 1) * 3, 3);
      if (o.t > 1 && !o.cocok) { o.cocok = true; S.transaksi.push({ x: xx, t: 0 }); }
      return o.t < 1.3;
    });
    S.transaksi = S.transaksi.filter((t) => { t.t += dt * 2; bulatan(ctx, t.x, yHarga, 4 + t.t * 14, null, `rgba(245,197,66,${Math.max(0, 0.8 - t.t * 0.8)})`, 2); return t.t < 1; });
    tulis(ctx, "Order book di exchange", x0, atas - 18, { ukuran: Math.max(11, 13 * k), rata: "left", tebal: 700, warna: WARNA.teks });
    // tingkat harga
    const n = 9, tinggiTingkat = (bawah - atas) / (n * 2 + 1);
    const desimal = S.jenis === "stable" ? 0 : 0;
    const langkah = S.jenis === "stable" ? 20 : Math.max(1, S.harga * 0.004);
    for (let i = -n; i <= n; i++) {
      if (i === 0) continue;
      const y = yHarga + i * tinggiTingkat;
      const jual = i < 0;
      const tekan = jual ? Math.max(0, -S.tekanan) : Math.max(0, S.tekanan);
      const dalam = (0.35 + 0.65 * Math.abs(Math.sin(i * 1.7 + S.jam * 0.6))) * (1 + tekan * 1.4) / (1 + Math.abs(i) * 0.12);
      const pj = Math.min(lebarBuku / 2 - 6, dalam * lebarBuku * 0.28);
      kotak(ctx, jual ? tengah + 4 : tengah - 4 - pj, y - tinggiTingkat * 0.38, pj, tinggiTingkat * 0.76, 3, jual ? "rgba(228,106,46,.55)" : "rgba(47,196,174,.55)");
      tulis(ctx, `Rp${fmt(S.harga - i * langkah, desimal)}`, jual ? tengah - 8 : tengah + 8, y, { ukuran: Math.max(9, 10.5 * k), rata: jual ? "right" : "left" });
    }
    kotak(ctx, x0, yHarga - tinggiTingkat * 0.55, lebarBuku, tinggiTingkat * 1.1, 6, "rgba(245,197,66,.14)", WARNA.kuning);
    tulis(ctx, `Harga terakhir Rp${fmt(S.harga, 0)}`, tengah, yHarga, { ukuran: Math.max(11, 13.5 * k), tebal: 800, warna: WARNA.kuning });
    tulis(ctx, "Pembeli (bid)", tengah - lebarBuku / 4, bawah + 12, { ukuran: Math.max(10, 11.5 * k), warna: WARNA.fiat });
    tulis(ctx, "Penjual (ask)", tengah + lebarBuku / 4, atas + 4, { ukuran: Math.max(10, 11.5 * k), warna: WARNA.keluar });

    // grafik harga di kanan
    const gx = x0 + lebarBuku + 40 * k, gw = W - gx - 20, gy = atas, gh = bawah - atas;
    tulis(ctx, "Riwayat harga", gx, atas - 18, { ukuran: Math.max(11, 13 * k), rata: "left", tebal: 700, warna: WARNA.teks });
    kotak(ctx, gx, gy, gw, gh, 10, "rgba(255,255,255,.03)", "rgba(255,255,255,.08)");
    const R = S.riwayat.length ? S.riwayat : [S.harga];
    const lo = Math.min(...R, S.jenis === "stable" ? patok * 0.985 : Infinity), hi = Math.max(...R, S.jenis === "stable" ? patok * 1.015 : -Infinity);
    const span = Math.max(hi - lo, S.harga * (S.jenis === "stable" ? 0.03 : 0.08)) * 1.1;
    const py = (v) => gy + gh - 12 - ((v - (lo + hi) / 2 + span / 2) / span) * (gh - 24);
    if (S.jenis === "stable") {
      ctx.save(); ctx.setLineDash([5, 5]); ctx.strokeStyle = "rgba(255,255,255,.45)"; ctx.beginPath(); ctx.moveTo(gx, py(patok)); ctx.lineTo(gx + gw, py(patok)); ctx.stroke(); ctx.restore();
      tulis(ctx, "Patokan 1 dolar", gx + gw - 8, py(patok) - 10, { ukuran: Math.max(10, 11 * k), rata: "right" });
    }
    ctx.strokeStyle = WARNA.kuning; ctx.lineWidth = 2.2; ctx.beginPath();
    R.forEach((v, i) => { const xx = gx + 8 + (i / 89) * (gw - 16); i ? ctx.lineTo(xx, py(v)) : ctx.moveTo(xx, py(v)); }); ctx.stroke();
    if (S.jenis === "stable") {
      S.arb = S.arb.filter((a) => {
        a.t += dt * 0.7;
        const dari = a.naik ? { x: gx + gw / 2, y: bawah + 10 } : { x: gx + gw / 2, y: py(S.harga) };
        const ke = a.naik ? { x: gx + gw / 2, y: py(S.harga) } : { x: gx + gw / 2, y: bawah + 10 };
        partikel(ctx, gerak(dari, ke, a.t, 30), WARNA.kuning, 1 - a.t, 3);
        return a.t < 1;
      });
      tulis(ctx, "Penerbit (cetak dan tebus 1:1)", gx + gw / 2, bawah + 14, { ukuran: Math.max(10, 11 * k), warna: WARNA.kuning });
    }
  }, { rasio: (w, p) => (p ? 0.5 : 0.52), tinggiMaya: 420, figura, lebarMin: 680 });
}

// ---------------------------------------------------------------------------
// 2. Siklus hidup token

const SIKLUS = [
  { id: "mint", n: "Penerbitan (mint)", kerja: "Token baru dibuat oleh smart contract penerbitnya, atau oleh jaringan sebagai imbalan bagi penambang dan validator. Pasokan total bertambah dan token langsung tercatat di alamat penerima.", jejak: "Transfer dari alamat nol (0x000…0000) ke penerima. Pasokan total dan setiap penerimaan terlihat di explorer.", pajak: "Penerbitan itu sendiri belum menghasilkan penghasilan bagi pemegang. Imbalan menambang adalah penghasilan; sejak 2026 dikenai tarif umum, dan jasa verifikasi penambang dikenai PPN (PMK 50/2025)." },
  { id: "tawar", n: "Penawaran perdana: ICO, IEO, IDO", kerja: "Proyek menjual token baru untuk menghimpun dana. Pada ICO pembeli mengirim dana langsung ke kontrak proyek; pada IEO penjualan dilakukan lewat exchange terpusat yang memeriksa KYC; pada IDO lewat DEX atau launchpad tanpa perantara.", jejak: "ICO dan IDO meninggalkan jejak lengkap: dana masuk ke kontrak penjualan dan token keluar ke pembeli. IEO sebagian besar terjadi di pembukuan internal exchange.", pajak: "Bagi proyek, dana yang dihimpun perlu ditelaah: penjualan aset, utang, atau setoran modal. Bagi pembeli, harga perolehan menjadi dasar menghitung keuntungan saat token dijual." },
  { id: "airdrop", n: "Airdrop", kerja: "Proyek membagikan token gratis ke banyak alamat, biasanya berdasarkan potret (snapshot) pemegang token lain atau pengguna aktif. Sebagian dikirim langsung, sebagian harus diklaim.", jejak: "Satu kontrak mengirim jumlah kecil ke ratusan atau ribuan alamat dalam waktu berdekatan. Pola ini mudah dikenali dan sering dipakai untuk mengelompokkan alamat.", pajak: "Token yang diterima gratis pada prinsipnya tambahan kemampuan ekonomis menurut UU PPh. Aturan khususnya belum ada, jadi nilai wajar saat diterima menjadi acuan yang lazim." },
  { id: "stake", n: "Staking", kerja: "Pemegang mengunci token pada jaringan proof of stake, langsung sebagai validator atau dengan menitipkannya ke validator (delegasi). Validator yang terpilih membuat blok dan menerima imbalan, yang dibagikan ke penitip sesuai porsinya.", jejak: "Setoran ke kontrak staking dan aliran imbalan berkala terlihat di chain. Staking lewat exchange hanya tercatat di pembukuan internal exchange.", pajak: "DJP menyatakan imbalan staking adalah objek pajak; PMK 50/2025 belum mengaturnya secara khusus, sehingga berlaku ketentuan umum UU PPh." },
  { id: "slash", n: "Slashing", kerja: "Slashing adalah hukuman otomatis bagi validator yang melanggar aturan, misalnya menandatangani dua blok berbeda pada ketinggian yang sama, atau terlalu lama tidak aktif. Sebagian jaminannya dipotong dan validator dapat dikeluarkan. Penitip yang menitipkan token ke validator itu ikut menanggung potongan.", jejak: "Potongan dan pengeluaran validator tercatat sebagai peristiwa protokol di chain, sehingga bisa diperiksa siapa pun.", pajak: "Jaminan yang terpotong dapat menjadi kerugian bagi validator atau penitip. Perlakuan kerugiannya mengikuti ketentuan umum karena belum ada aturan khusus." },
  { id: "wrap", n: "Wrapping (token terbungkus)", kerja: "Aset dari satu chain dikunci pada kustodian atau kontrak, lalu versi setaranya dicetak di chain lain, misalnya BTC menjadi WBTC di Ethereum. Saat dibuka, WBTC dibakar dan BTC dilepas kembali.", jejak: "Terlihat dua sisi: BTC masuk ke alamat kustodian di Bitcoin dan WBTC dicetak di Ethereum. Menghubungkan keduanya butuh data kustodian.", pajak: "Membungkus dan membuka bungkus tidak mengubah pemilik manfaat, sehingga umumnya bukan penjualan. Namun proses ini sering disertai swap yang menimbulkan keuntungan." },
  { id: "fork", n: "Fork (percabangan chain)", kerja: "Ketika aturan jaringan berubah, chain bisa bercabang. Soft fork tetap kompatibel; hard fork yang tidak disepakati semua pihak memecah chain menjadi dua, seperti Bitcoin dan Bitcoin Cash pada 2017. Pemegang lama mendapat saldo di kedua chain.", jejak: "Riwayat sebelum titik pecah sama persis di kedua chain. Setelahnya, alamat yang sama memiliki saldo terpisah di dua jaringan.", pajak: "Koin baru hasil hard fork diterima tanpa membayar. Perlakuannya mirip airdrop: perlu ditentukan saat dan nilai pengakuannya, termasuk harga perolehan untuk penjualan berikutnya." },
  { id: "burn", n: "Pembakaran (burn)", kerja: "Token dikirim ke alamat yang tidak bisa dibelanjakan atau dihapus oleh kontrak, sehingga pasokan berkurang secara permanen. Ada yang otomatis dari biaya transaksi (Ethereum sejak 2021) dan ada yang lewat pembelian kembali oleh penerbit. Bila permintaan tidak berubah, pasokan yang menyusut membuat setiap token mewakili bagian yang lebih besar, sehingga harganya cenderung naik. Kenaikan itu tidak dijamin, karena harga tetap ditentukan permintaan.", jejak: "Transfer ke alamat nol atau alamat 0x…dEaD, dan penurunan pasokan total. Mudah dihitung dari explorer.", pajak: "Pembakaran tidak menimbulkan penghasilan bagi pemegang lain, meskipun harga bisa naik karena pasokan turun. Bagi penerbit yang membeli kembali lalu membakar, transaksi pembeliannya perlu dicatat." },
];


// Peristiwa tambahan digambar dengan sketsa (lihat sketsa.js).
const SIKLUS_TAMBAHAN = {
  vesting: { n: "Vesting dan lock-up", kerja: "Token jatah tim, investor awal, dan yayasan biasanya tidak langsung bisa dijual. Kontrak vesting melepasnya bertahap, misalnya terkunci 12 bulan (cliff) lalu dibuka sedikit setiap bulan selama tiga tahun. Tanggal pembukaan besar sering diikuti tekanan jual.",
    jejak: "Kontrak vesting dan jadwalnya bisa dibaca di chain; setiap pelepasan tercatat sebagai transfer ke penerima. Jadwal pembukaan biasanya juga diumumkan proyek.", pajak: "Bila token diberikan sebagai imbalan kerja, saat pengakuan penghasilan perlu ditentukan: saat dijanjikan, saat terbuka, atau saat dijual. Aturan khusus belum ada; prinsip umum mengarah ke saat penerima menguasai token.",
    adegan: { durasi: 9, simpul: { kv: { x: 0.3, y: 0.45, jenis: "gembok", label: "Kontrak vesting", w: 0.24, h: 62, nilai: [[0, "terkunci 1.200.000"], [0.3, "terkunci 1.100.000"], [0.5, "terkunci 1.000.000"], [0.7, "terkunci 900.000"]], warna: WARNA.ungu },
      tim: { x: 0.78, y: 0.45, jenis: "orang", label: "Tim proyek", nilai: [[0, "0 token"], [0.3, "100.000"], [0.5, "200.000"], [0.7, "300.000"]], warna: WARNA.fiat }, kal: { x: 0.3, y: 0.12, jenis: "label", label: "Cliff 12 bulan selesai", w: 0.3, warna: WARNA.kuning, muncul: 0.12 } },
      gerak: [{ dari: "kv", ke: "tim", t: [0.18, 0.3], teks: "T", warna: WARNA.kuning, label: "bulan 13" }, { dari: "kv", ke: "tim", t: [0.38, 0.5], teks: "T", warna: WARNA.kuning, label: "bulan 14" }, { dari: "kv", ke: "tim", t: [0.58, 0.7], teks: "T", warna: WARNA.kuning, label: "bulan 15" }],
      fase: [[0, "1. Selama cliff, token tidak bisa dipindahkan sama sekali"], [0.18, "2. Setelah cliff, kontrak melepas jatah setiap bulan"], [0.72, "3. Setiap pelepasan tercatat sebagai transfer dari kontrak vesting"]] } },
  dagang: { n: "Perdagangan dan swap", kerja: "Token berpindah tangan lewat tiga jalur: order book di exchange terpusat (tercatat di database exchange), swap di DEX yang menukar langsung lewat kolam likuiditas (tercatat on-chain), dan transaksi langsung antarorang (P2P, OTC).",
    jejak: "Swap DEX meninggalkan jejak lengkap: token masuk ke kolam dan token lain keluar dalam satu transaksi. Jual-beli di exchange terpusat hanya terlihat dari setoran dan penarikannya.", pajak: "Selisih nilai jual dan harga perolehan adalah keuntungan. Penjualan lewat exchange berizin dipungut PPh final oleh exchange; swap di DEX atau lewat exchange luar negeri tidak ada pemungutnya, sehingga bergantung pada pelaporan sendiri.",
    adegan: { durasi: 9, zona: [{ x: 0.03, y: 0.05, w: 0.45, h: 0.86, label: "Exchange terpusat: di database", warna: "#9FB1FF" }, { x: 0.52, y: 0.05, w: 0.45, h: 0.86, label: "DEX: di chain", warna: WARNA.kripto }],
      simpul: { a: { x: 0.12, y: 0.55, jenis: "orang", label: "Penjual", warna: WARNA.kuning }, ob: { x: 0.26, y: 0.3, jenis: "db", label: "Order book", w: 0.16, warna: "#9FB1FF" }, b: { x: 0.4, y: 0.55, jenis: "orang", label: "Pembeli", warna: WARNA.fiat },
        c: { x: 0.62, y: 0.55, jenis: "wallet", label: "Wallet pengguna", nilai: [[0, "1 ETH"], [0.75, "3.500 USDC"]] }, kl: { x: 0.85, y: 0.55, jenis: "kontrak", label: "Kolam ETH/USDC", w: 0.18, nilai: [[0, "1.000 ETH"], [0.6, "1.001 ETH"]], warna: WARNA.ungu } },
      gerak: [{ dari: "a", ke: "ob", t: [0.04, 0.2], bentuk: "paket", warna: WARNA.kuning, label: "jual" }, { dari: "b", ke: "ob", t: [0.04, 0.2], bentuk: "paket", warna: WARNA.fiat, label: "beli" }, { dari: "c", ke: "kl", t: [0.42, 0.58], teks: "Ξ", warna: WARNA.kripto }, { dari: "kl", ke: "c", t: [0.6, 0.75], teks: "$", warna: WARNA.fiat, lengkung: -20 }],
      fase: [[0, "1. Exchange terpusat mencocokkan order di database: tanpa jejak on-chain"], [0.42, "2. Di DEX, token ditukar langsung dengan kolam dalam satu transaksi on-chain"]] } },
  lp: { n: "Penyediaan likuiditas", kerja: "Pengguna menyetor dua token sekaligus ke kolam DEX dan menerima token LP sebagai bukti porsi. Setiap swap membayar biaya yang menambah isi kolam, sehingga porsi penyedia bertumbuh. Bila harga kedua token bergeser jauh, penyedia bisa rugi dibanding hanya menyimpan (impermanent loss).",
    jejak: "Setoran dua token, pencetakan token LP, dan penarikan tercatat on-chain. Pendapatan biaya tidak dikirim sebagai transfer tersendiri; ia baru tampak saat token LP ditukar kembali.", pajak: "Imbalan biaya kolam adalah tambahan kemampuan ekonomis, tetapi baru dapat diukur saat penarikan. Menyetor ke kolam juga bisa dipandang sebagai penukaran token ke token LP. Aturan khususnya belum ada.",
    adegan: { durasi: 9, simpul: { a: { x: 0.13, y: 0.45, jenis: "wallet", label: "Penyedia", nilai: [[0, "1 ETH + 3.500 USDC"], [0.22, "50 LP"], [0.82, "1 ETH + 3.640 USDC"]] }, k: { x: 0.5, y: 0.45, jenis: "kontrak", label: "Kolam ETH/USDC", w: 0.26, nilai: [[0, "biaya terkumpul 0"], [0.4, "biaya +0,3% per swap"], [0.6, "porsi bertambah"]], warna: WARNA.ungu, sorot: [0.4, 0.6] }, t: { x: 0.87, y: 0.45, jenis: "orang", label: "Para trader", warna: WARNA.keluar } },
      gerak: [{ dari: "a", ke: "k", t: [0.02, 0.18], teks: "Ξ", warna: WARNA.kripto, label: "setor dua token" }, { dari: "k", ke: "a", t: [0.18, 0.28], teks: "LP", warna: WARNA.kuning, lengkung: -20 }, { dari: "t", ke: "k", t: [0.3, 0.55], teks: "$", n: 4, warna: WARNA.keluar, label: "swap membayar biaya" }, { dari: "k", ke: "a", t: [0.68, 0.82], teks: "$", warna: WARNA.fiat, lengkung: -20, label: "tarik: porsi lebih besar" }],
      fase: [[0, "1. Setor dua token, terima token LP"], [0.3, "2. Setiap swap menambah isi kolam lewat biaya"], [0.68, "3. Saat ditarik, porsi penyedia ikut bertumbuh"]] } },
  pinjam: { n: "Pinjam-meminjam dan likuidasi", kerja: "Di protokol seperti Aave, pengguna menyetor jaminan lalu meminjam token lain, misalnya jaminan ETH untuk pinjaman USDC. Bila harga jaminan turun sampai rasio aman terlampaui, siapa pun boleh melunasi sebagian pinjaman dan mengambil jaminan dengan potongan harga (likuidasi).",
    jejak: "Setoran jaminan, pinjaman, pembayaran bunga, dan likuidasi tercatat sebagai peristiwa kontrak. Pinjaman bukan penghasilan, jadi arus keluar dari kontrak pinjaman perlu dibedakan dari penerimaan biasa.", pajak: "Uang pinjaman bukan penghasilan. Bunga yang diterima pemberi pinjaman adalah penghasilan; likuidasi pada dasarnya penjualan paksa jaminan yang dapat menimbulkan untung atau rugi.",
    adegan: { durasi: 10, simpul: { a: { x: 0.12, y: 0.45, jenis: "wallet", label: "Peminjam", nilai: [[0, "10 ETH"], [0.15, "0 ETH"], [0.3, "20.000 USDC"]] }, k: { x: 0.5, y: 0.45, jenis: "kontrak", label: "Kontrak pinjaman", w: 0.26, h: 62, nilai: [[0, "jaminan 0"], [0.15, "jaminan 10 ETH, aman"], [0.5, "ETH turun: tidak aman"], [0.75, "jaminan 4 ETH"]], warna: WARNA.ungu, sorot: [0.5, 0.65] },
      o: { x: 0.5, y: 0.1, jenis: "label", label: "Harga oracle", w: 0.26, warna: WARNA.kuning, nilai: [[0, "ETH 3.500"], [0.5, "ETH 2.200"]] }, l: { x: 0.88, y: 0.45, jenis: "orang", label: "Likuidator", warna: WARNA.merah, muncul: 0.55 } },
      gerak: [{ dari: "a", ke: "k", t: [0.02, 0.15], teks: "Ξ", warna: WARNA.kripto, label: "jaminan" }, { dari: "k", ke: "a", t: [0.17, 0.3], teks: "$", warna: WARNA.fiat, lengkung: -20, label: "pinjaman USDC" }, { dari: "l", ke: "k", t: [0.58, 0.7], teks: "$", warna: WARNA.fiat, label: "lunasi sebagian" }, { dari: "k", ke: "l", t: [0.7, 0.82], teks: "Ξ", warna: WARNA.kripto, lengkung: -20, label: "ambil jaminan + diskon" }],
      fase: [[0, "1. Jaminan disetor, pinjaman diterima"], [0.5, "2. Harga jaminan turun di bawah batas aman"], [0.58, "3. Likuidator melunasi utang dan mengambil jaminan dengan diskon"]] } },
  migrasi: { n: "Migrasi dan redenominasi token", kerja: "Proyek kadang mengganti kontrak tokennya, misalnya karena celah keamanan, perubahan standar, atau penggabungan dua token. Pemegang menukar token lama dengan token baru pada rasio tertentu lewat kontrak migrasi, atau exchange melakukannya otomatis untuk nasabahnya.",
    jejak: "Token lama masuk ke kontrak migrasi atau dibakar, token baru keluar dari kontrak baru. Alamat kontrak berganti, sehingga riwayat harga dan saldo harus disambung secara manual.", pajak: "Pertukaran 1:1 yang tidak mengubah hak ekonomi umumnya bukan penjualan, sehingga harga perolehan dibawa ke token baru. Rasio selain 1:1 perlu dicatat agar harga perolehan per token disesuaikan.",
    adegan: { durasi: 8, simpul: { a: { x: 0.12, y: 0.45, jenis: "wallet", label: "Pemegang", nilai: [[0, "1.000 token lama"], [0.3, "0"], [0.7, "100 token baru"]] }, m: { x: 0.5, y: 0.45, jenis: "kontrak", label: "Kontrak migrasi", sub: "rasio 10 : 1", w: 0.24, warna: WARNA.ungu }, lama: { x: 0.5, y: 0.12, jenis: "blok", label: "Kontrak lama", sub: "dihentikan", w: 0.18, warna: "#8FA3BC" }, baru: { x: 0.88, y: 0.45, jenis: "blok", label: "Kontrak baru", w: 0.16, warna: WARNA.fiat } },
      gerak: [{ dari: "a", ke: "m", t: [0.04, 0.3], teks: "L", warna: "#8FA3BC", n: 3 }, { dari: "baru", ke: "a", t: [0.45, 0.7], teks: "B", warna: WARNA.fiat, lengkung: 40 }],
      fase: [[0, "1. Token lama diserahkan ke kontrak migrasi"], [0.45, "2. Kontrak baru mengirim token pengganti sesuai rasio"]] } },
  beku: { n: "Pembekuan oleh penerbit", kerja: "Stablecoin terpusat seperti USDT dan USDC punya fungsi blacklist di kontraknya. Atas permintaan penegak hukum atau karena sanksi, penerbit dapat membekukan alamat sehingga tokennya tidak bisa dipindahkan, lalu dalam kasus tertentu membakar dan menerbitkannya ulang untuk korban.",
    jejak: "Peristiwa AddedBlackList atau Blacklisted tercatat di kontrak beserta alamatnya. Daftar alamat yang dibekukan bisa disusun dari chain dan dipakai sebagai label risiko.", pajak: "Token yang dibekukan tetap harta pemiliknya secara hukum tetapi tidak bisa dipakai. Bagi otoritas, pembekuan adalah salah satu sarana penyitaan dan pemulihan aset.",
    adegan: { durasi: 8, simpul: { pen: { x: 0.14, y: 0.25, jenis: "server", label: "Penerbit stablecoin", w: 0.2, warna: WARNA.fiat }, aph: { x: 0.14, y: 0.72, jenis: "orang", label: "Penegak hukum", warna: WARNA.kuning },
      k: { x: 0.52, y: 0.45, jenis: "kontrak", label: "Kontrak USDT", w: 0.22, nilai: [[0, "alamat X: aktif"], [0.4, "alamat X: dibekukan"]], warna: WARNA.ungu, sorot: [0.4, 0.6] }, x: { x: 0.86, y: 0.45, jenis: "wallet", label: "Alamat X", nilai: [[0, "5 juta USDT"], [0.4, "terkunci"]], warna: WARNA.merah }, y: { x: 0.86, y: 0.85, jenis: "wallet", label: "Tujuan lain", sub: "transfer gagal", muncul: 0.6 } },
      gerak: [{ dari: "aph", ke: "pen", t: [0.02, 0.18], bentuk: "paket", warna: WARNA.kuning, label: "permintaan resmi" }, { dari: "pen", ke: "k", t: [0.2, 0.38], bentuk: "paket", warna: WARNA.fiat, label: "addBlackList(X)" }, { dari: "x", ke: "y", t: [0.62, 0.72], teks: "✕", warna: WARNA.merah }],
      fase: [[0, "1. Penegak hukum mengajukan permintaan kepada penerbit"], [0.2, "2. Penerbit memanggil fungsi blacklist di kontrak"], [0.6, "3. Alamat X tidak bisa lagi memindahkan tokennya"]] } },
  hilang: { n: "Token hilang atau mati", kerja: "Token bisa hilang selamanya: private key atau seed phrase lenyap, token dikirim ke alamat yang salah, atau dikirim ke kontrak yang tidak bisa mengembalikannya. Token juga bisa mati secara ekonomi: proyek ditinggalkan, rug pull, atau tidak ada lagi pembeli.",
    jejak: "Saldo tetap terlihat di chain tetapi tidak pernah bergerak lagi. Token mati masih tercatat, hanya tanpa harga pasar. Explorer tidak bisa membedakan wallet yang hilang kuncinya dari wallet yang sekadar disimpan lama.", pajak: "Kerugian karena kehilangan atau token yang tidak bernilai sulit dibuktikan. Wajib pajak perlu bukti kuat, misalnya catatan transaksi dan bukti proyek berhenti, sebelum kerugian dapat diperhitungkan.",
    adegan: { durasi: 8, simpul: { a: { x: 0.14, y: 0.3, jenis: "wallet", label: "Wallet lama", nilai: [[0, "2 BTC"]], warna: WARNA.kuning }, s: { x: 0.14, y: 0.75, jenis: "kunci", label: "Seed phrase", sub: "hilang", w: 0.17, warna: "#8FA3BC", hilang: 0.3 },
      p: { x: 0.52, y: 0.3, jenis: "server", label: "Proyek token", nilai: [[0, "aktif"], [0.5, "ditinggalkan"]], w: 0.2, warna: WARNA.ungu }, h: { x: 0.52, y: 0.75, jenis: "label", label: "Harga pasar", w: 0.2, warna: WARNA.keluar, nilai: [[0, "Rp1.000"], [0.5, "Rp3"], [0.7, "tidak ada pembeli"]] },
      x: { x: 0.86, y: 0.5, jenis: "dokumen", label: "Tetap tercatat di chain", sub: "tanpa bisa dipakai", w: 0.22, warna: WARNA.teks2, muncul: 0.75 } },
      fase: [[0, "1. Tanpa seed phrase, saldo tidak bisa dipindahkan siapa pun"], [0.5, "2. Proyek ditinggalkan: token ada, nilainya hampir nol"], [0.75, "3. Keduanya tetap tercatat; chain tidak tahu alasannya"]] } },
};
const URUT_SIKLUS = ["mint", "tawar", "vesting", "airdrop", "dagang", "lp", "stake", "slash", "pinjam", "wrap", "migrasi", "fork", "beku", "burn", "hilang"];

export function siklusToken(figura) {
  const isi = bingkai(figura, { judul: "Siklus hidup token" });
  const pilih = el("div", { class: "peraga-pilih", role: "tablist" });
  const kanvas = el("canvas", { class: "peraga-kanvas", role: "img", "aria-label": "Animasi peristiwa dalam siklus hidup token" });
  const ket = el("div");
  const S = { id: "mint", t: 0, pasok: 1000 };
  const SEMUA = URUT_SIKLUS.map((id) => SIKLUS.find((x) => x.id === id) || { id, ...SIKLUS_TAMBAHAN[id] });
  SEMUA.forEach((x, i) => pilih.append(el("button", { type: "button", role: "tab", "data-id": x.id, onclick: () => set(x.id) }, el("b", {}, String(i + 1)), x.n)));
  isi.append(el("p", { class: "peraga-ringkas" }, "Urutannya mengikuti perjalanan sebuah token: diciptakan, dijual pertama kali, dilepas bertahap, dibagikan, diperdagangkan, dititipkan di kolam, dikunci untuk imbalan, dipinjamkan, dipindah ke chain lain, diganti kontraknya, terbelah, dibekukan, dimusnahkan, sampai hilang."), pilih, el("div", { class: "peraga-layar" }, kanvas), ket);
  let pg;
  const set = (id) => { S.id = id; S.t = 0; S.pasok = id === "burn" ? 1000 : 1000; pilih.querySelectorAll("button").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.id === id))); ket.replaceChildren(tigaKolom(SEMUA.find((x) => x.id === id))); pg?.gambarUlang(); };
  set("mint");
  pg = panggung(kanvas, (s, dt) => {
    const { ctx, W, H, k } = s;
    S.t += kurangi() ? 0 : dt;
    ctx.clearRect(0, 0, W, H);
    const kk = Math.max(0.95, k * 1.3), ukur = Math.max(12, 15 * k);
    const siklus = (p) => (kurangi() ? 0.6 : (S.t % p) / p);
    if (SIKLUS_TAMBAHAN[S.id]) {
      const a = SIKLUS_TAMBAHAN[S.id].adegan;
      gambarSketsa(ctx, W, H, k, a, posisi(S.t, a.durasi), S.t);
    } else if (S.id === "mint") {
      const c = { x: W * 0.25, y: H / 2 };
      kontrak(ctx, c.x, c.y, 170 * kk, 70 * kk, "Kontrak token", k);
      const tujuan = [0, 1, 2, 3].map((i) => ({ x: W * 0.75, y: H * (0.2 + i * 0.2) }));
      tujuan.forEach((p, i) => wallet(ctx, p.x, p.y, 20 * kk, `Penerima ${i + 1}`, k));
      const f = siklus(4);
      tujuan.forEach((p, i) => { for (let j = 0; j < 3; j++) { const t = f * 4 - i * 0.6 - j * 0.12; if (t > 0 && t < 1) koin(ctx, ...Object.values(gerak({ x: c.x + 85 * kk, y: c.y }, p, t, 30)), (9 - j * 2) * kk, WARNA.kuning, j ? null : "+"); } if (f * 4 - i * 0.6 >= 1) koin(ctx, p.x - 34 * kk, p.y, 8 * kk, WARNA.kuning, "+"); });
      S.pasok = 1000 + Math.floor(f * 4) * 250;
      tulis(ctx, `Pasokan total: ${fmt(S.pasok)} token`, c.x, c.y + 70 * kk, { ukuran: ukur, warna: WARNA.kuning, tebal: 700 });
      tulis(ctx, "dari alamat 0x000…0000", c.x, c.y - 55 * kk, { ukuran: Math.max(10, 11.5 * k) });
    } else if (S.id === "tawar") {
      const baris = [["ICO", "langsung ke kontrak proyek", null], ["IEO", "lewat exchange (dengan KYC)", "Exchange"], ["IDO", "lewat DEX atau launchpad", "DEX"]];
      baris.forEach(([nama, sub, perantara], i) => {
        const y = H * (0.2 + i * 0.3), a = { x: W * 0.12, y }, m = { x: W * 0.45, y }, b = { x: W * 0.8, y };
        wallet(ctx, a.x, a.y, 18 * kk, "Pembeli", k, WARNA.fiat);
        if (perantara) kotak(ctx, m.x - 50 * kk, y - 18 * kk, 100 * kk, 36 * kk, 8, "rgba(76,155,255,.12)", WARNA.kripto), tulis(ctx, perantara, m.x, y, { ukuran: ukur, tebal: 700, warna: WARNA.teks });
        kontrak(ctx, b.x, b.y, 130 * kk, 44 * kk, "Kontrak proyek", k);
        tulis(ctx, nama, W * 0.02, y - 28 * kk, { ukuran: Math.max(12, 15 * k), tebal: 800, rata: "left", warna: WARNA.teks });
        tulis(ctx, sub, W * 0.02 + 40 * kk, y - 28 * kk, { ukuran: Math.max(10, 11.5 * k), rata: "left" });
        const f = siklus(3.2 + i * 0.3);
        // dengan perantara, koin berhenti di tepi kotak perantara lalu keluar dari sisi seberangnya
        const ruas = (x0, x1, yy, u, lk) => {
          if (!perantara) return gerak({ x: x0, y: yy }, { x: x1, y: yy }, u, lk);
          const ma = m.x - 62 * kk, mb = m.x + 62 * kk, kiriKe = x1 > x0;
          const [p0, p1, q0, q1] = kiriKe ? [x0, ma, mb, x1] : [x0, mb, ma, x1];
          return u < 0.5 ? gerak({ x: p0, y: yy }, { x: p1, y: yy }, u * 2, lk / 2) : gerak({ x: q0, y: yy }, { x: q1, y: yy }, (u - 0.5) * 2, lk / 2);
        };
        if (f < 0.5) koin(ctx, ...Object.values(ruas(a.x + 30 * kk, b.x - 76 * kk, y, f * 2, 10)), 7 * kk, WARNA.fiat, "$");
        else koin(ctx, ...Object.values(ruas(b.x - 76 * kk, a.x + 30 * kk, y + 6, (f - 0.5) * 2, -10)), 7 * kk, WARNA.kuning, "T");
      });
    } else if (S.id === "airdrop") {
      const c = { x: W / 2, y: H * 0.18 };
      kontrak(ctx, c.x, c.y, 170 * kk, 50 * kk, "Kontrak airdrop", k);
      const r = acak(3), n = 18, f = siklus(4.5);
      for (let i = 0; i < n; i++) {
        const p = { x: W * (0.06 + (i / (n - 1)) * 0.88), y: H * (0.68 + (i % 3) * 0.1) };
        const klaim = i % 4 !== 3;
        bulatan(ctx, p.x, p.y, 9 * kk, "rgba(255,255,255,.05)", klaim ? WARNA.kripto : "rgba(255,255,255,.25)", 1.5);
        const t = f * 1.6 - i * 0.03 - r() * 0.2;
        if (klaim && t > 0 && t < 1) koin(ctx, ...Object.values(gerak({ x: c.x, y: c.y + 25 * kk }, p, t, -20)), 5 * kk, WARNA.kuning);
        if (klaim && t >= 1) koin(ctx, p.x, p.y, 5 * kk, WARNA.kuning);
      }
      tulis(ctx, "Alamat dalam snapshot; abu-abu belum mengklaim", W / 2, H * 0.97, { ukuran: Math.max(10, 11.5 * k) });
    } else if (S.id === "stake" || S.id === "slash") {
      const brankas = { x: W * 0.5, y: H * 0.45 };
      kotak(ctx, brankas.x - 120 * kk, brankas.y - 60 * kk, 240 * kk, 120 * kk, 14, "rgba(47,196,174,.10)", WARNA.fiat);
      tulis(ctx, "Kontrak staking", brankas.x, brankas.y - 36 * kk, { ukuran: ukur, tebal: 700, warna: WARNA.teks });
      const val = [{ x: W * 0.13, y: H * 0.22, n: "Validator A" }, { x: W * 0.13, y: H * 0.68, n: "Penitip (delegator)" }, { x: W * 0.87, y: H * 0.45, n: "Validator C" }];
      const jaminan = [3, 2, 3];
      if (S.id === "stake") {
        const f = siklus(5);
        val.forEach((v, i) => {
          wallet(ctx, v.x, v.y, 20 * kk, v.n, k);
          if (f < 0.35) koin(ctx, ...Object.values(gerak(v, brankas, f / 0.35, 20)), 8 * kk, WARNA.kripto);
          if (f > 0.5) for (let j = 0; j < 2; j++) { const t = (f - 0.5) / 0.4 - j * 0.25; if (t > 0 && t < 1) koin(ctx, ...Object.values(gerak(brankas, v, t, 20)), 6 * kk, WARNA.kuning, "+"); }
        });
        for (let i = 0; i < 8; i++) koin(ctx, brankas.x - 70 * kk + (i % 4) * 46 * kk, brankas.y + (i < 4 ? 4 : 32) * kk, 9 * kk, WARNA.kripto);
        tulis(ctx, f < 0.5 ? "Token dikunci sebagai jaminan" : "Imbalan staking dibagikan sebanding jaminan", brankas.x, H * 0.93, { ukuran: ukur, warna: f < 0.5 ? WARNA.teks2 : WARNA.kuning, tebal: 700 });
      } else {
        const f = siklus(6);
        val.forEach((v, i) => wallet(ctx, v.x, v.y, 20 * kk, v.n, k, i === 2 && f > 0.25 ? WARNA.merah : WARNA.kripto));
        const sisaC = f < 0.45 ? 3 : 2;
        for (let i = 0; i < 8; i++) { const milikC = i >= 5; if (milikC && i - 5 >= sisaC) continue; koin(ctx, brankas.x - 70 * kk + (i % 4) * 46 * kk, brankas.y + (i < 4 ? 4 : 32) * kk, 9 * kk, milikC ? WARNA.merah : WARNA.kripto); }
        if (f > 0.1 && f < 0.45) {
          // dua blok berbeda di ketinggian yang sama
          [0, 1].forEach((j) => kotak(ctx, val[2].x - 50 * kk + j * 54 * kk, val[2].y - 80 * kk, 44 * kk, 30 * kk, 6, "rgba(255,90,110,.15)", WARNA.merah));
          tulis(ctx, "Blok #100 versi A dan B", val[2].x, val[2].y - 98 * kk, { ukuran: Math.max(10, 11.5 * k), warna: WARNA.merah });
        }
        if (f >= 0.45) {
          const u = Math.min(1, (f - 0.45) / 0.3);
          const p = gerak({ x: brankas.x + 92 * kk, y: brankas.y + 32 * kk }, { x: brankas.x + 92 * kk, y: H * 0.98 }, u, 0);
          koin(ctx, p.x, p.y, 9 * kk, WARNA.merah);
          for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; partikel(ctx, { x: val[2].x + Math.cos(a) * u * 46, y: val[2].y + Math.sin(a) * u * 46 }, WARNA.merah, 1 - u, 3); }
        }
        tulis(ctx, f < 0.45 ? "Validator C menandatangani dua blok berbeda" : "Sebagian jaminan Validator C dipotong dan dikeluarkan", brankas.x, H * 0.93, { ukuran: ukur, warna: WARNA.merah, tebal: 700 });
      }
    } else if (S.id === "wrap") {
      const kiri = { x: W * 0.2, y: H * 0.5 }, kust = { x: W * 0.5, y: H * 0.5 }, kanan = { x: W * 0.8, y: H * 0.5 };
      kotak(ctx, 14, 30, W * 0.36, H - 60, 14, "rgba(245,197,66,.06)", "rgba(245,197,66,.4)");
      kotak(ctx, W * 0.64 - 14, 30, W * 0.36, H - 60, 14, "rgba(98,126,234,.07)", "rgba(98,126,234,.45)");
      tulis(ctx, "Chain Bitcoin", W * 0.18, 48, { ukuran: ukur, tebal: 700, warna: WARNA.kuning });
      tulis(ctx, "Chain Ethereum", W * 0.82, 48, { ukuran: ukur, tebal: 700, warna: WARNA.kripto });
      wallet(ctx, kiri.x, kiri.y, 22 * kk, "Wallet BTC", k, WARNA.kuning);
      kontrak(ctx, kust.x, kust.y, 120 * kk, 64 * kk, "Kustodian", k, WARNA.kuning);
      wallet(ctx, kanan.x, kanan.y, 22 * kk, "Wallet ETH", k, WARNA.kripto);
      const f = siklus(5);
      if (f < 0.4) koin(ctx, ...Object.values(gerak(kiri, { x: kust.x - 74 * kk, y: kust.y }, f / 0.4, 25)), 11 * kk, WARNA.kuning, "₿");
      else if (f < 0.55) { koin(ctx, kust.x, kust.y + 46 * kk, 10 * kk, WARNA.kuning, "₿"); tulis(ctx, "BTC dikunci", kust.x, kust.y + 70 * kk, { ukuran: Math.max(10, 11.5 * k) }); }
      else { koin(ctx, kust.x, kust.y + 46 * kk, 10 * kk, WARNA.kuning, "₿"); koin(ctx, ...Object.values(gerak({ x: kust.x + 74 * kk, y: kust.y }, { x: kanan.x - 36 * kk, y: kanan.y }, (f - 0.55) / 0.45, 25)), 11 * kk, WARNA.kripto, "W"); tulis(ctx, "WBTC dicetak 1:1", W * 0.65, H * 0.3, { ukuran: Math.max(10, 11.5 * k), warna: WARNA.kripto }); }
    } else if (S.id === "fork") {
      const f = siklus(6), n = 14, bw = Math.min(46 * kk, (W - 60) / (n + 1)), y0 = H * 0.5, pecah = 6;
      const tampak = Math.floor(f * (n + 2));
      for (let i = 0; i < Math.min(tampak, n); i++) {
        const x = 24 + i * (bw + 8);
        if (i < pecah) { kotak(ctx, x, y0 - bw / 2, bw, bw * 0.8, 6, "rgba(255,255,255,.08)", "rgba(255,255,255,.35)"); }
        else {
          kotak(ctx, x, y0 - bw * 1.6, bw, bw * 0.8, 6, "rgba(245,197,66,.14)", WARNA.kuning);
          kotak(ctx, x, y0 + bw * 0.6, bw, bw * 0.8, 6, "rgba(47,196,174,.14)", WARNA.fiat);
        }
      }
      const xp = 24 + pecah * (bw + 8) - 4;
      ctx.save(); ctx.setLineDash([4, 5]); ctx.strokeStyle = "rgba(255,255,255,.45)"; ctx.beginPath(); ctx.moveTo(xp, 40); ctx.lineTo(xp, H - 30); ctx.stroke(); ctx.restore();
      tulis(ctx, "Titik fork: aturan berubah", xp, 30, { ukuran: Math.max(10, 11.5 * k), warna: WARNA.teks });
      tulis(ctx, "Riwayat bersama", 24 + (pecah * (bw + 8)) / 2, y0 + bw * 0.9, { ukuran: Math.max(10, 11.5 * k) });
      if (tampak > pecah) { tulis(ctx, "Chain lama", xp + 12, y0 - bw * 2, { ukuran: ukur, rata: "left", warna: WARNA.kuning, tebal: 700 }); tulis(ctx, "Chain baru: saldo ikut tergandakan", xp + 12, y0 + bw * 1.75, { ukuran: ukur, rata: "left", warna: "#B5E07A", tebal: 700 }); }
    } else if (S.id === "burn") {
      const sumber = { x: W * 0.1, y: H * 0.42 }, api = { x: W * 0.36, y: H * 0.42 };
      wallet(ctx, sumber.x, sumber.y, 22 * kk, "Penerbit", k);
      kotak(ctx, api.x - 70 * kk, api.y - 34 * kk, 140 * kk, 68 * kk, 12, "rgba(255,90,110,.10)", WARNA.merah);
      tulis(ctx, "0x000…dEaD", api.x, api.y - 8 * kk, { ukuran: ukur, tebal: 700, warna: WARNA.merah });
      tulis(ctx, "tanpa kunci pribadi", api.x, api.y + 14 * kk, { ukuran: Math.max(10, 11 * k) });
      const f = siklus(3);
      koin(ctx, ...Object.values(gerak(sumber, { x: api.x - 56 * kk, y: api.y }, f, 26)), 9 * kk, WARNA.kuning, "T");
      for (let i = 0; i < 5; i++) partikel(ctx, { x: api.x + (i - 2) * 14 * kk, y: api.y - 40 * kk - ((S.t * 40 + i * 13) % 26) }, i % 2 ? WARNA.keluar : WARNA.merah, 0.7, 3);
      // grafik pasokan dan harga (permintaan dianggap tetap: nilai pasar konstan)
      const langkah = Math.floor(S.t / 3) % 9, nilaiPasar = 1000;
      const gx = W * 0.52, gw = W * 0.44, gy = H * 0.12, gh = H * 0.66;
      kotak(ctx, gx, gy, gw, gh, 10, "rgba(255,255,255,.03)", "rgba(255,255,255,.1)");
      tulis(ctx, "Bila permintaan tetap", gx + 12, gy + 16, { ukuran: Math.max(10, 12 * k), rata: "left", tebal: 700, warna: WARNA.teks });
      tulis(ctx, "harga ≈ nilai pasar ÷ pasokan", gx + gw - 12, gy + 16, { ukuran: Math.max(10, 11.5 * k), rata: "right" });
      const n = 9, bw = (gw - 40) / n, dasar = gy + gh - 22;
      let titik = [];
      for (let i = 0; i < n; i++) {
        const pasok = 1000 - i * 60, harga = nilaiPasar / pasok, tampak = i <= langkah;
        const tinggiB = (pasok / 1000) * (gh - 80);
        const x = gx + 20 + i * bw;
        kotak(ctx, x + 4, dasar - tinggiB, bw - 8, tinggiB, 4, tampak ? "rgba(76,155,255,.45)" : "rgba(255,255,255,.05)");
        const y = dasar - 20 - ((harga - 1) / 0.95) * (gh - 100);
        if (tampak) titik.push({ x: x + bw / 2, y, harga, pasok });
      }
      ctx.strokeStyle = WARNA.kuning; ctx.lineWidth = 2.5; ctx.beginPath();
      titik.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.stroke();
      titik.forEach((p) => bulatan(ctx, p.x, p.y, 4, WARNA.kuning));
      const akhir = titik.at(-1);
      if (akhir) tulis(ctx, `Rp${fmt(akhir.harga * 1000)}`, akhir.x, akhir.y - 14, { ukuran: Math.max(10, 12 * k), tebal: 700, warna: WARNA.kuning });
      tulis(ctx, "Batang: pasokan beredar", gx + 12, dasar + 12, { ukuran: Math.max(9, 10.5 * k), rata: "left", warna: "#8FC2FF" });
      tulis(ctx, "Garis: harga per token", gx + gw - 12, dasar + 12, { ukuran: Math.max(9, 10.5 * k), rata: "right", warna: WARNA.kuning });
      tulis(ctx, `Pasokan total: ${fmt(akhir ? akhir.pasok : 1000)} token`, W * 0.23, H * 0.8, { ukuran: ukur, tebal: 700, warna: WARNA.teks });
      tulis(ctx, "Harga nyata tetap bergantung pada permintaan", W * 0.23, H * 0.9, { ukuran: Math.max(10, 11.5 * k) });
    }
  }, { rasio: (w, p) => (p ? 0.46 : 0.46), tinggiMaya: 420, figura, lebarMin: 700 });
}

// ---------------------------------------------------------------------------
// 3. NFT

const LANGKAH_NFT = [
  { j: "Karya dibuat di luar blockchain", t: "Gambar, musik, atau tiket disimpan sebagai berkas di server atau jaringan penyimpanan seperti IPFS. Blockchain tidak menyimpan berkasnya karena terlalu mahal.", jejak: "Belum ada apa pun di chain.", pajak: "Belum ada transaksi." },
  { j: "Mint: token unik dicatat", t: "Kreator memanggil kontrak NFT. Kontrak mencatat token ID #42 milik alamat kreator dan menyimpan tautan (tokenURI) ke metadata yang menunjuk ke berkas karya.", jejak: "Transfer dari alamat nol ke kreator dengan token ID #42, lengkap dengan alamat kontraknya.", pajak: "Belum ada penghasilan; biaya gas mint menjadi bagian harga perolehan kreator." },
  { j: "Dijual di marketplace", t: "Pembeli membayar 1 ETH. Kontrak marketplace membagi pembayaran secara otomatis: sebagian besar ke penjual, sebagian kecil untuk biaya marketplace, dan royalti untuk kreator bila diatur. Token #42 berpindah ke pembeli.", jejak: "Dalam satu transaksi terlihat ETH masuk ke kontrak marketplace, terbagi ke tiga alamat, dan NFT #42 berpindah pemilik.", pajak: "Bagi kreator, hasil penjualan pertama adalah penghasilan. Nilai NFT sulit dibandingkan karena setiap token unik, sehingga transaksi pembanding sedikit." },
  { j: "Dijual kembali", t: "Pemilik baru menjual lagi dengan harga lebih tinggi. Kreator kembali menerima royalti dari setiap penjualan berikutnya, selama marketplace menghormati aturan royalti itu.", jejak: "Rantai kepemilikan #42 bisa ditelusuri dari mint sampai pemilik terakhir.", pajak: "Selisih harga jual dan harga perolehan adalah keuntungan penjual. Royalti adalah penghasilan kreator. Perhatikan juga kemungkinan wash trading, yaitu jual-beli antaralamat milik orang yang sama untuk menggelembungkan harga." },
  { j: "Yang sebenarnya dimiliki", t: "Pemilik NFT memiliki satu baris di kontrak: ownerOf(42) = alamatnya. Hak cipta atas karya tidak otomatis ikut berpindah, dan bila server penyimpan berkas mati, gambarnya bisa hilang meskipun tokennya tetap ada.", jejak: "Kepemilikan token tercatat permanen; berkas karya tidak.", pajak: "NFT dilaporkan sebagai harta. Penilaiannya bisa merujuk harga transaksi terakhir atau penilaian khusus." },
];

export function peragaNft(figura) {
  const isi = bingkai(figura, { judul: "NFT: token yang masing-masing unik" });
  const kanvas = el("canvas", { class: "peraga-kanvas", role: "img", "aria-label": "Animasi alur NFT dari mint sampai jual-beli" });
  const kartu = el("div", { class: "peraga-kartu-wadah", "aria-live": "polite" });
  const S = { i: 0, t: 0 };
  const pm = pemutar({ jumlah: LANGKAH_NFT.length, ubah: (i) => { S.i = i; S.t = 0; tulisK(); } });
  isi.append(el("div", { class: "peraga-badan" }, el("div", { class: "peraga-layar" }, kanvas), el("div", { class: "peraga-samping satu nft-samping" }, pm.akar, kartu)));
  pm.pasangKunci(figura);
  const tulisK = () => { const x = LANGKAH_NFT[S.i]; kartu.replaceChildren(el("div", { class: "pm-kartu" }, el("h4", {}, `${S.i + 1}. ${x.j}`), el("p", {}, x.t), el("dl", {}, el("dt", {}, "Jejak"), el("dd", {}, x.jejak), el("dt", {}, "Pajak"), el("dd", {}, x.pajak)))); };
  tulisK();
  panggung(kanvas, (s, dt) => {
    const { ctx, W, H, k } = s;
    S.t += kurangi() ? 1 : dt;
    if (!kurangi() && pm.S.jalan && S.t > 6.5 / pm.S.cepat) pm.maju();
    ctx.clearRect(0, 0, W, H);
    const kk = Math.max(0.75, k), ukur = Math.max(11, 14 * k);
    const f = Math.min(1, S.t / 2.2);
    const berkas = { x: W * 0.14, y: H * 0.3 }, kon = { x: W * 0.5, y: H * 0.3 };
    const kreator = { x: W * 0.14, y: H * 0.75 }, pembeli = { x: W * 0.86, y: H * 0.75 }, pasar = { x: W * 0.5, y: H * 0.75 };
    // berkas karya
    const r0 = 36 * kk;
    kotak(ctx, berkas.x - r0, berkas.y - r0, r0 * 2, r0 * 2, 10, "rgba(208,138,203,.15)", WARNA.ungu);
    for (let i = 0; i < 3; i++) bulatan(ctx, berkas.x - r0 * 0.4 + i * r0 * 0.4, berkas.y - r0 * 0.1 + (i % 2) * 8, 8 * kk, [WARNA.merah, "#F5C542", "#2FC4AE"][i]);
    tulis(ctx, "karya.png (IPFS)", berkas.x, berkas.y + r0 + 14, { ukuran: Math.max(10, 11.5 * k * 1.2) });
    wallet(ctx, kreator.x, kreator.y, 22 * kk, "Kreator", k * 1.2, WARNA.ungu);
    if (S.i >= 1) {
      kotak(ctx, kon.x - 160 * kk, kon.y - 50 * kk, 320 * kk, 100 * kk, 12, "rgba(76,155,255,.10)", WARNA.kripto);
      tulis(ctx, "Kontrak NFT", kon.x, kon.y - 30 * kk, { ukuran: ukur, tebal: 700, warna: WARNA.teks });
      const pemilik = S.i >= 3 ? "Pembeli 2" : S.i >= 2 && (S.i > 2 || f > 0.75) ? "Pembeli" : "Kreator";
      tulis(ctx, `ownerOf(#42) = ${pemilik}`, kon.x, kon.y - 4 * kk, { ukuran: Math.max(10, 12 * k * 1.2), warna: WARNA.kuning });
      tulis(ctx, "tokenURI(#42) → metadata → karya.png", kon.x, kon.y + 20 * kk, { ukuran: Math.max(10, 11 * k * 1.2) });
      ctx.save(); ctx.setLineDash([4, 5]); ctx.strokeStyle = "rgba(208,138,203,.6)"; ctx.beginPath(); ctx.moveTo(kon.x - 160 * kk, kon.y + 20 * kk); ctx.lineTo(berkas.x + r0, berkas.y); ctx.stroke(); ctx.restore();
      if (S.i === 1) { const p = gerak(kreator, { x: kon.x - 60 * kk, y: kon.y + 50 * kk }, f, 20); kotak(ctx, p.x - 16, p.y - 12, 32, 24, 6, WARNA.ungu); tulis(ctx, "#42", p.x, p.y, { ukuran: 11, tebal: 800, warna: "#0B1B2E" }); }
    }
    if (S.i >= 2) {
      kontrak(ctx, pasar.x, pasar.y, 170 * kk, 54 * kk, "Marketplace", k * 1.2, WARNA.kripto);
      wallet(ctx, pembeli.x, pembeli.y, 22 * kk, S.i >= 3 ? "Pembeli 2" : "Pembeli", k * 1.2, WARNA.fiat);
      const t = f;
      if (t < 0.45) koin(ctx, ...Object.values(gerak(pembeli, { x: pasar.x + 85 * kk, y: pasar.y }, t / 0.45, 20)), 11 * kk, WARNA.fiat, "Ξ");
      else {
        const u = Math.min(1, (t - 0.45) / 0.45);
        const tujuan = [[S.i >= 3 ? { x: W * 0.86, y: H * 0.45 } : kreator, S.i >= 3 ? "Penjual" : "Penjual (kreator)", 0.9], [{ x: pasar.x, y: H * 0.97 }, "Biaya marketplace", 0.025], [kreator, "Royalti", 0.075]];
        tujuan.forEach(([p, n, porsi], i) => { if (S.i === 2 && i === 2) return; koin(ctx, ...Object.values(gerak({ x: pasar.x, y: pasar.y }, p, u, 20 - i * 10)), Math.max(4, 11 * kk * Math.sqrt(porsi)), WARNA.fiat); });
        if (u > 0.95) tulis(ctx, S.i >= 3 ? "Royalti ke kreator di setiap penjualan ulang" : "Pembayaran dibagi otomatis oleh kontrak", pasar.x, pasar.y - 46 * kk, { ukuran: ukur, warna: WARNA.kuning, tebal: 700 });
      }
    }
    if (S.i >= 2) {
      // lencana #42 mengikuti pemiliknya
      const pindah = S.i === 2 ? Math.max(0, Math.min(1, (f - 0.55) / 0.35)) : 1;
      const p = S.i === 2 ? gerak({ x: kreator.x, y: kreator.y - 38 * kk }, { x: pembeli.x, y: pembeli.y - 38 * kk }, pindah, 40) : { x: pembeli.x, y: pembeli.y - 38 * kk };
      kotak(ctx, p.x - 18, p.y - 12, 36, 24, 6, WARNA.ungu); tulis(ctx, "#42", p.x, p.y, { ukuran: 11, tebal: 800, warna: "#0B1B2E" });
    } else if (S.i === 1 && f >= 1) { kotak(ctx, kreator.x - 18, kreator.y - 50 * kk, 36, 24, 6, WARNA.ungu); tulis(ctx, "#42", kreator.x, kreator.y - 38 * kk, { ukuran: 11, tebal: 800, warna: "#0B1B2E" }); }
    if (S.i === 4) {
      kotak(ctx, W * 0.05, H * 0.05, W * 0.9, H * 0.9, 16, null, "rgba(245,197,66,.6)");
      tulis(ctx, "Yang dimiliki: satu baris di kontrak, bukan berkas gambarnya", W / 2, H * 0.1, { ukuran: ukur, tebal: 700, warna: WARNA.kuning });
    }
  }, { rasio: (w, p) => (p ? 0.5 : 0.48), tinggiMaya: 420, figura, lebarMin: 640 });
}
