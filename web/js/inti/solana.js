// Solana: klien riwayat transfer dan normalisasinya ke bentuk transfer baku Rasi
// { rantai, tx, waktu, blok, dari, ke, aset, simbol, jumlah }.
//
// Dua penyedia gratis:
// - Helius Wallet API `GET /v1/wallet/{alamat}/transfers` (paket Free, 1 juta kredit per bulan, 100
//   kredit per permintaan, paling banyak 100 transfer per halaman, urut dari yang terbaru dengan
//   kursor). Jawaban sudah berupa transfer masuk/keluar beserta counterparty dan jumlah yang sudah
//   dibagi desimal (helius.dev/docs/wallet-api/transfers, dibaca 17 Desember 2026).
// - Alchemy Solana RPC: `getSignaturesForAddress` (40 CU per panggilan, sampai 1.000 tanda tangan)
//   lalu `getTransaction` berformat jsonParsed (40 CU per transaksi). Lebih mahal per transfer,
//   dipakai bila HELIUS_API_KEY tidak ada atau jatah Helius pada jalan itu habis.
//
// Koin asli SOL dicatat sebagai aset "asli"; token SPL memakai alamat mint sebagai `aset`.

import { GalatSumber, panggil } from "./sumber.js";

export const MINT_SOL = new Set(["11111111111111111111111111111111", "So11111111111111111111111111111111111111111", "So11111111111111111111111111111111111111112"]);
const tidur = (ms) => new Promise((r) => setTimeout(r, ms));

/** Transfer Helius (relatif terhadap `alamat`) → transfer baku. */
export function dariHeliusTransfers(alamat, data) {
  const out = [];
  for (const t of data || []) {
    const jumlah = Number(t.amount);
    if (!t.signature || !t.counterparty || !(jumlah > 0)) continue;
    const masuk = t.direction === "in";
    out.push({
      rantai: "solana", tx: t.signature, waktu: Number(t.timestamp) || 0, blok: t.slot ?? null,
      dari: masuk ? t.counterparty : alamat, ke: masuk ? alamat : t.counterparty,
      aset: MINT_SOL.has(t.mint) || !t.mint ? "asli" : t.mint, simbol: t.symbol || null, jumlah,
    });
  }
  return out;
}

/**
 * Transaksi jsonParsed (Solana RPC) → transfer yang melibatkan `alamat`.
 * Instruksi system `transfer` (SOL) dan spl-token `transfer`/`transferChecked`, termasuk instruksi
 * dalam (inner). Akun token diterjemahkan ke pemiliknya lewat pre/postTokenBalances.
 */
export function dariTransaksiParsed(alamat, tx) {
  if (!tx || tx.meta?.err) return [];
  const kunciAkun = (tx.transaction?.message?.accountKeys || []).map((k) => (typeof k === "string" ? k : k.pubkey));
  const pemilik = new Map(), mintAkun = new Map(), desimal = new Map();
  for (const b of [...(tx.meta?.preTokenBalances || []), ...(tx.meta?.postTokenBalances || [])]) {
    const akun = kunciAkun[b.accountIndex];
    if (!akun) continue;
    if (b.owner) pemilik.set(akun, b.owner);
    if (b.mint) mintAkun.set(akun, b.mint);
    if (b.uiTokenAmount?.decimals != null) desimal.set(b.mint, b.uiTokenAmount.decimals);
  }
  const instruksi = [...(tx.transaction?.message?.instructions || []), ...(tx.meta?.innerInstructions || []).flatMap((x) => x.instructions || [])];
  const out = [];
  const tanda = tx.transaction?.signatures?.[0];
  for (const ins of instruksi) {
    const p = ins.parsed;
    if (!p || typeof p !== "object") continue;
    const i = p.info || {};
    let dari, ke, aset, jumlah;
    if (ins.program === "system" && p.type === "transfer") {
      dari = i.source; ke = i.destination; aset = "asli"; jumlah = Number(i.lamports) / 1e9;
    } else if ((ins.program === "spl-token" || ins.program === "spl-token-2022") && (p.type === "transfer" || p.type === "transferChecked")) {
      const mint = i.mint || mintAkun.get(i.source) || mintAkun.get(i.destination);
      if (!mint) continue;
      dari = pemilik.get(i.source) || i.authority || i.source;
      ke = pemilik.get(i.destination) || i.destination;
      aset = MINT_SOL.has(mint) ? "asli" : mint;
      jumlah = i.tokenAmount ? Number(i.tokenAmount.uiAmountString ?? i.tokenAmount.uiAmount) : Number(i.amount) / 10 ** (desimal.get(mint) ?? 0);
    } else continue;
    if (!(jumlah > 0) || (dari !== alamat && ke !== alamat) || dari === ke) continue;
    out.push({ rantai: "solana", tx: tanda, waktu: Number(tx.blockTime) || 0, blok: tx.slot ?? null, dari, ke, aset, simbol: null, jumlah });
  }
  return out;
}

/** Helius Wallet API. `halaman(alamat, kursor)` → { transfer, kursor, adaLagi }. */
export function helius({ kunci, ambil = fetch, pembatas }) {
  if (!kunci) return null;
  return {
    nama: "helius",
    async halaman(alamat, kursor = null, batas = 100) {
      const q = new URLSearchParams({ "api-key": kunci, limit: String(batas) });
      if (kursor) q.set("cursor", kursor);
      const j = await panggil(ambil, `https://mainnet.helius-rpc.com/v1/wallet/${encodeURIComponent(alamat)}/transfers?${q}`, { pembatas, percobaan: 4, jedaBatas: 3000 });
      const data = j?.data || j?.transfers || [];
      return { transfer: dariHeliusTransfers(alamat, data), mentah: data, kursor: j?.pagination?.nextCursor || null, adaLagi: Boolean(j?.pagination?.hasMore) };
    },
  };
}

/** Alchemy Solana RPC. */
export function alchemySolana({ kunci, ambil = fetch, pembatas, percobaan = 4 }) {
  if (!kunci) return null;
  const url = `https://solana-mainnet.g.alchemy.com/v2/${kunci}`;
  const rpc = async (method, params) => {
    let tunda = 1500;
    for (let i = 0; ; i++) {
      if (pembatas) await pembatas.tunggu();
      let r;
      try { r = await ambil(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: 1, jsonrpc: "2.0", method, params }) }); }
      catch (e) { if (i + 1 >= percobaan) { pembatas?.catat?.(false, "jaringan"); throw new GalatSumber(`Alchemy Solana: jaringan gagal (${e.message})`, { dapatDiulang: true }); } pembatas?.ulangi?.("jaringan"); await tidur(tunda); tunda *= 2; continue; }
      if (r.status === 429 || r.status >= 500) {
        if (i + 1 >= percobaan) { pembatas?.catat?.(false, r.status); throw new GalatSumber(`Alchemy Solana menjawab ${r.status}`, { status: r.status === 429 ? "laju" : r.status, dapatDiulang: true }); }
        pembatas?.ulangi?.(r.status); await tidur(tunda); tunda *= 2; continue;
      }
      if (r.status === 401 || r.status === 403) { pembatas?.catat?.(false, r.status); throw new GalatSumber(`Alchemy menolak kunci (${r.status})`, { status: r.status }); }
      const j = await r.json().catch(() => null);
      if (j?.error) { pembatas?.catat?.(false, "rpc"); throw new GalatSumber(`Alchemy Solana: ${j.error.message || "galat"}`, { status: /capacity|limit|exceeded/i.test(j.error.message || "") ? "kuota" : undefined }); }
      pembatas?.catat?.(true);
      return j?.result;
    }
  };
  return {
    nama: "alchemy_solana",
    /** Tanda tangan transaksi berhasil, terbaru dahulu. */
    async tanda(alamat, { sebelum, sampai, batas = 1000 } = {}) {
      const opsi = { limit: batas, commitment: "finalized" };
      if (sebelum) opsi.before = sebelum;
      if (sampai) opsi.until = sampai;
      const h = await rpc("getSignaturesForAddress", [alamat, opsi]);
      return (h || []).filter((x) => !x.err);
    },
    async transaksi(tanda) {
      return rpc("getTransaction", [tanda, { encoding: "jsonParsed", maxSupportedTransactionVersion: 0, commitment: "finalized" }]);
    },
  };
}
