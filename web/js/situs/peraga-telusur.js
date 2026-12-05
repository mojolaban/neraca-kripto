// Peraga penelusuran: kripto dan dark web (web gelap), serta teknik deanonimisasi untuk
// keperluan hukum dan perpajakan. Animasi digambar dengan sketsa.js; teks memakai istilah
// "indikasi" dan tingkat keyakinan, karena atribusi on-chain selalu bersifat probabilistik.
import { el } from "./umum.js";
import { WARNA, panggung, bingkai, pemutar, kartuLangkah } from "./peraga-mesin.js";
import { gambarSketsa, posisi } from "./sketsa.js";

/** Peraga langkah demi langkah: setiap langkah satu adegan sketsa beserta kartu penjelasan. */
function peragaLangkah(figura, { judul, aria, langkah, durasi = 7.5 }) {
  const isi = bingkai(figura, { judul });
  const kanvas = el("canvas", { class: "peraga-kanvas", role: "img", "aria-label": aria });
  const kartu = el("div", { class: "peraga-kartu-wadah", "aria-live": "polite" });
  const S = { i: 0, t: 0 };
  const tulisK = () => {
    const x = langkah[S.i];
    kartu.replaceChildren(kartuLangkah({ judul: `${S.i + 1}. ${x.j}`, teks: x.t, jejak: x.jejak, pajak: x.pajak, tambahan: x.tambahan }));
  };
  const pm = pemutar({ jumlah: langkah.length, ubah: (i) => { S.i = i; S.t = 0; tulisK(); } });
  isi.append(el("div", { class: "peraga-badan" }, el("div", { class: "peraga-layar" }, kanvas), el("div", { class: "peraga-samping satu nft-samping" }, pm.akar, kartu)));
  pm.pasangKunci(figura);
  tulisK();
  panggung(kanvas, (s, dt) => {
    const { ctx, W, H, k } = s;
    S.t += dt;
    const a = langkah[S.i].adegan;
    const d = a.durasi || durasi;
    if (pm.S.jalan && S.t > d / pm.S.cepat) pm.maju();
    ctx.clearRect(0, 0, W, H);
    gambarSketsa(ctx, W, H, k, a, Math.min(0.999, posisi(S.t, d)), S.t);
  }, { rasio: (w, p) => (p ? 0.5 : w < 700 ? 0.8 : 0.62), tinggiMaya: 520, figura, lebarMin: 600 });
}

// ---------------------------------------------------------------------------
// 1. Lapisan web: permukaan, dalam, gelap

const LAPISAN = [
  { id: "permukaan", n: "Web permukaan (surface web)", porsi: "Diindeks mesin pencari", t: "Situs yang bisa ditemukan lewat Google: berita, toko daring, situs exchange berizin.", contoh: "Situs exchange, media, marketplace" },
  { id: "dalam", n: "Web dalam (deep web)", porsi: "Butuh login atau tidak diindeks", t: "Bagian terbesar internet. Isinya sah dan sehari-hari, hanya tertutup bagi mesin pencari: surel, internet banking, dasbor akun exchange, sistem DJP.", contoh: "Akun exchange, Coretax, surel" },
  { id: "gelap", n: "Web gelap (dark web)", porsi: "Butuh perangkat lunak khusus", t: "Jaringan yang sengaja dirancang menyembunyikan lokasi server dan pengunjungnya, misalnya situs .onion di jaringan Tor. Teknologinya sah dan dipakai jurnalis serta pembela HAM, tetapi juga menjadi rumah pasar gelap daring.", contoh: "Situs .onion, forum tertutup, pasar gelap daring" },
];

export function lapisanWeb(wadah) {
  let aktif = "gelap";
  const ket = el("div", { class: "lw-ket", "aria-live": "polite" });
  const tumpuk = el("div", { class: "lw-tumpuk", role: "tablist", "aria-label": "Lapisan web" });
  const gambar = () => {
    const lapis = LAPISAN.map((x, i) => el("button", { type: "button", role: "tab", class: `lw-lapis ${x.id}`, style: `--i:${i}`, "aria-selected": String(x.id === aktif), onclick: () => { aktif = x.id; gambar(); } },
      el("b", {}, x.n), el("small", {}, x.porsi)));
    tumpuk.replaceChildren(lapis[0], el("span", { class: "lw-air", "aria-hidden": "true" }, "batas yang terlihat mesin pencari"), ...lapis.slice(1));
    const x = LAPISAN.find((l) => l.id === aktif);
    ket.replaceChildren(el("b", {}, x.n), el("p", {}, x.t), el("p", { class: "lw-contoh" }, el("span", {}, "Contoh"), x.contoh));
  };
  gambar();
  wadah.replaceChildren(el("div", { class: "lw-kisi" }, el("div", { class: "lw-gunung" }, tumpuk), ket));
}

// ---------------------------------------------------------------------------
// 2. Alur kripto di pasar gelap daring, dan titik-titik yang masih bisa diamati

const DW = {
  orang: { x: 0.08, y: 0.5, jenis: "orang", label: "Pembeli", warna: WARNA.kuning },
  ex: { x: 0.27, y: 0.2, jenis: "server", label: "Exchange berizin", sub: "KYC: identitas tercatat", w: 0.2, warna: WARNA.fiat },
  wp: { x: 0.27, y: 0.78, jenis: "wallet", label: "Wallet pribadi", warna: WARNA.kripto },
  mix: { x: 0.5, y: 0.78, jenis: "awan", label: "Pengaburan", sub: "mixer, swap ke Monero", w: 0.2, warna: WARNA.ungu },
  esc: { x: 0.6, y: 0.3, jenis: "gembok", label: "Escrow pasar", sub: "dana ditahan", w: 0.16, warna: WARNA.merah },
  ven: { x: 0.88, y: 0.3, jenis: "orang", label: "Penjual", warna: WARNA.keluar },
  p2p: { x: 0.88, y: 0.78, jenis: "server", label: "Cash-out", sub: "P2P atau exchange", w: 0.18, warna: WARNA.fiat },
};
const zonaGelap = { x: 0.48, y: 0.06, w: 0.5, h: 0.48, label: "Web gelap (.onion lewat Tor)", warna: WARNA.merah, putus: true };

const LANGKAH_DW = [
  { j: "Masuk ke web gelap", t: "Pengunjung membuka situs .onion lewat Tor Browser. Lalu lintasnya dibungkus berlapis dan dipantulkan lewat tiga relai, sehingga server tidak tahu alamat IP pengunjung dan penyedia internet tidak tahu situs yang dibuka. Yang disembunyikan adalah jalur komunikasinya, bukan uangnya.",
    jejak: "Tidak ada jejak on-chain. Penyedia internet hanya melihat koneksi ke jaringan Tor.", pajak: "Belum ada transaksi.",
    adegan: { durasi: 7, zona: [zonaGelap], simpul: { orang: DW.orang, r1: { x: 0.3, y: 0.3, jenis: "server", label: "Relai 1", w: 0.12, warna: WARNA.teks2 }, r2: { x: 0.45, y: 0.62, jenis: "server", label: "Relai 2", w: 0.12, warna: WARNA.teks2 }, r3: { x: 0.6, y: 0.22, jenis: "server", label: "Relai 3", w: 0.12, warna: WARNA.teks2 }, situs: { x: 0.86, y: 0.3, jenis: "dokumen", label: "Situs .onion", sub: "lokasi server tersembunyi", w: 0.2, warna: WARNA.merah } },
      gerak: [{ dari: "orang", ke: "r1", t: [0.05, 0.25], bentuk: "paket", warna: WARNA.ungu, label: "tiga lapis sandi" }, { dari: "r1", ke: "r2", t: [0.25, 0.45], bentuk: "paket", warna: WARNA.ungu }, { dari: "r2", ke: "r3", t: [0.45, 0.65], bentuk: "paket", warna: WARNA.ungu }, { dari: "r3", ke: "situs", t: [0.65, 0.85], bentuk: "paket", warna: WARNA.ungu }],
      fase: [[0, "Setiap relai hanya tahu relai sebelum dan sesudahnya"], [0.65, "Situs tidak tahu siapa pengunjungnya; pengunjung tidak tahu lokasi servernya"]] } },
  { j: "Membeli kripto di exchange", t: "Pasar gelap tidak menerima rupiah. Pembeli lebih dulu membeli kripto, sering di exchange berizin yang mewajibkan KYC. Di sinilah identitas pertama kali terikat pada dana.",
    jejak: "Transaksi rupiah di bank dan data KYC di exchange; penarikan dari hot wallet exchange tercatat on-chain.", pajak: "Pembelian biasa; tidak ada yang tampak janggal pada tahap ini.",
    adegan: { durasi: 7, zona: [zonaGelap], simpul: { orang: DW.orang, ex: { ...DW.ex, sorot: [0.1, 0.5] }, wp: { ...DW.wp, nilai: [[0, "0"], [0.75, "0,01 BTC"]] } },
      gerak: [{ dari: "orang", ke: "ex", t: [0.05, 0.3], teks: "Rp", warna: WARNA.fiat, label: "transfer bank" }, { dari: "ex", ke: "wp", t: [0.4, 0.75], teks: "₿", warna: WARNA.kuning, label: "tarik ke wallet sendiri" }],
      fase: [[0, "Identitas tercatat di bank dan exchange"], [0.4, "Penarikan ke wallet pribadi tercatat on-chain"]] } },
  { j: "Mengaburkan jejak", t: "Sebagian pembeli melewatkan dana lewat mixer, CoinJoin, atau menukarnya ke Monero supaya tautan dengan exchange putus. Pasar gelap sendiri makin banyak meminta Monero. Pengaburan tidak menghapus jejak: ia memindahkan pertanyaannya ke titik masuk dan keluar.",
    jejak: "Interaksi dengan mixer atau layanan swap terlihat dan umumnya diberi label risiko tinggi oleh analis.", pajak: "Pola ini menjadi sinyal risiko dalam profil wajib pajak, bukan bukti pelanggaran.",
    adegan: { durasi: 7, zona: [zonaGelap], simpul: { wp: DW.wp, mix: { ...DW.mix, sorot: [0.2, 0.7] }, w2: { x: 0.75, y: 0.78, jenis: "wallet", label: "Alamat baru", warna: WARNA.ungu, muncul: 0.55 } },
      gerak: [{ dari: "wp", ke: "mix", t: [0.05, 0.35], teks: "₿", warna: WARNA.kuning, n: 2 }, { dari: "mix", ke: "w2", t: [0.55, 0.85], teks: "ɱ", warna: WARNA.ungu, label: "keluar sebagai Monero" }],
      fase: [[0, "Masuk ke layanan pengaburan: masih terlihat"], [0.55, "Keluar ke alamat baru: tautannya diputus secara statistik"]] } },
  { j: "Membayar ke escrow pasar", t: "Pembayaran tidak langsung ke penjual, tetapi ke escrow yang dikuasai pasar. Dana ditahan sampai pembeli mengonfirmasi barang diterima; pasar memungut komisi. Beberapa pasar memakai multisig 2 dari 3 antara pembeli, penjual, dan pasar.",
    jejak: "Alamat escrow pasar menerima ribuan pembayaran kecil dari banyak pengirim. Pola ini membuat dompet pasar dapat dikenali dan diberi label.", pajak: "Penghasilan pasar dan penjual dari kegiatan ilegal tetap objek pajak, di samping tindak pidananya.",
    adegan: { durasi: 7, zona: [zonaGelap], simpul: { w2: { x: 0.27, y: 0.78, jenis: "wallet", label: "Wallet pembeli", warna: WARNA.ungu }, esc: { ...DW.esc, nilai: [[0, "0"], [0.5, "ditahan"]], sorot: [0.5, 0.95] }, b1: { x: 0.1, y: 0.25, jenis: "wallet", label: "Pembeli lain", warna: WARNA.teks2 }, b2: { x: 0.1, y: 0.55, jenis: "wallet", label: "Pembeli lain", warna: WARNA.teks2 } },
      gerak: [{ dari: "w2", ke: "esc", t: [0.1, 0.45], teks: "ɱ", warna: WARNA.ungu, label: "bayar pesanan" }, { dari: "b1", ke: "esc", t: [0.2, 0.5], teks: "₿", warna: WARNA.kuning }, { dari: "b2", ke: "esc", t: [0.3, 0.6], teks: "₿", warna: WARNA.kuning }],
      fase: [[0, "Banyak pembayaran kecil mengalir ke satu escrow"], [0.5, "Dana ditahan sampai barang diterima"]] } },
  { j: "Escrow dilepas ke penjual", t: "Setelah konfirmasi, escrow mengirim dana ke penjual dikurangi komisi pasar. Penjual mengumpulkan pembayaran dari banyak pesanan dalam beberapa alamat.",
    jejak: "Transfer dari escrow ke alamat penjual, sering dalam jumlah yang dapat dicocokkan dengan pesanan.", pajak: "Komisi pasar adalah penghasilan pengelola; hasil penjualan adalah penghasilan penjual.",
    adegan: { durasi: 7, zona: [zonaGelap], simpul: { esc: DW.esc, ven: { ...DW.ven, nilai: [[0, "0"], [0.6, "pembayaran terkumpul"]] }, kom: { x: 0.74, y: 0.12, jenis: "label", label: "komisi pasar", w: 0.14, warna: WARNA.merah, muncul: 0.4 } },
      gerak: [{ dari: "esc", ke: "ven", t: [0.15, 0.6], teks: "ɱ", warna: WARNA.ungu, n: 3 }],
      fase: [[0, "Escrow melepas dana setelah konfirmasi, dikurangi komisi"]] } },
  { j: "Cash-out: titik paling rawan", t: "Penjual dan pengelola akhirnya butuh rupiah, dolar, atau barang. Mereka menukar lewat P2P, pedagang OTC, atau exchange, kadang lewat banyak perantara. Setiap penukaran ke uang resmi kembali menyentuh sistem yang mengenal identitas.",
    jejak: "Setoran ke exchange atau ke penjual P2P yang berpasangan dengan transfer bank. Inilah titik yang paling sering membuka identitas.", pajak: "Dana masuk ke rekening tanpa sumber penghasilan yang wajar menjadi indikasi untuk pemeriksaan dan analisis PPATK.",
    adegan: { durasi: 7, zona: [zonaGelap], simpul: { ven: DW.ven, p2p: { ...DW.p2p, sorot: [0.45, 0.95] }, bank: { x: 0.55, y: 0.85, jenis: "server", label: "Rekening bank", sub: "identitas terdaftar", w: 0.18, warna: WARNA.kuning, muncul: 0.5 } },
      gerak: [{ dari: "ven", ke: "p2p", t: [0.05, 0.4], teks: "₿", warna: WARNA.kuning, label: "jual kripto" }, { dari: "p2p", ke: "bank", t: [0.5, 0.85], teks: "Rp", warna: WARNA.fiat, label: "rupiah masuk" }],
      fase: [[0, "Kripto dijual lewat P2P atau exchange"], [0.5, "Rupiah masuk ke rekening yang identitasnya dikenal"]] } },
  { j: "Penindakan dan penelusuran", t: "Penegak hukum menyita server pasar, membongkar basis data pesanan, lalu mencocokkan alamat di dalamnya dengan data on-chain. Analis menelusuri arus dari escrow sampai exchange, lalu meminta data KYC lewat jalur hukum. Satu pasar yang ditutup biasanya diikuti pasar baru, tetapi jejak transaksi lamanya tetap ada di blockchain.",
    jejak: "Basis data pasar yang disita ditambah riwayat on-chain yang permanen.", pajak: "Hasil penelusuran dapat menjadi dasar penghitungan penghasilan dan aset yang belum dilaporkan, selain proses pidananya.",
    adegan: { durasi: 8, zona: [zonaGelap], simpul: { aph: { x: 0.1, y: 0.25, jenis: "orang", label: "Penegak hukum", warna: WARNA.fiat }, esc: { ...DW.esc, nilai: [[0, "beroperasi"], [0.25, "disita"]], warna: "#8FA3BC" }, db: { x: 0.36, y: 0.6, jenis: "db", label: "Basis data pesanan", w: 0.2, muncul: 0.3, warna: WARNA.kuning }, an: { x: 0.65, y: 0.78, jenis: "server", label: "Analisis on-chain", sub: "dari escrow ke exchange", w: 0.22, muncul: 0.5, warna: WARNA.kripto }, ex: { x: 0.9, y: 0.78, jenis: "server", label: "Exchange", sub: "data KYC", w: 0.14, warna: WARNA.fiat, muncul: 0.7 } },
      gerak: [{ dari: "aph", ke: "esc", t: [0.05, 0.25], bentuk: "paket", warna: WARNA.fiat, label: "sita server" }, { dari: "esc", ke: "db", t: [0.3, 0.45], bentuk: "paket", warna: WARNA.kuning }, { dari: "db", ke: "an", t: [0.5, 0.65], bentuk: "paket", warna: WARNA.kripto }, { dari: "an", ke: "ex", t: [0.72, 0.88], bentuk: "paket", warna: WARNA.fiat, label: "permintaan resmi" }],
      fase: [[0, "Server pasar disita"], [0.3, "Alamat di basis data dicocokkan dengan blockchain"], [0.7, "Ujung penelusuran: data KYC di exchange"]] } },
];

export function peragaDarkweb(figura) {
  peragaLangkah(figura, { judul: "Kripto di pasar gelap daring", aria: "Animasi alur kripto di pasar gelap daring: akses lewat Tor, pembelian di exchange, pengaburan, escrow, cash-out, dan penindakan", langkah: LANGKAH_DW });
}

// ---------------------------------------------------------------------------
// 3. Studi kasus deanonimisasi

const LANGKAH_DE = [
  { j: "Titik awal: satu alamat", t: "Penelusuran dimulai dari satu alamat, misalnya alamat penerima pembayaran yang dicantumkan di media sosial, alamat dalam basis data pasar yang disita, atau alamat yang disebut wajib pajak dalam SPT.",
    jejak: "Riwayat lengkap alamat itu sejak transaksi pertama.", pajak: "Alamat yang diakui wajib pajak sendiri adalah titik awal yang paling kuat.", tambahan: [["Keyakinan", "Tinggi bila sumber alamatnya dapat diverifikasi"]],
    adegan: { durasi: 6, simpul: { a: { x: 0.5, y: 0.45, jenis: "wallet", label: "bc1q…7f3k", sub: "pemilik belum diketahui", warna: WARNA.kuning, r: 30, sorot: [0, 1] }, s1: { x: 0.15, y: 0.18, jenis: "dokumen", label: "Unggahan media sosial", w: 0.24, warna: WARNA.teks2 }, s2: { x: 0.15, y: 0.78, jenis: "dokumen", label: "Data sitaan", w: 0.2, warna: WARNA.teks2 }, s3: { x: 0.85, y: 0.45, jenis: "dokumen", label: "Daftar harta SPT", w: 0.22, warna: WARNA.teks2 } },
      garis: [["s1", "a", { putus: true }], ["s2", "a", { putus: true }], ["s3", "a", { putus: true }]], fase: [[0, "Satu alamat bisa datang dari banyak sumber"]] } },
  { j: "Mengelompokkan alamat (clustering)", t: "Pada Bitcoin, semua input dalam satu transaksi hampir pasti dikendalikan pemilik yang sama karena harus ditandatangani bersama (heuristik common-input-ownership). Alamat kembalian dikenali dari pola: jumlah yang tidak bulat, jenis skrip yang sama dengan input, atau alamat yang baru pertama kali muncul. Satu alamat berkembang menjadi kluster puluhan alamat.",
    jejak: "Transaksi multi-input dan keluaran kembalian.", pajak: "Kluster memperlihatkan harta yang mungkin tersebar di banyak alamat.", tambahan: [["Keyakinan", "Tinggi untuk input bersama, kecuali CoinJoin; sedang untuk deteksi kembalian"]],
    adegan: { durasi: 8, simpul: { a: { x: 0.5, y: 0.45, jenis: "wallet", label: "Alamat awal", warna: WARNA.kuning, r: 26 }, b: { x: 0.25, y: 0.22, jenis: "wallet", label: "input bersama", warna: WARNA.kuning, muncul: 0.15 }, c: { x: 0.25, y: 0.7, jenis: "wallet", label: "input bersama", warna: WARNA.kuning, muncul: 0.3 }, d: { x: 0.75, y: 0.22, jenis: "wallet", label: "kembalian", warna: WARNA.kuning, muncul: 0.45 }, e: { x: 0.75, y: 0.7, jenis: "wallet", label: "kembalian", warna: WARNA.kuning, muncul: 0.6 }, kl: { x: 0.5, y: 0.9, jenis: "label", label: "Kluster: 5 alamat, satu pemilik (indikasi)", w: 0.46, warna: WARNA.kuning, muncul: 0.75 } },
      garis: [["a", "b", { muncul: 0.15, warna: WARNA.kuning }], ["a", "c", { muncul: 0.3, warna: WARNA.kuning }], ["a", "d", { muncul: 0.45, warna: WARNA.kuning }], ["a", "e", { muncul: 0.6, warna: WARNA.kuning }]],
      fase: [[0, "Input yang ditandatangani bersama digabung"], [0.45, "Keluaran kembalian ditambahkan"], [0.75, "Hasilnya kluster alamat dengan satu pemilik"]] } },
  { j: "Mengikuti arus sampai exchange", t: "Arus kluster diikuti hop demi hop. Pola peel chain (satu saldo besar dikupas sedikit demi sedikit) dan transfer ke alamat berlabel akhirnya sampai ke deposit address sebuah exchange. Pada chain berbasis akun, deposit address dikenali karena selalu menyapu saldonya ke hot wallet exchange yang sama.",
    jejak: "Transfer ke deposit address, lalu sapuan ke hot wallet exchange yang berlabel.", pajak: "Exchange tujuan menentukan jalur permintaan data: dalam negeri lewat OJK dan PPMSE, luar negeri lewat pertukaran informasi.", tambahan: [["Keyakinan", "Tinggi bila hot wallet berlabel dan sapuan berulang"]],
    adegan: { durasi: 8, simpul: { k: { x: 0.1, y: 0.45, jenis: "wallet", label: "Kluster", warna: WARNA.kuning }, h1: { x: 0.3, y: 0.3, jenis: "wallet", label: "hop 1", warna: WARNA.teks2 }, h2: { x: 0.48, y: 0.55, jenis: "wallet", label: "hop 2", warna: WARNA.teks2 }, dep: { x: 0.66, y: 0.3, jenis: "wallet", label: "Deposit address", warna: WARNA.fiat, sorot: [0.55, 0.8] }, hot: { x: 0.88, y: 0.55, jenis: "server", label: "Hot wallet", sub: "Exchange X (berlabel)", w: 0.18, warna: WARNA.fiat } },
      gerak: [{ dari: "k", ke: "h1", t: [0.03, 0.2], teks: "₿", warna: WARNA.kuning }, { dari: "h1", ke: "h2", t: [0.2, 0.38], teks: "₿", warna: WARNA.kuning }, { dari: "h2", ke: "dep", t: [0.38, 0.56], teks: "₿", warna: WARNA.kuning }, { dari: "dep", ke: "hot", t: [0.6, 0.8], teks: "₿", warna: WARNA.fiat, label: "sapuan" }],
      fase: [[0, "Arus diikuti dari hop ke hop"], [0.6, "Deposit address menyapu saldo ke hot wallet exchange"]] } },
  { j: "Permintaan data resmi", t: "Analisis on-chain berhenti di exchange; nama pemilik akun ada di basis data KYC exchange. Data itu diminta lewat jalur hukum: bagi DJP, kewenangan meminta data pihak ketiga (Pasal 35A UU KUP) dan akses informasi keuangan (UU 9/2017); bagi penegak hukum, prosedur hukum acara dan kerja sama PPATK. Untuk exchange luar negeri, jalurnya pertukaran informasi, termasuk CARF.",
    jejak: "Data KYC, riwayat deposit dan penarikan, rekening bank tujuan, dan alamat IP login.", pajak: "Data pihak ketiga menghubungkan alamat dengan NIK atau NPWP.", tambahan: [["Keyakinan", "Tinggi; identitas sudah diverifikasi exchange"]],
    adegan: { durasi: 7, simpul: { djp: { x: 0.15, y: 0.45, jenis: "orang", label: "DJP atau penegak hukum", warna: WARNA.fiat }, sur: { x: 0.42, y: 0.25, jenis: "dokumen", label: "Permintaan resmi", sub: "dasar hukum dicantumkan", w: 0.24, warna: WARNA.kuning }, ex: { x: 0.78, y: 0.45, jenis: "db", label: "Basis data exchange X", sub: "KYC dan riwayat akun", w: 0.26, warna: WARNA.fiat, sorot: [0.4, 0.7] }, id: { x: 0.42, y: 0.75, jenis: "label", label: "Akun atas nama: Wajib Pajak A", w: 0.34, warna: WARNA.kuning, muncul: 0.72 } },
      gerak: [{ dari: "djp", ke: "ex", t: [0.05, 0.38], bentuk: "paket", warna: WARNA.kuning, label: "permintaan data" }, { dari: "ex", ke: "djp", t: [0.45, 0.7], bentuk: "paket", warna: WARNA.fiat, lengkung: -40, label: "data KYC" }],
      fase: [[0, "Permintaan dikirim dengan dasar hukum yang jelas"], [0.45, "Exchange memberikan data akun pemilik deposit address"]] } },
  { j: "Memadankan dengan data pajak", t: "Identitas dari exchange dipadankan dengan data perpajakan: SPT, daftar harta, penghasilan, dan data perbankan. Selisih antara harta kripto yang terlihat dan yang dilaporkan menjadi indikasi untuk ditindaklanjuti melalui imbauan, permintaan penjelasan, atau pemeriksaan.",
    jejak: "Saldo dan arus kluster per tanggal, dibandingkan dengan SPT.", pajak: "Selisih adalah indikasi, bukan ketetapan. Wajib pajak berhak memberi penjelasan dan bukti.", tambahan: [["Keyakinan", "Bergantung pada keyakinan setiap mata rantai; yang terlemah menentukan"]],
    adegan: { durasi: 7, simpul: { kl: { x: 0.18, y: 0.4, jenis: "dokumen", label: "Harta on-chain", sub: "kluster per 31 Desember", w: 0.24, warna: WARNA.kuning }, spt: { x: 0.82, y: 0.4, jenis: "dokumen", label: "Harta dalam SPT", sub: "dilaporkan wajib pajak", w: 0.24, warna: WARNA.fiat }, bd: { x: 0.5, y: 0.4, jenis: "kontrak", label: "Pemadanan", w: 0.16, warna: WARNA.ungu, sorot: [0.3, 0.6] }, hasil: { x: 0.5, y: 0.78, jenis: "label", label: "Selisih: indikasi untuk ditindaklanjuti", w: 0.46, warna: WARNA.keluar, muncul: 0.6 } },
      gerak: [{ dari: "kl", ke: "bd", t: [0.05, 0.3], bentuk: "paket", warna: WARNA.kuning }, { dari: "spt", ke: "bd", t: [0.05, 0.3], bentuk: "paket", warna: WARNA.fiat }],
      fase: [[0, "Dua sumber dibandingkan per tanggal yang sama"], [0.6, "Selisih menjadi indikasi, bukan kesimpulan"]] } },
];

export function peragaDeanonim(figura) {
  peragaLangkah(figura, { judul: "Studi kasus: dari alamat ke wajib pajak", aria: "Animasi deanonimisasi: alamat awal, clustering, penelusuran ke exchange, permintaan data resmi, dan pemadanan dengan SPT", langkah: LANGKAH_DE });
}

// ---------------------------------------------------------------------------
// 4. Katalog teknik deanonimisasi

const KELOMPOK_TEKNIK = { onchain: "Analisis on-chain", silang: "Pencocokan lintas data", data: "Data pihak ketiga", perangkat: "Jaringan dan perangkat", privasi: "Menghadapi alat privasi" };
const TEKNIK = [
  { k: "onchain", n: "Input bersama (common-input-ownership)", t: "Semua input dalam satu transaksi Bitcoin dianggap milik satu pihak karena harus ditandatangani bersama.", kuat: "tinggi", batas: "Gugur pada CoinJoin dan PayJoin, yang sengaja menggabungkan input banyak orang.", hukum: false },
  { k: "onchain", n: "Deteksi alamat kembalian", t: "Keluaran kembalian dikenali dari jumlah yang tidak bulat, jenis skrip yang sama dengan input, alamat baru, atau aturan pemilihan koin dompet tertentu.", kuat: "sedang", batas: "Dompet modern mengacak urutan dan jenis keluaran.", hukum: false },
  { k: "onchain", n: "Peel chain", t: "Saldo besar dikupas berulang: setiap transaksi mengirim sedikit ke tujuan dan sisanya ke alamat baru milik sendiri. Mengikuti sisa saldo membuka urutan tujuan.", kuat: "sedang", batas: "Panjang dan bercabang; butuh otomasi.", hukum: false },
  { k: "onchain", n: "Deposit address exchange", t: "Pada chain berbasis akun, setiap nasabah diberi deposit address yang menyapu saldonya ke hot wallet exchange. Alamat-alamat yang menyetor ke deposit address yang sama kemungkinan milik satu nasabah.", kuat: "tinggi", batas: "Exchange yang memakai memo atau tag (misalnya XRP) tidak membuat alamat per nasabah.", hukum: false },
  { k: "onchain", n: "Pendanaan gas dan approval", t: "Alamat EVM baru butuh ETH untuk biaya. Siapa yang mengirim biaya pertama itu, dan kontrak mana yang diberi izin (approval), sering menautkan alamat baru ke alamat lama.", kuat: "sedang", batas: "Bisa dihindari dengan relayer atau account abstraction.", hukum: false },
  { k: "onchain", n: "Sidik jari perilaku", t: "Pola biaya, jenis skrip, versi transaksi, waktu aktivitas, dan kebiasaan nominal membentuk sidik jari dompet atau orang.", kuat: "rendah", batas: "Banyak pengguna memakai dompet yang sama.", hukum: false },
  { k: "silang", n: "Pencocokan waktu dan jumlah", t: "Dana yang keluar dari satu tempat dan masuk ke tempat lain dalam jumlah dan waktu yang berdekatan, termasuk lintas chain lewat bridge, dicocokkan secara statistik.", kuat: "sedang", batas: "Rawan positif palsu pada nominal umum; perlu batas toleransi yang jelas.", hukum: false },
  { k: "silang", n: "Inferensi zona waktu", t: "Sebaran jam transaksi dibandingkan dengan pola aktivitas penduduk suatu negara. Situs ini memakainya untuk menaksir peluang pemilik berada di Indonesia.", kuat: "rendah", batas: "Hanya peluang wilayah, tidak menunjuk orang.", hukum: false },
  { k: "silang", n: "OSINT", t: "Alamat yang dipajang di media sosial, halaman donasi, forum, GitHub, atau nama ENS yang menunjuk ke alamat.", kuat: "sedang", batas: "Bisa dipalsukan; perlu verifikasi silang.", hukum: false },
  { k: "silang", n: "Label pihak ketiga", t: "Basis label komersial dan publik (explorer, analis blockchain) yang menandai alamat exchange, layanan, dan alamat berisiko.", kuat: "sedang", batas: "Mutu label berbeda-beda; sumbernya harus dicatat.", hukum: false },
  { k: "data", n: "Data KYC exchange", t: "Identitas, rekening bank, riwayat deposit dan penarikan, serta alamat IP login dari exchange yang menerima dana.", kuat: "tinggi", batas: "Hanya untuk exchange yang terjangkau jalur hukum.", hukum: true },
  { k: "data", n: "Travel rule", t: "Exchange wajib mengirim data pengirim dan penerima saat transfer antarpenyedia jasa di atas ambang tertentu.", kuat: "tinggi", batas: "Tidak mencakup transfer ke wallet pribadi secara penuh.", hukum: true },
  { k: "data", n: "Pertukaran otomatis (CRS dan CARF)", t: "Data saldo dan transaksi penduduk di platform luar negeri dikirim otoritas negara mitra ke DJP. CARF untuk aset kripto mulai dipertukarkan sesuai jadwal PMK 108/2025.", kuat: "tinggi", batas: "Hanya negara dan platform yang ikut.", hukum: true },
  { k: "data", n: "Data perbankan dan PPATK", t: "Transfer rupiah ke exchange atau ke penjual P2P, serta laporan transaksi keuangan mencurigakan.", kuat: "tinggi", batas: "Akses diatur ketat; tidak semua instansi dapat meminta.", hukum: true },
  { k: "data", n: "Penerbit stablecoin", t: "Penerbit seperti Tether dan Circle memiliki data KYC pihak yang mencetak dan menebus langsung, dan dapat membekukan alamat atas permintaan resmi.", kuat: "tinggi", batas: "Kebanyakan pemegang tidak berhubungan langsung dengan penerbit.", hukum: true },
  { k: "perangkat", n: "Kebocoran jaringan", t: "Node, server dompet ringan, atau penyedia RPC dapat mencatat alamat IP yang menyiarkan atau menanyakan sebuah alamat.", kuat: "sedang", batas: "Tor dan VPN menutupnya; datanya hanya bisa diminta dari penyedia.", hukum: true },
  { k: "perangkat", n: "Forensik perangkat sitaan", t: "Aplikasi dompet, ekstensi peramban, catatan seed phrase, dan riwayat aplikasi exchange pada perangkat yang disita secara sah.", kuat: "tinggi", batas: "Hanya dalam penyidikan dengan izin penyitaan.", hukum: true },
  { k: "perangkat", n: "Basis data layanan yang disita", t: "Basis data pasar gelap, mixer, atau exchange ilegal yang disita penegak hukum memuat alamat, pesanan, dan kadang identitas.", kuat: "tinggi", batas: "Bergantung pada kerja sama antarnegara.", hukum: true },
  { k: "privasi", n: "Membaca CoinJoin", t: "Keluaran bernominal sama sulit dibedakan, tetapi kembalian yang tidak ikut tercampur, penggunaan ulang alamat setelah pencampuran, dan waktu keluar sering membuka tautan.", kuat: "rendah", batas: "CoinJoin yang dilakukan dengan disiplin tetap kuat.", hukum: false },
  { k: "privasi", n: "Monero dan Zcash", t: "Isi transaksi tersembunyi, sehingga analisis beralih ke titik masuk dan keluar: exchange tempat koin dibeli dan dijual, waktu, dan jumlah. Pada Zcash, banyak dana masuk dan keluar kolam terlindung dalam jumlah yang dapat dicocokkan.", kuat: "rendah", batas: "Tanpa data exchange, hampir buntu.", hukum: false },
];

export function katalogDeanonim(wadah) {
  const S = { k: "semua", hukum: false };
  const saring = el("div", { class: "keping-pilih" });
  const daftar = el("ul", { class: "katalog-teknik" });
  const ringkas = el("p", { class: "bantu", "aria-live": "polite" });
  const gambar = () => {
    saring.replaceChildren(...[["semua", "Semua"], ...Object.entries(KELOMPOK_TEKNIK)].map(([v, n]) => el("button", { type: "button", "aria-pressed": String(S.k === v), onclick: () => { S.k = v; gambar(); } }, n, el("small", {}, String(v === "semua" ? TEKNIK.length : TEKNIK.filter((t) => t.k === v).length)))),
      el("button", { type: "button", class: "saklar", "aria-pressed": String(S.hukum), onclick: () => { S.hukum = !S.hukum; gambar(); } }, "Hanya yang butuh dasar hukum"));
    const x = TEKNIK.filter((t) => (S.k === "semua" || t.k === S.k) && (!S.hukum || t.hukum));
    daftar.replaceChildren(...x.map((t, i) => el("li", { style: `--i:${i}`, "data-k": t.k },
      el("header", {}, el("small", {}, KELOMPOK_TEKNIK[t.k]), el("h4", {}, t.n)),
      el("p", {}, t.t),
      el("dl", {}, el("dt", {}, "Kekuatan"), el("dd", {}, el("span", { class: `tingkat ${t.kuat}` }, t.kuat)), el("dt", {}, "Batasan"), el("dd", {}, t.batas)),
      t.hukum ? el("span", { class: "lencana-hukum" }, "Butuh dasar hukum dan prosedur resmi") : el("span", { class: "lencana-terbuka" }, "Data publik"))));
    ringkas.textContent = `${x.length} teknik ditampilkan. Teknik on-chain bekerja pada data publik; menautkan alamat ke orang tertentu hampir selalu butuh data pihak ketiga yang diminta lewat jalur resmi.`;
  };
  gambar();
  wadah.replaceChildren(saring, daftar, ringkas);
}
