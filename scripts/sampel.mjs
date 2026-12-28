// Lapisan 2: tafsirkan sampel counterparty tak berlabel.
//
// Untuk setiap (chain, tahun, arah) disusun kerangka counterparty tak berlabel
// dari tahap A, lalu ditarik sampel berstrata: 30 pihak bernilai terbesar
// (pasti) dan 60 pihak acak. Riwayat tiap pihak terpilih diambil (beberapa
// halaman), ditafsirkan dengan heuristik alamat setoran dan zona waktu, lalu
// rasio kelas tujuan/asal ditaksir dengan penaksir Horvitz–Thompson.
//
// Diterbitkan: web/data/sampel/taksiran.json (rasio dan standard error, tanpa alamat)
// dan web/data/sampel/acuan.json (kurva aktivitas harian terkalibrasi, tanpa alamat).

import { join } from "node:path";
import { konfigurasi, baca, tulis, log, tenggat, argumen, kuotaHarian, laporTahap, PERINGATAN, CACHE, TERBIT } from "./umum.mjs";
import { helius, alchemySolana } from "../web/js/inti/solana.js";
import { klienRantaiLain } from "../web/js/inti/rantailain.js";
import { etherscan, trongrid, mempool, blockchainInfo, blockcypher, tokenBlockstream, DASAR_BLOCKSTREAM_ENT, buatPembatas, GalatSumber, klienBlockscout, klienEvm } from "../web/js/inti/sumber.js";
import { indeks } from "../web/js/inti/label.js";
import { buatPenilai } from "../web/js/inti/nilai.js";
import { buatKlasifikasi } from "../web/js/inti/agregat.js";
import { pilihSampel, taksir, semaiDari } from "../web/js/inti/sampel.js";
import { tafsirPihak, rincianUnit } from "../web/js/inti/pihak.js";
import { ACUAN_BAWAAN, kalibrasi } from "../web/js/inti/zona.js";
import { riwayatPihak } from "../web/js/inti/riwayat.js";

const UMUR_TAFSIR_HARI = 180;
export const TAK_DIKETAHUI = "tak-diketahui";

/** Susun kerangka per (chain|tahun|arah) dari peta counterparty tahap A. */
export function susunKerangka(pihakPerRantai) {
  const kerangka = {};
  for (const [rantai, peta] of Object.entries(pihakPerRantai)) {
    for (const [kp, p] of peta) {
      for (const [th, [masuk, keluar]] of Object.entries(p.t)) {
        if (masuk > 0) (kerangka[`${th}|${rantai}|masuk`] ||= []).push({ id: kp, nilai: masuk, e: p.e });
        if (keluar > 0) (kerangka[`${th}|${rantai}|keluar`] ||= []).push({ id: kp, nilai: keluar, e: p.e });
      }
    }
  }
  return kerangka;
}

/** Urutan kerja: semua unit pasti (terbesar dahulu), lalu unit acak bergiliran antarstrata menurut urutan undian. */
export function urutanKerja(rencana) {
  const pasti = [];
  const acakPer = [];
  for (const [strata, unit] of Object.entries(rencana)) {
    for (const u of unit) if (u.strata === "pasti") pasti.push({ strata, u });
    acakPer.push(unit.filter((u) => u.strata === "acak").map((u) => ({ strata, u })));
  }
  pasti.sort((a, b) => b.u.nilai - a.u.nilai);
  const giliran = [];
  const maks = Math.max(0, ...acakPer.map((x) => x.length));
  for (let i = 0; i < maks; i++) for (const daftar of acakPer) if (daftar[i]) giliran.push(daftar[i]);
  return [...pasti, ...giliran];
}

/**
 * Taksir rasio satu strata dari unit yang sudah ditafsirkan. Unit acak yang
 * sudah ditafsirkan adalah awalan urutan undian, sehingga tetap sampel acak
 * sederhana; peluang terpilihnya dihitung ulang dari jumlah yang selesai.
 */
export function taksirStrata(rencana, tafsiran, kunciTafsir) {
  const pasti = rencana.filter((u) => u.strata === "pasti");
  const acakRencana = rencana.filter((u) => u.strata === "acak");
  const Nsisa = acakRencana.length ? Math.round(acakRencana[0].m / acakRencana[0].pi) : 0;
  const selesai = [];
  for (const u of pasti) { const t = tafsiran[kunciTafsir(u)]; if (t) selesai.push({ ...u, rincian: rincianUnit(t, u.nilai) }); }
  const acakSelesai = [];
  for (const u of acakRencana) { const t = tafsiran[kunciTafsir(u)]; if (!t) break; acakSelesai.push({ ...u, rincian: rincianUnit(t, u.nilai) }); }
  const pi = Nsisa ? acakSelesai.length / Nsisa : 1;
  for (const u of acakSelesai) selesai.push({ ...u, pi });
  const hasil = taksir(selesai, Nsisa);
  return {
    ...hasil,
    n_rencana: rencana.length, n_pasti: selesai.filter((u) => u.strata === "pasti").length, n_acak: acakSelesai.length,
    N_acak: Nsisa, lengkap: selesai.length === rencana.length,
  };
}

export { riwayatPihak };

export async function jalankan({ ambil = fetch, env = process.env, arg = {}, cache = CACHE, terbit = TERBIT, kini = new Date() } = {}) {
  const mulai = Date.now(), dariPeringatan = PERINGATAN.length;
  const { aset, entitas, parameter } = konfigurasi();
  const label = baca(join(terbit, "label", "alamat.json"), { label: [] }).label;
  const harga = baca(join(terbit, "harga", "harga.json"), { seri: {} }).seri;
  const kurs = baca(join(terbit, "harga", "kurs.json"), { seri: {} }).seri;
  const acuanTerbit = baca(join(terbit, "sampel", "acuan.json"), null);
  const acuan = acuanTerbit?.kurva || ACUAN_BAWAAN;
  const tafsiran = baca(join(cache, "tafsir.json.gz"), {});
  const stempelKal = baca(join(cache, "kalibrasi.json.gz"), {});
  const pihak = {};
  for (const r of Object.keys(aset.rantai)) pihak[r] = new Map(Object.entries(baca(join(cache, `pihak-${r}.json.gz`), {})));

  const kelas = buatKlasifikasi(entitas, indeks(label));
  const nilai = buatPenilai({ aset, harga, kurs });
  const ang = parameter.anggaran.sampel;
  const habis = tenggat(Number(arg.menit || ang.menit));
  const kh = kuotaHarian(cache, parameter.anggaran.batas_harian, kini);
  const pb = {
    etherscan: buatPembatas({ qps: Number(arg.qps || 2), kuota: kh.jatah("etherscan", Number(arg.kuota_etherscan || ang.etherscan)), nama: "etherscan" }),
    trongrid: buatPembatas({ qps: Number(arg.qps || parameter.laju?.trongrid_qps || 5), kuota: kh.jatah("trongrid", Number(arg.kuota_trongrid || ang.trongrid)), nama: "trongrid" }),
    blockchain_info: buatPembatas({ qps: Number(arg.qps || 0.2), kuota: kh.jatah("blockchain_info", Number(arg.kuota_bci || ang.blockchain_info || 0)), nama: "blockchain_info" }),
    mempool: buatPembatas({ qps: Number(arg.qps || 0.5), kuota: Number(arg.kuota_mempool || ang.mempool), nama: "mempool" }),
    blockstream: buatPembatas({ qps: Number(arg.qps || 0.5), kuota: Number(arg.kuota_blockstream || ang.blockstream || 0), nama: "blockstream" }),
    blockcypher: buatPembatas({ qps: Number(arg.qps || 0.4), kuota: Number(arg.kuota_bcy || ang.blockcypher || 0), nama: "blockcypher" }),
  };
  const EVM = Object.keys(aset.rantai).filter((r) => aset.rantai[r].jenis === "evm");
  for (const r of EVM.filter((x) => aset.rantai[x].blockscout)) pb[`blockscout_${r}`] = buatPembatas({ qps: Number(arg.qps || 2), kuota: Number(ang.blockscout ?? 1500), nama: `blockscout_${r}` });
  const es = env.ETHERSCAN_API_KEY ? etherscan({ kunci: env.ETHERSCAN_API_KEY, ambil, pembatas: pb.etherscan }) : null;
  const kuotaAlchemy = kh.jatah("alchemy", Number(parameter.anggaran.sampel?.alchemy ?? 0));
  pb.routescan = buatPembatas({ qps: 1.5, kuota: kh.jatah("routescan", Number(parameter.anggaran.sampel.routescan ?? 0)), nama: "routescan" });
  const evm = klienEvm({ es, bs: klienBlockscout({ aset, ambil, pembatas: (n) => pb[`blockscout_${n}`], kunci: env.BLOCKSCOUT_API_KEY || null, pembatasRoutescan: pb.routescan, kunciAlchemy: env.ALCHEMY_API_KEY || null, pembatasAlchemy: (pb.alchemy ||= buatPembatas({ qps: Number(parameter.laju?.alchemy_qps || 5), kuota: kuotaAlchemy, nama: "alchemy" })) }), aset });
  const klien = {
    es: evm,
    tg: trongrid({ kunci: env.TRONGRID_API_KEY, ambil, pembatas: pb.trongrid }),
    mp: mempool({ ambil, pembatas: { "mempool.space": pb.mempool, "blockstream.info": pb.blockstream }, jedaPulih: Number(arg.jeda_pulih ?? 120_000), tidurMaks: Number(arg.tidur_maks ?? 180_000),
      tambahan: env.BLOCKSTREAM_CLIENT_ID && env.BLOCKSTREAM_CLIENT_SECRET ? [{ dasar: DASAR_BLOCKSTREAM_ENT, nama: "kunci", pembatas: buatPembatas({ qps: Number(arg.qps || 2), kuota: Number(ang.blockstream_kunci || 0), nama: "blockstream_kunci" }), header: tokenBlockstream({ ambil, id: env.BLOCKSTREAM_CLIENT_ID, rahasia: env.BLOCKSTREAM_CLIENT_SECRET }) }] : [] }),
    bci: (ang.blockchain_info || arg.kuota_bci) ? blockchainInfo({ ambil, pembatas: pb.blockchain_info }) : null,
    bcy: (ang.blockcypher || arg.kuota_bcy) ? blockcypher({ ambil, pembatas: pb.blockcypher, token: env.BLOCKCYPHER_TOKEN || null }) : null,
  };
  pb.helius = buatPembatas({ qps: Number(parameter.laju?.helius_qps || 2), kuota: kh.jatah("helius", Number(ang.helius ?? 0)), nama: "helius" });
  pb.alchemy_solana = buatPembatas({ qps: Number(parameter.laju?.alchemy_solana_qps || 5), kuota: kh.jatah("alchemy_solana", Number(ang.alchemy_solana ?? 0)), nama: "alchemy_solana" });
  klien.sol = helius({ kunci: env.HELIUS_API_KEY, ambil, pembatas: pb.helius });
  // Alchemy Solana tetap disiapkan sebagai cadangan saat jatah Helius habis pada jalan ini
  klien.solAl = alchemySolana({ kunci: env.ALCHEMY_API_KEY, ambil, pembatas: pb.alchemy_solana });
  klien.lain = klienRantaiLain({ aset, ambil, pembatas: (n) => (pb[n] ||= buatPembatas({ qps: Number(arg.qps || parameter.laju?.[`${n}_qps`] || 1), kuota: kh.jatah(n, Number(ang[n] ?? 0)), nama: n })) });
  const sudahLog = new Set();
  klien.saatBeralih = (e, ke = "blockchain.info", rantai = "bitcoin") => { if (!sudahLog.has(ke)) { sudahLog.add(ke); log(`sampel: ${rantai} beralih ke ${ke} (${e.message})`); } };

  // 1. Rencana sampel per strata
  const kerangka = susunKerangka(pihak);
  const rencana = {};
  const ukuran = {};
  for (const [strata, unit] of Object.entries(kerangka)) {
    const dipilih = pilihSampel(unit, {
      pasti: parameter.sampel.pasti_per_tahun, acakN: parameter.sampel.acak_per_tahun, semai: semaiDari(strata),
    });
    const m = dipilih.filter((u) => u.strata === "acak").length;
    rencana[strata] = dipilih.map((u) => ({ ...u, m, arah: strata.split("|")[2], rantai: strata.split("|")[1] }));
    ukuran[strata] = { N: unit.length, nilai: unit.reduce((s, u) => s + u.nilai, 0) };
  }
  const kunciTafsir = (u) => `${u.id}|${u.arah}|${u.e}`;

  // 2. Tafsirkan unit sesuai urutan kerja, memakai tafsiran tersimpan bila masih segar
  const riwayat = new Map();
  const batasUmur = kini.getTime() - UMUR_TAFSIR_HARI * 86400_000;
  const stat = { baru: 0, tersimpan: 0, dilewati: 0, gagal: 0 };
  let berhenti = null;
  const lewatiRantai = new Set();
  for (const { u } of urutanKerja(rencana)) {
    const kt = kunciTafsir(u);
    const ada = tafsiran[kt];
    if (ada && Date.parse(ada.diperiksa) > batasUmur) { stat.tersimpan++; continue; }
    if (habis()) { berhenti = "waktu"; break; }
    const [rantai, alamat] = [u.id.slice(0, u.id.indexOf(":")), u.id.slice(u.id.indexOf(":") + 1)];
    if (lewatiRantai.has(rantai)) { stat.dilewati++; continue; }
    // "tak-diketahui" adalah penanda transaksi UTXO tanpa counterparty yang bisa dibaca (mis. output
    // nonstandar), bukan alamat. Tidak ada riwayat yang bisa ditarik; unit ini dibiarkan tanpa tafsiran.
    if (alamat === TAK_DIKETAHUI) { stat.dilewati++; continue; }
    try {
      if (!riwayat.has(u.id)) {
        riwayat.clear(); // simpan paling banyak satu riwayat (kedua arah satu pihak biasanya berurutan)
        riwayat.set(u.id, await riwayatPihak({ rantai, alamat, aset, klien, halaman: parameter.sampel.maks_halaman_per_pihak }));
      }
      const t = tafsirPihak({ alamat, arah: u.arah, entitas: u.e, transfer: riwayat.get(u.id), kelas, nilai, parameter, acuan });
      tafsiran[kt] = { peran: t.peran, porsi: t.porsi, p: t.p, diperiksa: kini.toISOString(), n: riwayat.get(u.id).length };
      if (t.stempelKalibrasi.length) stempelKal[u.id] = t.stempelKalibrasi.slice(-200);
      stat.baru++;
    } catch (e) {
      if (e instanceof GalatSumber && (e.status === "kuota" || e.status === "tanpa-kunci" || e.status === "tak-terjangkau")) {
        // penyedia satu chain tidak dapat dipakai lagi pada jalan ini: lewati chain itu, lanjutkan yang lain
        // chain yang dilayani penyedia yang sama ikut dilewati (mis. semua chain lewat Etherscan)
        const pny = EVM.includes(rantai) ? evm.penyedia(rantai) : null;
        const grup = pny === "etherscan" ? EVM.filter((r) => evm.penyedia(r) === "etherscan") : [rantai];
        grup.forEach((r) => lewatiRantai.add(r));
        if (e.status !== "tanpa-kunci") log(`sampel: ${e.message} Rantai ${grup.join(", ")} dilewati pada jalan ini.`);
        stat.dilewati++; continue;
      }
      stat.gagal++;
      log(`tafsir gagal ${rantai}:`, e.message);
    }
    if (stat.baru && stat.baru % 25 === 0) { kh.simpan(pb); tulis(join(cache, "tafsir.json.gz"), tafsiran); tulis(join(cache, "kalibrasi.json.gz"), stempelKal); }
  }
  tulis(join(cache, "tafsir.json.gz"), tafsiran);
  tulis(join(cache, "kalibrasi.json.gz"), stempelKal);
  kh.simpan(pb);

  // 3. Taksiran per strata dan ringkasan peran (tanpa alamat)
  const taksiran = {};
  const peran = {};
  for (const [strata, unit] of Object.entries(rencana)) {
    taksiran[strata] = { ...taksirStrata(unit, tafsiran, kunciTafsir), N: ukuran[strata].N, nilai_kerangka: ukuran[strata].nilai };
    for (const u of unit) {
      const t = tafsiran[kunciTafsir(u)];
      if (!t) continue;
      const o = ((peran[strata] ||= {})[t.peran] ||= { n: 0, nilai: 0 });
      o.n++; o.nilai += u.nilai;
    }
  }

  // 4. Kalibrasi kurva aktivitas dari setoran ke alamat setoran exchange lokal (diasumsikan WIB)
  const semuaStempel = Object.values(stempelKal).flat();
  const kurvaBaru = kalibrasi(semuaStempel, 7, parameter.zona.kalibrasi_minimum);
  tulis(join(terbit, "sampel", "acuan.json"), {
    dibuat: kini.toISOString(),
    sumber: kurvaBaru ? "kalibrasi" : "bawaan",
    n_stempel: semuaStempel.length,
    n_alamat_setoran: Object.keys(stempelKal).length,
    kurva: kurvaBaru || ACUAN_BAWAAN,
    catatan: kurvaBaru
      ? "Kurva aktivitas lokal per jam dari setoran pengguna ke alamat setoran pedagang Indonesia, diasumsikan berzona WIB."
      : `Stempel kalibrasi belum mencapai ${parameter.zona.kalibrasi_minimum}; kurva bawaan dipakai.`,
  }, { rapi: true });

  const ringkas = { ...stat, berhenti, rantai_dilewati: [...lewatiRantai], strata: Object.keys(rencana).length, panggilan: Object.fromEntries(Object.entries(pb).map(([k, v]) => [k, v.terpakai])) };
  tulis(join(terbit, "sampel", "taksiran.json"), { dibuat: kini.toISOString(), metode: "Horvitz–Thompson berstrata; rasio dengan galat baku linearisasi", ringkas, taksiran, peran }, { rapi: true });
  log("sampel:", JSON.stringify(ringkas));
  laporTahap(cache, "sampel", { mulai, pb, dariPeringatan, hasil: ringkas });
  return { taksiran, peran, ringkas };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  jalankan({ arg: argumen() }).catch((e) => { console.error(e); process.exit(1); });
}
