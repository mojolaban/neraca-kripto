// Chain di luar EVM, TRON, Solana, dan Bitcoin: Litecoin, Stellar, XRP Ledger, Algorand, Cardano.
// Semua penyedia gratis tanpa kunci. Batas pemakaian dibaca dari dokumentasi pada 17 Desember 2026:
// - Litecoin: litecoinspace.org/api, API Esplora (format sama dengan mempool.space untuk Bitcoin).
// - Stellar: Horizon publik SDF (horizon.stellar.org), batas bawaan 3.600 permintaan per jam per IP.
//   Endpoint /accounts/{id}/payments urut naik dengan kursor paging_token.
// - XRP Ledger: klaster publik riwayat penuh xrplcluster.com (InFTF), metode account_tx dengan marker.
// - Algorand: indexer Nodely (mainnet-idx.algonode.cloud), paket Free tanpa kunci: 256.000 NWU atau 2 GB
//   per hari; pencarian riwayat 10 NWU per panggilan; skrip tanpa Origin dibatasi 5 NWU per detik.
// - Cardano: Koios tingkat Public tanpa kunci, 5.000 permintaan per hari, badan permintaan paling besar
//   1 KB, 100 permintaan per 10 detik per IP.
//
// Setiap klien punya dua cara baca:
// - langkah(alamat, st, { milik }) : satu panggilan API, memperbarui keadaan st yang disimpan antarjalan,
//   mengembalikan { transfer, tuntas }. tuntas berarti riwayat sudah terkejar untuk jalan ini.
// - riwayat(alamat, halaman) : riwayat ringkas terbaru untuk menafsirkan satu counterparty.
// Bentuk transfer baku sama dengan chain lain: { rantai, tx, waktu, blok, dari, ke, aset, simbol, jumlah }.

import { GalatSumber, panggil } from "./sumber.js";
import { dariMempool } from "./normalisasi.js";
import { miripCoinjoin } from "./perluas.js";

let tidur = (ms) => new Promise((r) => setTimeout(r, ms));
/** Untuk tes: ganti fungsi tunggu. */
export function aturTidur(f) { tidur = f; }
const EPOK_RIPPLE = 946684800;

/** POST berbadan JSON dengan percobaan ulang yang sama dengan panggil(). */
export async function kirim(ambil, url, badan, { pembatas, nama = "penyedia", percobaan = 5 } = {}) {
  let tunda = 1500;
  for (let i = 0; ; i++) {
    if (pembatas) await pembatas.tunggu();
    let r;
    try { r = await ambil(url, { method: "POST", headers: { "content-type": "application/json", accept: "application/json" }, body: JSON.stringify(badan) }); }
    catch (e) {
      if (i + 1 >= percobaan) { pembatas?.catat?.(false, "jaringan"); throw new GalatSumber(`${nama}: jaringan gagal (${e.message})`, { dapatDiulang: true }); }
      pembatas?.ulangi?.("jaringan"); await tidur(tunda); tunda *= 2; continue;
    }
    if (r.status === 429 || r.status >= 500) {
      if (i + 1 >= percobaan) { pembatas?.catat?.(false, r.status); throw new GalatSumber(`${nama} menjawab ${r.status}`, { status: r.status, dapatDiulang: true }); }
      pembatas?.ulangi?.(r.status); await tidur(tunda); tunda *= 2; continue;
    }
    if (!r.ok) { pembatas?.catat?.(false, r.status); throw new GalatSumber(`${nama} menjawab ${r.status}`, { status: r.status }); }
    pembatas?.catat?.(true);
    const teks = await r.text();
    try { return JSON.parse(teks); } catch { throw new GalatSumber(`${nama}: jawaban bukan JSON`); }
  }
}

// ---------------------------------------------------------------------------
// Normalisasi

/** Stellar Horizon /payments → transfer baku. account_merge tidak membawa jumlah sehingga dilewati. */
export function dariHorizon(rekaman) {
  const out = [];
  for (const r of rekaman || []) {
    if (r.transaction_successful === false) continue;
    let dari, ke, jumlah, aset;
    if (r.type === "create_account") { dari = r.funder; ke = r.account; jumlah = Number(r.starting_balance); aset = "asli"; }
    else if (r.type === "payment" || r.type === "path_payment_strict_send" || r.type === "path_payment_strict_receive") {
      dari = r.from; ke = r.to; jumlah = Number(r.amount);
      aset = r.asset_type === "native" ? "asli" : `${r.asset_code}:${r.asset_issuer}`;
    } else continue;
    if (!dari || !ke || dari === ke || !(jumlah > 0)) continue;
    out.push({ rantai: "stellar", tx: r.transaction_hash, waktu: Math.floor(Date.parse(r.created_at) / 1000) || 0, blok: null, dari, ke, aset, simbol: aset === "asli" ? null : r.asset_code, jumlah });
  }
  return out;
}

/** XRPL account_tx (API v1 `tx` atau v2 `tx_json`) → transfer baku. Hanya Payment yang berhasil. */
export function dariXrpl(entri) {
  const out = [];
  for (const e of entri || []) {
    const tx = e.tx || e.tx_json;
    const meta = e.meta || e.metaData;
    if (!tx || tx.TransactionType !== "Payment" || meta?.TransactionResult !== "tesSUCCESS") continue;
    if (!tx.Account || !tx.Destination || tx.Account === tx.Destination) continue;
    let jml = meta.delivered_amount ?? meta.DeliveredAmount;
    if (jml == null || jml === "unavailable") jml = tx.Amount ?? tx.DeliverMax;
    let aset, jumlah, simbol = null;
    if (typeof jml === "string") { aset = "asli"; jumlah = Number(jml) / 1e6; }
    else if (jml && typeof jml === "object") { aset = `${jml.currency}:${jml.issuer}`; jumlah = Number(jml.value); simbol = kodeMataUangXrpl(jml.currency); }
    if (!(jumlah > 0)) continue;
    const tanggal = tx.date ?? e.date;
    out.push({ rantai: "xrpl", tx: tx.hash || e.hash, waktu: tanggal != null ? Number(tanggal) + EPOK_RIPPLE : 0, blok: tx.ledger_index ?? e.ledger_index ?? null, dari: tx.Account, ke: tx.Destination, aset, simbol, jumlah });
  }
  return out;
}

/** Kode mata uang XRPL: tiga huruf, atau 40 heksadesimal yang berisi teks ASCII (mis. RLUSD). */
export function kodeMataUangXrpl(c) {
  if (!c || c.length !== 40) return c || null;
  let s = "";
  for (let i = 0; i < 40; i += 2) { const b = parseInt(c.slice(i, i + 2), 16); if (b) s += String.fromCharCode(b); }
  return /^[\x20-\x7e]+$/.test(s) ? s : c;
}

/**
 * Algorand indexer → transfer baku. pay (ALGO, 6 desimal) dan axfer (ASA). ASA yang tidak ada di
 * konfigurasi aset dilewati karena desimalnya tidak diketahui. Transaksi dalam (inner-txns) ikut dibaca.
 */
export function dariAlgorand(txs, token = {}) {
  const out = [];
  const tambah = (t, induk, dari, ke, aset, mentah, desimal, simbol) => {
    const jumlah = Number(mentah) / 10 ** desimal;
    if (!dari || !ke || dari === ke || !(jumlah > 0)) return;
    out.push({ rantai: "algorand", tx: induk.id, waktu: Number(induk["round-time"]) || 0, blok: induk["confirmed-round"] ?? null, dari, ke, aset, simbol, jumlah });
  };
  const baca = (t, induk) => {
    if (t["tx-type"] === "pay") {
      const p = t["payment-transaction"] || {};
      tambah(t, induk, t.sender, p.receiver, "asli", p.amount, 6, null);
      if (p["close-amount"] > 0) tambah(t, induk, t.sender, p["close-remainder-to"], "asli", p["close-amount"], 6, null);
    } else if (t["tx-type"] === "axfer") {
      const a = t["asset-transfer-transaction"] || {};
      const id = String(a["asset-id"]);
      const tok = token[id];
      if (tok) {
        const dari = a.sender || t.sender;
        tambah(t, induk, dari, a.receiver, id, a.amount, tok.desimal ?? 6, tok.simbol);
        if (a["close-amount"] > 0) tambah(t, induk, dari, a["close-to"], id, a["close-amount"], tok.desimal ?? 6, tok.simbol);
      }
    }
    for (const d of t["inner-txns"] || []) baca(d, induk);
  };
  for (const t of txs || []) baca(t, t);
  return out;
}

/**
 * Kredensial stake yang sama: alamat Cardano berbasis kunci (addr1q…) membawa kredensial pembayaran dan
 * kredensial stake. Alamat lain yang memakai kredensial stake yang sama dengan wallet milik entitas
 * hampir selalu berasal dari wallet yang sama. Alamat skrip (kontrak, DEX) tidak ikut dinilai.
 */
export function rekanStakeKoios(txs, milik) {
  const stakeMilik = new Set();
  const semua = (t) => [...(t.inputs || []), ...(t.outputs || [])];
  for (const t of txs || []) for (const o of semua(t)) if (milik.has(o.payment_addr?.bech32) && o.stake_addr) stakeMilik.add(o.stake_addr);
  const out = [];
  if (!stakeMilik.size) return out;
  for (const t of txs || []) for (const o of semua(t)) {
    const a = o.payment_addr?.bech32;
    if (!a || milik.has(a) || !o.stake_addr || !stakeMilik.has(o.stake_addr) || !/^addr1q/.test(a)) continue;
    out.push({ alamat: a, tx: t.tx_hash, jenis: "stake-sama" });
  }
  return out;
}

/** Koios tx_info → satu transfer bersih per transaksi relatif terhadap himpunan alamat milik (ADA saja). */
export function dariKoios(txs, milik) {
  const punya = (a) => milik.has(a);
  const out = [];
  for (const t of txs || []) {
    let masuk = 0, keluar = 0;
    const alamatOut = (t.outputs || []).map((o) => o.payment_addr?.bech32);
    const alamatIn = (t.inputs || []).map((o) => o.payment_addr?.bech32);
    for (const o of t.outputs || []) if (punya(o.payment_addr?.bech32)) masuk += Number(o.value) || 0;
    for (const o of t.inputs || []) if (punya(o.payment_addr?.bech32)) keluar += Number(o.value) || 0;
    const bersih = masuk - keluar;
    if (!bersih) continue;
    const entitas = [...alamatIn, ...alamatOut].find(punya);
    const lawan = bersih > 0
      ? alamatIn.find((a) => a && !punya(a))
      : (t.outputs || []).filter((o) => o.payment_addr?.bech32 && !punya(o.payment_addr.bech32)).sort((a, b) => Number(b.value) - Number(a.value))[0]?.payment_addr.bech32;
    out.push({
      rantai: "cardano", tx: t.tx_hash, waktu: Number(t.tx_timestamp) || 0, blok: t.block_height ?? null,
      dari: bersih > 0 ? lawan || "tak-diketahui" : entitas, ke: bersih > 0 ? entitas : lawan || "tak-diketahui",
      aset: "asli", jumlah: Math.abs(bersih) / 1e6,
    });
  }
  return out;
}

// ---------------------------------------------------------------------------
// Klien

/** Esplora (litecoinspace.org). Mundur dari transaksi terbaru, lalu maju sampai txid terbaru yang tersimpan. */
export function esplora({ ambil = fetch, pembatas, dasar = "https://litecoinspace.org/api", rantai = "litecoin", desimal = 8 }) {
  const txs = (alamat, setelah) => panggil(ambil, `${dasar}/address/${alamat}/txs/chain${setelah ? `/${setelah}` : ""}`, { pembatas });
  const ubah = (daftar, milik) => dariMempool(daftar, milik, rantai, desimal);
  // Input bersama (common-input-ownership): alamat lain yang dibelanjakan dalam transaksi yang sama
  // dengan wallet milik entitas dikendalikan pemilik yang sama, kecuali transaksi yang mirip CoinJoin.
  const rekanDari = (daftar, milik) => {
    const out = [];
    for (const t of daftar) {
      if (t.status && t.status.confirmed === false) continue;
      if (miripCoinjoin(t)) continue;
      const masukan = [...new Set((t.vin || []).map((i) => i.prevout?.scriptpubkey_address).filter(Boolean))];
      if (!masukan.some((a) => milik.has(a))) continue;
      for (const a of masukan) if (!milik.has(a)) out.push({ alamat: a, tx: t.txid, jenis: "input-bersama" });
    }
    return out;
  };
  return {
    nama: "esplora",
    async langkah(alamat, st, { milik = new Set([alamat]) } = {}) {
      if (!st.mundurSelesai) {
        const d = await txs(alamat, st.terlama);
        if (!st.terbaru && d[0]) st.terbaru = d[0].txid;
        if (d.length) st.terlama = d[d.length - 1].txid;
        if (d.length < 25) st.mundurSelesai = true;
        return { transfer: ubah(d, milik), rekan: rekanDari(d, milik), tuntas: st.mundurSelesai };
      }
      const m = (st.maju ||= { setelah: null, puncak: null });
      const d = await txs(alamat, m.setelah);
      if (!m.setelah && d[0]) m.puncak = d[0].txid;
      const baru = [];
      let ketemu = d.length < 25;
      for (const t of d) { if (t.txid === st.terbaru) { ketemu = true; break; } baru.push(t); }
      if (ketemu) { if (m.puncak) st.terbaru = m.puncak; st.maju = null; }
      else m.setelah = d[d.length - 1].txid;
      return { transfer: ubah(baru, milik), rekan: rekanDari(baru, milik), tuntas: ketemu };
    },
    async riwayat(alamat, halaman) {
      const out = [], st = {};
      for (let i = 0; i < halaman * 4; i++) { const h = await this.langkah(alamat, st); out.push(...h.transfer); if (h.tuntas) break; }
      return out;
    },
  };
}

/** Stellar Horizon. Urut naik dengan kursor, sehingga jalan berikutnya cukup melanjutkan kursor terakhir. */
export function horizon({ ambil = fetch, pembatas, dasar = "https://horizon.stellar.org", batas = 200 }) {
  const hal = async (alamat, { kursor, urut = "asc" }) => {
    const q = new URLSearchParams({ order: urut, limit: String(batas) });
    if (kursor) q.set("cursor", kursor);
    try {
      const j = await panggil(ambil, `${dasar}/accounts/${alamat}/payments?${q}`, { pembatas });
      return j?._embedded?.records || [];
    } catch (e) {
      if (e instanceof GalatSumber && e.status === 404) return []; // akun belum pernah didanai
      throw e;
    }
  };
  return {
    nama: "horizon",
    async langkah(alamat, st) {
      const r = await hal(alamat, { kursor: st.kursor });
      if (r.length) st.kursor = r[r.length - 1].paging_token;
      return { transfer: dariHorizon(r), tuntas: r.length < batas };
    },
    async riwayat(alamat, halaman) {
      const out = [];
      let kursor = null;
      for (let i = 0; i < halaman; i++) {
        const r = await hal(alamat, { kursor, urut: "desc" });
        out.push(...dariHorizon(r));
        if (r.length < batas) break;
        kursor = r[r.length - 1].paging_token;
      }
      return out;
    },
  };
}

/** XRP Ledger JSON-RPC (klaster riwayat penuh). Maju dari ledger tertua dengan marker. */
export function xrpl({ ambil = fetch, pembatas, dasar = "https://xrplcluster.com/", batas = 100 }) {
  const accountTx = async (p) => {
    let j, r;
    // xrplcluster.com membatasi "units" per 10 detik dan menyebut lama tunggu di pesannya
    for (let i = 0; ; i++) {
      j = await kirim(ambil, dasar, { method: "account_tx", params: [p] }, { pembatas, nama: "XRPL" });
      r = j?.result || {};
      const pesan = String(r.error_message || r.error || j?.error || "");
      if (r.status !== "error" && !/rate limit/i.test(pesan)) break;
      if (!/rate limit|slowDown|tooBusy/i.test(pesan) || i >= 6) break;
      const ms = Number((pesan.match(/retry in ~?(\d+)\s*ms/i) || [])[1]) || 10000;
      pembatas?.ulangi?.(429);
      await tidur(Math.min(ms + 500, 30000));
    }
    if (r.status === "error" || (!r.transactions && /rate limit/i.test(String(j?.error || "")))) {
      if (r.error === "actNotFound") return { transactions: [], kosong: true };
      throw new GalatSumber(`XRPL: ${r.error_message || r.error}`, { status: r.error === "slowDown" ? 429 : r.error, dapatDiulang: r.error === "slowDown" || r.error === "tooBusy" });
    }
    return r;
  };
  return {
    nama: "xrpl",
    async langkah(alamat, st) {
      const p = { account: alamat, forward: true, limit: batas, ledger_index_min: st.min ?? -1, ledger_index_max: -1 };
      if (st.marker) p.marker = st.marker;
      let r;
      try { r = await accountTx(p); }
      catch (e) { if (e.status === "lgrIdxsInvalid") return { transfer: [], tuntas: true }; throw e; }
      if (r.marker) { st.marker = r.marker; return { transfer: dariXrpl(r.transactions), tuntas: false }; }
      st.marker = null;
      if (Number.isFinite(r.ledger_index_max)) st.min = r.ledger_index_max + 1;
      return { transfer: dariXrpl(r.transactions), tuntas: true };
    },
    async riwayat(alamat, halaman) {
      const out = [];
      let marker;
      for (let i = 0; i < halaman; i++) {
        const r = await accountTx({ account: alamat, forward: false, limit: batas, ...(marker ? { marker } : {}) });
        out.push(...dariXrpl(r.transactions));
        if (!r.marker) break;
        marker = r.marker;
      }
      return out;
    },
  };
}

/**
 * Algorand indexer. Jawaban urut dari yang terbaru. Mundur dengan next-token sampai transaksi pertama;
 * sesudahnya maju dengan min-round = ronde terbaru yang tersimpan, transaksi pada ronde itu yang sudah
 * tercatat disaring lewat 'terlihat'.
 */
export function algorand({ ambil = fetch, pembatas, dasar = "https://mainnet-idx.algonode.cloud", batas = 500, token = {} }) {
  const hal = (alamat, { next, minRound } = {}) => {
    const q = new URLSearchParams({ address: alamat, limit: String(batas) });
    if (next) q.set("next", next);
    if (minRound) q.set("min-round", String(minRound));
    return panggil(ambil, `${dasar}/v2/transactions?${q}`, { pembatas });
  };
  const ronde = (t) => Number(t["confirmed-round"]) || 0;
  return {
    nama: "algonode",
    async langkah(alamat, st) {
      st.terlihat ||= [];
      if (!st.mundurSelesai) {
        const j = await hal(alamat, { next: st.next });
        const txs = j.transactions || [];
        if (!st.puncak && txs[0]) st.puncak = ronde(txs[0]);
        st.terlihat = [...new Set([...st.terlihat, ...txs.filter((t) => ronde(t) === st.puncak).map((t) => t.id)])].slice(-500);
        st.next = j["next-token"] || null;
        if (!st.next || txs.length < batas) st.mundurSelesai = true;
        return { transfer: dariAlgorand(txs, token), tuntas: st.mundurSelesai };
      }
      if (!st.puncak) return { transfer: [], tuntas: true };
      const m = (st.maju ||= { next: null, puncak: null, terlihat: [] });
      const j = await hal(alamat, { next: m.next, minRound: st.puncak });
      const txs = j.transactions || [];
      if (!m.next && txs[0]) m.puncak = ronde(txs[0]);
      m.terlihat = [...new Set([...m.terlihat, ...txs.filter((t) => ronde(t) === m.puncak).map((t) => t.id)])].slice(-500);
      const lama = new Set(st.terlihat);
      const baru = txs.filter((t) => !(ronde(t) === st.puncak && lama.has(t.id)));
      const selesai = !j["next-token"] || txs.length < batas;
      if (selesai) {
        if (m.puncak && m.puncak !== st.puncak) { st.puncak = m.puncak; st.terlihat = m.terlihat; }
        else st.terlihat = [...new Set([...st.terlihat, ...m.terlihat])].slice(-500);
        st.maju = null;
      } else m.next = j["next-token"];
      return { transfer: dariAlgorand(baru, token), tuntas: selesai };
    },
    async riwayat(alamat, halaman) {
      const out = [];
      let next;
      for (let i = 0; i < halaman; i++) {
        const j = await hal(alamat, { next });
        out.push(...dariAlgorand(j.transactions || [], token));
        next = j["next-token"];
        if (!next || (j.transactions || []).length < batas) break;
      }
      return out;
    },
  };
}

/**
 * Cardano lewat Koios. Daftar hash transaksi diambil urut naik dari tinggi blok terakhir (inklusif),
 * lalu rinciannya dibaca 10 hash per permintaan agar badan permintaan tetap di bawah 1 KB.
 */
export function koios({ ambil = fetch, pembatas, dasar = "https://api.koios.rest/api/v1", perTx = 10, batasDaftar = 1000 }) {
  const daftar = (alamat, tinggi, urut = "asc", batas = batasDaftar) =>
    kirim(ambil, `${dasar}/address_txs?order=block_height.${urut}&limit=${batas}`, { _addresses: [alamat], _after_block_height: tinggi || 0 }, { pembatas, nama: "Koios" });
  const rinci = (hash) => kirim(ambil, `${dasar}/tx_info`, { _tx_hashes: hash, _inputs: true }, { pembatas, nama: "Koios" });
  return {
    nama: "koios",
    async langkah(alamat, st, { milik = new Set([alamat]) } = {}) {
      st.antrian ||= []; st.terlihat ||= []; st.tinggi ||= 0;
      if (!st.antrian.length) {
        const r = await daftar(alamat, st.tinggi);
        const lihat = new Set(st.terlihat);
        st.antrian = (r || []).filter((x) => !(x.block_height === st.tinggi && lihat.has(x.tx_hash))).map((x) => [x.tx_hash, x.block_height]);
        st.daftarPenuh = (r || []).length >= batasDaftar;
        if (!st.antrian.length) return { transfer: [], tuntas: true };
        return { transfer: [], tuntas: false };
      }
      const ambilan = st.antrian.splice(0, perTx);
      const tx = await rinci(ambilan.map((x) => x[0]));
      const maks = Math.max(...ambilan.map((x) => x[1]));
      const diMaks = ambilan.filter((x) => x[1] === maks).map((x) => x[0]);
      st.terlihat = maks === st.tinggi ? [...new Set([...st.terlihat, ...diMaks])] : diMaks;
      st.tinggi = maks;
      return { transfer: dariKoios(tx, milik), rekan: rekanStakeKoios(tx, milik), tuntas: !st.antrian.length && !st.daftarPenuh };
    },
    async riwayat(alamat, halaman) {
      const r = await daftar(alamat, 0, "desc", Math.min(200, 50 * halaman));
      const out = [];
      const milik = new Set([alamat]);
      for (let i = 0; i < r.length; i += perTx) out.push(...dariKoios(await rinci(r.slice(i, i + perTx).map((x) => x.tx_hash)), milik));
      return out;
    },
  };
}

const PEMBUAT = { litecoinspace: esplora, horizon, xrpl, algonode: algorand, koios };

/**
 * Klien per chain menurut `sumber` di aset.json. `pembatas(nama)` memberi pembatas laju per penyedia.
 * Token Algorand (ASA) diambil dari konfigurasi agar desimalnya diketahui.
 */
export function klienRantaiLain({ aset, ambil = fetch, pembatas }) {
  const out = {};
  for (const [rantai, r] of Object.entries(aset.rantai)) {
    const buat = PEMBUAT[r.sumber];
    if (!buat) continue;
    out[rantai] = buat({ ambil, pembatas: typeof pembatas === "function" ? pembatas(r.sumber) : pembatas, rantai, desimal: r.asli?.desimal, token: r.token || {}, ...(r.dasar_api ? { dasar: r.dasar_api } : {}) });
    out[rantai].penyedia = r.sumber;
    out[rantai].utxo = r.jenis === "utxo";
  }
  return out;
}
