// Panduan dasar: pengertian dan salah kaprah, alur transaksi tercatat, glosarium yang bisa disaring,
// dan ekosistem pasar aset kripto Indonesia dibandingkan dengan pasar saham.
import { el } from "./umum.js";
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
  { m: "Bitcoin sama dengan kripto.", f: "Bitcoin adalah satu aset kripto sekaligus nama jaringannya. Kripto adalah istilah payung untuk ribuan aset di banyak jaringan, seperti ETH di Ethereum atau USDT yang berjalan di Ethereum dan TRON." },
  { m: "Blockchain sama dengan Bitcoin.", f: "Blockchain adalah cara mencatat; Bitcoin hanya salah satu penggunanya. Ethereum, TRON, dan Arbitrum punya blockchain sendiri, dan ada pula blockchain privat milik perusahaan yang tidak punya koin sama sekali." },
  { m: "Blockchain hanyalah database biasa.", f: "Sebagian benar. Blockchain memang sejenis database, tetapi hanya bisa ditambah, disalin di ribuan komputer, dan isinya disepakati lewat konsensus tanpa pengelola pusat. Di sisi lain, blockchain sendirian tidak bisa dipakai: ia butuh node, jaringan, API, aplikasi wallet, dan situs web di atasnya." },
  { m: "Kripto anonim dan tidak bisa dilacak.", f: "Kripto bersifat pseudonim. Setiap transfer tercatat terbuka dan permanen; yang tidak tercatat hanya nama pemiliknya. Begitu sebuah alamat terhubung ke akun exchange yang menerapkan KYC, jejaknya bisa ditelusuri mundur dan maju." },
  { m: "Blockchain tidak bisa diretas.", f: "Catatan di blockchain besar memang sangat sulit diubah. Tetapi yang sering diretas adalah bagian di sekitarnya: exchange, jembatan antarjaringan, wallet, dan smart contract. Indodax kehilangan sekitar US$22 juta dari hot wallet-nya pada September 2024." },
  { m: "Membeli kripto di exchange berarti bertransaksi di blockchain.", f: "Saat membeli di exchange, yang berubah hanyalah baris di database pedagang. Koinnya memang ada di blockchain, tetapi di wallet gabungan milik pedagang dan kustodian. Blockchain baru tersentuh saat aset disetor, dipindah ke kustodian, atau ditarik. Karena itu nilai transaksi OJK jauh lebih besar daripada arus on-chain yang diukur situs ini." },
  { m: "Nasabah exchange memegang private key asetnya.", f: "Di exchange berizin, private key dipegang pedagang dan kustodian; nasabah hanya memegang akses akun (kata sandi dan verifikasi). Nasabah baru memegang private key sendiri setelah menarik asetnya ke wallet non-custodial. Prinsip 'not your keys, not your coins' berlaku di sini." },
  { m: "Kripto ilegal di Indonesia.", f: "Kripto legal dimiliki dan diperdagangkan sebagai aset keuangan digital lewat pedagang berizin OJK. Yang dilarang adalah memakainya sebagai alat pembayaran, karena rupiah satu-satunya alat pembayaran yang sah." },
  { m: "Stablecoin sama dengan rupiah digital.", f: "Stablecoin seperti USDT diterbitkan perusahaan swasta dan dijamin cadangan milik penerbit. Rupiah digital (Proyek Garuda) adalah rencana mata uang digital bank sentral yang diterbitkan Bank Indonesia." },
  { m: "Koin dan token itu sama.", f: "Koin adalah aset asli sebuah jaringan, seperti BTC, ETH, dan TRX, yang dipakai membayar biaya jaringan. Token dibuat di atas jaringan lain lewat smart contract, seperti USDT di TRON." },
  { m: "Membeli NFT berarti memiliki gambarnya.", f: "NFT adalah catatan kepemilikan sebuah token ID di kontrak. Berkas gambarnya biasanya disimpan di luar blockchain, dan hak ciptanya tidak otomatis ikut berpindah." },
  { m: "Harga kripto ditentukan oleh blockchain.", f: "Blockchain tidak mengenal harga rupiah. Harga terbentuk di exchange saat pembeli dan penjual bertemu, lalu dikutip oleh penyedia data harga." },
  { m: "Kalau tidak ditarik ke rupiah, tidak ada pajak.", f: "Penjualan aset kripto, termasuk penukaran ke aset kripto lain, sudah menjadi objek pajak. Imbalan menambang, staking, dan airdrop juga merupakan penghasilan, dan kepemilikannya wajib dilaporkan sebagai harta di SPT." },
];

export function mitosFakta(wadah) {
  const kisi = el("ul", { class: "kisi-mitos" }, ...MITOS.map((x, i) => {
    const kartu = el("button", { type: "button", class: "kartu-mitos", "aria-pressed": "false", style: `--i:${i}` },
      el("span", { class: "muka depan" }, el("small", {}, "Anggapan"), el("b", {}, x.m), el("em", {}, "Ketuk untuk melihat faktanya")),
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
  { n: "Ditandatangani", ikon: "✍", t: "Pemilik wallet menyusun transfer lalu menandatanganinya dengan private key. Tanda tangan ini membuktikan bahwa perintahnya sah tanpa membuka kuncinya.", dlihat: "Belum ada apa pun di jaringan." },
  { n: "Disebarkan", ikon: "📡", t: "Transaksi dikirim ke satu node, lalu diteruskan dari node ke node sampai menyebar ke seluruh jaringan dalam hitungan detik.", dlihat: "Transaksi muncul sebagai 'pending' di explorer." },
  { n: "Mengantre", ikon: "⏳", t: "Transaksi menunggu di ruang antre (mempool) bersama ribuan transaksi lain. Penambang atau validator mendahulukan yang membayar biaya lebih tinggi.", dlihat: "Biaya yang ditawarkan terlihat publik." },
  { n: "Masuk blok", ikon: "📦", t: "Penambang atau validator memilih transaksi, menyusunnya ke dalam blok baru, dan menambahkannya ke rantai sesuai aturan konsensus.", dlihat: "Transaksi mendapat nomor blok dan waktu." },
  { n: "Dikonfirmasi", ikon: "🔒", t: "Setiap blok baru di atasnya menambah satu konfirmasi. Makin banyak konfirmasi, makin mustahil transaksi dibatalkan. Exchange biasanya menunggu beberapa konfirmasi sebelum saldo bisa dipakai.", dlihat: "Jumlah konfirmasi bertambah seiring waktu." },
  { n: "Bisa diperiksa", ikon: "🔎", t: "Siapa pun dapat mencari transaksi itu di block explorer lewat hash transaksinya (txid): pengirim, penerima, jumlah, biaya, dan waktunya.", dlihat: "Txid inilah kunci untuk mencocokkan data exchange, bank, dan blockchain." },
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
  TAHAP_TX.forEach((x, i) => jalur.append(el("li", {}, el("button", { type: "button", onclick: () => pilih(i, true) }, el("span", { class: "ikon-tx", "aria-hidden": "true" }, x.ikon), el("b", {}, x.n)))));
  const gambarTombol = () => { tombol.textContent = S.jalan ? "Jeda" : "Putar"; };
  tombol.addEventListener("click", () => { S.jalan = !S.jalan; gambarTombol(); });
  wadah.replaceChildren(el("div", { class: "rel-tx" }, jalur, paket), el("div", { class: "bawah-tx" }, ket, tombol));
  gambarTombol(); pilih(0);
  setInterval(() => { if (S.jalan && !document.hidden) pilih((S.i + 1) % TAHAP_TX.length); }, 3600);
}

// ---------------------------------------------------------------------------
// 4. Glosarium yang bisa disaring

const KELOMPOK_KONSEP = {
  "Dasar": ["Alamat", "Wallet", "Private key dan seed phrase", "On-chain dan off-chain", "Block explorer"],
  "Pelaku": ["Exchange terpusat (CEX)", "Exchange terdesentralisasi (DEX)", "KYC dan travel rule"],
  "Aset": ["Token dan smart contract", "Stablecoin", "NFT"],
  "Jaringan": ["Gas fee", "Mining dan staking", "DeFi", "Bridge"],
  "Risiko": ["Mixer"],
};

export function glosarium(ul) {
  const kartu = [...ul.querySelectorAll("li")];
  const kel = (nama) => Object.entries(KELOMPOK_KONSEP).find(([, d]) => d.includes(nama))?.[0] || "Dasar";
  kartu.forEach((li) => { const n = li.querySelector("b")?.textContent.trim() || ""; li.dataset.k = kel(n); li.prepend(el("span", { class: "label-konsep", "data-k": li.dataset.k }, li.dataset.k)); });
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
  { id: "bursa", kripto: { n: "Bursa: PT Central Finansial X (CFX)", s: "Menetapkan daftar aset yang boleh diperdagangkan dan menerima laporan transaksi pedagang" }, saham: { n: "Bursa Efek Indonesia (BEI)", s: "Mempertemukan order beli dan jual saham" }, t: "Pengelola pasar. Di pasar saham, order bertemu di bursa. Di pasar kripto, order umumnya bertemu di order book masing-masing pedagang, lalu dilaporkan ke bursa." },
  { id: "kliring", kripto: { n: "Kliring: PT Kliring Komoditi Indonesia (KKI)", s: "Menjamin dan menyelesaikan transaksi perdagangan aset keuangan digital" }, saham: { n: "KPEI", s: "Kliring dan penjaminan penyelesaian transaksi bursa" }, t: "Lembaga yang memastikan setiap transaksi benar-benar terselesaikan: aset dan dana berpindah sesuai kesepakatan." },
  { id: "kustodian", kripto: { n: "Kustodian: PT Kustodian Koin Indonesia (ICC) dan PT Tennet Depository Indonesia", s: "Menyimpan aset kripto nasabah yang dititipkan pedagang" }, saham: { n: "KSEI", s: "Penyimpanan dan penyelesaian efek secara elektronik" }, t: "Tempat penyimpanan aset yang terpisah dari pedagang, supaya aset nasabah tidak tercampur dengan aset perusahaan. Wallet kustodian inilah yang perlu diberi label agar arusnya terbaca sebagai arus exchange lokal." },
  { id: "pedagang", kripto: { n: "Pedagang: PAKD dan calon PAKD", s: "Indodax, Tokocrypto, Pintu, Reku, dan lainnya yang melayani nasabah" }, saham: { n: "Perusahaan efek (broker)", s: "Menerima order investor dan meneruskannya ke bursa" }, t: "Pintu masuk nasabah. Pedagang melakukan KYC, menerima setoran rupiah, menjalankan aplikasi jual-beli, dan memungut PPh final." },
  { id: "penunjang", kripto: { n: "Bank penyimpan dana dan penyedia jasa pembayaran", s: "Menyimpan dana rupiah nasabah secara terpisah dan memproses setoran" }, saham: { n: "Bank RDN", s: "Rekening dana nasabah investor" }, t: "Dana rupiah nasabah disimpan di bank yang ditunjuk, terpisah dari rekening operasional pedagang." },
  { id: "nasabah", kripto: { n: "Nasabah (20,19 juta per Desember 2025)", s: "Membeli, menjual, menyetor, dan menarik aset kripto" }, saham: { n: "Investor", s: "Membeli dan menjual saham lewat broker" }, t: "Pemilik akhir aset. Di kripto, nasabah juga bisa menarik asetnya ke wallet pribadi atau ke exchange luar negeri, sesuatu yang tidak mungkin dilakukan dengan saham di KSEI. Celah inilah yang diukur situs ini." },
];

export function ekosistemSro(wadah) {
  const S = { mode: "kripto", aktif: "bursa" };
  const seg = el("div", { class: "segmen kecil lensa", role: "group", "aria-label": "Pilih pasar" },
    el("button", { type: "button", "data-m": "kripto", "aria-pressed": "true" }, "Pasar aset kripto"),
    el("button", { type: "button", "data-m": "saham", "aria-pressed": "false" }, "Bandingkan: pasar saham"));
  const diag = el("div", { class: "diag-sro" });
  const ket = el("div", { class: "ket-sro", "aria-live": "polite" });
  const kotakPeran = (p) => el("button", { type: "button", class: "kotak-sro", "data-id": p.id, onclick: () => { S.aktif = p.id; gambar(); } },
    el("b", {}, p[S.mode].n), el("span", {}, p[S.mode].s));
  const gambar = () => {
    seg.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.m === S.mode)));
    const P = Object.fromEntries(PERAN.map((p) => [p.id, p]));
    diag.dataset.mode = S.mode;
    diag.replaceChildren(
      el("div", { class: "baris-sro atas" }, kotakPeran(P.regulator)),
      el("div", { class: "garis-sro", "aria-hidden": "true" }),
      el("div", { class: "kelompok-sro" }, el("span", { class: "label-sro" }, S.mode === "kripto" ? "Infrastruktur pasar (bursa, kliring, kustodian)" : "Self-regulatory organization (SRO)"),
        el("div", { class: "baris-sro tiga" }, kotakPeran(P.bursa), kotakPeran(P.kliring), kotakPeran(P.kustodian))),
      el("div", { class: "garis-sro", "aria-hidden": "true" }),
      el("div", { class: "baris-sro dua" }, kotakPeran(P.pedagang), kotakPeran(P.penunjang)),
      el("div", { class: "garis-sro", "aria-hidden": "true" }),
      el("div", { class: "baris-sro atas" }, kotakPeran(P.nasabah)),
      S.mode === "kripto" ? el("div", { class: "keluar-sro" }, el("span", {}, "Wallet pribadi dan exchange luar negeri"), el("small", {}, "di luar jangkauan pengawasan dalam negeri")) : null);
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
    t: "Nasabah mentransfer rupiah lewat virtual account yang disediakan penyedia jasa pembayaran. Dananya masuk ke rekening terpisah di bank penyimpan dana konsumen untuk kepentingan lembaga kliring, bukan ke kas pedagang. Dana itu tetap milik nasabah dan tidak boleh dipakai pedagang.",
    jejak: "Off-chain: mutasi rekening bank dan catatan saldo di aplikasi pedagang.", pajak: "Belum ada objek pajak; baru perpindahan dana." },
  { j: "Pesan beli dicocokkan", aktif: ["nasabah", "pedagang"],
    t: "Nasabah memasang order beli di aplikasi. Order itu bertemu order jual di order book pedagang, atau dilayani pedagang sendiri. Pada tahap ini tidak ada satu pun transaksi blockchain: yang berubah hanya baris di database pedagang.",
    jejak: "Off-chain: database order book pedagang.", pajak: "Pedagang memungut PPh Pasal 22 final atas penjualan aset kripto; tarifnya dibahas di halaman Potensi pajak." },
  { j: "Dilaporkan ke bursa", aktif: ["pedagang", "bursa"],
    t: "Setiap transaksi dilaporkan ke bursa CFX. Bursa menetapkan daftar aset yang boleh diperdagangkan dan memantau kewajaran harga serta volume di semua pedagang.",
    jejak: "Off-chain: laporan transaksi pedagang ke bursa.", pajak: "Tidak ada pungutan tambahan di tahap ini." },
  { j: "Kliring dan penyelesaian", aktif: ["kliring", "bpdk", "kustodian", "pedagang"],
    t: "Lembaga kliring KKI menjamin transaksi selesai: rupiah pembeli berpindah ke penjual di rekening terpisah, dan hak atas aset kripto berpindah ke pembeli. KKI, kustodian, dan bursa mencocokkan catatan mereka secara berkala.",
    jejak: "Off-chain: pembukuan kliring dan rekonsiliasi antarlembaga.", pajak: "Bukti potong PPh disusun dari catatan pedagang, bukan dari blockchain." },
  { j: "Aset disimpan di kustodian", aktif: ["kustodian", "hot", "cold"],
    t: "Koin yang sebenarnya ada di blockchain, di wallet milik pedagang dan kustodian. Sebagian besar disimpan kustodian; sisanya tinggal di hot wallet pedagang untuk melayani penarikan. Wallet ini menampung aset banyak nasabah sekaligus, jadi transfernya tidak menunjukkan nasabah tertentu.",
    jejak: "On-chain: transfer gabungan antara hot wallet pedagang dan wallet kustodian.", pajak: "Transfer internal ini bukan transaksi jual-beli." },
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
      hot: { x: W * 0.4, y: H * 0.88 }, cold: { x: W * 0.73, y: H * 0.88 }, pribadi: { x: W * 0.1, y: H * 0.88 }, luar: { x: W * 0.9, y: H * 0.88 },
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
    simpul("bpdk", bw, bh, "Bank penyimpan dana", "rekening terpisah", WARNA.fiat);
    simpul("pedagang", 200 * kk, 54 * kk, "Pedagang (PAKD)", "aplikasi dan order book", WARNA.ungu);
    simpul("bursa", bw, bh, "Bursa CFX", "daftar aset, pemantauan", WARNA.kuning);
    simpul("kliring", bw, bh, "Kliring KKI", "penjaminan, penyelesaian", WARNA.fiat);
    simpul("kustodian", bw, bh, "Kustodian", "ICC, Tennet", WARNA.kripto);
    dompet("hot", "Hot wallet pedagang", WARNA.ungu); dompet("cold", "Wallet kustodian", WARNA.kripto);
    dompet("pribadi", "Wallet pribadi", WARNA.keluar); dompet("luar", "Exchange luar negeri", WARNA.keluar);
    tulis(ctx, "OJK mengawasi semua pelaku di area ini", W - 20, 22, { ukuran: Math.max(10, 11 * k), rata: "right", warna: "rgba(220,230,242,.55)" });
    // gerak per langkah
    const ket = (teks, warna = WARNA.kuning) => tulis(ctx, teks, W / 2, yBatas - 14 * kk, { ukuran: u, tebal: 700, warna });
    if (S.i === 0) {
      keping(sepanjang([P.nasabah, P.pjp, P.bpdk], f), "Rp", WARNA.fiat);
      if (f >= 1) ket("Dana nasabah terpisah dari kas pedagang", WARNA.fiat);
    } else if (S.i === 1) {
      const yc = P.pedagang.y + 46 * kk;
      const a = cair({ x: P.nasabah.x, y: yc }, { x: P.pedagang.x - 28 * kk, y: yc }, Math.min(1, f * 1.6));
      kotak(ctx, a.x - 26 * kk, a.y - 9 * kk, 52 * kk, 18 * kk, 5, WARNA.fiat); tulis(ctx, "BELI", a.x, a.y, { ukuran: Math.max(9, 10 * kk), tebal: 800, warna: "#0B1B2E" });
      const b = cair({ x: P.pedagang.x + 130 * kk, y: yc }, { x: P.pedagang.x + 28 * kk, y: yc }, Math.min(1, f * 1.6));
      kotak(ctx, b.x - 26 * kk, b.y - 9 * kk, 52 * kk, 18 * kk, 5, WARNA.keluar); tulis(ctx, "JUAL", b.x, b.y, { ukuran: Math.max(9, 10 * kk), tebal: 800, warna: "#0B1B2E" });
      if (f > 0.66) { const r = 30 * kk + 20 * kk * ((S.t * 1.5) % 1); ctx.globalAlpha = 1 - ((S.t * 1.5) % 1); bulatan(ctx, P.pedagang.x, yc, r, null, WARNA.kuning, 2); ctx.globalAlpha = 1; ket("Cocok di database pedagang. Blockchain belum tersentuh."); }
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
      for (let i = 0; i < 4; i++) { const t = Math.min(1, Math.max(0, f * 1.4 - i * 0.12)); if (t > 0 && t < 1) keping(cair(P.hot, P.cold, t), "₿", WARNA.kuning); }
      kunci(P.cold.x + 18 * kk, P.cold.y - 18 * kk); kunci(P.hot.x + 18 * kk, P.hot.y - 18 * kk);
      tulis(ctx, "private key dipegang lembaga", (P.hot.x + P.cold.x) / 2, P.hot.y + 30 * kk, { ukuran: Math.max(9.5, 10.5 * k), warna: WARNA.kuning });
      if (f >= 1) ket("Satu transfer gabungan mewakili aset banyak nasabah", WARNA.kripto);
    } else if (S.i === 5) {
      keping(sepanjang([P.hot, { x: (P.hot.x + P.pribadi.x) / 2, y: P.hot.y - 26 * kk }, P.pribadi], f), "₿", WARNA.kuning);
      ctx.globalAlpha = 0.8; keping(sepanjang([P.hot, { x: (P.hot.x + P.luar.x) / 2, y: P.hot.y - 30 * kk }, P.luar], Math.max(0, f * 1.15 - 0.15)), "₿", WARNA.kuning); ctx.globalAlpha = 1;
      if (f >= 1) { kunci(P.pribadi.x + 18 * kk, P.pribadi.y - 18 * kk, WARNA.keluar); ket("Arus keluar inilah yang diukur situs ini", WARNA.keluar); }
    }
  }, { rasio: (w, p) => (p ? 0.5 : w < 700 ? 0.7 : 0.56), tinggiMaya: 520, figura, lebarMin: 640 });
}
