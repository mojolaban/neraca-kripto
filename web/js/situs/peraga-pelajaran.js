// Peraga pelajaran: sejarah, cara kerja blockchain, kategori token, teknologi inti (Panduan);
// alur model, sampling, dan zona waktu (Metodologi); alur proses bisnis (Pajak).
import { el, bilangan, dolar, persen, ambilJson, buatTip } from "./umum.js";
import { tambahanPph } from "../inti/hitung-pajak.js";
import { sha256, bitaKeHex } from "../inti/kode.js";
import { WARNA, kurangi, panggung, bingkai, pemutar, bezier, lembut, bulatan, partikel, tulis, kotak } from "./peraga-mesin.js";
import { gambarSketsa, posisi } from "./sketsa.js";

const teks = (s) => new TextEncoder().encode(s);
const hash = (s) => bitaKeHex(sha256(teks(s)));
const acak = (benih) => { let x = benih >>> 0; return () => { x = (x * 1664525 + 1013904223) >>> 0; return x / 4294967296; }; };

// ---------------------------------------------------------------------------
// 1. Linimasa sejarah

const PERISTIWA = [
  { th: "1983", wil: "dunia", j: "Uang elektronik anonim", t: "David Chaum menerbitkan makalah tanda tangan buta (blind signature), dasar konsep uang digital yang tidak bisa dilacak. Gagasannya kemudian dijalankan lewat DigiCash." },
  { th: "2008", wil: "dunia", j: "Whitepaper Bitcoin", t: "Pada 31 Oktober 2008, Satoshi Nakamoto menerbitkan makalah 'Bitcoin: A Peer-to-Peer Electronic Cash System'. Masalah pengeluaran ganda dipecahkan tanpa bank, lewat buku besar bersama dan proof of work." },
  { th: "2009", wil: "dunia", j: "Blok pertama", t: "Blok genesis Bitcoin ditambang pada 3 Januari 2009. Sejak itu blockchain Bitcoin terus bertambah tanpa pernah berhenti." },
  { th: "2010", wil: "dunia", j: "Transaksi barang pertama", t: "Pada 22 Mei 2010, 10.000 BTC ditukar dengan dua pizza. Ini tercatat sebagai pembelian barang nyata pertama yang terkenal dengan Bitcoin." },
  { th: "2014", wil: "dunia", j: "Runtuhnya Mt. Gox dan lahirnya Tether", t: "Exchange terbesar saat itu, Mt. Gox, bangkrut setelah kehilangan ratusan ribu BTC. Pada tahun yang sama Tether (USDT) diluncurkan dan kelak menjadi stablecoin terbesar." },
  { th: "2015", wil: "dunia", j: "Ethereum dan smart contract", t: "Ethereum diluncurkan pada 30 Juli 2015. Blockchain kini bisa menjalankan program, sehingga siapa pun dapat menerbitkan token dan membangun layanan keuangan." },
  { th: "2017", wil: "dunia", j: "Demam ICO", t: "Ribuan proyek menghimpun dana dengan menjual token baru. Harga Bitcoin mendekati US$20.000 pada Desember 2017, lalu turun tajam setahun kemudian." },
  { th: "2018", wil: "id", j: "Kripto menjadi komoditas", t: "Permendag 99/2018 menetapkan aset kripto sebagai komoditas yang dapat diperdagangkan di bursa berjangka, di bawah pengawasan Bappebti." },
  { th: "2019", wil: "id", j: "Aturan teknis Bappebti", t: "Peraturan Bappebti 5/2019 mengatur penyelenggaraan pasar fisik aset kripto, termasuk syarat pedagang, kustodian, dan bursa." },
  { th: "2020", wil: "dunia", j: "Musim DeFi", t: "Protokol pinjam-meminjam dan bursa terdesentralisasi tumbuh pesat. Nilai aset yang dikunci di DeFi naik dari ratusan juta menjadi belasan miliar dolar dalam setahun." },
  { th: "2021", wil: "dunia", j: "NFT dan legal tender", t: "Penjualan NFT melonjak. El Salvador menjadikan Bitcoin alat pembayaran yang sah mulai September 2021." },
  { th: "2022", wil: "dunia", j: "Terra/LUNA, The Merge, dan FTX", t: "Stablecoin algoritmik UST runtuh pada Mei 2022. Ethereum beralih dari proof of work ke proof of stake pada September. Exchange FTX bangkrut pada November." },
  { th: "2022", wil: "id", j: "Pajak kripto dimulai", t: "PMK 68/2022 berlaku 1 Mei 2022: PPh final 0,1% dan PPN atas transaksi di pedagang terdaftar Bappebti." },
  { th: "2023", wil: "id", j: "UU P2SK", t: "UU 4/2023 tentang Pengembangan dan Penguatan Sektor Keuangan mengalihkan pengawasan aset kripto dari Bappebti ke OJK, dengan masa transisi." },
  { th: "2024", wil: "dunia", j: "ETF Bitcoin spot", t: "Regulator pasar modal Amerika Serikat menyetujui ETF Bitcoin spot pada Januari 2024. Halving keempat terjadi pada April 2024." },
  { th: "2025", wil: "id", j: "OJK mengawasi, pajak dirombak", t: "Sejak 10 Januari 2025 kripto diawasi OJK sebagai aset keuangan digital (POJK 27/2024). Mulai 1 Agustus 2025, PMK 50/2025 menghapus PPN atas penyerahan kripto dan menetapkan PPh final 0,21% di dalam negeri serta 1% di platform luar negeri." },
  { th: "2026", wil: "id", j: "CARF berlaku", t: "PMK 108/2025 berlaku 1 Januari 2026. Penyedia jasa aset kripto wajib melaporkan data pengguna, dan pertukaran antarnegara direncanakan mulai 2027." },
];

export function linimasa(wadah) {
  const S = { wil: "semua", i: PERISTIWA.length - 1 };
  const jalur = el("ol", { class: "lini-jalur", role: "tablist", "aria-label": "Peristiwa" });
  const kartu = el("div", { class: "lini-kartu", "aria-live": "polite" });
  const saring = el("div", { class: "keping-pilih" }, ...[["semua", "Semua"], ["dunia", "Dunia"], ["id", "Indonesia"]].map(([v, n]) => el("button", { type: "button", "aria-pressed": String(v === "semua"), onclick: (e) => { S.wil = v; saring.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b === e.currentTarget))); gambar(); } }, n)));
  const putar = el("button", { type: "button", class: "tombol kedua kecil", "aria-pressed": "false" }, "Putar otomatis");
  let jam = null;
  putar.addEventListener("click", () => {
    if (jam) { clearInterval(jam); jam = null; putar.textContent = "Putar otomatis"; return; }
    putar.textContent = "Hentikan";
    const daftar = () => PERISTIWA.map((p, i) => [p, i]).filter(([p]) => S.wil === "semua" || p.wil === S.wil).map(([, i]) => i);
    S.i = daftar()[0]; pilih(S.i);
    jam = setInterval(() => { const d = daftar(); const n = d[(d.indexOf(S.i) + 1) % d.length]; pilih(n); }, 3800);
  });
  const pilih = (i) => {
    S.i = i; const p = PERISTIWA[i];
    jalur.querySelectorAll("button").forEach((b) => b.setAttribute("aria-selected", String(Number(b.dataset.i) === i)));
    // geser hanya wadah linimasa secara horizontal; scrollIntoView ikut menggulung halaman
    const b = jalur.querySelector(`[data-i="${i}"]`);
    const wadahGulir = jalur.parentElement;
    if (b && wadahGulir && wadahGulir.scrollWidth > wadahGulir.clientWidth) {
      const rb = b.getBoundingClientRect(), rw = wadahGulir.getBoundingClientRect();
      const kiri = wadahGulir.scrollLeft + (rb.left - rw.left) - (rw.width - rb.width) / 2;
      wadahGulir.scrollTo({ left: Math.max(0, kiri), behavior: kurangi() ? "auto" : "smooth" });
    }
    kartu.replaceChildren(el("div", { class: "lini-isi", "data-wil": p.wil }, el("span", { class: "lini-tahun" }, p.th), el("div", {}, el("small", {}, p.wil === "id" ? "Indonesia" : "Dunia"), el("h4", {}, p.j), el("p", {}, p.t))));
  };
  const gambar = () => {
    jalur.replaceChildren(...PERISTIWA.map((p, i) => [p, i]).filter(([p]) => S.wil === "semua" || p.wil === S.wil).map(([p, i]) =>
      el("li", { "data-wil": p.wil }, el("button", { type: "button", role: "tab", "data-i": i, "aria-selected": String(i === S.i), onclick: () => { if (jam) putar.click(); pilih(i); } }, el("b", {}, p.th), el("span", {}, p.j)))));
    const ada = [...jalur.querySelectorAll("button")].map((b) => Number(b.dataset.i));
    pilih(ada.includes(S.i) ? S.i : ada[ada.length - 1]);
  };
  wadah.replaceChildren(el("div", { class: "lini-alat" }, saring, putar), el("div", { class: "lini-gulir" }, jalur), kartu);
  gambar();
}

// ---------------------------------------------------------------------------
// 2. Chain blok yang bisa diubah dan ditambang

export function rantaiBlok(figura) {
  const isi = bingkai(figura, { judul: "Coba sendiri: rantai blok" });
  const SULIT = "00";
  const blok = [
    { tx: "Andi → Budi: 2,5", nonce: 0 },
    { tx: "Budi → Citra: 1,0\nAndi → Dewi: 0,4", nonce: 0 },
    { tx: "Citra → Exchange: 0,8", nonce: 0 },
    { tx: "Dewi → Eka: 0,2\nExchange → Budi: 0,5", nonce: 0 },
  ];
  const tambang = (b, prev) => { for (let n = 0; n < 200000; n++) { if (hash(`${prev}|${b.tx}|${n}`).startsWith(SULIT)) return n; } return 0; };
  let prev = "0".repeat(64);
  for (const b of blok) { b.nonce = tambang(b, prev); prev = hash(`${prev}|${b.tx}|${b.nonce}`); }
  const wadah = el("div", { class: "rantai" });
  const ket = el("p", { class: "peraga-ringkas" });
  const segarkan = () => {
    let p = "0".repeat(64), rusak = false;
    wadah.querySelectorAll(".blok").forEach((d, i) => {
      const b = blok[i], h = hash(`${p}|${b.tx}|${b.nonce}`), sah = h.startsWith(SULIT) && !rusak;
      d.querySelector(".prev").textContent = p.slice(0, 16) + "…";
      d.querySelector(".hash").textContent = h.slice(0, 16) + "…";
      d.querySelector(".nonce").textContent = bilangan(b.nonce);
      d.dataset.sah = String(sah);
      if (!sah) rusak = true;
      p = h;
    });
    ket.textContent = rusak
      ? "Satu catatan diubah, sehingga hash bloknya berubah dan tidak lagi cocok dengan 'hash sebelumnya' di blok berikutnya. Semua blok sesudahnya ikut tidak sah. Untuk memalsukan, seseorang harus menambang ulang semua blok itu lebih cepat dari seluruh jaringan."
      : "Setiap blok memuat hash blok sebelumnya. Ubah salah satu catatan transaksi untuk melihat apa yang terjadi, lalu coba tambang ulang.";
  };
  blok.forEach((b, i) => {
    const area = el("textarea", { rows: 3, spellcheck: "false", "aria-label": `Catatan transaksi blok ${i + 1}` }, b.tx);
    area.addEventListener("input", () => { b.tx = area.value; segarkan(); });
    const t = el("button", { type: "button", class: "tombol-tambang" }, "Tambang ulang");
    t.addEventListener("click", () => {
      let p = "0".repeat(64);
      for (let j = 0; j < i; j++) p = hash(`${p}|${blok[j].tx}|${blok[j].nonce}`);
      t.textContent = "Menambang…"; t.disabled = true;
      setTimeout(() => { b.nonce = tambang(b, p); t.textContent = "Tambang ulang"; t.disabled = false; segarkan(); }, 30);
    });
    wadah.append(el("div", { class: "blok" },
      el("header", {}, el("b", {}, `Blok ${i + 1}`), el("span", { class: "status" })),
      el("label", {}, "Transaksi", area),
      el("dl", {}, el("dt", {}, "Hash sebelumnya"), el("dd", { class: "prev kode" }), el("dt", {}, "Nonce"), el("dd", { class: "nonce kode" }), el("dt", {}, "Hash blok ini"), el("dd", { class: "hash kode" })),
      t));
  });
  isi.append(ket, wadah, el("p", { class: "peraga-catatan" }, `Hash dihitung dengan SHA-256 sungguhan di browser ini. Blok dianggap sah bila hash-nya diawali "${SULIT}". Di Bitcoin syaratnya jauh lebih berat, sehingga satu blok butuh kerja triliunan kali lipat.`));
  segarkan();
}

// ---------------------------------------------------------------------------
// 3. Kategori token

const KATEGORI = [
  { id: "native", fungsi: "nilai", nama: "Koin asli jaringan", contoh: "BTC, LTC", warna: "var(--masuk)", inti: "Aset bawaan sebuah blockchain yang dipakai untuk membayar biaya dan sebagai imbalan penambang.", nilai: "Harga pasar di exchange; likuid.", pajak: "Penjualan lewat PPMSE dikenai PPh 22 final (PMK 50/2025). Imbalan menambang dikenai PPh tarif umum mulai 2026.", risiko: "Volatil; jejaknya terbuka di blockchain." },
  { id: "platform", fungsi: "nilai", nama: "Token platform (gas)", contoh: "ETH, TRX, SOL, BNB", warna: "var(--masuk)", inti: "Bahan bakar jaringan yang menjalankan smart contract. Juga dipakai untuk staking pada jaringan proof of stake.", nilai: "Harga pasar; imbal hasil staking menambah jumlah koin.", pajak: "Sama seperti koin asli. Reward staking adalah penghasilan yang dilaporkan sendiri.", risiko: "Bergantung pada aktivitas jaringannya." },
  { id: "stable-fiat", fungsi: "bayar", nama: "Stablecoin berjamin fiat", contoh: "USDT, USDC, IDRT", warna: "var(--lokal)", inti: "Token yang nilainya dipatok 1:1 ke mata uang, dijamin cadangan kas dan surat berharga milik penerbit.", nilai: "Sekitar 1 dolar atau 1 rupiah; selisih kurs menimbulkan untung atau rugi.", pajak: "Diperlakukan sebagai aset kripto. Pendapatan cadangan penerbit dikenai pajak di negara penerbit.", risiko: "Bergantung pada kejujuran dan kecukupan cadangan penerbit." },
  { id: "stable-algo", fungsi: "bayar", nama: "Stablecoin algoritmik", contoh: "UST (runtuh 2022), DAI (berjamin kripto)", warna: "var(--lokal)", inti: "Patokan harga dijaga dengan algoritma atau jaminan kripto berlebih, bukan cadangan kas.", nilai: "Bisa lepas dari patokan dalam kondisi pasar ekstrem.", pajak: "Sama seperti aset kripto lain.", risiko: "Runtuhnya UST pada Mei 2022 menghapus puluhan miliar dolar dalam beberapa hari." },
  { id: "tata-kelola", fungsi: "hak", nama: "Token tata kelola", contoh: "UNI, AAVE, MKR", warna: "var(--banding)", inti: "Memberi hak suara atas aturan sebuah protokol DeFi, kadang juga bagian pendapatannya.", nilai: "Harga pasar; bisa menghasilkan pembagian pendapatan.", pajak: "Pembagian pendapatan protokol adalah penghasilan.", risiko: "Kendali sering terpusat di segelintir pemegang besar." },
  { id: "utilitas", fungsi: "hak", nama: "Token utilitas atau exchange", contoh: "BNB, OKB, token aplikasi", warna: "var(--banding)", inti: "Memberi akses ke layanan: diskon biaya, hak ikut penjualan token, atau fitur aplikasi.", nilai: "Harga pasar; manfaat tergantung layanan penerbit.", pajak: "Token yang dibagikan sebagai promosi atau hadiah adalah penghasilan bagi penerima.", risiko: "Nilai sangat bergantung pada penerbitnya." },
  { id: "wrapped", fungsi: "nilai", nama: "Token terbungkus", contoh: "WBTC, WETH, token bridge", warna: "var(--masuk)", inti: "Representasi aset dari chain lain. Aset aslinya dikunci, lalu versi setaranya diterbitkan.", nilai: "Mengikuti aset aslinya.", pajak: "Membungkus atau membuka bungkus bukan penjualan, tetapi sering disertai swap.", risiko: "Bridge dan kustodiannya menjadi titik rawan peretasan." },
  { id: "nft", fungsi: "hak", nama: "NFT", contoh: "Karya digital, tiket, item game", warna: "var(--banding)", inti: "Token yang masing-masing unik dan tidak bisa saling dipertukarkan.", nilai: "Sulit dinilai; transaksi pembanding sedikit.", pajak: "Penjualan menghasilkan keuntungan yang dilaporkan; penilaian bisa memakai PMK 79/2023.", risiko: "Rawan wash trading untuk menggelembungkan harga." },
  { id: "meme", fungsi: "nilai", nama: "Memecoin", contoh: "DOGE, token komunitas", warna: "var(--masuk)", inti: "Token yang nilainya didorong komunitas dan tren, biasanya tanpa manfaat teknis khusus.", nilai: "Sangat volatil; likuiditas bisa hilang mendadak.", pajak: "Sama seperti aset kripto lain.", risiko: "Banyak dipakai untuk skema pump-and-dump." },
  { id: "privasi", fungsi: "bayar", nama: "Privacy coin", contoh: "XMR, ZEC", warna: "var(--lokal)", inti: "Menyembunyikan pengirim, penerima, atau nilai transaksi secara bawaan.", nilai: "Harga pasar; makin jarang diperdagangkan di exchange berizin.", pajak: "Kewajiban pajak tidak berubah, tetapi pengawasannya jauh lebih sulit.", risiko: "Sering dikeluarkan dari daftar exchange karena aturan APU PPT." },
  { id: "rwa", fungsi: "hak", nama: "Aset dunia nyata yang ditokenisasi", contoh: "Obligasi tokenisasi, emas tokenisasi", warna: "var(--banding)", inti: "Token yang mewakili kepemilikan aset di luar blockchain, seperti surat utang atau emas.", nilai: "Mengikuti aset dasarnya.", pajak: "Perlakuannya bisa mengikuti aset dasarnya; perlu penegasan kasus per kasus.", risiko: "Hak hukum atas aset dasar bergantung pada penerbit dan yurisdiksinya." },
];
const FUNGSI = { semua: "Semua", nilai: "Penyimpan nilai", bayar: "Alat tukar dan stablecoin", hak: "Hak dan akses" };

const LENSA = {
  lembaga: {
    judul: "Menurut lembaga internasional",
    pengantar: "Setiap lembaga mengelompokkan aset kripto sesuai tugasnya: mencegah pencucian uang, bertukar data pajak, menjaga kesehatan bank, atau melindungi konsumen. Satu token yang sama bisa masuk kelompok berbeda di tiap kerangka.",
    kartu: [
      { siapa: "FATF", tugas: "Anti pencucian uang", istilah: "Virtual asset", def: "Representasi digital nilai yang dapat diperdagangkan atau ditransfer secara digital dan dipakai untuk pembayaran atau investasi. Tidak termasuk representasi digital mata uang fiat, efek, dan aset keuangan lain yang sudah diatur; CBDC bukan virtual asset.", kelompok: [["Virtual asset", "BTC, ETH, stablecoin, sebagian NFT yang dipakai untuk pembayaran atau investasi"], ["Bukan virtual asset", "CBDC, saldo rekening bank digital, efek yang sudah diatur"]], kaitan: "Penyedia jasanya disebut VASP dan wajib menerapkan travel rule. Kewajiban ini menjadi dasar data identitas pengirim dan penerima di exchange.", url: "https://www.fatf-gafi.org/en/publications/fatfrecommendations/documents/guidance-rba-virtual-assets-2021.html" },
      { siapa: "OECD", tugas: "Pertukaran informasi pajak (CARF)", istilah: "Relevant Crypto-Asset", def: "Aset kripto adalah representasi digital nilai yang bertumpu pada buku besar terdistribusi yang diamankan kriptografi. Yang dilaporkan adalah Relevant Crypto-Asset, yaitu semua aset kripto kecuali yang dikecualikan.", kelompok: [["Dilaporkan lewat CARF", "Aset kripto untuk pembayaran atau investasi, termasuk stablecoin"], ["Dilaporkan lewat CRS", "CBDC dan Specified Electronic Money Products (uang elektronik yang mewakili satu mata uang dan dapat ditebus setara)"], ["Dikecualikan", "Aset kripto yang tidak dapat dipakai untuk pembayaran atau investasi"]], kaitan: "Indonesia mengadopsinya lewat PMK 108/2025. Data transaksi WNI di exchange luar negeri akan mengalir ke DJP melalui pertukaran otomatis.", url: "https://www.oecd.org/en/publications/international-standards-for-automatic-exchange-of-information-in-tax-matters_896d79d1-en/full-report.html" },
      { siapa: "Basel Committee (BCBS)", tugas: "Kehati-hatian perbankan", istilah: "Kelompok 1 dan 2", def: "Standar modal bank atas eksposur aset kripto, berlaku 1 Januari 2025. Kelompok menentukan seberapa besar modal yang harus disiapkan bank.", kelompok: [["Kelompok 1a", "Aset tradisional yang ditokenisasi"], ["Kelompok 1b", "Stablecoin dengan mekanisme stabilisasi yang efektif"], ["Kelompok 2a", "Kripto tanpa jaminan yang memenuhi kriteria lindung nilai"], ["Kelompok 2b", "Sisanya, dengan bobot risiko 1.250%"]], kaitan: "Eksposur bank ke Kelompok 2 umumnya dibatasi 1% modal Tier 1, sehingga bank cenderung menjaga jarak dari kripto tanpa jaminan.", url: "https://www.bis.org/bcbs/publ/d545.pdf" },
      { siapa: "Uni Eropa (MiCA)", tugas: "Perlindungan konsumen dan pasar", istilah: "EMT, ART, dan lainnya", def: "Regulasi (EU) 2023/1114 membagi aset kripto menjadi tiga jenis dan mewajibkan izin bagi penerbit serta penyedia jasanya.", kelompok: [["E-money token (EMT)", "Merujuk nilai satu mata uang resmi, misalnya stablecoin dolar atau euro"], ["Asset-referenced token (ART)", "Merujuk nilai atau hak lain, atau gabungannya, misalnya sekeranjang mata uang atau emas"], ["Aset kripto lainnya", "Termasuk utility token dan kripto tanpa jaminan seperti BTC"], ["Di luar MiCA", "Instrumen keuangan, CBDC, dan NFT yang benar-benar unik"]], kaitan: "Exchange global yang melayani pengguna Eropa menyesuaikan produknya dengan MiCA, sehingga daftar stablecoin yang tersedia bisa berbeda antarwilayah.", url: "https://www.esma.europa.eu/publications-and-data/interactive-single-rulebook/mica/article-3-definitions" },
    ],
  },
  hukum: {
    judul: "Menurut hukum Indonesia",
    pengantar: "Di Indonesia aset kripto adalah aset keuangan digital yang boleh diperdagangkan, bukan mata uang. Status itu ditentukan beberapa aturan yang saling mengisi.",
    kartu: [
      { siapa: "UU 4/2023 (P2SK)", tugas: "Undang-undang sektor keuangan", istilah: "Aset keuangan digital", def: "Aset kripto ditempatkan sebagai bagian dari aset keuangan digital, dan pengawasannya dialihkan dari Bappebti ke OJK. Peralihan efektif sejak 10 Januari 2025.", kelompok: [["Sebelum 2025", "Komoditas yang diperdagangkan di pasar fisik di bawah Bappebti"], ["Sejak 2025", "Aset keuangan digital di bawah OJK"]], kaitan: "Exchange lokal kini berizin OJK; nilai transaksi yang dipakai situs ini sebagai pembanding berasal dari OJK.", url: "https://peraturan.bpk.go.id/Details/240203/uu-no-4-tahun-2023" },
      { siapa: "POJK 27/2024 jo. POJK 23/2025", tugas: "Aturan perdagangan OJK", istilah: "Daftar Aset Keuangan Digital", def: "Aset keuangan digital terdiri atas aset kripto dan aset keuangan digital lainnya, termasuk derivatifnya. Yang boleh diperdagangkan pedagang berizin hanya aset dalam daftar yang ditetapkan bursa dan dievaluasi paling lama tiap tiga bulan.", kelompok: [["Masuk daftar", "Boleh diperdagangkan di exchange berizin di Indonesia"], ["Tidak masuk daftar", "Tidak boleh ditawarkan pedagang berizin, tetapi tetap bisa dibeli di platform luar negeri"]], kaitan: "Token di luar daftar menjadi salah satu alasan pengguna berpindah ke exchange luar negeri, arus yang diukur situs ini.", url: "https://ojk.go.id/id/regulasi/Pages/POJK-27-2024-AKD-AK.aspx" },
      { siapa: "UU 7/2011 dan Bank Indonesia", tugas: "Mata uang dan sistem pembayaran", istilah: "Bukan alat pembayaran", def: "Rupiah adalah satu-satunya alat pembayaran yang sah di Indonesia. Aset kripto boleh dimiliki dan diperdagangkan, tetapi tidak boleh dipakai untuk membayar barang dan jasa.", kelompok: [["Rupiah dan CBDC", "Alat pembayaran sah, diterbitkan Bank Indonesia"], ["Aset kripto, termasuk stablecoin", "Aset yang diperdagangkan, bukan uang"]], kaitan: "Pembayaran dengan kripto di dalam negeri sekaligus menjadi indikasi pelanggaran dan indikasi transaksi yang tidak tercatat di sistem perbankan.", url: "https://peraturan.bpk.go.id/Details/39182/uu-no-7-tahun-2011" },
      { siapa: "PMK 50/2025 dan PMK 108/2025", tugas: "Perpajakan dan pelaporan", istilah: "Setara surat berharga", def: "Untuk keperluan pajak, aset kripto didefinisikan ulang sebagai representasi digital nilai yang memakai buku besar terdistribusi dan dipersamakan dengan surat berharga. Penyedia jasa aset kripto wajib melaporkan data pengguna menurut standar CARF.", kelompok: [["Penyerahan aset kripto", "Tidak dikenai PPN"], ["Jasa exchange dan jasa verifikasi penambang", "Tetap dikenai PPN"]], kaitan: "Perubahan status ini yang membuat kolom PPN di tabel ketentuan pajak bernilai nol sejak Agustus 2025.", url: "https://peraturan.bpk.go.id/Details/326291/pmk-no-50-tahun-2025" },
    ],
  },
  pajak: {
    judul: "Menurut perlakuan pajak",
    pengantar: "Untuk pajak, yang menentukan bukan jenis tokennya, melainkan peristiwa yang menghasilkan penghasilan: dijual, ditambang, di-stake, atau diterima gratis.",
    kartu: [
      { siapa: "Dijual di exchange dalam negeri", tugas: "PMK 50/2025", istilah: "PPh 22 final 0,21%", def: "Termasuk penukaran antaraset kripto. Dipungut oleh exchange berizin dari nilai transaksi, sehingga penjual tidak perlu menghitung untung atau rugi.", kelompok: [["Pemungut", "Exchange dalam negeri"], ["Dasar", "Nilai transaksi"]], kaitan: "Arus wallet exchange lokal yang diukur situs ini menjadi gambaran dasar pemungutan tersebut.", url: "https://peraturan.bpk.go.id/Details/326291/pmk-no-50-tahun-2025" },
      { siapa: "Dijual di platform luar negeri", tugas: "PMK 50/2025", istilah: "PPh 22 final 1%", def: "Dipungut oleh platform luar negeri yang ditunjuk, atau disetor sendiri oleh wajib pajak bila platform tidak memungut.", kelompok: [["Pemungut", "Platform luar negeri yang ditunjuk, atau setor sendiri"], ["Dasar", "Nilai transaksi"]], kaitan: "Pajak inilah yang diperkirakan bagian simulasi di halaman Potensi pajak.", url: "https://peraturan.bpk.go.id/Details/326291/pmk-no-50-tahun-2025" },
      { siapa: "Ditambang", tugas: "PMK 50/2025", istilah: "PPh tarif umum dan PPN", def: "Penghasilan penambang dikenai tarif umum mulai tahun pajak 2026. Jasa verifikasi transaksi oleh penambang yang menjadi PKP dikenai PPN dengan besaran tertentu.", kelompok: [["PPh", "Tarif Pasal 17 atas penghasilan neto"], ["PPN", "Atas jasa verifikasi"]], kaitan: "Imbalan blok terlihat di chain sebagai transaksi coinbase ke alamat penambang.", url: "https://peraturan.bpk.go.id/Details/326291/pmk-no-50-tahun-2025" },
      { siapa: "Staking, airdrop, hadiah", tugas: "Ketentuan umum UU PPh", istilah: "Penghasilan, belum diatur khusus", def: "DJP menyatakan imbalan staking adalah objek pajak, tetapi PMK 50/2025 belum mengaturnya secara khusus. Token gratis dari airdrop atau hadiah pada prinsipnya juga tambahan kemampuan ekonomis.", kelompok: [["Dasar", "Pasal 4 ayat (1) UU PPh"], ["Nilai", "Lazimnya nilai wajar saat diterima"]], kaitan: "Pola airdrop dan imbalan staking terlihat di chain, tetapi staking di exchange hanya tercatat di pembukuan exchange.", url: "https://news.ddtc.co.id/berita/nasional/1813118/pmk-502025-tak-muat-aturan-soal-staking-aset-kripto-ini-kata-djp" },
      { siapa: "Dimiliki", tugas: "SPT Tahunan", istilah: "Harta", def: "Aset kripto yang dimiliki dilaporkan sebagai harta dalam SPT Tahunan, pada Lampiran L-1 Bagian A kelompok investasi dengan deskripsi investasi lainnya, beserta lokasi, harga perolehan, tahun perolehan, dan nilai saat ini.", kelompok: [["Bukti", "Saldo exchange, alamat wallet, riwayat transaksi"]], kaitan: "Data CARF dan penelusuran on-chain membantu menguji kelengkapan harta yang dilaporkan.", url: "https://news.ddtc.co.id/berita/nasional/1818023/kring-pajak-beberkan-cara-pelaporan-aset-kripto-di-spt-tahunan" },
    ],
  },
};


// ---- Visual pendamping tiap lensa kategori ----

// Satu token, empat kerangka. Status: "ya" (masuk cakupan), "tidak" (di luar), "beda" (bergantung syarat).
const KERANGKA = [["FATF", "Anti pencucian uang"], ["OECD CARF", "Pertukaran data pajak"], ["Basel (BCBS)", "Modal bank"], ["MiCA (Uni Eropa)", "Izin dan konsumen"]];
const MATRIKS = [
  { t: "BTC", s: "koin asli, tanpa penerbit", sel: [["ya", "Virtual asset"], ["ya", "Relevant Crypto-Asset"], ["beda", "Kelompok 2a bila lolos kriteria lindung nilai, selain itu 2b"], ["ya", "Aset kripto lainnya (tanpa penerbit; yang diatur penyedia jasanya)"]] },
  { t: "USDC, USDT", s: "stablecoin dolar", sel: [["ya", "Virtual asset"], ["ya", "Relevant Crypto-Asset"], ["beda", "Kelompok 1b bila mekanisme stabilisasinya lolos uji, selain itu Kelompok 2"], ["ya", "E-money token; di Uni Eropa hanya penerbit berizin yang boleh ditawarkan"]] },
  { t: "UNI, AAVE", s: "token tata kelola", sel: [["ya", "Virtual asset"], ["ya", "Relevant Crypto-Asset"], ["beda", "Kelompok 2a atau 2b"], ["ya", "Aset kripto lainnya"]] },
  { t: "NFT karya unik", s: "koleksi, bukan investasi", sel: [["beda", "Bukan virtual asset bila tidak dipakai untuk pembayaran atau investasi"], ["beda", "Dikecualikan bila tidak dapat dipakai untuk pembayaran atau investasi"], ["beda", "Bergantung fungsinya"], ["tidak", "Di luar MiCA bila benar-benar unik"]] },
  { t: "Obligasi tokenisasi", s: "efek dalam bentuk token", sel: [["tidak", "Efek yang sudah diatur, bukan virtual asset"], ["ya", "Tetap masuk CARF; aturan khusus mencegah pelaporan ganda dengan CRS"], ["ya", "Kelompok 1a: aset tradisional yang ditokenisasi"], ["tidak", "Di luar MiCA; diatur sebagai instrumen keuangan"]] },
  { t: "CBDC", s: "uang digital bank sentral", sel: [["tidak", "Bukan virtual asset"], ["tidak", "Dilaporkan lewat CRS, bukan CARF"], ["tidak", "Di luar standar aset kripto"], ["tidak", "Di luar MiCA"]] },
];
const LABEL_STATUS = { ya: "masuk cakupan", tidak: "di luar cakupan", beda: "bergantung syarat" };

function matriksLembaga() {
  let pilih = 0;
  const tabel = el("div", { class: "matriks-lembaga", role: "table", "aria-label": "Satu token menurut empat kerangka internasional" });
  const ringkas = el("p", { class: "ringkas-matriks", "aria-live": "polite" });
  const gambar = () => {
    tabel.replaceChildren(
      el("div", { class: "mx-baris mx-kepala", role: "row" }, el("span", { role: "columnheader" }, "Token"), ...KERANGKA.map(([n, t]) => el("span", { role: "columnheader" }, el("b", {}, n), el("small", {}, t)))),
      ...MATRIKS.map((m, i) => el("button", { type: "button", class: "mx-baris", role: "row", "aria-pressed": String(i === pilih), onclick: () => { pilih = i; gambar(); } },
        el("span", { class: "mx-token", role: "rowheader" }, el("b", {}, m.t), el("small", {}, m.s)),
        ...m.sel.map(([st, teks]) => el("span", { class: `mx-sel ${st}`, role: "cell", title: teks }, el("i", { "aria-hidden": "true" }), el("span", {}, i === pilih ? teks : LABEL_STATUS[st]))))));
    const m = MATRIKS[pilih], n = m.sel.filter(([st]) => st === "ya").length;
    ringkas.textContent = `${m.t}: masuk cakupan ${n} dari 4 kerangka. Satu token yang sama diperlakukan berbeda karena tiap lembaga bertanya hal berbeda: apakah bisa dipakai mencuci uang, apakah perlu dilaporkan ke otoritas pajak, berapa modal yang harus disiapkan bank, dan siapa yang boleh menawarkannya.`;
  };
  gambar();
  return el("figure", { class: "vis-lensa" }, el("figcaption", {}, el("b", {}, "Satu token, empat kerangka"), el("span", {}, "Pilih baris untuk membaca alasannya")), tabel, ringkas,
    el("div", { class: "mx-legenda" }, ...Object.entries(LABEL_STATUS).map(([k, v]) => el("span", { class: `mx-sel ${k}` }, el("i"), v))));
}

// Linimasa hukum Indonesia: siapa yang mengatur dan bagaimana statusnya berubah.
const LINI_HUKUM = [
  { th: "2014", j: "Bukan alat pembayaran", t: "Bank Indonesia menegaskan bitcoin dan mata uang virtual lain bukan alat pembayaran yang sah, sejalan dengan UU 7/2011 tentang Mata Uang.", jalur: "bi" },
  { th: "2018", j: "Komoditas berjangka", t: "Permendag 99/2018 menetapkan aset kripto sebagai komoditas yang dapat diperdagangkan di bursa berjangka. Pengawasannya di Bappebti.", jalur: "bappebti" },
  { th: "2019", j: "Pasar fisik aset kripto", t: "Peraturan Bappebti 5/2019 mengatur pedagang fisik aset kripto, kewajiban izin, dan daftar aset yang boleh diperdagangkan.", jalur: "bappebti" },
  { th: "2022", j: "Pajak pertama", t: "PMK 68/2022 mulai 1 Mei 2022: PPh 22 final dan PPN atas penyerahan aset kripto lewat exchange.", jalur: "pajak" },
  { th: "2023", j: "UU P2SK dan bursa", t: "UU 4/2023 menempatkan aset kripto sebagai aset keuangan digital dan memindahkan pengawasannya ke OJK. Bursa, kliring, dan kustodian aset kripto mulai beroperasi.", jalur: "ojk" },
  { th: "2025", j: "Pindah ke OJK", t: "Sejak 10 Januari 2025 OJK mengawasi perdagangan aset kripto berdasarkan POJK 27/2024. Agustus 2025, PMK 50/2025 menghapus PPN atas penyerahan aset kripto dan mengubah tarif PPh 22 final.", jalur: "ojk" },
  { th: "2025", j: "CARF diadopsi", t: "PMK 108/2025 mewajibkan penyedia jasa aset kripto melaporkan data pengguna menurut standar CARF untuk pertukaran otomatis antarnegara.", jalur: "pajak" },
];
const JALUR_HUKUM = { bi: ["Bank Indonesia", "var(--lokal)"], bappebti: ["Bappebti (Kemendag)", "var(--keluar)"], ojk: ["OJK", "var(--masuk)"], pajak: ["Kemenkeu (pajak)", "var(--banding)"] };

function linimasaHukum() {
  let aktif = LINI_HUKUM.length - 2;
  const jalur = el("div", { class: "lh-jalur" });
  const detail = el("div", { class: "lh-detail", "aria-live": "polite" });
  const gambar = () => {
    jalur.replaceChildren(...Object.entries(JALUR_HUKUM).map(([id, [n, w]]) => el("div", { class: "lh-lajur", style: `--w:${w}` }, el("span", { class: "lh-nama" }, n),
      el("div", { class: "lh-rel" }, ...LINI_HUKUM.map((x, i) => x.jalur === id ? el("button", { type: "button", class: "lh-titik", style: `--x:${i}`, "aria-pressed": String(i === aktif), "aria-label": `${x.th}: ${x.j}`, onclick: () => { aktif = i; gambar(); } }, el("b", {}, x.th)) : null)))),
      el("div", { class: "lh-sumbu" }, ...LINI_HUKUM.map((x, i) => el("span", { style: `--x:${i}`, class: i === aktif ? "aktif" : null }, x.th))));
    const x = LINI_HUKUM[aktif];
    detail.replaceChildren(el("small", { style: `color:${JALUR_HUKUM[x.jalur][1]}` }, `${x.th} · ${JALUR_HUKUM[x.jalur][0]}`), el("b", {}, x.j), el("p", {}, x.t));
  };
  gambar();
  const tangga = el("div", { class: "lh-tangga" },
    el("div", { class: "uang" }, el("small", {}, "Alat pembayaran sah"), el("b", {}, "Rupiah, termasuk rupiah digital"), el("span", {}, "Bank Indonesia")),
    el("div", { class: "aset" }, el("small", {}, "Aset keuangan digital"), el("b", {}, "Aset kripto dalam daftar bursa"), el("span", {}, "Boleh diperdagangkan, diawasi OJK")),
    el("div", { class: "luar" }, el("small", {}, "Di luar daftar"), el("b", {}, "Token lain"), el("span", {}, "Tidak boleh ditawarkan exchange berizin")),
    el("div", { class: "larang" }, el("small", {}, "Dilarang"), el("b", {}, "Membayar barang dan jasa dengan kripto"), el("span", {}, "UU 7/2011")));
  return el("figure", { class: "vis-lensa" }, el("figcaption", {}, el("b", {}, "Siapa mengatur apa, dari tahun ke tahun"), el("span", {}, "Klik titik untuk membaca peristiwanya")), jalur, detail, tangga);
}

// Alur pajak: peristiwa, tempat, lalu pajaknya; dengan kalkulator untuk pajak final,
// tarif umum (progresif), dan gabungan keduanya. Tarif dibaca dari konfigurasi pajak.json.
const PERISTIWA_PAJAK = [
  { id: "jual", n: "Menjual atau menukar", tempat: true },
  { id: "tambang", n: "Menambang" },
  { id: "imbal", n: "Staking, airdrop, hadiah" },
  { id: "simpan", n: "Menyimpan sampai akhir tahun" },
];
function alurPajak() {
  const wadah = el("figure", { class: "vis-lensa" }, el("figcaption", {}, el("b", {}, "Dari peristiwa ke pajaknya"), el("span", {}, "Pilih peristiwa dan tempatnya, lalu geser nilainya")), el("p", { class: "bantu" }, "Memuat tarif…"));
  ambilJson("data/konfigurasi/pajak.json").then((K) => isiAlurPajak(wadah, K.ilustrasi)).catch(() => wadah.lastChild.replaceWith(el("p", { class: "bantu" }, "Tarif tidak dapat dimuat.")));
  return wadah;
}
function isiAlurPajak(wadah, T) {
  const S = { ev: "jual", tempat: "dn", nilai: 100e6, biaya: 40, lain: 120e6 };
  const kol1 = el("div", { class: "ap-kolom" }), kol2 = el("div", { class: "ap-kolom" }), kol3 = el("div", { class: "ap-kolom hasil" });
  const geser = el("div", { class: "ap-geser-wadah" });
  const rp = (v) => "Rp" + Math.round(v).toLocaleString("id-ID");
  const pct = (v) => `${(v * 100).toLocaleString("id-ID", { maximumFractionDigits: 2 })}%`;
  const slider = (label, kunci, { min, max, langkah, skala = 1e6, fmt = rp, bantu }) => {
    const out = el("output", {}, fmt(S[kunci]));
    const inp = el("input", { type: "range", min: String(min), max: String(max), step: String(langkah), value: String(S[kunci] / skala), "aria-label": label });
    const isiP = () => inp.style.setProperty("--p", `${((inp.value - min) / (max - min)) * 100}%`);
    isiP();
    inp.addEventListener("input", () => { S[kunci] = Number(inp.value) * skala; out.textContent = fmt(S[kunci]); isiP(); hitung(); });
    return el("label", { class: "ap-geser" }, el("span", {}, label, bantu ? el("small", {}, bantu) : null), inp, out);
  };
  const batang = (bagian) => {
    const total = bagian.reduce((a, b) => a + b.v, 0);
    return el("div", { class: "ap-batang" }, ...bagian.filter((b) => b.v > 0).map((b) => el("i", { style: `flex:${b.v};background:${b.w}`, title: `${b.n}: ${rp(b.v)}` })), total ? null : el("em", {}, "tidak ada pajak"));
  };
  const gambarKendali = () => {
    kol1.replaceChildren(el("small", {}, "1. Peristiwa"), ...PERISTIWA_PAJAK.map((p) => el("button", { type: "button", "aria-pressed": String(p.id === S.ev), onclick: () => { S.ev = p.id; gambarKendali(); } }, p.n)));
    const pakaiTempat = PERISTIWA_PAJAK.find((p) => p.id === S.ev).tempat;
    kol2.replaceChildren(el("small", {}, "2. Lewat mana"), ...(pakaiTempat ? [["dn", "Exchange berizin dalam negeri"], ["ln", "Platform luar negeri"], ["p2p", "Langsung antarorang atau DEX"]].map(([v, n]) => el("button", { type: "button", "aria-pressed": String(v === S.tempat), onclick: () => { S.tempat = v; gambarKendali(); } }, n)) : [el("p", { class: "redup" }, "Tidak bergantung tempat")]));
    const final = S.ev === "jual" && S.tempat !== "p2p";
    const kendali = [];
    if (S.ev === "simpan") kendali.push(slider("Nilai aset kripto pada 31 Desember", "nilai", { min: 1, max: 2000, langkah: 1 }));
    else if (final) kendali.push(slider("Nilai transaksi", "nilai", { min: 1, max: 2000, langkah: 1 }));
    else {
      kendali.push(slider(S.ev === "tambang" ? "Imbalan menambang setahun" : S.ev === "imbal" ? "Nilai token saat diterima" : "Keuntungan setahun", "nilai", { min: 1, max: 2000, langkah: 1, bantu: S.ev === "jual" ? "harga jual dikurangi harga perolehan" : "nilai rupiah saat diterima" }));
      if (S.ev === "tambang") kendali.push(slider("Biaya listrik, alat, dan operasional", "biaya", { min: 0, max: 95, langkah: 1, skala: 1, fmt: (v) => `${v}% dari imbalan` }));
      kendali.push(slider("Penghasilan lain setahun", "lain", { min: 0, max: 2000, langkah: 5, bantu: "gaji atau usaha lain; menentukan lapisan tarif" }));
    }
    geser.replaceChildren(...kendali);
    hitung();
  };
  const hitung = () => {
    const L = T.pasal17;
    let judul, isi, rinci = [], bagian = [];
    if (S.ev === "jual" && S.tempat !== "p2p") {
      const tarif = S.tempat === "dn" ? T.final_dn : T.final_ln;
      const pajak = S.nilai * tarif;
      judul = `PPh 22 final ${pct(tarif)}`;
      isi = S.tempat === "dn" ? "Dipungut otomatis oleh exchange dari nilai transaksi. Penjual tidak menghitung untung atau rugi." : "Dipungut platform luar negeri yang ditunjuk; bila tidak memungut, wajib pajak menyetor sendiri.";
      rinci = [[`PPh final ${pct(tarif)} × ${rp(S.nilai)}`, pajak]];
      bagian = [{ n: "PPh final", v: pajak, w: "var(--masuk)" }];
    } else if (S.ev === "simpan") {
      judul = "Dilaporkan sebagai harta"; isi = "Saldo pada akhir tahun dilaporkan di SPT Tahunan, termasuk yang disimpan di wallet pribadi dan exchange luar negeri. Kepemilikan saja tidak menimbulkan pajak.";
      rinci = [["Pajak atas kepemilikan", 0]];
    } else {
      const neto = S.ev === "tambang" ? S.nilai * (1 - S.biaya / 100) : S.nilai;
      const t = tambahanPph({ penghasilan: neto, lain: S.lain, ptkp: T.ptkp, lapisan: L });
      const lapisanBaru = t.sesudah.rinci.map((r) => { const lama = t.sebelum.rinci.find((x) => x.tarif === r.tarif)?.dasar || 0; return { ...r, tambah: r.dasar - lama }; }).filter((r) => r.tambah > 0);
      if (S.ev === "tambang") {
        const ppn = S.nilai * T.ppn_penambang;
        judul = "Gabungan: PPN besaran tertentu dan PPh tarif umum";
        isi = `Penambang yang menjadi PKP memungut PPN ${pct(T.ppn_penambang)} dari nilai kripto yang diterima, termasuk block reward. Penghasilan netonya (imbalan dikurangi biaya) dikenai tarif Pasal 17 bersama penghasilan lain. Bila hasil tambang kemudian dijual di exchange, penjualannya juga dipungut PPh final.`;
        rinci = [[`PPN ${pct(T.ppn_penambang)} × imbalan`, ppn], [`Penghasilan neto ${rp(neto)}`, null], ...lapisanBaru.map((r) => [`PPh ${pct(r.tarif)} × ${rp(r.tambah)}`, r.tambah * r.tarif])];
        bagian = [{ n: "PPN", v: ppn, w: "var(--banding)" }, ...lapisanBaru.map((r, k) => ({ n: `PPh ${pct(r.tarif)}`, v: r.tambah * r.tarif, w: ["#8FC2FF", "#4C9BFF", "#1F6FD1", "#164F98", "#0E3466"][Math.min(4, L.findIndex((x) => x.tarif === r.tarif))] }))];
      } else {
        judul = S.ev === "imbal" ? "Penghasilan dengan tarif umum" : "Ketentuan umum UU PPh";
        isi = S.ev === "imbal" ? "Belum diatur khusus dalam PMK 50/2025. Nilai wajar saat token diterima lazim dipakai sebagai penghasilan dan sekaligus harga perolehan untuk penjualan berikutnya." : "Tidak lewat pedagang yang memungut, sehingga keuntungannya dihitung dan dilaporkan sendiri dengan tarif umum. Tidak ada pihak ketiga yang memungut atau melapor; inilah bagian yang paling sulit diawasi.";
        rinci = lapisanBaru.map((r) => [`PPh ${pct(r.tarif)} × ${rp(r.tambah)}`, r.tambah * r.tarif]);
        bagian = lapisanBaru.map((r) => ({ n: `PPh ${pct(r.tarif)}`, v: r.tambah * r.tarif, w: ["#8FC2FF", "#4C9BFF", "#1F6FD1", "#164F98", "#0E3466"][Math.min(4, L.findIndex((x) => x.tarif === r.tarif))] }));
        if (!rinci.length) rinci = [["Masih tertutup PTKP", 0]];
      }
    }
    const total = rinci.reduce((a, [, v]) => a + (v || 0), 0);
    const dasar = S.ev === "tambang" || S.ev === "simpan" || (S.ev === "jual" && S.tempat !== "p2p") ? S.nilai : S.nilai;
    kol3.replaceChildren(el("small", {}, "3. Pajaknya"), el("b", {}, judul), el("p", {}, isi),
      el("div", { class: "ap-hitung" }, el("span", {}, "Perkiraan pajak"), el("strong", {}, rp(total)), batang(bagian),
        el("dl", {}, ...rinci.flatMap(([a, v]) => [el("dt", {}, a), el("dd", {}, v == null ? "" : rp(v))])),
        total > 0 && dasar ? el("span", { class: "redup" }, `setara ${pct(total / dasar)} dari nilai yang digeser`) : null));
  };
  wadah.lastChild.replaceWith(el("div", { class: "alur-pajak" }, kol1, kol2, kol3));
  wadah.append(geser, el("p", { class: "bantu" }, "Ilustrasi untuk wajib pajak orang pribadi tidak kawin tanpa tanggungan, memakai tarif PMK 50/2025 dan Pasal 17 UU PPh. Penghasilan lain menentukan lapisan tarif yang terkena. Ini bukan nasihat pajak."));
  gambarKendali();
}
const VISUAL_LENSA = { lembaga: matriksLembaga, hukum: linimasaHukum, pajak: alurPajak };

export function kategoriToken(wadah) {
  const S = { lensa: "fungsi", f: "semua", buka: null };
  const lensa = el("div", { class: "segmen lensa", role: "group", "aria-label": "Sudut pandang kategori" },
    ...[["fungsi", "Menurut fungsi"], ["lembaga", "Lembaga internasional"], ["hukum", "Hukum Indonesia"], ["pajak", "Perpajakan"]].map(([v, n]) => el("button", { type: "button", "data-l": v, "aria-pressed": String(v === "fungsi") }, n)));
  const badan = el("div");
  const saring = el("div", { class: "keping-pilih" }, ...Object.entries(FUNGSI).map(([v, n]) => el("button", { type: "button", "aria-pressed": String(v === "semua"), onclick: (e) => { S.f = v; saring.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b === e.currentTarget))); gambarFungsi(); } }, n)));
  const kisi = el("ul", { class: "kisi-token" });
  const gambarFungsi = () => {
    kisi.replaceChildren(...KATEGORI.filter((k) => S.f === "semua" || k.fungsi === S.f).map((k) => {
      const b = el("button", { type: "button", "aria-expanded": String(S.buka === k.id), onclick: () => { S.buka = S.buka === k.id ? null : k.id; gambarFungsi(); } },
        el("span", { class: "koin", style: `--w:${k.warna}` }, el("i"), el("i"), el("i")),
        el("span", { class: "isi-token" }, el("b", {}, k.nama), el("small", {}, k.contoh)));
      return el("li", { class: S.buka === k.id ? "buka" : null, style: `--w:${k.warna}` }, b,
        S.buka === k.id ? el("dl", {}, el("dt", {}, "Apa itu"), el("dd", {}, k.inti), el("dt", {}, "Cara menilai"), el("dd", {}, k.nilai), el("dt", {}, "Catatan pajak"), el("dd", {}, k.pajak), el("dt", {}, "Risiko"), el("dd", {}, k.risiko)) : null);
    }));
  };
  const gambarLensa = (id) => {
    const L = LENSA[id];
    return el("div", { class: "lensa-isi" }, el("p", { class: "bantu" }, L.pengantar), VISUAL_LENSA[id]?.(),
      el("ul", { class: "kartu-lensa" }, ...L.kartu.map((x, i) => el("li", { style: `--i:${i}` },
        el("header", {}, el("small", {}, x.tugas), el("h4", {}, x.siapa), el("span", { class: "istilah" }, x.istilah)),
        el("p", {}, x.def),
        el("dl", {}, ...x.kelompok.flatMap(([a, b]) => [el("dt", {}, a), el("dd", {}, b)])),
        el("p", { class: "kaitan" }, el("b", {}, "Kaitan dengan situs ini. "), x.kaitan),
        el("a", { href: x.url, rel: "noopener", target: "_blank" }, "Baca sumber")))));
  };
  const tampil = () => {
    if (S.lensa === "fungsi") { badan.replaceChildren(saring, kisi, el("p", { class: "bantu" }, "Klik sebuah kategori untuk membuka penjelasannya. Satu token bisa masuk lebih dari satu kategori; contoh di atas hanya ilustrasi, bukan rekomendasi.")); gambarFungsi(); }
    else badan.replaceChildren(gambarLensa(S.lensa));
  };
  lensa.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => { S.lensa = b.dataset.l; lensa.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); tampil(); }));
  wadah.replaceChildren(el("div", { class: "alat-lensa" }, el("span", {}, "Kelompokkan"), lensa), badan);
  tampil();
}

// ---------------------------------------------------------------------------
// 4. Teknologi inti

const TEK = [
  { id: "kunci", nama: "Kunci dan alamat", ket: "Private key adalah angka acak raksasa. Dari sana dihitung public key, lalu alamat. Arah perhitungannya hanya satu: alamat tidak bisa dibalik menjadi private key. Karena itu siapa pun boleh tahu sebuah alamat, tetapi hanya pemegang private key yang bisa memindahkan isinya." },
  { id: "pow", nama: "Proof of work", ket: "Penambang berlomba menebak angka (nonce) sampai hash bloknya memenuhi syarat. Yang pertama menemukan berhak menambah blok dan menerima imbalan. Memalsukan riwayat berarti harus mengalahkan daya hitung seluruh jaringan." },
  { id: "pos", nama: "Proof of stake", ket: "Validator mengunci koin sebagai jaminan. Jaringan memilih validator secara acak dengan peluang sebanding besar jaminannya. Validator yang curang kehilangan sebagian jaminannya (slashing)." },
  { id: "kontrak", nama: "Smart contract", ket: "Program yang tersimpan di blockchain dan berjalan persis seperti kodenya, seperti mesin penjual otomatis: masukkan token, aturan dijalankan, hasil keluar. Tidak ada pihak yang bisa menghentikannya di tengah jalan." },
  { id: "l2", nama: "Layer 2", ket: "Layer 2 adalah jaringan terpisah yang berjalan di luar chain utama (Layer 1) tetapi tersambung kepadanya lewat smart contract. Layer 2 sendiri juga blockchain, dengan blok dan biaya sendiri. Aset masuk lewat kontrak jembatan, transaksi diproses murah di Layer 2, lalu ringkasan beserta datanya dicatat berkala di chain utama. Karena ringkasan yang salah bisa dibantah di chain utama, keamanannya menumpang Layer 1. Jaringan terpisah yang tidak mencatat bukti ke chain utama disebut sidechain, bukan Layer 2. Arbitrum yang dipantau situs ini adalah Layer 2 Ethereum." },
];


const TEK_TAMBAHAN = {
  tanda: { nama: "Tanda tangan digital", ket: "Setiap transaksi ditandatangani dengan private key. Siapa pun bisa memeriksa keabsahan tanda tangan itu memakai public key, tanpa pernah melihat private key-nya. Mengubah satu angka saja dalam transaksi membuat tanda tangannya tidak cocok lagi, sehingga jaringan menolaknya.",
    adegan: { durasi: 8, simpul: { pk: { x: 0.12, y: 0.3, jenis: "kunci", label: "Private key", sub: "hanya pemilik", w: 0.16, warna: WARNA.merah }, tx: { x: 0.42, y: 0.3, jenis: "dokumen", label: "Kirim 0,6 ETH ke Budi", w: 0.24, warna: WARNA.teks },
      ttd: { x: 0.42, y: 0.62, jenis: "label", label: "tanda tangan", w: 0.18, warna: WARNA.kuning, muncul: 0.22 }, node: { x: 0.8, y: 0.45, jenis: "server", label: "Node jaringan", w: 0.2, nilai: [[0, "menunggu"], [0.5, "sah: diteruskan"], [0.78, "ditolak"]], warna: WARNA.fiat, sorot: [0.5, 0.95] },
      pub: { x: 0.8, y: 0.15, jenis: "kunci", label: "Public key", sub: "boleh diketahui", w: 0.18, warna: WARNA.kuning },
      palsu: { x: 0.42, y: 0.88, jenis: "dokumen", label: "Diubah: 6 ETH ke Charlie", w: 0.3, warna: WARNA.merah, muncul: 0.62 } },
      gerak: [{ dari: "pk", ke: "ttd", t: [0.08, 0.22], bentuk: "paket", warna: WARNA.merah, label: "menandatangani" }, { dari: "ttd", ke: "node", t: [0.3, 0.48], bentuk: "paket", warna: WARNA.kuning }, { dari: "palsu", ke: "node", t: [0.64, 0.78], bentuk: "paket", warna: WARNA.merah }],
      fase: [[0, "1. Pemilik menandatangani isi transaksi dengan private key"], [0.3, "2. Node memeriksa tanda tangan dengan public key: cocok"], [0.62, "3. Isi yang diubah tidak cocok dengan tanda tangannya: ditolak"]] } },
  seed: { nama: "Seed phrase dan HD wallet", ket: "Satu seed phrase (12 atau 24 kata) adalah sumber semua private key sebuah wallet. Dari seed itu diturunkan pohon kunci untuk banyak chain dan banyak alamat (HD wallet, BIP-32/39/44). Siapa yang memegang 12 kata itu menguasai seluruh aset di semua alamat turunannya.",
    adegan: { durasi: 8, simpul: { s: { x: 0.12, y: 0.45, jenis: "kunci", label: "Seed phrase", sub: "12 atau 24 kata", w: 0.17, warna: WARNA.kuning, sorot: [0, 0.2] },
      m: { x: 0.38, y: 0.45, jenis: "kunci", label: "Kunci induk", w: 0.15, warna: WARNA.ungu, muncul: 0.12 },
      b: { x: 0.64, y: 0.2, jenis: "label", label: "Bitcoin", sub: "m/84'/0'/0'", w: 0.15, warna: WARNA.kuning, muncul: 0.3 }, e: { x: 0.64, y: 0.45, jenis: "label", label: "Ethereum", sub: "m/44'/60'/0'", w: 0.15, warna: WARNA.kripto, muncul: 0.36 }, t: { x: 0.64, y: 0.7, jenis: "label", label: "TRON", sub: "m/44'/195'/0'", w: 0.15, warna: WARNA.merah, muncul: 0.42 },
      a1: { x: 0.88, y: 0.2, jenis: "wallet", label: "alamat 0, 1, 2…", muncul: 0.55, warna: WARNA.kuning }, a2: { x: 0.88, y: 0.45, jenis: "wallet", label: "alamat 0, 1, 2…", muncul: 0.6 }, a3: { x: 0.88, y: 0.7, jenis: "wallet", label: "alamat 0, 1, 2…", muncul: 0.65, warna: WARNA.merah } },
      garis: [["s", "m", {}], ["m", "b", {}], ["m", "e", {}], ["m", "t", {}], ["b", "a1", {}], ["e", "a2", {}], ["t", "a3", {}]],
      fase: [[0, "1. Seed phrase diubah menjadi satu kunci induk"], [0.3, "2. Dari kunci induk diturunkan cabang untuk setiap chain"], [0.55, "3. Setiap cabang menghasilkan alamat sebanyak yang dibutuhkan"]] } },
  merkle: { nama: "Hash dan Merkle tree", ket: "Hash adalah sidik jari data: data apa pun menjadi kode pendek yang berubah total bila satu huruf saja diubah. Transaksi dalam satu blok di-hash berpasangan sampai tersisa satu hash puncak (Merkle root) yang disimpan di kepala blok. Dengan itu, cukup beberapa hash untuk membuktikan sebuah transaksi ada di blok tanpa mengunduh seluruh blok.",
    adegan: { durasi: 8, simpul: { t1: { x: 0.14, y: 0.8, jenis: "blok", label: "Tx A", w: 0.1, warna: WARNA.kripto }, t2: { x: 0.36, y: 0.8, jenis: "blok", label: "Tx B", w: 0.1, warna: WARNA.kripto, sorot: [0.6, 1] }, t3: { x: 0.64, y: 0.8, jenis: "blok", label: "Tx C", w: 0.1, warna: WARNA.kripto }, t4: { x: 0.86, y: 0.8, jenis: "blok", label: "Tx D", w: 0.1, warna: WARNA.kripto },
      h12: { x: 0.25, y: 0.5, jenis: "blok", label: "hash AB", w: 0.14, warna: WARNA.ungu, muncul: 0.15 }, h34: { x: 0.75, y: 0.5, jenis: "blok", label: "hash CD", w: 0.14, warna: WARNA.ungu, muncul: 0.2, sorot: [0.6, 1] },
      root: { x: 0.5, y: 0.18, jenis: "label", label: "Merkle root", sub: "disimpan di kepala blok", w: 0.24, warna: WARNA.kuning, muncul: 0.35 } },
      garis: [["t1", "h12", { muncul: 0.15 }], ["t2", "h12", { muncul: 0.15 }], ["t3", "h34", { muncul: 0.2 }], ["t4", "h34", { muncul: 0.2 }], ["h12", "root", { muncul: 0.35 }], ["h34", "root", { muncul: 0.35 }]],
      fase: [[0, "1. Setiap transaksi di-hash, lalu digabung berpasangan"], [0.35, "2. Tersisa satu hash puncak: Merkle root"], [0.6, "3. Bukti Tx B cukup hash A dan hash CD, bukan seluruh blok"]] } },
  mempool: { nama: "Mempool dan biaya", ket: "Transaksi yang sudah ditandatangani menunggu di mempool, ruang tunggu setiap node. Penambang atau validator memilih transaksi dengan biaya per ukuran tertinggi lebih dulu karena ruang blok terbatas. Saat jaringan ramai, biaya naik; transaksi berbiaya rendah bisa menunggu lama atau dibatalkan dengan menggantinya (replace-by-fee).",
    adegan: { durasi: 8, zona: [{ x: 0.04, y: 0.06, w: 0.5, h: 0.84, label: "Mempool: transaksi menunggu", warna: WARNA.teks2, putus: true }],
      simpul: { a: { x: 0.16, y: 0.25, jenis: "label", label: "biaya 50", w: 0.13, warna: WARNA.kuning }, b: { x: 0.4, y: 0.25, jenis: "label", label: "biaya 5", w: 0.13, warna: "#8FA3BC" }, c: { x: 0.16, y: 0.5, jenis: "label", label: "biaya 30", w: 0.13, warna: WARNA.kuning }, d: { x: 0.4, y: 0.5, jenis: "label", label: "biaya 2", w: 0.13, warna: "#8FA3BC" }, e: { x: 0.28, y: 0.74, jenis: "label", label: "biaya 20", w: 0.13, warna: WARNA.kuning },
      blok: { x: 0.8, y: 0.45, jenis: "blok", label: "Blok berikutnya", w: 0.24, h: 120, nilai: [[0, "kosong"], [0.25, "1 dari 3 slot"], [0.4, "2 dari 3 slot"], [0.55, "penuh"]], warna: WARNA.fiat } },
      gerak: [{ dari: "a", ke: "blok", t: [0.08, 0.25], bentuk: "paket", warna: WARNA.kuning }, { dari: "c", ke: "blok", t: [0.22, 0.4], bentuk: "paket", warna: WARNA.kuning }, { dari: "e", ke: "blok", t: [0.36, 0.55], bentuk: "paket", warna: WARNA.kuning }],
      fase: [[0, "1. Transaksi berbiaya tertinggi dipilih lebih dulu"], [0.55, "2. Blok penuh: transaksi berbiaya 5 dan 2 menunggu blok berikutnya"]] } },
  dpos: { nama: "Delegated proof of stake (TRON)", ket: "Pemegang TRX memberi suara kepada kandidat. 27 kandidat dengan suara terbanyak menjadi Super Representative yang bergiliran membuat blok setiap tiga detik dan menerima imbalan, sebagian dibagikan kembali kepada pemberi suara. Jumlah pembuat blok yang sedikit membuat TRON cepat dan murah, tetapi lebih terpusat.",
    adegan: { durasi: 8, simpul: { p1: { x: 0.1, y: 0.2, jenis: "orang", label: "Pemegang TRX" }, p2: { x: 0.1, y: 0.5, jenis: "orang", label: "Pemegang TRX" }, p3: { x: 0.1, y: 0.8, jenis: "orang", label: "Pemegang TRX" },
      k: { x: 0.45, y: 0.5, jenis: "kontrak", label: "Pemungutan suara", sub: "terus berjalan", w: 0.2, warna: WARNA.ungu }, sr: { x: 0.8, y: 0.35, jenis: "server", label: "27 Super Representative", sub: "bergiliran tiap 3 detik", w: 0.26, warna: WARNA.merah, sorot: [0.4, 0.7] }, blk: { x: 0.8, y: 0.75, jenis: "blok", label: "Blok baru", w: 0.14, warna: WARNA.fiat, muncul: 0.45 } },
      gerak: [{ dari: "p1", ke: "k", t: [0.02, 0.2], bentuk: "paket", warna: WARNA.kuning, label: "suara" }, { dari: "p2", ke: "k", t: [0.06, 0.24], bentuk: "paket", warna: WARNA.kuning }, { dari: "p3", ke: "k", t: [0.1, 0.28], bentuk: "paket", warna: WARNA.kuning }, { dari: "k", ke: "sr", t: [0.28, 0.4], bentuk: "paket", warna: WARNA.ungu }, { dari: "sr", ke: "p2", t: [0.7, 0.9], teks: "+", warna: WARNA.fiat, label: "bagi hasil imbalan", lengkung: 30 }],
      fase: [[0, "1. Pemegang TRX memberikan suara kepada kandidat"], [0.3, "2. 27 kandidat teratas bergiliran membuat blok"], [0.7, "3. Imbalan blok sebagian dibagikan kepada pemberi suara"]] } },
  multisig: { nama: "Multisig dan MPC", ket: "Multisig mensyaratkan beberapa tanda tangan, misalnya 2 dari 3 kunci, sebelum dana bisa dipindahkan. MPC (multi-party computation) mencapai hal serupa dengan membagi satu private key menjadi kepingan yang tidak pernah disatukan. Exchange dan kustodian memakai keduanya agar satu kunci yang bocor tidak cukup untuk mencuri dana.",
    adegan: { durasi: 8, simpul: { k1: { x: 0.12, y: 0.2, jenis: "kunci", label: "Kunci 1", sub: "direktur keuangan", w: 0.18, warna: WARNA.kuning }, k2: { x: 0.12, y: 0.5, jenis: "kunci", label: "Kunci 2", sub: "kepala keamanan", w: 0.18, warna: WARNA.kuning }, k3: { x: 0.12, y: 0.8, jenis: "kunci", label: "Kunci 3", sub: "cadangan di brankas", w: 0.18, warna: "#8FA3BC" },
      ms: { x: 0.5, y: 0.5, jenis: "gembok", label: "Wallet 2 dari 3", w: 0.2, nilai: [[0, "0 tanda tangan"], [0.25, "1 tanda tangan"], [0.42, "2: terbuka"]], warna: WARNA.ungu, sorot: [0.42, 0.7] }, tuj: { x: 0.86, y: 0.5, jenis: "wallet", label: "Tujuan", nilai: [[0, "0"], [0.7, "100 ETH"]], warna: WARNA.fiat } },
      gerak: [{ dari: "k1", ke: "ms", t: [0.08, 0.25], bentuk: "paket", warna: WARNA.kuning }, { dari: "k2", ke: "ms", t: [0.25, 0.42], bentuk: "paket", warna: WARNA.kuning }, { dari: "ms", ke: "tuj", t: [0.52, 0.7], teks: "Ξ", warna: WARNA.kripto }],
      fase: [[0, "1. Satu tanda tangan belum cukup"], [0.42, "2. Tanda tangan kedua memenuhi syarat 2 dari 3"], [0.52, "3. Dana berpindah; di chain terlihat alamat multisig"]] } },
  oracle: { nama: "Oracle", ket: "Smart contract tidak bisa membaca dunia luar sendiri: harga BTC, kurs rupiah, atau hasil pertandingan. Oracle adalah layanan yang mengumpulkan data dari banyak sumber, menyepakatinya, lalu menuliskannya ke chain. Protokol pinjaman memakai harga dari oracle untuk menentukan kapan jaminan dilikuidasi.",
    adegan: { durasi: 8, simpul: { s1: { x: 0.1, y: 0.2, jenis: "server", label: "Exchange A", sub: "BTC 98.010", w: 0.15, warna: WARNA.teks2 }, s2: { x: 0.1, y: 0.5, jenis: "server", label: "Exchange B", sub: "BTC 97.990", w: 0.15, warna: WARNA.teks2 }, s3: { x: 0.1, y: 0.8, jenis: "server", label: "Exchange C", sub: "BTC 98.000", w: 0.15, warna: WARNA.teks2 },
      o: { x: 0.42, y: 0.5, jenis: "awan", label: "Jaringan oracle", sub: "median: 98.000", w: 0.2, warna: WARNA.kripto }, k: { x: 0.78, y: 0.5, jenis: "kontrak", label: "Kontrak pinjaman", w: 0.22, nilai: [[0, "harga lama 101.000"], [0.5, "harga baru 98.000"], [0.7, "jaminan kurang: likuidasi"]], warna: WARNA.ungu, sorot: [0.7, 1] } },
      gerak: [{ dari: "s1", ke: "o", t: [0.04, 0.24], bentuk: "paket", warna: WARNA.teks2 }, { dari: "s2", ke: "o", t: [0.06, 0.26], bentuk: "paket", warna: WARNA.teks2 }, { dari: "s3", ke: "o", t: [0.08, 0.28], bentuk: "paket", warna: WARNA.teks2 }, { dari: "o", ke: "k", t: [0.32, 0.5], bentuk: "paket", warna: WARNA.kripto, label: "ditulis on-chain" }],
      fase: [[0, "1. Oracle mengumpulkan harga dari banyak sumber"], [0.32, "2. Harga yang disepakati ditulis ke chain"], [0.7, "3. Kontrak bertindak berdasarkan harga itu"]] } },
  bridge: { nama: "Bridge (jembatan lintas chain)", ket: "Bridge memindahkan nilai antar-chain yang tidak saling mengenal. Caranya: aset dikunci atau dibakar di chain asal, sekelompok validator atau bukti kriptografi mengonfirmasinya, lalu aset setara dicetak atau dilepas di chain tujuan. Bridge menyimpan dana besar sehingga sering menjadi sasaran peretasan.",
    adegan: { durasi: 8, zona: [{ x: 0.03, y: 0.08, w: 0.32, h: 0.8, label: "Chain asal", warna: WARNA.kripto }, { x: 0.65, y: 0.08, w: 0.32, h: 0.8, label: "Chain tujuan", warna: WARNA.merah }],
      simpul: { a: { x: 0.12, y: 0.5, jenis: "wallet", label: "Pengguna" }, ka: { x: 0.27, y: 0.5, jenis: "gembok", label: "Kontrak kunci", w: 0.12, warna: WARNA.kripto, nilai: [[0, "0"], [0.25, "+1.000 USDT"]] },
        v: { x: 0.5, y: 0.5, jenis: "awan", label: "Validator bridge", sub: "memeriksa bukti", w: 0.2, warna: WARNA.kuning, sorot: [0.3, 0.5] }, kb: { x: 0.73, y: 0.5, jenis: "kontrak", label: "Kontrak cetak", w: 0.12, warna: WARNA.merah, nilai: [[0, "0"], [0.55, "+1.000"]] }, b: { x: 0.89, y: 0.5, jenis: "wallet", label: "Alamat tujuan", warna: WARNA.merah, nilai: [[0, "0"], [0.75, "1.000 USDT"]] } },
      gerak: [{ dari: "a", ke: "ka", t: [0.04, 0.24], teks: "$", warna: WARNA.fiat }, { dari: "ka", ke: "v", t: [0.26, 0.38], bentuk: "paket", warna: WARNA.kuning }, { dari: "v", ke: "kb", t: [0.4, 0.55], bentuk: "paket", warna: WARNA.kuning }, { dari: "kb", ke: "b", t: [0.58, 0.75], teks: "$", warna: WARNA.fiat }],
      fase: [[0, "1. Aset dikunci di chain asal"], [0.26, "2. Validator bridge mengonfirmasi peristiwa penguncian"], [0.58, "3. Aset setara dicetak di chain tujuan, sering ke alamat berbeda"]] } },
  zk: { nama: "Zero-knowledge proof", ket: "Zero-knowledge proof memungkinkan seseorang membuktikan sebuah pernyataan benar tanpa membuka datanya, misalnya membuktikan saldo cukup tanpa menyebut saldonya, atau membuktikan ribuan transaksi Layer 2 sah tanpa mengulang semuanya. Teknologi ini dipakai kolam privasi (Zcash), rollup zk (zkSync, Linea), dan identitas digital.",
    adegan: { durasi: 8, simpul: { p: { x: 0.14, y: 0.45, jenis: "orang", label: "Pembukti", sub: "tahu rahasianya", warna: WARNA.ungu }, d: { x: 0.14, y: 0.85, jenis: "dokumen", label: "Data rahasia", sub: "tidak dikirim", w: 0.2, warna: WARNA.merah },
      bukti: { x: 0.48, y: 0.45, jenis: "label", label: "Bukti", sub: "beberapa ratus byte", w: 0.18, warna: WARNA.kuning, muncul: 0.2 }, v: { x: 0.84, y: 0.45, jenis: "kontrak", label: "Pemeriksa", w: 0.2, nilai: [[0, "menunggu"], [0.6, "pernyataan benar"]], warna: WARNA.fiat, sorot: [0.6, 1] } },
      gerak: [{ dari: "bukti", ke: "v", t: [0.32, 0.58], bentuk: "paket", warna: WARNA.kuning, label: "hanya bukti yang dikirim" }],
      fase: [[0, "1. Pembukti membuat bukti dari data rahasianya"], [0.32, "2. Hanya bukti yang dikirim, bukan datanya"], [0.6, "3. Pemeriksa yakin pernyataannya benar tanpa melihat data"]] } },
};
const URUT_TEK = ["kunci", "tanda", "seed", "merkle", "mempool", "pow", "pos", "dpos", "kontrak", "multisig", "oracle", "l2", "bridge", "zk"];

export function teknologi(figura) {
  const isi = bingkai(figura, { judul: "Teknologi inti" });
  const pilih = el("div", { class: "peraga-pilih", role: "tablist" });
  const kanvas = el("canvas", { class: "peraga-kanvas", role: "img", "aria-label": "Animasi teknologi inti kripto" });
  const ket = el("p", { class: "peraga-ringkas besar", "aria-live": "polite" });
  isi.append(pilih, el("div", { class: "peraga-layar" }, kanvas), ket);
  const S = { id: "kunci", jam: 0, nonce: 0 };
  const SEMUA = URUT_TEK.map((id) => TEK.find((t) => t.id === id) || { id, ...TEK_TAMBAHAN[id] });
  SEMUA.forEach((t, i) => pilih.append(el("button", { type: "button", role: "tab", "data-id": t.id, onclick: () => set(t.id) }, el("b", {}, String(i + 1)), t.nama)));
  const set = (id) => { S.id = id; S.jam = 0; pilih.querySelectorAll("button").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.id === id))); ket.textContent = SEMUA.find((t) => t.id === id).ket; pg?.gambarUlang(); };
  let pg;
  pg = panggung(kanvas, (s, dt) => {
    const { ctx, W, H, k } = s; S.jam += dt;
    ctx.clearRect(0, 0, W, H);
    const lbl = (t, x, y, o = {}) => tulis(ctx, t, x, y, { ukuran: Math.max(12, 16 * k), ...o });
    const f = (c, st = 0.5) => (kurangi() ? st : (S.jam % c) / c);
    if (S.id === "kunci") {
      const tahap = [["Private key", "rahasia", WARNA.merah], ["Public key", "boleh dibagikan", WARNA.kuning], ["Alamat", "seperti nomor rekening", WARNA.fiat]];
      // Lebar kotak dan celah panah dihitung dari lebar kanvas supaya teks muat dan panah berhenti di tepi kotak.
      const tepi = 24 * k, celah = Math.max(96 * k, 70), bw = Math.min(250 * k, (W - 2 * tepi - 2 * celah) / 3), bh = Math.max(64, 92 * k), y = H * 0.44;
      const xs = [0, 1, 2].map((i) => tepi + bw / 2 + i * (bw + celah) + (W - 2 * tepi - 3 * bw - 2 * celah) / 2);
      tahap.forEach(([n, sub, w], i) => {
        const x = xs[i];
        kotak(ctx, x - bw / 2, y - bh / 2, bw, bh, 14 * k, "rgba(255,255,255,.04)", w);
        lbl(n, x, y - bh * 0.14, { warna: WARNA.teks, tebal: 700, maks: bw - 20 }); lbl(sub, x, y + bh * 0.16, { ukuran: Math.max(11, 14 * k), maks: bw - 20 });
        if (i < 2) {
          const x1 = x + bw / 2 + 10, x2 = xs[i + 1] - bw / 2 - 10;
          ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x2 - 9, y); ctx.stroke();
          ctx.fillStyle = "rgba(255,255,255,.45)"; ctx.beginPath(); ctx.moveTo(x2, y); ctx.lineTo(x2 - 10, y - 6); ctx.lineTo(x2 - 10, y + 6); ctx.closePath(); ctx.fill();
          partikel(ctx, { x: x1 + (x2 - 12 - x1) * f(1.6), y }, w, 1, 3);
          lbl(i ? "hash" : "kurva eliptik", (x1 + x2) / 2, y - 16, { ukuran: Math.max(10, 12 * k), maks: x2 - x1 });
        }
      });
      const yb = y + bh / 2 + 14;
      ctx.save(); ctx.setLineDash([4, 6]); ctx.strokeStyle = "rgba(255,90,110,.55)"; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(xs[2], yb); ctx.quadraticCurveTo(W / 2, H - 34 * k - 26, xs[0], yb); ctx.stroke();
      // tanda silang di puncak lengkung: arah balik tertutup
      const cx = W / 2, cy = yb * 0.25 + (H - 34 * k - 26) * 0.5 + yb * 0.25;
      ctx.setLineDash([]); bulatan(ctx, cx, cy, 9, "#2A1520", "rgba(255,90,110,.8)", 1.4);
      ctx.strokeStyle = "rgba(255,120,135,.95)"; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(cx - 4, cy - 4); ctx.lineTo(cx + 4, cy + 4); ctx.moveTo(cx + 4, cy - 4); ctx.lineTo(cx - 4, cy + 4); ctx.stroke();
      ctx.restore();
      lbl("Tidak bisa dihitung balik", W / 2, H - 22 * Math.max(k, 0.8), { warna: WARNA.merah, tebal: 700 });
    } else if (S.id === "pow") {
      const n = 4, target = 0.85;
      if (!kurangi()) S.nonce += Math.floor(dt * 9000);
      lbl(`Nonce yang sudah dicoba: ${bilangan(S.nonce)}`, 500 * k, H * 0.09, { warna: WARNA.teks });
      const pemenang = Math.floor(S.jam / 3) % n;
      for (let i = 0; i < n; i++) {
        const y = H * 0.24 + i * ((H * 0.6) / (n - 1)), maju = kurangi() ? 0.4 + i * 0.1 : Math.min(1, ((S.jam % 3) / 3) * (i === pemenang ? 1.25 : 0.75 + 0.1 * i));
        lbl(`Penambang ${String.fromCharCode(65 + i)}`, 130 * k, y, { rata: "right" });
        kotak(ctx, 150 * k, y - 11 * k, 680 * k, 22 * k, 11 * k, "rgba(255,255,255,.05)");
        kotak(ctx, 150 * k, y - 11 * k, 680 * k * Math.min(maju, 1), 22 * k, 11 * k, i === pemenang && maju >= target ? WARNA.kuning : "rgba(76,155,255,.55)");
        if (i === pemenang && maju >= 1) lbl("Blok ditemukan", 845 * k, y, { rata: "left", warna: WARNA.kuning, tebal: 700 });
      }
    } else if (S.id === "pos") {
      const stake = [40, 25, 15, 12, 8], warna = [WARNA.kripto, WARNA.fiat, WARNA.ungu, WARNA.kuning, WARNA.keluar];
      const cx = 330 * k, cy = H / 2, R = Math.min(140 * k, H * 0.38);
      let a0 = -Math.PI / 2;
      const putar = kurangi() ? 1.2 : S.jam * 2.2 % (Math.PI * 2);
      stake.forEach((v, i) => { const a1 = a0 + (v / 100) * Math.PI * 2; ctx.fillStyle = warna[i]; ctx.globalAlpha = 0.75; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, R, a0, a1); ctx.fill(); ctx.globalAlpha = 1; a0 = a1; });
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(putar - Math.PI / 2) * R * 1.08, cy + Math.sin(putar - Math.PI / 2) * R * 1.08); ctx.stroke();
      bulatan(ctx, cx, cy, R * 0.5, "#0E2238");
      lbl("Undian", cx, cy - 8 * k, { warna: WARNA.teks, tebal: 700 }); lbl("validator", cx, cy + 10 * k, { warna: WARNA.teks, tebal: 700 });
      stake.forEach((v, i) => { const y = cy - 90 * k + i * 42 * k; bulatan(ctx, 600 * k, y, 8 * k, warna[i]); lbl(`Validator ${String.fromCharCode(65 + i)}: jaminan ${v}%`, 620 * k, y, { rata: "left", warna: WARNA.teks }); });
      lbl("Peluang terpilih sebanding dengan jaminan", 700 * k, cy + 140 * k);
    } else if (S.id === "kontrak") {
      const x = 500 * k, y = H / 2;
      kotak(ctx, x - 150 * k, y - 100 * k, 300 * k, 200 * k, 18 * k, "rgba(208,138,203,.08)", "rgba(208,138,203,.6)");
      lbl("Smart contract", x, y - 70 * k, { warna: WARNA.teks, tebal: 700 });
      ["jika menerima 100 USDT", "kirim 1 tiket ke pengirim", "simpan 2% sebagai biaya"].forEach((t, i) => lbl(t, x, y - 30 * k + i * 30 * k, { ukuran: Math.max(10, 12 * k), warna: "#E5D4FF" }));
      const t = f(3.2);
      if (t < 0.45) partikel(ctx, { x: (120 + 210 * lembut(t / 0.45)) * k, y }, WARNA.fiat, 1, 5);
      else if (t > 0.6) partikel(ctx, { x: (670 + 210 * lembut((t - 0.6) / 0.4)) * k, y }, WARNA.kuning, 1, 5);
      lbl("100 USDT masuk", 200 * k, y - 26 * k); lbl("Tiket keluar", 800 * k, y - 26 * k);
    } else if (TEK_TAMBAHAN[S.id]) {
      const a = TEK_TAMBAHAN[S.id].adegan;
      gambarSketsa(ctx, W, H, k, a, posisi(S.jam, a.durasi), S.jam);
    } else {
      // Dua lapisan: Layer 2 (atas) memproses banyak transaksi, Layer 1 (bawah) menerima ringkasan dan bukti.
      const t = f(6);
      const x0 = 30 * k, x1 = W - 30 * k, yA = H * 0.08, hA = H * 0.36, yB = H * 0.58, hB = H * 0.3;
      kotak(ctx, x0, yA, x1 - x0, hA, 14, "rgba(40,160,240,.07)", "rgba(40,160,240,.55)");
      kotak(ctx, x0, yB, x1 - x0, hB, 14, "rgba(98,126,234,.08)", "rgba(159,177,255,.55)");
      lbl("Layer 2 (misalnya Arbitrum): blockchain sendiri, murah dan cepat", x0 + 14 * k, yA + 18 * k, { ukuran: Math.max(11, 14 * k), rata: "left", warna: WARNA.teks, tebal: 700 });
      lbl("Layer 1 (Ethereum): chain utama yang menjadi jangkar keamanan", x0 + 14 * k, yB + 18 * k, { ukuran: Math.max(11, 14 * k), rata: "left", warna: WARNA.teks, tebal: 700 });
      // kontrak jembatan dan rollup di Layer 1
      const kj = { x: W * 0.2, y: yB + hB * 0.62 }, kr = { x: W * 0.72, y: yB + hB * 0.62 };
      kotak(ctx, kj.x - 80 * k, kj.y - 20 * k, 160 * k, 40 * k, 8, "rgba(208,138,203,.12)", WARNA.ungu); lbl("Kontrak jembatan", kj.x, kj.y, { warna: "#E5D4FF" });
      kotak(ctx, kr.x - 90 * k, kr.y - 20 * k, 180 * k, 40 * k, 8, "rgba(245,197,66,.12)", WARNA.kuning); lbl("Kontrak rollup", kr.x, kr.y, { warna: WARNA.kuning });
      // blok L1 bergeser pelan
      for (let i = 0; i < 6; i++) { const bx = x0 + 330 * k + ((i * 70 * k + S.jam * 12 * k) % (380 * k)); kotak(ctx, bx, yB + hB * 0.28, 44 * k, 22 * k, 5, "rgba(255,255,255,.06)", "rgba(255,255,255,.25)"); }
      // 1) setoran: aset dikunci di jembatan, dicetak di L2
      if (t < 0.25) { const u = t / 0.25; partikel(ctx, { x: kj.x, y: kj.y - 20 * k - u * (kj.y - 20 * k - (yA + hA * 0.7)) }, WARNA.fiat, 1, 6); lbl("1. Setor: aset dikunci di Layer 1, versi setaranya muncul di Layer 2", W / 2, H * 0.97, { ukuran: Math.max(11, 13.5 * k), warna: WARNA.fiat }); }
      // 2) banyak transaksi di L2 lalu dikumpulkan jadi satu batch
      const r = acak(9), n = 30;
      const kumpul = Math.max(0, Math.min(1, (t - 0.3) / 0.25));
      for (let i = 0; i < n; i++) {
        const px = x0 + 40 * k + r() * (x1 - x0 - 120 * k), py = yA + 38 * k + r() * (hA - 56 * k);
        const tx = kr.x, ty = yA + hA - 18 * k;
        if (t >= 0.25 && t < 0.62) partikel(ctx, { x: px + (tx - px) * kumpul, y: py + (ty - py) * kumpul }, WARNA.kripto, 1, 2.4);
      }
      if (t >= 0.25 && t < 0.62) lbl("2. Ribuan transaksi diproses di Layer 2, lalu digabung menjadi satu ringkasan", W / 2, H * 0.97, { ukuran: Math.max(11, 13.5 * k), warna: "#8FC2FF" });
      // 3) ringkasan + bukti dikirim ke kontrak rollup
      if (t >= 0.6 && t < 0.85) {
        const u = (t - 0.6) / 0.25;
        const lb = Math.max(118 * k, 108);
        kotak(ctx, kr.x - lb / 2, yA + hA - 30 * k + u * (kr.y - 20 * k - (yA + hA - 30 * k)), lb, 26 * k, 6, WARNA.kuning);
        lbl("ringkasan + data", kr.x, yA + hA - 17 * k + u * (kr.y - 20 * k - (yA + hA - 30 * k)), { warna: "#0B1B2E", tebal: 700, ukuran: Math.max(10, 11 * k) });
        lbl("3. Ringkasan dan datanya dicatat di Layer 1; ringkasan yang salah bisa dibantah dengan bukti", W / 2, H * 0.97, { ukuran: Math.max(11, 13.5 * k), warna: WARNA.kuning });
      }
      // 4) penarikan
      if (t >= 0.85) { const u = (t - 0.85) / 0.15; partikel(ctx, { x: kj.x, y: yA + hA * 0.7 + u * (kj.y - 20 * k - (yA + hA * 0.7)) }, WARNA.fiat, 1, 6); lbl("4. Tarik: aset di Layer 2 dibakar, aset asli dilepas dari jembatan", W / 2, H * 0.97, { ukuran: Math.max(11, 13.5 * k), warna: WARNA.fiat }); }
    }
  }, { rasio: (w, p) => (p ? 0.45 : 0.46), tinggiMaya: 420, figura, lebarMin: 700 });
  set("kunci");
}

// ---------------------------------------------------------------------------
// 5. Alur model (Metodologi), dari data neraca yang terbit

export function alurModel(figura, N) {
  const isi = bingkai(figura, { judul: "Dari transfer teramati ke estimasi" });
  if (!N?.tahunan?.length) { isi.append(el("p", { class: "peraga-petunjuk" }, "Peraga ini memakai data estimasi yang terbit. Data belum tersedia.")); return; }
  const jumlah = (f) => N.tahunan.reduce((a, t) => a + f(t), 0);
  const B = N.bulanan || [];
  const asing = B.reduce((a, b) => a + b.asing_masuk + b.asing_keluar, 0);
  const lokal = B.reduce((a, b) => a + b.id, 0), prot = B.reduce((a, b) => a + b.protokol, 0), tak = B.reduce((a, b) => a + b.tak_masuk + b.tak_keluar, 0);
  const A = jumlah((t) => t.A.masuk.tengah + t.A.keluar.tengah), dom = jumlah((t) => t.domestik.tengah);
  const uLintas = Math.max(0, A - asing), uDom = Math.max(0, dom - lokal), uSisa = Math.max(0, tak - uLintas - uDom);
  const kol = [
    [{ id: "bruto", n: "Semua transfer wallet exchange lokal", v: asing + lokal + prot + tak, w: "#9FB0C4" }],
    [{ id: "asing", n: "Exchange luar negeri berlabel", v: asing, w: WARNA.keluar }, { id: "lokal", n: "Antar-exchange lokal", v: lokal, w: WARNA.fiat }, { id: "prot", n: "Protokol", v: prot, w: WARNA.ungu }, { id: "tak", n: "Tanpa label", v: tak, w: "#6E819A" }],
    [{ id: "A", n: "Lintas negara (definisi A)", v: A, w: WARNA.keluar }, { id: "dom", n: "Domestik", v: dom, w: WARNA.fiat }, { id: "prot2", n: "Protokol, dikecualikan", v: prot, w: WARNA.ungu }, { id: "sisa", n: "Belum dapat ditentukan", v: uSisa, w: "#6E819A" }],
  ];
  const aliran = [
    ["bruto", "asing", asing], ["bruto", "lokal", lokal], ["bruto", "prot", prot], ["bruto", "tak", tak],
    ["asing", "A", asing, "L1 · label"], ["tak", "A", uLintas, "L2–L4 · sampling"], ["lokal", "dom", lokal, "L1"], ["tak", "dom", uDom, "L4 · zona waktu"], ["prot", "prot2", prot], ["tak", "sisa", uSisa],
  ];
  const kanvas = el("canvas", { class: "peraga-kanvas", role: "img", "aria-label": "Diagram aliran dari transfer teramati ke estimasi lintas negara" });
  const ket = el("p", { class: "peraga-ringkas" }, `Nilai kumulatif skenario tengah dalam dolar AS, dari ${N.tahunan[0].tahun} sampai ${N.tahunan.at(-1).tahun}, dibaca langsung dari neraca.json. Arahkan kursor ke sebuah pita untuk melihat nilainya.`);
  const layar = el("div", { class: "peraga-layar" }, kanvas);
  isi.append(ket, layar);
  const tip = buatTip(layar, { label: "Dari transfer teramati ke estimasi" });
  const total = kol[0][0].v || 1;
  let letak = {}, pita = [];
  const S = { sorot: null, sisa: aliran.map(() => Math.random()), p: [] };
  kanvas.addEventListener("pointermove", (e) => {
    const r = kanvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    const h = pita.find((p) => x >= p.x0 && x <= p.x1 && Math.abs(y - (p.y0 + (p.y1 - p.y0) * ((x - p.x0) / (p.x1 - p.x0 || 1)))) < Math.max(6, p.tebal / 2));
    S.sorot = h ? h.i : null;
    if (h) tip.tampil([el("b", {}, `${aliran[h.i][0] === "bruto" ? "Semua transfer" : kol.flat().find((c) => c.id === aliran[h.i][0]).n} → ${kol.flat().find((c) => c.id === aliran[h.i][1]).n}`), el("span", {}, `${dolar(aliran[h.i][2])} (${persen(aliran[h.i][2] / total, 1)})`), aliran[h.i][3] ? el("small", {}, aliran[h.i][3]) : null], x, y);
    else tip.sembunyi();
  });
  kanvas.addEventListener("pointerleave", () => { S.sorot = null; tip.sembunyi(); });
  panggung(kanvas, (s, dt) => {
    const { ctx, W, H, k } = s;
    ctx.clearRect(0, 0, W, H);
    const xs = [70 * k, 470 * k, 870 * k], lebar = 18 * k + 4, atas = 30, bawah = H - 40, celah = 14;
    const skala = (bawah - atas - celah * 3) / total;
    letak = {};
    kol.forEach((c, ci) => {
      let y = atas + (ci === 0 ? (bawah - atas - total * skala) / 2 : 0);
      c.forEach((n) => { const h = Math.max(2, n.v * skala); letak[n.id] = { x: xs[ci], y, h, keluar: 0, masuk: 0, n }; y += h + celah; });
    });
    pita = [];
    aliran.forEach(([a, b, v], i) => {
      if (v <= 0) return;
      const A2 = letak[a], B2 = letak[b], t = v * skala;
      const y0 = A2.y + A2.keluar + t / 2, y1 = B2.y + B2.masuk + t / 2; A2.keluar += t; B2.masuk += t;
      const x0 = A2.x + lebar / 2, x1 = B2.x - lebar / 2;
      ctx.strokeStyle = B2.n.w; ctx.globalAlpha = S.sorot == null ? 0.28 : S.sorot === i ? 0.6 : 0.1; ctx.lineWidth = Math.max(1, t);
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.bezierCurveTo((x0 + x1) / 2, y0, (x0 + x1) / 2, y1, x1, y1); ctx.stroke(); ctx.globalAlpha = 1;
      pita.push({ i, x0, x1, y0, y1, tebal: t });
      if (!kurangi()) { S.sisa[i] += dt * (0.6 + Math.min(3, (v / total) * 8)); while (S.sisa[i] >= 1) { S.sisa[i] -= 1; S.p.push({ i, t: 0, o: (Math.random() - 0.5) * t * 0.8 }); } }
    });
    for (const p of S.p) {
      p.t += dt * 0.35;
      const q = pita.find((x) => x.i === p.i); if (!q) continue;
      const u = p.t, xm = (q.x0 + q.x1) / 2;
      const x = (1 - u) ** 3 * q.x0 + 3 * (1 - u) ** 2 * u * xm + 3 * (1 - u) * u * u * xm + u ** 3 * q.x1;
      const y = (1 - u) ** 3 * q.y0 + 3 * (1 - u) ** 2 * u * q.y0 + 3 * (1 - u) * u * u * q.y1 + u ** 3 * q.y1 + p.o;
      partikel(ctx, { x, y }, letak[aliran[p.i][1]].n.w, Math.sin(Math.PI * u), 1.8);
    }
    S.p = S.p.filter((p) => p.t < 1);
    // label: hindari tumpang tindih dalam satu kolom, beri garis penunjuk bila label digeser
    const jarak = Math.max(40, 40 * k); // kotak label setinggi 34 px; sisakan celah
    kol.forEach((c) => {
      const L = c.map((n) => letak[n.id]).sort((a, b) => a.y - b.y);
      let akhir = -Infinity;
      L.forEach((o) => { o.ly = Math.max(o.y + o.h / 2, akhir + jarak, 22); akhir = o.ly; });
      const lebih = akhir - (H - 14);
      if (lebih > 0) { let batas = H - 14; for (let j = L.length - 1; j >= 0; j--) { L[j].ly = Math.min(L[j].ly, batas); batas = L[j].ly - jarak; } }
    });
    Object.values(letak).forEach(({ x, y, h, n, ly }) => {
      kotak(ctx, x - lebar / 2, y, lebar, h, 4, n.w);
      const kiri = x > W * 0.7;
      const lx = kiri ? x - lebar / 2 - 14 : x + lebar / 2 + 14;
      const pusat = y + h / 2;
      if (Math.abs(ly - pusat) > 2) {
        ctx.strokeStyle = "rgba(255,255,255,.4)"; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(kiri ? x - lebar / 2 : x + lebar / 2, pusat); ctx.lineTo(lx + (kiri ? 4 : -4), ly); ctx.stroke();
      }
      const ukur = Math.max(10, 12 * k);
      const baris2 = `${dolar(n.v)} · ${persen(n.v / total, 1)}`;
      ctx.font = `700 ${ukur}px Jakarta, system-ui`;
      const l1 = ctx.measureText(n.n).width;
      ctx.font = `600 ${Math.max(9, 11 * k)}px Jakarta, system-ui`;
      const lb = Math.max(l1, ctx.measureText(baris2).width) + 14;
      kotak(ctx, kiri ? lx - lb + 6 : lx - 6, ly - 17, lb, 34, 6, "rgba(11,27,46,.78)");
      tulis(ctx, n.n, lx, ly - 7, { ukuran: ukur, tebal: 700, warna: WARNA.teks, rata: kiri ? "right" : "left" });
      tulis(ctx, `${dolar(n.v)} · ${persen(n.v / total, 1)}`, lx, ly + 9, { ukuran: Math.max(9, 11 * k), rata: kiri ? "right" : "left" });
    });
    tulis(ctx, "Teramati (L1)", xs[1], 14, { ukuran: Math.max(9, 11 * k), tebal: 700 });
    tulis(ctx, "Estimasi", xs[2], 14, { ukuran: Math.max(9, 11 * k), tebal: 700, rata: "right" });
  }, { rasio: (w, p) => (p ? 0.5 : 0.52), tinggiMaya: 500, figura, lebarMin: 760 });
}

// ---------------------------------------------------------------------------
// 6. Sampling berstrata

export function peragaSampling(figura) {
  const isi = bingkai(figura, { judul: "Sampling berstrata, langkah demi langkah" });
  const kanvas = el("canvas", { class: "peraga-kanvas", role: "img", "aria-label": "Animasi sampling berstrata atas counterparty tanpa label" });
  const kartu = el("div", { class: "peraga-kartu-wadah", "aria-live": "polite" });
  const undi = el("button", { type: "button", class: "pm-tombol lebar" }, "Undi ulang");
  const LANGKAH = [
    ["Populasi", "Setiap titik adalah satu counterparty tanpa label dalam satu tahun, chain, dan arah. Besar titik sebanding dengan nilai arusnya. Populasi ini contoh ilustrasi berisi 160 counterparty."],
    ["Strata pasti", "Arus kripto sangat terpusat: segelintir counterparty membawa sebagian besar nilai. Karena itu 30 counterparty terbesar selalu diperiksa seluruhnya."],
    ["Strata acak", "Dari sisa populasi, 60 counterparty diundi tanpa pengembalian. Seed undiannya tetap, sehingga hasilnya bisa diulang siapa pun."],
    ["Telusuri satu hop", "Setiap sampel ditelusuri satu langkah ke depan: apakah dananya berakhir di exchange luar negeri, exchange lokal lain, protokol, atau wallet pribadi."],
    ["Bobot dan rasio", "Sampel pasti berbobot 1. Setiap sampel acak mewakili N/m counterparty yang tidak terpilih. Rasio tiap kelas dihitung dengan estimator Horvitz–Thompson, lengkap dengan standard error-nya."],
  ];
  const pm = pemutar({ jumlah: LANGKAH.length, ubah: (i) => { S.i = i; S.t = 0; tulisK(); } });
  isi.append(el("div", { class: "peraga-badan dua" }, el("div", { class: "peraga-layar" }, kanvas), el("div", { class: "peraga-samping satu" }, pm.akar, kartu, undi)));
  pm.pasangKunci(figura);
  const KELAS = [["Exchange luar negeri", WARNA.keluar], ["Exchange lokal lain", WARNA.fiat], ["Protokol", WARNA.ungu], ["Wallet pribadi", WARNA.kripto]];
  const S = { i: 0, t: 0, benih: 11 };
  let titik = [];
  const buat = () => {
    const r = acak(S.benih);
    titik = Array.from({ length: 160 }, () => { const v = Math.exp(r() * 2.2) ** 2.4; const c = r(); return { v, kelas: c < 0.22 ? 0 : c < 0.34 ? 1 : c < 0.4 ? 2 : 3, x: r(), y: r() }; }).sort((a, b) => b.v - a.v);
    titik.forEach((p, i) => { p.pasti = i < 30; });
    const sisa = titik.filter((p) => !p.pasti); for (let i = sisa.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [sisa[i], sisa[j]] = [sisa[j], sisa[i]]; }
    sisa.forEach((p, i) => { p.acak = i < 60; p.urut = i; });
  };
  buat();
  const tulisK = () => {
    const [j, t] = LANGKAH[S.i];
    const isiK = [el("h4", {}, `${S.i + 1}. ${j}`), el("p", {}, t)];
    if (S.i === 4) isiK.push(el("p", { class: "pm-catatan" }, "Di peraga ini N = 130 dan m = 60, jadi setiap sampel acak (bercincin kuning) berbobot sekitar 2,2. Tekan Undi ulang untuk melihat estimasi berubah dari undian ke undian: itulah yang diukur standard error."));
    if (S.i === 4) {
      const tot = titik.reduce((a, p) => a + p.v, 0);
      const est = KELAS.map((_, ki) => { const pasti = titik.filter((p) => p.pasti && p.kelas === ki).reduce((a, p) => a + p.v, 0); const ac = titik.filter((p) => p.acak && p.kelas === ki).reduce((a, p) => a + p.v, 0) * (130 / 60); return (pasti + ac) / tot; });
      const benar = KELAS.map((_, ki) => titik.filter((p) => p.kelas === ki).reduce((a, p) => a + p.v, 0) / tot);
      isiK.push(el("table", { class: "tabel-mini" }, el("thead", {}, el("tr", {}, el("th", {}, "Kelas"), el("th", {}, "Estimasi"), el("th", {}, "Nilai sebenarnya"))),
        el("tbody", {}, ...KELAS.map(([n, w], ki) => el("tr", {}, el("td", {}, el("i", { style: `background:${w}` }), n), el("td", {}, persen(est[ki], 1)), el("td", {}, persen(benar[ki], 1)))))));
    }
    kartu.replaceChildren(el("div", { class: "pm-kartu" }, ...isiK));
  };
  undi.addEventListener("click", () => { S.benih = (S.benih * 7 + 3) % 997; buat(); tulisK(); });
  panggung(kanvas, (s, dt) => {
    const { ctx, W, H, k } = s; S.t += dt;
    if (!kurangi() && pm.S.jalan && S.t > 5.5 / pm.S.cepat) pm.maju();
    ctx.clearRect(0, 0, W, H);
    const maks = titik[0].v, kol = 16;
    titik.forEach((p, i) => {
      const gx = (i % kol), gy = Math.floor(i / kol);
      const x = (40 + gx * ((920) / (kol - 1))) * k, y = 26 + gy * ((H - 74) / 9);
      const r = 3.5 * Math.max(0.8, k) + Math.sqrt(p.v / maks) * 16 * k;
      let isiW = "rgba(159,176,196,.35)", garis = null;
      if (S.i >= 1 && p.pasti) { isiW = "rgba(76,155,255,.25)"; garis = WARNA.kuning; }
      if (S.i >= 2 && p.acak) { const muncul = S.i > 2 || kurangi() ? 1 : Math.min(1, Math.max(0, S.t * 1.4 - p.urut * 0.03)); if (muncul > 0) { isiW = "rgba(76,155,255,.25)"; garis = `rgba(255,255,255,${0.9 * muncul})`; } }
      if (S.i >= 3 && (p.pasti || p.acak)) isiW = KELAS[p.kelas][1];
      if (S.i >= 2 && !p.pasti && !p.acak) isiW = "rgba(159,176,196,.18)";
      bulatan(ctx, x, y, r, isiW, garis, garis ? 2 : 0);
      if (S.i === 4 && p.acak) bulatan(ctx, x, y, r + 4, null, "rgba(245,197,66,.8)", 1.5);
    });
    if (S.i >= 3) KELAS.forEach(([n, w], i) => { bulatan(ctx, (40 + i * 230) * k, H - 12, 5, w); tulis(ctx, n, (52 + i * 230) * k, H - 12, { ukuran: Math.max(9, 11 * k), rata: "left" }); });
    if (S.i === 1 || S.i === 2) { bulatan(ctx, 40 * k, H - 12, 5, "rgba(76,155,255,.25)", WARNA.kuning, 2); tulis(ctx, "Strata pasti (30)", 52 * k, H - 12, { ukuran: Math.max(9, 11 * k), rata: "left" }); if (S.i === 2) { bulatan(ctx, 260 * k, H - 12, 5, "rgba(76,155,255,.25)", "#fff", 2); tulis(ctx, "Strata acak (60)", 272 * k, H - 12, { ukuran: Math.max(9, 11 * k), rata: "left" }); } }
  }, { rasio: (w, p) => (p ? 0.55 : 0.6), tinggiMaya: 420, figura, lebarMin: 600 });
  tulisK();
}

// ---------------------------------------------------------------------------
// 7. Inferensi zona waktu

export function peragaZona(figura, acuan) {
  const isi = bingkai(figura, { judul: "Menebak zona waktu dari jam transaksi" });
  const kurva = acuan?.kurva?.length === 24 ? acuan.kurva : Array.from({ length: 24 }, (_, h) => 0.02 + 0.05 * Math.max(0, Math.sin(((h - 2) / 24) * Math.PI * 2)));
  const jumlahK = kurva.reduce((a, b) => a + b, 0);
  const ref = kurva.map((v) => v / jumlahK); // jam UTC → aktivitas, dikalibrasi untuk pengguna WIB
  const geser = (z) => Array.from({ length: 24 }, (_, h) => ref[(h + 7 - z + 48) % 24]); // pola orang di zona z, dalam jam UTC
  const S = { z: 7, benar: 7, n: 60, otomatis: !kurangi(), jam: 0 };
  let hist = [];
  const buatContoh = () => { const r = acak(S.benar * 31 + S.n); const p = geser(S.benar); hist = Array(24).fill(0); for (let i = 0; i < S.n; i++) { let u = r(), h = 0; while (h < 23 && u > p[h]) { u -= p[h]; h++; } hist[h]++; } };
  const skor = (z) => { const p = geser(z); return hist.reduce((a, n, h) => a + n * Math.log(p[h] + 1e-6), 0); };
  const kanvas = el("canvas", { class: "peraga-kanvas", role: "img", "aria-label": "Histogram jam transaksi dan kurva acuan yang digeser ke berbagai zona waktu" });
  const geserEl = el("input", { type: "range", min: -8, max: 12, step: 1, value: 7, "aria-label": "Zona waktu pembanding" });
  const pilihBenar = el("select", { "aria-label": "Zona waktu pemilik wallet contoh" }, ...[[7, "WIB (UTC+7)"], [8, "WITA, Singapura, Filipina (UTC+8)"], [9, "WIT, Jepang, Korea (UTC+9)"], [1, "Eropa Tengah (UTC+1)"], [-5, "New York (UTC−5)"], [3, "Turki, Rusia barat (UTC+3)"]].map(([v, n]) => el("option", { value: v }, n)));
  const nEl = el("select", { "aria-label": "Jumlah transaksi" }, ...[15, 30, 60, 200].map((v) => el("option", { value: v, selected: v === 60 ? true : null }, `${v} transaksi`)));
  const hasil = el("p", { class: "peraga-ringkas", "aria-live": "polite" });
  const tombolOto = el("button", { type: "button", class: "tombol-oto", "aria-pressed": String(S.otomatis) }, S.otomatis ? "Jeda" : "Putar otomatis");
  tombolOto.addEventListener("click", () => { S.otomatis = !S.otomatis; if (S.otomatis) S.jam = Math.asin(Math.max(-1, Math.min(1, ((S.z + 8) / 20) * 2 - 1))) / 0.32 + Math.PI / 2 / 0.32; tombolOto.textContent = S.otomatis ? "Jeda" : "Putar otomatis"; tombolOto.setAttribute("aria-pressed", String(S.otomatis)); });
  isi.append(el("div", { class: "zona-kendali" }, el("label", {}, "Pemilik wallet contoh berada di ", pilihBenar), el("label", {}, "Jumlah transaksi ", nEl), el("label", { class: "geser" }, "Geser kurva acuan ke zona ", el("output", {}), geserEl), tombolOto), el("div", { class: "peraga-layar" }, kanvas), hasil);
  const tulisHasil = () => {
    const zs = Array.from({ length: 21 }, (_, i) => i - 8), s = zs.map(skor), m = Math.max(...s);
    const w = s.map((x) => Math.exp(x - m)), tot = w.reduce((a, b) => a + b, 0);
    const pID = [7, 8, 9].reduce((a, z) => a + w[zs.indexOf(z)], 0) / tot;
    const terbaik = zs[s.indexOf(m)];
    hasil.textContent = `Zona paling cocok: UTC${terbaik >= 0 ? "+" : "−"}${Math.abs(terbaik)}. Dengan peluang awal yang sama untuk setiap zona, bobot zona Indonesia (UTC+7 sampai +9) sekitar ${persen(pID, 0)}. Zona yang bertetangga sulit dibedakan, dan makin sedikit transaksi makin lebar keraguannya. Karena itu situs ini memakai hasilnya hanya untuk menggeser peluang, bukan memastikan domisili.`;
    const zb = Math.round(S.zT ?? S.z);
    geserEl.previousSibling.textContent = `UTC${zb >= 0 ? "+" : "−"}${Math.abs(zb)}`;
  };
  const ubah = () => { S.benar = Number(pilihBenar.value); S.n = Number(nEl.value); buatContoh(); tulisHasil(); };
  pilihBenar.addEventListener("change", ubah); nEl.addEventListener("change", ubah);
  geserEl.addEventListener("input", () => { S.otomatis = false; S.z = Number(geserEl.value); });
  buatContoh(); tulisHasil();
  // Kurva digeser secara kontinu (interpolasi antarjam) agar gerakannya mulus.
  const geserF = (z) => { const z0 = Math.floor(z), f = z - z0; return Array.from({ length: 24 }, (_, h) => { const i = h + 7 - z0 + 48; return (1 - f) * ref[i % 24] + f * ref[(i - 1) % 24]; }); };
  S.zT = S.z; S.histT = hist.slice(); S.zTulis = S.z;
  panggung(kanvas, (s, dt) => {
    const { ctx, W, H, k } = s;
    if (S.otomatis) { S.jam += dt; S.z = -8 + ((Math.sin(S.jam * 0.32 - Math.PI / 2) + 1) / 2) * 20; }
    const lunak = kurangi() ? 1 : Math.min(1, dt * 5);
    S.zT += (S.z - S.zT) * lunak;
    S.histT = S.histT.map((v, i) => v + (hist[i] - v) * Math.min(1, dt * 6 || 1));
    const zBulat = Math.round(S.zT);
    if (zBulat !== S.zTulis) { S.zTulis = zBulat; if (S.otomatis) geserEl.value = zBulat; tulisHasil(); }
    ctx.clearRect(0, 0, W, H);
    const kiri = 40 * k + 10, kanan = W - 20, atas = 24, bawahH = H * 0.6, lebar = (kanan - kiri) / 24;
    const wib = (arr) => Array.from({ length: 24 }, (_, h) => arr[(h - 7 + 24) % 24]);
    const hW = wib(S.histT), pW = wib(geserF(S.zT));
    const skalaMaks = Math.max(1, ...wib(hist), Math.max(...ref) * S.n * 1.1);
    const yH = (v) => bawahH - (v / skalaMaks) * (bawahH - atas);
    hW.forEach((n, h) => { const tinggi = bawahH - yH(n); kotak(ctx, kiri + h * lebar + 2, yH(n), lebar - 4, tinggi, 3, "rgba(76,155,255,.7)"); if (h % 3 === 0) tulis(ctx, `${String(h).padStart(2, "0")}.00`, kiri + h * lebar + lebar / 2, bawahH + 13, { ukuran: Math.max(10, 12 * k) }); });
    // kurva acuan: garis halus dengan isian tipis
    const titik = pW.map((p, h) => ({ x: kiri + h * lebar + lebar / 2, y: yH(p * S.n) }));
    const jalur = () => { ctx.beginPath(); ctx.moveTo(titik[0].x, titik[0].y); for (let i = 1; i < titik.length - 1; i++) { const mx = (titik[i].x + titik[i + 1].x) / 2, my = (titik[i].y + titik[i + 1].y) / 2; ctx.quadraticCurveTo(titik[i].x, titik[i].y, mx, my); } ctx.lineTo(titik.at(-1).x, titik.at(-1).y); };
    jalur(); ctx.lineTo(titik.at(-1).x, bawahH); ctx.lineTo(titik[0].x, bawahH); ctx.closePath(); ctx.fillStyle = "rgba(245,197,66,.10)"; ctx.fill();
    jalur(); ctx.strokeStyle = WARNA.kuning; ctx.lineWidth = 2.6; ctx.lineJoin = "round"; ctx.stroke();
    const zTeks = (z) => `UTC${z >= 0 ? "+" : "−"}${Math.abs(z)}`;
    tulis(ctx, "Jam transaksi keluar wallet contoh (WIB)", kiri, atas - 10, { ukuran: Math.max(11, 13 * k), rata: "left" });
    tulis(ctx, `Kurva acuan digeser ke ${zTeks(zBulat)}`, kanan, atas - 10, { ukuran: Math.max(11, 13 * k), rata: "right", warna: WARNA.kuning, tebal: 700 });
    const zs = Array.from({ length: 21 }, (_, i) => i - 8), sk = zs.map(skor), m = Math.max(...sk), w = sk.map((x) => Math.exp(x - m));
    const y0 = H - 22, tinggiBar = H - 22 - (bawahH + 40), lb = (kanan - kiri) / zs.length;
    zs.forEach((z, i) => { const tt = Math.max(1.5, w[i] * tinggiBar); kotak(ctx, kiri + i * lb + 3, y0 - tt, lb - 6, tt, 3, z >= 7 && z <= 9 ? WARNA.fiat : "rgba(159,176,196,.5)"); tulis(ctx, `${z > 0 ? "+" : ""}${z}`, kiri + i * lb + lb / 2, y0 + 11, { ukuran: Math.max(10, 11.5 * k), warna: z === zBulat ? WARNA.kuning : WARNA.teks2 }); });
    const xs = kiri + (S.zT + 8) * lb;
    kotak(ctx, xs + 1, y0 - tinggiBar - 4, lb - 2, tinggiBar + 6, 5, "rgba(245,197,66,.08)", WARNA.kuning);
    tulis(ctx, "Kecocokan dengan tiap zona (relatif); hijau = zona Indonesia", kiri, bawahH + 30, { ukuran: Math.max(11, 13 * k), rata: "left" });
  }, { rasio: (w, p) => (p ? 0.5 : 0.52), tinggiMaya: 420, figura, lebarMin: 640 });
}

// ---------------------------------------------------------------------------
// 8. Alur proses bisnis DJP

const SUMBER_DATA = [
  { n: "Wajib pajak: SPT dan permohonan", t: ["pelayanan", "pelaporan", "sengketa"] },
  { n: "Exchange lokal dan OJK", t: ["registrasi", "pemungutan", "pelaporan", "pengawasan", "pemeriksaan", "afiliasi", "penagihan"] },
  { n: "Blockchain publik", t: ["pengawasan", "pemeriksaan", "afiliasi", "penagihan", "penegakan", "sengketa", "internasional"] },
  { n: "Bank dan PPATK", t: ["pengawasan", "penagihan", "penegakan"] },
  { n: "CARF dan mitra P3B", t: ["pelaporan", "pengawasan", "pemeriksaan", "internasional"] },
];

const FASE = [
  { n: "Sebelum dan saat transaksi", ket: "Memastikan pihak yang wajib terdaftar dan pajak terpungut di tempat transaksi.", t: ["pelayanan", "registrasi", "pemungutan"] },
  { n: "Setelah tahun pajak", ket: "Mencocokkan laporan wajib pajak dengan data pihak ketiga dan blockchain.", t: ["pelaporan", "pengawasan", "pemeriksaan", "afiliasi"] },
  { n: "Penyelesaian", ket: "Mencairkan utang pajak, menindak, dan menyelesaikan sengketa.", t: ["penagihan", "penegakan", "sengketa"] },
];

export function alurProses(wadah, P, saatPilih) {
  const hitung = (id) => P.skenario.filter((x) => x.tahap === id).length;
  const maks = Math.max(1, ...P.tahap.map((t) => hitung(t.id)));
  const nomor = Object.fromEntries(P.tahap.map((t, i) => [t.id, i + 1]));
  const kartuTahap = (id) => {
    const t = P.tahap.find((x) => x.id === id); if (!t) return null;
    return el("button", { type: "button", class: "kartu-tahap", "data-t": id, onclick: () => saatPilih?.(id),
      onmouseenter: () => sorot({ tahap: id }), onmouseleave: () => sorot(null), onfocus: () => sorot({ tahap: id }), onblur: () => sorot(null) },
      el("span", { class: "no" }, String(nomor[id])),
      el("span", { class: "isi" }, el("b", {}, t.nama), el("span", { class: "meter-tahap" }, el("small", {}, `${hitung(id)} skenario`), el("i", { style: `--w:${(hitung(id) / maks) * 100}%` }))));
  };
  const lajur = el("div", { class: "lajur-fase" }, ...FASE.flatMap((f, i) => [
    el("section", { class: "fase", style: `--i:${i}` }, el("header", {}, el("span", { class: "fase-no" }, `Fase ${i + 1}`), el("h4", {}, f.n), el("p", {}, f.ket)), el("div", { class: "fase-isi" }, ...f.t.map(kartuTahap))),
    i < FASE.length - 1 ? el("span", { class: "panah-fase", "aria-hidden": "true" }) : null,
  ]).filter(Boolean));
  const lintas = el("div", { class: "lintas-fase" }, el("span", { class: "label-lintas" }, "Berjalan di semua fase"), kartuTahap("internasional"));
  const sumber = el("ul", { class: "alur-sumber" }, ...SUMBER_DATA.map((s) => el("li", {}, el("button", { type: "button", "data-sumber": s.n, onmouseenter: () => sorot({ sumber: s }), onmouseleave: () => sorot(null), onfocus: () => sorot({ sumber: s }), onblur: () => sorot(null) }, s.n))));
  const dasar = "Arahkan kursor ke sebuah tahap untuk melihat sumber datanya, atau ke sebuah sumber data untuk melihat tahap yang memakainya. Klik tahap untuk menyaring daftar skenario di bawah.";
  const ket = el("p", { class: "ket-alur", "aria-live": "polite" }, dasar);
  const sorot = (q) => {
    const tahapNyala = q?.tahap ? [q.tahap] : q?.sumber ? q.sumber.t : null;
    wadah.querySelectorAll(".kartu-tahap").forEach((k) => { k.classList.toggle("redup", !!tahapNyala && !tahapNyala.includes(k.dataset.t)); k.classList.toggle("nyala", !!tahapNyala && tahapNyala.includes(k.dataset.t)); });
    sumber.querySelectorAll("button").forEach((b) => { const s = SUMBER_DATA.find((x) => x.n === b.dataset.sumber); b.classList.toggle("nyala", q?.tahap ? s.t.includes(q.tahap) : q?.sumber === s); });
    if (q?.tahap) { const t = P.tahap.find((x) => x.id === q.tahap); const s = SUMBER_DATA.filter((x) => x.t.includes(q.tahap)).map((x) => x.n); ket.replaceChildren(el("b", {}, `${t.nama}. `), `${t.ringkas} Sumber data: ${s.join(", ")}.`); }
    else if (q?.sumber) ket.replaceChildren(el("b", {}, `${q.sumber.n}. `), `Dipakai di ${q.sumber.t.length} dari ${P.tahap.length} tahap.`);
    else ket.textContent = dasar;
  };
  wadah.replaceChildren(lajur, lintas, el("div", { class: "baris-sumber" }, el("span", { class: "alur-label" }, "Sumber data"), sumber), ket);
}
