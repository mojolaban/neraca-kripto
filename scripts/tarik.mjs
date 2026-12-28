// Lapisan 1: tarik seluruh riwayat transfer wallet entitas Indonesia secara
// bertahap (berkelanjutan antarjalan), nilai dalam USD dan IDR, lalu agregasi.
//
// Keadaan (titik lanjut, agregat, kerangka counterparty) disimpan di .cache/
// yang dipertahankan GitHub Actions cache. Yang diterbitkan hanya agregat.
//
// Variabel lingkungan: ETHERSCAN_API_KEY, TRONGRID_API_KEY.
// Opsi: --chain=ethereum,tron  --menit=300  --ambil=modul-uji (untuk tes)

import { join } from "node:path";
import { konfigurasi, baca, tulis, log, tenggat, argumen, kuotaHarian, laporTahap, PERINGATAN, CACHE, TERBIT } from "./umum.mjs";
import { migrasiCache, VERSI_NORMALISASI } from "./migrasi.mjs";
import { helius, alchemySolana, dariTransaksiParsed } from "../web/js/inti/solana.js";
import { klienRantaiLain } from "../web/js/inti/rantailain.js";
import { etherscan, trongrid, mempool, blockchainInfo, blockcypher, tokenBlockstream, DASAR_BLOCKSTREAM_ENT, buatPembatas, GalatSumber, HALAMAN_BCI, klienBlockscout, klienEvm } from "../web/js/inti/sumber.js";
import { dariEtherscanTx, dariEtherscanToken, dariTronTrc20, dariTronTrx, dariMempool } from "../web/js/inti/normalisasi.js";
import { indeks } from "../web/js/inti/label.js";
import { buatPenilai } from "../web/js/inti/nilai.js";
import { buatKlasifikasi, agregatBaru, catat } from "../web/js/inti/agregat.js";
import { kunci as kunciAlamat } from "../web/js/inti/kode.js";


export async function jalankan({ ambil = fetch, env = process.env, arg = {}, cache = CACHE, terbit = TERBIT } = {}) {
  const mulai = Date.now(), dariPeringatan = PERINGATAN.length;
  const { aset, entitas, parameter } = konfigurasi();
  const EVM = Object.keys(aset.rantai).filter((r) => aset.rantai[r].jenis === "evm");
  // Alamat EVM yang sama dipakai pemilik yang sama di semua chain EVM (kunci privat yang sama).
  // Wallet exchange lokal yang dikenal di Ethereum ikut ditarik di chain "cermin" dengan keyakinan rendah.
  const CERMIN = (parameter.cermin_evm?.rantai || []).filter((r) => EVM.includes(r));
  const label = baca(join(terbit, "label", "alamat.json"), { label: [] }).label;
  const harga = baca(join(terbit, "harga", "harga.json"), { seri: {} }).seri;
  const kurs = baca(join(terbit, "harga", "kurs.json"), { seri: {} }).seri;
  migrasiCache(cache);
  const keadaan = baca(join(cache, "keadaan.json"), { alamat: {}, normalisasi: VERSI_NORMALISASI });
  // Catatan pemeriksaan: berapa transfer yang sudah sempat ditarik dari alamat yang kini dikecualikan
  // (deteksi.json poros.kecualikan). Transfer itu tetap ada di agregat sampai migrasi cache; angka ini
  // dipakai untuk menilai perlu tidaknya migrasi.
  const dikecualikan = new Set((baca(join(terbit, "konfigurasi", "deteksi.json"), {}).poros?.kecualikan || []).map((x) => String(x.alamat).toLowerCase()));
  if (dikecualikan.size) {
    const sisa = Object.values(keadaan.alamat || {}).filter((v) => dikecualikan.has(String(v.alamat || "").toLowerCase()))
      .map((v) => `${v.rantai}:${String(v.alamat).slice(0, 8)}…=${Object.values(v.aliran || {}).reduce((s, x) => s + (x.n || 0), 0)}`);
    if (sisa.length) log(`tarik: transfer yang sudah ditarik dari alamat dikecualikan: ${sisa.join(", ")}`);
  }
  const ag = baca(join(cache, "agregat.json"), agregatBaru());
  const pihak = {};
  for (const r of Object.keys(aset.rantai)) pihak[r] = new Map(Object.entries(baca(join(cache, `pihak-${r}.json.gz`), {})));
  const btcTerlihat = baca(join(cache, "btc-terlihat.json.gz"), {});
  // txid yang sudah tercatat per entitas di chain UTXO lain (Litecoin, Cardano), agar transaksi yang
  // melibatkan beberapa wallet satu exchange tidak dihitung dua kali
  const utxoTerlihat = baca(join(cache, "utxo-terlihat.json.gz"), {});
  // alamat yang terbukti satu pemilik dengan wallet exchange lokal (input bersama, kredensial stake sama);
  // diubah menjadi label turunan pada tahap perluas jalan berikutnya
  const klusterUtxo = baca(join(cache, "utxo-kluster.json.gz"), {});

  const cari = indeks(label);
  const kelas = buatKlasifikasi(entitas, cari);
  const nilai = buatPenilai({ aset, harga, kurs });
  const idEnt = new Set(entitas.entitas.filter((e) => e.yurisdiksi === "ID" && e.jenis !== "penerbit").map((e) => e.id));
  const pilihRantai = arg.rantai ? new Set(String(arg.rantai).split(",")) : null;
  const menitTotal = Number(arg.menit || parameter.anggaran.tarik.menit);
  const habisTotal = tenggat(menitTotal);
  // habis() dibaca oleh semua penelusur; ditukar sementara saat fase Bitcoin agar fase itu punya jatah waktu sendiri
  let habis = habisTotal;

  // Sasaran: wallet entitas Indonesia per chain yang ditarik.
  const sasaran = [];
  for (const l of label) {
    if (!idEnt.has(l.entitas)) continue;
    const daftar = l.rantai === "evm" ? EVM : l.rantai === "ethereum" ? ["ethereum", ...CERMIN] : [l.rantai];
    for (const r of daftar) {
      if (!aset.rantai[r] || (pilihRantai && !pilihRantai.has(r))) continue;
      // alamat kontrak token yang dinilai (mis. BIDR di BNB Chain) bukan wallet exchange di chain itu
      if (aset.rantai[r].token?.[String(l.alamat).toLowerCase()]) continue;
      // Wallet hasil penelusuran berantai belum terverifikasi sumber publik: riwayatnya dibatasi agar
      // salah atribusi (mis. router atau penerima izin massal) tidak membanjiri agregat.
      const batasTransfer = String(l.sumber || "").startsWith("heuristik:poros") ? Number(parameter.anggaran.tarik.maks_transfer_poros || 0) || null : null;
      sasaran.push({ rantai: r, alamat: l.alamat, entitas: l.entitas, keyakinan: l.rantai === "evm" || r !== l.rantai ? "rendah" : l.keyakinan, cermin: l.rantai !== "evm" && r !== l.rantai, batasTransfer });
    }
  }
  const unik = [...new Map(sasaran.map((s) => [kunciAlamat(s.rantai, s.alamat), s])).values()];

  const kh = kuotaHarian(cache, parameter.anggaran.batas_harian);
  const pb = {
    etherscan: buatPembatas({ qps: Number(arg.qps || 2), kuota: kh.jatah("etherscan", Number(arg.kuota_etherscan || parameter.anggaran.tarik.etherscan)), nama: "etherscan" }),
    trongrid: buatPembatas({ qps: Number(arg.qps || parameter.laju?.trongrid_qps || 5), kuota: kh.jatah("trongrid", Number(arg.kuota_trongrid || parameter.anggaran.tarik.trongrid)), nama: "trongrid" }),
    mempool: buatPembatas({ qps: Number(arg.qps || 0.5), kuota: Number(arg.kuota_mempool || parameter.anggaran.tarik.mempool), nama: "mempool" }),
    blockstream: buatPembatas({ qps: Number(arg.qps || 0.5), kuota: Number(arg.kuota_blockstream || parameter.anggaran.tarik.blockstream || 0), nama: "blockstream" }),
    blockcypher: buatPembatas({ qps: Number(arg.qps || 0.4), kuota: Number(arg.kuota_bcy || parameter.anggaran.tarik.blockcypher || 0), nama: "blockcypher" }),
    blockchain_info: buatPembatas({ qps: Number(arg.qps || 0.2), kuota: kh.jatah("blockchain_info", Number(arg.kuota_bci || parameter.anggaran.tarik.blockchain_info || 0)), nama: "blockchain_info" }),
  };
  for (const r of EVM.filter((x) => aset.rantai[x].blockscout)) pb[`blockscout_${r}`] = buatPembatas({ qps: Number(arg.qps || 2), kuota: Number(parameter.anggaran.tarik.blockscout ?? 3000), nama: `blockscout_${r}` });
  const kunciEs = env.ETHERSCAN_API_KEY;
  const kunciTg = env.TRONGRID_API_KEY;
  const es = kunciEs ? etherscan({ kunci: kunciEs, ambil, pembatas: pb.etherscan }) : null;
  const kuotaAlchemy = kh.jatah("alchemy", Number(parameter.anggaran.tarik?.alchemy ?? 0));
  pb.routescan = buatPembatas({ qps: 1.5, kuota: kh.jatah("routescan", Number(parameter.anggaran.tarik.routescan ?? 0)), nama: "routescan" });
  const evm = klienEvm({ es, bs: klienBlockscout({ aset, ambil, pembatas: (n) => pb[`blockscout_${n}`], kunci: env.BLOCKSCOUT_API_KEY || null, pembatasRoutescan: pb.routescan, kunciAlchemy: env.ALCHEMY_API_KEY || null, pembatasAlchemy: (pb.alchemy ||= buatPembatas({ qps: Number(parameter.laju?.alchemy_qps || 5), kuota: kuotaAlchemy, nama: "alchemy" })) }), aset });
  const tg = trongrid({ kunci: kunciTg, ambil, pembatas: pb.trongrid });
  pb.helius = buatPembatas({ qps: Number(parameter.laju?.helius_qps || 2), kuota: kh.jatah("helius", Number(parameter.anggaran.tarik?.helius ?? 0)), nama: "helius" });
  pb.alchemy_solana = buatPembatas({ qps: Number(parameter.laju?.alchemy_solana_qps || 5), kuota: kh.jatah("alchemy_solana", Number(parameter.anggaran.tarik?.alchemy_solana ?? 0)), nama: "alchemy_solana" });
  const solH = helius({ kunci: env.HELIUS_API_KEY, ambil, pembatas: pb.helius });
  const solA = alchemySolana({ kunci: env.ALCHEMY_API_KEY, ambil, pembatas: pb.alchemy_solana });
  // Litecoin, Stellar, XRP Ledger, Algorand, Cardano: penyedia publik tanpa kunci
  const lain = klienRantaiLain({ aset, ambil, pembatas: (n) => (pb[n] ||= buatPembatas({ qps: Number(arg.qps || parameter.laju?.[`${n}_qps`] || 1), kuota: kh.jatah(n, Number(parameter.anggaran.tarik?.[n] ?? 0)), nama: n })) });
  // Blockstream Explorer API berkunci (opsional, gratis 500.000 panggilan/bulan) ikut digilir bersama penyedia publik.
  const bsEnt = env.BLOCKSTREAM_CLIENT_ID && env.BLOCKSTREAM_CLIENT_SECRET
    ? [{ dasar: DASAR_BLOCKSTREAM_ENT, nama: "kunci", pembatas: buatPembatas({ qps: Number(arg.qps || 2), kuota: Number(parameter.anggaran.tarik.blockstream_kunci || 0), nama: "blockstream_kunci" }), header: tokenBlockstream({ ambil, id: env.BLOCKSTREAM_CLIENT_ID, rahasia: env.BLOCKSTREAM_CLIENT_SECRET }) }]
    : [];
  const mp = mempool({ ambil, pembatas: { "mempool.space": pb.mempool, "blockstream.info": pb.blockstream }, tambahan: bsEnt, jedaPulih: Number(arg.jeda_pulih ?? 120_000), tidurMaks: Number(arg.tidur_maks ?? 180_000) });
  const bcy = blockcypher({ ambil, pembatas: pb.blockcypher, token: env.BLOCKCYPHER_TOKEN || null });
  const bcyAktif = Number(arg.kuota_bcy || parameter.anggaran.tarik.blockcypher || 0) > 0;
  if (bsEnt.length) log("bitcoin: Blockstream Explorer API berkunci aktif");
  const bci = blockchainInfo({ ambil, pembatas: pb.blockchain_info });
  const bciAktif = Number(arg.kuota_bci || parameter.anggaran.tarik.blockchain_info || 0) > 0;
  if (!es) log("ETHERSCAN_API_KEY tidak ada; rantai EVM selain yang dilayani Blockscout dilewati.");
  if (!kunciTg) log("TRONGRID_API_KEY tidak ada; TronGrid dipakai tanpa kunci dengan batas ketat.");

  const statistik = { transfer: 0, dicatat: 0, internal: 0, ganda: 0, panggilan: 0 };
  const simpan = () => {
    kh.simpan(pb);
    tulis(join(cache, "keadaan.json"), keadaan);
    tulis(join(cache, "agregat.json"), ag);
    for (const [r, m] of Object.entries(pihak)) tulis(join(cache, `pihak-${r}.json.gz`), Object.fromEntries(m));
    tulis(join(cache, "btc-terlihat.json.gz"), btcTerlihat);
    tulis(join(cache, "utxo-terlihat.json.gz"), utxoTerlihat);
    tulis(join(cache, "utxo-kluster.json.gz"), klusterUtxo);
  };
  const proses = (transfer) => {
    for (const t of transfer) {
      statistik.transfer++;
      const hasil = catat(ag, pihak[t.rantai].size < parameter.batas_pihak_per_rantai ? pihak[t.rantai] : null, t, kelas, nilai);
      statistik[hasil === "dicatat" ? "dicatat" : hasil === "internal" ? "internal" : "ganda"]++;
    }
  };

  // ---- EVM: tiga aliran per alamat, masing-masing dengan titik lanjut blok + kunci yang sudah terlihat
  async function aliranEvm(s, nama, minta, ubah) {
    const k = kunciAlamat(s.rantai, s.alamat);
    const st = ((keadaan.alamat[k] ||= { entitas: s.entitas, rantai: s.rantai, alamat: s.alamat, aliran: {} }).aliran[nama] ||= { blok: 0, terlihat: [], selesai: false, n: 0 });
    const chainid = aset.rantai[s.rantai].chainid;
    while (!habis()) {
      const baris = await minta(chainid, s.alamat, st.blok);
      statistik.panggilan++;
      const terlihat = new Set(st.terlihat);
      const sidik = (b) => `${b.hash}|${b.from}|${b.to}|${b.value}|${b.contractAddress || ""}|${b.logIndex ?? b.traceId ?? ""}`;
      const baru = baris.filter((b) => !(Number(b.blockNumber) === st.blok && terlihat.has(sidik(b))));
      proses(ubah(s.rantai, baru));
      st.n += baru.length;
      if (baris.length) {
        const akhir = Number(baris[baris.length - 1].blockNumber);
        const diBlokAkhir = baris.filter((b) => Number(b.blockNumber) === akhir).map(sidik);
        st.terlihat = akhir === st.blok ? [...new Set([...st.terlihat, ...diBlokAkhir])] : diBlokAkhir;
        st.blok = akhir;
      }
      if (s.batasTransfer && st.n >= s.batasTransfer) {
        st.selesai = true; st.dibatasi = true;
        log(`${s.rantai} ${s.alamat.slice(0, 8)}…: riwayat wallet hasil penelusuran berantai melewati ${s.batasTransfer} transfer; penarikan dihentikan untuk diperiksa.`);
        break;
      }
      if (baris.length < 10000 && !baris.lanjut) { st.selesai = true; break; }
      if (baru.length === 0) { st.blok += 1; st.terlihat = []; } // satu blok berisi >10.000 baris: lompati (dicatat)
    }
  }

  // ---- TRON: dua aliran (TRC-20 dan TRX), titik lanjut berupa stempel waktu
  async function aliranTron(s, nama, minta, ubah) {
    const k = kunciAlamat(s.rantai, s.alamat);
    const st = ((keadaan.alamat[k] ||= { entitas: s.entitas, rantai: s.rantai, alamat: s.alamat, aliran: {} }).aliran[nama] ||= { ts: 0, terlihat: [], selesai: false, n: 0 });
    let sidik = null;
    const mulaiTs = st.ts;
    const terlihat = new Set(st.terlihat);
    while (!habis()) {
      const j = await minta(s.alamat, mulaiTs || undefined, sidik);
      statistik.panggilan++;
      const data = j?.data || [];
      const kunciBaris = (d) => d.transaction_id ? `${d.transaction_id}|${d.from}|${d.to}|${d.value}` : d.txID;
      const baru = data.filter((d) => !(Number(d.block_timestamp) === mulaiTs && terlihat.has(kunciBaris(d))));
      proses(ubah({ data: baru }));
      st.n += baru.length;
      if (data.length) {
        const akhir = Number(data[data.length - 1].block_timestamp);
        const diAkhir = data.filter((d) => Number(d.block_timestamp) === akhir).map(kunciBaris);
        st.terlihat = akhir === st.ts ? [...new Set([...st.terlihat, ...diAkhir])] : diAkhir;
        st.ts = akhir;
      }
      if (s.batasTransfer && st.n >= s.batasTransfer) {
        st.selesai = true; st.dibatasi = true;
        log(`${s.rantai} ${s.alamat.slice(0, 8)}…: riwayat wallet hasil penelusuran berantai melewati ${s.batasTransfer} transfer; penarikan dihentikan untuk diperiksa.`);
        break;
      }
      sidik = j?.meta?.fingerprint;
      if (!sidik || !data.length) { st.selesai = true; break; }
      // simpan berkala agar jalan yang terputus tidak mengulang dari awal
      if (statistik.panggilan % 200 === 0) simpan();
    }
    // jalan berikutnya melanjutkan dari stempel terakhir (inklusif, dengan penyaring 'terlihat')
  }

  // ---- Solana: Helius Wallet API (kursor dari yang terbaru) atau Alchemy RPC (tanda tangan lalu transaksi).
  // Maju: halaman terbaru sampai stempel waktu terbaru yang tersimpan. Mundur: lanjut dari kursor atau tanda
  // tangan terlama. Baris pada stempel waktu yang sama dengan penanda disaring lewat 'terlihat'.
  const kunciSol = (t) => `${t.tx}|${t.dari}|${t.ke}|${t.aset}|${t.jumlah}`;
  async function aliranSolana(s) {
    const k = kunciAlamat("solana", s.alamat);
    const st = ((keadaan.alamat[k] ||= { entitas: s.entitas, rantai: "solana", alamat: s.alamat, aliran: {} }).aliran.sol ||= { ts: 0, terlihat: [], kursor: null, sigTerlama: null, sigTerbaru: null, mundurSelesai: false, n: 0 });
    const pakaiHelius = solH && !habisPenyedia.has("helius");
    if (!pakaiHelius && (!solA || habisPenyedia.has("alchemy_solana"))) throw new GalatSumber("Solana: kunci Helius atau Alchemy tidak tersedia, atau jatahnya habis.", { status: "tanpa-kunci" });
    const prosesBaris = (baris) => { proses(baris); st.n += baris.length; };
    if (pakaiHelius) {
      if (st.ts) {
        const terlihat = new Set(st.terlihat);
        let kursor = null, selesaiMaju = false, puncak = null;
        while (!selesaiMaju && !habis()) {
          const h = await solH.halaman(s.alamat, kursor);
          statistik.panggilan++;
          if (!kursor && h.transfer[0]) puncak = h.transfer[0];
          const baru = [];
          for (const t of h.transfer) {
            if (t.waktu < st.ts) { selesaiMaju = true; break; }
            if (t.waktu === st.ts && terlihat.has(kunciSol(t))) continue;
            baru.push(t);
          }
          prosesBaris(baru);
          if (!h.adaLagi || !h.kursor) selesaiMaju = true;
          kursor = h.kursor;
        }
        if (selesaiMaju && puncak) { st.ts = puncak.waktu; st.sigTerbaru = puncak.tx; st.terlihat = []; }
      }
      while (!st.mundurSelesai && !habis()) {
        const h = await solH.halaman(s.alamat, st.kursor);
        statistik.panggilan++;
        if (!st.ts && h.transfer[0]) { st.ts = h.transfer[0].waktu; st.sigTerbaru = h.transfer[0].tx; }
        prosesBaris(h.transfer);
        if (st.ts) st.terlihat = [...new Set([...st.terlihat, ...h.transfer.filter((t) => t.waktu === st.ts).map(kunciSol)])].slice(-500);
        if (h.transfer.length) st.sigTerlama = h.transfer[h.transfer.length - 1].tx;
        if (!h.adaLagi || !h.kursor) { st.mundurSelesai = true; break; }
        st.kursor = h.kursor;
        if (statistik.panggilan % 50 === 0) simpan();
      }
      return;
    }
    // Cadangan Alchemy: satu panggilan per transaksi, jadi hanya sedikit transaksi per jalan.
    const ambilTx = async (daftar) => {
      for (const x of daftar) {
        if (habis()) return false;
        prosesBaris(dariTransaksiParsed(s.alamat, await solA.transaksi(x.signature)));
        statistik.panggilan++;
      }
      return true;
    };
    if (st.sigTerbaru) {
      const baru = await solA.tanda(s.alamat, { sampai: st.sigTerbaru, batas: 1000 });
      statistik.panggilan++;
      // dari yang terlama agar penanda maju aman bila terputus
      for (const x of baru.reverse()) { if (!(await ambilTx([x]))) return; st.sigTerbaru = x.signature; st.ts = Math.max(st.ts, Number(x.blockTime) || 0); }
    }
    while (!st.mundurSelesai && !habis()) {
      const daftar = await solA.tanda(s.alamat, { sebelum: st.sigTerlama || undefined, batas: 100 });
      statistik.panggilan++;
      if (!st.sigTerbaru && daftar[0]) { st.sigTerbaru = daftar[0].signature; st.ts = Number(daftar[0].blockTime) || 0; }
      if (!daftar.length) { st.mundurSelesai = true; break; }
      for (const x of daftar) { if (!(await ambilTx([x]))) return; st.sigTerlama = x.signature; }
      if (daftar.length < 100) { st.mundurSelesai = true; break; }
      simpan();
    }
  }

  // ---- Chain lain (rantailain.js): satu aliran per alamat dengan keadaan milik klien penyedia.
  // Untuk chain UTXO, transaksi dinilai bersih terhadap semua wallet entitas itu di chain yang sama.
  const milikUtxo = {};
  for (const s of unik) if (lain[s.rantai]?.utxo) (milikUtxo[`${s.rantai}|${s.entitas}`] ||= new Set()).add(s.alamat);
  async function aliranLain(s) {
    const kl = lain[s.rantai];
    const k = kunciAlamat(s.rantai, s.alamat);
    const st = ((keadaan.alamat[k] ||= { entitas: s.entitas, rantai: s.rantai, alamat: s.alamat, aliran: {} }).aliran.utama ||= { n: 0, selesai: false });
    const kg = `${s.rantai}|${s.entitas}`;
    const sudah = kl.utxo ? new Set(utxoTerlihat[kg] || []) : null;
    try {
      while (!habis()) {
        const h = await kl.langkah(s.alamat, st, { milik: milikUtxo[kg] });
        statistik.panggilan++;
        let tr = h.transfer;
        if (sudah) { tr = tr.filter((x) => !sudah.has(x.tx)); tr.forEach((x) => sudah.add(x.tx)); }
        proses(tr);
        st.n += tr.length;
        if (idEnt.has(s.entitas)) for (const r of h.rekan || []) {
          const kel = (((klusterUtxo[`${s.rantai}|${r.jenis}`] ||= {})[s.entitas] ||= {})[r.alamat] ||= []);
          if (!kel.includes(r.tx) && kel.length < 5) kel.push(r.tx);
        }
        if (s.batasTransfer && st.n >= s.batasTransfer) {
          st.selesai = true; st.dibatasi = true;
          log(`${s.rantai} ${s.alamat.slice(0, 8)}…: riwayat wallet hasil penelusuran berantai melewati ${s.batasTransfer} transfer; penarikan dihentikan untuk diperiksa.`);
          break;
        }
        if (h.tuntas) { st.selesai = true; break; }
        if (statistik.panggilan % 50 === 0) { if (sudah) utxoTerlihat[kg] = [...sudah]; simpan(); }
      }
    } finally {
      if (sudah) utxoTerlihat[kg] = [...sudah];
    }
  }

  // ---- Bitcoin: per entitas, telusuri mundur hingga transaksi pertama, lalu maju untuk transaksi baru
  async function bitcoinEntitas(idE, alamatList) {
    const milik = new Set(alamatList);
    const sudah = new Set(btcTerlihat[idE] || []);
    const prosesSegar = (st, txs) => {
      const segar = txs.filter((t) => !sudah.has(t.txid));
      segar.forEach((t) => sudah.add(t.txid));
      proses(dariMempool(segar, milik)); st.n += segar.length;
    };
    try {
    for (const a of alamatList) {
      const k = kunciAlamat("bitcoin", a);
      const st = (keadaan.alamat[k] ||= { entitas: idE, rantai: "bitcoin", alamat: a, aliran: {} }).aliran.btc ||= { terlama: null, terbaru: null, mundurSelesai: false, n: 0 };
      // Urutan penyedia: Esplora (mempool.space + blockstream.info bergiliran) → blockchain.info → BlockCypher.
      // Semuanya membaca node Bitcoin penuh; txid yang sudah tercatat dilewati sehingga berpindah penyedia tidak menggandakan.
      const tangga = [
        ["Esplora", () => esploraAlamat(a, st), true],
        ["blockchain.info", () => bciAlamat(a, st, prosesSegar), bciAktif],
        ["BlockCypher", () => bcyAlamat(a, st, prosesSegar), bcyAktif],
      ].filter((x) => x[2] && !penyediaBtcMati.has(x[0]));
      let galat = null;
      for (const [nama, jalan] of tangga) {
        try { await jalan(); galat = null; break; } catch (e) {
          const bolehPindah = e instanceof GalatSumber && (e.dapatDiulang || e.status === "tak-terjangkau" || e.status === "kuota");
          if (!bolehPindah) throw e;
          galat = e;
          if (e.status === "kuota" || e.status === "tak-terjangkau") penyediaBtcMati.add(nama);
          log(`bitcoin: ${nama} tidak dapat dipakai untuk ${a.slice(0, 8)}… (${e.message}); beralih ke penyedia berikutnya`);
        }
      }
      if (galat) throw galat;
    }
    } finally {
      btcTerlihat[idE] = [...sudah];
    }

    async function esploraAlamat(a, st) {
      // maju: halaman terbaru sampai menemukan txid terbaru yang tersimpan
      if (st.terbaru) {
        let setelah = null, ketemu = false, puncak = null;
        while (!ketemu && !habis()) {
          const txs = await mp.txs(a, setelah);
          statistik.panggilan++;
          if (!setelah && txs[0]) puncak = txs[0].txid;
          const baru = [];
          for (const t of txs) { if (t.txid === st.terbaru) { ketemu = true; break; } baru.push(t); }
          const segar = baru.filter((t) => !sudah.has(t.txid));
          segar.forEach((t) => sudah.add(t.txid));
          proses(dariMempool(segar, milik)); st.n += segar.length;
          if (txs.length < 25) { ketemu = true; break; }
          setelah = txs[txs.length - 1].txid;
        }
        // perbarui penanda hanya bila celah sudah tertutup; selain itu jalan berikutnya mengulang (aman karena ada 'sudah')
        if (ketemu && puncak) st.terbaru = puncak;
      }
      // mundur: lanjutkan dari txid terlama
      while (!st.mundurSelesai && !habis()) {
        const txs = await mp.txs(a, st.terlama);
        statistik.panggilan++;
        if (!st.terbaru && txs[0]) st.terbaru = txs[0].txid;
        const segar = txs.filter((t) => !sudah.has(t.txid));
        segar.forEach((t) => sudah.add(t.txid));
        proses(dariMempool(segar, milik)); st.n += segar.length;
        if (txs.length < 25) { st.mundurSelesai = true; break; }
        st.terlama = txs[txs.length - 1].txid;
      }
    }
  }

  // Cadangan blockchain.info. Mundur: pindai dari atas dengan offset; offset dikoreksi bila
  // ada transaksi baru (n_tx bertambah) sejak halaman sebelumnya. Txid yang sudah tercatat dilewati.
  const penyediaBtcMati = new Set();
  async function bciAlamat(a, st, prosesSegar) {
    const terkonfirmasi = (txs) => txs.find((t) => t.status.confirmed)?.txid || null;
    if (st.mundurSelesai && st.terbaru) {
      let o = 0, ketemu = false, puncak = null;
      while (!ketemu && !habis()) {
        const h = await bci.rawaddr(a, o);
        statistik.panggilan++;
        if (o === 0) puncak = terkonfirmasi(h.txs);
        const baru = [];
        for (const t of h.txs) { if (t.txid === st.terbaru) { ketemu = true; break; } baru.push(t); }
        prosesSegar(st, baru);
        if (h.txs.length < HALAMAN_BCI) { ketemu = true; break; }
        o += h.txs.length;
      }
      if (ketemu && puncak) st.terbaru = puncak;
      return;
    }
    const b = (st.bci ||= { offset: 0, ntx: null, puncak: null });
    while (!st.mundurSelesai && !habis()) {
      let h = await bci.rawaddr(a, b.offset);
      statistik.panggilan++;
      if (b.ntx != null && h.n_tx > b.ntx) {
        b.offset += h.n_tx - b.ntx; b.ntx = h.n_tx;
        h = await bci.rawaddr(a, b.offset);
        statistik.panggilan++;
      }
      if (b.ntx == null) { b.ntx = h.n_tx; b.puncak = terkonfirmasi(h.txs); }
      prosesSegar(st, h.txs);
      b.offset += h.txs.length;
      if (h.txs.length < HALAMAN_BCI || b.offset >= h.n_tx) {
        st.mundurSelesai = true;
        if (!st.terbaru) st.terbaru = b.puncak;
      }
    }
  }

  // Cadangan BlockCypher. Mundur dengan before = tinggi blok. Halaman dimulai dari tinggi blok terakhir + 1
  // agar tx lain di blok yang sama tidak terlewat; txid ganda dibuang oleh prosesSegar.
  async function bcyAlamat(a, st, prosesSegar) {
    const b = (st.bcy ||= { sebelum: null, puncak: null });
    if (st.mundurSelesai && st.terbaru) {
      // maju: halaman terbaru sampai bertemu txid terbaru yang tersimpan
      let sebelum = null, ketemu = false, puncak = null;
      while (!ketemu && !habis()) {
        const h = await bcy.alamat(a, sebelum);
        statistik.panggilan++;
        const konf = h.txs.filter((t) => t.status.confirmed);
        if (sebelum == null) puncak = konf[0]?.txid || null;
        const baru = [];
        for (const t of konf) { if (t.txid === st.terbaru) { ketemu = true; break; } baru.push(t); }
        prosesSegar(st, baru);
        if (!h.adaLagi || !konf.length) { ketemu = true; break; }
        sebelum = langkahBcy(konf);
      }
      if (ketemu && puncak) st.terbaru = puncak;
      return;
    }
    while (!st.mundurSelesai && !habis()) {
      const h = await bcy.alamat(a, b.sebelum);
      statistik.panggilan++;
      const konf = h.txs.filter((t) => t.status.confirmed);
      if (b.puncak == null) b.puncak = konf[0]?.txid || null;
      prosesSegar(st, konf);
      if (!h.adaLagi || !konf.length) {
        st.mundurSelesai = true;
        if (!st.terbaru) st.terbaru = b.puncak;
        break;
      }
      b.sebelum = langkahBcy(konf);
    }
  }
  /** Tinggi blok untuk halaman berikutnya: blok terakhir + 1, kecuali seluruh halaman satu blok (hindari berputar). */
  function langkahBcy(konf) {
    const akhir = konf[konf.length - 1].status.block_height;
    return konf[0].status.block_height === akhir ? akhir : akhir + 1;
  }

  const habisPenyedia = new Set();
  const urut = unik.sort((a, b) => (keadaan.alamat[kunciAlamat(a.rantai, a.alamat)] ? 1 : 0) - (keadaan.alamat[kunciAlamat(b.rantai, b.alamat)] ? 1 : 0));
  try {
    // Bitcoin lebih dulu dengan jatah waktu sendiri: penyedianya terpisah dari Etherscan/TronGrid,
    // dan bila ditaruh terakhir ia kehabisan waktu setiap kali EVM dan TRON memakai seluruh tenggat.
    if (!pilihRantai || pilihRantai.has("bitcoin")) {
      const jatah = Math.min(menitTotal, Number(arg.menit_bitcoin || parameter.anggaran.tarik.menit_bitcoin || menitTotal));
      const habisBtc = tenggat(jatah);
      habis = () => habisTotal() || habisBtc();
      const perEnt = {};
      for (const s of unik.filter((x) => x.rantai === "bitcoin")) (perEnt[s.entitas] ||= []).push(s.alamat);
      for (const [idE, daftar] of Object.entries(perEnt)) {
        if (habis()) break;
        try { await bitcoinEntitas(idE, daftar); } catch (e) { log(`bitcoin ${idE}:`, e.message); if (e.status === "kuota" || e.status === "tak-terjangkau") break; }
        simpan();
      }
      habis = habisTotal;
    }
    // Chain lain (Litecoin, Stellar, XRP Ledger, Algorand, Cardano) dengan jatah waktu sendiri. Setiap chain
    // dilayani penyedia berbeda, jadi chain-chain itu dikerjakan bersamaan; alamat dalam satu chain berurutan.
    const rantaiLain = [...new Set(urut.filter((s) => lain[s.rantai]).map((s) => s.rantai))];
    if (rantaiLain.length) {
      const habisLain = tenggat(Math.min(menitTotal, Number(arg.menit_lain || parameter.anggaran.tarik.menit_lain || menitTotal)));
      habis = () => habisTotal() || habisLain();
      await Promise.all(rantaiLain.map(async (r) => {
        for (const s of urut.filter((x) => x.rantai === r)) {
          if (habis() || habisPenyedia.has(lain[r].penyedia)) break;
          const k = kunciAlamat(s.rantai, s.alamat);
          try {
            await aliranLain(s);
            if (keadaan.alamat[k]?.galat) delete keadaan.alamat[k].galat;
          } catch (e) {
            if (e instanceof GalatSumber && e.status === "kuota") { habisPenyedia.add(lain[r].penyedia); log(e.message); break; }
            log(`lewati ${s.rantai}:${s.alamat}:`, e.message);
            (keadaan.alamat[k] ||= {}).galat = e.message;
          }
          simpan();
        }
      }));
      habis = habisTotal;
    }
    // EVM dan TRON/Solana dikerjakan bersamaan dalam dua antrean. Penyedianya terpisah (Etherscan, Blockscout,
    // Alchemy, Routescan untuk EVM; TronGrid, Helius, Alchemy Solana untuk TRON dan Solana). Bila satu antrean,
    // ribuan wallet EVM di depan menghabiskan seluruh tenggat dan wallet TRON serta Solana di ujung antrean
    // tidak pernah tersentuh.
    const antreanEvm = urut.filter((s) => EVM.includes(s.rantai));
    const antreanLain = urut.filter((s) => s.rantai === "tron" || s.rantai === "solana");
    const kerjakan = async (antrean) => { for (const s of antrean) {
      if (habis()) break;
      try {
        if (EVM.includes(s.rantai) && (es || aset.rantai[s.rantai].blockscout || (aset.rantai[s.rantai].sumber === "alchemy" && env.ALCHEMY_API_KEY) || aset.rantai[s.rantai].sumber === "routescan") && !habisPenyedia.has(evm.penyedia(s.rantai))) {
          const r = aset.rantai[s.rantai];
          await aliranEvm(s, "txlist", evm.txlist, (rt, b) => dariEtherscanTx(rt, b, r.asli.desimal));
          // alamat cermin yang tidak pernah aktif di chain itu: jangan habiskan panggilan untuk dua aliran lain
          const stCermin = keadaan.alamat[kunciAlamat(s.rantai, s.alamat)]?.aliran?.txlist;
          if (s.cermin && stCermin?.selesai && !stCermin.n) continue;
          // Blockscout kadang belum selesai mengindeks internal transaction pada rentang blok terbaru;
          // aliran itu ditunda ke jalan berikutnya tanpa menggugurkan aliran token.
          try { await aliranEvm(s, "internal", evm.internal, (rt, b) => dariEtherscanTx(rt, b, r.asli.desimal)); }
          catch (e) { if (!(e instanceof GalatSumber) || e.status !== "belum_siap") throw e; log(`tunda internal ${s.rantai}:${s.alamat.slice(0, 8)}…: ${e.message}`); }
          await aliranEvm(s, "tokentx", evm.tokentx, dariEtherscanToken);
        } else if (lain[s.rantai]) {
          continue; // sudah dikerjakan pada fase chain lain di atas
        } else if (s.rantai === "solana" && (solH || solA)) {
          await aliranSolana(s);
        } else if (s.rantai === "tron" && !habisPenyedia.has("trongrid")) {
          await aliranTron(s, "trc20", tg.trc20, dariTronTrc20);
          await aliranTron(s, "trx", tg.trx, dariTronTrx);
        }
      } catch (e) {
        if (e instanceof GalatSumber && e.status === "kuota") {
          // kuota satu penyedia habis: lewati chain penyedia itu saja, lanjutkan yang lain
          // Solana: Helius habis → beralih ke Alchemy pada alamat berikutnya; keduanya habis → lewati Solana.
          habisPenyedia.add(EVM.includes(s.rantai) ? evm.penyedia(s.rantai) : lain[s.rantai] ? lain[s.rantai].penyedia : s.rantai === "solana" ? (solH && !habisPenyedia.has("helius") ? "helius" : "alchemy_solana") : "trongrid");
          log(e.message);
          continue;
        }
        log(`lewati ${s.rantai}:${s.alamat}:`, e.message);
        (keadaan.alamat[kunciAlamat(s.rantai, s.alamat)] ||= {}).galat = e.message;
        simpan();
        continue;
      }
      if (keadaan.alamat[kunciAlamat(s.rantai, s.alamat)]?.galat) delete keadaan.alamat[kunciAlamat(s.rantai, s.alamat)].galat;
      simpan();
    } };
    await Promise.all([kerjakan(antreanEvm), kerjakan(antreanLain)]);
  } finally {
    simpan();
  }

  // Cakupan: berapa alamat sasaran yang riwayatnya sudah lengkap
  const cakupan = unik.map((s) => {
    const st = keadaan.alamat[kunciAlamat(s.rantai, s.alamat)];
    const aliran = Object.values(st?.aliran || {});
    const selesai = aliran.length > 0 && aliran.every((x) => x.selesai || x.mundurSelesai);
    return { rantai: s.rantai, alamat: s.alamat, entitas: s.entitas, keyakinan: s.keyakinan, cermin: s.cermin || undefined, transfer: aliran.reduce((a, x) => a + (x.n || 0), 0), selesai, galat: st?.galat || null };
  }).filter((c) => !(c.cermin && c.selesai && c.transfer === 0)); // alamat cermin yang tidak aktif di chain itu tidak dihitung sebagai sasaran
  const ringkas = { ...statistik, panggilan_per_penyedia: Object.fromEntries(Object.entries(pb).map(([k, v]) => [k, v.terpakai])), selesai: new Date().toISOString() };
  tulis(join(cache, "jalan-terakhir.json"), ringkas, { rapi: true });
  kh.simpan(pb);
  tulis(join(cache, "cakupan.json"), cakupan);
  const perRantai = {};
  for (const c of cakupan) { const x = (perRantai[c.rantai] ||= { alamat: 0, selesai: 0, galat: 0, transfer: 0 }); x.alamat++; x.selesai += c.selesai ? 1 : 0; x.galat += c.galat ? 1 : 0; x.transfer += c.transfer; }
  laporTahap(cache, "tarik", { mulai, pb, dariPeringatan, hasil: { ...statistik, alamat_sasaran: cakupan.length, alamat_selesai: cakupan.filter((c) => c.selesai).length, alamat_galat: cakupan.filter((c) => c.galat).length, per_rantai: perRantai } });
  log("tarik:", JSON.stringify(ringkas));
  return { ringkas, cakupan };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  jalankan({ arg: argumen() }).catch((e) => { console.error(e); process.exit(1); });
}
