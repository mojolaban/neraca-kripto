// Ubah jawaban mentah penyedia menjadi transfer baku:
// { chain, tx, waktu (detik Unix), blok, dari, ke, aset, simbol, jumlah }
// `aset` = "asli" untuk koin asli jaringan, atau alamat kontrak token.

import { normal, tronDariHex } from "./kode.js";

const angka = (s, desimal) => {
  const t = String(s ?? "0");
  if (!/^\d+$/.test(t)) return Number(t) / 10 ** desimal;
  if (t.length <= 15) return Number(t) / 10 ** desimal;
  // hindari kehilangan presisi kasar untuk bilangan sangat besar
  const potong = t.length - desimal;
  const kepala = potong > 0 ? t.slice(0, potong) : "0";
  const ekor = (potong > 0 ? t.slice(potong) : t.padStart(desimal, "0")).slice(0, 8);
  return Number(`${kepala}.${ekor}`);
};

export function dariEtherscanTx(rantai, baris, desimalAsli = 18) {
  return baris
    .filter((b) => b.isError !== "1" && b.txreceipt_status !== "0" && String(b.value) !== "0")
    .map((b) => ({
      rantai, tx: b.hash, waktu: Number(b.timeStamp), blok: Number(b.blockNumber),
      dari: normal(b.from), ke: normal(b.to || b.contractAddress), aset: "asli", jumlah: angka(b.value, desimalAsli),
    }));
}

export function dariEtherscanToken(rantai, baris) {
  return baris
    .filter((b) => String(b.value) !== "0")
    .map((b) => ({
      rantai, tx: b.hash, waktu: Number(b.timeStamp), blok: Number(b.blockNumber),
      dari: normal(b.from), ke: normal(b.to), aset: normal(b.contractAddress), simbol: b.tokenSymbol,
      jumlah: angka(b.value, Number(b.tokenDecimal || 0)),
    }));
}

export function dariTronTrc20(json) {
  // TronGrid ikut mengembalikan peristiwa Approval (izin pakai, sering bernilai maksimum uint256).
  // Itu bukan perpindahan dana, jadi hanya peristiwa Transfer yang dipakai.
  return (json?.data || []).filter((d) => !d.type || d.type === "Transfer").map((d) => ({
    rantai: "tron", tx: d.transaction_id, waktu: Math.floor(Number(d.block_timestamp) / 1000), blok: null,
    dari: d.from, ke: d.to, aset: d.token_info?.address, simbol: d.token_info?.symbol,
    jumlah: angka(d.value, Number(d.token_info?.decimals ?? 6)),
  })).filter((t) => t.jumlah > 0 && t.aset);
}

/** Transaksi TRX asli: hanya TransferContract yang berhasil. */
export function dariTronTrx(json) {
  const out = [];
  for (const d of json?.data || []) {
    const k = d.raw_data?.contract?.[0];
    if (!k || k.type !== "TransferContract") continue;
    if (d.ret?.[0]?.contractRet && d.ret[0].contractRet !== "SUCCESS") continue;
    const v = k.parameter?.value || {};
    if (!v.amount) continue;
    out.push({
      rantai: "tron", tx: d.txID, waktu: Math.floor(Number(d.block_timestamp) / 1000), blok: d.blockNumber ?? null,
      dari: v.owner_address?.startsWith("41") ? tronDariHex(v.owner_address) : v.owner_address,
      ke: v.to_address?.startsWith("41") ? tronDariHex(v.to_address) : v.to_address,
      aset: "asli", jumlah: Number(v.amount) / 1e6,
    });
  }
  return out;
}

/**
 * Transaksi Bitcoin dari sudut pandang himpunan alamat `milik` (satu entitas).
 * Model UTXO tidak punya pasangan pengirim-penerima tunggal; kami memakai:
 * - arus masuk bersih: counterparty = alamat input pertama yang bukan milik entitas;
 * - arus keluar bersih: counterparty = output terbesar yang bukan milik entitas.
 */
export function dariMempool(txs, milik, rantai = "bitcoin", desimal = 8) {
  const punya = (a) => milik.has(a);
  const out = [];
  for (const t of txs || []) {
    if (!t.status?.confirmed) continue;
    let masuk = 0, keluar = 0;
    for (const v of t.vout || []) if (punya(v.scriptpubkey_address)) masuk += v.value;
    for (const i of t.vin || []) if (punya(i.prevout?.scriptpubkey_address)) keluar += i.prevout.value;
    const bersih = masuk - keluar;
    if (bersih === 0) continue;
    const entitas = [...(t.vin || []).map((i) => i.prevout?.scriptpubkey_address), ...(t.vout || []).map((v) => v.scriptpubkey_address)].find(punya);
    let lawan;
    if (bersih > 0) lawan = (t.vin || []).map((i) => i.prevout?.scriptpubkey_address).find((a) => a && !punya(a));
    else lawan = (t.vout || []).filter((v) => v.scriptpubkey_address && !punya(v.scriptpubkey_address)).sort((a, b) => b.value - a.value)[0]?.scriptpubkey_address;
    out.push({
      rantai, tx: t.txid, waktu: t.status.block_time, blok: t.status.block_height,
      dari: bersih > 0 ? lawan || "tak-diketahui" : entitas, ke: bersih > 0 ? entitas : lawan || "tak-diketahui",
      aset: "asli", jumlah: Math.abs(bersih) / 10 ** desimal,
    });
  }
  return out;
}
