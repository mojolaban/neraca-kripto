// Panduan dasar: pengertian dan salah kaprah, alur transaksi tercatat, glosarium yang bisa disaring,
// dan ekosistem pasar aset kripto Indonesia dibandingkan dengan pasar saham.
import { el } from "./umum.js";
import { ikon } from "./antarmuka.js";
import { bingkai, panggung, pemutar, kartuLangkah, WARNA, kotak, tulis, bulatan, partikel, lembut } from "./peraga-mesin.js";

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
  { id: "nasabah", kripto: { n: "Nasabah (20,19 juta per Desember 2025)", s: "Membeli, menjual, menyetor, dan menarik aset kripto" }, saham: { n: "Investor", s: "Membeli dan menjual saham lewat broker" }, t: "Pemilik akhir aset. Di kripto, nasabah juga bisa menarik asetnya ke wallet pribadi atau ke exchange luar negeri, sesuatu yang tidak mungkin dilakukan dengan saham di KSEI. Celah inilah yang diukur situs ini." },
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

const ALUR_SRO = [
  { j: "Setor rupiah", aktif: ["nasabah", "pjp", "bpdk", "kliring"],
    t: "Nasabah mentransfer rupiah lewat virtual account dari penyedia jasa pembayaran. Seluruh dana konsumen (100%) wajib masuk ke rekening terpisah yang ditempatkan di lembaga kliring, di bank penyimpan dana konsumen, bukan ke kas pedagang. Dana itu tetap milik nasabah.",
    jejak: "Off-chain: mutasi rekening bank dan catatan saldo di aplikasi pedagang.", pajak: "Belum ada objek pajak; baru perpindahan dana." },
  { j: "Order dicocokkan: maker dan taker", aktif: ["nasabah", "pedagang"],
    t: "Order book berisi order yang sudah menunggu dengan harga tertentu. Pemasangnya disebut maker karena menambah likuiditas. Nasabah yang menekan \"beli sekarang\" disebut taker: ordernya langsung mengambil order jual termurah yang tersedia. Market maker adalah pihak, sering perusahaan khusus, yang terus memasang order beli dan jual agar pasar tidak sepi. Pencocokan ini hanya mengubah database pedagang, belum ada transaksi blockchain.",
    jejak: "Off-chain: database order book pedagang.", pajak: "Pedagang memungut PPh Pasal 22 final atas penjualan aset kripto; tarifnya dibahas di halaman Potensi pajak." },
  { j: "Dilaporkan ke bursa", aktif: ["pedagang", "bursa"],
    t: "Setiap transaksi dilaporkan ke bursa tempat pedagang menjadi anggota, yaitu CFX atau ICEX. Bursa menetapkan daftar aset yang boleh diperdagangkan dan memantau kewajaran harga serta volume.",
    jejak: "Off-chain: laporan transaksi pedagang ke bursa.", pajak: "Tidak ada pungutan tambahan di tahap ini." },
  { j: "Kliring dan penyelesaian", aktif: ["kliring", "bpdk", "kustodian", "pedagang"],
    t: "Lembaga kliring (KKI atau Pranata Karya Solusi) menjamin transaksi selesai: rupiah pembeli berpindah ke penjual di rekening terpisah, dan hak atas aset kripto berpindah ke pembeli. Kliring, kustodian, dan bursa mencocokkan catatan mereka secara berkala.",
    jejak: "Off-chain: pembukuan kliring dan rekonsiliasi antarlembaga.", pajak: "Bukti potong PPh disusun dari catatan pedagang, bukan dari blockchain." },
  { j: "Aset disimpan: 70% di kustodian", aktif: ["kustodian", "hot", "dingin", "cold"],
    t: "Koin yang sebenarnya ada di blockchain, di wallet gabungan milik pedagang dan kustodian. Sedikitnya 70% aset kripto konsumen wajib disimpan kustodian (ICC atau Arganis). Pedagang boleh memegang paling banyak 30%. Dari bagian pedagang itu, paling banyak 30% boleh online di hot wallet dan sisanya (sedikitnya 70%) harus offline di cold wallet. Jadi hot wallet paling banyak memegang 30% × 30% = 9% dari seluruh aset konsumen. Batas ini berlaku untuk saldo simpanan, bukan per transaksi.",
    jejak: "On-chain: transfer gabungan antara hot wallet, cold wallet pedagang, dan wallet kustodian.", pajak: "Transfer internal ini bukan transaksi jual-beli." },
  { j: "Ditarik ke luar", aktif: ["nasabah", "hot", "pribadi", "luar"],
    t: "Ketika nasabah menarik asetnya, pedagang mengirim koin dari hot wallet ke alamat tujuan. Barulah di sini nasabah memegang private key sendiri. Tujuannya bisa wallet pribadi atau exchange luar negeri.",
    jejak: "On-chain: transfer keluar dari wallet pedagang. Inilah arus yang diukur situs ini.", pajak: "Penarikan bukan penjualan, tetapi aset yang keluar tidak lagi terpantau pemungut PPh dalam negeri." },
];

export function peragaAlurSro(figura) {
  const isi = bingkai(figura, { judul: "Perjalanan rupiah dan aset kripto" });
  const kanvas = el("canvas", { class: "peraga-kanvas", role: "img", "aria-label": "Animasi alur setor rupiah, beli, kliring, kustodian, dan tarik aset kripto" });
  const kartu = el("div", { class: "peraga-kartu-wadah", "aria-live": "polite" });
  const S = { i: 0, t: 0 };
  const tulisK = () => { const x = ALUR_SRO[S.i]; kartu.replaceChildren(kartuLangkah({ judul: `${S.i + 1}. ${x.j}`, teks: x.t, jejak: x.jejak, pajak: x.pajak })); };
  const pm = pemutar({ jumlah: ALUR_SRO.length, ubah: (i) => { S.i = i; S.t = 0; tulisK(); } });
  isi.append(el("div", { class: "peraga-badan" }, el("div", { class: "peraga-layar" }, kanvas), el("div", { class: "peraga-samping satu nft-samping" }, pm.akar, kartu)));
  pm.pasangKunci(figura);
  tulisK();
  const cair = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
  const sepanjang = (titik, t) => { const n = titik.length - 1, u = Math.min(0.9999, Math.max(0, t)) * n, i = Math.floor(u); return cair(titik[i], titik[i + 1], lembut(u - i)); };
  panggung(kanvas, (s, dt) => {
    const { ctx, W, H, k } = s;
    S.t += dt;
    if (pm.S.jalan && S.t > 6.8 / pm.S.cepat) pm.maju();
    ctx.clearRect(0, 0, W, H);
    const f = Math.min(1, S.t / 3.2), kk = Math.max(0.72, k), u = Math.max(10.5, 12.5 * k);
    const aktif = new Set(ALUR_SRO[S.i].aktif);
    // dua zona
    const yBatas = H * 0.74;
    kotak(ctx, 6, 6, W - 12, yBatas - 12, 14, "rgba(255,255,255,.025)", "rgba(255,255,255,.08)");
    kotak(ctx, 6, yBatas + 4, W - 12, H - yBatas - 10, 14, "rgba(76,155,255,.08)", "rgba(76,155,255,.35)");
    tulis(ctx, "Pembukuan internal (off-chain): tidak terlihat publik", 20, 22, { ukuran: Math.max(10, 11 * k), rata: "left", warna: "rgba(220,230,242,.55)" });
    tulis(ctx, "Blockchain (on-chain): terlihat publik", 20, yBatas + 20, { ukuran: Math.max(10, 11 * k), rata: "left", warna: WARNA.kripto });
    const P = {
      nasabah: { x: W * 0.08, y: H * 0.36 }, pjp: { x: W * 0.19, y: H * 0.6 }, bpdk: { x: W * 0.42, y: H * 0.6 },
      pedagang: { x: W * 0.4, y: H * 0.28 }, bursa: { x: W * 0.73, y: H * 0.17 }, kliring: { x: W * 0.73, y: H * 0.42 }, kustodian: { x: W * 0.73, y: H * 0.63 },
      hot: { x: W * 0.33, y: H * 0.88 }, dingin: { x: W * 0.52, y: H * 0.88 }, cold: { x: W * 0.73, y: H * 0.88 }, pribadi: { x: W * 0.1, y: H * 0.88 }, luar: { x: W * 0.9, y: H * 0.88 },
    };
    const redup = (id) => (aktif.has(id) ? 1 : 0.5);
    const simpul = (id, w, h, judul, sub, warna) => {
      const p = P[id]; ctx.globalAlpha = redup(id);
      kotak(ctx, p.x - w / 2, p.y - h / 2, w, h, 10, aktif.has(id) ? "#1B3558" : "#12263F", warna);
      tulis(ctx, judul, p.x, p.y - (sub ? 8 * kk : 0), { ukuran: u, tebal: 700, warna: "#fff" });
      if (sub) tulis(ctx, sub, p.x, p.y + 10 * kk, { ukuran: Math.max(9.5, 10.5 * k), warna: WARNA.teks2 });
      ctx.globalAlpha = 1;
    };
    const dompet = (id, judul, warna) => {
      const p = P[id]; ctx.globalAlpha = redup(id);
      bulatan(ctx, p.x, p.y - 4 * kk, 13 * kk, "#0E2238", warna, 2);
      tulis(ctx, judul, p.x, p.y + 18 * kk, { ukuran: Math.max(9.5, 10.5 * k), warna: WARNA.teks });
      ctx.globalAlpha = 1;
    };
    const garis = (a, b, warna = WARNA.garis, putus = false) => { ctx.save(); if (putus) ctx.setLineDash([4, 5]); ctx.strokeStyle = warna; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.restore(); };
    const keping = (q, teks, warna) => { bulatan(ctx, q.x, q.y, 11 * kk, warna); tulis(ctx, teks, q.x, q.y + 0.5, { ukuran: Math.max(9, 10 * kk), tebal: 800, warna: "#0B1B2E" }); };
    const kunci = (x, y, warna = WARNA.kuning) => { bulatan(ctx, x, y, 4.5 * kk, null, warna, 2); ctx.strokeStyle = warna; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + 4.5 * kk, y); ctx.lineTo(x + 13 * kk, y); ctx.moveTo(x + 10 * kk, y); ctx.lineTo(x + 10 * kk, y + 4 * kk); ctx.stroke(); };
    // garis hubung
    garis(P.nasabah, P.pedagang); garis(P.nasabah, P.pjp); garis(P.pjp, P.bpdk); garis(P.pedagang, P.bursa); garis(P.pedagang, P.kliring); garis(P.kliring, P.bpdk, "rgba(47,196,174,.45)", true); garis(P.kliring, P.kustodian);
    garis(P.pedagang, P.hot, "rgba(76,155,255,.35)", true); garis(P.kustodian, P.cold, "rgba(76,155,255,.35)", true);
    // simpul
    const bw = 178 * kk, bh = 46 * kk;
    ctx.globalAlpha = redup("nasabah"); bulatan(ctx, P.nasabah.x, P.nasabah.y - 10 * kk, 9 * kk, WARNA.teks); kotak(ctx, P.nasabah.x - 13 * kk, P.nasabah.y + 2 * kk, 26 * kk, 16 * kk, 8, WARNA.teks); tulis(ctx, "Nasabah", P.nasabah.x, P.nasabah.y + 32 * kk, { ukuran: u, tebal: 700, warna: "#fff" }); ctx.globalAlpha = 1;
    simpul("pjp", 140 * kk, bh, "Jasa pembayaran", "virtual account", WARNA.fiat);
    simpul("bpdk", bw, bh, "Bank penyimpan dana", "rekening terpisah kliring", WARNA.fiat);
    simpul("pedagang", 200 * kk, 54 * kk, "Pedagang (PAKD)", "aplikasi dan order book", WARNA.ungu);
    simpul("bursa", bw, bh, "Bursa CFX / ICEX", "daftar aset, pemantauan", WARNA.kuning);
    simpul("kliring", bw, bh, "Lembaga kliring", "KKI / Pranata, 100% dana", WARNA.fiat);
    simpul("kustodian", bw, bh, "Kustodian", "ICC / Arganis, ≥70% aset", WARNA.kripto);
    dompet("hot", "Hot wallet pedagang", WARNA.ungu); dompet("dingin", "Cold wallet pedagang", WARNA.ungu); dompet("cold", "Cold wallet kustodian", WARNA.kripto);
    dompet("pribadi", "Wallet pribadi", WARNA.keluar); dompet("luar", "Exchange luar negeri", WARNA.keluar);
    tulis(ctx, "OJK mengawasi semua pelaku di area ini", W - 20, 22, { ukuran: Math.max(10, 11 * k), rata: "right", warna: "rgba(220,230,242,.55)" });
    // gerak per langkah
    const ket = (teks, warna = WARNA.kuning) => tulis(ctx, teks, W / 2, yBatas - 14 * kk, { ukuran: u, tebal: 700, warna });
    if (S.i === 0) {
      keping(sepanjang([P.nasabah, P.pjp, P.bpdk], f), "Rp", WARNA.fiat);
      if (f >= 1) ket("Dana nasabah terpisah dari kas pedagang", WARNA.fiat);
    } else if (S.i === 1) {
      // order book kecil di samping pedagang: order jual (maker) menunggu, order beli (taker) datang
      const rw = 120 * kk, rh = 14 * kk, ox = Math.max(P.nasabah.x + 30 * kk, P.pedagang.x - 100 * kk - rw - 30 * kk), oy = H * 0.1 + 20 * kk;
      kotak(ctx, ox - 6, oy - 20 * kk, rw + 12, rh * 6 + 36 * kk, 8, "#0E2238", "rgba(255,255,255,.18)");
      tulis(ctx, "Order book pedagang", ox + rw / 2, oy - 10 * kk, { ukuran: Math.max(9.5, 10.5 * k), tebal: 700, warna: WARNA.teks });
      const jual = [["1.015", 0.4], ["1.010", 0.7], ["1.005", 1]], beli = [["1.000", 0.8], ["995", 0.5]];
      const ambil = Math.min(1, Math.max(0, (f - 0.45) / 0.4));
      jual.forEach(([h, w], i) => {
        const y = oy + i * rh, hilang = i === 2 ? ambil : 0;
        ctx.globalAlpha = 1 - hilang * 0.85;
        kotak(ctx, ox + rw * (1 - w * 0.6), y + 1, rw * w * 0.6, rh - 2, 3, "rgba(228,106,46,.35)");
        tulis(ctx, `jual ${h}`, ox + 4, y + rh / 2, { ukuran: Math.max(9, 9.5 * k), rata: "left", warna: "#FFB48A" });
        ctx.globalAlpha = 1;
      });
      beli.forEach(([h, w], i) => {
        const y = oy + (i + 3.4) * rh;
        kotak(ctx, ox + rw * (1 - w * 0.6), y + 1, rw * w * 0.6, rh - 2, 3, "rgba(47,196,174,.3)");
        tulis(ctx, `beli ${h}`, ox + 4, y + rh / 2, { ukuran: Math.max(9, 9.5 * k), rata: "left", warna: WARNA.fiat });
      });
      tulis(ctx, "order menunggu = maker", ox + rw / 2, oy + rh * 6 + 4 * kk, { ukuran: Math.max(9, 9.5 * k), warna: WARNA.teks2 });
      const a = sepanjang([P.nasabah, { x: ox + rw + 50 * kk, y: oy + rh * 4 }, { x: ox - 44 * kk, y: oy + rh * 2.5 }], Math.min(1, f * 1.8));
      kotak(ctx, a.x - 30 * kk, a.y - 9 * kk, 60 * kk, 18 * kk, 5, WARNA.fiat); tulis(ctx, "BELI (taker)", a.x, a.y, { ukuran: Math.max(8.5, 9 * kk), tebal: 800, warna: "#0B1B2E" });
      if (f > 0.85) ket("Taker mengambil order maker termurah. Blockchain belum tersentuh.");
    } else if (S.i === 2) {
      const q = cair(P.pedagang, P.bursa, f);
      kotak(ctx, q.x - 10 * kk, q.y - 13 * kk, 20 * kk, 26 * kk, 3, WARNA.teks); for (let i = 0; i < 3; i++) kotak(ctx, q.x - 6 * kk, q.y - 7 * kk + i * 6 * kk, 12 * kk, 2, 1, "#0B1B2E");
      if (f >= 1) ket("Bursa menerima laporan transaksi dari semua pedagang");
    } else if (S.i === 3) {
      const g = (f * 2) % 1;
      keping(cair({ x: P.bpdk.x - 50 * kk, y: P.bpdk.y + 34 * kk }, { x: P.bpdk.x + 50 * kk, y: P.bpdk.y + 34 * kk }, Math.min(1, f * 1.3)), "Rp", WARNA.fiat);
      tulis(ctx, "pembeli → penjual", P.bpdk.x, P.bpdk.y + 54 * kk, { ukuran: Math.max(9.5, 10 * k), warna: WARNA.teks2 });
      for (const [a, b] of [[P.kliring, P.bpdk], [P.kliring, P.kustodian], [P.kliring, P.pedagang]]) partikel(ctx, cair(a, b, g), WARNA.fiat, 0.9, 2.6);
      if (f >= 1) ket("Hak atas koin berpindah lewat catatan, bukan lewat blockchain", WARNA.fiat);
    } else if (S.i === 4) {
      for (let i = 0; i < 4; i++) { const t = Math.min(1, Math.max(0, f * 1.4 - i * 0.12)); if (t > 0 && t < 1) keping(cair(P.hot, i % 2 ? P.dingin : P.cold, t), "₿", WARNA.kuning); }
      kunci(P.cold.x + 18 * kk, P.cold.y - 18 * kk); kunci(P.dingin.x + 18 * kk, P.dingin.y - 18 * kk); kunci(P.hot.x + 18 * kk, P.hot.y - 18 * kk);
      // batang porsi simpanan
      const bx = W * 0.13, by = H * 0.4, bwid = W * 0.44, bhgt = 16 * kk, u2 = lembut(Math.min(1, f * 1.2));
      const bagian = [[0.7, WARNA.kripto], [0.21, WARNA.ungu], [0.09, WARNA.keluar]];
      let x0 = bx;
      kotak(ctx, bx - 10, by - 6 * kk, bwid + 20, bhgt + 52 * kk, 10, "#0E2238", "rgba(255,255,255,.16)");
      x0 = bx;
      for (const [p, w] of bagian) {
        const lw = bwid * p * u2;
        kotak(ctx, x0, by + 18 * kk, Math.max(0, lw - 2), bhgt, 4, w);
        x0 += lw;
      }
      [[0, "Kustodian, minimal 70%"], [0.47, "Cold wallet pedagang"], [0.8, "Hot wallet, maks. 9%"]].forEach(([px, n], i) => {
        ctx.globalAlpha = Math.max(0, (u2 - 0.6) / 0.4);
        bulatan(ctx, bx + bwid * px + 4, by + 18 * kk + bhgt + 12 * kk, 4, bagian[i][1]);
        tulis(ctx, n, bx + bwid * px + 12, by + 18 * kk + bhgt + 12 * kk, { ukuran: Math.max(9, 9.5 * k), warna: WARNA.teks, rata: "left" });
        ctx.globalAlpha = 1;
      });
      tulis(ctx, "Batas simpanan bila pedagang memakai jatah 30%", bx, by + 8 * kk, { ukuran: Math.max(9.5, 10.5 * k), tebal: 700, warna: WARNA.teks, rata: "left" });
      if (f >= 1) ket("Satu transfer gabungan mewakili aset banyak nasabah", WARNA.kripto);
    } else if (S.i === 5) {
      keping(sepanjang([P.hot, { x: (P.hot.x + P.pribadi.x) / 2, y: P.hot.y - 26 * kk }, P.pribadi], f), "₿", WARNA.kuning);
      ctx.globalAlpha = 0.8; keping(sepanjang([P.hot, { x: (P.hot.x + P.luar.x) / 2, y: P.hot.y - 30 * kk }, P.luar], Math.max(0, f * 1.15 - 0.15)), "₿", WARNA.kuning); ctx.globalAlpha = 1;
      if (f >= 1) { kunci(P.pribadi.x + 18 * kk, P.pribadi.y - 18 * kk, WARNA.keluar); ket("Arus keluar inilah yang diukur situs ini", WARNA.keluar); }
    }
  }, { rasio: (w, p) => (p ? 0.5 : w < 700 ? 0.7 : 0.56), tinggiMaya: 520, figura, lebarMin: 640 });
}

// ---------------------------------------------------------------------------
// 7. Animasi: cara saldo dicatat (UTXO, akun, kontrak token, buku internal exchange)

const MODEL_CATAT = [
  { id: "utxo", n: "UTXO (Bitcoin)", t: "Tidak ada saldo per alamat. Yang ada adalah kepingan koin yang belum dibelanjakan, disebut UTXO (Unspent Transaction Output). Untuk membayar, kepingan lama dihabiskan seluruhnya sebagai input, lalu dibuat kepingan baru sebagai output: untuk penerima, kembalian untuk pengirim, dan sisanya menjadi biaya untuk penambang.",
    analisis: "Satu transaksi bisa punya banyak pengirim dan penerima, jadi tidak ada pasangan tunggal. Input yang dibelanjakan bersama hampir pasti dikuasai pemilik yang sama; heuristik inilah yang dipakai situs ini untuk menemukan wallet exchange lain." },
  { id: "akun", n: "Akun (Ethereum, TRON)", t: "Setiap alamat punya saldo seperti rekening. Transaksi mengurangi saldo pengirim, menambah saldo penerima, dan menaikkan nomor urut (nonce) pengirim supaya transaksi yang sama tidak bisa diulang.",
    analisis: "Pengirim dan penerima selalu jelas, tetapi orang mudah membuat banyak alamat. Exchange membuat deposit address untuk tiap nasabah lalu menyapu saldonya ke hot wallet." },
  { id: "token", n: "Saldo token di kontrak", t: "Token seperti USDT tidak benar-benar berada di wallet. Saldonya adalah catatan di dalam smart contract token: daftar alamat dan jumlahnya. Transfer berarti memanggil kontrak untuk memindahkan angka dari satu baris ke baris lain, lalu kontrak menyiarkan peristiwa Transfer.",
    analisis: "Explorer dan situs ini membaca peristiwa Transfer itu. Penerbit bisa membekukan alamat atau mencetak token baru, karena kontraknya memberi wewenang itu." },
  { id: "internal", n: "Buku internal exchange", t: "Di dalam exchange, saldo nasabah hanyalah baris di database perusahaan. Jual-beli, konversi, dan pemindahan antarnasabah cukup mengubah baris itu. Koin sebenarnya tetap diam di wallet gabungan exchange.",
    analisis: "Tidak ada jejak on-chain sama sekali. Karena itu nilai transaksi exchange jauh lebih besar daripada arus on-chain, dan datanya hanya bisa diperoleh dari exchange atau regulator." },
];

export function peragaPencatatan(figura) {
  const isi = bingkai(figura, { judul: "Empat cara saldo dicatat" });
  const pilih = el("div", { class: "peraga-pilih", role: "tablist" });
  const kanvas = el("canvas", { class: "peraga-kanvas", role: "img", "aria-label": "Animasi perbandingan model UTXO, akun, kontrak token, dan buku internal exchange" });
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
      const pang = cair({ x: dompetA.x + 20 * kk, y: dompetA.y }, { x: k0.x - 150 * kk, y: k0.y }, Math.min(1, f * 2));
      kotak(ctx, pang.x - 46 * kk, pang.y - 11 * kk, 92 * kk, 22 * kk, 5, WARNA.kripto); tulis(ctx, "transfer(Budi,100)", pang.x, pang.y, { ukuran: Math.max(8.5, 9.5 * k), tebal: 700, warna: "#0B1B2E" });
      if (f > 0.7) {
        const e = cair({ x: k0.x + 150 * kk, y: k0.y }, { x: W * 0.88, y: k0.y }, Math.min(1, (f - 0.7) / 0.3));
        kotak(ctx, e.x - 50 * kk, e.y - 12 * kk, 100 * kk, 24 * kk, 6, WARNA.kuning); tulis(ctx, "event Transfer", e.x, e.y, { ukuran: Math.max(9, 10 * k), tebal: 800, warna: "#0B1B2E" });
      }
      tulis(ctx, "Token tidak berpindah wallet; angka di kontrak yang berubah", W / 2, H * 0.94, { ukuran: u, tebal: 700, warna: WARNA.kuning });
    } else {
      const db = { x: W * 0.32, y: H * 0.42 }, ch = { x: W * 0.78, y: H * 0.42 };
      kotak(ctx, db.x - 140 * kk, db.y - 80 * kk, 280 * kk, 160 * kk, 12, "#12263F", "rgba(255,255,255,.25)");
      tulis(ctx, "Database exchange", db.x, db.y - 60 * kk, { ukuran: u, tebal: 700, warna: "#fff" });
      const rows = [["Nasabah A", "Rp 10 jt", "0,05 BTC"], ["Nasabah B", "0,05 BTC", "Rp 10 jt"]];
      rows.forEach(([n, a, b], i) => {
        const y = db.y - 24 * kk + i * 40 * kk;
        tulis(ctx, n, db.x - 110 * kk, y, { ukuran: kecil, rata: "left", warna: WARNA.teks });
        ctx.globalAlpha = 1 - f; tulis(ctx, a, db.x + 110 * kk, y, { ukuran: kecil, tebal: 800, rata: "right", warna: WARNA.teks2 });
        ctx.globalAlpha = f; tulis(ctx, b, db.x + 110 * kk, y, { ukuran: kecil, tebal: 800, rata: "right", warna: WARNA.fiat }); ctx.globalAlpha = 1;
      });
      kotak(ctx, ch.x - 95 * kk, ch.y - 80 * kk, 190 * kk, 160 * kk, 12, "rgba(76,155,255,.08)", "rgba(76,155,255,.45)");
      tulis(ctx, "Blockchain", ch.x, ch.y - 60 * kk, { ukuran: u, tebal: 700, warna: WARNA.kripto });
      bulatan(ctx, ch.x, ch.y, 20 * kk, "#0E2238", WARNA.ungu, 2);
      tulis(ctx, "Wallet gabungan", ch.x, ch.y + 34 * kk, { ukuran: kecil, warna: WARNA.teks });
      tulis(ctx, "saldo tetap", ch.x, ch.y + 52 * kk, { ukuran: kecil, tebal: 700, warna: WARNA.teks2 });
      tulis(ctx, "Jual-beli antarnasabah cukup mengubah baris database", W / 2, H * 0.92, { ukuran: u, tebal: 700, warna: WARNA.kuning });
    }
  }, { rasio: (w, p) => (p ? 0.5 : w < 700 ? 0.68 : 0.42), tinggiMaya: 420, figura, lebarMin: 640 });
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
