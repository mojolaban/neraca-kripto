// Pembuat fixture sintetis. Semua alamat di bawah ini rekaan (bukan dompet nyata)
// dan disusun agar setiap heuristik teruji. Jalankan: node tests/fixture/buat.mjs
//
// Skenario Ethereum 2024 untuk dompet pedagang Indonesia A (label indodax):
//   B   = dompet Binance (berlabel)            → arus lintas batas berlabel
//   DEP = alamat setoran A (tak berlabel)      → diterima dari U1 (10×, jam WIB), diteruskan ke A
//   OUT = alamat setoran Binance (tak berlabel) → menerima dari A, meneruskan ke B
//   P   = dompet pribadi (tak berlabel)        → menerima dari A, menyetor IDRT ke A

import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const DIR = dirname(fileURLToPath(import.meta.url));
const pad = (awal, akhir) => `0x${awal}${"0".repeat(40 - awal.length - String(akhir).length)}${akhir}`;
export const ALAMAT = {
  A: pad("1d", 1), B: pad("b1", 2), DEP: pad("de", 3), U1: pad("05", 4), OUT: pad("0a", 5), P: pad("09", 6),
  TA: "TSintetisIndodaxTron11111111111111", TB: "TSintetisBinanceTron11111111111111", TU: "TSintetisPenggunaTron1111111111111",
};
const { A, B, DEP, U1, OUT, P, TA, TB, TU } = ALAMAT;
const USDT = "0xdac17f958d2ee523a2206206994597c13d831ec7";
const IDRT = "0x998ffe1e43facffb941dc337dd0468d52ba5b48a";
const TUSDT = "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t";
const detik = (iso) => String(Math.floor(Date.parse(iso) / 1000));
const wei = (eth) => (BigInt(Math.round(eth * 1e6)) * 10n ** 12n).toString();
let n = 0;
const hash = () => `0x${(++n).toString(16).padStart(64, "0")}`;

const tx = (blok, iso, dari, ke, eth, gagal = false) => ({
  blockNumber: String(blok), timeStamp: detik(iso), hash: hash(), from: dari, to: ke, value: wei(eth),
  contractAddress: "", isError: gagal ? "1" : "0", txreceipt_status: gagal ? "0" : "1",
});
const tok = (blok, iso, dari, ke, kontrak, simbol, desimal, jumlah) => ({
  blockNumber: String(blok), timeStamp: detik(iso), hash: hash(), from: dari, to: ke, contractAddress: kontrak,
  value: (BigInt(Math.round(jumlah * 100)) * 10n ** BigInt(desimal) / 100n).toString(), tokenSymbol: simbol, tokenDecimal: String(desimal), logIndex: "0",
});

// riwayat U1 → DEP: 10 setoran pada jam kerja WIB (UTC+7)
const setoran = Array.from({ length: 10 }, (_, i) => tx(100 + i, `2024-02-${String(10 + i).padStart(2, "0")}T0${2 + (i % 6)}:15:00Z`, U1, DEP, 0.52));
const depKeA1 = tx(200, "2024-02-21T04:00:00Z", DEP, A, 0.2);
const depKeA2 = tx(210, "2024-03-05T05:00:00Z", DEP, A, 5);
const bKeA = tx(205, "2024-03-01T06:00:00Z", B, A, 1);
const aKeOut = tx(220, "2024-03-06T07:00:00Z", A, OUT, 2);
const aKeP = tx(225, "2024-03-07T08:00:00Z", A, P, 1);
const gagal = tx(226, "2024-03-07T09:00:00Z", A, P, 9, true);
const outKeB1 = tx(230, "2024-03-06T09:00:00Z", OUT, B, 1.2);
const outKeB2 = tx(231, "2024-03-06T10:00:00Z", OUT, B, 0.79);
const aKeBusdt = tok(240, "2024-03-08T03:00:00Z", A, B, USDT, "USDT", 6, 1000);
const pKeAidrt = tok(241, "2024-03-08T04:00:00Z", P, A, IDRT, "IDRT", 2, 15_600_000);

const ok = (result) => ({ status: "1", message: "OK", result });
export const etherscan = {
  [`txlist:${A}`]: ok([depKeA1, bKeA, depKeA2, aKeOut, aKeP, gagal]),
  [`tokentx:${A}`]: ok([aKeBusdt, pKeAidrt]),
  [`txlist:${DEP}`]: ok([...setoran, depKeA1, depKeA2]),
  [`txlist:${OUT}`]: ok([aKeOut, outKeB1, outKeB2]),
  [`txlist:${P}`]: ok([aKeP]),
  [`tokentx:${P}`]: ok([pKeAidrt]),
};

const ms = (iso) => Date.parse(iso);
const trc = (iso, dari, ke, jumlah) => ({
  transaction_id: hash().slice(2), token_info: { symbol: "USDT", address: TUSDT, decimals: 6, name: "Tether USD" },
  block_timestamp: ms(iso), from: dari, to: ke, type: "Transfer", value: String(Math.round(jumlah * 1e6)),
});
export const trongrid = {
  [`trc20:${TA}`]: { data: [trc("2024-03-02T03:00:00Z", TB, TA, 5000), trc("2024-03-03T03:00:00Z", TA, TU, 300)], success: true, meta: { at: 0, page_size: 2 } },
  [`trx:${TA}`]: { data: [], success: true, meta: { at: 0, page_size: 0 } },
};

const hari = (mulai, akhir, f) => {
  const o = {};
  for (let t = Date.parse(mulai); t <= Date.parse(akhir); t += 864e5) o[new Date(t).toISOString().slice(0, 10)] = f(t);
  return o;
};
export const harga = { diperbarui: "2024-03-31", seri: { "coingecko:ethereum": hari("2024-01-25", "2024-03-31", () => 3000), "coingecko:tron": hari("2024-01-25", "2024-03-31", () => 0.12) } };
export const kurs = { diperbarui: "2024-03-31", seri: hari("2024-01-25", "2024-03-31", () => 15600) };
export const label = {
  dibuat: "2024-04-01T00:00:00Z", sumber: ["uji"], jumlah: 4, per_entitas: {},
  label: [
    { rantai: "ethereum", alamat: A, entitas: "indodax", nama: "Indodax (sintetis)", sumber: "uji", keyakinan: "tinggi", sumber_lain: [] },
    { rantai: "ethereum", alamat: B, entitas: "binance", nama: "Binance (sintetis)", sumber: "uji", keyakinan: "tinggi", sumber_lain: [] },
    { rantai: "tron", alamat: TA, entitas: "indodax", nama: "Indodax (sintetis)", sumber: "uji", keyakinan: "tinggi", sumber_lain: [] },
    { rantai: "tron", alamat: TB, entitas: "binance", nama: "Binance (sintetis)", sumber: "uji", keyakinan: "tinggi", sumber_lain: [] },
  ],
};

// mempool.space: satu transaksi masuk ke entitas, satu keluar dengan kembalian
export const mempool = [
  { txid: "f1", status: { confirmed: true, block_time: 1709262000, block_height: 830000 },
    vin: [{ prevout: { scriptpubkey_address: "bc1qpengirim", value: 150000000 } }],
    vout: [{ scriptpubkey_address: "bc1qentitas", value: 100000000 }, { scriptpubkey_address: "bc1qpengirim", value: 49990000 }] },
  { txid: "f2", status: { confirmed: true, block_time: 1709348400, block_height: 830100 },
    vin: [{ prevout: { scriptpubkey_address: "bc1qentitas", value: 100000000 } }],
    vout: [{ scriptpubkey_address: "bc1qkecil", value: 10000000 }, { scriptpubkey_address: "bc1qbesar", value: 60000000 }, { scriptpubkey_address: "bc1qentitas2", value: 29990000 }] },
  { txid: "f3", status: { confirmed: false } },
];

if (import.meta.url === `file://${process.argv[1]}`) {
  for (const [nama, isi] of Object.entries({ etherscan, trongrid, harga, kurs, label, mempool, alamat: ALAMAT })) {
    writeFileSync(join(DIR, `${nama}.json`), JSON.stringify(isi, null, 1) + "\n");
  }
  console.log("fixture ditulis ke", DIR);
}
