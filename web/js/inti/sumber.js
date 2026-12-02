// Klien API data publik. Isomorfik: `ambil` (fetch) disuntikkan agar dapat
// diuji tanpa jaringan dan dipakai di peramban maupun Node.
//
// Dokumentasi dibaca 2 Desember 2026:
// - Etherscan API V2: satu kunci untuk semua chainid; paket gratis 3 panggilan/detik,
//   100.000/hari; BNB Chain, Base, OP, dan Avalanche hanya untuk paket berbayar.
//   txlist/tokentx mengembalikan paling banyak 10.000 baris per panggilan; paginasi
//   dilakukan dengan menggeser startblock.
// - TronGrid: kunci lewat header TRON-PRO-API-KEY; kuota harian dan batas per detik
//   ditetapkan per kunci (sekitar 100.000/hari dan belasan QPS pada paket gratis);
//   429/403 harus dijawab dengan jeda.
// - mempool.space: tanpa kunci; /api/address/:a/txs/chain/:last_txid, 25 tx per halaman.
// - DeFiLlama coins: tanpa kunci; /chart/{coins}?start=&span=&period=1d.
// - Frankfurter: tanpa kunci; /v2/rates?from=&to=&base=usd&quotes=idr.

export class GalatSumber extends Error {
  constructor(pesan, { status, dapatDiulang = false } = {}) {
    super(pesan);
    this.status = status;
    this.dapatDiulang = dapatDiulang;
  }
}

const tidur = (ms) => new Promise((r) => setTimeout(r, ms));

/** Pembatas laju sederhana: paling banyak `qps` panggilan per detik dan kuota total. */
export function buatPembatas({ qps, kuota = Infinity, nama }) {
  let berikut = 0;
  let terpakai = 0;
  return {
    nama,
    get terpakai() { return terpakai; },
    get sisa() { return kuota - terpakai; },
    async tunggu() {
      if (terpakai >= kuota) throw new GalatSumber(`Kuota ${nama} habis (${kuota}).`, { status: "kuota" });
      terpakai++;
      const kini = Date.now();
      const giliran = Math.max(kini, berikut);
      berikut = giliran + 1000 / qps;
      if (giliran > kini) await tidur(giliran - kini);
    },
  };
}

async function panggil(ambil, url, { header = {}, pembatas, percobaan = 5 } = {}) {
  let tunda = 1500;
  for (let i = 0; ; i++) {
    if (pembatas) await pembatas.tunggu();
    let r;
    try {
      r = await ambil(url, { headers: header });
    } catch (e) {
      if (i + 1 >= percobaan) throw new GalatSumber(`Jaringan gagal: ${e.message}`, { dapatDiulang: true });
      await tidur(tunda); tunda *= 2; continue;
    }
    if (r.status === 429 || r.status === 403 || r.status >= 500) {
      if (i + 1 >= percobaan) throw new GalatSumber(`Penyedia menjawab ${r.status}`, { status: r.status, dapatDiulang: true });
      await tidur(tunda); tunda *= 2; continue;
    }
    if (!r.ok) throw new GalatSumber(`Penyedia menjawab ${r.status} untuk ${url.split("?")[0]}`, { status: r.status });
    const teks = await r.text();
    try { return JSON.parse(teks); } catch { throw new GalatSumber(`Jawaban bukan JSON dari ${url.split("?")[0]}`); }
  }
}

// ---------------------------------------------------------------------------
// Etherscan V2

export function etherscan({ kunci, ambil = fetch, pembatas }) {
  if (!kunci) throw new GalatSumber("ETHERSCAN_API_KEY tidak tersedia.");
  const dasar = "https://api.etherscan.io/v2/api";
  const minta = async (chainid, aksi, alamat, startblock) => {
    const q = new URLSearchParams({
      chainid: String(chainid), module: "account", action: aksi, address: alamat,
      startblock: String(startblock), endblock: "999999999", page: "1", offset: "10000", sort: "asc", apikey: kunci,
    });
    const j = await panggil(ambil, `${dasar}?${q}`, { pembatas });
    return hasilEtherscan(j);
  };
  return {
    txlist: (chainid, alamat, startblock = 0) => minta(chainid, "txlist", alamat, startblock),
    internal: (chainid, alamat, startblock = 0) => minta(chainid, "txlistinternal", alamat, startblock),
    tokentx: (chainid, alamat, startblock = 0) => minta(chainid, "tokentx", alamat, startblock),
  };
}

export function hasilEtherscan(j) {
  if (j?.status === "1" && Array.isArray(j.result)) return j.result;
  if (j?.status === "0" && /no transactions found/i.test(j.message || "")) return [];
  if (Array.isArray(j?.result) && j.result.length === 0) return [];
  const pesan = typeof j?.result === "string" ? j.result : j?.message || "jawaban tidak dikenal";
  const ulang = /rate limit|max calls|timeout|busy/i.test(pesan);
  throw new GalatSumber(`Etherscan: ${pesan}`, { dapatDiulang: ulang, status: /limit|max/i.test(pesan) ? "kuota" : undefined });
}

// ---------------------------------------------------------------------------
// TronGrid

export function trongrid({ kunci, ambil = fetch, pembatas }) {
  const dasar = "https://api.trongrid.io/v1/accounts";
  const header = kunci ? { "TRON-PRO-API-KEY": kunci } : {};
  const minta = (jalur, alamat, minTs, sidik) => {
    const q = new URLSearchParams({ limit: "200", only_confirmed: "true", order_by: "block_timestamp,asc" });
    if (minTs) q.set("min_timestamp", String(minTs));
    if (sidik) q.set("fingerprint", sidik);
    return panggil(ambil, `${dasar}/${encodeURIComponent(alamat)}/${jalur}?${q}`, { header, pembatas });
  };
  return {
    trc20: (alamat, minTs, sidik) => minta("transactions/trc20", alamat, minTs, sidik),
    trx: (alamat, minTs, sidik) => minta("transactions", alamat, minTs, sidik),
  };
}

// ---------------------------------------------------------------------------
// mempool.space

export function mempool({ ambil = fetch, pembatas, dasar = "https://mempool.space/api" }) {
  return {
    /** 25 tx terkonfirmasi, terbaru dahulu; `setelah` = txid terakhir halaman sebelumnya. */
    txs: (alamat, setelah) => panggil(ambil, `${dasar}/address/${alamat}/txs/chain${setelah ? "/" + setelah : ""}`, { pembatas }),
  };
}

// ---------------------------------------------------------------------------
// Harga dan kurs

export function defillama({ ambil = fetch, pembatas }) {
  return {
    /** Harga harian; mengembalikan [{timestamp, price}]. */
    async chart(koin, mulaiDetik, hari) {
      const q = new URLSearchParams({ start: String(mulaiDetik), span: String(hari), period: "1d", searchWidth: "600" });
      const j = await panggil(ambil, `https://coins.llama.fi/chart/${encodeURIComponent(koin)}?${q}`, { pembatas });
      return j?.coins?.[koin]?.prices || [];
    },
  };
}

export function frankfurter({ ambil = fetch, pembatas }) {
  return {
    /** Kurs IDR per USD harian (hari kerja). Mengembalikan {tanggal: kurs}. */
    async idrPerUsd(mulai, sampai) {
      const q = new URLSearchParams({ from: mulai, to: sampai, base: "usd", quotes: "idr" });
      try {
        return kursDariFrankfurter(await panggil(ambil, `https://api.frankfurter.dev/v2/rates?${q}`, { pembatas }));
      } catch (e) {
        const j = await panggil(ambil, `https://api.frankfurter.dev/v1/${mulai}..${sampai}?from=USD&to=IDR`, { pembatas });
        return kursDariFrankfurter(j);
      }
    },
  };
}

/** Terima bentuk v2 (larik baris {date, quote, rate}) maupun v1 ({rates: {tanggal: {IDR}}}). */
export function kursDariFrankfurter(j) {
  const out = {};
  const baris = Array.isArray(j) ? j : Array.isArray(j?.rates) ? j.rates : Array.isArray(j?.data) ? j.data : null;
  if (baris) {
    for (const b of baris) {
      const q = String(b.quote || b.currency || "IDR").toUpperCase();
      const nilai = Number(b.rate ?? b.value ?? b.rates?.IDR);
      if (b.date && q === "IDR" && nilai > 0) out[b.date] = nilai;
    }
  } else if (j?.rates && typeof j.rates === "object") {
    for (const [tgl, r] of Object.entries(j.rates)) if (Number(r.IDR) > 0) out[tgl] = Number(r.IDR);
  }
  if (!Object.keys(out).length) throw new GalatSumber("Kurs IDR tidak terbaca dari Frankfurter.");
  return out;
}
