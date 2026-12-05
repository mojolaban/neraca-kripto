// Peraga penelusuran: kripto dan dark web (web gelap), serta teknik deanonimisasi untuk
// keperluan hukum dan perpajakan. Animasi digambar dengan sketsa.js; teks memakai istilah
// "indikasi" dan tingkat keyakinan, karena atribusi on-chain selalu bersifat probabilistik.
import { el } from "./umum.js";
import { WARNA, panggung, bingkai, pemutar, kartuLangkah } from "./peraga-mesin.js";
import { gambarSketsa, posisi } from "./sketsa.js";

/**
 * Peraga langkah demi langkah: setiap langkah satu adegan sketsa beserta kartu penjelasan.
 * Bila `kasus` diberikan, di atasnya ada pilihan skenario; setiap skenario punya langkahnya sendiri.
 */
function peragaLangkah(figura, { judul, aria, langkah, kasus = null, durasi = 7.5 }) {
  const isi = bingkai(figura, { judul });
  const kanvas = el("canvas", { class: "peraga-kanvas", role: "img", "aria-label": aria });
  const kartu = el("div", { class: "peraga-kartu-wadah", "aria-live": "polite" });
  const S = { i: 0, t: 0, L: kasus ? kasus[0].langkah : langkah };
  const tulisK = () => {
    const x = S.L[S.i];
    kartu.replaceChildren(kartuLangkah({ judul: `${S.i + 1}. ${x.j}`, teks: x.t, jejak: x.jejak, pajak: x.pajak, tambahan: x.tambahan }));
  };
  const pm = pemutar({ jumlah: S.L.length, ubah: (i) => { S.i = i; S.t = 0; tulisK(); } });
  if (kasus) {
    const pilih = el("div", { class: "peraga-pilih kasus", role: "tablist", "aria-label": "Skenario" });
    const ringkas = el("p", { class: "peraga-ringkas" });
    const set = (k) => {
      pilih.querySelectorAll("button").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.id === k.id)));
      ringkas.textContent = k.ringkas;
      S.L = k.langkah; S.i = 0; S.t = 0; pm.setJumlah(k.langkah.length); tulisK();
    };
    kasus.forEach((k, i) => pilih.append(el("button", { type: "button", role: "tab", "data-id": k.id, onclick: () => set(k) }, el("b", {}, String.fromCharCode(65 + i)), k.n)));
    isi.append(pilih, ringkas);
    queueMicrotask(() => set(kasus[0]));
  }
  isi.append(el("div", { class: "peraga-badan" }, el("div", { class: "peraga-layar" }, kanvas), el("div", { class: "peraga-samping satu nft-samping" }, pm.akar, kartu)));
  pm.pasangKunci(figura);
  tulisK();
  panggung(kanvas, (s, dt) => {
    const { ctx, W, H, k } = s;
    S.t += dt;
    const a = S.L[S.i].adegan;
    const d = a.durasi || durasi;
    if (pm.S.jalan && S.t > d / pm.S.cepat) pm.maju();
    ctx.clearRect(0, 0, W, H);
    gambarSketsa(ctx, W, H, k, a, Math.min(0.999, posisi(S.t, d)), S.t);
  }, { rasio: (w, p) => (p ? 0.5 : w < 700 ? 0.78 : 0.5), tinggiMaya: 520, figura, lebarMin: 600 });
}

// ---------------------------------------------------------------------------
// 1. Lapisan web: permukaan, dalam, gelap

const LAPISAN = [
  { id: "permukaan", n: "Web permukaan (surface web)", porsi: "Diindeks mesin pencari", t: "Situs yang bisa ditemukan lewat Google: berita, toko daring, situs exchange berizin.", contoh: "Situs exchange, media, marketplace" },
  { id: "dalam", n: "Web dalam (deep web)", porsi: "Butuh login atau tidak diindeks", t: "Bagian terbesar internet. Isinya sah dan sehari-hari, hanya tertutup bagi mesin pencari: surel, internet banking, dasbor akun exchange, dan halaman yang hanya bisa dibuka setelah masuk akun.", contoh: "Akun exchange, internet banking, surel" },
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

const LANGKAH_RANSOM = [
  { j: "Serangan dan catatan tebusan", t: "Pelaku masuk ke jaringan korban, mematikan perlindungan, lalu mengenkripsi data. Yang tertinggal adalah catatan tebusan: alamat .onion untuk bernegosiasi dan permintaan pembayaran dalam kripto. Pada serangan terhadap Pusat Data Nasional Sementara 2 di Surabaya, Juni 2024, pelaku meminta US$8 juta dalam Monero.",
    jejak: "Belum ada jejak on-chain; buktinya ada di sistem korban (catatan tebusan, log, sampel malware).", pajak: "Belum ada transaksi.",
    adegan: { durasi: 7, zona: [zonaGelap], simpul: { korban: { x: 0.14, y: 0.6, jenis: "db", label: "Sistem korban", sub: "data terenkripsi", w: 0.2, warna: WARNA.merah, sorot: [0.2, 0.6] }, pel: { x: 0.62, y: 0.28, jenis: "orang", label: "Kelompok ransomware", warna: WARNA.merah }, cat: { x: 0.36, y: 0.25, jenis: "dokumen", label: "Catatan tebusan", sub: "alamat .onion, Monero", w: 0.22, warna: WARNA.kuning, muncul: 0.45 } },
      gerak: [{ dari: "pel", ke: "korban", t: [0.05, 0.4], bentuk: "paket", warna: WARNA.merah, label: "malware" }],
      fase: [[0, "Data korban dikunci"], [0.45, "Catatan tebusan menunjuk ke negosiasi di web gelap"]] } },
  { j: "Situs bocoran di web gelap", t: "Banyak kelompok menjalankan pemerasan ganda: selain mengunci, mereka mengambil salinan data dan mengancam menerbitkannya di situs bocoran (leak site) di web gelap bila tebusan tidak dibayar. Situs ini juga dipakai untuk pamer dan merekrut afiliasi.",
    jejak: "Tidak ada transaksi. Unggahan di situs bocoran menjadi bukti bagi korban dan penegak hukum.", pajak: "Data wajib pajak atau data keuangan yang bocor dapat disalahgunakan untuk penipuan; korban organisasi wajib menangani kebocoran menurut UU 27/2022.",
    adegan: { durasi: 7, zona: [zonaGelap], simpul: { korban: { x: 0.14, y: 0.6, jenis: "db", label: "Sistem korban", sub: "salinan diambil", w: 0.2, warna: WARNA.merah }, situs: { x: 0.72, y: 0.28, jenis: "dokumen", label: "Situs bocoran", sub: "hitung mundur publikasi", w: 0.24, warna: WARNA.merah, sorot: [0.4, 0.9], nilai: [[0, "7 hari lagi"], [0.5, "3 hari lagi"], [0.8, "1 hari lagi"]] } },
      gerak: [{ dari: "korban", ke: "situs", t: [0.05, 0.4], bentuk: "paket", warna: WARNA.kuning, label: "data dicuri", n: 3 }],
      fase: [[0, "Salinan data dikirim ke pelaku"], [0.4, "Ancaman publikasi di web gelap menekan korban"]] } },
  { j: "Tebusan dibayar dan dicuci", t: "Bila korban membayar, kripto dikirim ke alamat pelaku, lalu dibagi dengan afiliasi dan dipindahkan cepat: dipecah ke banyak alamat, ditukar lintas chain lewat bridge, atau dilewatkan mixer. Di kasus PDNS, pelaku akhirnya membagikan kunci dekripsi tanpa bayaran.",
    jejak: "Alamat tebusan, pembagian ke afiliasi, dan perpindahan lintas chain tercatat dan biasanya cepat diberi label oleh analis.", pajak: "Pembayaran tebusan bukan biaya yang dapat dikurangkan; hasilnya bagi pelaku adalah hasil kejahatan.",
    adegan: { durasi: 8, zona: [zonaGelap], simpul: { k: { x: 0.12, y: 0.75, jenis: "wallet", label: "Korban membayar", warna: WARNA.kuning }, t: { x: 0.6, y: 0.28, jenis: "wallet", label: "Alamat tebusan", warna: WARNA.merah, sorot: [0.2, 0.5] }, af: { x: 0.88, y: 0.18, jenis: "wallet", label: "Afiliasi", warna: WARNA.merah, muncul: 0.4 }, br: { x: 0.5, y: 0.8, jenis: "awan", label: "Bridge dan mixer", w: 0.2, warna: WARNA.ungu, muncul: 0.5 }, x: { x: 0.85, y: 0.8, jenis: "wallet", label: "Chain lain", warna: WARNA.ungu, muncul: 0.7 } },
      gerak: [{ dari: "k", ke: "t", t: [0.03, 0.25], teks: "₿", warna: WARNA.kuning }, { dari: "t", ke: "af", t: [0.4, 0.55], teks: "₿", warna: WARNA.merah, label: "bagi hasil" }, { dari: "t", ke: "br", t: [0.5, 0.7], teks: "₿", warna: WARNA.ungu, n: 2 }, { dari: "br", ke: "x", t: [0.72, 0.9], teks: "$", warna: WARNA.fiat }],
      fase: [[0, "Tebusan masuk ke alamat pelaku"], [0.4, "Dibagi ke afiliasi, lalu dipindah lintas chain"]] } },
  { j: "Cash-out dan penindakan", t: "Pada akhirnya pelaku butuh uang resmi atau stablecoin yang mudah dipakai. Di sini peluang penindakan terbuka: penerbit stablecoin dapat membekukan alamat, exchange dapat menahan setoran yang terkait alamat berlabel ransomware, dan penegak hukum lintas negara dapat menyita server serta dompet pelaku.",
    jejak: "Setoran ke exchange atau pedagang OTC, dan peristiwa pembekuan di kontrak stablecoin.", pajak: "Aset hasil kejahatan yang disita diproses melalui jalur pidana; penelusurannya memakai teknik yang sama dengan penelusuran untuk pajak.",
    adegan: { durasi: 7, zona: [zonaGelap], simpul: { x: { x: 0.12, y: 0.5, jenis: "wallet", label: "Dana pelaku", warna: WARNA.merah }, otc: { x: 0.45, y: 0.75, jenis: "server", label: "OTC atau exchange", sub: "alamat berlabel ransomware", w: 0.24, warna: WARNA.fiat, sorot: [0.4, 0.8] }, iss: { x: 0.8, y: 0.75, jenis: "server", label: "Penerbit stablecoin", sub: "pembekuan", w: 0.2, warna: WARNA.kuning, muncul: 0.5 }, aph: { x: 0.8, y: 0.28, jenis: "orang", label: "Penegak hukum", warna: WARNA.fiat, muncul: 0.3 } },
      gerak: [{ dari: "x", ke: "otc", t: [0.05, 0.35], teks: "$", warna: WARNA.fiat, label: "mencoba mencairkan" }, { dari: "aph", ke: "iss", t: [0.55, 0.8], bentuk: "paket", warna: WARNA.kuning, label: "permintaan pembekuan" }],
      fase: [[0, "Pencairan menyentuh pihak yang dapat bertindak"], [0.55, "Pembekuan dan penyitaan lintas negara"]] } },
];

const LANGKAH_DATA = [
  { j: "Data diambil dan ditawarkan", t: "Basis data yang bocor, misalnya data pelanggan, data pinjaman, atau data kependudukan, diunggah ke forum tertutup atau pasar di web gelap. Penjual memberi sampel gratis untuk meyakinkan pembeli, lalu menjual salinan lengkapnya.",
    jejak: "Belum ada jejak on-chain. Unggahan dan sampel di forum dipantau tim intelijen ancaman siber.", pajak: "Pemilik data yang bocor menghadapi kewajiban menurut UU Pelindungan Data Pribadi.",
    adegan: { durasi: 7, zona: [zonaGelap], simpul: { db: { x: 0.14, y: 0.6, jenis: "db", label: "Basis data bocor", w: 0.2, warna: WARNA.merah }, forum: { x: 0.7, y: 0.28, jenis: "dokumen", label: "Forum web gelap", sub: "sampel gratis, salinan berbayar", w: 0.28, warna: WARNA.merah, sorot: [0.4, 0.9] } },
      gerak: [{ dari: "db", ke: "forum", t: [0.05, 0.4], bentuk: "paket", warna: WARNA.kuning, label: "diunggah", n: 2 }], fase: [[0, "Data diunggah ke forum tertutup"], [0.4, "Sampel dipajang untuk menarik pembeli"]] } },
  { j: "Pembayaran lewat escrow forum", t: "Pembeli membayar dengan bitcoin atau Monero ke escrow forum. Setelah salinan diterima dan dicek, escrow melepas dana ke penjual, dikurangi komisi forum.",
    jejak: "Pembayaran ke alamat escrow forum dan pelepasan ke penjual, bila memakai bitcoin.", pajak: "Hasil penjualan data curian adalah hasil kejahatan; tetap objek pajak di samping proses pidananya.",
    adegan: { durasi: 7, zona: [zonaGelap], simpul: { beli: { x: 0.12, y: 0.75, jenis: "orang", label: "Pembeli data", warna: WARNA.kuning }, esc: { x: 0.55, y: 0.28, jenis: "gembok", label: "Escrow forum", w: 0.16, warna: WARNA.merah, nilai: [[0, "0"], [0.4, "ditahan"], [0.7, "dilepas"]] }, jual: { x: 0.88, y: 0.28, jenis: "orang", label: "Penjual data", warna: WARNA.keluar } },
      gerak: [{ dari: "beli", ke: "esc", t: [0.05, 0.38], teks: "ɱ", warna: WARNA.ungu }, { dari: "esc", ke: "jual", t: [0.7, 0.92], teks: "ɱ", warna: WARNA.ungu }],
      fase: [[0, "Pembayaran masuk escrow"], [0.7, "Dilepas setelah salinan diterima"]] } },
  { j: "Data dipakai untuk penipuan", t: "Data yang dibeli dipakai untuk penipuan berlapis: pesan palsu yang meyakinkan karena memuat data asli korban, pengambilalihan akun, atau pengajuan pinjaman atas nama orang lain. Uang hasil penipuan sering diubah ke USDT agar cepat keluar negeri.",
    jejak: "Transfer dari rekening korban ke rekening penampung, lalu pembelian USDT lewat P2P atau exchange.", pajak: "Penipuan yang memakai nama dan data orang lain dapat memunculkan transaksi atau rekening yang tidak dikenal pemilik identitasnya; ini perlu dibedakan dari ketidakpatuhan pajak.",
    adegan: { durasi: 7, simpul: { pen: { x: 0.14, y: 0.3, jenis: "orang", label: "Penipu", warna: WARNA.merah }, korban: { x: 0.45, y: 0.3, jenis: "orang", label: "Korban", warna: WARNA.kuning }, rek: { x: 0.45, y: 0.75, jenis: "server", label: "Rekening penampung", w: 0.22, warna: WARNA.kuning, muncul: 0.35 }, usdt: { x: 0.85, y: 0.75, jenis: "wallet", label: "USDT di TRON", warna: WARNA.fiat, muncul: 0.6 } },
      gerak: [{ dari: "pen", ke: "korban", t: [0.03, 0.3], bentuk: "paket", warna: WARNA.merah, label: "pesan dengan data asli" }, { dari: "korban", ke: "rek", t: [0.38, 0.58], teks: "Rp", warna: WARNA.fiat }, { dari: "rek", ke: "usdt", t: [0.62, 0.85], teks: "$", warna: WARNA.fiat, label: "dibelikan USDT" }],
      fase: [[0, "Data asli membuat penipuan meyakinkan"], [0.38, "Uang korban masuk rekening penampung lalu diubah ke USDT"]] } },
];

export function peragaDarkweb(figura) {
  peragaLangkah(figura, { judul: "Kripto di pasar gelap daring", aria: "Animasi tiga skenario kripto di web gelap: pasar gelap daring, ransomware, dan penjualan data bocor", kasus: [
    { id: "pasar", n: "Pasar gelap daring", ringkas: "Satu pembayaran di pasar gelap, dari pembelian kripto sampai penindakan. Perhatikan bahwa identitas tercatat di awal dan di akhir.", langkah: LANGKAH_DW },
    { id: "ransom", n: "Ransomware", ringkas: "Pemerasan dengan mengunci data. Web gelap dipakai untuk negosiasi dan ancaman publikasi; kripto untuk tebusan.", langkah: LANGKAH_RANSOM },
    { id: "data", n: "Penjualan data bocor", ringkas: "Data pribadi diperjualbelikan di forum tertutup, lalu dipakai untuk penipuan yang hasilnya diubah ke stablecoin.", langkah: LANGKAH_DATA },
  ] });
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

const LANGKAH_CARF = [
  { j: "Exchange luar negeri melapor", t: "Dalam CARF, platform aset kripto di negara peserta mengumpulkan data residensi pajak penggunanya, lalu melaporkan saldo dan nilai transaksi tahunan ke otoritas pajak setempat. Otoritas itu mengirimkan data penduduk Indonesia ke DJP lewat pertukaran otomatis.",
    jejak: "Bukan data on-chain: berisi identitas, residensi pajak, dan ringkasan transaksi per aset.", pajak: "Dasar hukumnya PMK 108/2025; data mulai mengalir sesuai jadwal pertukaran yang disepakati.", tambahan: [["Keyakinan", "Tinggi untuk identitas; nilai bergantung kualitas laporan platform"]],
    adegan: { durasi: 7, simpul: { ex: { x: 0.14, y: 0.35, jenis: "server", label: "Exchange luar negeri", sub: "data pengguna dan transaksi", w: 0.24, warna: WARNA.kripto }, otl: { x: 0.5, y: 0.35, jenis: "server", label: "Otoritas pajak negara mitra", w: 0.24, warna: WARNA.teks2 }, djp: { x: 0.86, y: 0.35, jenis: "db", label: "DJP", sub: "data CARF masuk", w: 0.16, warna: WARNA.fiat, sorot: [0.6, 0.95] } },
      gerak: [{ dari: "ex", ke: "otl", t: [0.05, 0.35], bentuk: "paket", warna: WARNA.kripto, label: "laporan tahunan" }, { dari: "otl", ke: "djp", t: [0.45, 0.75], bentuk: "paket", warna: WARNA.fiat, label: "pertukaran otomatis" }], fase: [[0, "Platform melapor ke otoritas setempat"], [0.45, "Data penduduk Indonesia dikirim ke DJP"]] } },
  { j: "Dipadankan dengan NIK dan NPWP", t: "Identitas di laporan CARF (nama, tanggal lahir, nomor identitas pajak) dipadankan dengan basis data wajib pajak. Hasilnya daftar wajib pajak beserta nilai transaksi di platform luar negeri per tahun.",
    jejak: "Pemadanan identitas; tidak menyentuh blockchain.", pajak: "Nilai transaksi menjadi dasar menguji PPh 22 final 1% yang semestinya disetor sendiri bila platform tidak memungut.", tambahan: [["Keyakinan", "Tinggi bila nomor identitas cocok; sedang bila hanya nama dan tanggal lahir"]],
    adegan: { durasi: 6, simpul: { carf: { x: 0.18, y: 0.4, jenis: "dokumen", label: "Data CARF", sub: "nama, TIN, nilai", w: 0.22, warna: WARNA.kripto }, wp: { x: 0.82, y: 0.4, jenis: "db", label: "Basis data wajib pajak", sub: "NIK sebagai NPWP", w: 0.24, warna: WARNA.fiat }, cocok: { x: 0.5, y: 0.4, jenis: "kontrak", label: "Pemadanan", w: 0.14, warna: WARNA.ungu, sorot: [0.3, 0.7] }, hasil: { x: 0.5, y: 0.82, jenis: "label", label: "Wajib Pajak B: transaksi luar negeri Rp2,4 miliar", w: 0.56, warna: WARNA.kuning, muncul: 0.65 } },
      gerak: [{ dari: "carf", ke: "cocok", t: [0.05, 0.3], bentuk: "paket", warna: WARNA.kripto }, { dari: "wp", ke: "cocok", t: [0.05, 0.3], bentuk: "paket", warna: WARNA.fiat }], fase: [[0, "Identitas dicocokkan"], [0.65, "Hasilnya nilai transaksi per wajib pajak (angka ilustrasi)"]] } },
  { j: "Dicek dengan SPT dan setoran", t: "Nilai transaksi luar negeri dibandingkan dengan setoran PPh final yang tercatat dan harta kripto di SPT. Bila tidak ada setoran dan hartanya tidak dilaporkan, wajib pajak menjadi prioritas imbauan.",
    jejak: "Penarikan dari exchange luar negeri ke alamat yang disebut dalam laporan dapat diikuti on-chain untuk melihat ke mana aset pergi.", pajak: "Ilustrasi: Rp2,4 miliar × 1% = Rp24 juta PPh final yang belum disetor, belum termasuk sanksi.", tambahan: [["Keyakinan", "Tinggi untuk selisih setoran; harta perlu konfirmasi"]],
    adegan: { durasi: 6, simpul: { nilai: { x: 0.2, y: 0.35, jenis: "label", label: "Transaksi luar negeri", sub: "Rp2,4 miliar", w: 0.28, warna: WARNA.kripto }, setor: { x: 0.2, y: 0.7, jenis: "label", label: "Setoran PPh final", sub: "Rp0", w: 0.28, warna: WARNA.merah }, spt: { x: 0.8, y: 0.52, jenis: "dokumen", label: "SPT Tahunan", sub: "harta kripto: kosong", w: 0.24, warna: WARNA.fiat, sorot: [0.4, 0.8] } },
      garis: [["nilai", "spt", { putus: true }], ["setor", "spt", { putus: true }]], fase: [[0, "Nilai transaksi dibandingkan dengan setoran dan SPT"], [0.5, "Selisih menjadi indikasi untuk imbauan"]] } },
];

const LANGKAH_TAMBANG = [
  { j: "Imbalan blok ke alamat penambang", t: "Penambang solo menerima imbalan langsung dalam transaksi coinbase di setiap blok yang ia temukan. Penambang di kolam (pool) menerima pembayaran berkala dari alamat pembayaran pool. Keduanya meninggalkan pola yang khas: jumlah kecil, rutin, dan dari sumber yang sama.",
    jejak: "Transaksi coinbase atau pembayaran pool yang berulang ke alamat yang sama.", pajak: "Imbalan menambang adalah penghasilan; sejak 2026 dikenai tarif umum, dan penambang PKP memungut PPN besaran tertentu 2,2%.", tambahan: [["Keyakinan", "Tinggi bahwa alamat itu penambang; pemiliknya belum diketahui"]],
    adegan: { durasi: 7, simpul: { pool: { x: 0.15, y: 0.35, jenis: "server", label: "Pool penambangan", sub: "alamat pembayaran", w: 0.22, warna: WARNA.kuning }, a: { x: 0.6, y: 0.35, jenis: "wallet", label: "Alamat penambang", warna: WARNA.kuning, nilai: [[0, "0,00 BTC"], [0.3, "0,02 BTC"], [0.55, "0,04 BTC"], [0.8, "0,06 BTC"]] } },
      gerak: [{ dari: "pool", ke: "a", t: [0.05, 0.3], teks: "₿", warna: WARNA.kuning, label: "harian" }, { dari: "pool", ke: "a", t: [0.3, 0.55], teks: "₿", warna: WARNA.kuning }, { dari: "pool", ke: "a", t: [0.55, 0.8], teks: "₿", warna: WARNA.kuning }], fase: [[0, "Pembayaran kecil dan rutin dari pool yang sama"]] } },
  { j: "Dikumpulkan lalu dijual", t: "Penambang mengumpulkan imbalan, lalu menyetor ke exchange untuk dijual ke rupiah, biasanya setiap kali saldo mencapai jumlah tertentu atau untuk membayar listrik.",
    jejak: "Setoran berkala dari alamat penambang ke deposit address exchange.", pajak: "Penjualan di exchange dipungut PPh final, terpisah dari PPh atas imbalan menambangnya.", tambahan: [["Keyakinan", "Tinggi bila deposit address menyapu ke hot wallet berlabel"]],
    adegan: { durasi: 7, simpul: { a: { x: 0.15, y: 0.4, jenis: "wallet", label: "Alamat penambang", warna: WARNA.kuning }, dep: { x: 0.5, y: 0.4, jenis: "wallet", label: "Deposit address", warna: WARNA.fiat }, ex: { x: 0.85, y: 0.4, jenis: "server", label: "Exchange lokal", w: 0.2, warna: WARNA.fiat } },
      gerak: [{ dari: "a", ke: "dep", t: [0.05, 0.35], teks: "₿", warna: WARNA.kuning, label: "setor 0,06 BTC" }, { dari: "dep", ke: "ex", t: [0.45, 0.7], teks: "₿", warna: WARNA.fiat, label: "sapuan" }], fase: [[0, "Hasil tambang disetor ke exchange"]] } },
  { j: "Identitas dan pembandingnya", t: "Data akun exchange membuka identitas. Untuk menaksir skala usaha, analis dapat membandingkan total imbalan dengan konsumsi listrik: pelanggan listrik bertegangan besar di lokasi yang tidak lazim, atau lonjakan tagihan, menjadi petunjuk pendukung.",
    jejak: "Total imbalan on-chain per tahun dan data pihak ketiga seperti tagihan listrik.", pajak: "Penghasilan neto dihitung dari imbalan dikurangi biaya; PPN jasa verifikasi dihitung dari nilai kripto yang diterima.", tambahan: [["Keyakinan", "Sedang untuk taksiran skala; perlu bukti biaya dari wajib pajak"]],
    adegan: { durasi: 6, simpul: { ex: { x: 0.15, y: 0.4, jenis: "db", label: "Data akun exchange", sub: "identitas", w: 0.22, warna: WARNA.fiat }, pln: { x: 0.5, y: 0.75, jenis: "server", label: "Data listrik", sub: "petunjuk skala", w: 0.2, warna: WARNA.kuning }, wp: { x: 0.82, y: 0.4, jenis: "orang", label: "Penambang", sub: "belum melapor", warna: WARNA.keluar, sorot: [0.5, 0.9] } },
      gerak: [{ dari: "ex", ke: "wp", t: [0.05, 0.4], bentuk: "paket", warna: WARNA.fiat, label: "siapa" }, { dari: "pln", ke: "wp", t: [0.35, 0.7], bentuk: "paket", warna: WARNA.kuning, label: "seberapa besar" }], fase: [[0, "Exchange menjawab siapa"], [0.35, "Data lain membantu menaksir seberapa besar"]] } },
];

const LANGKAH_NFT = [
  { j: "Koleksi dan pembeli pertama", t: "Kreator mencetak koleksi NFT dan menjualnya. Setiap penjualan pertama adalah penghasilan kreator, dan setiap penjualan kembali dapat memberi royalti.",
    jejak: "Mint dari alamat nol ke kreator, lalu pembayaran ETH dan perpindahan token di kontrak marketplace.", pajak: "Penghasilan kreator dari penjualan pertama dan royalti.", tambahan: [["Keyakinan", "Tinggi untuk alamat kreator (alamat pembuat kontrak)"]],
    adegan: { durasi: 6, simpul: { kre: { x: 0.15, y: 0.4, jenis: "orang", label: "Kreator", warna: WARNA.ungu }, k: { x: 0.5, y: 0.4, jenis: "kontrak", label: "Kontrak NFT", w: 0.18, warna: WARNA.ungu }, b1: { x: 0.85, y: 0.25, jenis: "wallet", label: "Pembeli 1", warna: WARNA.kripto }, b2: { x: 0.85, y: 0.6, jenis: "wallet", label: "Pembeli 2", warna: WARNA.kripto } },
      gerak: [{ dari: "k", ke: "b1", t: [0.1, 0.4], bentuk: "paket", warna: WARNA.ungu, label: "#1" }, { dari: "k", ke: "b2", t: [0.3, 0.6], bentuk: "paket", warna: WARNA.ungu, label: "#2" }, { dari: "b1", ke: "kre", t: [0.5, 0.8], teks: "Ξ", warna: WARNA.kuning, lengkung: 40 }], fase: [[0, "Penjualan pertama tercatat lengkap"]] } },
  { j: "Harga digelembungkan sendiri", t: "Untuk membuat koleksi tampak laku, satu orang bisa menjual NFT bolak-balik antara alamat-alamat miliknya sendiri dengan harga makin tinggi (wash trading). Polanya: alamat-alamat itu didanai dari sumber yang sama dan ETH-nya kembali ke tempat asal.",
    jejak: "Siklus perpindahan token dan ETH di antara alamat yang pendanaan gasnya berasal dari satu alamat.", pajak: "Penjualan semu tidak menimbulkan keuntungan nyata, tetapi dapat dipakai untuk memindahkan dana atau membuat harga palsu yang menyesatkan penilaian harta.", tambahan: [["Keyakinan", "Sedang; perlu pola berulang, bukan satu kali"]],
    adegan: { durasi: 8, simpul: { src: { x: 0.5, y: 0.15, jenis: "wallet", label: "Sumber dana", warna: WARNA.merah, sorot: [0.6, 1] }, w1: { x: 0.2, y: 0.65, jenis: "wallet", label: "Alamat A", warna: WARNA.kripto }, w2: { x: 0.5, y: 0.8, jenis: "wallet", label: "Alamat B", warna: WARNA.kripto }, w3: { x: 0.8, y: 0.65, jenis: "wallet", label: "Alamat C", warna: WARNA.kripto } },
      garis: [["src", "w1", { putus: true, warna: WARNA.merah, muncul: 0.6 }], ["src", "w2", { putus: true, warna: WARNA.merah, muncul: 0.6 }], ["src", "w3", { putus: true, warna: WARNA.merah, muncul: 0.6 }]],
      gerak: [{ dari: "w1", ke: "w2", t: [0.03, 0.2], bentuk: "paket", warna: WARNA.ungu, label: "1 ETH" }, { dari: "w2", ke: "w3", t: [0.2, 0.37], bentuk: "paket", warna: WARNA.ungu, label: "3 ETH" }, { dari: "w3", ke: "w1", t: [0.37, 0.55], bentuk: "paket", warna: WARNA.ungu, label: "8 ETH" }],
      fase: [[0, "Harga naik di antara tiga alamat"], [0.6, "Ketiganya didanai dari satu sumber: indikasi wash trading"]] } },
  { j: "Royalti dan penjualan nyata", t: "Yang relevan untuk pajak adalah arus yang keluar ke pihak lain: royalti yang diterima kreator dari pembeli sungguhan dan hasil penjualan ke alamat yang tidak terhubung. Arus ini dijumlah per tahun lalu dipadankan dengan identitas kreator dari exchange tempat ETH dicairkan.",
    jejak: "Pembayaran royalti dari kontrak marketplace ke alamat kreator; setoran ke exchange.", pajak: "Royalti dan hasil penjualan pertama adalah penghasilan kreator.", tambahan: [["Keyakinan", "Tinggi untuk nilai royalti; identitas dari exchange"]],
    adegan: { durasi: 6, simpul: { mk: { x: 0.15, y: 0.4, jenis: "kontrak", label: "Marketplace", w: 0.18, warna: WARNA.ungu }, kre: { x: 0.5, y: 0.4, jenis: "wallet", label: "Alamat kreator", warna: WARNA.ungu, nilai: [[0, "0"], [0.4, "royalti terkumpul"]] }, ex: { x: 0.85, y: 0.4, jenis: "server", label: "Exchange", sub: "identitas", w: 0.18, warna: WARNA.fiat } },
      gerak: [{ dari: "mk", ke: "kre", t: [0.05, 0.4], teks: "Ξ", warna: WARNA.kuning, n: 3, label: "royalti" }, { dari: "kre", ke: "ex", t: [0.55, 0.85], teks: "Ξ", warna: WARNA.fiat }], fase: [[0, "Royalti dari pembeli sungguhan"], [0.55, "Dicairkan lewat exchange yang mengenal identitas"]] } },
];

const LANGKAH_P2P = [
  { j: "Satu alamat, banyak lawan", t: "Pedagang P2P menjual USDT kepada banyak pembeli yang membayar dengan transfer bank. Di blockchain, alamatnya mengirim USDT ke puluhan sampai ratusan alamat berbeda setiap hari, dan mengisi ulang dari exchange.",
    jejak: "Pola satu ke banyak, berulang, dengan nominal bulat.", pajak: "Selisih harga jual dan beli adalah penghasilan usaha; omzet besar tanpa usaha yang dilaporkan menjadi indikasi.", tambahan: [["Keyakinan", "Sedang untuk peran pedagang P2P"]],
    adegan: { durasi: 7, simpul: { ex: { x: 0.12, y: 0.4, jenis: "server", label: "Exchange", w: 0.16, warna: WARNA.fiat }, p: { x: 0.42, y: 0.4, jenis: "wallet", label: "Pedagang P2P", warna: WARNA.fiat, sorot: [0.2, 0.9] }, a: { x: 0.82, y: 0.15, jenis: "wallet", label: "Pembeli", warna: WARNA.teks2 }, b: { x: 0.85, y: 0.42, jenis: "wallet", label: "Pembeli", warna: WARNA.teks2 }, c: { x: 0.82, y: 0.7, jenis: "wallet", label: "Pembeli", warna: WARNA.teks2 } },
      gerak: [{ dari: "ex", ke: "p", t: [0.02, 0.2], teks: "$", warna: WARNA.fiat, label: "isi ulang" }, { dari: "p", ke: "a", t: [0.25, 0.45], teks: "$", warna: WARNA.fiat }, { dari: "p", ke: "b", t: [0.4, 0.6], teks: "$", warna: WARNA.fiat }, { dari: "p", ke: "c", t: [0.55, 0.75], teks: "$", warna: WARNA.fiat }], fase: [[0, "USDT dibeli di exchange, lalu dijual ke banyak orang"]] } },
  { j: "Rekening bank yang ramai", t: "Di sisi lain, rekening pedagang menerima banyak transfer dari orang berbeda dengan nominal yang cocok dengan kiriman USDT. Pola ini terlihat bank dan dapat dilaporkan ke PPATK sebagai transaksi yang tidak sesuai profil.",
    jejak: "Bukan on-chain: mutasi rekening dan laporan transaksi keuangan.", pajak: "Data perbankan diakses DJP dengan dasar UU 9/2017 atau melalui permintaan resmi.", tambahan: [["Keyakinan", "Tinggi bila nominal dan waktu cocok dengan kiriman USDT"]],
    adegan: { durasi: 7, simpul: { r: { x: 0.5, y: 0.4, jenis: "db", label: "Rekening pedagang", w: 0.22, warna: WARNA.kuning, nilai: [[0, "Rp0"], [0.3, "Rp15 juta"], [0.6, "Rp48 juta"], [0.85, "Rp120 juta"]], sorot: [0.6, 1] }, a: { x: 0.12, y: 0.2, jenis: "orang", label: "Pembeli" }, b: { x: 0.12, y: 0.55, jenis: "orang", label: "Pembeli" }, c: { x: 0.12, y: 0.88, jenis: "orang", label: "Pembeli" }, ppatk: { x: 0.86, y: 0.4, jenis: "server", label: "PPATK", w: 0.14, warna: WARNA.fiat, muncul: 0.7 } },
      gerak: [{ dari: "a", ke: "r", t: [0.05, 0.3], teks: "Rp", warna: WARNA.fiat }, { dari: "b", ke: "r", t: [0.3, 0.55], teks: "Rp", warna: WARNA.fiat }, { dari: "c", ke: "r", t: [0.55, 0.8], teks: "Rp", warna: WARNA.fiat }, { dari: "r", ke: "ppatk", t: [0.75, 0.95], bentuk: "paket", warna: WARNA.kuning, label: "laporan" }], fase: [[0, "Banyak transfer kecil dari orang berbeda"], [0.75, "Pola tidak sesuai profil dilaporkan"]] } },
  { j: "Dua sisi dicocokkan", t: "Mencocokkan waktu dan nominal kiriman USDT dengan transfer bank menautkan alamat pedagang ke rekeningnya, dan sekaligus memperlihatkan omzet usahanya. Pedagang yang melayani pencairan dari pasar gelap atau penipuan juga sering terungkap lewat cara ini.",
    jejak: "Pasangan transfer on-chain dan mutasi bank dengan selisih waktu beberapa menit.", pajak: "Omzet dan margin pedagang P2P dapat ditaksir untuk menguji SPT usahanya.", tambahan: [["Keyakinan", "Tinggi bila banyak pasangan cocok; rendah bila hanya satu-dua"]],
    adegan: { durasi: 6, simpul: { on: { x: 0.2, y: 0.4, jenis: "dokumen", label: "Kiriman USDT", sub: "waktu dan nominal", w: 0.24, warna: WARNA.fiat }, bank: { x: 0.8, y: 0.4, jenis: "dokumen", label: "Mutasi bank", sub: "waktu dan nominal", w: 0.24, warna: WARNA.kuning }, c: { x: 0.5, y: 0.78, jenis: "label", label: "137 pasangan cocok: alamat dan rekening satu pemilik", w: 0.6, warna: WARNA.kuning, muncul: 0.55 } },
      garis: [["on", "bank", { label: "dicocokkan", warna: WARNA.kuning }]], fase: [[0, "Waktu dan nominal kedua sisi dibandingkan"], [0.55, "Banyak pasangan cocok menautkan alamat ke rekening (angka ilustrasi)"]] } },
];

export function peragaDeanonim(figura) {
  peragaLangkah(figura, { judul: "Studi kasus: dari alamat ke wajib pajak", aria: "Animasi lima studi kasus deanonimisasi untuk keperluan pajak", kasus: [
    { id: "alamat", n: "Dari satu alamat ke SPT", ringkas: "Mulai dari satu alamat, alamat lain milik orang yang sama dikumpulkan, arusnya diikuti sampai exchange, lalu identitasnya diminta secara resmi.", langkah: LANGKAH_DE },
    { id: "carf", n: "Data CARF dari luar negeri", ringkas: "Arah sebaliknya: identitas sudah ada dari laporan platform luar negeri, tinggal dipadankan dan diuji dengan setoran serta SPT.", langkah: LANGKAH_CARF },
    { id: "tambang", n: "Penambang yang belum melapor", ringkas: "Imbalan menambang meninggalkan pola pembayaran yang khas; exchange tempat hasilnya dijual membuka identitas.", langkah: LANGKAH_TAMBANG },
    { id: "nft", n: "NFT dan wash trading", ringkas: "Membedakan penjualan semu antaralamat sendiri dari penghasilan nyata kreator.", langkah: LANGKAH_NFT },
    { id: "p2p", n: "Pedagang P2P", ringkas: "Pintu tunai antara rupiah dan kripto. Dua sisinya, on-chain dan bank, dicocokkan.", langkah: LANGKAH_P2P },
  ] });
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

/** Peta teknik: baris = kekuatan, kolom = sumber data publik atau butuh dasar hukum. */
function petaTeknik(pilih) {
  const baris = [["tinggi", "Kuat"], ["sedang", "Sedang"], ["rendah", "Lemah"]];
  const kolom = [[false, "Dari data publik", "dapat dikerjakan siapa pun"], [true, "Butuh dasar hukum", "lewat permintaan resmi"]];
  return el("div", { class: "peta-teknik", role: "group", "aria-label": "Peta teknik menurut kekuatan dan sumber data" },
    el("span", { class: "pt-sudut" }),
    ...kolom.map(([, n, k]) => el("span", { class: "pt-kepala" }, el("b", {}, n), el("small", {}, k))),
    ...baris.flatMap(([kuat, nb]) => [el("span", { class: `pt-baris ${kuat}` }, nb),
      ...kolom.map(([hk]) => el("div", { class: "pt-sel" }, ...TEKNIK.map((t, i) => [t, i]).filter(([t]) => t.kuat === kuat && t.hukum === hk).map(([t, i]) =>
        el("button", { type: "button", class: "pt-keping", "data-k": t.k, title: t.t, onclick: () => pilih(i) }, t.n.replace(/ \(.*\)$/, "")))))]),
    el("div", { class: "pt-legenda" }, ...Object.entries(KELOMPOK_TEKNIK).map(([k, n]) => el("span", { "data-k": k }, el("i"), n))));
}

export function katalogDeanonim(wadah) {
  const S = { k: "semua", hukum: false, sorot: null };
  const saring = el("div", { class: "keping-pilih" });
  const daftar = el("ul", { class: "katalog-teknik" });
  const ringkas = el("p", { class: "bantu", "aria-live": "polite" });
  const gambar = () => {
    saring.replaceChildren(...[["semua", "Semua"], ...Object.entries(KELOMPOK_TEKNIK)].map(([v, n]) => el("button", { type: "button", "aria-pressed": String(S.k === v), onclick: () => { S.k = v; gambar(); } }, n, el("small", {}, String(v === "semua" ? TEKNIK.length : TEKNIK.filter((t) => t.k === v).length)))),
      el("button", { type: "button", class: "saklar", "aria-pressed": String(S.hukum), onclick: () => { S.hukum = !S.hukum; gambar(); } }, "Hanya yang butuh dasar hukum"));
    const x = TEKNIK.filter((t) => (S.k === "semua" || t.k === S.k) && (!S.hukum || t.hukum));
    daftar.replaceChildren(...x.map((t, i) => el("li", { style: `--i:${i}`, "data-k": t.k, class: S.sorot === t ? "disorot" : null, id: `teknik-${TEKNIK.indexOf(t)}` },
      el("header", {}, el("small", {}, KELOMPOK_TEKNIK[t.k]), el("h4", {}, t.n)),
      el("p", {}, t.t),
      el("dl", {}, el("dt", {}, "Kekuatan"), el("dd", {}, el("span", { class: `tingkat ${t.kuat}` }, t.kuat)), el("dt", {}, "Batasan"), el("dd", {}, t.batas)),
      t.hukum ? el("span", { class: "lencana-hukum" }, "Butuh dasar hukum dan prosedur resmi") : el("span", { class: "lencana-terbuka" }, "Data publik"))));
    ringkas.textContent = `${x.length} teknik ditampilkan. Teknik on-chain bekerja pada data publik; menautkan alamat ke orang tertentu hampir selalu butuh data pihak ketiga yang diminta lewat jalur resmi.`;
  };
  const pilihTeknik = (i) => {
    S.k = "semua"; S.hukum = false; S.sorot = TEKNIK[i]; gambar();
    const li = document.getElementById(`teknik-${i}`);
    li?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
  };
  gambar();
  wadah.replaceChildren(el("p", { class: "bantu" }, "Peta di bawah menempatkan setiap teknik menurut seberapa kuat hasilnya dan dari mana datanya. Klik sebuah teknik untuk membaca rinciannya."), petaTeknik(pilihTeknik), saring, daftar, ringkas);
}
