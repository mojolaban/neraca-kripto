// Klasifikasi pihak lawan dan agregasi arus bulanan.
//
// Sudut pandang: setiap transfer yang menyentuh dompet entitas Indonesia
// (lapisan 1) dicatat dari sisi entitas itu. "masuk" berarti nilai masuk ke
// entitas Indonesia; "keluar" berarti nilai keluar dari entitas Indonesia.
// Agregat tidak menyimpan transfer individual. Alamat tak berlabel disimpan
// terpisah (cache, tidak diterbitkan) sebagai kerangka sampel.

import { normal } from "./kode.js";

/**
 * @param konfigurasi entitas.json
 * @param cariLabel   fungsi (rantai, alamat) -> label | null
 */
export function buatKlasifikasi(konfigurasi, cariLabel) {
  const ent = new Map(konfigurasi.entitas.map((e) => [e.id, e]));
  return function kelas(rantai, alamat) {
    const l = cariLabel(rantai, alamat);
    if (l?.entitas) {
      const e = ent.get(l.entitas);
      if (!e) return { kelas: "lain", kunci: "tak-berlabel", label: l };
      return e.yurisdiksi === "ID"
        ? { kelas: "id", kunci: `id:${e.id}`, entitas: e, label: l }
        : { kelas: "asing", kunci: `asing:${e.id}`, entitas: e, label: l };
    }
    if (l?.protokol) return { kelas: "protokol", kunci: `protokol:${l.protokol}`, label: l };
    return { kelas: "tak-berlabel", kunci: "tak-berlabel" };
  };
}

export function agregatBaru() {
  return { versi: 1, arus: {}, aset: {}, takBernilai: {}, transfer: 0, idid: {} };
}

const tambah = (o, k, i, v) => {
  const a = (o[k] ||= [0, 0, 0, 0, 0, 0]);
  a[i] += v;
};

/**
 * Catat satu transfer.
 * @param ag      agregat (diubah di tempat)
 * @param pihak   Map kerangka sampel tak berlabel (diubah di tempat), boleh null
 * @param t       transfer baku
 * @param kelas   fungsi klasifikasi
 * @param nilai   fungsi penilai -> {usd, idr} | null
 * @returns       "dicatat" | "internal" | "ganda" | "luar"
 */
export function catat(ag, pihak, t, kelas, nilai) {
  const kd = kelas(t.rantai, t.dari);
  const kk = kelas(t.rantai, t.ke);
  let entitas, lawan, arah, alamatLawan;
  if (kd.kelas === "id" && kk.kelas === "id") {
    if (kd.entitas.id === kk.entitas.id) return "internal";
    // transfer antarentitas Indonesia terambil dua kali (dari kedua dompet); catat sekali
    const kg = `${t.tx}|${t.dari}|${t.ke}|${t.aset}|${t.jumlah}`;
    ag.idid ||= {};
    if (ag.idid[kg]) return "ganda";
    ag.idid[kg] = 1;
    entitas = kd.entitas.id; lawan = kk; arah = "keluar"; alamatLawan = t.ke;
  } else if (kd.kelas === "id") {
    entitas = kd.entitas.id; lawan = kk; arah = "keluar"; alamatLawan = t.ke;
  } else if (kk.kelas === "id") {
    entitas = kk.entitas.id; lawan = kd; arah = "masuk"; alamatLawan = t.dari;
  } else return "luar";

  const v = nilai(t);
  const bulan = new Date(t.waktu * 1000).toISOString().slice(0, 7);
  ag.transfer++;
  if (!v) {
    const k = `${bulan.slice(0, 4)}|${entitas}|${t.rantai}`;
    ag.takBernilai[k] = (ag.takBernilai[k] || 0) + 1;
    return "dicatat";
  }
  const k = `${bulan}|${entitas}|${t.rantai}|${lawan.kunci}`;
  const o = arah === "masuk" ? 0 : 3;
  tambah(ag.arus, k, o, v.usd);
  tambah(ag.arus, k, o + 1, v.idr || 0);
  tambah(ag.arus, k, o + 2, 1);
  const simbol = t.simbol || (t.aset === "asli" ? "asli" : t.aset);
  const ka = `${bulan.slice(0, 4)}|${t.rantai}|${simbol}`;
  ag.aset[ka] = (ag.aset[ka] || 0) + v.usd;

  if (pihak && lawan.kelas === "tak-berlabel") {
    const kp = `${t.rantai}:${normal(alamatLawan)}`;
    let p = pihak.get(kp);
    if (!p) { p = { e: entitas, t: {} }; pihak.set(kp, p); }
    const th = bulan.slice(0, 4);
    const r = (p.t[th] ||= [0, 0, 0]);
    r[arah === "masuk" ? 0 : 1] += v.usd;
    r[2] += 1;
  }
  return "dicatat";
}

/** Gabungkan dua agregat (mis. dari beberapa rantai atau beberapa jalan). */
export function gabungAgregat(a, b) {
  const out = agregatBaru();
  for (const src of [a, b]) {
    for (const [k, v] of Object.entries(src.arus)) { const t = (out.arus[k] ||= [0, 0, 0, 0, 0, 0]); v.forEach((x, i) => (t[i] += x)); }
    for (const [k, v] of Object.entries(src.aset)) out.aset[k] = (out.aset[k] || 0) + v;
    for (const [k, v] of Object.entries(src.takBernilai)) out.takBernilai[k] = (out.takBernilai[k] || 0) + v;
    out.transfer += src.transfer || 0;
    Object.assign(out.idid, src.idid || {});
  }
  return out;
}

/** Ringkas agregat per tahun dan kelas pihak lawan. */
export function perTahun(ag) {
  const out = {};
  for (const [k, v] of Object.entries(ag.arus)) {
    const [bulan, entitas, rantai, kelas] = k.split("|");
    const th = bulan.slice(0, 4);
    const o = ((out[th] ||= {})[kelas] ||= { masuk: 0, keluar: 0, masuk_idr: 0, keluar_idr: 0, n: 0 });
    o.masuk += v[0]; o.masuk_idr += v[1]; o.keluar += v[3]; o.keluar_idr += v[4]; o.n += v[2] + v[5];
  }
  return out;
}
