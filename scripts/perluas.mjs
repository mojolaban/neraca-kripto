// Perluasan label exchange lokal dengan heuristik on-chain (input bersama untuk Bitcoin,
// wallet internal untuk EVM dan TRON). Berjalan setelah registri label dan harga, sebelum tahap A,
// sehingga wallet baru langsung ikut ditarik.
//
// Keluaran:
//   web/data/label/turunan.json  label turunan beserta bukti (diterbitkan; semuanya alamat layanan)
//   web/data/label/alamat.json   registri label diperbarui dengan label turunan
//   .cache/label-deposit.json    deposit address hasil pola sapuan (TIDAK diterbitkan: satu alamat per
//                                nasabah, jadi yang terbit hanya jumlah dan porsi nilainya per exchange).
//                                Sengaja tidak dijadikan sasaran tarik: agregat dicatat bertahap, sehingga
//                                sapuan lama yang sudah tercatat sebagai arus tanpa label akan terhitung dua kali.
//   .cache/btc-kluster.json.gz   akumulasi kluster input bersama antarjalan
//
// Variabel lingkungan: ETHERSCAN_API_KEY, TRONGRID_API_KEY, BLOCKSTREAM_CLIENT_ID/SECRET (opsional).

import { join } from "node:path";
import { konfigurasi, baca, tulis, log, tenggat, argumen, kuotaHarian, laporTahap, PERINGATAN, CACHE, TERBIT } from "./umum.mjs";
import { etherscan, trongrid, mempool, tokenBlockstream, DASAR_BLOCKSTREAM_ENT, buatPembatas, GalatSumber, klienBlockscout, klienEvm, panggil, nansen } from "../web/js/inti/sumber.js";
import { indeks, gabung } from "../web/js/inti/label.js";
import { buatPenilai } from "../web/js/inti/nilai.js";
import { buatKlasifikasi } from "../web/js/inti/agregat.js";
import { riwayatPihak } from "../web/js/inti/riwayat.js";
import { klienRantaiLain } from "../web/js/inti/rantailain.js";
import { inputBersama, labelDariKluster, ujiDompetInternal, pilihKandidat, pilihDeposit, ujiDeposit, dariTronscanTag } from "../web/js/inti/perluas.js";
import { ekstrakFitur, nilaiSemua, porosTiruan } from "../web/js/inti/sidik.js";
import { buatPencocok, dariNansenPemegang, dariNansenLabel, RANTAI_NANSEN, META_BLOCKSCOUT, CHAIN_META, dariMetadataBlockscout, dariTronscanCari } from "../web/js/inti/label.js";

export async function jalankan({ ambil = fetch, env = process.env, arg = {}, cache = CACHE, terbit = TERBIT } = {}) {
  const mulai = Date.now(), dariPeringatan = PERINGATAN.length;
  const { aset, entitas, parameter, deteksi } = konfigurasi();
  const P = parameter.perluas || {};
  const laporan = { dibuat: new Date().toISOString(), bitcoin: {}, internal: {}, galat: [] };
  if (P.aktif === false) { log("perluas: nonaktif"); return laporan; }
  const reg = baca(join(terbit, "label", "alamat.json"), { label: [] });
  const DEP = "heuristik:deposit-sapuan";
  const turunanTerbit = baca(join(terbit, "label", "turunan.json"), { label: [] }).label || [];
  // versi awal sempat menulis deposit address ke berkas terbit; dipindahkan ke cache
  const lamaDeposit = gabung(baca(join(cache, "label-deposit.json"), { label: [] }).label || [], turunanTerbit.filter((l) => l.sumber === DEP));
  const lamaTurunan = turunanTerbit.filter((l) => l.sumber !== DEP);
  const idEnt = new Set(entitas.entitas.filter((e) => e.yurisdiksi === "ID" && e.jenis !== "penerbit").map((e) => e.id));
  const harga = baca(join(terbit, "harga", "harga.json"), { seri: {} }).seri;
  const kurs = baca(join(terbit, "harga", "kurs.json"), { seri: {} }).seri;
  const nilai = buatPenilai({ aset, harga, kurs });
  const semuaLabel = gabung(reg.label.filter((l) => l.sumber !== DEP), lamaTurunan, lamaDeposit);
  const kelas = buatKlasifikasi(entitas, indeks(semuaLabel));
  const A = parameter.anggaran.perluas || {};
  const habis = tenggat(Number(arg.menit || A.menit || 15));
  // Tahap penelusuran (1–2b) memakai paling banyak 65% waktu, supaya tahap label publik yang murah
  // (Tronscan, metadata Blockscout) selalu sempat berjalan dan exchange lokal baru bisa dikenali.
  const habisAwal = tenggat(Number(arg.menit || A.menit || 15) * Number(P?.porsi_waktu_penelusuran ?? 0.65));

  const kh = kuotaHarian(cache, parameter.anggaran.batas_harian);
  const pb = {
    etherscan: buatPembatas({ qps: Number(arg.qps || 2), kuota: kh.jatah("etherscan", A.etherscan ?? 600), nama: "etherscan" }),
    trongrid: buatPembatas({ qps: Number(arg.qps || 4), kuota: kh.jatah("trongrid", A.trongrid ?? 600), nama: "trongrid" }),
    mempool: buatPembatas({ qps: Number(arg.qps || 0.5), kuota: A.mempool ?? 120, nama: "mempool" }),
    blockstream: buatPembatas({ qps: Number(arg.qps || 0.5), kuota: A.blockstream ?? 120, nama: "blockstream" }),
  };
  for (const r of Object.keys(aset.rantai).filter((x) => aset.rantai[x].blockscout)) pb[`blockscout_${r}`] = buatPembatas({ qps: Number(arg.qps || 2), kuota: Number(A.blockscout ?? 400), nama: `blockscout_${r}` });
  const esAsli = env.ETHERSCAN_API_KEY ? etherscan({ kunci: env.ETHERSCAN_API_KEY, ambil, pembatas: pb.etherscan }) : null;
  const kuotaAlchemy = kh.jatah("alchemy", Number(parameter.anggaran.perluas?.alchemy ?? 0));
  pb.routescan = buatPembatas({ qps: 1.5, kuota: kh.jatah("routescan", Number(parameter.anggaran.perluas.routescan ?? 0)), nama: "routescan" });
  const es = klienEvm({ es: esAsli, bs: klienBlockscout({ aset, ambil, pembatas: (n) => pb[`blockscout_${n}`], kunci: env.BLOCKSCOUT_API_KEY || null, pembatasRoutescan: pb.routescan, kunciAlchemy: env.ALCHEMY_API_KEY || null, pembatasAlchemy: (pb.alchemy ||= buatPembatas({ qps: Number(parameter.laju?.alchemy_qps || 5), kuota: kuotaAlchemy, nama: "alchemy" })) }), aset });
  const tg = trongrid({ kunci: env.TRONGRID_API_KEY, ambil, pembatas: pb.trongrid });
  // Stellar, XRP Ledger, Algorand: penyedia publik tanpa kunci, jatah kecil khusus perluasan
  const lain = klienRantaiLain({ aset, ambil, pembatas: (n) => (pb[n] ||= buatPembatas({ qps: Number(parameter.laju?.[`${n}_qps`] || 1), kuota: kh.jatah(n, Number(A[n] ?? 0)), nama: n })) });
  const bsEnt = env.BLOCKSTREAM_CLIENT_ID && env.BLOCKSTREAM_CLIENT_SECRET
    ? [{ dasar: DASAR_BLOCKSTREAM_ENT, nama: "kunci", pembatas: buatPembatas({ qps: 2, kuota: 300, nama: "blockstream_kunci" }), header: tokenBlockstream({ ambil, id: env.BLOCKSTREAM_CLIENT_ID, rahasia: env.BLOCKSTREAM_CLIENT_SECRET }) }]
    : [];
  const mp = mempool({ ambil, pembatas: { "mempool.space": pb.mempool, "blockstream.info": pb.blockstream }, tambahan: bsEnt, jedaPulih: Number(arg.jeda_pulih ?? 120_000), tidurMaks: Number(arg.tidur_maks ?? 180_000) });

  // ---- 1. Bitcoin: input bersama dari halaman terbaru setiap wallet berlabel
  const kluster = baca(join(cache, "btc-kluster.json.gz"), {});
  const milik = new Map(semuaLabel.filter((l) => l.rantai === "bitcoin" && idEnt.has(l.entitas)).map((l) => [l.alamat, l.entitas]));
  for (const [alamat, e] of milik) {
    if (habisAwal()) break;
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
  // ---- 1a. Chain UTXO lain (Litecoin input bersama, Cardano kredensial stake sama). Bukti dikumpulkan
  // tahap tarik dari transaksi yang sudah dibaca, jadi tidak ada panggilan API tambahan di sini.
  const klusterUtxo = baca(join(cache, "utxo-kluster.json.gz"), {});
  const JENIS_KLUSTER = {
    "input-bersama": { sumber: "heuristik:input-bersama", heuristik: "input bersama (common-input-ownership)", akhiran: "input bersama" },
    "stake-sama": { sumber: "heuristik:stake-sama", heuristik: "kredensial stake Cardano yang sama dengan wallet exchange", akhiran: "kredensial stake sama" },
  };
  laporan.utxo_lain = {};
  for (const [kunci, kel] of Object.entries(klusterUtxo)) {
    const [rantai, jenis] = kunci.split("|");
    if (!aset.rantai[rantai] || !JENIS_KLUSTER[jenis]) continue;
    const l = labelDariKluster(kel, { minTx: P.min_tx_input_bersama ?? 1, rantai, ...JENIS_KLUSTER[jenis] }).filter((x) => idEnt.has(x.entitas));
    labelBtc.push(...l);
    laporan.utxo_lain[kunci] = l.length;
  }

  // ---- 1b. Nansen (butuh NANSEN_API_KEY). Pedoman redistribusi Nansen melarang label alamatnya
  // diterbitkan, jadi label Nansen hanya disimpan di cache dan dipakai sebagai PETUNJUK: alamat yang
  // ditandai Nansen sebagai wallet exchange lokal diuji ulang dengan uji wallet internal (bukti on-chain
  // sendiri) pada langkah 2. Yang terbit hanya label yang lolos uji itu, dengan bukti transaksinya.
  // Hemat kredit: pemegang USDT/USDC berlabel exchange (sampai 1.000 alamat, 5 kredit per panggilan)
  // bergiliran antar chain, lalu label untuk counterparty terbesar (jawaban kosong tidak memakan kredit).
  const N = P.nansen || {};
  const simpanN = baca(join(cache, "nansen.json"), { posisi: 0, label: [], diuji: {} });
  laporan.nansen = env.NANSEN_API_KEY && N.aktif !== false ? { panggilan: 0, petunjuk_baru: 0, kredit_awal: null, kredit_akhir: null } : (env.NANSEN_API_KEY ? "nonaktif" : "tanpa kunci");
  if (env.NANSEN_API_KEY && N.aktif !== false) {
    const cocok = buatPencocok(entitas);
    pb.nansen = buatPembatas({ qps: Number(arg.qps_nansen || 2), kuota: A.nansen ?? 120, nama: "nansen" });
    const ns = nansen({ kunci: env.NANSEN_API_KEY, ambil, pembatas: pb.nansen });
    const L = laporan.nansen, baruN = [];
    try { await ns.akun(); } catch (err) { laporan.galat.push(`nansen akun: ${err.message}`); }
    L.kredit_awal = ns.sisa;
    const cukup = (biaya) => ns.sisa == null || ns.sisa - biaya >= (N.kredit_cadangan ?? 0);
    const giliran = [];
    for (const rantai of N.rantai || Object.keys(RANTAI_NANSEN)) {
      for (const [alamat, t] of Object.entries(aset.rantai[rantai]?.token || {})) if ((N.simbol || ["USDT", "USDC"]).includes(t.simbol))
        for (let h = 1; h <= (N.halaman_maks ?? 2); h++) giliran.push({ rantai, token: alamat, halaman: h });
    }
    const p0 = simpanN.posisi || 0;
    for (let i = 0; i < Math.min(giliran.length, N.pemegang_per_jalan ?? 4); i++) {
      if (habisAwal() || pb.nansen.diblokir || !cukup(5)) break;
      const g = giliran[(p0 + i) % giliran.length];
      try {
        L.panggilan++;
        baruN.push(...dariNansenPemegang(await ns.pemegangExchange({ chain: RANTAI_NANSEN[g.rantai], token: g.token, halaman: g.halaman, perHalaman: N.per_halaman ?? 1000 }), g.rantai, cocok));
        simpanN.posisi = (p0 + i + 1) % giliran.length;
      } catch (err) { laporan.galat.push(`nansen pemegang ${g.rantai}: ${err.message}`); if (err.status === 402 || err.status === 403) break; }
    }
    const sudah = new Set([...reg.label, ...simpanN.label].map((l) => `${l.rantai}:${l.alamat}`));
    const kand = [];
    for (const rantai of Object.keys(RANTAI_NANSEN)) {
      for (const [k, p] of Object.entries(baca(join(cache, `pihak-${rantai}.json.gz`), {}))) {
        if (!idEnt.has(p?.e)) continue;
        const alamat = k.slice(k.indexOf(":") + 1);
        if (sudah.has(`${rantai}:${alamat}`) || simpanN.diuji[`${rantai}:${alamat}`]) continue;
        let v = 0;
        for (const x of Object.values(p.t || {})) v += (x[0] || 0) + (x[1] || 0);
        if (v >= (N.min_usd_label ?? 50_000)) kand.push({ rantai, alamat, v });
      }
    }
    kand.sort((a, b) => b.v - a.v);
    for (const k of kand.slice(0, N.label_per_jalan ?? 40)) {
      if (habisAwal() || pb.nansen.diblokir || !cukup(10)) break;
      try {
        L.panggilan++;
        const l = dariNansenLabel(await ns.label(k.alamat, RANTAI_NANSEN[k.rantai]), k.rantai, k.alamat, cocok);
        simpanN.diuji[`${k.rantai}:${k.alamat}`] = laporan.dibuat.slice(0, 10);
        if (l) baruN.push(l);
      } catch (err) { laporan.galat.push(`nansen label: ${err.message}`); if (err.status === 402 || err.status === 403) break; }
    }
    L.kredit_akhir = ns.sisa;
    const n0 = simpanN.label.length;
    simpanN.label = gabung(simpanN.label, baruN);
    L.petunjuk_baru = simpanN.label.length - n0;
    tulis(join(cache, "nansen.json"), simpanN);
  }
  // petunjuk untuk langkah 2: wallet non-deposit exchange lokal menurut Nansen yang belum berlabel di registri
  const terdaftar = new Set(semuaLabel.map((l) => `${l.rantai}:${l.alamat}`));
  const petunjukN = (N.petunjuk_uji_ulang === false ? [] : simpanN.label || []).filter((l) => !l.deposit && idEnt.has(l.entitas) && !terdaftar.has(`${l.rantai}:${l.alamat}`));

  // ---- 2. EVM, TRON, dan chain berbasis akun lain (Stellar, XRP Ledger, Algorand): wallet internal
  // dari kandidat counterparty bernilai terbesar
  const labelInternal = [];
  const sudahDiuji = new Set(lamaTurunan.filter((l) => l.sumber === "heuristik:dompet-internal").map((l) => `${l.rantai}:${l.alamat}`));
  const diuji = baca(join(cache, "perluas-diuji.json"), {});
  for (const rantai of Object.keys(aset.rantai).filter((r) => aset.rantai[r].jenis === "evm" || r === "tron" || (aset.rantai[r].jenis === "akun" && lain[r]))) {
    const pihak = new Map(Object.entries(baca(join(cache, `pihak-${rantai}.json.gz`), {})));
    const dariPihak = pilihKandidat(pihak, { perEntitas: P.kandidat_per_entitas ?? 12, minUsd: P.min_usd ?? 50_000 });
    // petunjuk Nansen didahulukan; diuji dengan bukti on-chain yang sama seperti kandidat lain
    const kandidat = [...petunjukN.filter((l) => l.rantai === rantai).map((l) => ({ alamat: l.alamat, entitas: l.entitas })), ...dariPihak]
      .filter((k, i, xs) => xs.findIndex((y) => y.alamat === k.alamat) === i)
      .filter((k) => idEnt.has(k.entitas) && !sudahDiuji.has(`${rantai}:${k.alamat}`) && !diuji[`${rantai}:${k.alamat}`]);
    for (const k of kandidat) {
      if (habisAwal()) break;
      if (rantai !== "tron" && !lain[rantai] && !esAsli && !aset.rantai[rantai].blockscout) break;
      try {
        const transfer = await riwayatPihak({ rantai, alamat: k.alamat, aset, klien: { es, tg, lain }, halaman: 1 });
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
  // ---- 2b. EVM dan TRON: deposit address exchange lokal dari pola sapuan
  const labelDeposit = [];
  const D = P.deposit || {};
  const simpanFitur = baca(join(cache, "fitur-deposit.json.gz"), { fitur: {}, acuan: [] });
  const fiturDep = simpanFitur.fitur || {};
  const acuanDep = new Set(simpanFitur.acuan || []);
  laporan.deposit = {};
  if (D.aktif !== false) {
    const sudahDep = new Set(lamaDeposit.map((l) => `${l.rantai}:${l.alamat}`));
    let diujiRun = 0;
    // kandidat yang sudah pernah diuji sebelum mesin multi-bukti ada: riwayatnya ditarik ulang sedikit
    // demi sedikit agar fiturnya ikut tersimpan
    let isiUlang = Number(D.isi_ulang_fitur ?? 150);
    for (const rantai of Object.keys(aset.rantai).filter((r) => aset.rantai[r].jenis === "evm" || r === "tron")) {
      const pihak = new Map(Object.entries(baca(join(cache, `pihak-${rantai}.json.gz`), {})));
      const kandidat = pilihDeposit(pihak, { perEntitas: D.kandidat_per_entitas ?? 60, minUsd: D.min_usd_masuk ?? 2_000, rasioBalik: D.rasio_balik_maks ?? 0.02 })
        .filter((k) => idEnt.has(k.entitas) && !fiturDep[`${rantai}:${k.alamat}`] && ((!sudahDep.has(`${rantai}:${k.alamat}`) && diuji[`dep:${rantai}:${k.alamat}`] === undefined) || isiUlang-- > 0));
      for (const k of kandidat) {
        if (habisAwal() || diujiRun >= (D.maks_uji_per_jalan ?? 400)) break;
        if (rantai !== "tron" && !esAsli && !aset.rantai[rantai].blockscout) break;
        try {
          diujiRun++;
          const transfer = await riwayatPihak({ rantai, alamat: k.alamat, aset, klien: { es, tg }, halaman: 1 });
          const h = ujiDeposit({ alamat: k.alamat, transfer, kelas, nilai, entitas: k.entitas, ambang: D.porsi_keluar_min ?? 0.95, minKeluarUsd: D.min_keluar_usd ?? 1_000 });
          diuji[`dep:${rantai}:${k.alamat}`] = h ? h.keyakinan : 0;
          // fitur ringkas disimpan di cache kerja untuk dinilai ulang dengan mesin multi-bukti
          fiturDep[`${rantai}:${k.alamat}`] = ekstrakFitur({ alamat: k.alamat, rantai, transfer, kelas, nilai, entitas: k.entitas });
          if (h?.gas) acuanDep.add(`${rantai}:${k.alamat}`);
          if (h) {
            labelDeposit.push({
              rantai, alamat: k.alamat, entitas: k.entitas, nama: `${k.entitas} (deposit address)`, sumber: DEP, keyakinan: h.keyakinan,
              heuristik: h.gas ? "deposit address: diisi gas oleh exchange lalu disapu ke wallet exchange" : "deposit address: disapu berulang ke wallet exchange dari beberapa pengirim",
              porsi: Number(h.porsi.toFixed(3)), bukti: h.bukti,
            });
            laporan.deposit[k.entitas] = (laporan.deposit[k.entitas] || 0) + 1;
          }
        } catch (err) {
          laporan.galat.push(`deposit ${rantai} ${k.alamat.slice(0, 8)}…: ${err.message}`);
          if (err instanceof GalatSumber && err.status === "kuota") break;
        }
      }
    }
    laporan.deposit_diuji = diujiRun;

    // Deposit address yang sudah berlabel publik (misalnya tag "Indodax: Deposit Address" di Blockscout)
    // menjadi acuan profil exchange: riwayatnya ditarik sekali, fiturnya disimpan, lalu dipakai untuk
    // mempelajari jumlah gas khas, kolektor, irama, dan jam sapuan exchange itu.
    let acuanBaru = 0;
    const maksAcuan = Number(D.acuan_label_per_jalan ?? 60);
    for (const l of semuaLabel) {
      if (acuanBaru >= maksAcuan || habisAwal()) break;
      if (l.peran !== "deposit" || !idEnt.has(l.entitas) || !CHAIN_META[l.rantai]) continue;
      const kunci = `${l.rantai}:${l.alamat}`;
      if (fiturDep[kunci]) { acuanDep.add(kunci); continue; }
      try {
        const transfer = await riwayatPihak({ rantai: l.rantai, alamat: l.alamat, aset, klien: { es, tg }, halaman: 1 });
        fiturDep[kunci] = ekstrakFitur({ alamat: l.alamat, rantai: l.rantai, transfer, kelas, nilai, entitas: l.entitas });
        acuanDep.add(kunci); acuanBaru++;
      } catch (err) {
        laporan.galat.push(`acuan ${l.rantai} ${l.alamat.slice(0, 8)}…: ${err.message}`);
        if (err instanceof GalatSumber && err.status === "kuota") break;
      }
    }
    laporan.deposit_acuan_label = { baru: acuanBaru, total: [...acuanDep].length };
  }
  tulis(join(cache, "perluas-diuji.json"), diuji);

  // ---- 2c. Mesin multi-bukti: nilai ulang semua fitur deposit yang tersimpan (tanpa panggilan API).
  // Profil tiap exchange (jumlah gas khas, kolektor, irama dan jam sapuan) dipelajari dari deposit
  // address yang lolos dengan bukti gas; kandidat lain dinilai terhadap profil itu.
  const labelPoros = [];
  const KECUALI = new Set((deteksi?.poros?.kecualikan || []).map((x) => `${x.rantai}:${x.alamat}`));
  laporan.multi_bukti = deteksi ? { dinilai: 0, per_keyakinan: {}, naik: 0, baru: 0, turun: 0, evaluasi: {} } : "tanpa konfigurasi";
  if (deteksi && Object.keys(fiturDep).length) {
    const { hasil, evaluasi, poros, tiruan } = nilaiSemua(fiturDep, acuanDep, deteksi, { kenal: semuaLabel.filter((l) => l.sumber !== DEP && !String(l.sumber || "").startsWith("heuristik:poros")).map((l) => l.alamat) });
    const M = laporan.multi_bukti;
    M.evaluasi = evaluasi;
    // Poros: pengisi gas dan kolektor tanpa label yang melayani banyak deposit address satu exchange.
    // Diterbitkan sebagai label wallet internal exchange; jalan berikutnya menarik riwayatnya sehingga
    // deposit address lain yang dilayaninya ikut menjadi kandidat (perluasan bertahap).
    const maksPoros = deteksi.poros?.label_per_jalan ?? 40;
    const sudahBerlabel = new Set(semuaLabel.map((l) => `${l.rantai}:${l.alamat}`));
    const porosBaru = (poros || []).filter((l) => !sudahBerlabel.has(`${l.rantai}:${l.alamat}`) && !KECUALI.has(`${l.rantai}:${l.alamat}`)).sort((x, y) => y.n - x.n).slice(0, maksPoros);
    for (const l of porosBaru) labelPoros.push({
      rantai: l.rantai, alamat: l.alamat, entitas: l.entitas,
      nama: `${l.entitas} (${l.peran === "pengisi" ? "pemasok biaya gas" : "wallet penampung"})`,
      sumber: l.peran === "pengisi" ? "heuristik:poros-pengisi-gas" : "heuristik:poros-kolektor",
      keyakinan: l.keyakinan, heuristik: `penelusuran berantai: ${l.peran === "pengisi" ? "membayari biaya gas" : "menampung dana dari"} ${l.n} deposit address satu exchange`,
      n_deposit: l.n, bukti: l.bukti,
    });
    M.poros = { ditemukan: (poros || []).length, tiruan_dibuang: (tiruan || []).length, diterbitkan: porosBaru.length, pengisi: porosBaru.filter((l) => l.peran === "pengisi").length, kolektor: porosBaru.filter((l) => l.peran === "kolektor").length };
    const urutK = { tinggi: 3, sedang: 2, rendah: 1 };
    const minimal = urutK[deteksi.terbit_minimal || "sedang"];
    const peta = new Map(labelDeposit.map((l) => [`${l.rantai}:${l.alamat}`, l]));
    for (const l of lamaDeposit) if (!peta.has(`${l.rantai}:${l.alamat}`)) peta.set(`${l.rantai}:${l.alamat}`, l);
    for (const [kunci, s] of Object.entries(hasil)) {
      M.dinilai++;
      if (s.keyakinan) M.per_keyakinan[s.keyakinan] = (M.per_keyakinan[s.keyakinan] || 0) + 1;
      const [rantai, alamat] = [kunci.slice(0, kunci.indexOf(":")), kunci.slice(kunci.indexOf(":") + 1)];
      const f = fiturDep[kunci];
      const ada = peta.get(kunci);
      const heuristik = `multi-bukti (p=${s.p}): ${s.bukti.filter((b) => b.llr > 0).slice(0, 3).map((b) => b.heuristik).join("; ")}`;
      const isi = { skor: s.p, bukti_multi: s.bukti.slice(0, 6) };
      if (s.keyakinan && urutK[s.keyakinan] >= minimal) {
        if (ada) {
          if (urutK[s.keyakinan] > (urutK[ada.keyakinan] || 0)) M.naik++;
          peta.set(kunci, { ...ada, keyakinan: s.keyakinan, heuristik, ...isi });
        } else {
          M.baru++;
          peta.set(kunci, { rantai, alamat, entitas: f.entitas, nama: `${f.entitas} (deposit address)`, sumber: DEP, keyakinan: s.keyakinan, heuristik, porsi: f.keluar_usd ? Number((f.keluar_ke_usd / f.keluar_usd).toFixed(3)) : 0, bukti: f.bukti, ...isi });
        }
      } else if (ada && (s.p < deteksi.ambang.rendah)) {
        // bukti penolak lebih kuat daripada aturan dasar: label dicabut
        M.turun++;
        peta.delete(kunci);
      } else if (ada) peta.set(kunci, { ...ada, ...isi });
    }
    // peta kini memuat semua deposit address (lama dan baru) dengan keyakinan terbaru
    M.label_baru_aturan_dasar = labelDeposit.length;
    labelDeposit.length = 0;
    labelDeposit.push(...peta.values());
    lamaDeposit.length = 0;
    log(`multi-bukti: ${M.dinilai} dinilai, ${M.baru} label baru, ${M.naik} naik keyakinan, ${M.turun} dicabut`, JSON.stringify(M.per_keyakinan));
  }
  tulis(join(cache, "fitur-deposit.json.gz"), { fitur: fiturDep, acuan: [...acuanDep] });

  // ---- 3. TRON: label publik Tronscan untuk counterparty wallet exchange lokal (butuh TRONSCAN_API_KEY gratis)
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
    // pemegang USDT terbesar beserta labelnya: wallet exchange sering ada di sini
    try {
      const j = await tanya("/api/stableCoin/holder/top?viewContract=1&sort=USDT&direction=2");
      const h = dariTronscanTag((j?.data || []).map((d) => ({ address: d.address, accountTag: d.accountTag || d.addressTag })), cocok);
      labelTronscan.push(...h.label);
      for (const x of h.takDikenal) tak.set(x.tag, (tak.get(x.tag) || 0) + 1);
    } catch (err) { laporan.galat.push(`tronscan pemegang USDT: ${err.message}`); }
    laporan.tronscan.label = labelTronscan.length;
    laporan.tronscan.tak_dikenal = [...tak.entries()].sort((x, y) => y[1] - x[1]).slice(0, 60).map(([tag, n]) => ({ tag, n }));
  }

  // ---- 3b. TRON: cari nama setiap exchange lokal di Tronscan (search/v2, type=address)
  if (env.TRONSCAN_API_KEY && !pb.tronscan?.diblokir) {
    const cocok = buatPencocok(entitas);
    const pbC = pb.tronscan || buatPembatas({ qps: 1, kuota: 120, nama: "tronscan" });
    laporan.tronscan_cari = { panggilan: 0, label: 0 };
    for (const e of entitas.entitas.filter((x) => idEnt.has(x.id))) {
      if (habis()) break;
      for (const q of e.cari || [e.nama.replace(/\s*\(.*\)\s*/g, "").trim()]) {
        try {
          laporan.tronscan_cari.panggilan++;
          const j = await panggil(ambil, `https://apilist.tronscanapi.com/api/search/v2?term=${encodeURIComponent(q)}&type=address&start=0&limit=50`, { pembatas: pbC, percobaan: 3, header: { "TRON-PRO-API-KEY": env.TRONSCAN_API_KEY, accept: "application/json" } });
          const l = dariTronscanCari(j, cocok).filter((x) => x.entitas === e.id);
          labelTronscan.push(...l); laporan.tronscan_cari.label += l.length;
        } catch (err) { laporan.galat.push(`tronscan cari ${q}: ${err.message}`); }
      }
    }
  }

  // ---- 3c. EVM: periksa counterparty tanpa label terbesar ke layanan metadata Blockscout secara berkelompok.
  // Alamat yang ternyata sudah diberi tag publik (exchange lokal, exchange luar negeri, atau protokol)
  // langsung diberi label; alamat lain dicatat agar tidak diperiksa ulang sebelum 30 hari.
  const labelMeta = [];
  const MB = P.metadata_blockscout || {};
  if (MB.aktif !== false) {
    const cocok = buatPencocok(entitas);
    const sudah = baca(join(cache, "meta-diperiksa.json"), {});
    const kini = Date.now(), segar = Number(MB.periksa_ulang_hari ?? 30) * 86400e3;
    const pbM = buatPembatas({ qps: Number(MB.qps ?? 2), kuota: Number(MB.panggilan ?? 60), nama: "blockscout_meta" });
    pb.blockscout_meta = pbM;
    laporan.metadata_blockscout = { diperiksa: 0, label: 0, panggilan: 0 };
    const cari = (rantai, a) => kelas(rantai, a);
    for (const rantai of Object.keys(CHAIN_META)) {
      if (habis()) break;
      const pihak = Object.entries(baca(join(cache, `pihak-${rantai}.json.gz`), {}));
      const calon = pihak
        .filter(([k, p]) => idEnt.has(p?.e) && /^0x/.test(k.slice(k.indexOf(":") + 1)) && !(kini - (sudah[k] || 0) < segar))
        .map(([k, p]) => ({ k, alamat: k.slice(k.indexOf(":") + 1), v: Object.values(p.t || {}).reduce((s, r) => s + (r[0] || 0) + (r[1] || 0), 0) }))
        .filter((x) => cari(rantai, x.alamat).kelas === "tak-berlabel")
        .sort((x, y) => y.v - x.v).slice(0, Number(MB.alamat_per_rantai ?? 400));
      for (let i = 0; i < calon.length; i += 40) {
        if (habis() || pbM.diblokir) break;
        const grup = calon.slice(i, i + 40);
        try {
          laporan.metadata_blockscout.panggilan++;
          const j = await panggil(ambil, `${META_BLOCKSCOUT}metadata?addresses=${grup.map((x) => x.alamat).join(",")}&chainId=${CHAIN_META[rantai]}`, { pembatas: pbM, percobaan: 3 });
          const l = dariMetadataBlockscout(j, rantai, cocok).map((x) => ({ ...x, heuristik: "tag publik Blockscout untuk counterparty tanpa label" }));
          labelMeta.push(...l);
          laporan.metadata_blockscout.label += l.length;
          for (const x of grup) sudah[x.k] = kini;
          laporan.metadata_blockscout.diperiksa += grup.length;
        } catch (err) {
          laporan.galat.push(`metadata blockscout ${rantai}: ${err.message}`);
          if (err instanceof GalatSumber && err.status === "kuota") break;
        }
      }
    }
    tulis(join(cache, "meta-diperiksa.json"), sudah);
  }

  kh.simpan(pb);
  // ---- 4. Gabungkan dan terbitkan
  const deposit = gabung(lamaDeposit, labelDeposit);
  tulis(join(cache, "label-deposit.json"), { dibuat: laporan.dibuat, label: deposit });
  laporan.deposit_total = {};
  for (const l of deposit) laporan.deposit_total[l.entitas] = (laporan.deposit_total[l.entitas] || 0) + 1;
  // porsi nilai arus masuk dari pihak tanpa label yang kini dikenali sebagai deposit address
  laporan.deposit_porsi_nilai = {};
  for (const rantai of Object.keys(aset.rantai).filter((r) => r !== "bitcoin")) {
    const pihak = baca(join(cache, `pihak-${rantai}.json.gz`), {});
    const dep = new Set(deposit.filter((l) => l.rantai === rantai).map((l) => l.alamat));
    for (const [k, p] of Object.entries(pihak)) {
      if (!idEnt.has(p?.e)) continue;
      let masuk = 0;
      for (const r of Object.values(p.t || {})) masuk += r[0] || 0;
      const x = (laporan.deposit_porsi_nilai[p.e] ||= { masuk_usd: 0, dari_deposit_usd: 0 });
      x.masuk_usd += masuk;
      if (dep.has(k.slice(k.indexOf(":") + 1))) x.dari_deposit_usd += masuk;
    }
  }
  for (const x of Object.values(laporan.deposit_porsi_nilai)) { x.porsi = x.masuk_usd ? Number((x.dari_deposit_usd / x.masuk_usd).toFixed(4)) : 0; x.masuk_usd = Math.round(x.masuk_usd); x.dari_deposit_usd = Math.round(x.dari_deposit_usd); }
  laporan.deposit_keyakinan = { sedang: deposit.filter((l) => l.keyakinan === "sedang").length, rendah: deposit.filter((l) => l.keyakinan === "rendah").length };
  // Label poros yang ternyata alamat tiruan (address poisoning) dari wallet berlabel dicabut.
  const TIRUAN = porosTiruan([...lamaTurunan, ...labelPoros], semuaLabel.filter((l) => l.sumber !== DEP && !String(l.sumber || "").startsWith("heuristik:poros")).map((l) => l.alamat));
  if (TIRUAN.size) log(`perluas: ${TIRUAN.size} label poros dicabut karena alamat tiruan wallet berlabel`);
  const turunan = gabung(lamaTurunan, labelBtc, labelInternal, labelTronscan, labelPoros, labelMeta).filter((l) => !KECUALI.has(`${l.rantai}:${l.alamat}`) && !TIRUAN.has(`${l.rantai}:${l.alamat}`)).filter((l) => (l.sumber?.startsWith("heuristik:") && l.sumber !== DEP) || l.sumber === "tronscan-tag" || l.sumber?.startsWith("blockscout-metadata"));
  laporan.jumlah = turunan.length;
  laporan.per_entitas = {};
  for (const l of turunan) { const k = l.entitas || `protokol:${l.protokol}`; laporan.per_entitas[k] = (laporan.per_entitas[k] || 0) + 1; }
  tulis(join(terbit, "label", "turunan.json"), { ...laporan, label: turunan }, { rapi: false });
  const semua = gabung(reg.label.filter((l) => l.sumber !== DEP && !KECUALI.has(`${l.rantai}:${l.alamat}`) && !TIRUAN.has(`${l.rantai}:${l.alamat}`)), turunan);
  const perEntitas = {};
  for (const l of semua) {
    const k = l.entitas || `protokol:${l.protokol}`;
    (perEntitas[k] ||= {})[l.rantai] = (perEntitas[k][l.rantai] || 0) + 1;
  }
  const sumber = { ...(reg.sumber || {}), turunan: turunan.length };
  tulis(join(terbit, "label", "alamat.json"), { ...reg, sumber, jumlah: semua.length, per_entitas: perEntitas, label: semua }, { rapi: false });
  const ringkas = baca(join(terbit, "label", "ringkas.json"), {});
  tulis(join(terbit, "label", "ringkas.json"), { ...ringkas, sumber, jumlah: semua.length, per_entitas: perEntitas }, { rapi: false });
  log(`perluas: ${turunan.length} label turunan`, JSON.stringify({ bitcoin: laporan.bitcoin, internal: laporan.internal, deposit: laporan.deposit, diuji_deposit: laporan.deposit_diuji, galat: laporan.galat.length }));
  laporTahap(cache, "perluas", { mulai, pb, dariPeringatan, hasil: { label_turunan: turunan.length, baru: turunan.length - lamaTurunan.length, per_entitas: laporan.per_entitas, deposit_address: deposit.length, deposit_baru: laporan.multi_bukti?.baru != null ? (laporan.multi_bukti.label_baru_aturan_dasar ?? 0) + laporan.multi_bukti.baru : labelDeposit.length, multi_bukti: laporan.multi_bukti?.per_keyakinan, galat: laporan.galat.length } });
  return laporan;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  jalankan({ arg: argumen() }).catch((e) => { console.error(e); process.exit(1); });
}
