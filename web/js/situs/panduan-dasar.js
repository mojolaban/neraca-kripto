// Panduan dasar: pengertian dan salah kaprah, alur transaksi tercatat, glosarium yang bisa disaring,
// dan ekosistem pasar aset kripto Indonesia dibandingkan dengan pasar saham.
import { el } from "./umum.js";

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
  { m: "Semua transaksi di exchange tercatat di blockchain.", f: "Jual-beli di order book exchange hanya tercatat di pembukuan internal exchange. Yang muncul di blockchain hanyalah setoran ke dan penarikan dari exchange. Karena itu nilai transaksi OJK jauh lebih besar daripada arus on-chain yang diukur situs ini." },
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
