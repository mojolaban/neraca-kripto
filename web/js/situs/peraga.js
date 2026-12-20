// Peraga interaktif halaman Pajak: peta on-ramp/off-ramp dan peragaan teknik pengaburan jejak.
// Skenario disusun bertingkat, dari yang paling sederhana sampai yang paling rumit.
import { el } from "./umum.js";
import { WARNA, kurangi, panggung, bingkai, pemutar, bezier, lembut, bulatan, partikel, tulis, kotak, kartuLangkah } from "./peraga-mesin.js";

const TINGKAT = { 1: "Dasar", 2: "Menengah", 3: "Berlapis", 4: "Kompleks" };

// ---------------------------------------------------------------------------
// 1. Peta on-ramp dan off-ramp

const SIMPUL = {
  bank: { x: 95, y: 285, nama: "Bank dan e-wallet", sub: "rupiah", sisi: "id", label: "kiri",
    jejak: "Mutasi rekening, virtual account, dan transfer e-wallet. Dapat diakses lewat UU 9/2017, pemeriksaan, atau laporan PPATK.",
    pajak: "Transfer uang tidak dikenai pajak. Sumber dan penggunaan dananya diuji terhadap SPT." },
  merchant: { x: 110, y: 488, nama: "Penjual barang/jasa", sub: "menerima kripto", namaKecil: "Penjual", subKecil: "barang/jasa", sisi: "id", label: "atas",
    jejak: "Alamat pembayaran yang dipublikasikan, arus masuk on-chain, dan pencairan berkala ke exchange.",
    pajak: "Penjualannya tetap objek PPh dan PPN. Kripto bukan alat pembayaran yang sah (UU 7/2011 Pasal 21), tetapi itu tidak menghapus pajaknya." },
  lokal: { x: 315, y: 120, nama: "Exchange lokal", sub: "berizin OJK", sisi: "id", label: "atas",
    jejak: "KYC lengkap, riwayat setor dan tarik, hash transaksi penarikan, dan data travel rule.",
    pajak: "PPh Pasal 22 final 0,21% dipungut exchange setiap kali nasabah menjual (PMK 50/2025 Pasal 12)." },
  p2p: { x: 315, y: 455, nama: "P2P dan OTC", sub: "antarpengguna", sisi: "id", label: "bawah",
    jejak: "Mutasi bank di satu sisi dan transfer on-chain di sisi lain. Identitas lawan transaksi sering tidak tercatat.",
    pajak: "Tidak ada pemungut. Penjual wajib menghitung dan melaporkan sendiri." },
  dex: { x: 565, y: 95, nama: "DEX dan DeFi", sub: "smart contract", sisi: "batas", label: "atas", labelKecil: "bawah",
    jejak: "Setiap swap, setoran likuiditas, dan staking tercatat di blockchain, tetapi tanpa KYC.",
    pajak: "Tidak ada pemungut. Keuntungan swap dan imbal hasil adalah penghasilan yang harus dilaporkan sendiri." },
  wallet: { x: 565, y: 225, nama: "Wallet pribadi", sub: "self-custody", sisi: "batas", label: "kanan",
    jejak: "Semua transfer terlihat di blockchain, pemiliknya tidak. Bisa dikaitkan lewat hash penarikan dan pola zona waktu.",
    pajak: "Tidak ada pemungut. Saldo wajib dicantumkan sebagai harta dalam SPT." },
  bridge: { x: 565, y: 355, nama: "Bridge", sub: "pindah chain", sisi: "batas", label: "kanan",
    jejak: "Setoran di chain asal dan penarikan di chain tujuan bisa dicocokkan lewat nilai dan waktu.",
    pajak: "Pemindahan antar-chain bukan penjualan, tetapi sering disertai swap yang menimbulkan keuntungan." },
  mixer: { x: 565, y: 480, nama: "Mixer", sub: "pengaburan", sisi: "batas", label: "kanan",
    jejak: "Setoran ke dan penarikan dari kontrak mixer terlihat; hubungan keduanya yang diputus.",
    pajak: "Tidak mengubah status pajak. Penggunaan mixer adalah tanda risiko untuk pengawasan." },
  ln: { x: 865, y: 120, nama: "Exchange luar negeri", sub: "Binance, OKX, dll.", sisi: "ln", label: "atas",
    jejak: "KYC tersimpan di luar negeri. Laporan CARF dari yurisdiksi peserta mulai 2027, atau lewat permintaan informasi.",
    pajak: "PPh Pasal 22 final 1%. Dipungut platform bila sudah ditunjuk; bila belum, disetor sendiri (PMK 50/2025 Pasal 20 dan 22)." },
  bankln: { x: 865, y: 455, nama: "Bank luar negeri", sub: "atau kartu kripto", sisi: "ln", label: "bawah",
    jejak: "Rekening di luar negeri dilaporkan lewat pertukaran CRS. Transfer masuk ke Indonesia tercatat di bank penerima.",
    pajak: "Penghasilan dan saldonya tetap wajib dilaporkan. Pajak yang dibayar di luar negeri dapat dikreditkan sesuai ketentuan." },
};

const SISI = [
  ["bank", "lokal", "fiat", -40], ["lokal", "bank", "fiat", -40],
  ["bank", "ln", "fiat", 260],
  ["lokal", "ln", "kripto", -60], ["ln", "lokal", "kripto", -60],
  ["lokal", "wallet", "kripto", 22], ["wallet", "lokal", "kripto", 22],
  ["wallet", "ln", "kripto", 24], ["ln", "wallet", "kripto", 24],
  ["wallet", "dex", "kripto", 26], ["dex", "wallet", "kripto", 26],
  ["wallet", "bridge", "kripto", 26], ["bridge", "ln", "kripto", 36],
  ["wallet", "mixer", "kripto", 40], ["mixer", "wallet", "kripto", 40], ["mixer", "ln", "kripto", 40],
  ["wallet", "p2p", "kripto", 30], ["p2p", "wallet", "kripto", 30], ["ln", "p2p", "kripto", -40], ["p2p", "bank", "fiat", 40], ["bank", "p2p", "fiat", 40],
  ["wallet", "merchant", "kripto", -70], ["merchant", "lokal", "kripto", 80],
  ["ln", "bankln", "fiat", 30], ["bankln", "bank", "fiat", -200],
].map(([a, b, jenis, lengkung]) => ({ a, b, jenis, lengkung, id: `${a}-${b}` }));
const PETA_SISI = Object.fromEntries(SISI.map((x) => [x.id, x]));

const L = (s, judul, teks, jejak, pajak) => ({ s, judul, teks, jejak, pajak });
const N = (n, judul, teks, jejak, pajak) => ({ n, judul, teks, jejak, pajak });

const RUTE = [
  { id: "lokal-saja", tingkat: 1, nama: "Beli dan jual di exchange lokal", ringkas: "Jalur paling umum. Uang dan kripto tidak pernah keluar dari Indonesia.", langkah: [
    L("bank-lokal", "Setor rupiah", "Rupiah disetor ke exchange lokal lewat virtual account. Nasabah sudah melewati KYC.", "Mutasi bank dan catatan setoran exchange.", "Belum ada pajak."),
    N("lokal", "Beli dan jual", "Jual beli terjadi di order book exchange. Transaksinya tidak tercatat di blockchain.", "Catatan internal exchange (off-chain) dan laporan ke OJK.", "PPh 22 final 0,21% dipotong saat menjual."),
    L("lokal-bank", "Tarik rupiah", "Hasil penjualan ditarik kembali ke rekening bank.", "Mutasi bank dan bukti pungut di Coretax.", "Tidak ada pajak tambahan; harta akhir tahun dilaporkan di SPT.")] },
  { id: "simpan-sendiri", tingkat: 1, nama: "Simpan sendiri di wallet pribadi", ringkas: "Kripto dibeli di exchange lokal lalu disimpan di wallet milik sendiri.", langkah: [
    L("bank-lokal", "Setor rupiah", "Rupiah masuk ke exchange lokal dan dibelikan kripto.", "Mutasi bank dan KYC.", "Belum ada pajak saat membeli."),
    L("lokal-wallet", "Tarik ke wallet", "Kripto ditarik ke wallet pribadi. Exchange menyimpan hash penarikannya.", "Hash transaksi menghubungkan akun KYC dengan alamat wallet.", "Pemindahan ke wallet sendiri bukan penjualan."),
    N("wallet", "Disimpan", "Kripto disimpan di luar exchange, kadang bertahun-tahun.", "Saldo terlihat di blockchain; pemiliknya hanya diketahui lewat hash penarikan.", "Saldo akhir tahun wajib dicantumkan sebagai harta di SPT."),
    L("wallet-lokal", "Kembali ke exchange", "Untuk dicairkan, kripto disetor lagi ke exchange lokal.", "Deposit on-chain ke alamat setoran milik nasabah.", "Belum ada pajak sampai dijual."),
    L("lokal-bank", "Jual dan tarik", "Kripto dijual di exchange lokal dan rupiahnya ditarik.", "Bukti pungut dan mutasi bank.", "PPh 22 final 0,21% saat menjual.")] },
  { id: "trading-ln", tingkat: 2, nama: "Trading di exchange luar negeri", ringkas: "Exchange lokal hanya dipakai sebagai pintu masuk dan keluar rupiah.", langkah: [
    L("bank-lokal", "Setor rupiah", "Rupiah disetor ke exchange lokal dan dibelikan USDT.", "Mutasi bank dan KYC lokal.", "Belum ada pajak."),
    L("lokal-ln", "Kirim ke luar negeri", "USDT dikirim ke deposit address milik pengguna di exchange luar negeri. Inilah arus yang diukur situs ini.", "Transfer on-chain dari wallet exchange lokal; data travel rule.", "Pemindahan bukan penjualan."),
    N("ln", "Trading di luar negeri", "Pengguna memperdagangkan kripto, sering dengan futures atau leverage yang tidak tersedia di dalam negeri.", "Hanya exchange luar negeri yang mencatat. Bisa diperoleh lewat CARF mulai 2027.", "PPh 22 final 1%: dipungut bila platform ditunjuk, bila belum disetor sendiri."),
    L("ln-lokal", "Kembali ke Indonesia", "Hasil trading dikirim kembali ke exchange lokal.", "Transfer on-chain masuk ke wallet exchange lokal.", "Pemindahan bukan penjualan."),
    L("lokal-bank", "Cairkan", "Dijual di exchange lokal dan ditarik ke bank.", "Bukti pungut dan mutasi bank.", "PPh 22 final 0,21% atas penjualan di dalam negeri.")] },
  { id: "langsung-ln", tingkat: 2, nama: "Beli langsung di luar negeri", ringkas: "Exchange lokal tidak tersentuh sama sekali, jadi tidak terlihat dari wallet exchange lokal.", langkah: [
    L("bank-ln", "Beli dengan kartu atau agen", "Kripto dibeli langsung di exchange luar negeri memakai kartu debit, kartu kredit, atau agen pembayaran.", "Transaksi kartu atau transfer agen di sisi bank Indonesia.", "Belum ada pajak saat membeli."),
    N("ln", "Trading", "Kripto diperdagangkan di platform luar negeri.", "Hanya platform luar negeri yang mencatat.", "PPh 22 final 1% atas penjualan."),
    L("ln-p2p", "Jual lewat P2P", "Kripto dijual kepada pengguna lain lewat fitur P2P platform itu. Kripto berpindah di dalam platform.", "Catatan P2P platform luar negeri.", "Kewajiban PPh tetap ada pada penjual."),
    L("p2p-bank", "Terima rupiah", "Pembeli mentransfer rupiah langsung ke rekening penjual.", "Mutasi bank dengan keterangan yang sering samar.", "Tidak ada pemungut di sepanjang jalur ini.")] },
  { id: "dibayar", tingkat: 2, nama: "Dibayar dengan kripto", ringkas: "Penjual barang atau jasa menerima kripto sebagai pembayaran, lalu mencairkannya.", langkah: [
    L("wallet-merchant", "Pembeli membayar", "Pembeli mengirim kripto dari wallet-nya ke alamat pembayaran penjual.", "Transfer on-chain ke alamat yang sering dipublikasikan penjual.", "Penjualan barang atau jasa tetap objek PPN dan PPh."),
    L("merchant-lokal", "Penjual mencairkan", "Penjual mengumpulkan pembayaran lalu menyetornya ke exchange lokal.", "Pola banyak setoran kecil masuk, satu setoran besar keluar.", "Peredaran usaha dihitung dari nilai kripto saat diterima."),
    L("lokal-bank", "Jadi rupiah", "Kripto dijual dan rupiahnya ditarik ke rekening usaha.", "Bukti pungut dan mutasi bank.", "PPh 22 final 0,21% atas penjualan kripto, di luar pajak atas penjualan barangnya.")] },
  { id: "upah-usdt", tingkat: 2, nama: "Upah dari luar negeri dalam USDT", ringkas: "Pekerja lepas atau penjual jasa dibayar klien luar negeri dengan stablecoin, lalu menjualnya kepada pembeli lokal.", langkah: [
    L("ln-wallet", "Klien membayar", "Klien di luar negeri membayar jasa dengan USDT, langsung dari akun exchange-nya ke wallet pekerja.", "Transfer on-chain dari wallet exchange luar negeri; faktur atau kontrak jasa di sisi pekerja.", "Imbalan jasa adalah penghasilan biasa (tarif Pasal 17), bukan PPh final."),
    N("wallet", "Ditahan sebagai dolar", "Sebagian USDT disimpan sebagai tabungan dolar, sebagian dijual saat butuh rupiah.", "Saldo USDT terlihat di blockchain tanpa nama pemilik.", "Saldo akhir tahun dicantumkan sebagai harta."),
    L("wallet-p2p", "Dijual ke pembeli lokal", "USDT dijual kepada pembeli di Indonesia secara P2P, tanpa melewati exchange lokal.", "Transfer USDT ke alamat pembeli; tidak ada bukti pungut.", "Selisih kurs saat dijual juga penghasilan."),
    L("p2p-bank", "Rupiah diterima", "Pembeli mentransfer rupiah ke rekening pekerja.", "Mutasi masuk berulang dari pengirim yang berbeda-beda.", "Tanpa pemotong maupun pemungut; seluruhnya dilaporkan sendiri di SPT.")] },
  { id: "memutar", tingkat: 3, nama: "Memutar lewat wallet dan P2P", ringkas: "Satu hop tambahan lewat wallet pribadi, lalu keluar lewat P2P agar tidak kembali ke exchange lokal.", langkah: [
    L("bank-lokal", "Setor rupiah", "Rupiah masuk ke exchange lokal dan dibelikan kripto.", "Mutasi bank dan KYC.", "Belum ada pajak."),
    L("lokal-wallet", "Ke wallet pribadi", "Kripto ditarik ke wallet pribadi. Hash penarikannya tersimpan di exchange.", "Hash penarikan menjadi kunci pemadanan.", "Pemindahan bukan penjualan."),
    L("wallet-ln", "Ke exchange luar negeri", "Dari wallet pribadi, dana dikirim ke exchange luar negeri.", "Terlihat di blockchain; heuristik deposit address mengenali tujuannya.", "Belum ada pajak."),
    L("ln-p2p", "Jual lewat P2P", "Hasilnya dijual kepada pembeli di Indonesia lewat P2P.", "Catatan P2P di luar negeri.", "PPh final 1% bila platform ditunjuk; bila belum, setor sendiri."),
    L("p2p-bank", "Rupiah diterima", "Pembeli membayar rupiah langsung ke rekening penjual.", "Mutasi bank dari banyak pengirim berbeda.", "Tanpa pemungut; kepatuhan bergantung pada laporan sendiri.")] },
  { id: "stablecoin", tingkat: 3, nama: "Stablecoin sebagai rekening bayangan", ringkas: "Dana disimpan dan dipakai dalam USDT tanpa pernah kembali ke rupiah lewat exchange.", langkah: [
    L("bank-lokal", "Tukar ke USDT", "Rupiah ditukar menjadi USDT di exchange lokal.", "KYC dan mutasi bank.", "Belum ada pajak."),
    L("lokal-wallet", "Pindah ke TRON", "USDT ditarik ke wallet di jaringan TRON yang biayanya murah.", "Hash penarikan dan transfer USDT di TRON.", "Bukan penjualan."),
    N("wallet", "Disimpan seperti tabungan dolar", "Saldo USDT dipakai seperti rekening dolar: disimpan, dikirim, atau dipinjamkan.", "Seluruh transfer USDT di TRON terbuka, tetapi tanpa identitas.", "Saldo wajib dilaporkan sebagai harta."),
    L("wallet-p2p", "Dipakai membayar", "USDT dipakai langsung untuk membayar pihak lain atau dijual secara OTC.", "Transfer on-chain dan mutasi bank lawan transaksi.", "Keuntungan selisih kurs adalah penghasilan."),
    L("p2p-bank", "Cair bila perlu", "Bila akhirnya dicairkan, rupiah masuk lewat transfer bank biasa.", "Mutasi bank.", "Tanpa pemungut.")] },
  { id: "parkir-ln", tingkat: 3, nama: "Hasil diparkir di luar negeri", ringkas: "Keuntungan tidak pernah kembali sebagai kripto; ditarik sebagai uang di luar negeri.", langkah: [
    L("lokal-ln", "Kirim ke luar negeri", "Kripto dikirim dari exchange lokal ke exchange luar negeri.", "Transfer on-chain yang diukur situs ini.", "Bukan penjualan."),
    L("ln-bankln", "Tarik sebagai uang", "Setelah dijual, uangnya ditarik ke rekening bank atau kartu kripto di luar negeri.", "Catatan exchange dan bank luar negeri.", "PPh final 1% atas penjualan di platform luar negeri."),
    N("bankln", "Disimpan di luar negeri", "Dana dibiarkan di rekening luar negeri atau dibelanjakan dengan kartu.", "Saldo rekening dilaporkan ke DJP lewat pertukaran CRS dari negara mitra.", "Harta di luar negeri tetap wajib dilaporkan di SPT."),
    L("bankln-bank", "Pulang sewaktu-waktu", "Sebagian dana ditransfer ke rekening di Indonesia.", "Transfer masuk tercatat di bank penerima dan dilaporkan ke PPATK sebagai transfer dana dari luar negeri.", "Sumber dana diuji terhadap SPT.")] },
  { id: "defi", tingkat: 3, nama: "Imbal hasil di DeFi", ringkas: "Kripto ditaruh di protokol DeFi untuk staking, pinjam-meminjam, atau penyedia likuiditas.", langkah: [
    L("lokal-wallet", "Ke wallet pribadi", "Kripto ditarik dari exchange lokal.", "Hash penarikan.", "Bukan penjualan."),
    L("wallet-dex", "Masuk ke protokol", "Kripto disetor ke kontrak staking, lending, atau pool likuiditas.", "Interaksi dengan smart contract terlihat di blockchain.", "Belum ada pajak saat menyetor."),
    N("dex", "Menghasilkan imbalan", "Protokol membayar bunga, reward, atau token baru secara berkala.", "Setiap pembayaran reward tercatat on-chain.", "Imbalan adalah penghasilan yang tidak dipotong final; dilaporkan sendiri."),
    L("dex-wallet", "Ditarik kembali", "Pokok dan imbalan ditarik ke wallet.", "Transfer dari kontrak ke wallet.", "Keuntungan dihitung saat diterima atau dijual."),
    L("wallet-lokal", "Dicairkan", "Dikirim kembali ke exchange lokal untuk dijual.", "Setoran on-chain ke exchange lokal.", "PPh 22 final 0,21% saat dijual.")] },
  { id: "judol", tingkat: 4, nama: "Dana judi daring dibawa ke luar negeri", ringkas: "Setoran pemain dikumpulkan lewat QRIS dan rekening penampung, ditukar ke USDT oleh broker OTC, lalu dikirim ke luar negeri.", langkah: [
    L("bank-p2p", "Setoran ke rekening penampung", "Pemain menyetor lewat QRIS merchant fiktif atau rekening hasil jual beli. PPATK mencatat 88,6% frekuensi setoran judi daring triwulan I 2026 memakai QRIS.", "Mutasi bank dan data merchant QRIS; laporan transaksi mencurigakan ke PPATK.", "Penghasilan bandar dari mana pun asalnya tetap objek PPh (UU PPh Pasal 4 ayat 1)."),
    L("p2p-wallet", "Ditukar ke USDT", "Broker OTC menerima rupiah di rekening penampung dan mengirim USDT, biasanya di jaringan TRON.", "Transfer USDT dari wallet broker yang melayani banyak klien; pola volume besar dan berulang.", "Tanpa pemungut. Broker OTC sendiri menjalankan usaha yang penghasilannya wajib dilaporkan."),
    L("wallet-ln", "Dikirim ke luar negeri", "USDT dikirim ke exchange atau wallet pengelola di luar negeri. PPATK menyebut sekitar Rp28 triliun dana judi daring 2024 keluar dengan cara ini.", "Transfer on-chain yang bisa dikenali heuristik deposit address; data travel rule bila lewat exchange.", "Indikasi tindak pidana asal; DJP berkoordinasi dengan PPATK dan penegak hukum."),
    L("ln-bankln", "Dicairkan di luar negeri", "USDT dijual dan dananya ditarik ke rekening di luar negeri.", "Catatan exchange luar negeri; permintaan informasi atau CARF.", "Pemulihan aset lewat UU 8/2010; pajaknya dapat ditetapkan atas aset yang dirampas.")] },
  { id: "mixer", tingkat: 4, nama: "Mixer sebelum keluar", ringkas: "Hubungan antara wallet asal dan tujuan diputus dengan mixer sebelum dana dikirim ke luar negeri.", langkah: [
    L("lokal-wallet", "Ke wallet pribadi", "Kripto ditarik dari exchange lokal.", "Hash penarikan.", "Bukan penjualan."),
    L("wallet-mixer", "Masuk mixer", "Dana disetor ke kontrak mixer dalam pecahan standar.", "Setoran ke kontrak mixer terlihat jelas dan bisa ditandai.", "Tidak mengubah kewajiban pajak; menjadi indikator risiko."),
    L("mixer-wallet", "Keluar ke alamat baru", "Setelah jeda, dana ditarik ke alamat baru yang tampak tidak berhubungan.", "Penarikan terlihat, tetapi asal setorannya tidak dapat dipastikan.", "Tidak ada perubahan."),
    L("wallet-ln", "Ke exchange luar negeri", "Alamat baru mengirim dana ke exchange luar negeri.", "Exchange luar negeri bisa menolak dana dari mixer dan tetap menyimpan KYC-nya.", "PPh final 1% atas penjualan di sana."),
    L("ln-bankln", "Dicairkan di luar negeri", "Dana dijual dan ditarik ke bank luar negeri.", "Catatan exchange dan bank luar negeri; CRS.", "Harta di luar negeri wajib dilaporkan.")] },
  { id: "lompat-chain", tingkat: 4, nama: "Ganti aset dan lompat chain", ringkas: "Aset ditukar di DEX lalu dipindah ke chain lain, sehingga penelusuran harus berpindah blockchain.", langkah: [
    L("lokal-wallet", "Ke wallet pribadi", "ETH ditarik dari exchange lokal.", "Hash penarikan.", "Bukan penjualan."),
    L("wallet-dex", "Swap di DEX", "ETH ditukar menjadi USDT tanpa KYC.", "Swap tercatat on-chain; jenis aset yang ditelusuri berubah.", "Tukar-menukar kripto menimbulkan keuntungan yang harus dilaporkan sendiri."),
    L("dex-wallet", "Kembali ke wallet", "USDT hasil swap masuk ke wallet.", "Transfer dari kontrak DEX.", "Tidak ada perubahan."),
    L("wallet-bridge", "Masuk bridge", "USDT dikunci di bridge di Ethereum.", "Setoran ke kontrak bridge terlihat.", "Bukan penjualan."),
    L("bridge-ln", "Muncul di chain lain", "Versi setara diterbitkan di chain lain dan dikirim ke exchange luar negeri.", "Nilai dan waktu setoran dan penarikan bridge bisa dicocokkan lintas chain.", "PPh final 1% bila dijual di platform luar negeri.")] },
  { id: "lapisan", tingkat: 4, nama: "Lapisan lengkap", ringkas: "Gabungan hampir semua teknik dalam satu perjalanan. Pola seperti ini lazim pada pencucian uang.", langkah: [
    L("bank-lokal", "Masuk", "Rupiah masuk ke exchange lokal.", "KYC dan mutasi bank.", "Belum ada pajak."),
    L("lokal-wallet", "Ke wallet pertama", "Kripto ditarik ke wallet pribadi.", "Hash penarikan.", "Bukan penjualan."),
    L("wallet-mixer", "Mixer", "Dana diaduk di mixer.", "Setoran ke mixer terlihat.", "Indikator risiko tinggi."),
    L("mixer-wallet", "Alamat baru", "Dana keluar ke alamat baru.", "Hubungan langsung terputus.", "Tidak ada perubahan."),
    L("wallet-bridge", "Bridge", "Dana dipindah ke chain lain.", "Setoran dan penarikan bridge bisa dicocokkan.", "Bukan penjualan."),
    L("bridge-ln", "Exchange luar negeri", "Dana tiba di exchange luar negeri dan dijual.", "KYC di luar negeri; CARF mulai 2027.", "PPh final 1%."),
    L("ln-bankln", "Bank luar negeri", "Uang ditarik ke rekening di luar negeri.", "CRS dari negara mitra.", "Harta wajib dilaporkan."),
    L("bankln-bank", "Kembali ke Indonesia", "Dana pulang sebagai transfer dari luar negeri, misalnya disamarkan sebagai investasi atau pinjaman.", "Bank dan PPATK mencatat transfer masuk.", "Diuji dengan metode tidak langsung dalam pemeriksaan; bila ada indikasi pidana, UU 8/2010.")] },
];

function panah(ctx, dari, ke, warna) {
  const a = Math.atan2(ke.y - dari.y, ke.x - dari.x), u = 8;
  ctx.fillStyle = warna; ctx.beginPath(); ctx.moveTo(ke.x, ke.y);
  ctx.lineTo(ke.x - u * Math.cos(a - 0.45), ke.y - u * Math.sin(a - 0.45)); ctx.lineTo(ke.x - u * Math.cos(a + 0.45), ke.y - u * Math.sin(a + 0.45)); ctx.closePath(); ctx.fill();
}

export function petaRamp(figura) {
  const isi = bingkai(figura, { judul: "Peta jalur uang dan kripto" });
  const kanvas = el("canvas", { class: "peraga-kanvas", role: "img", "aria-label": "Peta jalur uang dan kripto antara bank, exchange lokal, P2P, wallet pribadi, DEX, bridge, mixer, dan exchange luar negeri" });
  const tingkatEl = el("div", { class: "peraga-pilih", role: "tablist", "aria-label": "Tingkat" });
  const ruteEl = el("div", { class: "peraga-pilih kedua", role: "group", "aria-label": "Skenario" });
  const ringkasEl = el("p", { class: "peraga-ringkas" });
  const kartuEl = el("div", { class: "peraga-kartu-wadah", "aria-live": "polite" });
  const infoEl = el("div", { class: "peraga-info" });
  const legenda = el("div", { class: "peraga-legenda", "aria-hidden": "true" }, el("span", { "data-w": "fiat" }, "Uang"), el("span", { "data-w": "kripto" }, "Kripto"), el("span", { "data-w": "batas" }, "Batas wilayah"));
  const S = { rute: null, i: 0, p: 0, fokus: null, ambien: [], sisa: Object.fromEntries(SISI.map((x) => [x.id, Math.random()])) };
  let pg;
  const pm = pemutar({ jumlah: 0, ubah: (i) => { S.i = i; S.p = 0; tulisKartu(); pg?.gambarUlang(); }, onJeda: (j) => { if (!j) S.p = 0; } });
  isi.append(el("div", { class: "peraga-pilihan" }, tingkatEl, ruteEl), ringkasEl,
    el("div", { class: "peraga-badan peta-lebar" }, el("div", { class: "peraga-layar" }, kanvas, legenda), el("div", { class: "peraga-samping" }, pm.akar, kartuEl, infoEl)));
  pm.pasangKunci(figura);

  const titikSisi = (x, t, k, ky) => {
    const a = SIMPUL[x.a], b = SIMPUL[x.b];
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, dx = b.x - a.x, dy = b.y - a.y, Ln = Math.hypot(dx, dy) || 1;
    const q = bezier(a, { x: mx + (-dy / Ln) * x.lengkung, y: my + (dx / Ln) * x.lengkung }, b, t);
    return { x: q.x * k, y: q.y * ky };
  };
  const tulisInfo = (id) => {
    const n = SIMPUL[id];
    infoEl.replaceChildren(n ? kartuLangkah({ judul: n.nama, teks: n.sub, jejak: n.jejak, pajak: n.pajak }) : el("p", { class: "peraga-petunjuk" }, "Klik sebuah titik di peta untuk melihat jejak data dan perlakuan pajaknya."));
  };
  const tulisKartu = () => {
    if (!S.rute) { kartuEl.replaceChildren(); return; }
    const l = S.rute.langkah[S.i];
    kartuEl.replaceChildren(kartuLangkah({ judul: `${S.i + 1}. ${l.judul}`, teks: l.teks, jejak: l.jejak, pajak: l.pajak }));
  };
  const pilihRute = (r) => {
    S.rute = r; S.i = 0; S.p = 0;
    ruteEl.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.id === r?.id)));
    ringkasEl.textContent = r ? r.ringkas : "Semua jalur yang lazim dipakai berjalan bersamaan. Pilih tingkat lalu skenario untuk mengikutinya langkah demi langkah.";
    pm.akar.hidden = !r;
    pm.setJumlah(r ? r.langkah.length : 0);
    tulisKartu(); pg?.gambarUlang();
  };
  const pilihTingkat = (t) => {
    tingkatEl.querySelectorAll("button").forEach((b) => b.setAttribute("aria-selected", String(Number(b.dataset.t) === t)));
    const daftar = RUTE.filter((r) => r.tingkat === t);
    ruteEl.replaceChildren(...daftar.map((r) => el("button", { type: "button", "data-id": r.id, "aria-pressed": "false", onclick: () => pilihRute(r) }, r.nama)));
    ruteEl.hidden = !t;
    pilihRute(daftar[0] || null);
  };
  tingkatEl.append(el("button", { type: "button", role: "tab", "data-t": 0, onclick: () => pilihTingkat(0) }, "Semua jalur"),
    ...Object.entries(TINGKAT).map(([t, n]) => el("button", { type: "button", role: "tab", "data-t": t, onclick: () => pilihTingkat(Number(t)) }, el("b", {}, t), n)));
  const posisi = (e) => { const r = kanvas.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * 1000, y: ((e.clientY - r.top) / r.height) * 560 }; };
  const kena = (p) => Object.entries(SIMPUL).find(([, n]) => Math.hypot(n.x - p.x, (n.y - p.y) * 1.3) < 48);
  kanvas.addEventListener("click", (e) => { const h = kena(posisi(e)); S.fokus = h ? h[0] : null; tulisInfo(S.fokus); pg.gambarUlang(); });
  kanvas.addEventListener("pointermove", (e) => { kanvas.style.cursor = kena(posisi(e)) ? "pointer" : "default"; });
  isi.append(el("div", { class: "sr" }, ...Object.entries(SIMPUL).map(([id, n]) => el("button", { type: "button", onclick: () => { S.fokus = id; tulisInfo(id); pg.gambarUlang(); } }, `Info ${n.nama}`))));

  pg = panggung(kanvas, (s, dt) => {
    const { ctx, W, H, k, ky } = s;
    ctx.clearRect(0, 0, W, H);
    const kecil = W < 560;
    const b1 = 495 * k, b2 = 635 * k;
    ctx.fillStyle = "rgba(76,155,255,.05)"; ctx.fillRect(0, 0, b1, H);
    ctx.fillStyle = "rgba(255,255,255,.025)"; ctx.fillRect(b1, 0, b2 - b1, H);
    ctx.fillStyle = "rgba(228,106,46,.045)"; ctx.fillRect(b2, 0, W - b2, H);
    ctx.save(); ctx.setLineDash([3, 6]); ctx.strokeStyle = "rgba(255,255,255,.2)"; ctx.lineWidth = 1;
    for (const x of [b1, b2]) { ctx.beginPath(); ctx.moveTo(x, 8); ctx.lineTo(x, H - 8); ctx.stroke(); }
    ctx.restore();
    const fz = Math.max(9, 11 * k);
    tulis(ctx, "INDONESIA", 8, H - 12, { ukuran: fz, tebal: 700, rata: "left" });
    tulis(ctx, kecil ? "TANPA NEGARA" : "TANPA YURISDIKSI", (b1 + b2) / 2, H - 12, { ukuran: fz, tebal: 700 });
    tulis(ctx, "LUAR NEGERI", W - 8, H - 12, { ukuran: fz, tebal: 700, rata: "right" });

    const rute = S.rute, aktif = new Set(rute ? rute.langkah.filter((l) => l.s).map((l) => l.s) : []);
    const kini = rute?.langkah[S.i];
    for (const x of SISI) {
      const dipakai = !rute || aktif.has(x.id);
      const sekarang = kini?.s === x.id;
      const warna = sekarang ? (x.jenis === "fiat" ? WARNA.fiat : WARNA.kripto) : dipakai ? "rgba(255,255,255,.17)" : "rgba(255,255,255,.04)";
      ctx.strokeStyle = warna; ctx.lineWidth = sekarang ? 2.4 : 1.1;
      ctx.setLineDash(x.jenis === "fiat" ? [5, 5] : []);
      ctx.beginPath();
      for (let i = 0; i <= 28; i++) { const q = titikSisi(x, i / 28, k, ky); i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); }
      ctx.stroke();
      if (sekarang) { ctx.setLineDash([]); panah(ctx, titikSisi(x, 0.86, k, ky), titikSisi(x, 0.93, k, ky), warna); }
    }
    ctx.setLineDash([]);
    const gerak = !kurangi();
    if (!rute) {
      if (gerak) for (const x of SISI) { S.sisa[x.id] += dt * 0.32; while (S.sisa[x.id] >= 1) { S.sisa[x.id] -= 1; S.ambien.push({ x, t: 0, v: 0.16 + Math.random() * 0.08 }); } }
      if (!gerak && !S.ambien.length) for (const x of SISI) for (let i = 1; i < 3; i++) S.ambien.push({ x, t: i / 3, v: 0 });
      for (const p of S.ambien) p.t += dt * p.v;
      S.ambien = S.ambien.filter((p) => p.t < 1);
      // jejak pendek di belakang setiap partikel supaya arah aliran terbaca
      for (const p of S.ambien) {
        const w = p.x.jenis === "fiat" ? WARNA.fiat : WARNA.kripto, a = Math.min(1, Math.sin(Math.PI * p.t) * 1.4);
        for (let j = 0; j < 4; j++) partikel(ctx, titikSisi(p.x, Math.max(0, p.t - j * 0.018), k, ky), w, a * (1 - j / 4) * 0.85, Math.max(1.2, 2.8 - j * 0.45));
      }
    } else if (kini) {
      const durasi = 2.4 / pm.S.cepat, jeda = 1.8 / pm.S.cepat;
      if (gerak && pm.S.jalan) { S.p += dt; if (S.p > durasi + jeda) pm.maju(); }
      const t = gerak ? Math.min(1, S.p / durasi) : 0.65;
      if (kini.s) {
        const x = PETA_SISI[kini.s];
        for (let j = 0; j < 8; j++) partikel(ctx, titikSisi(x, Math.max(0, lembut(t) - j * 0.022), k, ky), x.jenis === "fiat" ? WARNA.fiat : WARNA.kripto, (1 - j / 8) * 0.95, 3.6 - j * 0.3);
      } else {
        const n = SIMPUL[kini.n], r = (20 + 8 * Math.sin(s.t * 4)) * Math.max(0.7, k);
        bulatan(ctx, n.x * k, n.y * ky, r, null, "rgba(76,155,255,.6)", 2);
        for (let j = 0; j < 6; j++) { const a = s.t * 2 + (j * Math.PI) / 3; partikel(ctx, { x: n.x * k + Math.cos(a) * r, y: n.y * ky + Math.sin(a) * r }, WARNA.kripto, 0.8, 2.2); }
      }
    }
    const f1 = Math.max(11, 14.5 * k), f2 = Math.max(9.5, 11.5 * k);
    for (const [id, n] of Object.entries(SIMPUL)) {
      const x = n.x * k, y = n.y * ky, r = Math.max(7, 12 * k);
      const dipakai = !rute || rute.langkah.some((l) => (l.s || l.n).split("-").includes(id));
      ctx.globalAlpha = dipakai ? 1 : 0.3;
      if (S.fokus === id) bulatan(ctx, x, y, r + 9, "rgba(76,155,255,.22)");
      bulatan(ctx, x, y, r, n.sisi === "ln" ? "#3A2518" : n.sisi === "batas" ? "#1F2C3D" : "#12304F", "rgba(255,255,255,.6)");
      const pos = kecil && n.labelKecil ? n.labelKecil : kecil && n.label === "kanan" ? "bawah" : n.label;
      // label "atas"/"kiri": nama dan keterangan sepenuhnya di atas lingkaran (keterangan tidak lagi menimpa simpul)
      let [lx, ly, rata] = pos === "kiri" ? [x - r + 2, y - r - f2 * 1.25 - f1 * 0.7 - 6, "left"] : pos === "kanan" ? [x + r + 10, y - 6, "left"] : pos === "bawah" ? [x, y + r + f1 * 0.95, "center"] : [x, y - r - f2 * 1.25 - f1 * 0.7 - 6, "center"];
      // jaga label tetap di dalam kanvas (di layar sempit label di tepi sempat terpotong)
      ctx.font = `700 ${f1}px Jakarta, system-ui`;
      const lb = Math.max(ctx.measureText(kecil && n.namaKecil ? n.namaKecil : n.nama).width, (ctx.font = `500 ${f2}px Jakarta, system-ui`, ctx.measureText(kecil && n.subKecil ? n.subKecil : n.sub).width));
      if (rata === "center") lx = Math.min(Math.max(lx, lb / 2 + 4), W - lb / 2 - 4);
      else lx = Math.min(Math.max(lx, 4), W - lb - 4);
      // latar tipis di belakang label supaya garis yang lewat tidak memotong teks
      {
        const x0 = rata === "center" ? lx - lb / 2 : lx, tg = f1 * 0.62 + f2 * 1.25 + 8;
        ctx.save(); ctx.fillStyle = "rgba(11,27,46,.78)"; ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(x0 - 5, ly - f1 * 0.72, lb + 10, tg, 5) : ctx.rect(x0 - 5, ly - f1 * 0.72, lb + 10, tg);
        ctx.fill(); ctx.restore();
      }
      tulis(ctx, kecil && n.namaKecil ? n.namaKecil : n.nama, lx, ly, { ukuran: f1, tebal: 700, warna: WARNA.teks, rata });
      tulis(ctx, kecil && n.subKecil ? n.subKecil : n.sub, lx, ly + f1 * 0.62 + f2 * 0.62, { ukuran: f2, tebal: 500, rata });
      ctx.globalAlpha = 1;
    }
  }, { rasio: (w, p) => (p ? 0.56 : w < 560 ? 1.05 : 0.56), tinggiMaya: 560, figura });

  pilihTingkat(0); tulisInfo(null);
}

// ---------------------------------------------------------------------------
// 2. Peragaan teknik pengaburan

const TEKNIK = [
  { id: "banyak", tingkat: 1, nama: "Banyak alamat", sulit: 1, kerja: "Dana dipecah ke puluhan alamat baru, lalu dikumpulkan lagi di alamat lain. Membuat alamat baru tidak perlu izin siapa pun.", terlihat: "Semua pecahan tetap terhubung lewat transaksi yang tercatat. Pola sebar lalu kumpul ini khas.", telusur: "Heuristik pengelompokan alamat dan analisis graf menggabungkan alamat-alamat itu kembali." },
  { id: "peel", tingkat: 1, nama: "Peel chain", sulit: 2, kerja: "Saldo besar dipindah berantai dari alamat ke alamat. Di setiap langkah sedikit dana dikupas ke tujuan lain.", terlihat: "Rantainya panjang tetapi teratur. Setiap kupasan yang berakhir di exchange membuka peluang permintaan data KYC.", telusur: "Ikuti saldo terbesar di setiap hop; tandai kupasan yang masuk ke deposit address exchange." },
  { id: "swap", tingkat: 2, nama: "Swap di DEX", sulit: 2, kerja: "Satu token ditukar dengan token lain di bursa terdesentralisasi tanpa KYC, sehingga jenis aset yang ditelusuri berubah.", terlihat: "Swap tercatat lengkap: alamat, pool, jumlah masuk dan keluar.", telusur: "Baca log event swap di kontrak pool untuk menyambung jejak dari token lama ke token baru." },
  { id: "hop", tingkat: 2, nama: "Chain-hopping", sulit: 3, kerja: "Dana dipindah ke blockchain lain lewat bridge, misalnya dari Ethereum ke TRON, sering sekalian ditukar asetnya.", terlihat: "Bridge mencatat setoran di chain asal dan penarikan di chain tujuan.", telusur: "Cocokkan nilai dan waktu setoran–penarikan bridge lintas chain; beberapa bridge menyimpan ID transfer." },
  { id: "mixer", tingkat: 3, nama: "Mixer", sulit: 4, kerja: "Dana dari banyak pengirim masuk ke satu kolam, diaduk, lalu keluar ke alamat baru dengan jeda acak. Contoh paling dikenal di Ethereum adalah Tornado Cash. Sanksi AS atasnya dicabut Maret 2025 setelah pengadilan banding memutus smart contractnya tidak dapat disanksi, tetapi salah satu pendirinya dinyatakan bersalah pada Agustus 2025 atas persekongkolan menjalankan usaha pengiriman uang tanpa izin.", terlihat: "Alamat yang menyetor ke mixer dan alamat yang menarik darinya. Penarikan tak lama setelah setoran dengan nominal sama tetap bisa dicocokkan.", telusur: "Analisis waktu dan nominal, kebiasaan biaya gas, dan perilaku setelah penarikan. Hasilnya probabilistik." },
  { id: "coinjoin", tingkat: 3, nama: "CoinJoin", sulit: 4, kerja: "Beberapa pengguna menggabungkan input dalam satu transaksi Bitcoin dan menerima output bernilai sama.", terlihat: "Pola output bernilai sama sangat khas, sehingga transaksinya mudah ditandai. Output kembalian sering membuka kembali jejak.", telusur: "Tandai transaksi CoinJoin, lalu ikuti output kembalian dan penggabungan output di transaksi berikutnya." },
  { id: "privasi", tingkat: 4, nama: "Privacy coin", sulit: 5, kerja: "Aset seperti Monero menyembunyikan pengirim, penerima, dan nilai transaksi secara bawaan.", terlihat: "Hampir tidak ada di blockchain-nya. Yang terlihat hanya titik masuk dan keluar di exchange yang memperdagangkannya.", telusur: "Fokus pada on-ramp dan off-ramp: exchange yang menukar Monero dengan aset lain menyimpan KYC dan riwayat penukaran." },
  { id: "nominee", tingkat: 4, nama: "Akun pinjam nama", sulit: 4, kerja: "Akun exchange dibuka memakai identitas orang lain, sehingga KYC menunjuk ke orang yang salah.", terlihat: "Banyak akun berbeda menarik ke alamat yang sama, atau memakai perangkat dan rekening bank yang sama.", telusur: "Analisis jaringan akun bersama exchange dan OJK: alamat penarikan, perangkat, dan rekening yang dipakai bersama." },
  { id: "qris", tingkat: 2, nama: "Merchant fiktif dan rekening penampung", sulit: 3, kerja: "Uang dikumpulkan lewat QRIS milik usaha fiktif atau rekening hasil jual beli, lalu dipindah ke rekening penampung sebelum ditukar ke kripto. Pola ini dilaporkan PPATK pada setoran judi daring.", terlihat: "Banyak pembayaran kecil ke merchant yang usahanya tidak jelas, lalu dana mengalir ke satu rekening yang sama.", telusur: "Data merchant QRIS dan mutasi rekening dari bank; cocokkan waktu pemindahan ke rekening penampung dengan pembelian kripto di exchange atau OTC." },
  { id: "otc", tingkat: 3, nama: "Broker OTC dan jasa penjamin", sulit: 4, kerja: "Broker menerima rupiah atau uang tunai di satu tempat dan mengirim USDT di tempat lain, sering diiklankan lewat grup Telegram dengan platform penjamin sebagai escrow. Chainalysis memperkirakan jaringan pencucian berbahasa Tionghoa saja memproses US$16,1 miliar pada 2025.", terlihat: "Dua jejak yang terpisah: mutasi rekening penampung dan transfer USDT dari wallet broker ke banyak penerima.", telusur: "Kelompokkan wallet broker dari volume dan lawan transaksinya, lalu cocokkan waktu dan nominal transfer USDT dengan mutasi rekening penampung." },
  { id: "penerus", tingkat: 4, nama: "Exchange penerus dan token pengganti", sulit: 3, kerja: "Saat exchange disanksi atau disita, operatornya membuka exchange baru dan memindahkan saldo nasabah lewat token lain. Garantex, misalnya, dilanjutkan oleh Grinex, dan saldo nasabah dipindah lewat stablecoin rubel A7A5.", terlihat: "Pemindahan dari wallet exchange lama ke wallet penerus tercatat on-chain, kadang dimulai beberapa minggu sebelum penindakan.", telusur: "Ikuti wallet panas exchange lama ke penerusnya. Daftar sanksi OFAC, Inggris, dan Uni Eropa memberi titik awal alamat." },
  { id: "lapisan", tingkat: 4, nama: "Lapisan gabungan", sulit: 5, kerja: "Beberapa teknik dirangkai: pecah ke banyak alamat, swap, bridge, mixer, lalu masuk exchange luar negeri.", terlihat: "Setiap lapisan meninggalkan jejaknya sendiri. Makin banyak lapisan, makin banyak titik yang bisa dicocokkan.", telusur: "Telusuri per lapisan dengan teknik masing-masing, lalu gabungkan dengan data off-chain di titik masuk dan keluar." },
];
const WARNA_ASAL = ["#4C9BFF", "#E46A2E", "#2FC4AE", "#D08ACB", "#F5C542"];

export function peragaPengaburan(figura) {
  const isi = bingkai(figura, { judul: "Teknik pengaburan jejak" });
  const kanvas = el("canvas", { class: "peraga-kanvas", role: "img", "aria-label": "Peragaan teknik pengaburan jejak dana kripto" });
  const tingkatEl = el("div", { class: "peraga-pilih", role: "tablist", "aria-label": "Tingkat kesulitan" });
  const teknikEl = el("div", { class: "peraga-pilih kedua", role: "group", "aria-label": "Teknik" });
  const ket = el("div", { class: "peraga-ket tiga", "aria-live": "polite" });
  const jedaB = el("button", { type: "button", class: "pm-tombol utama", "aria-label": "Jeda" }, "❚❚");
  isi.append(el("div", { class: "peraga-pilihan" }, tingkatEl, teknikEl), el("div", { class: "peraga-layar lebar" }, kanvas, el("div", { class: "peraga-kendali-kecil" }, jedaB)), ket);
  const S = { tek: TEKNIK[0], butir: [], jam: 0 };
  let pg;
  const tulisKet = () => {
    const t = S.tek;
    ket.replaceChildren(
      el("div", {}, el("h4", {}, "Cara kerja"), el("p", {}, t.kerja), el("div", { class: "meter-sulit", "aria-label": `Tingkat kesulitan menelusuri ${t.sulit} dari 5` }, el("span", {}, "Sulit ditelusuri"), ...Array.from({ length: 5 }, (_, i) => el("i", { class: i < t.sulit ? "isi" : null })))),
      el("div", { class: "terlihat" }, el("h4", {}, "Yang tetap terlihat"), el("p", {}, t.terlihat)),
      el("div", { class: "telusur" }, el("h4", {}, "Cara menelusuri"), el("p", {}, t.telusur)));
  };
  const pilihTek = (t) => {
    S.tek = t; S.butir = []; S.jam = 0;
    teknikEl.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.id === t.id)));
    tulisKet(); pg?.gambarUlang();
  };
  const pilihTingkat = (n) => {
    tingkatEl.querySelectorAll("button").forEach((b) => b.setAttribute("aria-selected", String(Number(b.dataset.t) === n)));
    const daftar = TEKNIK.filter((t) => t.tingkat === n);
    teknikEl.replaceChildren(...daftar.map((t) => el("button", { type: "button", "data-id": t.id, onclick: () => pilihTek(t) }, t.nama)));
    pilihTek(daftar[0]);
  };
  tingkatEl.append(...Object.entries(TINGKAT).map(([t, n]) => el("button", { type: "button", role: "tab", "data-t": t, onclick: () => pilihTingkat(Number(t)) }, el("b", {}, t), n)));
  jedaB.addEventListener("click", () => { pg.jeda = !pg.jeda; jedaB.textContent = pg.jeda ? "▶" : "❚❚"; jedaB.setAttribute("aria-label", pg.jeda ? "Putar" : "Jeda"); });
  figura.addEventListener("keydown", (e) => { if (e.key === " " && !e.target.matches("input,textarea")) { e.preventDefault(); jedaB.click(); } });

  pg = panggung(kanvas, (s, dt) => {
    const { ctx, W, H, k } = s; const gerak = !kurangi();
    ctx.clearRect(0, 0, W, H);
    S.jam += dt;
    const lbl = (t, x, y, o = {}) => {
      let ukuran = Math.max(10, 12 * k);
      ctx.font = `600 ${ukuran}px Jakarta, system-ui`;
      let w = ctx.measureText(t).width;
      const batas = o.maks ? Math.min(o.maks, W - 12) : W - 12;
      if (w > batas) { ukuran = Math.max(7.5, (ukuran * batas) / w); w = batas; }
      const rata = o.rata || "center", kananMaks = y < 54 ? W - 60 : W - 6;
      let kiri = rata === "center" ? x - w / 2 : rata === "right" ? x - w : x;
      if (kiri + w > kananMaks) kiri = kananMaks - w;
      if (kiri < 6) kiri = 6;
      tulis(ctx, t, rata === "center" ? kiri + w / 2 : rata === "right" ? kiri + w : kiri, y, { ...o, ukuran });
    };
    const f = (siklus, statis = 0.55) => (gerak ? (S.jam % siklus) / siklus : statis);
    const id = S.tek.id, sempit = W < 560;

    if (id === "banyak") {
      const a = { x: 110 * k, y: H / 2 }, z = { x: 890 * k, y: H / 2 }, n = 9;
      const tengah = Array.from({ length: n }, (_, i) => ({ x: 500 * k, y: H * (0.12 + (0.7 * i) / (n - 1)) }));
      tengah.forEach((p) => { ctx.strokeStyle = WARNA.redup; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(p.x, p.y); ctx.lineTo(z.x, z.y); ctx.stroke(); bulatan(ctx, p.x, p.y, 6 * k + 2, "#22344B", WARNA.garis); });
      bulatan(ctx, a.x, a.y, 12 * k + 3, WARNA.kripto); bulatan(ctx, z.x, z.y, 12 * k + 3, "#22344B", "rgba(255,255,255,.5)");
      lbl("Alamat asal", a.x, a.y + 30 * k + 8); lbl("Alamat pengumpul", z.x, z.y + 30 * k + 8); lbl("Puluhan alamat baru", 500 * k, H - 14);
      const t = f(4);
      tengah.forEach((p, i) => {
        if (t < 0.5) { const u = Math.min(1, Math.max(0, t * 2.2 - i * 0.03)); partikel(ctx, { x: a.x + (p.x - a.x) * u, y: a.y + (p.y - a.y) * u }, WARNA.kripto, 1, 2.6); }
        else { const u = Math.min(1, Math.max(0, (t - 0.5) * 2.2 - i * 0.03)); partikel(ctx, { x: p.x + (z.x - p.x) * u, y: p.y + (z.y - p.y) * u }, WARNA.kripto, 1, 2.6); }
      });
    } else if (id === "peel") {
      const n = 7, y0 = H * 0.32, langkah = (780 * k) / (n - 1);
      const titik = Array.from({ length: n }, (_, i) => ({ x: 110 * k + i * langkah, y: y0 + (i % 2 ? 18 : -18) * k }));
      const ex = { x: 500 * k, y: H * 0.84 };
      ctx.save(); ctx.setLineDash([3, 5]); ctx.strokeStyle = "rgba(228,106,46,.22)"; ctx.lineWidth = 1;
      for (let j = 1; j < n - 1; j++) { ctx.beginPath(); for (let u = 0; u <= 20; u++) { const q = bezier(titik[j], { x: titik[j].x, y: ex.y - 60 * k }, ex, u / 20); u ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); } ctx.stroke(); }
      ctx.restore();
      for (let i = 0; i < n - 1; i++) { ctx.strokeStyle = "rgba(255,255,255,.18)"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(titik[i].x, titik[i].y); ctx.lineTo(titik[i + 1].x, titik[i + 1].y); ctx.stroke(); }
      const bw = Math.max(240 * k, 180); kotak(ctx, ex.x - bw / 2, ex.y - 20 * k - 4, bw, 40 * k + 8, 10, "rgba(228,106,46,.12)", "rgba(228,106,46,.6)");
      lbl("Deposit address exchange", ex.x, ex.y, { warna: WARNA.teks });
      const fr = f(7), pos = fr * (n - 1), i = Math.min(n - 2, Math.floor(pos)), t = pos - i;
      titik.forEach((p, j) => bulatan(ctx, p.x, p.y, 8 * k + 1, j <= i ? "#2A3B52" : "#18283A", "rgba(255,255,255,.35)"));
      const q = { x: titik[i].x + (titik[i + 1].x - titik[i].x) * t, y: titik[i].y + (titik[i + 1].y - titik[i].y) * t };
      partikel(ctx, q, WARNA.kripto, 1, 3 + 4 * (1 - ((i + t) / (n - 1)) * 0.7));
      for (let j = 1; j <= i; j++) { const u = Math.min(1, (pos - j) / 1.2); if (u > 0 && u < 1) partikel(ctx, bezier(titik[j], { x: titik[j].x, y: ex.y - 60 * k }, ex, u), WARNA.keluar, 1, 2.2); }
      lbl("Saldo makin kecil di setiap hop", 500 * k, 20);
    } else if (id === "swap") {
      const pool = { x: 500 * k, y: H / 2 }, R = 58 * k;
      bulatan(ctx, pool.x, pool.y, R, "rgba(208,138,203,.08)", "rgba(208,138,203,.5)");
      lbl("Pool DEX", pool.x, pool.y - 8, { warna: WARNA.teks }); lbl("ETH ⇄ USDT", pool.x, pool.y + 12);
      const a = { x: 120 * k, y: H / 2 }, z = { x: 880 * k, y: H / 2 };
      bulatan(ctx, a.x, a.y, 10 * k + 3, "#22344B", WARNA.garis); bulatan(ctx, z.x, z.y, 10 * k + 3, "#22344B", WARNA.garis);
      lbl("Wallet", a.x, a.y + 28 * k + 8); lbl("Wallet yang sama", z.x, z.y + 28 * k + 8);
      const t = f(3.6);
      if (t < 0.45) partikel(ctx, { x: a.x + (pool.x - R - a.x) * lembut(t / 0.45), y: a.y }, WARNA.ungu, 1, 4);
      else if (t < 0.55) { const u = (t - 0.45) / 0.1; partikel(ctx, { x: pool.x + Math.cos(u * 6.3) * R * 0.5, y: pool.y + Math.sin(u * 6.3) * R * 0.5 }, u < 0.5 ? WARNA.ungu : WARNA.fiat, 1, 4); }
      else partikel(ctx, { x: pool.x + R + (z.x - pool.x - R) * lembut((t - 0.55) / 0.45), y: z.y }, WARNA.fiat, 1, 4);
      lbl("ETH masuk", 300 * k, H / 2 - 22 * k, { warna: WARNA.ungu }); lbl("USDT keluar", 700 * k, H / 2 - 22 * k, { warna: WARNA.fiat });
      lbl("Log event Swap: alamat, jumlah masuk, jumlah keluar", 500 * k, H - 16);
    } else if (id === "hop") {
      const jalur = [{ y: H * 0.3, nama: "Ethereum", w: WARNA.kripto }, { y: H * 0.72, nama: "TRON", w: WARNA.merah }];
      jalur.forEach((j) => { ctx.strokeStyle = "rgba(255,255,255,.14)"; ctx.lineWidth = 10 * k; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(90 * k, j.y); ctx.lineTo(910 * k, j.y); ctx.stroke(); lbl(j.nama, 90 * k, j.y - 22 * k, { rata: "left", warna: WARNA.teks }); });
      const bwh = Math.max(80 * k, 56); kotak(ctx, 500 * k - bwh / 2, jalur[0].y - 18 * k, bwh, jalur[1].y - jalur[0].y + 36 * k, 12, "rgba(255,255,255,.06)", "rgba(255,255,255,.35)");
      lbl("Bridge", 500 * k, (jalur[0].y + jalur[1].y) / 2, { warna: WARNA.teks });
      const t = f(5, 0.3); let q, w;
      if (t < 0.4) { q = { x: (90 + (t / 0.4) * 370) * k, y: jalur[0].y }; w = jalur[0].w; }
      else if (t < 0.6) { const u = (t - 0.4) / 0.2; q = { x: 500 * k, y: jalur[0].y + (jalur[1].y - jalur[0].y) * u }; w = u < 0.5 ? jalur[0].w : jalur[1].w; }
      else { q = { x: (540 + ((t - 0.6) / 0.4) * 370) * k, y: jalur[1].y }; w = jalur[1].w; }
      partikel(ctx, q, w, 1, 4);
      if (sempit) { lbl("Setor 25.000 USDT, 10.02", 6, jalur[0].y + 26, { rata: "left" }); lbl("Tarik 24.980 USDT, 10.05", W - 6, jalur[1].y + 26, { rata: "right" }); }
      else { lbl("Setoran 25.000 USDT pukul 10.02", 280 * k, jalur[0].y + 28 * k); lbl("Penarikan 24.980 USDT pukul 10.05", 720 * k, jalur[1].y + 28 * k); }
    } else if (id === "mixer") {
      const pusat = { x: 500 * k, y: H / 2 }, R = 62 * k;
      bulatan(ctx, pusat.x, pusat.y, R, "rgba(255,255,255,.04)", "rgba(255,255,255,.25)");
      lbl("Kolam mixer", pusat.x, pusat.y + R + 18 * k, { warna: WARNA.teks });
      const asal = WARNA_ASAL.map((w, i) => ({ x: 90 * k, y: H * (0.18 + i * 0.16), w }));
      const tujuan = asal.map((a) => ({ x: 910 * k, y: a.y }));
      asal.forEach((a) => bulatan(ctx, a.x, a.y, 7 * k + 2, a.w)); tujuan.forEach((t) => bulatan(ctx, t.x, t.y, 7 * k + 2, "#2A3B52", "rgba(255,255,255,.4)"));
      lbl("Pengirim", 90 * k, 16); lbl("Alamat baru", 910 * k, 16);
      if (gerak && Math.random() < dt * 4) { const i = (Math.random() * 5) | 0; S.butir.push({ fase: 0, t: 0, a: asal[i], w: WARNA_ASAL[i], sudut: Math.random() * 7, tunda: 0.8 + Math.random() * 2.2, j: (Math.random() * 5) | 0 }); }
      if (!gerak && !S.butir.length) for (let i = 0; i < 5; i++) S.butir.push({ fase: 1, t: 0, a: asal[i], w: WARNA_ASAL[i], sudut: i * 1.3, tunda: 1e9, j: i });
      for (const b of S.butir) {
        b.t += dt; let q, w = b.w;
        if (b.fase === 0) { const t = Math.min(1, b.t / 1.4); q = bezier(b.a, { x: 300 * k, y: b.a.y }, pusat, t); if (t >= 1) { b.fase = 1; b.t = 0; } }
        else if (b.fase === 1) { b.sudut += dt * 2.4; q = { x: pusat.x + Math.cos(b.sudut) * R * 0.62, y: pusat.y + Math.sin(b.sudut) * R * 0.62 }; w = "#9FB0C4"; if (b.t > b.tunda) { b.fase = 2; b.t = 0; b.dari = q; } }
        else { const t = Math.min(1, b.t / 1.4); q = bezier(b.dari, { x: 700 * k, y: tujuan[b.j].y }, tujuan[b.j], t); w = "#9FB0C4"; if (t >= 1) b.habis = true; }
        partikel(ctx, q, w, 1, 2.6);
      }
      S.butir = S.butir.filter((b) => !b.habis);
    } else if (id === "coinjoin") {
      const tx = { x: W / 2, y: H / 2, w: Math.max(130 * k, 64), h: H * 0.62 }, xa = sempit ? W * 0.2 : 110 * k, xb = sempit ? W * 0.78 : 890 * k;
      kotak(ctx, tx.x - tx.w / 2, tx.y - tx.h / 2, tx.w, tx.h, 12 * k, "rgba(255,255,255,.04)", "rgba(255,255,255,.3)");
      lbl("Satu transaksi", tx.x, tx.y - tx.h / 2 - 14 * k, { warna: WARNA.teks });
      const masuk = [0.9, 1.6, 0.7, 1.2, 1.0], t = f(5, 0.5);
      masuk.forEach((v, i) => {
        const y = tx.y - tx.h / 2 + ((i + 0.5) / 5) * tx.h, a = { x: xa, y };
        bulatan(ctx, a.x, a.y, (6 + v * 5) * k, WARNA_ASAL[i]);
        lbl(`${v.toFixed(1).replace(".", ",")} BTC`, a.x - (6 + v * 5) * k - 6, a.y, { rata: "right" });
        if (t < 0.5) partikel(ctx, bezier(a, { x: 300 * k, y }, { x: tx.x - tx.w / 2, y }, Math.min(1, t / 0.45)), WARNA_ASAL[i], 1, 3);
        const b = { x: xb, y };
        bulatan(ctx, b.x, b.y, 11 * k, "#2A3B52", "rgba(255,255,255,.4)");
        lbl("0,7 BTC", b.x + 11 * k + 6, b.y, { rata: "left" });
        if (t > 0.5) partikel(ctx, bezier({ x: tx.x + tx.w / 2, y }, { x: 700 * k, y: tx.y + (y - tx.y) * 0.4 }, b, Math.min(1, (t - 0.5) / 0.45)), "#9FB0C4", 1, 3);
      });
      lbl("Input berbeda", xa, 18); lbl(sempit ? "Output sama" : "Output sama besar", xb, 18);
      lbl(sempit ? "Sisa input kembali sebagai change" : "Sisa input kembali sebagai output kembalian (change)", W / 2, H - 14);
    } else if (id === "privasi") {
      const awan = { x: 500 * k, y: H / 2 };
      for (let i = 0; i < 26; i++) { const a = i * 2.4 + S.jam * 0.3, r = (30 + (i % 5) * 14) * k; bulatan(ctx, awan.x + Math.cos(a) * r * 1.9, awan.y + Math.sin(a) * r * 0.8, (22 + (i % 4) * 6) * k, "rgba(255,90,110,.045)"); }
      lbl("Blockchain Monero", awan.x, awan.y - 8, { warna: WARNA.teks }); lbl(sempit ? "isi transaksi tersembunyi" : "pengirim, penerima, nilai: tersembunyi", awan.x, awan.y + 12);
      const ex1 = sempit ? { x: W * 0.24, y: H * 0.16 } : { x: 110 * k, y: H / 2 }, ex2 = sempit ? { x: W * 0.76, y: H * 0.76 } : { x: 890 * k, y: H / 2 }, ew = Math.max(144 * k, 112);
      const eh = Math.max(56 * k + 12, 50);
      kotak(ctx, ex1.x - ew / 2, ex1.y - eh / 2, ew, eh, 10, "rgba(76,155,255,.12)", "rgba(76,155,255,.6)");
      kotak(ctx, ex2.x - ew / 2, ex2.y - eh / 2, ew, eh, 10, "rgba(228,106,46,.12)", "rgba(228,106,46,.6)");
      lbl("Exchange A", ex1.x, ex1.y - 8, { warna: WARNA.teks }); lbl("BTC → XMR, KYC", ex1.x, ex1.y + 11, { maks: ew - 14 });
      lbl("Exchange B", ex2.x, ex2.y - 8, { warna: WARNA.teks }); lbl("XMR → USDT, KYC", ex2.x, ex2.y + 11, { maks: ew - 14 });
      const t = f(4.5, 0.2);
      if (sempit) {
        if (t < 0.3) partikel(ctx, { x: ex1.x + (awan.x - 40 - ex1.x) * (t / 0.3), y: ex1.y + eh / 2 + (awan.y - 24 - ex1.y - eh / 2) * (t / 0.3) }, WARNA.kuning, 1, 4);
        else if (t > 0.7) partikel(ctx, { x: awan.x + 40 + (ex2.x - awan.x - 40) * ((t - 0.7) / 0.3), y: awan.y + 24 + (ex2.y - eh / 2 - awan.y - 24) * ((t - 0.7) / 0.3) }, WARNA.fiat, 1, 4);
      } else if (t < 0.3) partikel(ctx, { x: ex1.x + 72 * k + (awan.x - 200 * k - ex1.x - 72 * k) * (t / 0.3), y: awan.y }, WARNA.kuning, 1, 4);
      else if (t > 0.7) partikel(ctx, { x: awan.x + 200 * k + (ex2.x - 72 * k - awan.x - 200 * k) * ((t - 0.7) / 0.3), y: awan.y }, WARNA.fiat, 1, 4);
      lbl(sempit ? "Data bisa diminta di kedua exchange" : "Titik yang bisa diminta datanya: exchange di kedua ujung", sempit ? W * 0.3 : W / 2, H - 14);
    } else if (id === "nominee") {
      const orang = ["A", "B", "C", "D"].map((n, i) => ({ n, x: sempit ? W * 0.19 : 120 * k, y: H * (0.14 + i * 0.19) }));
      const akun = orang.map((o) => ({ x: sempit ? W * 0.43 : 380 * k, y: o.y })), aw = Math.max(110 * k, 64);
      const w = { x: sempit ? W * 0.72 : 700 * k, y: H * 0.46 }, ln = { x: sempit ? W * 0.92 : 900 * k, y: H * 0.46 };
      orang.forEach((o, i) => {
        bulatan(ctx, o.x, o.y, 12 * k + 2, "#22344B", WARNA.garis); lbl(`KTP ${o.n}`, o.x - 26 * k, o.y, { rata: "right" });
        kotak(ctx, akun[i].x - aw / 2, akun[i].y - 14 * k - 4, aw, 28 * k + 8, 8, "rgba(76,155,255,.1)", "rgba(76,155,255,.4)"); lbl(`Akun ${o.n}`, akun[i].x, akun[i].y, { warna: WARNA.teks });
        ctx.strokeStyle = WARNA.redup; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(akun[i].x + aw / 2, akun[i].y); ctx.lineTo(w.x, w.y); ctx.stroke();
      });
      ctx.strokeStyle = WARNA.redup; ctx.beginPath(); ctx.moveTo(w.x, w.y); ctx.lineTo(ln.x, ln.y); ctx.stroke();
      bulatan(ctx, w.x, w.y, 14 * k + 2, WARNA.keluar); lbl(sempit ? "Wallet penarikan" : "Satu wallet penarikan", w.x, w.y + 30 * k + 12, { warna: WARNA.teks });
      bulatan(ctx, ln.x, ln.y, 10 * k + 2, "#3A2518", "rgba(255,255,255,.5)"); lbl(sempit ? "Pemilik" : "Pemilik sebenarnya", ln.x, ln.y - 26 * k - 10);
      const t = f(3.5);
      akun.forEach((a, i) => { const u = Math.min(1, Math.max(0, t * 1.4 - i * 0.08)); partikel(ctx, { x: a.x + aw / 2 + (w.x - a.x - aw / 2) * u, y: a.y + (w.y - a.y) * u }, WARNA.kripto, 1, 2.6); });
      lbl(sempit ? "Pemersatu: alamat, perangkat, rekening sama" : "Pemersatu: alamat penarikan, perangkat, dan rekening bank yang sama", W / 2, H - 14);
    } else if (id === "qris") {
      const X = (d, m) => (sempit ? m * W : d * k);
      const pemain = Array.from({ length: 6 }, (_, i) => ({ x: X(90, 0.06), y: H * (0.14 + i * 0.13) }));
      const qw = X(120, 0.2), tw = X(156, 0.27), ew = X(140, 0.25);
      const qr = [0.22, 0.47, 0.72].map((v) => ({ x: X(330, 0.27), y: H * v }));
      const tampung = { x: X(600, 0.57), y: H * 0.47 }, ex = { x: X(870, 0.86), y: H * 0.47 };
      pemain.forEach((p) => bulatan(ctx, p.x, p.y, 6 * k + 2, "#22344B", WARNA.garis));
      qr.forEach((q, i) => { kotak(ctx, q.x - qw / 2, q.y - 24 * k - 6, qw, 48 * k + 12, 8, "rgba(255,255,255,.05)", "rgba(255,255,255,.35)"); lbl(["Toko A", "Toko B", "Toko C"][i], q.x, q.y - 7, { warna: WARNA.teks }); lbl("QRIS", q.x, q.y + 9); });
      kotak(ctx, tampung.x - tw / 2, tampung.y - 26 * k - 8, tw, 52 * k + 16, 10, "rgba(69,196,160,.1)", "rgba(69,196,160,.55)");
      lbl(sempit ? "Penampung" : "Rekening penampung", tampung.x, tampung.y - 7, { warna: WARNA.teks }); lbl(sempit ? "nama lain" : "atas nama orang lain", tampung.x, tampung.y + 10);
      kotak(ctx, ex.x - ew / 2, ex.y - 26 * k - 8, ew, 52 * k + 16, 10, "rgba(228,106,46,.1)", "rgba(228,106,46,.55)");
      lbl(sempit ? "Exchange/OTC" : "Exchange atau OTC", ex.x, ex.y - 7, { warna: WARNA.teks }); lbl("rupiah → USDT", ex.x, ex.y + 10);
      lbl("Pemain", pemain[0].x, 16, { rata: sempit ? "left" : "center" }); lbl(sempit ? "Merchant" : "Merchant fiktif", qr[0].x, 16);
      const t = f(5);
      pemain.forEach((p, i) => { const q = qr[i % 3], u = Math.min(1, Math.max(0, t * 2.4 - (i % 3) * 0.12)); if (u > 0 && u < 1) partikel(ctx, { x: p.x + (q.x - qw / 2 - p.x) * u, y: p.y + (q.y - p.y) * u }, WARNA.fiat, 1, 2.4); });
      qr.forEach((q) => { const u = Math.min(1, Math.max(0, (t - 0.42) * 3)); if (u > 0 && u < 1) partikel(ctx, { x: q.x + qw / 2 + (tampung.x - tw / 2 - q.x - qw / 2) * u, y: q.y + (tampung.y - q.y) * u }, WARNA.fiat, 1, 3); });
      if (t > 0.76) partikel(ctx, { x: tampung.x + tw / 2 + (ex.x - ew / 2 - tampung.x - tw / 2) * lembut((t - 0.76) / 0.24), y: tampung.y }, WARNA.kripto, 1, 4.2);
      lbl(sempit ? "Jejaknya di data merchant dan mutasi bank" : "Jejaknya ada di data merchant dan mutasi bank, sebelum menyentuh blockchain", W / 2, H - 14);
    } else if (id === "otc") {
      const X = (d, m) => (sempit ? m * W : d * k);
      const kiri = Array.from({ length: 4 }, (_, i) => ({ x: X(100, 0.06), y: H * (0.2 + i * 0.18) }));
      const kanan = Array.from({ length: 4 }, (_, i) => ({ x: X(900, 0.94), y: H * (0.2 + i * 0.18) }));
      const rek = { x: X(330, 0.3), y: H * 0.47 }, brk = { x: X(640, 0.66), y: H * 0.47 }, rw = X(150, 0.3);
      kiri.forEach((p) => bulatan(ctx, p.x, p.y, 7 * k + 2, "#22344B", WARNA.garis));
      kanan.forEach((p) => bulatan(ctx, p.x, p.y, 7 * k + 2, "#2A3B52", "rgba(255,255,255,.4)"));
      kotak(ctx, rek.x - rw / 2, rek.y - 26 * k - 8, rw, 52 * k + 16, 10, "rgba(69,196,160,.1)", "rgba(69,196,160,.55)");
      lbl(sempit ? "Penampung" : "Rekening penampung", rek.x, rek.y - 7, { warna: WARNA.teks }); lbl("jejak di bank", rek.x, rek.y + 10);
      bulatan(ctx, brk.x, brk.y, 24 * k + 4, "rgba(228,106,46,.15)", "rgba(228,106,46,.7)");
      lbl(sempit ? "Broker" : "Wallet broker", brk.x, brk.y + 30 * k + 16, { warna: WARNA.teks }); lbl(sempit ? "blockchain" : "jejak di blockchain", brk.x, brk.y + 30 * k + 32);
      ctx.save(); ctx.setLineDash([4, 5]); ctx.strokeStyle = "rgba(255,255,255,.3)"; ctx.beginPath(); ctx.moveTo(rek.x + rw / 2, rek.y); ctx.lineTo(brk.x - 24 * k - 4, brk.y); ctx.stroke(); ctx.restore();
      lbl(sempit ? "escrow" : "Penjamin (escrow)", (rek.x + rw / 2 + brk.x) / 2, rek.y - 26 * k - 20);
      const yk = kiri[3].y + 7 * k + 16;
      lbl(sempit ? "Rupiah" : "Pengirim rupiah", kiri[0].x, yk, { rata: sempit ? "left" : "center" }); lbl(sempit ? "USDT" : "Penerima USDT", kanan[0].x, yk, { rata: sempit ? "right" : "center" });
      const t = f(4.5);
      kiri.forEach((p, i) => { const u = Math.min(1, Math.max(0, t * 2.2 - i * 0.08)); if (u > 0 && u < 1) partikel(ctx, { x: p.x + (rek.x - rw / 2 - p.x) * u, y: p.y + (rek.y - p.y) * u }, WARNA.fiat, 1, 2.6); });
      kanan.forEach((p, i) => { const u = Math.min(1, Math.max(0, (t - 0.5) * 2.2 - i * 0.08)); if (u > 0 && u < 1) partikel(ctx, { x: brk.x + (p.x - brk.x) * u, y: brk.y + (p.y - brk.y) * u }, WARNA.kripto, 1, 2.6); });
      lbl(sempit ? "Dipadankan lewat waktu dan nominal" : "Tidak ada satu transaksi pun yang menghubungkan kedua sisi. Pemadanannya lewat waktu dan nominal.", W / 2, H - 14);
    } else if (id === "penerus") {
      const X = (d, m) => (sempit ? m * W : d * k), bw = X(180, 0.3);
      const lama = { x: X(170, 0.16), y: H * 0.45 }, token = { x: X(500, 0.5), y: H * 0.45 }, baru = { x: X(830, 0.84), y: H * 0.45 };
      kotak(ctx, lama.x - bw / 2, lama.y - 32 * k - 8, bw, 64 * k + 16, 10, "rgba(255,90,110,.08)", "rgba(255,90,110,.55)");
      ctx.strokeStyle = "rgba(255,90,110,.45)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(lama.x - bw / 2 + 8, lama.y + 32 * k + 2); ctx.lineTo(lama.x + bw / 2 - 8, lama.y - 32 * k - 2); ctx.stroke();
      lbl(sempit ? "Exchange lama" : "Exchange lama", lama.x, lama.y - 8, { warna: WARNA.teks }); lbl(sempit ? "disita" : "disanksi dan disita", lama.x, lama.y + 10);
      bulatan(ctx, token.x, token.y, 30 * k + 4, "rgba(208,138,203,.12)", "rgba(208,138,203,.6)");
      lbl("Token pengganti", token.x, token.y + 30 * k + 18, { warna: WARNA.teks }); lbl("saldo dikonversi", token.x, token.y + 30 * k + 34);
      kotak(ctx, baru.x - bw / 2, baru.y - 32 * k - 8, bw, 64 * k + 16, 10, "rgba(76,155,255,.1)", "rgba(76,155,255,.55)");
      lbl(sempit ? "Penerus" : "Exchange penerus", baru.x, baru.y - 8, { warna: WARNA.teks }); lbl(sempit ? "domain baru" : "nama dan domain baru", baru.x, baru.y + 10);
      const t = f(5), x1 = lama.x + bw / 2, x2 = token.x - 30 * k - 4, x3 = token.x + 30 * k + 4, x4 = baru.x - bw / 2;
      for (let j = 0; j < 5; j++) {
        const u = (t + j * 0.2) % 1, y = lama.y + (j - 2) * 6 * k;
        const q = u < 0.5 ? { x: x1 + (x2 - x1) * (u / 0.5), y } : { x: x3 + (x4 - x3) * ((u - 0.5) / 0.5), y };
        partikel(ctx, q, u < 0.5 ? WARNA.kripto : WARNA.ungu, 1, 2.6);
      }
      lbl(sempit ? "Perpindahannya tercatat on-chain" : "Perpindahan wallet lama ke wallet baru tercatat on-chain", W / 2, H - 14);
    } else {
      const tahap = ["Pecah", "Swap", "Bridge", "Mixer", "Exchange LN"], wTahap = [WARNA.kripto, WARNA.ungu, WARNA.fiat, "#9FB0C4", WARNA.keluar];
      const t = f(8, 0.5), pos = t * (tahap.length - 1), i = Math.min(tahap.length - 2, Math.floor(pos)), u = pos - i;
      if (sempit) {
        const bx = W * 0.42, bw2 = W * 0.56, bh = Math.min(34, (H - 70) / 5 - 8), yy = (n) => 16 + n * (bh + 8) + bh / 2;
        tahap.forEach((n, j) => { kotak(ctx, bx - bw2 / 2, yy(j) - bh / 2, bw2, bh, 8, j === i || j === i + 1 ? "rgba(255,255,255,.08)" : "rgba(255,255,255,.03)", "rgba(255,255,255,.28)"); lbl(n, bx - bw2 / 2 + 10, yy(j), { rata: "left", warna: WARNA.teks }); lbl(`lapisan ${j + 1}`, bx + bw2 / 2 - 10, yy(j), { rata: "right" }); });
        const px = bx + bw2 / 2 + 22;
        for (let j = 0; j < (i === 0 ? 4 : 1); j++) partikel(ctx, { x: px + (i === 0 ? (j - 1.5) * 8 : 0), y: yy(i) + (yy(i + 1) - yy(i)) * lembut(u) }, wTahap[i], 1, 3.4);
        lbl("Telusuri per lapisan, sambungkan dengan data off-chain", W / 2, H - 14);
      } else {
        const x = (n) => (100 + n * 200) * k, y = H * 0.42;
        tahap.forEach((n, j) => { kotak(ctx, x(j) - 70 * k, y - 34 * k, 140 * k, 68 * k, 12 * k, "rgba(255,255,255,.04)", "rgba(255,255,255,.28)"); lbl(n, x(j), y - 8, { warna: WARNA.teks }); lbl(`lapisan ${j + 1}`, x(j), y + 12); if (j) panah(ctx, { x: x(j) - 92 * k, y }, { x: x(j) - 72 * k, y }, "rgba(255,255,255,.4)"); });
        for (let j = 0; j < (i === 0 ? 4 : 1); j++) partikel(ctx, { x: x(i) + (x(i + 1) - x(i)) * lembut(u), y: y + 56 * k + (i === 0 ? (j - 1.5) * 10 * k : 0) }, wTahap[i], 1, 3.4);
        lbl("Setiap lapisan meninggalkan jejak. Telusuri per lapisan, lalu sambungkan dengan data off-chain.", 500 * k, H - 14);
      }
    }
  }, { rasio: (w, p) => (p ? 0.5 : w < 560 ? 0.8 : 0.42), tinggiMaya: 420, figura });
  pilihTingkat(1);
}
