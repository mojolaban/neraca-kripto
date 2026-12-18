// Kamus istilah untuk pembaca pemula: blockchain, statistik, perpajakan, dan proses bisnis DJP.
// Dipakai dua cara:
//  1. Kotak "Penjelasan istilah": <details class="istilah" data-istilah="prior,log-odds"></details>
//     diisi otomatis dari kamus ini, sehingga definisi sama di semua halaman.
//  2. Keterangan sebaris: kemunculan pertama istilah di setiap bagian diberi garis titik-titik;
//     arahkan kursor, ketuk, atau fokus dengan keyboard untuk membaca artinya.

export const ISTILAH = {
  // ---- Blockchain dan aset kripto
  blockchain: { umum: true, t: "Blockchain", en: "blockchain", d: "Buku besar digital yang disalin di ribuan komputer. Setiap transaksi dicatat permanen dan bisa diperiksa siapa saja, tetapi nama pemilik tidak ikut tercatat." },
  "on-chain": { umum: true, t: "On-chain", d: "Transaksi yang tercatat langsung di blockchain, lengkap dengan waktu, jumlah, alamat pengirim, dan alamat penerima.", cocok: ["on-chain"] },
  "off-chain": { t: "Off-chain", d: "Transaksi yang hanya tercatat di pembukuan internal sebuah exchange, misalnya jual beli di order book. Tidak terlihat di blockchain.", cocok: ["off-chain"] },
  alamat: { sebaris: false, t: "Alamat", en: "address", d: "Deretan huruf dan angka, mirip nomor rekening, tempat aset kripto dikirim dan disimpan. Satu orang atau perusahaan bisa punya ribuan alamat." },
  wallet: { umum: true, t: "Wallet", en: "dompet kripto", d: "Aplikasi atau perangkat yang menyimpan kunci untuk menguasai aset di satu atau banyak alamat. Wallet pribadi dikuasai pemiliknya sendiri; wallet exchange dikuasai exchange.", cocok: ["wallet pribadi"] },
  exchange: { umum: true, t: "Exchange", en: "centralized exchange, CEX", d: "Perusahaan tempat orang membeli dan menjual aset kripto, misalnya Indodax atau Binance. Exchange menyimpan aset nasabah di wallet miliknya." },
  "hot-wallet": { umum: true, t: "Hot wallet", d: "Wallet operasional exchange yang selalu terhubung ke internet untuk melayani penarikan sehari-hari.", cocok: ["hot wallet"] },
  "cold-wallet": { t: "Cold wallet", d: "Wallet cadangan exchange yang disimpan luring (offline) agar aman dari peretasan; jarang bergerak.", cocok: ["cold wallet"] },
  "deposit-address": { umum: true, t: "Deposit address", en: "alamat setoran", d: "Alamat khusus yang dibuat exchange untuk satu nasabah. Dana yang masuk ke sana diteruskan otomatis ke wallet utama exchange.", cocok: ["deposit address"] },
  counterparty: { umum: true, t: "Counterparty", en: "pihak lawan transaksi", d: "Alamat atau entitas di sisi lain sebuah transfer: pengirim bila dana masuk, penerima bila dana keluar." },
  chain: { umum: true, t: "Chain", en: "jaringan blockchain", d: "Satu jaringan blockchain tersendiri, misalnya Ethereum, TRON, atau Bitcoin. Aset di satu chain tidak otomatis bisa dipakai di chain lain." },
  bridge: { t: "Bridge", en: "jembatan lintas chain", d: "Layanan yang memindahkan aset dari satu chain ke chain lain, biasanya dengan mengunci aset di chain asal lalu mencetak padanannya di chain tujuan." },
  stablecoin: { umum: true, t: "Stablecoin", d: "Token yang nilainya dipatok ke mata uang tertentu, misalnya USDT dan USDC ke dolar AS, atau IDRX ke rupiah." },
  gas: { umum: true, t: "Biaya gas", en: "gas fee", d: "Biaya transaksi di blockchain, dibayar dengan koin asli chain itu (ETH di Ethereum, TRX di TRON). Tanpa koin asli, token seperti USDT tidak bisa dipindahkan.", cocok: ["biaya gas", "gas fee"] },
  sweep: { t: "Dana diteruskan", en: "sweep", d: "Pemindahan otomatis seluruh saldo dari deposit address ke wallet utama exchange, biasanya beberapa menit sampai jam setelah nasabah menyetor.", cocok: ["sweep"] },
  konsolidasi: { t: "Wallet penampung", en: "consolidation wallet", d: "Wallet perantara milik exchange yang mengumpulkan dana dari banyak deposit address sebelum diteruskan ke hot wallet.", cocok: ["wallet penampung", "consolidation wallet"] },
  "smart-contract": { t: "Smart contract", en: "kontrak pintar", d: "Program yang tersimpan di blockchain dan berjalan otomatis sesuai kodenya, misalnya untuk menukar token atau meminjamkan aset.", cocok: ["smart contract"] },
  defi: { t: "DeFi", en: "decentralized finance", d: "Layanan keuangan yang dijalankan smart contract tanpa perusahaan perantara, seperti bursa terdesentralisasi (DEX) dan pinjaman kripto." },
  mixer: { t: "Mixer", d: "Layanan yang mencampur dana banyak pengguna agar jejak asal-usulnya sulit diikuti. Beberapa mixer dikenai sanksi internasional." },
  "self-custody": { t: "Wallet pribadi", en: "self-custody, unhosted wallet", d: "Wallet yang kuncinya dipegang pemiliknya sendiri, bukan oleh exchange. Transaksinya tidak melewati pihak yang wajib melapor.", cocok: ["self-custody", "unhosted wallet"] },
  label: { umum: true, t: "Label alamat", en: "address label", d: "Keterangan siapa pemilik sebuah alamat, misalnya \"Indodax: Hot Wallet\", beserta sumber dan tingkat keyakinannya.", cocok: ["label alamat"] },
  atribusi: { umum: true, t: "Atribusi", en: "attribution", d: "Proses menghubungkan alamat dengan pemiliknya di dunia nyata, misalnya exchange tertentu atau negara tempat pengguna berada." },
  heuristik: { umum: true, t: "Heuristik", en: "heuristic", d: "Aturan praktis berdasarkan pola yang sering terjadi. Hasilnya berupa indikasi, bukan kepastian, sehingga selalu disertai tingkat keyakinan." },
  clustering: { t: "Clustering", en: "pengelompokan alamat", d: "Mengelompokkan banyak alamat yang kemungkinan besar dikuasai pihak yang sama berdasarkan pola transaksinya." },
  hash: { t: "Hash transaksi", en: "transaction hash", d: "Kode unik setiap transaksi. Siapa pun bisa memasukkan kode ini ke block explorer untuk memeriksa transaksinya sendiri.", cocok: ["hash transaksi", "transaction hash", "hash bukti", "evidence hash"] },
  explorer: { t: "Block explorer", d: "Situs pencari untuk membaca isi blockchain, misalnya Etherscan atau Tronscan.", cocok: ["block explorer"] },
  "on-ramp": { t: "On-ramp dan off-ramp", d: "Pintu masuk dari rupiah ke aset kripto (on-ramp) dan pintu keluar dari aset kripto ke rupiah (off-ramp), biasanya lewat exchange atau jasa penukaran.", cocok: ["on-ramp", "off-ramp"] },
  por: { t: "Proof of Reserves", en: "bukti cadangan", d: "Pengumuman exchange tentang alamat wallet dan saldo yang dipegangnya, untuk menunjukkan bahwa aset nasabah tersedia penuh.", cocok: ["Proof of Reserves"] },
  // ---- Statistik dan metode
  estimasi: { sebaris: false, t: "Estimasi", en: "estimate", d: "Perkiraan angka berdasarkan data yang ada dan asumsi yang dijelaskan. Selalu disertai rentang karena tidak semua hal bisa diamati." },
  sampling: { umum: true, t: "Sampling", en: "pengambilan sampel", d: "Memeriksa sebagian kecil data secara acak untuk menyimpulkan keadaan keseluruhan, karena memeriksa semuanya terlalu mahal." },
  strata: { t: "Sampling berstrata", en: "stratified sampling", d: "Data dibagi dulu ke kelompok-kelompok serupa (strata), misalnya menurut chain dan besar nilai, lalu sampel diambil dari setiap kelompok supaya semua kelompok terwakili.", cocok: ["sampling berstrata", "stratified sampling", "strata"] },
  "standard-error": { t: "Standard error", en: "galat baku", d: "Ukuran seberapa jauh hasil sampling bisa meleset dari nilai sebenarnya. Makin kecil, makin presisi.", cocok: ["standard error"] },
  "selang-kepercayaan": { t: "Selang kepercayaan", en: "confidence interval", d: "Rentang angka yang kemungkinan besar memuat nilai sebenarnya, misalnya dengan tingkat keyakinan 95%.", cocok: ["selang kepercayaan", "confidence interval"] },
  estimator: { t: "Estimator", d: "Rumus yang dipakai untuk menghitung estimasi dari data sampel." },
  bobot: { t: "Bobot sampling", en: "sampling weight", d: "Angka pengali yang menunjukkan berapa banyak unit di populasi yang diwakili satu unit sampel.", cocok: ["bobot sampling", "sampling weight"] },
  prior: { t: "Prior", en: "prior probability", d: "Peluang awal sebelum bukti baru diperhitungkan. Dipakai sebagai titik berangkat, lalu diperbarui oleh data." },
  posterior: { t: "Posterior", en: "posterior probability", d: "Peluang setelah semua bukti diperhitungkan." },
  "log-odds": { t: "Log-odds", en: "logit", d: "Cara lain menulis peluang: log(p ÷ (1 − p)). Peluang 50% menjadi 0, 88% sekitar +2, dan 12% sekitar −2. Dalam bentuk ini bukti cukup dijumlahkan.", cocok: ["log-odds", "logit"] },
  llr: { t: "Log-likelihood ratio", en: "LLR", d: "Bobot satu bukti: logaritma perbandingan seberapa sering bukti itu muncul pada kelompok yang dicari dibanding kelompok lain. +2 berarti sekitar 7 kali lebih sering.", cocok: ["log-likelihood ratio"] },
  sigmoid: { t: "Sigmoid", d: "Fungsi σ(x) = 1 ÷ (1 + e^−x) yang mengubah log-odds kembali menjadi peluang antara 0 dan 1." },
  "jensen-shannon": { t: "Jarak Jensen–Shannon", en: "Jensen–Shannon distance", d: "Ukuran beda dua sebaran, misalnya sebaran 24 jam. Nol berarti sama persis, satu berarti sama sekali tidak beririsan.", cocok: ["Jensen–Shannon"] },
  recall: { t: "Recall", en: "tingkat tangkap", d: "Porsi kasus yang benar-benar ada yang berhasil dikenali. Recall 90% berarti 1 dari 10 terlewat." },
  fpr: { t: "False positive rate", en: "tingkat salah tuduh", d: "Porsi kasus yang sebenarnya bukan, tetapi keliru dikenali sebagai yang dicari.", cocok: ["false positive rate", "salah pasang"] },
  loo: { t: "Leave-one-out", en: "uji silang tinggal satu", d: "Cara menguji model: satu data dikeluarkan, model dibangun dari sisanya, lalu diperiksa apakah data yang dikeluarkan tetap dikenali. Diulang untuk setiap data.", cocok: ["leave-one-out"] },
  skenario: { t: "Skenario rendah, tengah, tinggi", en: "scenario range", d: "Tiga hitungan dengan asumsi berbeda. Tengah adalah perkiraan terbaik; rendah dan tinggi menunjukkan seberapa jauh hasil bisa bergeser bila asumsinya meleset.", cocok: ["skenario rendah", "skenario tengah", "skenario tinggi"] },
  proksi: { t: "Proksi", en: "proxy", d: "Data pengganti yang dipakai karena data yang sebenarnya tidak tersedia, misalnya kunjungan situs exchange sebagai pengganti jumlah pengguna." },
  median: { t: "Median", d: "Nilai tengah setelah data diurutkan. Tidak mudah terpengaruh oleh segelintir angka yang sangat besar." },
  hhi: { t: "Indeks konsentrasi HHI", en: "Herfindahl–Hirschman Index", d: "Ukuran seberapa terpusat sebuah pasar: jumlah kuadrat pangsa setiap pelaku. Mendekati 10.000 berarti dikuasai satu pihak.", cocok: ["indeks konsentrasi"] },
  "zona-waktu": { t: "Inferensi zona waktu", en: "time-zone inference", d: "Menebak asal pengguna dari jam-jam aktifnya bertransaksi. Pengguna Indonesia cenderung aktif pada jam bangun di WIB.", cocok: ["inferensi zona waktu"] },
  // ---- Perpajakan
  "pph-22": { umum: true, t: "PPh Pasal 22 final", en: "final withholding income tax", d: "Pajak penghasilan yang dipungut langsung oleh exchange dari setiap penjualan aset kripto. Disebut final karena tidak dihitung ulang di SPT Tahunan.", cocok: ["PPh Pasal 22 final", "PPh Pasal 22"] },
  ppn: { umum: true, t: "PPN", en: "value-added tax, VAT", d: "Pajak atas konsumsi. Untuk pembelian aset kripto di exchange berizin, PPN dihapus mulai 1 Agustus 2025 oleh PMK 50/2025." },
  pemungut: { t: "Pemungut pajak", en: "withholding agent", d: "Pihak yang ditunjuk memungut pajak dari transaksi orang lain lalu menyetorkannya ke negara, misalnya exchange berizin atas transaksi nasabahnya.", cocok: ["pemungut pajak", "pemungut"] },
  "tarif-efektif": { t: "Tarif efektif", en: "effective tax rate", d: "Pajak yang benar-benar diterima dibagi dasar pajaknya. Bisa berbeda dari tarif resmi karena pengecualian, ketidakpatuhan, atau beda waktu setor.", cocok: ["tarif efektif"] },
  "potensi-pajak": { t: "Potensi pajak", en: "tax potential", d: "Perkiraan pajak yang semestinya terutang menurut aturan bila seluruh transaksi patuh. Bukan tagihan; perlu diuji lewat pengawasan atau pemeriksaan.", cocok: ["potensi pajak"] },
  "tax-gap": { t: "Celah pajak", en: "tax gap", d: "Selisih antara potensi pajak dan pajak yang benar-benar diterima.", cocok: ["celah pajak", "tax gap"] },
  realisasi: { t: "Realisasi penerimaan", en: "revenue collection", d: "Pajak yang benar-benar masuk ke kas negara pada suatu periode.", cocok: ["realisasi penerimaan"] },
  spt: { umum: true, t: "SPT", en: "tax return", d: "Surat Pemberitahuan: laporan wajib pajak tentang penghasilan, harta, dan pajaknya, disampaikan secara berkala." },
  daluwarsa: { t: "Daluwarsa penetapan", en: "statute of limitations", d: "Batas waktu DJP untuk menetapkan pajak, umumnya lima tahun sejak pajak terutang. Lewat dari itu, kekurangan pajak tidak bisa lagi ditagih.", cocok: ["daluwarsa"] },
  "transfer-pricing": { t: "Transfer pricing", en: "penentuan harga transfer", d: "Penetapan harga transaksi antarperusahaan dalam satu grup. Diuji agar harganya sama dengan yang disepakati pihak tidak berhubungan.", cocok: ["transfer pricing"] },
  pkku: { t: "Prinsip kewajaran", en: "arm's length principle", d: "Prinsip bahwa transaksi dalam satu grup harus berharga dan bersyarat sama dengan transaksi antara pihak yang tidak saling berhubungan.", cocok: ["prinsip kewajaran", "arm's length"] },
  // ---- Proses bisnis DJP
  pengawasan: { t: "Pengawasan kepatuhan", en: "compliance monitoring", d: "Kegiatan DJP meneliti apakah wajib pajak sudah memenuhi kewajibannya, mulai dari penelitian data sampai kunjungan. Diatur PMK 111/2025 dan SE-8/PJ/2026.", cocok: ["pengawasan kepatuhan"] },
  sp2dk: { t: "SP2DK", en: "request for explanation", d: "Surat Permintaan Penjelasan atas Data dan/atau Keterangan. Wajib pajak diminta menanggapi data yang dimiliki DJP dalam 14 hari." },
  lhp2dk: { t: "LHP2DK", d: "Laporan Hasil Permintaan Penjelasan atas Data dan/atau Keterangan: simpulan dan usulan tindak lanjut setelah SP2DK, paling lama 44 hari kerja sejak SP2DK disampaikan." },
  pemeriksaan: { t: "Pemeriksaan pajak", en: "tax audit", d: "Pengujian mendalam atas kepatuhan wajib pajak oleh pemeriksa pajak. PMK 15/2025 membaginya menjadi pemeriksaan lengkap, terfokus, dan spesifik.", cocok: ["pemeriksaan pajak"] },
  bukper: { t: "Pemeriksaan bukti permulaan", en: "preliminary criminal audit", d: "Pemeriksaan untuk mendapatkan bukti awal adanya dugaan tindak pidana perpajakan, sebelum penyidikan.", cocok: ["pemeriksaan bukti permulaan", "bukti permulaan"] },
  penyidikan: { t: "Penyidikan", en: "criminal investigation", d: "Tindakan penyidik pegawai negeri sipil (PPNS) DJP untuk mengumpulkan bukti tindak pidana perpajakan dan menemukan tersangkanya." },
  penagihan: { t: "Penagihan pajak", en: "tax collection", d: "Rangkaian tindakan agar penanggung pajak melunasi utang pajak: teguran, surat paksa, penyitaan, sampai lelang.", cocok: ["penagihan pajak"] },
  jurusita: { t: "Jurusita pajak", en: "tax bailiff", d: "Pegawai DJP yang melaksanakan tindakan penagihan seperti memberitahukan surat paksa, menyita, dan melelang barang.", cocok: ["jurusita pajak", "jurusita"] },
  kka: { t: "Kertas Kerja Analisis", en: "analysis working paper", d: "Dokumen kerja yang mencatat data, langkah analisis, dan simpulan atas satu wajib pajak sebelum diusulkan tindak lanjutnya.", cocok: ["Kertas Kerja Analisis"] },
  "komite-kepatuhan": { t: "Komite Kepatuhan", en: "compliance committee", d: "Forum di kantor pusat, kanwil, dan KPP yang merencanakan, memantau, dan mengevaluasi peningkatan kepatuhan, termasuk menetapkan daftar prioritas pengawasan.", cocok: ["Komite Kepatuhan"] },
  crm: { t: "Compliance risk management", en: "CRM", d: "Cara DJP memetakan risiko ketidakpatuhan setiap wajib pajak untuk menentukan perlakuan yang tepat, dari edukasi sampai pemeriksaan.", cocok: ["compliance risk management"] },
  coretax: { umum: true, t: "Coretax", en: "core tax administration system", d: "Sistem inti administrasi perpajakan DJP yang dipakai sejak 2025 untuk pendaftaran, pelaporan, pembayaran, pengawasan, sampai pemeriksaan." },
  carf: { t: "CARF", en: "Crypto-Asset Reporting Framework", d: "Standar OECD untuk pelaporan otomatis transaksi aset kripto oleh penyedia jasa. Di Indonesia diatur PMK 108/2025; laporan pertama disampaikan 2027 untuk data 2026." },
  aeoi: { t: "Pertukaran informasi otomatis", en: "automatic exchange of information, AEOI", d: "Pertukaran data keuangan antarnegara secara berkala tanpa permintaan khusus, misalnya lewat CRS dan CARF.", cocok: ["pertukaran informasi otomatis", "AEOI"] },
  pjak: { t: "PJAK pelapor CARF", en: "reporting crypto-asset service provider", d: "Penyedia jasa aset kripto yang wajib melaporkan data pengguna dan transaksinya ke DJP menurut PMK 108/2025, termasuk pedagang aset keuangan digital.", cocok: ["PJAK"] },
  ibk: { t: "IBK", en: "information, evidence, or statement", d: "Informasi dan/atau bukti atau keterangan yang dapat diminta DJP dari lembaga keuangan dan PJAK pelapor CARF menurut SE-9/PJ/2026." },
  pakd: { t: "PAKD", en: "digital financial asset trader", d: "Pedagang Aset Keuangan Digital: exchange yang mendapat izin usaha dari OJK." },
  ilap: { t: "Data ILAP", en: "third-party data", d: "Data dari instansi, lembaga, asosiasi, dan pihak lain yang wajib diserahkan ke DJP, misalnya data kepemilikan kendaraan atau tanah.", cocok: ["ILAP"] },
};

// Indeks pencocokan: istilah atau aliasnya → id
const ALIAS = [];
for (const [id, x] of Object.entries(ISTILAH)) if (x.sebaris !== false) for (const k of new Set([x.t, ...(x.cocok || [])])) ALIAS.push([k, id]);
ALIAS.sort((a, b) => b[0].length - a[0].length);
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const POLA = new RegExp(`(?<![\\p{L}\\p{N}-])(${ALIAS.map(([k]) => esc(k)).join("|")})(?![\\p{L}\\p{N}-])`, "giu");
const cari = new Map(ALIAS.map(([k, id]) => [k.toLowerCase(), id]));

const LEWATI = "script,style,code,pre,button,svg,canvas,textarea,input,select,abbr,h1,h2,h3,h4,title,nav,summary,thead,label,option,legend,a,.peraga,header,footer,.istilah,.istilah-tip,[data-tanpa-istilah],figure,dt";

function el(tag, atr = {}, ...anak) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(atr)) if (v != null) e.setAttribute(k, v);
  for (const a of anak.flat()) if (a != null) e.append(a instanceof Node ? a : document.createTextNode(String(a)));
  return e;
}

// Halaman tempat sebuah istilah dibahas lebih panjang. Kunci = id istilah, nilai = [teks tautan, URL].
const TAUTAN = {
  prior: ["Cara bukti dijumlahkan", "metodologi.html#pencocokan"], posterior: ["Cara bukti dijumlahkan", "metodologi.html#pencocokan"],
  "log-odds": ["Cara bukti dijumlahkan", "metodologi.html#pencocokan"], llr: ["Cara bukti dijumlahkan", "metodologi.html#pencocokan"],
  sigmoid: ["Cara bukti dijumlahkan", "metodologi.html#pencocokan"], "jensen-shannon": ["Pencocokan multi-bukti", "metodologi.html#pencocokan"],
  recall: ["Evaluasi pencocokan", "metodologi.html#evaluasi-pencocokan"], fpr: ["Evaluasi pencocokan", "metodologi.html#evaluasi-pencocokan"], loo: ["Evaluasi pencocokan", "metodologi.html#evaluasi-pencocokan"],
  sampling: ["Sampling counterparty", "metodologi.html#sampel"], strata: ["Sampling counterparty", "metodologi.html#sampel"], bobot: ["Sampling counterparty", "metodologi.html#sampel"],
  estimator: ["Sampling counterparty", "metodologi.html#sampel"], "standard-error": ["Sampling counterparty", "metodologi.html#sampel"], "selang-kepercayaan": ["Rentang skenario", "metodologi.html#rentang"],
  "zona-waktu": ["Inferensi zona waktu", "metodologi.html#zona"], skenario: ["Rentang skenario", "metodologi.html#rentang"], hhi: ["Konsentrasi counterparty", "metodologi.html#analisis"],
  "deposit-address": ["Siklus deposit address", "metodologi.html#pencocokan"], sweep: ["Siklus deposit address", "metodologi.html#pencocokan"], konsolidasi: ["Penelusuran berantai", "metodologi.html#pencocokan"],
  label: ["Sumber label", "metodologi.html#sumber"], atribusi: ["Lapisan atribusi", "metodologi.html#lapisan"], proksi: ["Lapisan atribusi", "metodologi.html#lapisan"],
  "on-chain": ["Apa yang tercatat di blockchain", "metodologi.html#arus-saldo"], "off-chain": ["Apa yang tercatat di blockchain", "metodologi.html#arus-saldo"],
  "pph-22": ["Ketentuan pajak kripto", "pajak.html"], ppn: ["Ketentuan pajak kripto", "pajak.html"], "tarif-efektif": ["Realisasi penerimaan", "pajak.html#penerimaan"],
  realisasi: ["Realisasi penerimaan", "pajak.html#penerimaan"], "potensi-pajak": ["Metode potensi pajak", "metodologi.html#metode-pajak"], "tax-gap": ["Metode potensi pajak", "metodologi.html#metode-pajak"],
  carf: ["CARF dan pertukaran data", "pajak.html"], blockchain: ["Panduan dasar", "panduan.html"], wallet: ["Panduan dasar", "panduan.html"], "smart-contract": ["Mesin kontrak token", "panduan.html#peraga-kontrak"],
  defi: ["Panduan dasar", "panduan.html"], mixer: ["Teknik pengaburan jejak", "pajak.html#peraga-kabur"], bridge: ["Teknik pengaburan jejak", "pajak.html#peraga-kabur"],
};
const KUNCI_ALPHA = "rasi-tip-alpha";
const bacaAlpha = () => { try { const v = Number(localStorage.getItem(KUNCI_ALPHA)); return v >= 0.35 && v <= 1 ? v : 0.92; } catch { return 0.92; } };
const aturAlpha = (v) => { document.documentElement.style.setProperty("--tip-alpha", String(v)); try { localStorage.setItem(KUNCI_ALPHA, String(v)); } catch {} };
if (typeof document !== "undefined") document.documentElement.style.setProperty("--tip-alpha", String(bacaAlpha()));

/** Istilah lain yang disebut di dalam definisi sebuah istilah (untuk tombol "istilah terkait"). */
function terkait(id) {
  const x = ISTILAH[id], out = new Set();
  POLA.lastIndex = 0;
  for (const m of x.d.matchAll(POLA)) { const k = cari.get(m[1].toLowerCase()); if (k && k !== id) out.add(k); }
  for (const k of x.terkait || []) if (ISTILAH[k]) out.add(k);
  return [...out].slice(0, 5);
}

/** Isi kartu istilah: judul, padanan, definisi, istilah terkait, tautan, dan alat (sematkan, transparansi). */
function isiKartu(kartu, id, { dipin = false } = {}) {
  const x = ISTILAH[id];
  if (!x) return;
  kartu.dataset.istilah = id;
  const kepala = el("div", { class: "ti-kepala" }, el("b", {}, x.t), x.en ? el("i", {}, x.en) : null);
  const tutup = el("button", { type: "button", class: "ti-tutup", "aria-label": "Tutup" }, "×");
  const sematkan = el("button", { type: "button", class: "ti-alat", title: "Sematkan: kartu tetap mengambang dan bisa digeser" }, "📌 Sematkan");
  const alpha = el("input", { type: "range", min: "35", max: "100", step: "5", value: String(Math.round(bacaAlpha() * 100)), "aria-label": "Kepekatan latar kartu", title: "Kepekatan latar: geser ke kiri supaya teks di belakangnya tetap terbaca" });
  alpha.addEventListener("input", () => aturAlpha(Number(alpha.value) / 100));
  const rel = terkait(id);
  const tautan = TAUTAN[id] && !(TAUTAN[id][1].startsWith(location.pathname.split("/").pop() || "index.html") && !TAUTAN[id][1].includes("#"))
    ? el("a", { class: "ti-tautan", href: TAUTAN[id][1] }, `${TAUTAN[id][0]} →`) : null;
  kartu.replaceChildren(...[
    dipin ? el("div", { class: "ti-pegangan", title: "Geser kartu" }, el("span", {}, "Istilah"), tutup) : null,
    kepala,
    el("p", {}, x.d),
    rel.length ? el("div", { class: "ti-terkait" }, el("small", {}, "Terkait"), ...rel.map((k) => {
      const b = el("button", { type: "button", class: "ti-chip" }, ISTILAH[k].t);
      b.addEventListener("click", (e) => { e.stopPropagation(); isiKartu(kartu, k, { dipin }); if (!dipin) letakkan(kartu, sasaran); });
      return b;
    })) : null,
    tautan,
    el("div", { class: "ti-bawah" }, dipin ? null : sematkan, el("label", { class: "ti-alpha" }, el("span", {}, "Latar"), alpha))].filter(Boolean));
  sematkan.addEventListener("click", (e) => { e.stopPropagation(); pin(id); });
  tutup.addEventListener("click", (e) => { e.stopPropagation(); kartu.remove(); });
}

let tip = null, sasaran = null, tTampil = 0, tSembunyi = 0;
function letakkan(kartu, t) {
  if (!t?.isConnected) return;
  const r = t.getBoundingClientRect(), w = Math.min(340, innerWidth - 24);
  kartu.style.width = `${w}px`;
  const kiri = Math.max(12, Math.min(innerWidth - w - 12, r.left + r.width / 2 - w / 2));
  kartu.style.left = `${kiri + scrollX}px`;
  const tinggi = kartu.offsetHeight;
  const atas = r.top - tinggi - 10 > 70 ? r.top - tinggi - 10 : r.bottom + 10;
  kartu.style.top = `${atas + scrollY}px`;
  kartu.classList.toggle("bawah", atas > r.top);
}
function siapkanTip() {
  if (tip) return tip;
  tip = document.body.appendChild(el("div", { class: "tip-istilah", role: "tooltip", id: "tip-istilah" }));
  tip.addEventListener("mouseenter", () => clearTimeout(tSembunyi));
  tip.addEventListener("mouseleave", () => jadwalSembunyi());
  tip.addEventListener("click", (e) => e.stopPropagation());
  tip.addEventListener("focusout", (e) => { if (!tip.contains(e.relatedTarget)) jadwalSembunyi(); });
  return tip;
}
function tunjuk(t) {
  clearTimeout(tSembunyi);
  const id = t.dataset.istilah;
  if (!ISTILAH[id]) return;
  siapkanTip();
  if (sasaran === t && tip.classList.contains("tampak")) return;
  isiKartu(tip, id);
  sasaran = t;
  t.setAttribute("aria-describedby", "tip-istilah");
  letakkan(tip, t);
  requestAnimationFrame(() => tip.classList.add("tampak"));
}
function sembunyi() {
  if (!tip) return;
  tip.classList.remove("tampak");
  sasaran?.removeAttribute("aria-describedby");
  sasaran = null;
}
const jadwalSembunyi = () => { clearTimeout(tTampil); clearTimeout(tSembunyi); tSembunyi = setTimeout(sembunyi, 320); };

/** Kartu yang disematkan: tetap di layar saat menggulir, bisa digeser, ditutup dengan ×. */
function pin(id) {
  const k = el("div", { class: "tip-istilah dipin tampak", role: "dialog", "aria-label": `Istilah: ${ISTILAH[id].t}` });
  document.body.append(k);
  isiKartu(k, id, { dipin: true });
  const r = tip?.getBoundingClientRect();
  const n = document.querySelectorAll(".tip-istilah.dipin").length - 1;
  k.style.width = `${Math.min(340, innerWidth - 24)}px`;
  k.style.left = `${Math.max(12, Math.min(innerWidth - 352, (r?.left ?? innerWidth - 360) + n * 16))}px`;
  k.style.top = `${Math.max(76, Math.min(innerHeight - 220, (r?.top ?? 90) + n * 16))}px`;
  sembunyi();
  let ax = 0, ay = 0, geser = false;
  k.addEventListener("pointerdown", (e) => {
    if (!e.target.closest(".ti-pegangan") || e.target.closest("button")) return;
    geser = true; ax = e.clientX - k.offsetLeft; ay = e.clientY - k.offsetTop; k.setPointerCapture(e.pointerId); k.classList.add("digeser");
  });
  k.addEventListener("pointermove", (e) => {
    if (!geser) return;
    k.style.left = `${Math.max(0, Math.min(innerWidth - 60, e.clientX - ax))}px`;
    k.style.top = `${Math.max(0, Math.min(innerHeight - 40, e.clientY - ay))}px`;
  });
  k.addEventListener("pointerup", () => { geser = false; k.classList.remove("digeser"); });
  k.addEventListener("click", (e) => e.stopPropagation());
  k.addEventListener("keydown", (e) => { if (e.key === "Escape") k.remove(); });
  k.querySelector(".ti-tutup")?.focus({ preventScroll: true });
}

/** Pasang perilaku hover, fokus, dan ketuk pada satu penanda istilah. */
function pasangPenanda(s) {
  if (s.dataset.siap) return;
  s.dataset.siap = "1";
  s.addEventListener("mouseenter", () => { clearTimeout(tSembunyi); clearTimeout(tTampil); tTampil = setTimeout(() => tunjuk(s), 140); });
  s.addEventListener("mouseleave", () => { clearTimeout(tTampil); jadwalSembunyi(); });
  s.addEventListener("focus", () => tunjuk(s));
  s.addEventListener("blur", (e) => { if (!tip?.contains(e.relatedTarget)) jadwalSembunyi(); });
  s.addEventListener("click", (e) => { e.stopPropagation(); sasaran === s && tip?.classList.contains("tampak") ? sembunyi() : tunjuk(s); });
  s.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); pin(s.dataset.istilah); } });
}

/** Kotak lama <details class="istilah"> tidak lagi dipakai; istilahnya dipindah ke teks bagian itu. */
export function isiKotakIstilah(akar = document) {
  for (const d of akar.querySelectorAll("details.istilah[data-istilah]")) {
    const sec = d.closest("section") || d.parentElement;
    if (sec) sec.dataset.istilahWajib = [sec.dataset.istilahWajib, d.dataset.istilah].filter(Boolean).join(",");
    d.remove();
  }
}

/** Tandai kemunculan pertama istilah di setiap bagian (<section> atau <main>). Aman dipanggil berulang. */
export function pasangIstilah(akar = document.querySelector("main") || document.body) {
  if (!akar) return;
  isiKotakIstilah(akar);
  const bagian = akar.querySelectorAll("section");
  const daftar = bagian.length ? [...bagian] : [akar];
  const sudahHalaman = new Set([...akar.querySelectorAll(".istilah-tip")].map((x) => x.dataset.istilah).filter((k) => ISTILAH[k]?.umum));
  for (const b of daftar) {
    const sudah = new Set([...b.querySelectorAll(".istilah-tip")].map((x) => x.dataset.istilah));
    // istilah yang dulu dijelaskan di kotak "Penjelasan istilah" bagian ini wajib ditandai di teksnya
    const wajib = new Set((b.dataset.istilahWajib || "").split(",").map((x) => x.trim()).filter((x) => ISTILAH[x] && !sudah.has(x)));
    const jalan = document.createTreeWalker(b, NodeFilter.SHOW_TEXT);
    const simpul = [];
    for (let n = jalan.nextNode(); n; n = jalan.nextNode()) {
      const p = n.parentElement;
      if (!p || p.closest(LEWATI) || p.closest("section") !== b) continue;
      const blok = p.closest("p, li, dd, blockquote, figcaption, td");
      if (!blok || ((blok.textContent || "").trim().length < 50 && !wajib.size)) continue;
      POLA.lastIndex = 0;
      if (POLA.test(n.nodeValue)) simpul.push(n);
    }
    for (const n of simpul) {
      const teks = n.nodeValue;
      const frag = document.createDocumentFragment();
      let akhir = 0, ubah = false;
      POLA.lastIndex = 0;
      for (const m of teks.matchAll(POLA)) {
        const id = cari.get(m[1].toLowerCase());
        if (!id || sudah.has(id) || (ISTILAH[id].umum && sudahHalaman.has(id) && !wajib.has(id))) continue;
        // blok pendek (sel tabel, keterangan) hanya dipakai untuk istilah wajib
        const blokN = n.parentElement?.closest("p, li, dd, blockquote, figcaption, td");
        if ((blokN?.textContent || "").trim().length < 50 && !wajib.has(id)) continue;
        sudah.add(id); if (ISTILAH[id].umum) sudahHalaman.add(id);
        frag.append(teks.slice(akhir, m.index));
        const s = el("span", { class: "istilah-tip", tabindex: "0", role: "button", "aria-haspopup": "dialog", "data-istilah": id }, m[1]);
        pasangPenanda(s);
        frag.append(s);
        akhir = m.index + m[1].length;
        ubah = true;
      }
      if (!ubah) continue;
      frag.append(teks.slice(akhir));
      n.replaceWith(frag);
    }
    barisIstilah(b);
  }
}

/**
 * Istilah wajib yang tidak muncul di teks bagian (misalnya hanya ada di judul, tabel, atau peraga)
 * ditampilkan sebagai deretan kecil di bawah judul bagian, dengan kartu hover yang sama.
 */
function barisIstilah(b) {
  const wajib = (b.dataset.istilahWajib || "").split(",").map((x) => x.trim()).filter((x) => ISTILAH[x]);
  if (!wajib.length) return;
  const ada = new Set([...b.querySelectorAll(".istilah-tip:not(.ti-sisa)")].map((x) => x.dataset.istilah));
  const sisa = [...new Set(wajib.filter((x) => !ada.has(x)))];
  let baris = b.querySelector(":scope .istilah-baris");
  if (!sisa.length) { baris?.remove(); return; }
  if (baris && baris.dataset.isi === sisa.join(",")) return;
  baris?.remove();
  baris = el("p", { class: "istilah-baris", "data-isi": sisa.join(",") }, el("span", {}, "Istilah di bagian ini"),
    ...sisa.map((k) => { const s = el("span", { class: "istilah-tip ti-sisa", tabindex: "0", role: "button", "aria-haspopup": "dialog", "data-istilah": k }, ISTILAH[k].t); pasangPenanda(s); return s; }));
  const kepala = b.querySelector(":scope > .kepala-bagian, :scope .kepala-bagian, :scope > header") || b.querySelector("h2, h3")?.parentElement;
  const judul = b.querySelector("h2, h3");
  if (kepala && kepala !== b) kepala.append(baris);
  else if (judul) judul.after(baris);
  else b.prepend(baris);
}

if (typeof document !== "undefined") {
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") sembunyi(); });
  document.addEventListener("click", (e) => { if (!e.target.closest?.(".tip-istilah")) sembunyi(); });
  window.addEventListener("scroll", () => { if (tip?.classList.contains("tampak") && !tip.matches(":hover")) sembunyi(); }, { passive: true });
  // singkatan (<abbr title>) memakai kartu yang sama: kepanjangan tampil sebagai kartu ringkas
  document.addEventListener("mouseover", (e) => {
    const a = e.target.closest?.("abbr[title], abbr[data-panjang]");
    if (!a) return;
    if (a.title) { a.dataset.panjang = a.title; a.removeAttribute("title"); a.tabIndex = 0; }
    clearTimeout(tSembunyi); clearTimeout(tTampil);
    tTampil = setTimeout(() => {
      siapkanTip();
      tip.replaceChildren(el("div", { class: "ti-kepala" }, el("b", {}, a.textContent), el("i", {}, "singkatan")), el("p", {}, a.dataset.panjang));
      sasaran = a; letakkan(tip, a); requestAnimationFrame(() => tip.classList.add("tampak"));
    }, 140);
    a.addEventListener("mouseleave", () => { clearTimeout(tTampil); jadwalSembunyi(); }, { once: true });
  });
}
