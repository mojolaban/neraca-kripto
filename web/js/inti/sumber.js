// Klien API data publik. Isomorfik: `ambil` (fetch) disuntikkan agar dapat
// diuji tanpa jaringan dan dipakai di peramban maupun Node.
//
// Dokumentasi dibaca 2 Desember 2026:
// - Etherscan API V2: satu kunci untuk semua chainid; paket gratis 3 panggilan/detik,
//   100.000/hari; BNB Chain, Base, OP, dan Avalanche hanya untuk paket berbayar.
//   txlist/tokentx mengembalikan paling banyak 10.000 baris per panggilan; paginasi
//   dilakukan dengan menggeser startblock.
// - TronGrid: kunci lewat header TRON-PRO-API-KEY; kuota harian dan batas per detik
//   ditetapkan per kunci, dan key dalam satu akun dapat berbagi plafon total;
//   angka pastinya tidak lagi diterbitkan dan harus dilihat di konsol TronGrid
//   (dibaca ulang 4 Desember 2026). Lonjakan dijawab 429; polling berlebihan dapat
//   diblokir sementara dengan 403 atau 429.
// - mempool.space / blockstream.info (Esplora): tanpa kunci; /api/address/:a/txs/chain/:last_txid, 25 tx per halaman.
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
export function buatPembatas({ qps, kuota = Infinity, nama, batasDitolak = 3 }) {
  let berikut = 0;
  let terpakai = 0;
  let ditolak = 0; // panggilan beruntun yang tetap 429 setelah semua percobaan ulang
  const hitung = { berhasil: 0, gagal: 0, ulang: 0, status: {} }; // untuk audit jalan
  return {
    nama,
    get terpakai() { return terpakai; },
    get sisa() { return kuota - terpakai; },
    get kuota() { return kuota; },
    /** Ringkasan untuk audit: panggilan, hasil akhir, dan kode galat. */
    statistik() { return { panggilan: terpakai, berhasil: hitung.berhasil, gagal: hitung.gagal, ulang: hitung.ulang, status: { ...hitung.status }, kuota: Number.isFinite(kuota) ? kuota : null, diblokir: ditolak >= batasDitolak }; },
    /** Catat percobaan ulang (429, 403, 5xx, atau jaringan) sebelum hasil akhir. */
    ulangi(status) { hitung.ulang++; const k = String(status ?? "jaringan"); hitung.status[k] = (hitung.status[k] || 0) + 1; },
    /** Catat hasil akhir panggilan. Penolakan 429/403 beruntun berarti kuota harian penyedia habis atau key diblokir sementara. */
    catat(ok, status) {
      if (ok) hitung.berhasil++; else { hitung.gagal++; const k = `akhir:${status ?? "jaringan"}`; hitung.status[k] = (hitung.status[k] || 0) + 1; }
      ditolak = ok ? 0 : status === 429 || status === 403 ? ditolak + 1 : ditolak;
    },
    get diblokir() { return ditolak >= batasDitolak; },
    async tunggu() {
      if (terpakai >= kuota) throw new GalatSumber(`Kuota ${nama} habis (${kuota}).`, { status: "kuota" });
      if (ditolak >= batasDitolak) throw new GalatSumber(`Penyedia ${nama} terus menolak (429/403); kuota harian dianggap habis.`, { status: "kuota" });
      terpakai++;
      const kini = Date.now();
      const giliran = Math.max(kini, berikut);
      berikut = giliran + 1000 / qps;
      if (giliran > kini) await tidur(giliran - kini);
    },
  };
}

export async function panggil(ambil, url, { header = {}, pembatas, percobaan = 5, jedaBatas = 1500 } = {}) {
  let tunda = 1500;
  for (let i = 0; ; i++) {
    if (pembatas) await pembatas.tunggu();
    let r;
    try {
      r = await ambil(url, { headers: header });
    } catch (e) {
      if (i + 1 >= percobaan) { pembatas?.catat?.(false, "jaringan"); throw new GalatSumber(`Jaringan gagal: ${e.message}`, { dapatDiulang: true }); }
      pembatas?.ulangi?.("jaringan");
      await tidur(tunda); tunda *= 2; continue;
    }
    if (r.status === 429 || r.status === 403 || r.status >= 500) {
      if (i + 1 >= percobaan) {
        pembatas?.catat?.(false, r.status);
        throw new GalatSumber(`Penyedia menjawab ${r.status}`, { status: r.status, dapatDiulang: true });
      }
      // TronGrid dapat menangguhkan key selama ~30 detik setelah batas frekuensi terlampaui;
      // jeda awal yang lebih panjang untuk 429/403 menghindari percobaan ulang yang sia-sia.
      if (r.status < 500) tunda = Math.max(tunda, jedaBatas);
      pembatas?.ulangi?.(r.status);
      await tidur(tunda); tunda *= 2; continue;
    }
    if (!r.ok) { pembatas?.catat?.(false, r.status); throw new GalatSumber(`Penyedia menjawab ${r.status} untuk ${url.split("?")[0]}`, { status: r.status }); }
    pembatas?.catat?.(true);
    const teks = await r.text();
    try { return JSON.parse(teks); } catch { throw new GalatSumber(`Jawaban bukan JSON dari ${url.split("?")[0]}`); }
  }
}

// ---------------------------------------------------------------------------
// Nansen (https://docs.nansen.ai). Semua endpoint data memakai POST berbadan JSON dengan header
// `apikey`. Paket gratis: 100 kredit awal lalu diisi ulang ke 10 kredit per hari; tgm/holders
// 5 kredit per panggilan (sampai 1.000 pemegang), profiler/address/labels 10 kredit bila ada label,
// search/entity-name gratis. 402 berarti kredit habis.

export function nansen({ kunci, ambil = fetch, pembatas, dasar = "https://api.nansen.ai/api/v1", percobaan = 4 }) {
  if (!kunci) throw new GalatSumber("NANSEN_API_KEY tidak tersedia.");
  let sisa = null;
  const kirim = async (jalur, badan, metode = "POST") => {
    let tunda = 2000;
    for (let i = 0; ; i++) {
      if (pembatas) await pembatas.tunggu();
      let r;
      try {
        r = await ambil(dasar + jalur, { method: metode, headers: { apikey: kunci, accept: "application/json", ...(badan ? { "content-type": "application/json" } : {}) }, body: badan ? JSON.stringify(badan) : undefined });
      } catch (e) {
        if (i + 1 >= percobaan) { pembatas?.catat?.(false, "jaringan"); throw new GalatSumber(`Jaringan gagal: ${e.message}`, { dapatDiulang: true }); }
        pembatas?.ulangi?.("jaringan"); await tidur(tunda); tunda *= 2; continue;
      }
      const h = r.headers?.get?.("x-nansen-credits-remaining");
      if (h != null && h !== "" && Number.isFinite(Number(h))) sisa = Number(h);
      if (r.status === 402) { pembatas?.catat?.(false, 402); sisa = 0; throw new GalatSumber("Kredit Nansen habis.", { status: 402 }); }
      if (r.status === 429 || r.status >= 500) {
        if (i + 1 >= percobaan) { pembatas?.catat?.(false, r.status); throw new GalatSumber(`Nansen menjawab ${r.status}`, { status: r.status, dapatDiulang: true }); }
        const ra = Number(r.headers?.get?.("retry-after"));
        pembatas?.ulangi?.(r.status); await tidur(Number.isFinite(ra) && ra > 0 ? ra * 1000 : tunda); tunda *= 2; continue;
      }
      if (!r.ok) { pembatas?.catat?.(false, r.status); throw new GalatSumber(`Nansen menjawab ${r.status} untuk ${jalur}`, { status: r.status }); }
      pembatas?.catat?.(true);
      const teks = await r.text();
      try { return JSON.parse(teks); } catch { throw new GalatSumber(`Jawaban Nansen bukan JSON (${jalur})`); }
    }
  };
  return {
    get sisa() { return sisa; },
    async akun() { const j = await kirim("/account", null, "GET"); if (j?.credits_remaining != null) sisa = Number(j.credits_remaining); return j; },
    namaEntitas: async (q) => ((await kirim("/search/entity-name", { search_query: q })).data || []).map((x) => x.entity_name),
    pemegangExchange: ({ chain, token, halaman = 1, perHalaman = 1000 }) => kirim("/tgm/holders", {
      chain, token_address: token, aggregate_by_entity: false, label_type: "exchange", premium_labels: false,
      pagination: { page: halaman, per_page: perHalaman }, order_by: [{ field: "value_usd", direction: "DESC" }],
    }),
    label: (alamat, chain) => kirim("/profiler/address/labels", { address: alamat, chain, pagination: { page: 1, per_page: 100 } }),
  };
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
    // Etherscan menjawab HTTP 200 dengan status "0" saat batas per detik terlampaui;
    // itu dapat diulang dengan jeda, berbeda dari kuota harian.
    let tunda = 1200;
    for (let i = 0; ; i++) {
      const j = await panggil(ambil, `${dasar}?${q}`, { pembatas });
      try { return hasilEtherscan(j); }
      catch (e) {
        if (!(e instanceof GalatSumber) || e.status !== "laju" || i >= 5) throw e;
        await tidur(tunda); tunda *= 2;
      }
    }
  };
  // Modul selain account (block, logs). Parameter mengikuti dokumentasi Etherscan API V2
  // (docs.etherscan.io, dibaca 8 Desember 2026): logs/getLogs mewajibkan fromBlock, toBlock,
  // dan sedikitnya satu topic; rentang blok dijaga sempit agar jawaban tidak terpotong.
  const umum = async (param) => {
    const q = new URLSearchParams({ ...param, apikey: kunci });
    let tunda = 1200;
    for (let i = 0; ; i++) {
      const j = await panggil(ambil, `${dasar}?${q}`, { pembatas });
      if (j?.status === "1") return j.result;
      if (Array.isArray(j?.result) && j.result.length === 0) return [];
      try { hasilEtherscan(j); return j.result; }
      catch (e) {
        if (!(e instanceof GalatSumber) || e.status !== "laju" || i >= 5) throw e;
        await tidur(tunda); tunda *= 2;
      }
    }
  };
  return {
    blokPadaWaktu: async (chainid, detik) => Number(await umum({ chainid: String(chainid), module: "block", action: "getblocknobytime", timestamp: String(detik), closest: "before" })),
    logs: (chainid, { alamat, dari, sampai, topic0, topic1, batas = 5 }) => umum({
      chainid: String(chainid), module: "logs", action: "getLogs", address: alamat, fromBlock: String(dari), toBlock: String(sampai),
      topic0, ...(topic1 ? { topic1, topic0_1_opr: "and" } : {}), page: "1", offset: String(batas),
    }),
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
  // "Max calls per sec rate limit reached" → laju (ulangi); "Max daily rate limit" / "per day" → kuota harian.
  if (/not supported|unsupported chain|chain .*not found/i.test(pesan)) throw new GalatSumber(`Etherscan: ${pesan}`, { status: "tidak_didukung" });
  if (/not yet (been )?processed|still being indexed/i.test(pesan)) throw new GalatSumber(`Etherscan: ${pesan}`, { status: "belum_siap", dapatDiulang: true });
  const harian = /daily|per day|\/day/i.test(pesan);
  const laju = !harian && /rate limit|max calls|per sec|timeout|busy|too many/i.test(pesan);
  throw new GalatSumber(`Etherscan: ${pesan}`, { dapatDiulang: laju, status: harian ? "kuota" : laju ? "laju" : undefined });
}

// ---------------------------------------------------------------------------
// Blockscout (API RPC yang kompatibel dengan Etherscan)
//
// Instans publik Blockscout (misalnya base.blockscout.com, optimism.blockscout.com)
// menyediakan module=account action=txlist, txlistinternal, tokentx dengan format
// Etherscan, tanpa API key, maksimal 10.000 baris per panggilan (dokumentasi Blockscout,
// dibaca 4 Desember 2026). Dipakai untuk chain yang tidak tersedia di Etherscan API V2
// paket gratis (Base, OP Mainnet) dan sebagai cadangan saat kuota Etherscan habis.
// Perbedaan kecil: internal transaction memakai transactionHash, bukan hash.

//
// Sejak 2026 host publik per chain berada di balik proteksi bot sehingga panggilan dari
// runner GitHub sering dijawab 403. Bila BLOCKSCOUT_API_KEY tersedia, panggilan memakai
// PRO API terpadu (https://api.blockscout.com/v2/api?chain_id=...; paket gratis 5 RPS dan
// 100 ribu kredit per hari, kunci wajib; docs.blockscout.com/rate-limits, dibaca 6 Desember
// 2026). Tanpa kunci, host publik tetap dicoba.

export const DASAR_BLOCKSCOUT_PRO = "https://api.blockscout.com/v2/api";

export function blockscout({ dasar, ambil = fetch, pembatas, kunci = null, chainid = null }) {
  const pro = Boolean(kunci && chainid);
  const minta = async (aksi, alamat, startblock) => {
    const q = new URLSearchParams({ module: "account", action: aksi, address: alamat, startblock: String(startblock), endblock: "999999999", page: "1", offset: "10000", sort: "asc" });
    if (pro) q.set("chain_id", String(chainid));
    if (kunci) q.set("apikey", kunci);
    const url = pro ? `${DASAR_BLOCKSCOUT_PRO}?${q}` : `${dasar.replace(/\/$/, "")}/api?${q}`;
    let tunda = 1500;
    for (let i = 0; ; i++) {
      const j = await panggil(ambil, url, { pembatas });
      try { return hasilEtherscan(j).map((b) => (b.hash || !b.transactionHash ? b : { ...b, hash: b.transactionHash })); }
      catch (e) {
        if (!(e instanceof GalatSumber) || e.status !== "laju" || i >= 4) throw new GalatSumber(e.message.replace(/^Etherscan/, "Blockscout"), { status: e.status, dapatDiulang: e.dapatDiulang });
        await tidur(tunda); tunda *= 2;
      }
    }
  };
  return {
    txlist: (alamat, startblock = 0) => minta("txlist", alamat, startblock),
    internal: (alamat, startblock = 0) => minta("txlistinternal", alamat, startblock),
    tokentx: (alamat, startblock = 0) => minta("tokentx", alamat, startblock),
    pro,
  };
}

// ---------------------------------------------------------------------------
// Routescan (API kompatibel Etherscan, tanpa kunci)
//
// Paket gratis tanpa kunci: 2 panggilan per detik dan 10 ribu panggilan per hari
// (routescan.io/documentation, dibaca 6 Desember 2026). Dipakai sebagai cadangan terakhir
// untuk chain bertanda "routescan" di aset.json ketika Blockscout menolak.

export function routescan({ chainid, ambil = fetch, pembatas }) {
  const dasar = `https://api.routescan.io/v2/network/mainnet/evm/${chainid}/etherscan/api`;
  const minta = async (aksi, alamat, startblock) => {
    const q = new URLSearchParams({ module: "account", action: aksi, address: alamat, startblock: String(startblock), endblock: "999999999", page: "1", offset: "10000", sort: "asc" });
    let tunda = 1500;
    for (let i = 0; ; i++) {
      const j = await panggil(ambil, `${dasar}?${q}`, { pembatas });
      try { return hasilEtherscan(j).map((b) => (b.hash || !b.transactionHash ? b : { ...b, hash: b.transactionHash })); }
      catch (e) {
        if (!(e instanceof GalatSumber) || e.status !== "laju" || i >= 3) throw new GalatSumber(e.message.replace(/^Etherscan/, "Routescan"), { status: e.status, dapatDiulang: e.dapatDiulang });
        await tidur(tunda); tunda *= 2;
      }
    }
  };
  return {
    txlist: (alamat, startblock = 0) => minta("txlist", alamat, startblock),
    internal: (alamat, startblock = 0) => minta("txlistinternal", alamat, startblock),
    tokentx: (alamat, startblock = 0) => minta("tokentx", alamat, startblock),
  };
}

const ALIH = [401, 402, 403, 429, "laju", "kuota", "tidak_didukung"];

/**
 * Gabungkan beberapa klien berurutan: bila satu menolak (401/402/403/429, kuota, atau chain tidak
 * didukung), klien berikutnya dipakai untuk sisa jalan. 402 dijawab PRO API Blockscout untuk chain
 * yang dibatasi ke paket berbayar ("Featured chain ... requires one of the following plans");
 * dokumentasi Blockscout menyebut Base hanya untuk paket berbayar (docs.blockscout.com/base-api dan
 * /rate-limits, dibaca 9 Desember 2026). Routescan menjawab "chain not supported" untuk Base.
 */
export function denganCadangan(...klien) {
  const daftar = klien.filter(Boolean);
  let i = 0;
  const jalan = (aksi) => async (alamat, startblock = 0) => {
    for (;;) {
      try { return await daftar[i][aksi](alamat, startblock); }
      catch (e) {
        if (!(e instanceof GalatSumber) || !ALIH.includes(e.status)) throw e;
        // Semua cadangan sudah menolak: chain ini tidak dapat dipakai lagi pada jalan ini. Diteruskan
        // sebagai "kuota" agar tahap pemanggil melewati chain itu, bukan mencatat galat per alamat.
        if (i >= daftar.length - 1) throw daftar.length > 1 ? new GalatSumber(`Semua penyedia menolak (${e.message}).`, { status: "kuota" }) : e;
        i++;
      }
    }
  };
  return { txlist: jalan("txlist"), internal: jalan("internal"), tokentx: jalan("tokentx"), pro: daftar[0]?.pro, get aktif() { return daftar[i]?.nama || null; } };
}

// ---------------------------------------------------------------------------
// Alchemy (alchemy_getAssetTransfers)
//
// Paket Free: 30 juta compute unit per bulan tanpa kartu pembayaran; alchemy_getAssetTransfers
// 150 CU per panggilan dan paling banyak 1.000 transfer per halaman (alchemy.com/docs/reference/
// pricing-plans dan compute-units, dibaca 14 Desember 2026). Satu metode mencakup transfer ETH
// eksternal, internal (hanya Ethereum dan Polygon), dan ERC-20, dengan saringan fromAddress atau
// toAddress. Dipakai untuk chain yang tidak tersedia gratis di Etherscan dan Blockscout (Base),
// dan sebagai cadangan terakhir chain EVM lain. Hasilnya dibentuk ulang seperti baris Etherscan.

export const JARINGAN_ALCHEMY = { ethereum: "eth-mainnet", polygon: "polygon-mainnet", arbitrum: "arb-mainnet", optimism: "opt-mainnet", base: "base-mainnet", bsc: "bnb-mainnet" };
// BNB Chain: dokumentasi alchemy_getAssetTransfers mencantumkan BNB Smart Chain Mainnet di antara chain dengan data transfer internal.
const INTERNAL_ALCHEMY = new Set(["ethereum", "polygon", "bsc"]);

function hexKeDesimal(h) { try { return BigInt(h || "0x0").toString(); } catch { return "0"; } }

export function alchemy({ rantai, kunci, ambil = fetch, pembatas, maks = 10000, percobaan = 4 }) {
  const jar = JARINGAN_ALCHEMY[rantai];
  if (!kunci || !jar) return null;
  const url = `https://${jar}.g.alchemy.com/v2/${kunci}`;
  const kirim = async (params) => {
    let tunda = 1500;
    for (let i = 0; ; i++) {
      if (pembatas) await pembatas.tunggu();
      let r;
      try { r = await ambil(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: 1, jsonrpc: "2.0", method: "alchemy_getAssetTransfers", params: [params] }) }); }
      catch (e) { if (i + 1 >= percobaan) { pembatas?.catat?.(false, "jaringan"); throw new GalatSumber(`Alchemy: jaringan gagal (${e.message})`, { dapatDiulang: true }); } pembatas?.ulangi?.("jaringan"); await tidur(tunda); tunda *= 2; continue; }
      if (r.status === 429 || r.status >= 500) {
        if (i + 1 >= percobaan) { pembatas?.catat?.(false, r.status); throw new GalatSumber(`Alchemy menjawab ${r.status}`, { status: r.status === 429 ? "laju" : r.status, dapatDiulang: true }); }
        pembatas?.ulangi?.(r.status); await tidur(tunda); tunda *= 2; continue;
      }
      if (r.status === 401 || r.status === 403) { pembatas?.catat?.(false, r.status); throw new GalatSumber(`Alchemy menolak kunci (${r.status})`, { status: r.status }); }
      const j = await r.json().catch(() => null);
      if (j?.error) {
        const pesan = j.error.message || "galat";
        pembatas?.catat?.(false, "rpc");
        // kuota bulanan habis dijawab sebagai galat batas kapasitas
        throw new GalatSumber(`Alchemy: ${pesan}`, { status: /capacity|limit|exceeded/i.test(pesan) ? "kuota" : undefined });
      }
      pembatas?.catat?.(true);
      return j?.result || { transfers: [] };
    }
  };
  /** Satu arah (fromAddress atau toAddress) sampai maks baris; kembalikan baris dan blok terakhir bila terpotong. */
  const arah = async (kategori, kunciArah, alamat, startblock, batas) => {
    const out = [];
    let pageKey;
    do {
      const res = await kirim({ fromBlock: `0x${Number(startblock).toString(16)}`, toBlock: "latest", [kunciArah]: alamat, category: kategori, withMetadata: true, excludeZeroValue: true, maxCount: "0x3e8", order: "asc", ...(pageKey ? { pageKey } : {}) });
      out.push(...(res.transfers || []));
      pageKey = res.pageKey;
    } while (pageKey && out.length < batas);
    return { baris: out, terpotong: Boolean(pageKey) };
  };
  const bentuk = (t) => {
    const token = t.category === "erc20";
    return {
      hash: t.hash, blockNumber: String(parseInt(t.blockNum, 16)), timeStamp: String(Math.floor(Date.parse(t.metadata?.blockTimestamp || 0) / 1000)),
      from: (t.from || "").toLowerCase(), to: (t.to || "").toLowerCase(), value: hexKeDesimal(t.rawContract?.value),
      contractAddress: token ? (t.rawContract?.address || "").toLowerCase() : "", tokenSymbol: token ? t.asset || "" : undefined,
      tokenDecimal: token ? String(parseInt(t.rawContract?.decimal || "0x0", 16)) : undefined, isError: "0", logIndex: t.uniqueId,
    };
  };
  const minta = (kategori) => async (alamat, startblock = 0) => {
    if (!kategori.length) return [];
    const separuh = Math.floor(maks / 2);
    const [keluar, masuk] = await Promise.all([arah(kategori, "fromAddress", alamat, startblock, separuh), arah(kategori, "toAddress", alamat, startblock, separuh)]);
    let semua = [...keluar.baris, ...masuk.baris].map(bentuk);
    // Bila salah satu arah terpotong, potong gabungan di blok terakhir yang lengkap untuk kedua arah.
    const potong = [keluar, masuk].filter((x) => x.terpotong).map((x) => Number(parseInt(x.baris[x.baris.length - 1].blockNum, 16)));
    const batasBlok = potong.length ? Math.min(...potong) : Infinity;
    semua = semua.filter((b) => Number(b.blockNumber) <= batasBlok).sort((a, b) => Number(a.blockNumber) - Number(b.blockNumber));
    const unik = [...new Map(semua.map((b) => [`${b.hash}|${b.logIndex}`, b])).values()];
    if (potong.length) unik.lanjut = true;
    return unik;
  };
  return { nama: "alchemy", txlist: minta(["external"]), internal: minta(INTERNAL_ALCHEMY.has(rantai) ? ["internal"] : []), tokentx: minta(["erc20"]) };
}

/**
 * Klien Blockscout untuk setiap chain EVM yang punya instans Blockscout di aset.json, dengan
 * cadangan berurutan: PRO API (bila ada kunci), host publik tanpa kunci, Routescan (chain bertanda
 * routescan), lalu Alchemy (bila ALCHEMY_API_KEY tersedia).
 */
export function klienBlockscout({ aset, ambil = fetch, pembatas, kunci = null, pembatasRoutescan = null, kunciAlchemy = null, pembatasAlchemy = null }) {
  return Object.fromEntries(Object.entries(aset.rantai).filter(([, r]) => r.jenis === "evm" && (r.blockscout || r.sumber === "alchemy" || r.sumber === "routescan"))
    .map(([nama, r]) => {
      const pb = typeof pembatas === "function" ? pembatas(nama) : pembatas;
      const bs = r.blockscout ? { ...blockscout({ dasar: r.blockscout, ambil, pembatas: pb, kunci, chainid: r.chainid }), nama: kunci ? "blockscout_pro" : "blockscout" } : null;
      const publik = r.blockscout && kunci ? { ...blockscout({ dasar: r.blockscout, ambil, pembatas: pb }), nama: "blockscout" } : null;
      const rs = r.routescan || r.sumber === "routescan" ? { ...routescan({ chainid: r.chainid, ambil, pembatas: typeof pembatasRoutescan === "function" ? pembatasRoutescan(nama) : pembatasRoutescan }), nama: "routescan" } : null;
      const al = alchemy({ rantai: nama, kunci: kunciAlchemy, ambil, pembatas: typeof pembatasAlchemy === "function" ? pembatasAlchemy(nama) : pembatasAlchemy });
      // Base: Blockscout PRO menjawab 402 dan Routescan tidak mendukungnya, jadi Alchemy didahulukan setelah host publik.
      const urutan = r.alchemy_dulu ? [al, bs, publik, rs] : [bs, publik, rs, al];
      const daftar = urutan.filter(Boolean);
      return [nama, daftar.length === 0 ? null : daftar.length === 1 ? daftar[0] : denganCadangan(...daftar)];
    }).filter(([, k]) => k));
}

/**
 * Klien EVM gabungan dengan antarmuka Etherscan (chainid, alamat, startblock).
 * Chain bertanda sumber "blockscout" di aset.json selalu lewat Blockscout. Chain lain lewat
 * Etherscan; bila kuota Etherscan habis dan chain itu punya instans Blockscout, panggilan
 * dialihkan ke sana. Nomor blok sama di kedua penyedia, jadi titik lanjut tetap berlaku.
 */
export function klienEvm({ es = null, bs = {}, aset }) {
  const perChain = Object.fromEntries(Object.entries(aset.rantai).filter(([, r]) => r.jenis === "evm").map(([nama, r]) => [r.chainid, { nama, r }]));
  let esHabis = false;
  const jalankan = (aksi) => async (chainid, alamat, startblock = 0) => {
    const c = perChain[chainid];
    const cadangan = c ? bs[c.nama] : null;
    if (c?.r.sumber === "blockscout" || c?.r.sumber === "alchemy" || c?.r.sumber === "routescan") {
      if (!cadangan) throw new GalatSumber(`${c.r.sumber === "alchemy" ? "Alchemy (ALCHEMY_API_KEY)" : c.r.sumber === "routescan" ? "Routescan" : "Blockscout"} untuk ${c.nama} tidak tersedia.`, { status: "tanpa-kunci" });
      return cadangan[aksi](alamat, startblock);
    }
    if (es && !esHabis) {
      try { return await es[aksi](chainid, alamat, startblock); }
      catch (e) {
        if (!(e instanceof GalatSumber) || e.status !== "kuota" || !cadangan) throw e;
        esHabis = true;
      }
    }
    if (cadangan) return cadangan[aksi](alamat, startblock);
    throw new GalatSumber(es ? "Kuota Etherscan habis." : "ETHERSCAN_API_KEY tidak tersedia.", { status: es ? "kuota" : "tanpa-kunci" });
  };
  return {
    txlist: jalankan("txlist"), internal: jalankan("internal"), tokentx: jalankan("tokentx"),
    /** Penyedia yang melayani chain ini sekarang; dipakai untuk mengelompokkan kuota. */
    penyedia: (rantai) => (["alchemy", "routescan"].includes(aset.rantai[rantai]?.sumber) ? `${aset.rantai[rantai].sumber}:${rantai}` : aset.rantai[rantai]?.sumber === "blockscout" || esHabis || !es ? `blockscout:${rantai}` : "etherscan"),
  };
}

// ---------------------------------------------------------------------------
// TronGrid

export function trongrid({ kunci, ambil = fetch, pembatas, jeda429 = 8000 }) {
  const dasar = "https://api.trongrid.io/v1/accounts";
  const header = kunci ? { "TRON-PRO-API-KEY": kunci } : {};
  const minta = (jalur, alamat, minTs, sidik) => {
    const q = new URLSearchParams({ limit: "200", only_confirmed: "true", order_by: "block_timestamp,asc" });
    if (minTs) q.set("min_timestamp", String(minTs));
    if (sidik) q.set("fingerprint", sidik);
    return panggil(ambil, `${dasar}/${encodeURIComponent(alamat)}/${jalur}?${q}`, { header, pembatas, jedaBatas: jeda429 });
  };
  return {
    trc20: (alamat, minTs, sidik) => minta("transactions/trc20", alamat, minTs, sidik),
    trx: (alamat, minTs, sidik) => minta("transactions", alamat, minTs, sidik),
  };
}

// ---------------------------------------------------------------------------
// mempool.space

// mempool.space dan blockstream.info memakai API Esplora yang sama. Bila satu
// tidak terjangkau (misalnya memblokir alamat IP runner), yang lain dipakai; bila
// keduanya gagal berturut-turut, klien berhenti untuk sisa jalan ("tak-terjangkau").
export const DASAR_ESPLORA = ["https://mempool.space/api", "https://blockstream.info/api"];

// Blockchain.com (blockchain.info) rawaddr: cadangan ketiga untuk Bitcoin bila penyedia Esplora
// menolak runner GitHub. Paginasi berbasis offset (terbaru dahulu, maksimum 50 tx per halaman);
// transaksi diubah ke bentuk Esplora agar bisa dibaca dariMempool.
export const HALAMAN_BCI = 50;
export function blockchainInfo({ ambil = fetch, pembatas, dasar = "https://blockchain.info" } = {}) {
  return {
    async rawaddr(alamat, offset = 0) {
      const j = await panggil(ambil, `${dasar}/rawaddr/${alamat}?limit=${HALAMAN_BCI}&offset=${offset}`, { pembatas, percobaan: 4, jedaBatas: 15000 });
      return { n_tx: j.n_tx || 0, txs: (j.txs || []).map(keEsplora) };
    },
  };
}
export function keEsplora(t) {
  const terkonfirmasi = t.block_height != null;
  return {
    txid: t.hash,
    status: { confirmed: terkonfirmasi, block_time: t.time, block_height: t.block_height ?? undefined },
    vin: (t.inputs || []).map((i) => ({ prevout: i.prev_out ? { scriptpubkey_address: i.prev_out.addr, value: i.prev_out.value } : null })),
    vout: (t.out || []).map((o) => ({ scriptpubkey_address: o.addr, value: o.value })),
  };
}
/**
 * Klien Esplora dengan beberapa penyedia (mempool.space, blockstream.info). Panggilan dibagi
 * bergiliran agar beban dan kuota tiap penyedia terpisah; kursor txid sama di semua penyedia
 * karena keduanya membaca node Bitcoin penuh. `pembatas` boleh satu pembatas bersama atau
 * objek {hostname: pembatas}. Penyedia yang kuotanya habis atau gagal beruntun dilewati.
 */
//
// `jedaPulih` (ms): penyedia yang gagal beruntun diistirahatkan selama jeda ini (berlipat dua
// setiap kali, maksimal 15 menit) lalu dicoba lagi, bukan dibuang untuk sisa jalan. Gangguan
// jaringan sesaat ("fetch failed") di mempool.space dan blockstream.info sempat membuat
// sampling Bitcoin beralih ke penyedia cadangan berkuota kecil lalu dilewati seluruhnya.
// `tidurMaks` (ms): bila semua penyedia sedang istirahat, tunggu sampai yang pertama pulih
// asalkan tidak lebih lama dari ini. Nilai 0 mempertahankan perilaku lama (tanpa pemulihan).
export function mempool({ ambil = fetch, pembatas, dasar = DASAR_ESPLORA, batasGagal = 3, tambahan = [], jedaPulih = 0, tidurMaks = 0 }) {
  const daftar = (Array.isArray(dasar) ? dasar : [dasar]).map((d) => {
    const host = new URL(d).hostname;
    const pb = pembatas?.tunggu ? pembatas : pembatas?.[host] || null;
    return { dasar: d, host, pb, habis: false, gagal: 0, pulih: Infinity, istirahat: 0 };
  });
  // penyedia Esplora berkunci (misalnya Blockstream Explorer API): {dasar, pembatas, header: async () => ({...})}
  for (const t of tambahan) daftar.push({ dasar: t.dasar, host: new URL(t.dasar).hostname + (t.nama ? `#${t.nama}` : ""), pb: t.pembatas || null, header: t.header, habis: false, gagal: 0, pulih: Infinity, istirahat: 0 });
  let giliran = 0;
  const sehat = (p) => !p.habis && (p.gagal < batasGagal || Date.now() >= p.pulih);
  const hidup = () => daftar.filter(sehat);
  return {
    get dasar() { return hidup()[0]?.dasar || daftar[0].dasar; },
    get penyedia() { return daftar.map(({ host, habis, gagal, pb }) => ({ host, habis, gagal, terpakai: pb?.terpakai ?? null })); },
    /** 25 tx terkonfirmasi, terbaru dahulu; `setelah` = txid terakhir halaman sebelumnya. */
    async txs(alamat, setelah, _tunggu = true) {
      let galatAkhir = null;
      for (let coba = 0; coba < daftar.length; coba++) {
        const p = daftar[(giliran + coba) % daftar.length];
        if (!sehat(p)) continue;
        const url = `${p.dasar}/address/${alamat}/txs/chain${setelah ? "/" + setelah : ""}`;
        try {
          const j = await panggil(ambil, url, { pembatas: p.pb, percobaan: 3, header: p.header ? await p.header() : {} });
          p.gagal = 0; p.istirahat = 0; p.pulih = Infinity;
          giliran = (giliran + coba + 1) % daftar.length;
          return j;
        } catch (e) {
          if (!(e instanceof GalatSumber)) throw e;
          if (e.status === "kuota") { p.habis = true; galatAkhir = e; continue; }
          if (!e.dapatDiulang) throw e;
          p.gagal++; galatAkhir = e;
          if (p.gagal >= batasGagal) p.pulih = jedaPulih > 0 ? Date.now() + Math.min(15 * 60_000, jedaPulih * 2 ** p.istirahat++) : Infinity;
        }
      }
      if (_tunggu && tidurMaks > 0 && daftar.some((p) => !p.habis && Number.isFinite(p.pulih))) {
        const pertama = Math.min(...daftar.filter((p) => !p.habis).map((p) => p.pulih));
        const lama = pertama - Date.now();
        if (Number.isFinite(pertama) && lama <= tidurMaks) { await tidur(Math.max(0, lama)); return this.txs(alamat, setelah, false); }
      }
      if (!hidup().length) {
        const semuaKuota = daftar.every((p) => p.habis);
        throw new GalatSumber(semuaKuota ? `Kuota semua penyedia Esplora habis (${daftar.map((p) => `${p.host} ${p.pb?.terpakai ?? "?"}`).join(", ")}).` : "Penyedia Bitcoin Esplora tidak terjangkau pada jalan ini.", { status: semuaKuota ? "kuota" : "tak-terjangkau" });
      }
      throw new GalatSumber(`Semua penyedia Esplora gagal untuk panggilan ini (${galatAkhir?.message || "?"}).`, { dapatDiulang: true });
    },
  };
}

/**
 * Token akses Blockstream Explorer API (paket gratis 500.000 panggilan per bulan, perlu registrasi).
 * Kredensial client_id/client_secret ditukar dengan token OAuth yang berlaku sekitar 5 menit.
 */
export const DASAR_BLOCKSTREAM_ENT = "https://enterprise.blockstream.info/api";
export function tokenBlockstream({ ambil = fetch, id, rahasia, url = "https://login.blockstream.com/realms/blockstream-public/protocol/openid-connect/token" }) {
  let token = null, kedaluwarsa = 0;
  return async () => {
    if (!token || Date.now() > kedaluwarsa) {
      const r = await ambil(url, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ client_id: id, client_secret: rahasia, grant_type: "client_credentials", scope: "openid" }).toString() });
      if (!r.ok) throw new GalatSumber(`Token Blockstream ditolak (${r.status})`, { status: "tak-terjangkau" });
      const j = JSON.parse(await r.text());
      token = j.access_token; kedaluwarsa = Date.now() + Math.max(30, (j.expires_in || 300) - 30) * 1000;
    }
    return { authorization: `Bearer ${token}` };
  };
}

// BlockCypher, endpoint Address Full: cadangan keempat. Paket gratis tanpa token 3 panggilan/detik
// dan 100 panggilan/jam (https://www.blockcypher.com/dev/bitcoin/). Paginasi mundur dengan
// before = tinggi blok; maksimum 50 tx per halaman. Masukan dan keluaran tx besar dipotong
// BlockCypher, jadi tautan next_inputs/next_outputs diikuti sampai lengkap agar nilai akurat.
export const HALAMAN_BCY = 50;
export function blockcypher({ ambil = fetch, pembatas, dasar = "https://api.blockcypher.com/v1/btc/main", token = null } = {}) {
  // token gratis (registrasi) menaikkan batas dari 100 menjadi sekitar 500 panggilan per jam
  const minta = (url) => panggil(ambil, token ? `${url}${url.includes("?") ? "&" : "?"}token=${encodeURIComponent(token)}` : url, { pembatas, percobaan: 3, jedaBatas: 20000 });
  const lengkapi = async (t) => {
    let n = 0;
    while (t.next_inputs && n++ < 20) { const j = await minta(t.next_inputs); t.inputs.push(...(j.inputs || [])); t.next_inputs = j.next_inputs; }
    n = 0;
    while (t.next_outputs && n++ < 20) { const j = await minta(t.next_outputs); t.outputs.push(...(j.outputs || [])); t.next_outputs = j.next_outputs; }
    if (t.next_inputs || t.next_outputs) throw new GalatSumber(`Transaksi ${t.hash} terlalu besar untuk BlockCypher gratis.`);
    return t;
  };
  return {
    /** Tx terbaru dahulu, dalam bentuk Esplora. `sebelum` = tinggi blok (eksklusif). */
    async alamat(alamat, sebelum) {
      const q = new URLSearchParams({ limit: String(HALAMAN_BCY), txlimit: "1000" });
      if (sebelum != null) q.set("before", String(sebelum));
      const j = await minta(`${dasar}/addrs/${alamat}/full?${q}`);
      const txs = [];
      for (const t of j.txs || []) txs.push(dariBlockcypher(await lengkapi(t)));
      return { txs, adaLagi: !!j.hasMore, n_tx: j.n_tx ?? null };
    },
  };
}
export function dariBlockcypher(t) {
  const terkonfirmasi = (t.block_height ?? -1) > 0;
  return {
    txid: t.hash,
    status: { confirmed: terkonfirmasi, block_height: terkonfirmasi ? t.block_height : undefined, block_time: t.confirmed ? Math.floor(Date.parse(t.confirmed) / 1000) : undefined },
    vin: (t.inputs || []).map((i) => (i.output_value != null && i.addresses?.length ? { prevout: { scriptpubkey_address: i.addresses[0], value: i.output_value } } : { prevout: null })),
    vout: (t.outputs || []).map((o) => ({ scriptpubkey_address: o.addresses?.[0], value: o.value })),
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
