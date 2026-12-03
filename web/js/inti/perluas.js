// Perluasan label: menemukan dompet layanan lain milik exchange lokal dari dompet yang sudah berlabel.
//
// Dua heuristik yang lazim dipakai dalam analisis blockchain:
//
// 1. Input bersama (Bitcoin, Meiklejohn dkk. 2013). Semua input satu transaksi harus ditandatangani
//    pemiliknya, jadi alamat yang dibelanjakan bersama alamat milik exchange X hampir pasti juga
//    milik X. Transaksi yang menyerupai CoinJoin (banyak output bernilai sama) dilewati karena di sana
//    input berasal dari banyak pemilik.
// 2. Dompet internal (EVM dan TRON). Pihak lawan tak berlabel yang hampir seluruh nilai transfernya,
//    masuk maupun keluar, terjadi dengan dompet exchange X diperlakukan sebagai dompet internal X
//    (cold wallet, dompet penyeimbang, atau dompet kustodian). Alamat setoran nasabah tidak lolos
//    karena dananya datang dari banyak dompet pribadi.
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
export function labelDariKluster(kluster, { minTx = 1 } = {}) {
  const pemilik = new Map();
  for (const [e, kel] of Object.entries(kluster || {})) {
    for (const a of Object.keys(kel)) pemilik.set(a, pemilik.has(a) && pemilik.get(a) !== e ? null : e);
  }
  const out = [];
  for (const [e, kel] of Object.entries(kluster || {})) {
    for (const [a, txids] of Object.entries(kel)) {
      if (pemilik.get(a) !== e || txids.length < minTx) continue;
      out.push({
        rantai: "bitcoin", alamat: a, entitas: e, nama: `${e} (input bersama)`, sumber: "heuristik:input-bersama",
        keyakinan: "sedang", heuristik: "input bersama (common-input-ownership)", bukti: txids.slice(0, 3),
      });
    }
  }
  return out;
}

/**
 * Uji apakah satu pihak lawan adalah dompet internal sebuah entitas.
 * @param alamat   alamat yang diuji
 * @param transfer riwayat transfer baku milik alamat itu (kedua arah)
 * @param kelas    fungsi klasifikasi (rantai, alamat) → { kelas, entitas }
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

/** Pilih kandidat dari kerangka pihak lawan: nilai terbesar per entitas, berinteraksi dua arah bila mungkin. */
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
 * Label publik Tronscan untuk pihak lawan: jawaban /api/deep/account/relatedAccount atau /api/accountv2.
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
