// Peraga Panduan: smart contract token yang disederhanakan. Pengguna mengirim transaksi, melihat baris kode
// yang dijalankan, perubahan data kontrak, dan jejak yang tertinggal di blockchain (status dan event log).
import { el } from "./umum.js";
import { bingkai, kurangi } from "./peraga-mesin.js";

const ALAMAT = { penerbit: "0x7a3…e91", ani: "0x51c…0b4", budi: "0x9de…27a", citra: "0x2f8…c3d", kontrak: "0xC0n…7ok", nol: "0x000…000" };
const NAMA = { penerbit: "Penerbit", ani: "Ani", budi: "Budi", citra: "Citra" };

// Kode kontrak, disederhanakan dari pola ERC-20. Setiap baris punya id agar bisa disorot saat dijalankan.
const KODE = [
  ["k0", "contract TokenContoh {"],
  ["k1", "  mapping(address => uint) saldo;"],
  ["k2", "  mapping(address => bool) beku;"],
  ["k3", "  uint totalPasokan;"],
  ["k4", "  address penerbit;"],
  ["", ""],
  ["t0", "  function transfer(address ke, uint jumlah) {"],
  ["t1", "    require(!beku[msg.sender], \"dibekukan\");"],
  ["t2", "    require(saldo[msg.sender] >= jumlah, \"saldo kurang\");"],
  ["t3", "    saldo[msg.sender] -= jumlah;"],
  ["t4", "    saldo[ke] += jumlah;"],
  ["t5", "    emit Transfer(msg.sender, ke, jumlah);"],
  ["t6", "  }"],
  ["c0", "  function cetak(address ke, uint jumlah) {"],
  ["c1", "    require(msg.sender == penerbit, \"bukan penerbit\");"],
  ["c2", "    totalPasokan += jumlah;  saldo[ke] += jumlah;"],
  ["c3", "    emit Transfer(address(0), ke, jumlah);"],
  ["c4", "  }"],
  ["b0", "  function bekukan(address siapa) {"],
  ["b1", "    require(msg.sender == penerbit, \"bukan penerbit\");"],
  ["b2", "    beku[siapa] = true;"],
  ["b3", "  }"],
  ["h0", "  function bakar(uint jumlah) {"],
  ["h1", "    require(saldo[msg.sender] >= jumlah, \"saldo kurang\");"],
  ["h2", "    saldo[msg.sender] -= jumlah;  totalPasokan -= jumlah;"],
  ["h3", "    emit Transfer(msg.sender, address(0), jumlah);"],
  ["h4", "  }"],
  ["z", "}"],
];

const AKSI = [
  { id: "transfer", judul: "Ani mengirim 50 token ke Budi", dari: "ani", fungsi: "transfer", arg: ["budi", 50],
    ket: "Transaksinya dikirim ke alamat kontrak, bukan ke alamat Budi. Kontrak memeriksa syarat, lalu memindahkan angka di catatannya sendiri. Tidak ada token yang benar-benar berpindah tempat." },
  { id: "cetak", judul: "Penerbit mencetak 100 token untuk Citra", dari: "penerbit", fungsi: "cetak", arg: ["citra", 100],
    ket: "Hanya alamat penerbit yang lolos pemeriksaan. Pasokan bertambah, dan event Transfer dicatat dari alamat nol, tanda bahwa token ini baru dicetak." },
  { id: "cetak-gagal", judul: "Ani mencoba mencetak 1.000 token", dari: "ani", fungsi: "cetak", arg: ["ani", 1000],
    ket: "Syarat pertama gagal karena Ani bukan penerbit. Seluruh perubahan dibatalkan (revert), tetapi transaksinya tetap tercatat sebagai gagal dan biaya gas tetap dibayar." },
  { id: "bekukan", judul: "Penerbit membekukan alamat Budi", dari: "penerbit", fungsi: "bekukan", arg: ["budi"],
    ket: "Fungsi ini hanya ada bila kode kontraknya menyediakan. USDT dan USDC punya fungsi serupa, sehingga penerbitnya bisa membekukan dana atas permintaan penegak hukum." },
  { id: "transfer-beku", judul: "Budi mencoba mengirim 20 token ke Ani", dari: "budi", fungsi: "transfer", arg: ["ani", 20],
    ket: "Budi sudah dibekukan, jadi pemeriksaan pertama gagal. Saldo Budi tetap ada di catatan kontrak, tetapi tidak bisa dipindahkan." },
  { id: "bakar", judul: "Citra membakar 30 token", dari: "citra", fungsi: "bakar", arg: [30],
    ket: "Token dimusnahkan dengan mengurangi saldo dan pasokan. Event Transfer dicatat ke alamat nol, kebalikan dari pencetakan." },
];

const awal = () => ({ saldo: { penerbit: 0, ani: 120, budi: 40, citra: 0 }, beku: {}, total: 160, blok: 21_480_112, riwayat: [] });

/** Jalankan satu aksi pada salinan keadaan. Mengembalikan baris kode yang dilewati, hasil, dan event. */
function jalankan(K, a) {
  const S = structuredClone(K), baris = [], ev = [], ubah = new Set();
  const dari = a.dari, gagal = (id, alasan) => ({ S: K, baris: [...baris], ok: false, alasan, ev: [], ubah: new Set(), id });
  if (a.fungsi === "transfer") {
    const [ke, n] = a.arg;
    baris.push("t0", "t1"); if (S.beku[dari]) return gagal("t1", "dibekukan");
    baris.push("t2"); if (S.saldo[dari] < n) return gagal("t2", "saldo kurang");
    baris.push("t3", "t4", "t5"); S.saldo[dari] -= n; S.saldo[ke] += n; ubah.add(dari).add(ke);
    ev.push([ALAMAT[dari], ALAMAT[ke], n]);
  } else if (a.fungsi === "cetak") {
    const [ke, n] = a.arg;
    baris.push("c0", "c1"); if (dari !== "penerbit") return gagal("c1", "bukan penerbit");
    baris.push("c2", "c3"); S.total += n; S.saldo[ke] += n; ubah.add(ke).add("total");
    ev.push([ALAMAT.nol, ALAMAT[ke], n]);
  } else if (a.fungsi === "bekukan") {
    baris.push("b0", "b1"); if (dari !== "penerbit") return gagal("b1", "bukan penerbit");
    baris.push("b2"); S.beku[a.arg[0]] = true; ubah.add(`beku-${a.arg[0]}`);
  } else if (a.fungsi === "bakar") {
    const [n] = a.arg;
    baris.push("h0", "h1"); if (S.saldo[dari] < n) return gagal("h1", "saldo kurang");
    baris.push("h2", "h3"); S.saldo[dari] -= n; S.total -= n; ubah.add(dari).add("total");
    ev.push([ALAMAT[dari], ALAMAT.nol, n]);
  }
  return { S, baris, ok: true, ev, ubah };
}

export function peragaKontrak(figura) {
  const isi = bingkai(figura, { judul: "Mesin kontrak token, satu transaksi demi satu transaksi" });
  let K = awal(), sibuk = false;
  const pilih = el("div", { class: "peraga-pilih", role: "group", "aria-label": "Pilih transaksi" });
  const kode = el("pre", { class: "kt-kode", "aria-label": "Kode kontrak" }, ...KODE.map(([id, t]) => el("span", { "data-b": id || null }, t || " ")));
  const tx = el("div", { class: "kt-tx" }), data = el("div", { class: "kt-data" }), jejak = el("div", { class: "kt-jejak", "aria-live": "polite" });
  const ket = el("p", { class: "peraga-ringkas besar" }, "Pilih sebuah transaksi. Peraga akan menjalankan kode kontrak baris demi baris, lalu menunjukkan apa yang berubah dan apa yang tertinggal di blockchain.");
  const ulang = el("button", { type: "button", class: "pm-tombol lebar", onclick: () => { if (sibuk) return; K = awal(); gambarData(new Set()); tx.replaceChildren(kosong("Belum ada transaksi.")); jejak.replaceChildren(); sorot([]); pilih.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", "false")); ket.textContent = "Keadaan dikembalikan ke awal."; } }, "Mulai dari awal");
  pilih.append(...AKSI.map((a, i) => el("button", { type: "button", "aria-pressed": "false", onclick: (e) => kirim(a, e.currentTarget) }, el("b", {}, String(i + 1)), a.judul)));
  isi.append(pilih, el("div", { class: "kt-badan" },
    el("div", {}, el("h4", {}, "1. Transaksi yang dikirim"), tx),
    el("div", { class: "kt-tengah" }, el("h4", {}, "2. Kode kontrak yang dijalankan"), kode),
    el("div", {}, el("h4", {}, "3. Data di dalam kontrak"), data)),
    el("div", { class: "kt-bawah" }, el("h4", {}, "4. Yang tertinggal di blockchain"), jejak), ket, ulang);

  function kosong(t) { return el("p", { class: "kt-kosong" }, t); }
  function sorot(daftar, gagal = null) {
    kode.querySelectorAll("span").forEach((s) => { s.classList.toggle("jalan", daftar.includes(s.dataset.b)); s.classList.toggle("gagal", s.dataset.b === gagal); });
  }
  function gambarData(ubah) {
    data.replaceChildren(el("table", { class: "kt-tabel" },
      el("thead", {}, el("tr", {}, el("th", {}, "Alamat"), el("th", {}, "saldo"), el("th", {}, "beku"))),
      el("tbody", {}, ...Object.keys(NAMA).map((k) => el("tr", { class: ubah.has(k) || ubah.has(`beku-${k}`) ? "baru" : null },
        el("td", {}, el("b", {}, NAMA[k]), el("small", {}, ALAMAT[k])), el("td", {}, String(K.saldo[k])), el("td", {}, K.beku[k] ? "ya" : "–"))))),
      el("p", { class: `kt-total${ubah.has("total") ? " baru" : ""}` }, "totalPasokan ", el("b", {}, String(K.total))));
  }
  function kirim(a, tombol) {
    if (sibuk) return;
    sibuk = true;
    pilih.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b === tombol)));
    const h = jalankan(K, a);
    const arg = a.fungsi === "bekukan" ? `${NAMA[a.arg[0]]}` : a.fungsi === "bakar" ? `${a.arg[0]}` : `${NAMA[a.arg[0]]}, ${a.arg[1]}`;
    tx.replaceChildren(el("dl", { class: "kt-dl" },
      el("dt", {}, "Dari"), el("dd", {}, `${NAMA[a.dari]} `, el("code", {}, ALAMAT[a.dari])),
      el("dt", {}, "Ke"), el("dd", {}, "Kontrak token ", el("code", {}, ALAMAT.kontrak)),
      el("dt", {}, "Data"), el("dd", {}, el("code", {}, `${a.fungsi}(${arg})`)),
      el("dt", {}, "Nilai ETH"), el("dd", {}, "0"),
      el("dt", {}, "Biaya gas"), el("dd", {}, "dibayar pengirim, berhasil atau gagal")));
    jejak.replaceChildren(kosong("Menjalankan…"));
    ket.textContent = a.ket;
    const langkah = h.baris, jeda = kurangi() ? 0 : 420;
    let i = 0;
    const maju = () => {
      sorot(langkah.slice(0, i + 1), !h.ok && i === langkah.length - 1 ? h.alasan && langkah.at(-1) : null);
      i++;
      if (i < langkah.length) return void setTimeout(maju, jeda);
      if (h.ok) K = h.S;
      K.blok += 1;
      gambarData(h.ubah);
      jejak.replaceChildren(
        el("div", { class: `kt-status ${h.ok ? "ok" : "gagal"}` }, h.ok ? "Berhasil" : `Gagal: ${h.alasan}`, el("small", {}, `blok ${K.blok.toLocaleString("id-ID")}`)),
        h.ev.length ? el("div", { class: "kt-log" }, el("span", {}, "Event log"), ...h.ev.map(([f, t, v]) => el("code", {}, `Transfer(from: ${f}, to: ${t}, value: ${v})`)))
          : el("p", { class: "kt-kosong" }, h.ok ? "Tidak ada event Transfer. Perubahan status beku hanya terlihat bila kontrak mengirim event tersendiri atau datanya dibaca langsung." : "Tidak ada event. Saldo tidak berubah, tetapi transaksi gagal ini tetap tercatat permanen beserta pengirimnya."),
        el("p", { class: "kt-catatan" }, h.ev.length ? "Di block explorer, kolom penerima transaksi menunjukkan alamat kontrak. Penerima token yang sebenarnya hanya terlihat di event log. Situs ini membaca event inilah untuk menghitung arus USDT dan token lain." : ""));
      sibuk = false;
    };
    maju();
  }
  tx.append(kosong("Belum ada transaksi."));
  gambarData(new Set());
}
