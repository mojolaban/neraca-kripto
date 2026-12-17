// Lapisan 3–4: gabungkan agregat tahap A dan taksiran tahap B menjadi neraca
// yang diterbitkan di web/data/neraca.json, beserta berkas unduhan CSV.
//
// Setiap kesimpulan tahunan menyimpan hash bukti (SHA-256 atas masukan yang
// dipakai), nama heuristik, dan tingkat keyakinan.

import { join } from "node:path";
import { writeFileSync, mkdirSync } from "node:fs";
import { konfigurasi, baca, tulis, log, argumen, laporTahap, CACHE, TERBIT } from "./umum.mjs";
import { VERSI_NORMALISASI, VERSI_TERBIT_SAH } from "./migrasi.mjs";
import { hitungNeraca, seriBulanan, lawanTerbesar, ringkasAgregat } from "../web/js/inti/model.js";
import { sha256, bitaKeHex } from "../web/js/inti/kode.js";
import { KOLOM, barisDariAgregat, jaringan, metrikJaringan, perYurisdiksi, perPeriode, kategoriAset, konsentrasiTahunan, paparanRisiko } from "../web/js/inti/analisis.js";

const hash = (o) => bitaKeHex(sha256(new TextEncoder().encode(JSON.stringify(o))));

/** Tingkat keyakinan satu tahun dari sumber rasio dan kelengkapan sampel. */
export function keyakinanTahun(baris, taksiranTahun) {
  if (!baris.sumber_rasio.includes("sampel")) return "rendah";
  const lengkap = taksiranTahun.length > 0 && taksiranTahun.every((t) => t.lengkap);
  const besar = taksiranTahun.reduce((s, t) => s + (t.n || 0), 0) >= 60;
  return lengkap && besar && !baris.sumber_rasio.includes("prior") ? "tinggi" : "sedang";
}

export function susunNeraca({ ag, taksiranBerkas, cakupan = [], jalan = null, label = null, konf, kini = new Date() }) {
  const { entitas, parameter, pembanding, aset } = konf;
  const taksiran = taksiranBerkas?.taksiran || {};
  const hasil = hitungNeraca({ ag, taksiran, konfigurasi: entitas, parameter });
  const ring = ringkasAgregat(ag);

  const tahunan = hasil.tahunan.map((b) => {
    const tt = Object.entries(taksiran).filter(([k]) => k.startsWith(`${b.tahun}|`)).map(([, v]) => v);
    const bukti = hash({ arus: ring[b.tahun], taksiran: Object.fromEntries(Object.entries(taksiran).filter(([k]) => k.startsWith(`${b.tahun}|`))) });
    return {
      ...b,
      heuristik: [
        "L1 atribusi langsung wallet exchange lokal berizin",
        ...(b.sumber_rasio.includes("sampel") ? ["L2 heuristik deposit address (Victor 2020) dan dekomposisi satu hop, sampling Horvitz–Thompson"] : []),
        ...(b.sumber_rasio.includes("prior") ? ["L2 rasio prior karena belum ada sampel"] : []),
        "L3 porsi pengguna Indonesia di exchange luar negeri (definisi B)",
        "L4 inferensi zona waktu (Bayes)",
      ],
      keyakinan: keyakinanTahun(b, tt),
      bukti_sha256: bukti,
    };
  });

  // Rincian berlabel per chain, per entitas Indonesia, dan per aset (semuanya agregat)
  const perRantai = {};
  const perEntitas = {};
  for (const [k, v] of Object.entries(ag.arus)) {
    const [, ent, rantai] = k.split("|");
    const r = (perRantai[rantai] ||= { masuk: 0, keluar: 0, masuk_idr: 0, keluar_idr: 0, n: 0 });
    r.masuk += v[0]; r.keluar += v[3]; r.masuk_idr += v[1]; r.keluar_idr += v[4]; r.n += v[2] + v[5];
    const e = (perEntitas[ent] ||= { masuk: 0, keluar: 0, masuk_idr: 0, keluar_idr: 0, n: 0 });
    e.masuk += v[0]; e.keluar += v[3]; e.masuk_idr += v[1]; e.keluar_idr += v[4]; e.n += v[2] + v[5];
  }
  const perAset = {};
  for (const [k, usd] of Object.entries(ag.aset)) {
    const [, rantai, simbol] = k.split("|");
    const nama = simbol === "asli" ? aset.rantai[rantai]?.asli?.simbol || rantai : simbol;
    perAset[nama] = (perAset[nama] || 0) + usd;
  }
  const takBernilai = Object.values(ag.takBernilai).reduce((a, b) => a + b, 0);

  const entMap = new Map(entitas.entitas.map((e) => [e.id, e]));
  const sasaran = cakupan.reduce((o, c) => {
    const x = (o[c.entitas] ||= { alamat: 0, selesai: 0, transfer: 0, galat: 0 });
    x.alamat++; x.selesai += c.selesai ? 1 : 0; x.transfer += c.transfer; x.galat += c.galat ? 1 : 0;
    return o;
  }, {});

  return {
    versi: 1,
    normalisasi: VERSI_NORMALISASI,
    dibuat: kini.toISOString(),
    status: ag.transfer > 0 ? "berisi" : "kosong",
    satuan: "USD nominal pada tanggal transfer; IDR memakai kurs harian Frankfurter (ECB)",
    kumulatif: hasil.kumulatif,
    kumulatif_idr: hasil.kumulatif_idr,
    tahunan,
    bulanan: seriBulanan(ag),
    lawan_terbesar: lawanTerbesar(ag, entitas, 20),
    per_rantai: perRantai,
    per_entitas_id: Object.entries(perEntitas).map(([id, v]) => ({ id, nama: entMap.get(id)?.nama || id, ...v })).sort((a, b) => b.masuk + b.keluar - a.masuk - a.keluar),
    per_aset: Object.entries(perAset).map(([simbol, usd]) => ({ simbol, usd })).sort((a, b) => b.usd - a.usd).slice(0, 15),
    cakupan: {
      transfer_dicatat: ag.transfer,
      transfer_tak_bernilai: takBernilai,
      label_total: label?.jumlah ?? null,
      label_dibuat: label?.dibuat ?? null,
      dompet_id: Object.entries(sasaran).map(([id, v]) => ({ id, nama: entMap.get(id)?.nama || id, ...v })),
      jalan_terakhir: jalan,
      sampel: taksiranBerkas?.ringkas || null,
    },
    pembanding: pembanding.seri,
    parameter: {
      p_nasabah: parameter.p_nasabah, p_tak_berlabel: parameter.p_tak_berlabel, rasio_prior: parameter.rasio_prior,
      p_id_layanan: entitas.entitas.filter((e) => e.yurisdiksi !== "ID").map((e) => ({ id: e.id, nama: e.nama, p_id: e.p_id })),
    },
    bukti_sha256: hash({ arus: ag.arus, taksiran }),
  };
}

const sel = (x) => (typeof x === "number" ? (Number.isFinite(x) ? x.toFixed(2) : "") : `"${String(x ?? "").replace(/"/g, '""')}"`);
export function csv(kepala, baris) {
  return [kepala.join(","), ...baris.map((b) => b.map(sel).join(","))].join("\n") + "\n";
}

export function jalankan({ arg = {}, cache = CACHE, terbit = TERBIT, kini = new Date() } = {}) {
  const mulaiOlah = Date.now();
  const konf = konfigurasi();
  const ag = baca(join(cache, "agregat.json"), null);
  const lama = baca(join(terbit, "neraca.json"), null);
  if (!ag) {
    if (!lama) {
      tulis(join(terbit, "neraca.json"), susunNeraca({ ag: { arus: {}, aset: {}, takBernilai: {}, transfer: 0 }, taksiranBerkas: null, konf, kini }), { rapi: true });
      log("olah: belum ada agregat; neraca kosong diterbitkan.");
    } else log("olah: cache kosong (mungkin cache kedaluwarsa); neraca terbit dipertahankan.");
    laporTahap(cache, "olah", { mulai: mulaiOlah, hasil: { disusun: false, alasan: "cache agregat kosong" } });
    return null;
  }
  // Pengaman: jangan menimpa hasil terbit dengan hasil berbasis cakupan lebih kecil (mis. cache hilang).
  const lamaN = lama?.cakupan?.transfer_dicatat || 0;
  // Terbitan sebelum perbaikan desimal (normalisasi < 2) tidak dijadikan patokan karena nilainya keliru.
  const lamaSah = (lama?.normalisasi || 1) >= VERSI_TERBIT_SAH;
  if (lamaSah && lamaN > 0 && ag.transfer < lamaN * 0.9 && !arg.paksa) {
    log(`olah: agregat baru (${ag.transfer}) jauh lebih kecil dari terbitan (${lamaN}); dibatalkan. Pakai --paksa untuk menimpa.`);
    laporTahap(cache, "olah", { mulai: mulaiOlah, hasil: { disusun: false, alasan: "agregat baru lebih kecil dari terbitan", transfer_baru: ag.transfer, transfer_terbit: lamaN } });
    return null;
  }
  const neraca = susunNeraca({
    ag,
    taksiranBerkas: baca(join(terbit, "sampel", "taksiran.json"), null),
    cakupan: baca(join(cache, "cakupan.json"), []),
    jalan: baca(join(cache, "jalan-terakhir.json"), null),
    label: (({ jumlah, dibuat }) => ({ jumlah, dibuat }))(baca(join(terbit, "label", "alamat.json"), {})),
    konf, kini,
  });
  tulis(join(terbit, "neraca.json"), neraca, { rapi: true });

  // Agregat arus bulanan untuk halaman Analisis (tanpa alamat individual)
  const baris = barisDariAgregat(ag.arus).map((b) => b.map((x, i) => (i >= 4 && typeof x === "number" ? Math.round(x * 100) / 100 : x)));
  tulis(join(terbit, "arus.json"), { versi: 1, dibuat: kini.toISOString(), kolom: KOLOM, baris, aset: ag.aset || {}, bukti_sha256: neraca.bukti_sha256 });

  const dir = join(terbit, "unduh");
  mkdirSync(dir, { recursive: true });
  const SK = ["rendah", "tengah", "tinggi"];
  writeFileSync(join(dir, "neraca-tahunan.csv"), csv(
    ["tahun", ...["A", "B"].flatMap((d) => ["masuk", "keluar"].flatMap((a) => SK.map((s) => `${d}_${a}_${s}_usd`))), ...SK.map((s) => `domestik_${s}_usd`), "kurs_rata", "keyakinan", "bukti_sha256"],
    neraca.tahunan.map((t) => [t.tahun, ...["A", "B"].flatMap((d) => ["masuk", "keluar"].flatMap((a) => SK.map((s) => t[d][a][s]))), ...SK.map((s) => t.domestik[s]), t.kurs_rata ?? "", t.keyakinan, t.bukti_sha256]),
  ));
  writeFileSync(join(dir, "arus-bulanan.csv"), csv(
    ["bulan", "asing_masuk_usd", "asing_keluar_usd", "antar_pedagang_id_usd", "protokol_usd", "tak_berlabel_masuk_usd", "tak_berlabel_keluar_usd"],
    neraca.bulanan.map((b) => [b.bulan, b.asing_masuk, b.asing_keluar, b.id, b.protokol, b.tak_masuk, b.tak_keluar]),
  ));
  writeFileSync(join(dir, "lawan-berlabel.csv"), csv(
    ["kunci", "nama", "jenis", "yurisdiksi", "masuk_usd", "keluar_usd"],
    neraca.lawan_terbesar.map((l) => [l.kunci, l.nama, l.jenis, l.yurisdiksi, l.masuk, l.keluar]),
  ));
  const semua = barisDariAgregat(ag.arus);
  const jar = jaringan(semua, konf.entitas);
  writeFileSync(join(dir, "jaringan-sisi.csv"), csv(
    ["exchange_lokal", "counterparty", "jenis", "yurisdiksi", "masuk_usd", "keluar_usd", "transfer"],
    jar.sisi.map((x) => { const l = jar.simpul.find((s) => s.id === x.ke); const e = jar.simpul.find((s) => s.id === x.dari); return [e.nama, l.nama, l.jenis, l.yurisdiksi, x.masuk, x.keluar, x.n]; }),
  ));
  writeFileSync(join(dir, "yurisdiksi.csv"), csv(["yurisdiksi", "layanan", "masuk_usd", "keluar_usd", "transfer"], perYurisdiksi(semua, konf.entitas).map((y) => [y.yurisdiksi, y.layanan.join("; "), y.masuk, y.keluar, y.n])));
  writeFileSync(join(dir, "periode.csv"), csv(["periode", "mulai", "akhir", "bulan", "asing_masuk_usd", "asing_keluar_usd", "rata_asing_masuk_per_bulan", "rata_asing_keluar_per_bulan", "porsi_asing"],
    perPeriode(semua, konf.periode.periode).map((p) => [p.nama, p.mulai, p.akhir, p.bulan, p.asing.masuk, p.asing.keluar, p.rata_asing_masuk, p.rata_asing_keluar, p.porsi_asing])));
  const m = metrikJaringan(jar);
  log(`olah: ${neraca.tahunan.length} tahun, ${ag.transfer} transfer; jaringan ${m.simpul_lokal}×${m.simpul_lawan}, HHI ${Math.round(m.hhi_lawan)}; risiko ${paparanRisiko(semua, konf.entitas).length} pasangan; konsentrasi ${konsentrasiTahunan(semua).length} tahun; aset ${kategoriAset(ag.aset, konf.periode.kategori_aset, konf.aset).length} tahun.`);
  laporTahap(cache, "olah", { mulai: mulaiOlah, hasil: { disusun: true, tahun: neraca.tahunan.length, transfer_dicatat: ag.transfer, transfer_sebelumnya: lamaN, tambah: ag.transfer - lamaN } });
  return neraca;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  jalankan({ arg: argumen() });
}
