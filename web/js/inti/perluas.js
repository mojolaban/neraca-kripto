// Perluasan label: menemukan wallet layanan lain milik exchange lokal dari wallet yang sudah berlabel.
//
// Dua heuristik yang lazim dipakai dalam analisis blockchain:
//
// 1. Input bersama (Bitcoin, Meiklejohn dkk. 2013). Semua input satu transaksi harus ditandatangani
//    pemiliknya, jadi alamat yang dibelanjakan bersama alamat milik exchange X hampir pasti juga
//    milik X. Transaksi yang menyerupai CoinJoin (banyak output bernilai sama) dilewati karena di sana
//    input berasal dari banyak pemilik.
// 2. Wallet internal (EVM dan TRON). Counterparty tak berlabel yang hampir seluruh nilai transfernya,
//    masuk maupun keluar, terjadi dengan wallet exchange X diperlakukan sebagai wallet internal X
//    (cold wallet, wallet penyeimbang, atau wallet kustodian). Alamat setoran nasabah tidak lolos
//    karena dananya datang dari banyak wallet pribadi.
//
// Hasilnya hanya alamat layanan, diberi keyakinan "sedang", lengkap dengan bukti (txid) dan nama heuristik.

import { normal } from "./kode.js";

/** Transaksi yang tampak seperti CoinJoin: setidaknya tiga output bernilai persis sama dari lima output atau lebih. */
export function miripCoinjoin(tx) {
  const v = (tx.vout || []).map((o) => o.value).filter((x) => x > 0);
  if (v.length < 5) return false;
  const hitung = new Map();
  for (const x of v) hitung.set(x, (hitung.get(x) || 0) + 1);
  return Math.max(...hitung.values()) >= 3;
}

/**
 * Kumpulkan alamat yang dibelanjakan bersama alamat milik suatu entitas.
 * @param txs     transaksi berbentuk Esplora
 * @param milik   Map alamat → id entitas (alamat yang sudah berlabel)
 * @param kluster objek akumulasi { [entitas]: { [alamat]: [txid,...] } } (diubah di tempat)
 * @returns jumlah alamat baru yang tercatat
 */
export function inputBersama(txs, milik, kluster = {}) {
  let baru = 0;
  for (const t of txs || []) {
    if (!t.status?.confirmed || miripCoinjoin(t)) continue;
    const masukan = [...new Set((t.vin || []).map((i) => i.prevout?.scriptpubkey_address).filter(Boolean))];
    const pemilik = new Set(masukan.map((a) => milik.get(a)).filter(Boolean));
    if (pemilik.size !== 1) continue; // tidak ada atau bertentangan
    const e = [...pemilik][0];
    const kel = (kluster[e] ||= {});
    for (const a of masukan) {
      if (milik.has(a)) continue;
      const daftar = (kel[a] ||= []);
      if (!daftar.length) baru++;
      if (!daftar.includes(t.txid) && daftar.length < 5) daftar.push(t.txid);
    }
  }
  return baru;
}

/** Ubah kluster input bersama menjadi label. Alamat yang muncul di kluster dua entitas berbeda dibuang. */
export function labelDariKluster(kluster, { minTx = 1, rantai = "bitcoin", sumber = "heuristik:input-bersama", heuristik = "input bersama (common-input-ownership)", akhiran = "input bersama", keyakinan = "sedang" } = {}) {
  const pemilik = new Map();
  for (const [e, kel] of Object.entries(kluster || {})) {
    for (const a of Object.keys(kel)) pemilik.set(a, pemilik.has(a) && pemilik.get(a) !== e ? null : e);
  }
  const out = [];
  for (const [e, kel] of Object.entries(kluster || {})) {
    for (const [a, txids] of Object.entries(kel)) {
      if (pemilik.get(a) !== e || txids.length < minTx) continue;
      out.push({
        rantai, alamat: a, entitas: e, nama: `${e} (${akhiran})`, sumber,
        keyakinan, heuristik, bukti: txids.slice(0, 3),
      });
    }
  }
  return out;
}

/**
 * Uji apakah satu counterparty adalah wallet internal sebuah entitas.
 * @param alamat   alamat yang diuji
 * @param transfer riwayat transfer baku milik alamat itu (kedua arah)
 * @param kelas    fungsi klasifikasi (chain, alamat) → { kelas, entitas }
 * @param nilai    fungsi penilai transfer → { usd } | null
 * @returns { entitas, porsi, usd, n, bukti } bila lolos, selain itu null
 */
export function ujiDompetInternal({ alamat, transfer, kelas, nilai, ambang = 0.85, minUsd = 50_000, minN = 4 }) {
  const a = normal(alamat);
  const per = new Map();
  let total = 0, n = 0;
  const bukti = new Map();
  for (const t of transfer) {
    const dari = normal(t.dari), ke = normal(t.ke);
    if (dari !== a && ke !== a) continue;
    const v = nilai(t);
    if (!v?.usd) continue;
    const lawan = dari === a ? t.ke : t.dari;
    const k = kelas(t.rantai, lawan);
    const kunci = k.kelas === "id" ? k.entitas.id : k.kelas === "asing" ? `asing:${k.entitas.id}` : k.kelas;
    per.set(kunci, (per.get(kunci) || 0) + v.usd);
    total += v.usd; n++;
    if (k.kelas === "id") {
      if (!bukti.has(k.entitas.id)) bukti.set(k.entitas.id, []);
      const b = bukti.get(k.entitas.id);
      if (b.length < 3) b.push(t.tx);
    }
  }
  if (!total || n < minN) return null;
  const [teratas, nilaiTeratas] = [...per.entries()].sort((x, y) => y[1] - x[1])[0];
  if (!bukti.has(teratas)) return null; // teratas bukan entitas Indonesia
  const porsi = nilaiTeratas / total;
  if (porsi < ambang || nilaiTeratas < minUsd) return null;
  return { entitas: teratas, porsi, usd: nilaiTeratas, n, bukti: bukti.get(teratas) };
}

/** Pilih kandidat dari kerangka counterparty: nilai terbesar per entitas, berinteraksi dua arah bila mungkin. */
export function pilihKandidat(pihak, { perEntitas = 15, minUsd = 50_000 } = {}) {
  const per = new Map();
  for (const [k, p] of pihak) {
    let masuk = 0, keluar = 0;
    for (const r of Object.values(p.t || {})) { masuk += r[0]; keluar += r[1]; }
    const total = masuk + keluar;
    if (total < minUsd) continue;
    const skor = total * (masuk > 0 && keluar > 0 ? 2 : 1);
    (per.get(p.e) || per.set(p.e, []).get(p.e)).push({ kunci: k, alamat: k.slice(k.indexOf(":") + 1), entitas: p.e, masuk, keluar, skor });
  }
  const out = [];
  for (const daftar of per.values()) out.push(...daftar.sort((x, y) => y.skor - x.skor).slice(0, perEntitas));
  return out;
}

/**
 * Kandidat deposit address sebuah exchange lokal dari data counterparty yang sudah dikumpulkan
 * tahap tarik (tanpa panggilan API). Pola sapuan (sweep): alamat yang hanya mengirim ke wallet
 * exchange dan hampir tidak pernah menerima darinya, kecuali biaya gas yang kecil.
 */
export function pilihDeposit(pihak, { perEntitas = 60, minUsd = 2_000, rasioBalik = 0.02, minN = 2 } = {}) {
  const per = new Map();
  for (const [k, p] of pihak) {
    let masuk = 0, keluar = 0, n = 0;
    for (const r of Object.values(p.t || {})) { masuk += r[0]; keluar += r[1]; n += r[2] || 0; }
    if (masuk < minUsd || n < minN) continue;
    if (keluar > Math.max(50, masuk * rasioBalik)) continue;
    (per.get(p.e) || per.set(p.e, []).get(p.e)).push({ kunci: k, alamat: k.slice(k.indexOf(":") + 1), entitas: p.e, masuk, keluar, n, skor: masuk });
  }
  const out = [];
  for (const daftar of per.values()) out.push(...daftar.sort((x, y) => y.skor - x.skor).slice(0, perEntitas));
  return out;
}

/**
 * Uji deposit address dari riwayat alamat itu sendiri:
 * - hampir seluruh nilai keluar (porsi ≥ ambang) menuju wallet berlabel satu exchange lokal;
 * - tidak ada nilai keluar ke entitas berlabel lain;
 * - nilai yang diterima dari exchange itu hanya kecil (biaya gas), bukan penarikan nasabah.
 * Bukti kuat: ada kiriman koin asli kecil dari wallet exchange itu (pengisian gas sebelum
 * token disapu) → keyakinan sedang. Tanpa itu, cukup bila disapu ≥ 2 kali dan menerima dari
 * ≥ 2 pengirim berbeda → keyakinan rendah.
 */
export function ujiDeposit({ alamat, transfer, kelas, nilai, entitas, ambang = 0.95, minKeluarUsd = 1_000, gasMaksUsd = 50 }) {
  const a = normal(alamat);
  let keluar = 0, keluarKe = 0, keluarLain = 0, masukDariEnt = 0, sapuan = 0;
  const pengirim = new Set();
  let gas = false;
  const bukti = [];
  for (const t of transfer) {
    const dari = normal(t.dari), ke = normal(t.ke);
    const v = nilai(t)?.usd || 0;
    if (dari === a && ke !== a) {
      const k = kelas(t.rantai, t.ke);
      keluar += v;
      if (k.kelas === "id" && k.entitas.id === entitas) { keluarKe += v; sapuan++; if (bukti.length < 3) bukti.push(t.tx); }
      else if (k.kelas === "id" || k.kelas === "asing" || k.kelas === "protokol") keluarLain += v;
    } else if (ke === a && dari !== a) {
      const k = kelas(t.rantai, t.dari);
      if (k.kelas === "id" && k.entitas.id === entitas) {
        masukDariEnt += v;
        if (t.aset === "asli" && v <= gasMaksUsd) gas = true;
      } else pengirim.add(dari);
    }
  }
  if (keluar < minKeluarUsd || keluarKe / keluar < ambang || keluarLain > 0) return null;
  if (masukDariEnt > Math.max(gasMaksUsd * 4, keluarKe * 0.02)) return null; // menerima penarikan: bukan deposit address
  if (gas) return { entitas, porsi: keluarKe / keluar, keyakinan: "sedang", bukti, sapuan, pengirim: pengirim.size, gas };
  if (sapuan >= 2 && pengirim.size >= 2) return { entitas, porsi: keluarKe / keluar, keyakinan: "rendah", bukti, sapuan, pengirim: pengirim.size, gas };
  return null;
}

/**
 * Label publik Tronscan untuk counterparty: jawaban /api/deep/account/relatedAccount atau /api/accountv2.
 * Hanya label yang cocok dengan entitas atau kategori protokol terdaftar yang dipakai; sisanya dicatat
 * sebagai label tak dikenal untuk ditinjau.
 */
export function dariTronscanTag(baris, cocok, { sumber = "tronscan-tag" } = {}) {
  const label = [], takDikenal = [];
  for (const b of baris || []) {
    const alamat = b.address, tag = (b.addressTag || b.publicTag || b.accountTag || "").trim();
    if (!alamat || !tag || tag === alamat) continue;
    const c = cocok(tag);
    if (!c) { takDikenal.push({ alamat, tag }); continue; }
    label.push({ rantai: "tron", alamat, ...c, nama: tag, sumber, keyakinan: "sedang", heuristik: "label publik Tronscan" });
  }
  return { label, takDikenal };
}
