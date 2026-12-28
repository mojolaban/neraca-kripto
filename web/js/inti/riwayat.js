// Riwayat ringkas satu alamat (beberapa halaman per aliran). Dipakai pipeline
// tahap B dan halaman Jelajah di peramban.
import { GalatSumber } from "./sumber.js";
import { dariEtherscanTx, dariEtherscanToken, dariTronTrc20, dariTronTrx, dariMempool } from "./normalisasi.js";
import { dariTransaksiParsed } from "./solana.js";


/** Ambil riwayat ringkas satu counterparty (paling banyak `halaman` halaman per aliran). */
export async function riwayatPihak({ rantai, alamat, aset, klien, halaman, kabar = () => {} }) {
  const out = [];
  if (aset?.rantai?.[rantai]?.jenis === "evm") {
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
  } else if (rantai === "solana") {
    // Helius: halaman transfer berisi sampai 100 baris; cadangan Alchemy: tanda tangan lalu transaksinya.
    const lewatAlchemy = async () => {
      const tanda = await klien.solAl.tanda(alamat, { batas: Math.min(1000, 25 * halaman) });
      for (const x of tanda) { out.push(...dariTransaksiParsed(alamat, await klien.solAl.transaksi(x.signature))); kabar(out.length); }
    };
    if (klien.sol) {
      try {
        let kursor = null;
        for (let i = 0; i < halaman; i++) {
          const h = await klien.sol.halaman(alamat, kursor);
          out.push(...h.transfer); kabar(out.length);
          if (!h.adaLagi || !h.kursor) break;
          kursor = h.kursor;
        }
      } catch (e) {
        // jatah Helius habis atau penyedia menolak: ulang dari awal lewat Alchemy agar tidak ganda
        if (!klien.solAl || !(e?.status === "kuota" || e?.status === "tak-terjangkau" || e?.dapatDiulang)) throw e;
        out.length = 0;
        klien.saatBeralih?.(e, "Alchemy Solana", "solana");
        await lewatAlchemy();
      }
    } else if (klien.solAl) await lewatAlchemy();
    else throw new GalatSumber("Tanpa kunci Helius atau Alchemy untuk Solana", { status: "tanpa-kunci" });
  } else if (klien.lain?.[rantai]) {
    // Litecoin, Stellar, XRP Ledger, Algorand, Cardano (rantailain.js)
    out.push(...await klien.lain[rantai].riwayat(alamat, halaman));
    kabar(out.length);
  } else if (rantai === "bitcoin") {
    // Esplora (mempool.space/blockstream.info) → blockchain.info → BlockCypher. Setiap cadangan
    // mengulang dari tx terbaru, jadi hasil penyedia sebelumnya dibuang agar tidak ganda.
    const milik = new Set([alamat]);
    const bolehPindah = (e) => e?.dapatDiulang || e?.status === "tak-terjangkau" || e?.status === "kuota";
    const tangga = [
      ["Esplora", async () => {
        let setelah;
        for (let i = 0; i < halaman * 4; i++) {
          const txs = await klien.mp.txs(alamat, setelah);
          out.push(...dariMempool(txs, milik)); kabar(out.length);
          if (txs.length < 25) break;
          setelah = txs[txs.length - 1].txid;
        }
      }],
      klien.bci && ["blockchain.info", async () => {
        for (let i = 0, offset = 0; i < halaman * 2; i++) {
          const h = await klien.bci.rawaddr(alamat, offset);
          out.push(...dariMempool(h.txs, milik)); kabar(out.length);
          offset += h.txs.length;
          if (h.txs.length < 50 || offset >= h.n_tx) break;
        }
      }],
      klien.bcy && ["BlockCypher", async () => {
        const lihat = new Set();
        let sebelum;
        for (let i = 0; i < halaman * 2; i++) {
          const h = await klien.bcy.alamat(alamat, sebelum);
          const konf = h.txs.filter((t) => t.status.confirmed && !lihat.has(t.txid));
          konf.forEach((t) => lihat.add(t.txid));
          out.push(...dariMempool(konf, milik)); kabar(out.length);
          if (!h.adaLagi || !konf.length) break;
          const akhir = konf[konf.length - 1].status.block_height;
          sebelum = konf[0].status.block_height === akhir ? akhir : akhir + 1;
        }
      }],
    ].filter(Boolean);
    for (let i = 0; i < tangga.length; i++) {
      try { await tangga[i][1](); break; } catch (e) {
        if (i === tangga.length - 1 || !bolehPindah(e)) throw e;
        out.length = 0;
        klien.saatBeralih?.(e, tangga[i + 1][0], rantai);
      }
    }
  } else if (aset?.rantai?.[rantai]) {
    throw new GalatSumber(`Penyedia riwayat ${rantai} tidak tersedia`, { status: "tanpa-kunci" });
  }
  return out;
}

