// Panduan dasar: pengertian dan salah kaprah, alur transaksi tercatat, glosarium yang bisa disaring,
// dan ekosistem pasar aset kripto Indonesia dibandingkan dengan pasar saham.
import { el } from "./umum.js";
import { ikon } from "./antarmuka.js";
import { gambarSketsa, posisi } from "./sketsa.js";
import { bingkai, panggung, pemutar, kartuLangkah, WARNA, kotak, tulis, bulatan, partikel, lembut, bezier } from "./peraga-mesin.js";

const kurangi = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------------------------------------------------------------------------
// 1. Tumpukan teknologi

const LAPIS = [
  { id: "aplikasi", n: "Aplikasi yang dilihat pengguna", c: "Aplikasi exchange, wallet di ponsel, situs web, marketplace NFT", t: "Inilah yang disentuh pengguna sehari-hari. Exchange terpusat bahkan menyimpan sebagian besar jual-belinya di database internal biasa, bukan di blockchain." },
  { id: "api", n: "API, indexer, dan block explorer", c: "Etherscan, mempool.space, TronGrid, penyedia data harga", t: "Node blockchain tidak dirancang untuk menjawab pertanyaan seperti 'tampilkan semua transfer alamat ini'. Indexer membaca seluruh blok lalu menyusunnya ke database lain agar bisa dicari. Situs ini memakai API semacam itu." },
  { id: "kontrak", n: "Smart contract dan token", c: "USDT, Uniswap, kontrak jembatan", t: "Program yang disimpan dan dijalankan oleh jaringan. Token selain koin asli hanyalah catatan saldo di dalam kontrak semacam ini." },
  { id: "konsensus", n: "Aturan konsensus", c: "Proof of work, proof of stake", t: "Cara ribuan komputer yang tidak saling percaya sepakat tentang blok mana yang sah tanpa ada pengelola pusat." },
  { id: "buku", n: "Buku besar berantai (blockchain)", c: "Blok berisi transaksi, saling terkunci dengan hash", t: "Inilah 'blockchain' dalam arti sempit: struktur data yang hanya bisa ditambah, tidak bisa disunting. Jadi blockchain memang sejenis database, tetapi database yang disalin di banyak tempat dan disepakati bersama.", sorot: true },
  { id: "jaringan", n: "Node dan jaringan peer-to-peer", c: "Ribuan komputer yang menyimpan salinan dan saling meneruskan transaksi", t: "Tanpa jaringan ini, buku besar hanya berkas di satu komputer. Penyebaran salinan inilah yang membuat catatan sulit dipalsukan." },
  { id: "kripto", n: "Kriptografi", c: "Fungsi hash, tanda tangan digital, pasangan kunci", t: "Menjamin bahwa hanya pemilik private key yang bisa memindahkan aset dan bahwa isi blok tidak bisa diubah diam-diam." },
  { id: "dasar", n: "Infrastruktur umum", c: "Internet, server, pusat data, listrik", t: "Teknologi yang sama dengan yang dipakai layanan digital lain. Blockchain berdiri di atasnya, bukan menggantikannya." },
];

export function tumpukanTeknologi(wadah) {
  const S = { aktif: "buku" };
  const daftar = el("ol", { class: "tumpukan" });
  const ket = el("div", { class: "ket-tumpukan", "aria-live": "polite" });
  const tampil = () => {
    daftar.querySelectorAll("li").forEach((li) => li.classList.toggle("aktif", li.dataset.id === S.aktif));
    const x = LAPIS.find((l) => l.id === S.aktif);
    ket.replaceChildren(el("small", {}, x.sorot ? "Lapisan yang disebut blockchain" : "Lapisan pendukung"), el("h4", {}, x.n), el("p", {}, x.t), el("p", { class: "contoh" }, el("b", {}, "Contoh: "), x.c));
  };
  LAPIS.forEach((l, i) => daftar.append(el("li", { "data-id": l.id, class: l.sorot ? "inti" : null, style: `--i:${i}` },
    el("button", { type: "button", onclick: () => { S.aktif = l.id; tampil(); }, onmouseenter: () => { S.aktif = l.id; tampil(); } }, el("b", {}, l.n), el("span", {}, l.c)))));
  wadah.replaceChildren(el("div", { class: "wadah-tumpukan" }, daftar, ket));
  tampil();
}

// ---------------------------------------------------------------------------
// 2. Salah kaprah dan fakta

const MITOS = [
  { ikon: "koin", m: "Bitcoin sama dengan kripto.", f: "Bitcoin adalah satu aset kripto sekaligus nama jaringannya. Kripto adalah istilah payung untuk ribuan aset di banyak jaringan, seperti ETH di Ethereum atau USDT yang berjalan di Ethereum dan TRON." },
  { ikon: "rantai", m: "Blockchain sama dengan Bitcoin.", f: "Blockchain adalah cara mencatat; Bitcoin hanya salah satu penggunanya. Ethereum, TRON, dan Arbitrum punya blockchain sendiri, dan ada pula blockchain privat milik perusahaan yang tidak punya koin sama sekali." },
  { ikon: "buku", m: "Blockchain hanyalah database biasa.", f: "Sebagian benar. Blockchain memang sejenis database, tetapi hanya bisa ditambah, disalin di ribuan komputer, dan isinya disepakati lewat konsensus tanpa pengelola pusat. Di sisi lain, blockchain sendirian tidak bisa dipakai: ia butuh node, jaringan, API, aplikasi wallet, dan situs web di atasnya." },
  { ikon: "mata", m: "Kripto anonim dan tidak bisa dilacak.", f: "Kripto bersifat pseudonim. Setiap transfer tercatat terbuka dan permanen; yang tidak tercatat hanya nama pemiliknya. Begitu sebuah alamat terhubung ke akun exchange yang menerapkan KYC, jejaknya bisa ditelusuri mundur dan maju." },
  { ikon: "perisai", m: "Blockchain tidak bisa diretas.", f: "Catatan di blockchain besar memang sangat sulit diubah. Tetapi yang sering diretas adalah bagian di sekitarnya: exchange, jembatan antarjaringan, wallet, dan smart contract. Indodax kehilangan sekitar US$22 juta dari hot wallet-nya pada September 2024." },
  { ikon: "tukar", m: "Membeli kripto di exchange berarti bertransaksi di blockchain.", f: "Saat membeli di exchange, yang berubah hanyalah baris di database pedagang. Koinnya memang ada di blockchain, tetapi di wallet gabungan milik pedagang dan kustodian. Blockchain baru tersentuh saat aset disetor, dipindah ke kustodian, atau ditarik. Karena itu nilai transaksi OJK jauh lebih besar daripada arus on-chain yang diukur situs ini." },
  { ikon: "kunci", m: "Nasabah exchange memegang private key asetnya.", f: "Di exchange berizin, private key dipegang pedagang dan kustodian; nasabah hanya memegang akses akun (kata sandi dan verifikasi). Nasabah baru memegang private key sendiri setelah menarik asetnya ke wallet non-custodial. Prinsip 'not your keys, not your coins' berlaku di sini." },
  { ikon: "timbang", m: "Kripto ilegal di Indonesia.", f: "Kripto legal dimiliki dan diperdagangkan sebagai aset keuangan digital lewat pedagang berizin OJK. Yang dilarang adalah memakainya sebagai alat pembayaran, karena rupiah satu-satunya alat pembayaran yang sah." },
  { ikon: "bank", m: "Stablecoin sama dengan rupiah digital.", f: "Stablecoin seperti USDT diterbitkan perusahaan swasta dan dijamin cadangan milik penerbit. Rupiah digital (Proyek Garuda) adalah rencana mata uang digital bank sentral yang diterbitkan Bank Indonesia." },
  { ikon: "lapis", m: "Koin dan token itu sama.", f: "Koin adalah aset asli sebuah jaringan, seperti BTC, ETH, dan TRX, yang dipakai membayar biaya jaringan. Token dibuat di atas jaringan lain lewat smart contract, seperti USDT di TRON." },
  { ikon: "label", m: "Membeli NFT berarti memiliki gambarnya.", f: "NFT adalah catatan kepemilikan sebuah token ID di kontrak. Berkas gambarnya biasanya disimpan di luar blockchain, dan hak ciptanya tidak otomatis ikut berpindah." },
  { ikon: "grafik", m: "Harga kripto ditentukan oleh blockchain.", f: "Blockchain tidak mengenal harga rupiah. Harga terbentuk di exchange saat pembeli dan penjual bertemu, lalu dikutip oleh penyedia data harga." },
  { ikon: "pajak", m: "Kalau tidak ditarik ke rupiah, tidak ada pajak.", f: "Penjualan aset kripto, termasuk penukaran ke aset kripto lain, sudah menjadi objek pajak. Imbalan menambang, staking, dan airdrop juga merupakan penghasilan, dan kepemilikannya wajib dilaporkan sebagai harta di SPT." },
  { ikon: "globe", m: "Setiap transaksi kripto pasti lintas negara.", f: "Sebagian besar jual-beli nasabah exchange lokal tidak pernah keluar dari pembukuan exchange itu sendiri. Yang lintas negara hanyalah transfer on-chain antara wallet exchange lokal dan counterparty di luar negeri, dan bagian itulah yang diestimasi situs ini." },
  { ikon: "gedung", m: "Setiap alamat di blockchain milik satu orang.", f: "Banyak alamat milik layanan: exchange, bridge, kustodian, dan smart contract DeFi. Satu exchange bisa memakai ribuan deposit address. Karena itu analisis on-chain dimulai dengan memberi label pada alamat layanan, bukan menebak pemilik perorangan."}
];

export function mitosFakta(wadah) {
  const kisi = el("ul", { class: "kisi-mitos" }, ...MITOS.map((x, i) => {
    const kartu = el("button", { type: "button", class: "kartu-mitos", "aria-pressed": "false", style: `--i:${i}` },
      el("span", { class: "muka depan" }, el("small", {}, "Anggapan"), el("b", {}, x.m), el("em", {}, ikon("tukar"), "Lihat faktanya"), el("span", { class: "tanda-mitos", "aria-hidden": "true" }, ikon(x.ikon))),
      el("span", { class: "muka belakang" }, el("small", {}, "Fakta"), el("span", {}, x.f)));
    kartu.addEventListener("click", () => kartu.setAttribute("aria-pressed", String(kartu.getAttribute("aria-pressed") !== "true")));
    return el("li", {}, kartu);
  }));
  const semua = el("button", { type: "button", class: "tombol kedua kecil" }, "Balik semua kartu");
  semua.addEventListener("click", () => {
    const buka = [...kisi.querySelectorAll(".kartu-mitos")].some((k) => k.getAttribute("aria-pressed") !== "true");
    kisi.querySelectorAll(".kartu-mitos").forEach((k, i) => setTimeout(() => k.setAttribute("aria-pressed", String(buka)), kurangi() ? 0 : i * 60));
    semua.textContent = buka ? "Tutup semua kartu" : "Balik semua kartu";
  });
  wadah.replaceChildren(el("div", { class: "alat-mitos" }, el("span", {}, `${MITOS.length} anggapan yang sering keliru`), semua), kisi);
}

// ---------------------------------------------------------------------------
// 3. Alur transaksi tercatat

const TAHAP_TX = [
  { n: "Ditandatangani", ikon: "pena", t: "Pemilik wallet menyusun transfer lalu menandatanganinya dengan private key. Tanda tangan ini membuktikan bahwa perintahnya sah tanpa membuka kuncinya.", dlihat: "Belum ada apa pun di jaringan." },
  { n: "Disebarkan", ikon: "jaringan", t: "Transaksi dikirim ke satu node, lalu diteruskan dari node ke node sampai menyebar ke seluruh jaringan dalam hitungan detik.", dlihat: "Transaksi muncul sebagai 'pending' di explorer." },
  { n: "Mengantre", ikon: "jam", t: "Transaksi menunggu di ruang antre (mempool) bersama ribuan transaksi lain. Penambang atau validator mendahulukan yang membayar biaya lebih tinggi.", dlihat: "Biaya yang ditawarkan terlihat publik." },
  { n: "Masuk blok", ikon: "lapis", t: "Penambang atau validator memilih transaksi, menyusunnya ke dalam blok baru, dan menambahkannya ke rantai sesuai aturan konsensus.", dlihat: "Transaksi mendapat nomor blok dan waktu." },
  { n: "Dikonfirmasi", ikon: "kunci", t: "Setiap blok baru di atasnya menambah satu konfirmasi. Makin banyak konfirmasi, makin mustahil transaksi dibatalkan. Exchange biasanya menunggu beberapa konfirmasi sebelum saldo bisa dipakai.", dlihat: "Jumlah konfirmasi bertambah seiring waktu." },
  { n: "Bisa diperiksa", ikon: "cari", t: "Siapa pun dapat mencari transaksi itu di block explorer lewat hash transaksinya (txid): pengirim, penerima, jumlah, biaya, dan waktunya.", dlihat: "Txid inilah kunci untuk mencocokkan data exchange, bank, dan blockchain." },
];

export function alurTercatat(wadah) {
  const S = { i: 0, jalan: !kurangi() };
  const jalur = el("ol", { class: "jalur-tx" });
  const paket = el("span", { class: "paket-tx", "aria-hidden": "true" });
  const ket = el("div", { class: "ket-tx", "aria-live": "polite" });
  const tombol = el("button", { type: "button", class: "tombol kedua kecil" });
  const pilih = (i, manual) => {
    S.i = i;
    if (manual && S.jalan) { S.jalan = false; gambarTombol(); }
    jalur.querySelectorAll("li").forEach((li, k) => { li.classList.toggle("aktif", k === i); li.classList.toggle("lewat", k < i); });
    paket.style.setProperty("--p", String(i / (TAHAP_TX.length - 1)));
    const x = TAHAP_TX[i];
    ket.replaceChildren(el("small", {}, `Langkah ${i + 1} dari ${TAHAP_TX.length}`), el("h4", {}, x.n), el("p", {}, x.t), el("p", { class: "terlihat" }, el("b", {}, "Yang terlihat publik: "), x.dlihat));
  };
  TAHAP_TX.forEach((x, i) => jalur.append(el("li", {}, el("button", { type: "button", onclick: () => pilih(i, true) }, el("span", { class: "ikon-tx", "aria-hidden": "true" }, ikon(x.ikon, 22)), el("b", {}, x.n)))));
  const gambarTombol = () => { tombol.textContent = S.jalan ? "Jeda" : "Putar"; };
  tombol.addEventListener("click", () => { S.jalan = !S.jalan; gambarTombol(); });
  wadah.replaceChildren(el("div", { class: "rel-tx" }, jalur, paket), el("div", { class: "bawah-tx" }, ket, tombol));
  gambarTombol(); pilih(0);
  setInterval(() => { if (S.jalan && !document.hidden) pilih((S.i + 1) % TAHAP_TX.length); }, 3600);
}

// ---------------------------------------------------------------------------
// 4. Glosarium yang bisa disaring

const KELOMPOK_KONSEP = {
  "Dasar": ["Alamat", "Wallet", "Private key dan seed phrase", "On-chain dan off-chain", "Block explorer", "Hot wallet dan cold wallet"],
  "Pelaku": ["Exchange terpusat (CEX)", "Exchange terdesentralisasi (DEX)", "KYC dan travel rule", "Maker, taker, dan market maker"],
  "Aset": ["Token dan smart contract", "Stablecoin", "NFT"],
  "Jaringan": ["Gas fee", "Mining dan staking", "DeFi", "Bridge", "UTXO dan model akun", "DAO"],
  "Risiko": ["Mixer"],
};

// Contoh konkret untuk setiap istilah: ditampilkan sebagai "spesimen" di kaki kartu.
const CONTOH_KONSEP = {
  "Alamat": ["Ethereum", "0x1f9840a85d5aF5bf1D1762F925BDADdC4201F984", "alamat kontrak token UNI"],
  "Wallet": ["Non-custodial", "MetaMask, Trust Wallet, Ledger", "akun di exchange = custodial"],
  "Private key dan seed phrase": ["Seed phrase", "abandon ability able about … (12 kata)", "contoh format, jangan dipakai"],
  "Exchange terpusat (CEX)": ["Lokal dan global", "Indodax, Tokocrypto, Pintu · Binance, OKX"],
  "Exchange terdesentralisasi (DEX)": ["Contoh", "Uniswap, PancakeSwap, Curve"],
  "Token dan smart contract": ["USDT di TRON", "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t", "alamat kontrak token"],
  "Stablecoin": ["Dipatok ke", "USDT, USDC (dolar AS) · IDRT, XIDR (rupiah)"],
  "Gas fee": ["Ethereum", "dibayar dalam ETH, dihitung dalam gwei", "1 gwei = 0,000000001 ETH"],
  "Mining dan staking": ["Contoh", "Bitcoin: mining · Ethereum: staking sejak September 2022"],
  "DeFi": ["Contoh", "Aave (pinjam), Uniswap (tukar), Lido (staking)"],
  "Bridge": ["Contoh", "Ethereum ke Arbitrum lewat Arbitrum Bridge"],
  "NFT": ["Kasus Indonesia", "Ghozali Everyday: 933 swafoto dijual di OpenSea", "viral pada Januari 2022"],
  "On-chain dan off-chain": ["Bedanya", "beli BTC di aplikasi = off-chain · tarik ke wallet sendiri = on-chain"],
  "KYC dan travel rule": ["Contoh KYC", "unggah KTP dan swafoto saat membuka akun exchange"],
  "Block explorer": ["Contoh", "etherscan.io · tronscan.org · mempool.space"],
  "Maker, taker, dan market maker": ["Contoh", "pasang beli di bawah harga pasar = maker · klik beli instan = taker"],
  "Hot wallet dan cold wallet": ["Batas di Indonesia", "hot wallet pedagang paling banyak 9% aset kripto konsumen"],
  "UTXO dan model akun": ["UTXO", "kepingan 0,5 BTC dipakai bayar 0,3 BTC → 0,3 ke penerima + 0,2 kembalian"],
  "DAO (Decentralized Autonomous Organization)": ["Contoh nyata", "Uniswap DAO: suara memakai token UNI, kuorum 40 juta UNI"],
  "Mixer": ["Contoh", "Tornado Cash di Ethereum"],
};

export function glosarium(ul) {
  const kartu = [...ul.querySelectorAll("li")];
  const kel = (nama) => Object.entries(KELOMPOK_KONSEP).find(([, d]) => d.some((x) => nama === x || nama.startsWith(`${x} (`)))?.[0] || "Dasar";
  kartu.forEach((li) => {
    const n = li.querySelector("b")?.textContent.trim() || "";
    li.dataset.k = kel(n);
    li.prepend(el("span", { class: "label-konsep", "data-k": li.dataset.k }, li.dataset.k));
    const c = CONTOH_KONSEP[n] || CONTOH_KONSEP[n.replace(/\s*\([^)]*\)$/, "")];
    if (c) li.append(el("div", { class: "spesimen" }, el("small", {}, c[0]), el("span", { class: /^(0x|TR|bc1)/.test(c[1]) ? "kode" : null }, c[1]), c[2] ? el("i", {}, c[2]) : null));
  });
  const S = { k: "Semua", q: "" };
  const cari = el("input", { type: "search", placeholder: "Cari istilah, misalnya stablecoin", "aria-label": "Cari istilah" });
  const keping = el("div", { class: "keping-pilih" }, ...["Semua", ...Object.keys(KELOMPOK_KONSEP)].map((k) => el("button", { type: "button", "aria-pressed": String(k === "Semua"), onclick: (e) => { S.k = k; keping.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b === e.currentTarget))); saring(); } }, k)));
  const info = el("small", { class: "info-konsep", "aria-live": "polite" });
  const saring = () => {
    const q = S.q.toLowerCase();
    let n = 0;
    kartu.forEach((li) => { const ok = (S.k === "Semua" || li.dataset.k === S.k) && (!q || li.textContent.toLowerCase().includes(q)); li.hidden = !ok; if (ok) n++; });
    info.textContent = `${n} dari ${kartu.length} istilah`;
  };
  cari.addEventListener("input", () => { S.q = cari.value.trim(); saring(); });
  ul.before(el("div", { class: "alat-konsep" }, cari, keping, info));
  saring();
}

// ---------------------------------------------------------------------------
// 5. Ekosistem pasar: kripto dibandingkan saham

const PERAN = [
  { id: "regulator", kripto: { n: "OJK", s: "Mengatur dan mengawasi aset keuangan digital sejak 10 Januari 2025" }, saham: { n: "OJK", s: "Mengatur dan mengawasi pasar modal" }, t: "Regulator yang memberi izin dan mengawasi seluruh pelaku di bawahnya." },
  { id: "bursa", kripto: { n: "Bursa: CFX dan ICEX", s: "PT Central Finansial X dan PT Fortuna Integritas Mandiri (berizin 5 Januari 2026)" }, saham: { n: "Bursa Efek Indonesia (BEI)", s: "Mempertemukan order beli dan jual saham" }, t: "Pengelola pasar. Setiap bursa menetapkan daftar aset yang boleh diperdagangkan anggotanya dan menerima laporan transaksi. Di pasar saham, order bertemu di bursa. Di pasar kripto, order umumnya bertemu di order book masing-masing pedagang, lalu dilaporkan ke bursa tempat pedagang itu menjadi anggota." },
  { id: "kliring", kripto: { n: "Kliring: KKI dan Pranata Karya Solusi", s: "PT Kliring Komoditi Indonesia dan PT Pranata Karya Solusi (berizin 2 Maret 2026)" }, saham: { n: "KPEI", s: "Kliring dan penjaminan penyelesaian transaksi bursa" }, t: "Lembaga yang menjamin setiap transaksi benar-benar terselesaikan, sekaligus tempat dana rupiah nasabah. Seluruh dana konsumen wajib disimpan di rekening terpisah yang ditempatkan di lembaga kliring, bukan di kas pedagang." },
  { id: "kustodian", kripto: { n: "Kustodian: ICC dan Arganis", s: "PT Kustodian Koin Indonesia dan PT Arganis Konsultindo Utama (berizin 2 Maret 2026)" }, saham: { n: "KSEI", s: "Penyimpanan dan penyelesaian efek secara elektronik" }, t: "Tempat penyimpanan aset kripto nasabah yang terpisah dari pedagang. Pedagang paling banyak boleh menyimpan sendiri 30% aset kripto konsumen; sisanya, sedikitnya 70%, wajib berada di kustodian. Izin kustodian PT Tennet Depository Indonesia dicabut OJK pada 12 Maret 2026." },
  { id: "pedagang", kripto: { n: "Pedagang: 28 PAKD", s: "Indodax, Tokocrypto, Pintu, Reku, dan lainnya (per September 2026)" }, saham: { n: "Perusahaan efek (broker)", s: "Menerima order investor dan meneruskannya ke bursa" }, t: "Pintu masuk nasabah. Pedagang melakukan KYC, menjalankan aplikasi dan order book, memungut PPh final, dan memegang sebagian kecil aset di hot wallet untuk melayani penarikan." },
  { id: "penunjang", kripto: { n: "Penyedia jasa pembayaran dan bank penyimpan dana", s: "Lembaga penunjang yang disetujui OJK" }, saham: { n: "Bank RDN", s: "Rekening dana nasabah investor" }, t: "Penyedia jasa pembayaran memproses setoran dan penarikan rupiah, misalnya lewat virtual account. Bank penyimpan dana konsumen menyimpan rekening terpisah yang dikelola untuk kepentingan lembaga kliring." },
  { id: "nasabah", kripto: { n: "Nasabah (23,69 juta akun per Oktober 2026)", s: "Membeli, menjual, menyetor, dan menarik aset kripto" }, saham: { n: "Investor", s: "Membeli dan menjual saham lewat broker" }, t: "Pemilik akhir aset. Di kripto, nasabah juga bisa menarik asetnya ke wallet pribadi atau ke exchange luar negeri, sesuatu yang tidak mungkin dilakukan dengan saham di KSEI. Celah inilah yang diukur situs ini." },
];

export function ekosistemSro(wadah) {
  const S = { mode: "kripto", aktif: "bursa" };
  const seg = el("div", { class: "saklar-pasar", role: "group", "aria-label": "Pilih pasar yang ditampilkan" },
    el("span", { class: "saklar-geser", "aria-hidden": "true" }),
    el("button", { type: "button", "data-m": "kripto", "aria-pressed": "true" }, el("b", {}, "Pasar aset kripto"), el("small", {}, "OJK, bursa, kliring, kustodian, PAKD")),
    el("button", { type: "button", "data-m": "saham", "aria-pressed": "false" }, el("b", {}, "Bandingkan dengan pasar saham"), el("small", {}, "BEI, KPEI, KSEI, broker")));
  const diag = el("div", { class: "diag-sro" });
  const ket = el("div", { class: "ket-sro", "aria-live": "polite" });
  const kotakPeran = (p) => el("button", { type: "button", class: "kotak-sro", "data-id": p.id, onclick: () => { S.aktif = p.id; gambar(); } },
    el("b", {}, p[S.mode].n), el("span", {}, p[S.mode].s));
  const gambar = () => {
    seg.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.m === S.mode)));
    seg.dataset.mode = S.mode;
    const P = Object.fromEntries(PERAN.map((p) => [p.id, p]));
    diag.dataset.mode = S.mode;
    diag.replaceChildren(
      el("div", { class: "baris-sro atas" }, kotakPeran(P.regulator)),
      el("div", { class: "garis-sro", "aria-hidden": "true" }),
      el("div", { class: "kelompok-sro" }, el("span", { class: "label-sro" }, S.mode === "kripto" ? "Infrastruktur pasar: masing-masing dua lembaga" : "Self-regulatory organization (SRO)"),
        el("div", { class: "baris-sro tiga" }, kotakPeran(P.bursa), kotakPeran(P.kliring), kotakPeran(P.kustodian))),
      el("div", { class: "garis-sro", "aria-hidden": "true" }),
      el("div", { class: "baris-sro dua" }, kotakPeran(P.pedagang), kotakPeran(P.penunjang)),
      el("div", { class: "garis-sro", "aria-hidden": "true" }),
      el("div", { class: "baris-sro atas" }, kotakPeran(P.nasabah)),
      ...(S.mode === "kripto" ? [el("div", { class: "keluar-sro" }, el("span", {}, "Wallet pribadi dan exchange luar negeri"), el("small", {}, "di luar jangkauan pengawasan dalam negeri"))] : []));
    diag.querySelectorAll(".kotak-sro").forEach((b) => b.classList.toggle("aktif", b.dataset.id === S.aktif));
    const p = P[S.aktif];
    ket.replaceChildren(el("h4", {}, p[S.mode].n), el("p", {}, p.t), el("p", { class: "banding" }, el("b", {}, S.mode === "kripto" ? "Padanan di pasar saham: " : "Padanan di pasar kripto: "), S.mode === "kripto" ? p.saham.n : p.kripto.n));
  };
  seg.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => { S.mode = b.dataset.m; gambar(); }));
  wadah.replaceChildren(el("div", { class: "alat-sro" }, seg), el("div", { class: "wadah-sro" }, diag, ket));
  gambar();
}

// ---------------------------------------------------------------------------
// 6. Animasi: perjalanan rupiah dan aset kripto melewati pelaku pasar
//
// Tujuh skenario (beli, jual, tarik ke luar, setor dari luar, kirim stablecoin, P2P luar negeri, pasar gelap). Kanvas dibagi tiga
// jalur yang dipisahkan menurut jenis arus: order dan laporan, rupiah, dan aset
// kripto. Kolom menunjukkan pelaku. Hanya bagian kanan jalur aset kripto yang
// on-chain; sisanya pembukuan internal yang tidak terlihat publik.

const SIMPUL_SRO = {
  app: { kol: 0, jalur: 0, n: "Aplikasi nasabah", s: "pasang order" },
  ob: { kol: 1, jalur: 0, n: "Sistem pedagang", s: "order book", buku: true },
  bursa: { kol: 2, jalur: 0, n: "Bursa CFX / ICEX", s: "menerima laporan" },
  bank: { kol: 0, jalur: 1, n: "Rekening bank nasabah", s: "di bank umum" },
  pjp: { kol: 1, jalur: 1, n: "Jasa pembayaran", s: "virtual account" },
  rek: { kol: 2, jalur: 1, n: "Rekening terpisah", s: "dikelola lembaga kliring", lebar: 1.2 },
  saldo: { kol: 0, jalur: 2, n: "Saldo kripto nasabah", s: "catatan di aplikasi", catatan: true },
  hot: { kol: 1, jalur: 2, baris: 0, n: "Hot wallet pedagang", s: "melayani penarikan" },
  dep: { kol: 1, jalur: 2, baris: 1, n: "Deposit address", s: "khusus satu nasabah" },
  kust: { kol: 3, jalur: 2, n: "Wallet kustodian", s: "minimal 70% aset" },
  pribadi: { kol: 4, jalur: 2, baris: 0, n: "Wallet pribadi", s: "nasabah pegang kunci" },
  luar: { kol: 4, jalur: 2, baris: 1, n: "Exchange luar negeri", s: "di luar pengawasan OJK" },
  obl: { kol: 4, jalur: 0, n: "Platform luar negeri", s: "order book dan pasar P2P" },
  p2p: { kol: 4, jalur: 1, n: "Penjual P2P", s: "rekening perorangan" },
};
const KOLOM_SRO = ["Nasabah", "Pedagang (PAKD)", "Bursa dan kliring", "Kustodian", "Di luar sistem pedagang"];
const JALUR_SRO = [["Order dan laporan", "#D08ACB"], ["Rupiah", "#2FC4AE"], ["Aset kripto", "#F5C542"]];

// gerak: [dari, ke, jenis, label]; jenis: order | rp | kripto | laporan
const SKENARIO_SRO = [
  { id: "beli", nama: "Beli kripto", sub: "rupiah menjadi aset kripto", langkah: [
    { j: "Setor rupiah", aktif: ["bank", "pjp", "rek", "app"], gerak: [["bank", "pjp", "rp"], ["pjp", "rek", "rp"]], saldo: ["Rp10.000.000", "0 BTC"],
      ket: "Uang nasabah masuk ke rekening terpisah, bukan ke kas pedagang",
      t: "Andi mentransfer Rp10 juta dari rekening banknya ke virtual account yang disediakan jasa pembayaran. Seluruh dana konsumen wajib masuk ke rekening terpisah yang ditempatkan di lembaga kliring, di bank penyimpan dana konsumen. Uang itu tetap milik Andi; aplikasi hanya mencatat saldo rupiahnya.",
      jejak: "Off-chain: mutasi rekening bank dan catatan saldo di aplikasi.", pajak: "Belum ada objek pajak; baru perpindahan dana milik sendiri." },
    { j: "Pasang order beli (taker)", aktif: ["app", "ob"], gerak: [["app", "ob", "order", "BELI"]], buku: "ambil", saldo: ["Rp10.000.000", "0 BTC"],
      ket: "Order beli Andi mengambil order jual termurah yang sudah menunggu",
      t: "Andi menekan \"beli sekarang\" senilai Rp10 juta. Karena ordernya langsung mengambil order jual yang sudah ada, Andi disebut taker. Order jual yang menunggu itu dipasang lebih dulu oleh nasabah lain atau oleh market maker; pemasangnya disebut maker. Bila Andi memasang harga sendiri di bawah harga pasar, ordernya akan menunggu dan ia menjadi maker.",
      jejak: "Off-chain: order book di database pedagang.", pajak: "Pembeli tidak dipungut PPN sejak 1 Agustus 2025 (PMK 50/2025)." },
    { j: "Order cocok, rupiah berpindah", aktif: ["ob", "rek", "bursa"], gerak: [["rek", "rek", "rp", "Andi → penjual"], ["ob", "bursa", "laporan", "laporan"]], saldo: ["Rp0", "+0,006 BTC (ilustrasi)"],
      ket: "Rupiah berpindah di dalam rekening terpisah; transaksi dilaporkan ke bursa",
      t: "Setelah order cocok, rupiah Andi berpindah ke penjual di dalam rekening terpisah yang dikelola lembaga kliring (KKI atau Pranata Karya Solusi). Lembaga kliring menjamin penyelesaiannya. Pedagang melaporkan transaksi ke bursa tempatnya menjadi anggota, CFX atau ICEX, yang memantau kewajaran harga dan volume.",
      jejak: "Off-chain: database pedagang, laporan ke bursa, dan pembukuan kliring.", pajak: "Penjual dipungut PPh Pasal 22 final 0,21% oleh pedagang." },
    { j: "Saldo kripto bertambah, koin tidak bergerak", aktif: ["saldo", "hot", "kust"], gerak: [], saldo: ["Rp0", "0,006 BTC"], diam: true,
      ket: "Tidak ada transaksi blockchain: yang berubah hanya catatan pemilik",
      t: "Aplikasi kini mencatat 0,006 BTC milik Andi, tetapi tidak ada koin yang berpindah di blockchain. Koinnya tetap di wallet gabungan: sedikitnya 70% aset kripto konsumen di kustodian, sisanya di cold wallet dan hot wallet pedagang. Hot wallet paling banyak memegang 9% dari seluruh aset konsumen.",
      jejak: "Tidak ada jejak on-chain untuk pembelian ini.", pajak: "Kepemilikan aset kripto dilaporkan dalam daftar harta SPT Tahunan." },
  ] },
  { id: "jual", nama: "Jual kripto", sub: "aset kripto menjadi rupiah", langkah: [
    { j: "Pasang order jual (maker)", aktif: ["app", "ob"], gerak: [["app", "ob", "order", "JUAL"]], buku: "pasang", saldo: ["Rp0", "0,006 BTC"],
      ket: "Order jual Budi menunggu di order book dengan harga yang ia tentukan",
      t: "Budi ingin menjual 0,006 BTC dengan harga sedikit di atas harga pasar. Ordernya tidak langsung cocok, jadi ia masuk ke order book dan menunggu. Budi menjadi maker: ordernya menambah pilihan bagi pembeli.",
      jejak: "Off-chain: order book di database pedagang.", pajak: "Belum ada pajak sampai order cocok." },
    { j: "Pembeli datang, order cocok", aktif: ["ob", "rek", "bursa"], gerak: [["rek", "rek", "rp", "pembeli → Budi"], ["ob", "bursa", "laporan", "laporan"]], buku: "diambil", saldo: ["Rp9,97 juta (setelah PPh dan biaya)", "0 BTC"],
      ket: "Rupiah pembeli berpindah ke Budi dalam rekening terpisah",
      t: "Seorang pembeli menekan \"beli sekarang\" dan mengambil order Budi. Rupiah berpindah dari pembeli ke Budi di dalam rekening terpisah di lembaga kliring. Pedagang memotong PPh final dan biaya transaksi sebelum menambah saldo rupiah Budi, lalu melaporkan transaksi ke bursa.",
      jejak: "Off-chain: database pedagang, laporan ke bursa, dan pembukuan kliring.", pajak: "PPh Pasal 22 final 0,21% dari nilai transaksi dipungut pedagang dan disetor ke kas negara." },
    { j: "Tarik rupiah ke rekening bank", aktif: ["rek", "pjp", "bank", "app"], gerak: [["rek", "pjp", "rp"], ["pjp", "bank", "rp"]], saldo: ["Rp0", "0 BTC"],
      ket: "Rupiah keluar dari rekening terpisah ke rekening bank Budi",
      t: "Budi menarik saldo rupiahnya. Dana dikirim dari rekening terpisah, lewat jasa pembayaran, ke rekening bank atas nama Budi. Seluruh perjalanan ini terjadi di sistem perbankan; blockchain tidak tersentuh sama sekali.",
      jejak: "Off-chain: mutasi rekening bank.", pajak: "Penarikan rupiah bukan objek pajak baru; pajaknya sudah dipungut saat penjualan." },
  ] },
  { id: "tarik", nama: "Tarik ke luar", sub: "ke wallet pribadi atau exchange luar negeri", langkah: [
    { j: "Ajukan penarikan", aktif: ["app", "ob", "saldo"], gerak: [["app", "ob", "order", "TARIK"]], saldo: ["Rp0", "0,006 BTC → 0 BTC"],
      ket: "Pedagang memeriksa alamat tujuan sebelum mengirim",
      t: "Citra meminta 0,006 BTC dikirim ke alamat tujuan: wallet pribadinya, atau akunnya di exchange luar negeri. Pedagang memeriksa alamat itu. Bila tujuannya exchange lain, travel rule mewajibkan data pengirim dan penerima ikut dikirim. Saldo di aplikasi dikurangi jumlah penarikan dan biaya jaringan.",
      jejak: "Off-chain: permintaan penarikan di sistem pedagang.", pajak: "Penarikan bukan penjualan, jadi tidak dipungut PPh." },
    { j: "Dikirim dari hot wallet", aktif: ["hot", "pribadi", "luar"], gerak: [["hot", "pribadi", "kripto"], ["hot", "luar", "kripto"]], saldo: ["Rp0", "0 BTC"], keluar: true,
      ket: "Transfer on-chain ke luar inilah yang diukur situs ini",
      t: "Pedagang mengirim koin dari hot wallet ke alamat tujuan. Transfer ini tercatat di blockchain dan bisa dilihat siapa pun lewat block explorer. Bila tujuannya wallet pribadi, Citra kini memegang private key sendiri. Bila tujuannya exchange luar negeri, aset itu keluar dari pengawasan OJK dan dari pemungut PPh dalam negeri.",
      jejak: "On-chain: txid dari hot wallet pedagang ke alamat tujuan.", pajak: "Bila kemudian dijual di platform luar negeri, PPh final 1% dipungut platform yang ditunjuk atau disetor sendiri oleh penjual." },
    { j: "Hot wallet diisi ulang", aktif: ["kust", "hot"], gerak: [["kust", "hot", "kripto"]], saldo: ["Rp0", "0 BTC"],
      ket: "Pengisian ulang ini transfer internal dan tidak dihitung lintas negara",
      t: "Karena hot wallet hanya boleh memegang porsi kecil, pedagang berkala mengisinya ulang dari cold wallet atau dari kustodian. Transfer ini juga on-chain, tetapi hanya memindahkan aset antar-wallet milik sistem yang sama.",
      jejak: "On-chain: transfer antar-wallet berlabel milik pedagang dan kustodian.", pajak: "Bukan transaksi jual-beli." },
  ] },
  { id: "setor", nama: "Setor dari luar negeri", sub: "aset kripto masuk ke exchange lokal", langkah: [
    { j: "Minta alamat setoran", aktif: ["app", "ob", "dep"], gerak: [["app", "ob", "order", "minta alamat"]], saldo: ["Rp0", "0 BTC"],
      ket: "Pedagang memberi deposit address khusus untuk nasabah ini",
      t: "Dewi ingin memindahkan USDT atau BTC dari akunnya di exchange luar negeri. Aplikasi menampilkan deposit address khusus untuk Dewi. Alamat itu milik pedagang, tetapi setiap setoran ke sana otomatis dicatat sebagai milik Dewi.",
      jejak: "Off-chain: pemetaan deposit address ke akun nasabah di database pedagang.", pajak: "Belum ada pajak." },
    { j: "Kiriman masuk dari exchange luar negeri", aktif: ["luar", "dep"], gerak: [["luar", "dep", "kripto"]], saldo: ["Rp0", "0 BTC"], masuk: true,
      ket: "Transfer on-chain dari luar negeri inilah arus masuk yang diukur situs ini",
      t: "Exchange luar negeri mengirim aset Dewi ke deposit address. Transfer ini tercatat di blockchain. Situs ini menghitungnya sebagai arus masuk ke Indonesia karena pengirimnya berlabel exchange luar negeri dan penerimanya deposit address pedagang lokal.",
      jejak: "On-chain: txid dari alamat exchange luar negeri ke deposit address.", pajak: "Memindahkan aset milik sendiri bukan penghasilan." },
    { j: "Disapu ke hot wallet", aktif: ["dep", "hot"], gerak: [["dep", "hot", "kripto"]], saldo: ["Rp0", "0 BTC"],
      ket: "Pola sapuan ini dipakai untuk mengenali deposit address",
      t: "Pedagang mengumpulkan saldo dari banyak deposit address ke hot wallet atau cold wallet, yang disebut sweep. Karena hampir seluruh isi deposit address diteruskan ke satu tujuan, pola ini dipakai situs untuk mengenali deposit address yang belum berlabel.",
      jejak: "On-chain: transfer dari deposit address ke wallet utama pedagang.", pajak: "Transfer internal, bukan transaksi." },
    { j: "Saldo bertambah di aplikasi", aktif: ["saldo", "app"], gerak: [], saldo: ["Rp0", "+0,006 BTC"], diam: true,
      ket: "Setelah konfirmasi cukup, saldo Dewi bertambah; menjualnya mengikuti skenario Jual",
      t: "Setelah transaksi mendapat cukup konfirmasi, aplikasi menambah saldo kripto Dewi. Bila Dewi menjualnya ke rupiah, alurnya sama dengan skenario Jual kripto, termasuk PPh final 0,21%.",
      jejak: "Off-chain: catatan saldo di aplikasi.", pajak: "Kepemilikan dilaporkan dalam daftar harta SPT; penjualannya dipungut PPh final." },
  ] },
  { id: "kirim", nama: "Kirim stablecoin ke luar negeri", sub: "rupiah menjadi dolar digital", langkah: [
    { j: "Beli USDT dengan rupiah", aktif: ["app", "ob", "rek", "bank", "pjp"], gerak: [["bank", "pjp", "rp"], ["pjp", "rek", "rp"], ["app", "ob", "order", "BELI USDT"]], buku: "ambil", saldo: ["Rp0", "+620 USDT (ilustrasi)"],
      ket: "Stablecoin dibeli seperti aset kripto lain, di pedagang berizin",
      t: "Eko perlu membayar pemasok di luar negeri. Ia membeli USDT, stablecoin yang nilainya dipatok ke dolar AS, di pedagang berizin dengan rupiah. Alurnya sama dengan skenario Beli kripto: rupiah masuk ke rekening terpisah dan saldo USDT tercatat di aplikasi.",
      jejak: "Off-chain: mutasi bank dan order book pedagang.", pajak: "Pembelian tidak dipungut pajak; penjual USDT dipungut PPh final 0,21%." },
    { j: "Tarik ke wallet sendiri di TRON", aktif: ["hot", "pribadi"], gerak: [["hot", "pribadi", "kripto", "USDT di TRON"]], saldo: ["Rp0", "0 USDT"], keluar: true,
      ket: "USDT banyak dikirim lewat TRON karena biayanya kecil",
      t: "Eko menarik USDT ke wallet pribadinya. Ia memilih jaringan TRON karena biaya kirimnya kecil dan banyak dipakai di Asia. Transfer ini on-chain dan terlihat publik.",
      jejak: "On-chain: transfer USDT dari hot wallet pedagang ke wallet pribadi.", pajak: "Memindahkan milik sendiri bukan penghasilan." },
    { j: "Dikirim ke penerima di luar negeri", aktif: ["pribadi", "luar"], gerak: [["pribadi", "luar", "kripto", "620 USDT"]], saldo: ["Rp0", "0 USDT"], keluar: true,
      ket: "Pembayaran lintas negara tanpa bank dan tanpa formulir valuta asing",
      t: "Eko mengirim USDT ke alamat deposit pemasok di exchange luar negeri. Dalam hitungan menit dana sampai, tanpa lewat bank koresponden. Bank Indonesia melarang kripto sebagai alat pembayaran di dalam negeri; pembayaran ke luar negeri seperti ini tetap meninggalkan jejak on-chain yang dihitung situs ini sebagai arus keluar.",
      jejak: "On-chain: transfer USDT dari wallet pribadi ke deposit address exchange luar negeri.", pajak: "Pembayaran itu sendiri bukan penghasilan Eko, tetapi biaya impornya perlu didukung bukti. Bagi pemasok, uang yang diterima adalah penghasilannya di negaranya." },
    { j: "Penerima mencairkan ke mata uang lokal", aktif: ["luar", "obl"], gerak: [["luar", "obl", "order", "JUAL USDT"]], saldo: ["Rp0", "0 USDT"],
      ket: "Pencairan terjadi di luar Indonesia dan di luar pengawasan OJK",
      t: "Pemasok menjual USDT di exchange tempat ia menerima, lalu menarik mata uang negaranya. Dari sisi Indonesia, yang tercatat hanya rupiah yang keluar lewat pembelian USDT dan transfer on-chain ke alamat exchange luar negeri.",
      jejak: "Off-chain di luar negeri: order book exchange penerima.", pajak: "Bagi Indonesia, pola beli stablecoin lalu kirim ke luar negeri relevan untuk pengawasan devisa dan kewajaran biaya." },
  ] },
  { id: "p2p", nama: "Beli lewat P2P luar negeri", sub: "rupiah langsung ke platform asing", langkah: [
    { j: "Pasang order di pasar P2P platform asing", aktif: ["app", "obl"], gerak: [["app", "obl", "order", "BELI P2P"]], saldo: ["Rp0", "0 USDT"],
      ket: "Pengguna memakai akun di platform luar negeri, bukan pedagang berizin",
      t: "Fajar ingin berdagang di platform luar negeri tanpa lewat pedagang lokal. Di pasar P2P platform itu ia memilih penjual perorangan yang menerima transfer bank rupiah. Platform mengunci USDT milik penjual di escrow-nya sampai pembayaran dikonfirmasi.",
      jejak: "Off-chain: basis data platform luar negeri.", pajak: "Belum ada pajak." },
    { j: "Transfer rupiah ke rekening penjual", aktif: ["bank", "p2p"], gerak: [["bank", "p2p", "rp", "transfer antarorang"]], saldo: ["Rp0", "0 USDT"],
      ket: "Rupiah berpindah antar-rekening perorangan, bukan ke rekening terpisah pedagang berizin",
      t: "Fajar mentransfer rupiah langsung ke rekening bank penjual P2P. Di mata bank, ini transfer biasa antarorang. Tidak ada pedagang berizin, lembaga kliring, atau bursa yang terlibat.",
      jejak: "Off-chain: mutasi rekening bank kedua orang.", pajak: "Penjual P2P memperoleh selisih harga sebagai penghasilan usaha yang harus dilaporkan sendiri." },
    { j: "USDT dilepas di dalam platform", aktif: ["obl", "luar"], gerak: [["obl", "luar", "order", "lepas escrow"]], saldo: ["Rp0", "+620 USDT di platform asing"], diam: false,
      ket: "Tidak ada transaksi blockchain: USDT berpindah di buku platform asing",
      t: "Setelah penjual mengonfirmasi uang masuk, platform melepas USDT dari escrow ke akun Fajar. Perpindahan ini hanya catatan di basis data platform, sama seperti jual-beli di dalam exchange. Karena itu saluran ini tidak terlihat sama sekali dari wallet exchange lokal.",
      jejak: "Tidak ada jejak on-chain.", pajak: "Transaksi di platform luar negeri dikenai PPh final 1% yang dipungut platform bila ditunjuk, atau disetor sendiri." },
    { j: "Suatu saat dibawa pulang", aktif: ["luar", "dep", "hot"], gerak: [["luar", "dep", "kripto"], ["dep", "hot", "kripto"]], saldo: ["Rp0", "0 USDT"], masuk: true,
      ket: "Baru saat kembali ke exchange lokal, saluran ini muncul sebagai arus masuk",
      t: "Bila Fajar kelak ingin rupiah lewat pedagang berizin, ia menyetor USDT dari platform asing ke deposit address lokal, seperti skenario Setor dari luar negeri. Saluran P2P inilah alasan simulasi pajak memakai triangulasi dengan pangsa minat pencarian, bukan hanya data on-chain.",
      jejak: "On-chain: dari alamat exchange luar negeri ke deposit address pedagang lokal.", pajak: "Penjualan di pedagang lokal dipungut PPh final 0,21%; aktivitas sebelumnya di luar negeri tetap terutang." },
  ] },
  { id: "gelap", nama: "Membayar di pasar gelap", sub: "jejak di awal dan di akhir", ganti: { luar: { n: "Escrow pasar gelap", s: "di web gelap" }, obl: { n: "Pasar gelap daring", s: "situs .onion" }, p2p: { n: "Penjual P2P", s: "tempat vendor mencairkan" } }, langkah: [
    { j: "Beli kripto di pedagang berizin", aktif: ["app", "ob", "rek", "saldo"], gerak: [["app", "ob", "order", "BELI"]], buku: "ambil", saldo: ["Rp0", "+0,004 BTC"],
      ket: "Identitas pembeli tercatat sejak awal",
      t: "Pembeli memulai dari tempat yang mengenal identitasnya: membeli bitcoin di pedagang berizin dengan rupiah dari rekening bank atas namanya. Alurnya sama dengan skenario Beli kripto.",
      jejak: "Off-chain: data KYC, mutasi bank, dan order book pedagang.", pajak: "Belum ada yang janggal pada tahap ini." },
    { j: "Tarik ke wallet pribadi", aktif: ["hot", "pribadi"], gerak: [["hot", "pribadi", "kripto"]], saldo: ["Rp0", "0 BTC"], keluar: true,
      ket: "Penarikan ke wallet pribadi tercatat di blockchain",
      t: "Bitcoin ditarik ke wallet pribadi. Sebagian pembeli lalu melewatkannya ke layanan pengaburan atau menukarnya ke Monero; langkah-langkah itu dibahas di bagian Kripto dan web gelap di bawah.",
      jejak: "On-chain: dari hot wallet pedagang ke wallet pribadi.", pajak: "Interaksi dengan layanan pengaburan menjadi sinyal risiko." },
    { j: "Bayar ke escrow pasar gelap", aktif: ["pribadi", "luar", "obl"], gerak: [["pribadi", "luar", "kripto", "bayar pesanan"]], saldo: ["Rp0", "0 BTC"],
      ket: "Pembayaran ke escrow pasar tetap tercatat di blockchain",
      t: "Pesanan dibuat di situs .onion, lalu dibayar ke alamat escrow pasar. Web gelap menyembunyikan siapa yang membuka situsnya, bukan aliran bitcoin-nya. Alamat escrow yang menerima ribuan pembayaran kecil mudah dikenali dan diberi label.",
      jejak: "On-chain: dari wallet pribadi ke alamat escrow pasar.", pajak: "Hasil penjualan di pasar gelap tetap objek pajak, selain tindak pidananya." },
    { j: "Penjual mencairkan lewat P2P", aktif: ["p2p", "bank"], gerak: [["p2p", "bank", "rp", "rupiah ke vendor"]], saldo: ["Rp0", "0 BTC"],
      ket: "Pencairan kembali menyentuh rekening bank yang dikenal identitasnya",
      t: "Penjual akhirnya butuh rupiah. Ia menjual kripto lewat penjual P2P atau pedagang, dan rupiahnya masuk ke rekening bank. Di sinilah penelusuran biasanya berhasil: arus dari escrow diikuti sampai titik pencairan yang mengenal identitas.",
      jejak: "On-chain sampai alamat penjual P2P; off-chain mutasi bank.", pajak: "Penelusuran ini memakai teknik yang sama dengan deanonimisasi untuk pajak." },
  ] },
];

export function peragaAlurSro(figura) {
  const isi = bingkai(figura, { judul: "Perjalanan rupiah dan aset kripto" });
  const kanvas = el("canvas", { class: "peraga-kanvas", role: "img", "aria-label": "Animasi arus order, rupiah, dan aset kripto antara nasabah, pedagang, lembaga kliring, kustodian, dan pihak di luar sistem" });
  const kartu = el("div", { class: "peraga-kartu-wadah", "aria-live": "polite" });
  const S = { sk: 0, i: 0, t: 0 };
  const sk = () => SKENARIO_SRO[S.sk];
  const tulisK = () => {
    const x = sk().langkah[S.i];
    kartu.replaceChildren(kartuLangkah({ judul: `${S.i + 1}. ${x.j}`, teks: x.t, jejak: x.jejak, pajak: x.pajak, tambahan: [["Saldo di aplikasi", `${x.saldo[0]} · ${x.saldo[1]}`]] }));
  };
  const pm = pemutar({ jumlah: sk().langkah.length, ubah: (i) => { S.i = i; S.t = 0; tulisK(); } });
  const pilih = el("div", { class: "pilih-skenario", role: "group", "aria-label": "Pilih skenario" }, ...SKENARIO_SRO.map((x, i) => el("button", { type: "button", "aria-pressed": String(i === 0), onclick: () => {
    S.sk = i; S.i = 0; S.t = 0; pm.setJumlah(x.langkah.length); tulisK();
    pilih.querySelectorAll("button").forEach((b, k) => b.setAttribute("aria-pressed", String(k === i)));
  } }, el("b", {}, x.nama), el("small", {}, x.sub))));
  isi.append(pilih, el("div", { class: "peraga-badan" }, el("div", { class: "peraga-layar" }, kanvas), el("div", { class: "peraga-samping satu nft-samping" }, pm.akar, kartu)));
  pm.pasangKunci(figura);
  tulisK();
  const cair = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
  panggung(kanvas, (s, dt) => {
    const { ctx, W, H, k } = s;
    S.t += dt;
    const L = sk().langkah[S.i];
    if (pm.S.jalan && S.t > 7.2 / pm.S.cepat) pm.maju();
    ctx.clearRect(0, 0, W, H);
    const kk = Math.max(0.72, k), u = Math.max(10, 12 * k), kecil = Math.max(9, 10.2 * k);
    const f = kurangi() ? 1 : Math.min(1, S.t / 3.4);
    const aktif = new Set(L.aktif);
    // tata letak
    const kiri = 30 * kk, xs = [0.14, 0.35, 0.56, 0.75, 0.905].map((p) => kiri + (W - kiri) * ((p - 0.07) / 0.93));
    const pita = [[0.1, 0.36], [0.38, 0.6], [0.62, 0.93]].map(([a, b]) => [H * a, H * b]);
    const lbr = Math.min((W - kiri) * 0.165, 168 * kk), tg = 38 * kk;
    // judul kolom
    KOLOM_SRO.forEach((n, i) => tulis(ctx, n, xs[i], H * 0.05, { ukuran: kecil, tebal: 700, warna: "rgba(220,230,242,.7)", maks: lbr + 16 }));
    // pita jalur
    JALUR_SRO.forEach(([n, w], i) => {
      const [a, b] = pita[i];
      kotak(ctx, 4, a, W - 8, b - a, 12, "rgba(255,255,255,.025)", "rgba(255,255,255,.07)");
      ctx.save(); ctx.translate(16 * kk, (a + b) / 2); ctx.rotate(-Math.PI / 2);
      tulis(ctx, n, 0, 0, { ukuran: kecil, tebal: 700, warna: w, maks: b - a - 12 });
      ctx.restore();
    });
    // bagian on-chain pada jalur aset kripto
    const [ka, kb] = pita[2], xOn = (xs[0] + xs[1]) / 2;
    kotak(ctx, xOn, ka + 3, W - 7 - xOn, kb - ka - 6, 10, "rgba(76,155,255,.07)", "rgba(76,155,255,.32)");
    tulis(ctx, "On-chain: terlihat publik", W - 14, kb - 11 * kk, { ukuran: kecil, tebal: 700, rata: "right", warna: WARNA.kripto });
    for (const j of [0, 1]) tulis(ctx, "Off-chain: hanya di pembukuan", W - 14, pita[j][1] - 11 * kk, { ukuran: kecil, rata: "right", warna: "rgba(220,230,242,.45)" });
    // posisi simpul
    const P = {};
    for (const [id, d0] of Object.entries(SIMPUL_SRO)) {
      const d = { ...d0, ...(sk().ganti?.[id] || {}) };
      const [a, b] = pita[d.jalur];
      const y = d.baris == null ? (a + b) / 2 : a + (b - a) * (d.baris === 0 ? 0.3 : 0.7);
      P[id] = { x: xs[d.kol], y, w: lbr * (d.lebar || 1), h: d.buku ? Math.min(b - a - 12, 92 * kk) : d.baris == null ? tg : 32 * kk, ...d };
    }
    const terang = (id) => aktif.has(id);
    const tepi = (d) => (d.jalur === 0 ? "#D08ACB" : d.jalur === 1 ? WARNA.fiat : d.catatan ? "rgba(220,230,242,.5)" : WARNA.kuning);
    for (const [id, p] of Object.entries(P)) {
      ctx.globalAlpha = terang(id) ? 1 : 0.45;
      if (p.catatan) ctx.setLineDash([4, 4]);
      kotak(ctx, p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, 9, terang(id) ? "#1B3558" : "#12263F", tepi(p));
      ctx.setLineDash([]);
      const ya = p.buku ? p.y - p.h / 2 + 12 * kk : p.y - 7 * kk;
      tulis(ctx, p.n, p.x, ya, { ukuran: u, tebal: 700, warna: "#fff", maks: p.w - 12 });
      if (!p.buku) tulis(ctx, id === "saldo" ? L.saldo[1] : p.s, p.x, p.y + 8 * kk, { ukuran: kecil, warna: id === "saldo" && terang(id) ? WARNA.kuning : WARNA.teks2, maks: p.w - 12 });
      ctx.globalAlpha = 1;
    }
    // order book mini di dalam simpul sistem exchange
    {
      const p = P.ob, bx = p.x - p.w / 2 + 10, bw = p.w - 20, rh = Math.max(6, (p.h - 30 * kk) / 6.4), y0 = p.y - p.h / 2 + 24 * kk;
      ctx.globalAlpha = terang("ob") ? 1 : 0.38;
      const ask = [0.45, 0.7, 0.9], bid = [0.8, 0.55];
      const ambil = L.buku === "ambil" ? Math.min(1, Math.max(0, (f - 0.55) / 0.35)) : 0;
      const pasang = L.buku === "pasang" ? Math.min(1, Math.max(0, (f - 0.5) / 0.3)) : 0;
      const diambil = L.buku === "diambil" ? Math.min(1, f / 0.6) : 0;
      if (L.buku === "pasang" || L.buku === "diambil") {
        ctx.globalAlpha *= L.buku === "pasang" ? pasang : 1 - diambil * 0.9;
        kotak(ctx, bx + bw * (1 - 0.35), y0 - rh * 1.05, bw * 0.35, rh * 0.8, 2, "rgba(228,106,46,.75)", "#fff");
        tulis(ctx, "Budi", bx + 2, y0 - rh * 0.65, { ukuran: Math.max(8, 8.5 * k), rata: "left", warna: "#FFB48A" });
        ctx.globalAlpha = terang("ob") ? 1 : 0.38;
      }
      ask.forEach((w, i) => {
        ctx.globalAlpha = (terang("ob") ? 1 : 0.38) * (i === 2 ? 1 - ambil * 0.9 : 1);
        kotak(ctx, bx + bw * (1 - w * 0.6), y0 + i * rh, bw * w * 0.6, rh * 0.8, 2, "rgba(228,106,46,.45)");
      });
      ctx.globalAlpha = terang("ob") ? 1 : 0.38;
      ctx.strokeStyle = WARNA.kuning; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(bx, y0 + rh * 3.05); ctx.lineTo(bx + bw, y0 + rh * 3.05); ctx.stroke();
      bid.forEach((w, i) => kotak(ctx, bx + bw * (1 - w * 0.6), y0 + (i + 3.3) * rh, bw * w * 0.6, rh * 0.8, 2, "rgba(47,196,174,.4)"));
      tulis(ctx, "jual", bx + 2, y0 + rh * 1.4, { ukuran: Math.max(8, 8.5 * k), rata: "left", warna: "#FFB48A" });
      tulis(ctx, "beli", bx + 2, y0 + rh * 4.2, { ukuran: Math.max(8, 8.5 * k), rata: "left", warna: WARNA.fiat });
      ctx.globalAlpha = 1;
    }
    // gerak: dibagi berurutan sepanjang f
    const n = L.gerak.length;
    L.gerak.forEach(([dari, ke, jenis, label], gi) => {
      const a = P[dari], b = P[ke];
      const t0 = n > 1 ? gi / n : 0, t = Math.min(1, Math.max(0, (f - t0) * (n > 1 ? n : 1)));
      const warna = jenis === "rp" ? WARNA.fiat : jenis === "kripto" ? WARNA.kuning : "#D08ACB";
      let dariT, keT;
      if (dari === ke) { dariT = { x: a.x - a.w * 0.32, y: a.y + a.h / 2 + 12 * kk }; keT = { x: a.x + a.w * 0.32, y: a.y + a.h / 2 + 12 * kk }; }
      else {
        const sx = Math.sign(b.x - a.x), sy = Math.sign(b.y - a.y);
        // token berangkat dan berhenti sedikit di luar tepi kotak agar label simpul tetap terbaca
        const m = 14 * kk;
        dariT = sx ? { x: a.x + sx * (a.w / 2 + m), y: a.y } : { x: a.x, y: a.y + sy * (a.h / 2 + m) };
        keT = sx ? { x: b.x - sx * (b.w / 2 + m), y: b.y } : { x: b.x, y: b.y - sy * (b.h / 2 + m) };
      }
      // jalur antara kolom exchange dan kolom luar yang beda baris dilengkungkan ke bawah agar tidak menembus simpul kustodian
      let lengkung = dari !== ke && Math.abs(a.kol - b.kol) >= 3 && Math.abs(a.y - b.y) > 1 ? { x: (dariT.x + keT.x) / 2, y: Math.max(dariT.y, keT.y) + (kb - Math.max(dariT.y, keT.y)) * 1.1 } : null;
      // satu jalur, kolom berjauhan: melengkung di bawah simpul di antaranya
      if (dari !== ke && a.jalur === b.jalur && Math.abs(a.kol - b.kol) >= 2 && Math.abs(a.y - b.y) < 1) {
        dariT = { x: a.x + Math.sign(b.x - a.x) * a.w * 0.25, y: a.y + a.h / 2 + 4 }; keT = { x: b.x - Math.sign(b.x - a.x) * b.w * 0.25, y: b.y + b.h / 2 + 4 };
        lengkung = { x: (a.x + b.x) / 2, y: a.y + a.h / 2 + 34 * kk };
      }
      // satu kolom, beda jalur: lewat sisi kiri agar tidak menembus simpul di jalur tengah
      if (dari !== ke && a.kol === b.kol && a.jalur !== b.jalur) {
        dariT = { x: a.x - a.w / 2 - 6, y: a.y }; keT = { x: b.x - b.w / 2 - 6, y: b.y };
        lengkung = { x: a.x - a.w / 2 - 46 * kk, y: (a.y + b.y) / 2 };
      }
      ctx.save(); ctx.setLineDash([4, 5]); ctx.strokeStyle = warna; ctx.globalAlpha = 0.6; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(dariT.x, dariT.y);
      if (lengkung) ctx.quadraticCurveTo(lengkung.x, lengkung.y, keT.x, keT.y); else ctx.lineTo(keT.x, keT.y);
      ctx.stroke(); ctx.restore();
      if (t <= 0) return;
      const q = lengkung ? bezier(dariT, lengkung, keT, lembut(t)) : cair(dariT, keT, lembut(t));
      if (jenis === "order" || jenis === "laporan") {
        kotak(ctx, q.x - 7 * kk, q.y - 9 * kk, 14 * kk, 18 * kk, 2, "#fff");
        for (let r = 0; r < 3; r++) kotak(ctx, q.x - 4 * kk, q.y - 5 * kk + r * 4.5 * kk, 8 * kk, 1.5, 1, "#0B1B2E");
        if (label) tulis(ctx, label, q.x, q.y - 17 * kk, { ukuran: kecil, tebal: 800, warna: "#F3D2F0" });
      } else {
        bulatan(ctx, q.x, q.y, 10 * kk, warna);
        tulis(ctx, jenis === "rp" ? "Rp" : "₿", q.x, q.y + 0.5, { ukuran: Math.max(8.5, 9.5 * kk), tebal: 800, warna: "#0B1B2E" });
        if (label) tulis(ctx, label, (dariT.x + keT.x) / 2, dariT.y + 18 * kk, { ukuran: kecil, warna: WARNA.teks2 });
      }
    });
    if (L.diam) {
      const g = (Math.sin(S.t * 3) + 1) / 2;
      for (const id of ["hot", "kust"]) { const p = P[id]; ctx.globalAlpha = 0.25 + 0.35 * g; kotak(ctx, p.x - p.w / 2 - 3, p.y - p.h / 2 - 3, p.w + 6, p.h + 6, 11, null, WARNA.kuning); ctx.globalAlpha = 1; }
    }
    const warnaKet = L.keluar ? WARNA.keluar : L.masuk ? WARNA.kripto : WARNA.kuning;
    if (f > 0.6) { ctx.globalAlpha = Math.min(1, (f - 0.6) / 0.25); tulis(ctx, L.ket, W / 2 + kiri / 2, H * 0.968, { ukuran: u, tebal: 700, warna: warnaKet, maks: W - kiri - 20 }); ctx.globalAlpha = 1; }
  }, { rasio: (w, p) => (p ? 0.5 : w < 700 ? 0.74 : 0.6), tinggiMaya: 560, figura, lebarMin: 660 });
}

// ---------------------------------------------------------------------------
// 7. Animasi: cara saldo dicatat (UTXO, akun, kontrak token, NFT, porsi DeFi, Layer 2, saluran
// pembayaran, token jembatan, kolam privasi, buku internal exchange)

const MODEL_CATAT = [
  { id: "utxo", n: "UTXO (Bitcoin)", t: "Tidak ada saldo per alamat. Yang ada adalah kepingan koin yang belum dibelanjakan, disebut UTXO (Unspent Transaction Output). Untuk membayar, kepingan lama dihabiskan seluruhnya sebagai input, lalu dibuat kepingan baru sebagai output: untuk penerima, kembalian untuk pengirim, dan sisanya menjadi biaya untuk penambang.",
    analisis: "Satu transaksi bisa punya banyak pengirim dan penerima, jadi tidak ada pasangan tunggal. Input yang dibelanjakan bersama hampir pasti dikuasai pemilik yang sama; heuristik inilah yang dipakai situs ini untuk menemukan wallet exchange lain." },
  { id: "akun", n: "Akun (Ethereum, TRON)", t: "Setiap alamat punya saldo seperti rekening. Transaksi mengurangi saldo pengirim, menambah saldo penerima, dan menaikkan nomor urut (nonce) pengirim supaya transaksi yang sama tidak bisa diulang.",
    analisis: "Pengirim dan penerima selalu jelas, tetapi orang mudah membuat banyak alamat. Exchange membuat deposit address untuk tiap nasabah lalu menyapu saldonya ke hot wallet." },
  { id: "token", n: "Saldo token di kontrak", t: "Token seperti USDT tidak benar-benar berada di wallet. Saldonya adalah catatan di dalam smart contract token: daftar alamat dan jumlahnya. Transfer berarti memanggil kontrak untuk memindahkan angka dari satu baris ke baris lain, lalu kontrak menyiarkan peristiwa Transfer.",
    analisis: "Explorer dan situs ini membaca peristiwa Transfer itu. Penerbit bisa membekukan alamat atau mencetak token baru, karena kontraknya memberi wewenang itu." },
  { id: "nft", n: "Kepemilikan unik (NFT)", t: "NFT tidak mencatat jumlah, tetapi pemilik setiap nomor token. Kontraknya menyimpan daftar ownerOf: token #42 milik alamat ini, token #43 milik alamat itu. Memindahkan NFT berarti mengganti nama pemilik pada satu nomor, bukan mengurangi saldo.",
    analisis: "Setiap token punya riwayat pemilik sendiri dari mint sampai sekarang, sehingga jual-beli antaralamat milik orang yang sama (wash trading) relatif mudah dikenali. Nilainya tidak bisa dibaca dari chain; harga hanya tampak dari pembayaran yang menyertai perpindahan.",
    adegan: { durasi: 8, zona: [{ x: 0.28, y: 0.06, w: 0.44, h: 0.62, label: "Kontrak NFT: daftar ownerOf", warna: WARNA.ungu }],
      simpul: { t41: { x: 0.5, y: 0.24, jenis: "label", label: "#41", w: 0.34, warna: "#5B4A7A", nilai: [[0, "milik 0xCitra…"]] },
        t42: { x: 0.5, y: 0.4, jenis: "label", label: "#42", w: 0.34, warna: WARNA.ungu, nilai: [[0, "milik 0xAndi…"], [0.55, "milik 0xBudi…"]], sorot: [0.5, 0.7] },
        t43: { x: 0.5, y: 0.56, jenis: "label", label: "#43", w: 0.34, warna: "#5B4A7A", nilai: [[0, "milik 0xAndi…"]] },
        a: { x: 0.12, y: 0.4, jenis: "wallet", label: "Andi", warna: WARNA.kripto }, b: { x: 0.88, y: 0.4, jenis: "wallet", label: "Budi", warna: WARNA.fiat } },
      gerak: [{ dari: "a", ke: "t42", t: [0.08, 0.3], bentuk: "paket", warna: WARNA.kripto, label: "transferFrom(Andi, Budi, 42)" }, { dari: "b", ke: "a", t: [0.62, 0.86], teks: "Ξ", warna: WARNA.kuning, label: "1 ETH (transaksi terpisah)", lengkung: -150 }],
      fase: [[0, "1. Andi memanggil kontrak: pindahkan token #42 ke Budi"], [0.5, "2. Hanya baris #42 yang berganti pemilik; tidak ada saldo yang berkurang"], [0.62, "3. Pembayaran, bila ada, adalah transfer lain yang harus dicocokkan"]] } },
  { id: "defi", n: "Porsi di kolam DeFi", t: "Di kolam likuiditas, lending, atau vault, penyetor tidak memiliki koin tertentu. Ia menerima token porsi (LP token, aToken, cToken, share vault) yang mewakili bagian kolam. Bila kolam bertambah karena biaya atau bunga, setiap porsi bernilai lebih tinggi tanpa ada transfer ke penyetor.",
    analisis: "Saldo token porsi tetap, tetapi nilainya naik diam-diam. Keuntungan baru terlihat saat porsi ditukar kembali (redeem). Untuk menilai harta, saldo porsi harus dikalikan nilai kolam pada tanggal tertentu, bukan dibaca langsung dari explorer.",
    adegan: { durasi: 9,
      simpul: { a: { x: 0.12, y: 0.42, jenis: "wallet", label: "Andi", nilai: [[0, "100 USDC"], [0.18, "100 porsi"], [0.8, "110 USDC"]] },
        k: { x: 0.5, y: 0.42, jenis: "kontrak", label: "Kolam DeFi", w: 0.3, h: 62, nilai: [[0, "1.000 USDC / 1.000 porsi"], [0.18, "1.100 USDC / 1.100 porsi"], [0.45, "1.210 USDC / 1.100 porsi"], [0.8, "1.100 USDC / 1.000 porsi"]], warna: WARNA.ungu, sorot: [0.45, 0.6] },
        p: { x: 0.88, y: 0.42, jenis: "orang", label: "Peminjam dan trader", sub: "membayar bunga dan biaya", warna: WARNA.keluar } },
      gerak: [{ dari: "a", ke: "k", t: [0.02, 0.16], teks: "$", label: "setor 100 USDC", warna: WARNA.fiat }, { dari: "k", ke: "a", t: [0.18, 0.3], teks: "P", label: "terima 100 porsi", warna: WARNA.kuning, lengkung: -20 },
        { dari: "p", ke: "k", t: [0.32, 0.45], teks: "$", n: 3, label: "biaya dan bunga 110 USDC", warna: WARNA.keluar }, { dari: "a", ke: "k", t: [0.62, 0.72], teks: "P", label: "tukar 100 porsi", warna: WARNA.kuning }, { dari: "k", ke: "a", t: [0.72, 0.84], teks: "$", label: "110 USDC", warna: WARNA.fiat, lengkung: -20 }],
      fase: [[0, "1. Setor 100 USDC, terima 100 token porsi"], [0.32, "2. Kolam bertambah dari biaya; saldo porsi Andi tetap 100"], [0.62, "3. Saat ditukar, 100 porsi menjadi 110 USDC: keuntungan baru tampak di sini"]] } },
  { id: "l2", n: "Layer 2 (rollup)", t: "Saldo pengguna Arbitrum, Optimism, atau Base dicatat di state Layer 2 sendiri. Chain utama (Ethereum) hanya menyimpan aset yang dikunci di kontrak jembatan dan ringkasan state (state root) yang dikirim berkala, bukan saldo setiap orang.",
    analisis: "Di explorer Ethereum, ribuan pengguna Layer 2 tampak sebagai satu saldo besar di kontrak jembatan. Riwayat per alamat harus ditarik dari Layer 2 itu sendiri. Karena itu situs ini menarik Arbitrum, Base, dan Optimism secara terpisah.",
    adegan: { durasi: 9, zona: [{ x: 0.03, y: 0.04, w: 0.94, h: 0.42, label: "Layer 2: saldo setiap pengguna", warna: "#28A0F0" }, { x: 0.03, y: 0.55, w: 0.94, h: 0.4, label: "Layer 1 (Ethereum): hanya dana jembatan dan ringkasan", warna: "#9FB1FF" }],
      simpul: { u1: { x: 0.18, y: 0.27, jenis: "wallet", label: "Pengguna 1", nilai: [[0, "2 ETH"], [0.35, "1,5 ETH"]] }, u2: { x: 0.42, y: 0.27, jenis: "wallet", label: "Pengguna 2", nilai: [[0, "1 ETH"], [0.35, "1,5 ETH"]] }, u3: { x: 0.66, y: 0.27, jenis: "wallet", label: "Pengguna 3", sub: "3 ETH" },
        sr: { x: 0.86, y: 0.25, jenis: "dokumen", label: "Ringkasan", sub: "state root", w: 0.13, warna: WARNA.kuning, muncul: 0.45 },
        jb: { x: 0.25, y: 0.76, jenis: "kontrak", label: "Kontrak jembatan", sub: "saldo gabungan 6 ETH", w: 0.26 }, ro: { x: 0.75, y: 0.76, jenis: "kontrak", label: "Kontrak rollup", sub: "menyimpan ringkasan", w: 0.26, warna: WARNA.kuning, sorot: [0.6, 0.8] } },
      gerak: [{ dari: "u1", ke: "u2", t: [0.12, 0.34], teks: "Ξ", label: "0,5 ETH, murah dan cepat", warna: WARNA.kripto }, { dari: "sr", ke: "ro", t: [0.5, 0.68], bentuk: "paket", warna: WARNA.kuning, label: "dikirim berkala" }],
      fase: [[0, "1. Transfer antarpengguna hanya mengubah state Layer 2"], [0.45, "2. Layer 2 merangkum seluruh saldo menjadi satu state root"], [0.6, "3. Di Layer 1 hanya terlihat ringkasan dan dana gabungan di jembatan"]] } },
  { id: "kanal", n: "Saluran pembayaran (Lightning)", t: "Dua pihak mengunci dana bersama dalam satu alamat multisig di chain Bitcoin, lalu bertukar tanda tangan atas pembagian saldo terbaru di luar chain. Ribuan pembayaran hanya mengubah pembagian itu. Saat saluran ditutup, pembagian terakhir dicatat di chain.",
    analisis: "Yang terlihat di chain hanya transaksi pembukaan dan penutupan saluran. Jumlah dan frekuensi pembayaran di antaranya tidak tercatat di blockchain, sehingga omzet pedagang yang menerima Lightning tidak bisa ditaksir dari chain.",
    adegan: { durasi: 10, zona: [{ x: 0.2, y: 0.06, w: 0.6, h: 0.46, label: "Di luar chain: pembagian saldo diperbarui", warna: WARNA.fiat, putus: true }, { x: 0.03, y: 0.62, w: 0.94, h: 0.32, label: "Chain Bitcoin", warna: WARNA.kuning }],
      simpul: { a: { x: 0.1, y: 0.3, jenis: "orang", label: "Kedai kopi", warna: WARNA.fiat }, b: { x: 0.9, y: 0.3, jenis: "orang", label: "Pembeli", warna: WARNA.kripto },
        kn: { x: 0.5, y: 0.3, jenis: "dokumen", label: "Pembagian terbaru", w: 0.3, warna: WARNA.fiat, nilai: [[0, "Kedai 0 · Pembeli 0,1"], [0.3, "Kedai 0,01 · Pembeli 0,09"], [0.4, "Kedai 0,02 · Pembeli 0,08"], [0.5, "Kedai 0,03 · Pembeli 0,07"]] },
        buka: { x: 0.25, y: 0.8, jenis: "blok", label: "Buka", sub: "0,1 BTC", w: 0.14, warna: WARNA.kuning }, tutup: { x: 0.75, y: 0.8, jenis: "blok", label: "Tutup", sub: "0,03 / 0,07", w: 0.14, warna: WARNA.kuning, muncul: 0.72 } },
      gerak: [{ dari: "b", ke: "kn", t: [0.25, 0.55], teks: "⚡", n: 3, warna: WARNA.kuning, label: "pembayaran kecil" }, { dari: "kn", ke: "tutup", t: [0.62, 0.74], bentuk: "paket", warna: WARNA.fiat, label: "pembagian akhir" }],
      fase: [[0, "1. Pembukaan: 0,1 BTC dikunci di alamat multisig (tercatat di chain)"], [0.25, "2. Setiap pembayaran hanya memperbarui pembagian, tanpa transaksi on-chain"], [0.62, "3. Penutupan: pembagian terakhir dicatat di chain"]] } },
  { id: "jembatan", n: "Token jembatan (lock and mint)", t: "Aset dari chain A dikunci di kontrak jembatan atau kustodian, lalu versi setaranya dicetak di chain B (misalnya BTC menjadi WBTC, atau USDT Ethereum menjadi USDT di chain lain lewat bridge). Saldo satu aset kini tercatat di dua buku sekaligus: yang terkunci dan yang beredar.",
    analisis: "Menjumlahkan saldo di kedua chain menghitung aset yang sama dua kali. Menghubungkan penyetor di chain A dengan penerima di chain B butuh data kontrak jembatan atau kustodian; keduanya sering memakai alamat berbeda.",
    adegan: { durasi: 8, zona: [{ x: 0.03, y: 0.06, w: 0.42, h: 0.82, label: "Chain A (Bitcoin)", warna: WARNA.kuning }, { x: 0.55, y: 0.06, w: 0.42, h: 0.82, label: "Chain B (Ethereum)", warna: WARNA.kripto }],
      simpul: { a: { x: 0.14, y: 0.45, jenis: "wallet", label: "Penyetor", nilai: [[0, "1 BTC"], [0.3, "0 BTC"]], warna: WARNA.kuning }, kus: { x: 0.34, y: 0.45, jenis: "gembok", label: "Kustodian", w: 0.15, nilai: [[0, "terkunci 0"], [0.3, "terkunci 1 BTC"]], warna: WARNA.kuning },
        mint: { x: 0.66, y: 0.45, jenis: "kontrak", label: "Kontrak WBTC", w: 0.15, nilai: [[0, "beredar 0"], [0.5, "beredar 1"]], warna: WARNA.ungu }, b: { x: 0.87, y: 0.45, jenis: "wallet", label: "Alamat lain", nilai: [[0, "0 WBTC"], [0.72, "1 WBTC"]] } },
      garis: [["kus", "mint", { putus: true, label: "pesan jembatan", warna: WARNA.teks2 }]],
      gerak: [{ dari: "a", ke: "kus", t: [0.06, 0.3], teks: "₿", warna: WARNA.kuning }, { dari: "mint", ke: "b", t: [0.52, 0.72], teks: "W", warna: WARNA.kripto }],
      fase: [[0, "1. 1 BTC dikunci di chain A"], [0.4, "2. Kontrak di chain B mencetak 1 WBTC"], [0.72, "3. Satu aset kini tercatat di dua buku: terkunci dan beredar"]] } },
  { id: "privasi", n: "Kolam privasi (shielded)", t: "Pada Zcash (kolam shielded) dan Monero, saldo tidak disimpan sebagai angka terbuka per alamat. Yang tercatat adalah catatan (note) terenkripsi beserta bukti matematis (zero-knowledge proof atau ring signature) bahwa transaksi sah tanpa membuka pengirim, penerima, atau jumlahnya. Untuk mencegah belanja ganda, chain menyimpan nullifier atau key image.",
    analisis: "Di dalam kolam, analisis graf transaksi hampir tidak mungkin. Yang masih terlihat adalah titik masuk dan keluar dari kolam transparan atau exchange, waktu, dan pola jumlah. Karena itu banyak exchange membatasi atau menghapus koin privasi.",
    adegan: { durasi: 9, zona: [{ x: 0.3, y: 0.08, w: 0.4, h: 0.72, label: "Kolam terlindung", warna: WARNA.ungu, putus: true }],
      simpul: { a: { x: 0.12, y: 0.42, jenis: "wallet", label: "Alamat transparan A", nilai: [[0, "5 ZEC"], [0.25, "0 ZEC"]] },
        n1: { x: 0.5, y: 0.26, jenis: "dokumen", label: "catatan terenkripsi", w: 0.3, warna: WARNA.ungu, muncul: 0.22 }, n2: { x: 0.5, y: 0.44, jenis: "dokumen", label: "bukti zero-knowledge", w: 0.3, warna: WARNA.ungu, muncul: 0.35 }, n3: { x: 0.5, y: 0.62, jenis: "dokumen", label: "nullifier: anti belanja ganda", w: 0.3, warna: WARNA.ungu, muncul: 0.5 },
        b: { x: 0.88, y: 0.42, jenis: "wallet", label: "Alamat transparan B", nilai: [[0, "0 ZEC"], [0.85, "4,99 ZEC"]], warna: WARNA.fiat } },
      gerak: [{ dari: "a", ke: "n1", t: [0.04, 0.22], teks: "Z", label: "masuk: terlihat", warna: WARNA.kuning }, { dari: "n3", ke: "b", t: [0.66, 0.85], teks: "Z", label: "keluar: terlihat", warna: WARNA.kuning }],
      fase: [[0, "1. Masuk ke kolam: alamat dan jumlah masih terlihat"], [0.25, "2. Di dalam kolam: pengirim, penerima, dan jumlah tersembunyi"], [0.66, "3. Keluar dari kolam: hanya waktu dan jumlah yang bisa dicocokkan"]] } },
  { id: "internal", n: "Buku internal exchange", t: "Di dalam exchange, saldo nasabah hanyalah baris di database perusahaan. Jual-beli, konversi, dan pemindahan antarnasabah cukup mengubah baris itu. Koin sebenarnya tetap diam di wallet gabungan (omnibus) exchange. Transaksi on-chain baru muncul saat nasabah menyetor dari luar atau menarik ke wallet pribadinya.",
    analisis: "Jual-beli di dalam exchange tidak meninggalkan jejak on-chain sama sekali. Karena itu nilai transaksi exchange jauh lebih besar daripada arus on-chain, dan datanya hanya bisa diperoleh dari exchange atau regulator. Yang terlihat di chain hanya penarikan dari wallet gabungan, tanpa nama nasabahnya.",
    adegan: { durasi: 10, zona: [{ x: 0.02, y: 0.04, w: 0.56, h: 0.88, label: "Di dalam exchange (database)", warna: "#9FB1FF" }, { x: 0.62, y: 0.04, w: 0.36, h: 0.88, label: "Blockchain", warna: WARNA.kripto }],
      simpul: { db: { x: 0.3, y: 0.26, jenis: "db", label: "Database saldo nasabah", sub: "order book dan buku besar", w: 0.32, h: 58, sorot: [0.1, 0.3] },
        a: { x: 0.12, y: 0.7, jenis: "orang", label: "Nasabah A", warna: WARNA.kuning, nilai: [[0, "0,05 BTC"], [0.3, "Rp10 jt"]] },
        b: { x: 0.45, y: 0.7, jenis: "orang", label: "Nasabah B", warna: WARNA.fiat, nilai: [[0, "Rp10 jt"], [0.3, "0,05 BTC"], [0.58, "0 BTC"]] },
        om: { x: 0.8, y: 0.28, jenis: "wallet", label: "Wallet gabungan", nilai: [[0, "80 BTC"], [0.8, "79,95 BTC"]], warna: WARNA.ungu },
        wb: { x: 0.8, y: 0.72, jenis: "wallet", label: "Wallet pribadi B", nilai: [[0.55, "0 BTC"], [0.8, "0,05 BTC"]], warna: WARNA.fiat, muncul: 0.55 } },
      gerak: [{ dari: "a", ke: "db", t: [0.03, 0.16], bentuk: "paket", warna: WARNA.kuning, label: "order jual" }, { dari: "b", ke: "db", t: [0.03, 0.16], bentuk: "paket", warna: WARNA.fiat, label: "order beli" },
        { dari: "db", ke: "a", t: [0.18, 0.3], teks: "Rp", warna: WARNA.fiat, lengkung: -10 }, { dari: "db", ke: "b", t: [0.18, 0.3], teks: "₿", warna: WARNA.kuning, lengkung: -10 },
        { dari: "b", ke: "db", t: [0.46, 0.57], bentuk: "paket", warna: WARNA.fiat, label: "minta tarik" }, { dari: "om", ke: "wb", t: [0.62, 0.8], teks: "₿", warna: WARNA.kuning, label: "0,05 BTC on-chain" }],
      fase: [[0, "1. Order jual A dan order beli B dicocokkan di database"], [0.3, "2. Hanya baris saldo yang berubah; wallet gabungan tetap 80 BTC"], [0.46, "3. B meminta penarikan ke wallet pribadinya"], [0.62, "4. Baru sekarang ada transaksi on-chain, dikirim dari wallet gabungan"]] } },
];

export function peragaPencatatan(figura) {
  const isi = bingkai(figura, { judul: "Sepuluh cara saldo dicatat" });
  const pilih = el("div", { class: "peraga-pilih", role: "tablist" });
  const kanvas = el("canvas", { class: "peraga-kanvas", role: "img", "aria-label": "Animasi sepuluh cara saldo kripto dicatat: UTXO, akun, kontrak token, NFT, porsi kolam DeFi, Layer 2, saluran pembayaran, token jembatan, kolam privasi, dan buku internal exchange" });
  const ket = el("div", { class: "ket-catat", "aria-live": "polite" });
  const S = { id: "utxo", t: 0 };
  MODEL_CATAT.forEach((x, i) => pilih.append(el("button", { type: "button", role: "tab", "data-id": x.id, onclick: () => set(x.id) }, el("b", {}, String(i + 1)), x.n)));
  isi.append(pilih, el("div", { class: "peraga-layar" }, kanvas), ket);
  let pg;
  const set = (id) => {
    S.id = id; S.t = 0;
    pilih.querySelectorAll("button").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.id === id)));
    const x = MODEL_CATAT.find((m) => m.id === id);
    ket.replaceChildren(el("div", {}, el("small", {}, "Cara kerja"), el("p", {}, x.t)), el("div", {}, el("small", {}, "Akibatnya bagi analisis"), el("p", {}, x.analisis)));
    pg?.gambarUlang();
  };
  set("utxo");
  const cair = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
  pg = panggung(kanvas, (s, dt) => {
    const { ctx, W, H, k } = s;
    S.t += kurangi() ? 0 : dt;
    ctx.clearRect(0, 0, W, H);
    const kk = Math.max(0.8, k * 1.2), u = Math.max(11, 13 * k), kecil = Math.max(10, 11 * k);
    const f = kurangi() ? 1 : lembut(Math.min(1, (S.t % 6) / 3.2));
    const keping = (x, y, teks, warna, alfa = 1) => { ctx.globalAlpha = alfa; kotak(ctx, x - 44 * kk, y - 15 * kk, 88 * kk, 30 * kk, 15 * kk, warna); tulis(ctx, teks, x, y, { ukuran: kecil, tebal: 800, warna: "#0B1B2E" }); ctx.globalAlpha = 1; };
    if (S.id === "utxo") {
      const tx = { x: W * 0.5, y: H * 0.5 };
      kotak(ctx, tx.x - 70 * kk, tx.y - 60 * kk, 140 * kk, 120 * kk, 12, "#12263F", "rgba(255,255,255,.2)");
      tulis(ctx, "Transaksi", tx.x, tx.y - 42 * kk, { ukuran: u, tebal: 700, warna: "#fff" });
      tulis(ctx, "input → output", tx.x, tx.y - 22 * kk, { ukuran: kecil, warna: WARNA.teks2 });
      tulis(ctx, "Input milik Andi", W * 0.14, H * 0.18, { ukuran: kecil, warna: WARNA.teks2 });
      const masuk = [[0.5, H * 0.35], [0.3, H * 0.62]];
      masuk.forEach(([v, y]) => { if (f > 0.62) { keping(W * 0.14, y, `${v} BTC`, "rgba(245,197,66,.25)"); tulis(ctx, "terpakai", W * 0.14, y + 24 * kk, { ukuran: kecil, warna: WARNA.teks2 }); } });
      masuk.forEach(([v, y], i) => {
        const p = cair({ x: W * 0.14, y }, { x: tx.x - 40 * kk, y: tx.y - 4 * kk + i * 18 * kk }, Math.min(1, f * 1.6));
        keping(p.x, p.y, `${v} BTC`, WARNA.kuning, f > 0.62 ? Math.max(0, 1 - (f - 0.62) * 4) : 1);
      });
      if (f > 0.5) {
        const v = Math.min(1, (f - 0.5) / 0.45);
        const keluar = [["0,6 BTC → Budi", H * 0.25, WARNA.fiat], ["0,19 BTC kembalian", H * 0.5, WARNA.kripto], ["0,01 biaya", H * 0.75, WARNA.ungu]];
        keluar.forEach(([teks, y], i) => {
          const p = cair({ x: tx.x + 40 * kk, y: tx.y }, { x: W * 0.84, y }, v);
          ctx.globalAlpha = v; kotak(ctx, p.x - 66 * kk, p.y - 15 * kk, 132 * kk, 30 * kk, 15 * kk, keluar[i][2]); tulis(ctx, teks, p.x, p.y, { ukuran: kecil, tebal: 800, warna: "#0B1B2E" }); ctx.globalAlpha = 1;
        });
      }
      tulis(ctx, "Kepingan lama habis dipakai; kepingan baru dibuat", W / 2, H * 0.94, { ukuran: u, tebal: 700, warna: WARNA.kuning });
    } else if (S.id === "akun") {
      const baris = [["Andi", 1.0, 0.39, 7, 8], ["Budi", 0.2, 0.8, 3, 3]];
      const x0 = W * 0.18, y0 = H * 0.22, lw = W * 0.64, rh = 48 * kk;
      kotak(ctx, x0, y0 - 34 * kk, lw, 34 * kk + rh * 2 + 8, 10, "#12263F", "rgba(255,255,255,.2)");
      ["Alamat", "Saldo ETH", "Nonce"].forEach((h, i) => tulis(ctx, h, x0 + lw * (0.15 + i * 0.35), y0 - 16 * kk, { ukuran: kecil, warna: WARNA.teks2, tebal: 700 }));
      baris.forEach(([n, a, b, na, nb], i) => {
        const y = y0 + rh * i + rh / 2;
        tulis(ctx, n, x0 + lw * 0.15, y, { ukuran: u, tebal: 700, warna: "#fff" });
        const v = a + (b - a) * f;
        tulis(ctx, v.toFixed(2).replace(".", ","), x0 + lw * 0.5, y, { ukuran: u, tebal: 800, warna: b < a ? "#FFB48A" : WARNA.fiat });
        tulis(ctx, String(f > 0.5 ? nb : na), x0 + lw * 0.85, y, { ukuran: u, tebal: 700, warna: na !== nb && f > 0.5 ? WARNA.kuning : "#fff" });
      });
      const p = cair({ x: x0 + lw * 0.5, y: y0 + rh / 2 }, { x: x0 + lw * 0.5, y: y0 + rh * 1.5 }, Math.min(1, f * 1.3));
      if (f < 0.95) { bulatan(ctx, p.x + 60 * kk, p.y, 7 * kk, WARNA.kuning); }
      tulis(ctx, "Andi mengirim 0,6 ETH ke Budi (biaya 0,01 ETH)", W / 2, H * 0.78, { ukuran: u, warna: WARNA.teks });
      tulis(ctx, "Saldo dikurangi dan ditambah; nonce pengirim naik satu", W / 2, H * 0.92, { ukuran: u, tebal: 700, warna: WARNA.kuning });
    } else if (S.id === "token") {
      const k0 = { x: W * 0.5, y: H * 0.46 };
      kotak(ctx, k0.x - 150 * kk, k0.y - 90 * kk, 300 * kk, 170 * kk, 12, "#12263F", WARNA.ungu);
      tulis(ctx, "Kontrak USDT", k0.x, k0.y - 70 * kk, { ukuran: u, tebal: 700, warna: "#fff" });
      tulis(ctx, "balanceOf (daftar saldo)", k0.x, k0.y - 50 * kk, { ukuran: kecil, warna: WARNA.teks2 });
      const rows = [["0xAndi…", 500, 400], ["0xBudi…", 20, 120], ["0xLain…", 9000, 9000]];
      rows.forEach(([n, a, b], i) => {
        const y = k0.y - 22 * kk + i * 30 * kk;
        tulis(ctx, n, k0.x - 100 * kk, y, { ukuran: kecil, rata: "left", warna: WARNA.teks });
        const v = Math.round(a + (b - a) * f);
        tulis(ctx, v.toLocaleString("id-ID"), k0.x + 100 * kk, y, { ukuran: kecil, tebal: 800, rata: "right", warna: b < a ? "#FFB48A" : b > a ? WARNA.fiat : WARNA.teks });
      });
      const dompetA = { x: W * 0.12, y: H * 0.46 };
      bulatan(ctx, dompetA.x, dompetA.y, 18 * kk, "#0E2238", WARNA.kripto, 2);
      tulis(ctx, "Wallet Andi", dompetA.x, dompetA.y + 32 * kk, { ukuran: kecil, warna: WARNA.teks });
      const pang = cair({ x: dompetA.x + 70 * kk, y: dompetA.y }, { x: k0.x - 150 * kk - 54 * kk, y: k0.y }, Math.min(1, f * 2));
      kotak(ctx, pang.x - 46 * kk, pang.y - 11 * kk, 92 * kk, 22 * kk, 5, WARNA.kripto); tulis(ctx, "transfer(Budi,100)", pang.x, pang.y, { ukuran: Math.max(8.5, 9.5 * k), tebal: 700, warna: "#0B1B2E", maks: 84 * kk });
      if (f > 0.7) {
        const e = cair({ x: k0.x + 150 * kk + 58 * kk, y: k0.y }, { x: Math.max(k0.x + 150 * kk + 58 * kk, W - 60 * kk), y: k0.y }, Math.min(1, (f - 0.7) / 0.3));
        kotak(ctx, e.x - 50 * kk, e.y - 12 * kk, 100 * kk, 24 * kk, 6, WARNA.kuning); tulis(ctx, "event Transfer", e.x, e.y, { ukuran: Math.max(9, 10 * k), tebal: 800, warna: "#0B1B2E", maks: 90 * kk });
      }
      tulis(ctx, "Token tidak berpindah wallet; angka di kontrak yang berubah", W / 2, H * 0.94, { ukuran: u, tebal: 700, warna: WARNA.kuning });
    } else {
      const m = MODEL_CATAT.find((x) => x.id === S.id);
      gambarSketsa(ctx, W, H, k, m.adegan, posisi(S.t, m.adegan.durasi), S.t);
    }
  }, { rasio: (w, p) => (p ? 0.5 : w < 700 ? 0.72 : 0.5), tinggiMaya: 480, figura, lebarMin: 660 });
}


// ---------------------------------------------------------------------------
// 8. Animasi: cara kerja DAO (Decentralized Autonomous Organization)

const ALUR_DAO = [
  { j: "Token tata kelola: UNI", t: "Contoh nyata: Uniswap, exchange terdesentralisasi terbesar di Ethereum, dikelola oleh DAO. Hak suaranya berupa token UNI. Pada 17 September 2020, setiap alamat yang pernah memakai Uniswap sebelum 1 September 2020 bisa mengklaim 400 UNI gratis, saat itu sekitar US$1.200. Pemegang UNI memberi suara sendiri atau mendelegasikannya kepada pihak lain.",
    jejak: "On-chain: klaim airdrop dan saldo UNI setiap alamat di kontrak token UNI.", pajak: "Token yang diterima tanpa membeli, seperti airdrop 400 UNI, merupakan tambahan kemampuan ekonomis bagi penerimanya." },
  { j: "Proposal diajukan", t: "Ilustrasi: tim Rina di Bandung ingin menerjemahkan dokumentasi Uniswap ke bahasa Indonesia. Karena mengajukan proposal on-chain butuh sedikitnya 1 juta UNI suara yang didelegasikan, Rina meminta seorang delegasi besar mengajukannya. Isi proposal berupa perintah transfer 300.000 UNI dari kas DAO ke wallet tim Rina.",
    jejak: "On-chain: transaksi pengajuan proposal di kontrak governor, berisi alamat tujuan dan jumlahnya.", pajak: "Belum ada pajak; baru rencana pengeluaran kas." },
  { j: "Pemungutan suara 7 hari", t: "Delegasi memberi suara selama sekitar tujuh hari. Di Uniswap, proposal lolos bila suara setuju lebih banyak dari suara tolak dan mencapai kuorum 40 juta UNI setuju. Bobot suara setiap delegasi sama dengan jumlah UNI yang didelegasikan kepadanya.",
    jejak: "On-chain: setiap suara tercatat beserta alamat dan bobotnya.", pajak: "Imbalan yang diterima delegasi atas jasanya merupakan penghasilan." },
  { j: "Masa tunggu 2 hari (timelock)", t: "Proposal yang lolos masuk antrean kontrak timelock. Uniswap menahan setiap eksekusi sedikitnya dua hari, sehingga anggota yang tidak setuju sempat menarik dananya dan kesalahan sempat dicegah.",
    jejak: "On-chain: antrean eksekusi di kontrak timelock.", pajak: "Tidak ada peristiwa pajak." },
  { j: "Kas DAO membayar", t: "Setelah masa tunggu, siapa pun dapat memicu eksekusi. Kas DAO mengirim 300.000 UNI ke wallet tim Rina tanpa tanda tangan direksi, bank, atau notaris. Aturannya dijalankan oleh kode.",
    jejak: "On-chain: transfer dari kas DAO ke wallet penerima, lengkap dengan txid.", pajak: "Hibah atau imbalan kerja dalam token merupakan penghasilan bagi tim Rina, walaupun pemberinya bukan badan hukum di Indonesia." },
  { j: "Tim Rina mencairkan", t: "Tim Rina mengirim sebagian UNI ke exchange lokal dan menjualnya ke rupiah untuk membayar penerjemah. Di titik inilah jejak on-chain DAO bertemu sistem keuangan yang diawasi OJK.",
    jejak: "On-chain sampai deposit ke exchange; setelah itu tercatat di pembukuan exchange.", pajak: "Penjualan lewat exchange lokal dipungut PPh final. Status DAO sendiri sebagai subjek pajak belum diatur khusus di Indonesia." },
];

export function peragaDao(figura) {
  const isi = bingkai(figura, { judul: "Cara kerja DAO: contoh Uniswap" });
  const kanvas = el("canvas", { class: "peraga-kanvas", role: "img", "aria-label": "Animasi DAO Uniswap: token UNI, proposal hibah, voting dengan kuorum 40 juta UNI, timelock 2 hari, pembayaran dari kas, dan pencairan ke rupiah" });
  const kartu = el("div", { class: "peraga-kartu-wadah", "aria-live": "polite" });
  const S = { i: 0, t: 0 };
  const tulisK = () => { const x = ALUR_DAO[S.i]; kartu.replaceChildren(kartuLangkah({ judul: `${S.i + 1}. ${x.j}`, teks: x.t, jejak: x.jejak, pajak: x.pajak })); };
  const pm = pemutar({ jumlah: ALUR_DAO.length, ubah: (i) => { S.i = i; S.t = 0; tulisK(); } });
  isi.append(el("div", { class: "peraga-badan" }, el("div", { class: "peraga-layar" }, kanvas), el("div", { class: "peraga-samping satu nft-samping" }, pm.akar, kartu)));
  pm.pasangKunci(figura);
  tulisK();
  const cair = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
  // delegasi ilustratif, bobot dalam juta UNI; setuju 18+14+12 = 44 (lewat kuorum 40), tolak 9+6 = 15
  const DELEGASI = [["Klub blockchain kampus", 18, 1], ["Dana ventura", 14, 1], ["Pengembang protokol", 9, 0], ["Komunitas pengguna", 12, 1], ["Pemegang kecil", 6, 0]];
  const SETUJU = 44, TOLAK = 15, KUORUM = 40, SKALA = 60;
  panggung(kanvas, (s, dt) => {
    const { ctx, W, H, k } = s;
    S.t += dt;
    if (pm.S.jalan && S.t > 6.5 / pm.S.cepat) pm.maju();
    ctx.clearRect(0, 0, W, H);
    const kk = Math.max(0.72, k), u = Math.max(10.5, 12.5 * k), kecil = Math.max(9.5, 10.5 * k);
    const f = kurangi() ? 1 : lembut(Math.min(1, S.t / 3));
    // kolom kiri: delegasi dan bobot suara
    const ax = W * 0.05, lebarKiri = W * 0.27;
    tulis(ctx, "Delegasi dan bobot suara", ax, H * 0.06, { ukuran: kecil, tebal: 700, rata: "left", warna: WARNA.teks, maks: lebarKiri });
    const posA = DELEGASI.map((_, i) => ({ x: ax + 12 * kk, y: H * (0.17 + i * 0.145) }));
    DELEGASI.forEach(([n, v, setuju], i) => {
      const q = posA[i];
      const pilih = S.i >= 2 ? setuju : null;
      bulatan(ctx, q.x, q.y, 9 * kk, "#12263F", pilih == null ? WARNA.garis : pilih ? WARNA.fiat : WARNA.keluar, 2);
      tulis(ctx, n, q.x + 18 * kk, q.y - 7 * kk, { ukuran: kecil, tebal: 700, rata: "left", warna: WARNA.teks, maks: lebarKiri - 20 * kk });
      const bw = (lebarKiri - 70 * kk) * (v / 18) * (S.i === 0 ? f : 1);
      kotak(ctx, q.x + 18 * kk, q.y + 4 * kk, Math.max(2, bw), 7 * kk, 3, WARNA.ungu);
      tulis(ctx, `${v} jt UNI`, q.x + 24 * kk + bw, q.y + 8 * kk, { ukuran: kecil, rata: "left", warna: WARNA.teks2 });
    });
    // tengah: governor dan kas
    const gw = Math.min(W * 0.3, 270 * kk), g = { x: W * 0.5, y: H * 0.3 }, tr = { x: W * 0.5, y: H * 0.74 };
    const gh = 134 * kk;
    kotak(ctx, g.x - gw / 2, g.y - gh / 2, gw, gh, 12, S.i >= 1 && S.i <= 3 ? "#1B3558" : "#12263F", WARNA.ungu);
    tulis(ctx, "Kontrak governor Uniswap", g.x, g.y - gh / 2 + 18 * kk, { ukuran: u, tebal: 700, warna: "#fff", maks: gw - 20 });
    if (S.i >= 1) {
      ctx.globalAlpha = S.i === 1 ? f : 1;
      tulis(ctx, "Proposal: hibah 300.000 UNI", g.x, g.y - 20 * kk, { ukuran: kecil, tebal: 700, warna: WARNA.kuning, maks: gw - 24 });
      tulis(ctx, "untuk penerjemahan dokumentasi", g.x, g.y - 5 * kk, { ukuran: kecil, warna: WARNA.teks2, maks: gw - 24 });
      ctx.globalAlpha = 1;
    } else {
      tulis(ctx, "belum ada proposal", g.x, g.y - 12 * kk, { ukuran: kecil, warna: WARNA.teks2 });
    }
    if (S.i >= 2) {
      const v = S.i === 2 ? f : 1;
      const bx = g.x - gw / 2 + 14 * kk, bw = gw - 28 * kk, by = g.y + 18 * kk;
      kotak(ctx, bx, by, bw, 8 * kk, 4, "rgba(255,255,255,.08)");
      kotak(ctx, bx, by, bw * (SETUJU / SKALA) * v, 8 * kk, 4, WARNA.fiat);
      kotak(ctx, bx + bw * (SETUJU / SKALA) * v, by, bw * (TOLAK / SKALA) * v, 8 * kk, 4, WARNA.keluar);
      const xk = bx + bw * KUORUM / SKALA;
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 1; ctx.setLineDash([2, 2]); ctx.beginPath(); ctx.moveTo(xk, by - 3 * kk); ctx.lineTo(xk, by + 11 * kk); ctx.stroke(); ctx.setLineDash([]);
      tulis(ctx, `Setuju ${Math.round(SETUJU * v)} jt · Tolak ${Math.round(TOLAK * v)} jt UNI`, g.x, by + 24 * kk, { ukuran: kecil, warna: WARNA.teks, maks: gw - 24 });
      tulis(ctx, "garis putus: kuorum 40 jt", g.x, by + 38 * kk, { ukuran: Math.max(8.5, 9.5 * k), warna: WARNA.teks2, maks: gw - 24 });
      if (S.i === 2) posA.forEach((q, i) => { const t = Math.min(1, Math.max(0, f * 1.5 - i * 0.1)); if (t > 0 && t < 1) bulatan(ctx, cair(q, g, t).x, cair(q, g, t).y, 4 * kk, DELEGASI[i][2] ? WARNA.fiat : WARNA.keluar); });
    }
    if (S.i === 3) {
      const jam = { x: g.x + gw / 2 + 46 * kk, y: g.y - 10 * kk };
      bulatan(ctx, jam.x, jam.y, 20 * kk, "#0E2238", WARNA.kuning, 2);
      const sudut = -Math.PI / 2 + f * Math.PI * 2;
      ctx.strokeStyle = WARNA.kuning; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(jam.x, jam.y); ctx.lineTo(jam.x + Math.cos(sudut) * 13 * kk, jam.y + Math.sin(sudut) * 13 * kk); ctx.stroke();
      tulis(ctx, `sisa ${Math.round(48 * (1 - f))} jam`, jam.x, jam.y + 34 * kk, { ukuran: kecil, tebal: 700, warna: WARNA.kuning });
    }
    const th = 64 * kk;
    kotak(ctx, tr.x - gw / 2, tr.y - th / 2, gw, th, 12, S.i >= 4 ? "#1B3558" : "#12263F", WARNA.kripto);
    tulis(ctx, "Kas DAO (treasury)", tr.x, tr.y - 12 * kk, { ukuran: u, tebal: 700, warna: "#fff", maks: gw - 20 });
    tulis(ctx, S.i < 4 ? "dikendalikan kontrak timelock" : `− ${Math.round(300000 * (S.i === 4 ? f : 1)).toLocaleString("id-ID")} UNI`, tr.x, tr.y + 12 * kk, { ukuran: kecil, tebal: S.i < 4 ? 600 : 800, warna: S.i < 4 ? WARNA.teks2 : WARNA.kripto, maks: gw - 20 });
    ctx.save(); ctx.setLineDash([4, 5]); ctx.strokeStyle = S.i >= 4 ? WARNA.kuning : WARNA.garis; ctx.beginPath(); ctx.moveTo(g.x, g.y + gh / 2); ctx.lineTo(tr.x, tr.y - th / 2); ctx.stroke(); ctx.restore();
    // kanan: exchange lokal dan wallet tim Rina
    const kw = Math.min(W * 0.2, 180 * kk), kx = W * 0.95 - kw / 2;
    const p = { x: kx, y: tr.y }, ex = { x: kx, y: g.y };
    bulatan(ctx, p.x, p.y - 8 * kk, 15 * kk, "#0E2238", S.i >= 4 ? WARNA.fiat : WARNA.garis, 2);
    tulis(ctx, "Wallet tim Rina", p.x, p.y + 22 * kk, { ukuran: kecil, tebal: 700, warna: WARNA.teks, maks: kw });
    kotak(ctx, ex.x - kw / 2, ex.y - 22 * kk, kw, 44 * kk, 10, S.i === 5 ? "#1B3558" : "#12263F", S.i === 5 ? WARNA.fiat : WARNA.garis);
    tulis(ctx, "Exchange lokal", ex.x, ex.y - 7 * kk, { ukuran: kecil, tebal: 700, warna: "#fff", maks: kw - 16 });
    tulis(ctx, "UNI ke rupiah", ex.x, ex.y + 9 * kk, { ukuran: kecil, warna: WARNA.teks2, maks: kw - 16 });
    const keping = (q, w) => { bulatan(ctx, q.x, q.y, 11 * kk, w); tulis(ctx, "UNI", q.x, q.y + 0.5, { ukuran: Math.max(8, 8.5 * kk), tebal: 800, warna: "#0B1B2E" }); };
    if (S.i === 4) keping(cair({ x: tr.x + gw / 2, y: tr.y }, { x: p.x - 15 * kk, y: p.y - 8 * kk }, f), WARNA.ungu);
    if (S.i === 5) {
      const t = Math.min(1, f * 1.3);
      if (t < 1) keping(cair({ x: p.x, y: p.y - 23 * kk }, { x: ex.x, y: ex.y + 22 * kk }, t), WARNA.ungu);
      if (f > 0.8) tulis(ctx, "PPh final dipungut exchange", ex.x, ex.y - 36 * kk, { ukuran: kecil, tebal: 700, warna: WARNA.kuning, maks: kw + 30 });
    }
    const ket = ["Hak suara diwakili token UNI", "Proposal berisi perintah transfer yang siap dijalankan", "Lolos: setuju 44 jt > tolak 15 jt dan lewat kuorum 40 jt", "Dua hari untuk keberatan dan keluar", "Kode membayar, tanpa direksi atau bank", "Jejak on-chain bertemu sistem keuangan"][S.i];
    tulis(ctx, ket, W / 2, H * 0.955, { ukuran: u, tebal: 700, warna: WARNA.kuning, maks: W * 0.9 });
  }, { rasio: (w, p) => (p ? 0.5 : w < 700 ? 0.7 : 0.56), tinggiMaya: 520, figura, lebarMin: 640 });
}
