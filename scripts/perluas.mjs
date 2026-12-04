// Perluasan label exchange lokal dengan heuristik on-chain (input bersama untuk Bitcoin,
// dompet internal untuk EVM dan TRON). Berjalan setelah registri label dan harga, sebelum tahap A,
// sehingga dompet baru langsung ikut ditarik.
//
// Keluaran:
//   web/data/label/turunan.json  label turunan beserta bukti (diterbitkan; semuanya alamat layanan)
//   web/data/label/alamat.json   registri label diperbarui dengan label turunan
//   .cache/btc-kluster.json.gz   akumulasi kluster input bersama antarjalan
//
// Variabel lingkungan: ETHERSCAN_API_KEY, TRONGRID_API_KEY, BLOCKSTREAM_CLIENT_ID/SECRET (opsional).

import { join } from "node:path";
import { konfigurasi, baca, tulis, log, tenggat, argumen, kuotaHarian, laporTahap, PERINGATAN, CACHE, TERBIT } from "./umum.mjs";
import { etherscan, trongrid, mempool, tokenBlockstream, DASAR_BLOCKSTREAM_ENT, buatPembatas, GalatSumber, klienBlockscout, klienEvm, panggil } from "../web/js/inti/sumber.js";
import { indeks, gabung } from "../web/js/inti/label.js";
import { buatPenilai } from "../web/js/inti/nilai.js";
import { buatKlasifikasi } from "../web/js/inti/agregat.js";
import { riwayatPihak } from "../web/js/inti/riwayat.js";
import { inputBersama, labelDariKluster, ujiDompetInternal, pilihKandidat, dariTronscanTag } from "../web/js/inti/perluas.js";
import { buatPencocok } from "../web/js/inti/label.js";

export async function jalankan({ ambil = fetch, env = process.env, arg = {}, cache = CACHE, terbit = TERBIT } = {}) {
  const mulai = Date.now(), dariPeringatan = PERINGATAN.length;
  const { aset, entitas, parameter } = konfigurasi();
  const P = parameter.perluas || {};
  const laporan = { dibuat: new Date().toISOString(), bitcoin: {}, internal: {}, galat: [] };
  if (P.aktif === false) { log("perluas: nonaktif"); return laporan; }
  const reg = baca(join(terbit, "label", "alamat.json"), { label: [] });
  const lamaTurunan = baca(join(terbit, "label", "turunan.json"), { label: [] }).label || [];
  const idEnt = new Set(entitas.entitas.filter((e) => e.yurisdiksi === "ID" && e.jenis !== "penerbit").map((e) => e.id));
  const harga = baca(join(terbit, "harga", "harga.json"), { seri: {} }).seri;
  const kurs = baca(join(terbit, "harga", "kurs.json"), { seri: {} }).seri;
  const nilai = buatPenilai({ aset, harga, kurs });
  const semuaLabel = gabung(reg.label, lamaTurunan);
  const kelas = buatKlasifikasi(entitas, indeks(semuaLabel));
  const A = parameter.anggaran.perluas || {};
  const habis = tenggat(Number(arg.menit || A.menit || 15));

  const kh = kuotaHarian(cache, parameter.anggaran.batas_harian);
  const pb = {
    etherscan: buatPembatas({ qps: Number(arg.qps || 2), kuota: kh.jatah("etherscan", A.etherscan ?? 600), nama: "etherscan" }),
    trongrid: buatPembatas({ qps: Number(arg.qps || 4), kuota: kh.jatah("trongrid", A.trongrid ?? 600), nama: "trongrid" }),
    mempool: buatPembatas({ qps: Number(arg.qps || 0.5), kuota: A.mempool ?? 120, nama: "mempool" }),
    blockstream: buatPembatas({ qps: Number(arg.qps || 0.5), kuota: A.blockstream ?? 120, nama: "blockstream" }),
  };
  for (const r of Object.keys(aset.rantai).filter((x) => aset.rantai[x].blockscout)) pb[`blockscout_${r}`] = buatPembatas({ qps: Number(arg.qps || 2), kuota: Number(A.blockscout ?? 400), nama: `blockscout_${r}` });
  const esAsli = env.ETHERSCAN_API_KEY ? etherscan({ kunci: env.ETHERSCAN_API_KEY, ambil, pembatas: pb.etherscan }) : null;
  const es = klienEvm({ es: esAsli, bs: klienBlockscout({ aset, ambil, pembatas: (n) => pb[`blockscout_${n}`] }), aset });
  const tg = trongrid({ kunci: env.TRONGRID_API_KEY, ambil, pembatas: pb.trongrid });
  const bsEnt = env.BLOCKSTREAM_CLIENT_ID && env.BLOCKSTREAM_CLIENT_SECRET
    ? [{ dasar: DASAR_BLOCKSTREAM_ENT, nama: "kunci", pembatas: buatPembatas({ qps: 2, kuota: 300, nama: "blockstream_kunci" }), header: tokenBlockstream({ ambil, id: env.BLOCKSTREAM_CLIENT_ID, rahasia: env.BLOCKSTREAM_CLIENT_SECRET }) }]
    : [];
  const mp = mempool({ ambil, pembatas: { "mempool.space": pb.mempool, "blockstream.info": pb.blockstream }, tambahan: bsEnt, jedaPulih: Number(arg.jeda_pulih ?? 120_000), tidurMaks: Number(arg.tidur_maks ?? 180_000) });

  // ---- 1. Bitcoin: input bersama dari halaman terbaru setiap dompet berlabel
  const kluster = baca(join(cache, "btc-kluster.json.gz"), {});
  const milik = new Map(semuaLabel.filter((l) => l.rantai === "bitcoin" && idEnt.has(l.entitas)).map((l) => [l.alamat, l.entitas]));
  for (const [alamat, e] of milik) {
    if (habis()) break;
    let setelah;
    try {
      for (let i = 0; i < (P.halaman_btc ?? 4); i++) {
        const txs = await mp.txs(alamat, setelah);
        const baru = inputBersama(txs, milik, kluster);
        laporan.bitcoin[e] = (laporan.bitcoin[e] || 0) + baru;
        if (txs.length < 25) break;
        setelah = txs[txs.length - 1].txid;
      }
    } catch (err) {
      laporan.galat.push(`bitcoin ${alamat.slice(0, 8)}…: ${err.message}`);
      if (err instanceof GalatSumber && (err.status === "kuota" || err.status === "tak-terjangkau")) break;
    }
  }
  tulis(join(cache, "btc-kluster.json.gz"), kluster);
  const labelBtc = labelDariKluster(kluster, { minTx: P.min_tx_input_bersama ?? 1 }).filter((l) => idEnt.has(l.entitas));

  // ---- 2. EVM dan TRON: dompet internal dari kandidat pihak lawan bernilai terbesar
  const labelInternal = [];
  const sudahDiuji = new Set(lamaTurunan.filter((l) => l.sumber === "heuristik:dompet-internal").map((l) => `${l.rantai}:${l.alamat}`));
  const diuji = baca(join(cache, "perluas-diuji.json"), {});
  for (const rantai of Object.keys(aset.rantai).filter((r) => r !== "bitcoin")) {
    const pihak = new Map(Object.entries(baca(join(cache, `pihak-${rantai}.json.gz`), {})));
    const kandidat = pilihKandidat(pihak, { perEntitas: P.kandidat_per_entitas ?? 12, minUsd: P.min_usd ?? 50_000 })
      .filter((k) => idEnt.has(k.entitas) && !sudahDiuji.has(`${rantai}:${k.alamat}`) && !diuji[`${rantai}:${k.alamat}`]);
    for (const k of kandidat) {
      if (habis()) break;
      if (rantai !== "tron" && !esAsli && !aset.rantai[rantai].blockscout) break;
      try {
        const transfer = await riwayatPihak({ rantai, alamat: k.alamat, aset, klien: { es, tg }, halaman: 1 });
        const hasil = ujiDompetInternal({ alamat: k.alamat, transfer, kelas, nilai, ambang: P.ambang_porsi ?? 0.85, minUsd: P.min_usd ?? 50_000, minN: P.min_transfer ?? 4 });
        diuji[`${rantai}:${k.alamat}`] = hasil ? hasil.entitas : 0;
        if (hasil && idEnt.has(hasil.entitas)) {
          labelInternal.push({
            rantai, alamat: k.alamat, entitas: hasil.entitas, nama: `${hasil.entitas} (dompet internal)`, sumber: "heuristik:dompet-internal",
            keyakinan: "sedang", heuristik: "dompet internal (porsi nilai dengan satu exchange)", porsi: Number(hasil.porsi.toFixed(3)), bukti: hasil.bukti,
          });
          laporan.internal[hasil.entitas] = (laporan.internal[hasil.entitas] || 0) + 1;
        }
      } catch (err) {
        laporan.galat.push(`${rantai} ${k.alamat.slice(0, 8)}…: ${err.message}`);
        if (err instanceof GalatSumber && err.status === "kuota") break;
      }
    }
  }
  tulis(join(cache, "perluas-diuji.json"), diuji);

  // ---- 3. TRON: label publik Tronscan untuk pihak lawan dompet exchange lokal (butuh TRONSCAN_API_KEY gratis)
  const labelTronscan = [];
  laporan.tronscan = env.TRONSCAN_API_KEY ? { panggilan: 0, label: 0, tak_dikenal: [] } : "tanpa kunci";
  if (env.TRONSCAN_API_KEY) {
    const cocok = buatPencocok(entitas);
    // Jalan 4 Desember 2026: pada 4 panggilan per detik endpoint relatedAccount menjawab 429 setelah
    // beberapa panggilan. Diperlambat ke 1 per detik, 429 diulang dengan jeda, dan berhenti bila terus ditolak.
    const pbTs = buatPembatas({ qps: Number(arg.qps_tronscan || 1), kuota: A.tronscan ?? 300, nama: "tronscan" });
    pb.tronscan = pbTs;
    const tanya = async (jalur) => {
      laporan.tronscan.panggilan++;
      return panggil(ambil, `https://apilist.tronscanapi.com${jalur}`, { pembatas: pbTs, percobaan: 4, jedaBatas: 5000, header: { "TRON-PRO-API-KEY": env.TRONSCAN_API_KEY, accept: "application/json" } });
    };
    const seed = semuaLabel.filter((l) => l.rantai === "tron" && idEnt.has(l.entitas)).map((l) => l.alamat);
    const tak = new Map();
    for (const a of seed) {
      if (habis() || pbTs.diblokir || laporan.tronscan.panggilan >= (A.tronscan ?? 300)) break;
      for (const urut of ["amountIn", "amountOut"]) {
        try {
          const j = await tanya(`/api/deep/account/relatedAccount?address=${encodeURIComponent(a)}&direction=0&sortby=${urut}&limit=100`);
          const h = dariTronscanTag(j?.data, cocok);
          labelTronscan.push(...h.label);
          for (const x of h.takDikenal) tak.set(x.tag, (tak.get(x.tag) || 0) + 1);
        } catch (err) { laporan.galat.push(`tronscan ${a.slice(0, 8)}…: ${err.message}`); }
      }
    }
    // pemegang USDT terbesar beserta labelnya: dompet exchange sering ada di sini
    try {
      const j = await tanya("/api/stableCoin/holder/top?viewContract=1&sort=USDT&direction=2");
      const h = dariTronscanTag((j?.data || []).map((d) => ({ address: d.address, accountTag: d.accountTag || d.addressTag })), cocok);
      labelTronscan.push(...h.label);
      for (const x of h.takDikenal) tak.set(x.tag, (tak.get(x.tag) || 0) + 1);
    } catch (err) { laporan.galat.push(`tronscan pemegang USDT: ${err.message}`); }
    laporan.tronscan.label = labelTronscan.length;
    laporan.tronscan.tak_dikenal = [...tak.entries()].sort((x, y) => y[1] - x[1]).slice(0, 60).map(([tag, n]) => ({ tag, n }));
  }

  kh.simpan(pb);
  // ---- 4. Gabungkan dan terbitkan
  const turunan = gabung(lamaTurunan, labelBtc, labelInternal, labelTronscan).filter((l) => l.sumber?.startsWith("heuristik:") || l.sumber === "tronscan-tag");
  laporan.jumlah = turunan.length;
  laporan.per_entitas = {};
  for (const l of turunan) laporan.per_entitas[l.entitas] = (laporan.per_entitas[l.entitas] || 0) + 1;
  tulis(join(terbit, "label", "turunan.json"), { ...laporan, label: turunan }, { rapi: false });
  const semua = gabung(reg.label, turunan);
  const perEntitas = {};
  for (const l of semua) {
    const k = l.entitas || `protokol:${l.protokol}`;
    (perEntitas[k] ||= {})[l.rantai] = (perEntitas[k][l.rantai] || 0) + 1;
  }
  const sumber = { ...(reg.sumber || {}), turunan: turunan.length };
  tulis(join(terbit, "label", "alamat.json"), { ...reg, sumber, jumlah: semua.length, per_entitas: perEntitas, label: semua }, { rapi: false });
  const ringkas = baca(join(terbit, "label", "ringkas.json"), {});
  tulis(join(terbit, "label", "ringkas.json"), { ...ringkas, sumber, jumlah: semua.length, per_entitas: perEntitas }, { rapi: false });
  log(`perluas: ${turunan.length} label turunan`, JSON.stringify({ bitcoin: laporan.bitcoin, internal: laporan.internal, galat: laporan.galat.length }));
  laporTahap(cache, "perluas", { mulai, pb, dariPeringatan, hasil: { label_turunan: turunan.length, baru: turunan.length - lamaTurunan.length, per_entitas: laporan.per_entitas, galat: laporan.galat.length } });
  return laporan;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  jalankan({ arg: argumen() }).catch((e) => { console.error(e); process.exit(1); });
}
