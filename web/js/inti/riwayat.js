// Riwayat ringkas satu alamat (beberapa halaman per aliran). Dipakai pipa
// tahap B dan halaman Jelajah di peramban.
import { GalatSumber } from "./sumber.js";
import { dariEtherscanTx, dariEtherscanToken, dariTronTrc20, dariTronTrx, dariMempool } from "./normalisasi.js";

const EVM = ["ethereum", "polygon", "arbitrum"];

/** Ambil riwayat ringkas satu pihak lawan (paling banyak `halaman` halaman per aliran). */
export async function riwayatPihak({ rantai, alamat, aset, klien, halaman, kabar = () => {} }) {
  const out = [];
  if (EVM.includes(rantai)) {
    if (!klien.es) throw new GalatSumber("Tanpa kunci Etherscan", { status: "tanpa-kunci" });
    const r = aset.rantai[rantai];
    for (const [aksi, ubah] of [["txlist", (b) => dariEtherscanTx(rantai, b, r.asli.desimal)], ["tokentx", (b) => dariEtherscanToken(rantai, b)]]) {
      let blok = 0;
      for (let i = 0; i < halaman; i++) {
        const b = await klien.es[aksi](r.chainid, alamat, blok);
        out.push(...ubah(b));
        kabar(out.length);
        if (b.length < 10000) break;
        blok = Number(b[b.length - 1].blockNumber) + 1;
      }
    }
  } else if (rantai === "tron") {
    for (const [aksi, ubah] of [["trc20", dariTronTrc20], ["trx", dariTronTrx]]) {
      let sidik;
      for (let i = 0; i < halaman; i++) {
        const j = await klien.tg[aksi](alamat, undefined, sidik);
        out.push(...ubah(j));
        kabar(out.length);
        sidik = j?.meta?.fingerprint;
        if (!sidik) break;
      }
    }
  } else if (rantai === "bitcoin") {
    let setelah;
    const milik = new Set([alamat]);
    for (let i = 0; i < halaman * 4; i++) {
      const txs = await klien.mp.txs(alamat, setelah);
      out.push(...dariMempool(txs, milik));
      kabar(out.length);
      if (txs.length < 25) break;
      setelah = txs[txs.length - 1].txid;
    }
  }
  return out;
}

