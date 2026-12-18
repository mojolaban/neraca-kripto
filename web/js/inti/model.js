// Model neraca: menggabungkan lapisan atribusi menjadi taksiran arus masuk,
// arus keluar, dan arus domestik per tahun, lengkap dengan rentang.
//
// Dua definisi lintas batas dilaporkan berdampingan:
// A. Yurisdiksi layanan (metode industri yang dirangkum IMF WP/24/261): arus
//    antara layanan Indonesia dan layanan yang diatur di luar negeri dihitung
//    penuh sebagai lintas batas; wallet pribadi dibagi menurut peluang residensi.
// B. Residensi pengguna (metode pembagian Chainalysis): arus dengan layanan luar
//    negeri dikurangi porsi pengguna Indonesia di layanan itu, karena nilai itu
//    tetap milik penduduk Indonesia.
//
// Rentang: skenario rendah memakai asumsi yang menghasilkan arus lintas batas
// terkecil (peluang residensi Indonesia tinggi, rasio sampel dikurangi 1,645
// standard error); skenario tinggi sebaliknya.

const Z = 1.645;
const SK = ["rendah", "tengah", "tinggi"];
const kebalikan = { rendah: "tinggi", tengah: "tengah", tinggi: "rendah" };

/** Agregat → { tahun: { chain: { kelasKunci: {masuk, keluar, masuk_idr, keluar_idr, n} } } } */
export function ringkasAgregat(ag) {
  const out = {};
  for (const [k, v] of Object.entries(ag.arus)) {
    const [bulan, , rantai, kelas] = k.split("|");
    const th = bulan.slice(0, 4);
    const o = (((out[th] ||= {})[rantai] ||= {})[kelas] ||= { masuk: 0, keluar: 0, masuk_idr: 0, keluar_idr: 0, n: 0 });
    o.masuk += v[0]; o.masuk_idr += v[1]; o.keluar += v[3]; o.keluar_idr += v[4]; o.n += v[2] + v[5];
  }
  return out;
}

const nol = () => ({ rendah: 0, tengah: 0, tinggi: 0 });
const tambahSk = (a, b) => SK.forEach((s) => (a[s] += b[s]));

/**
 * Rasio untuk satu (tahun, chain, arah): dari sampel bila ada, selain itu prior.
 * Mengembalikan {asing:{r,se}, id:{r,se}, protokol:{r,se}, pribadi:{r,se}, pribadi_id:{rendah,tengah,tinggi}, sumber, n}
 */
function rasio(sampel, prior, parameter) {
  if (sampel && sampel.n > 0 && sampel.total > 0) {
    const g = (k) => sampel.kelas[k] || { rasio: 0, se: 0 };
    return {
      asing: { r: g("layanan_asing").rasio, se: g("layanan_asing").se },
      id: { r: g("layanan_id").rasio, se: g("layanan_id").se },
      protokol: { r: g("protokol").rasio, se: g("protokol").se },
      pribadi: { r: g("pribadi").rasio, se: g("pribadi").se },
      pribadi_id: Object.fromEntries(SK.map((s) => [s, g(`pribadi_id:${s}`).rasio])),
      sumber: "sampel", n: sampel.n,
    };
  }
  const pn = parameter.p_nasabah;
  return {
    asing: { r: prior.layanan_asing, se: 0 }, id: { r: prior.layanan_id, se: 0 },
    protokol: { r: prior.protokol, se: 0 }, pribadi: { r: prior.pribadi, se: 0 },
    pribadi_id: Object.fromEntries(SK.map((s) => [s, prior.pribadi * pn[s]])),
    sumber: "prior", n: 0,
  };
}

/**
 * @param ag          agregat gabungan
 * @param taksiran    { "tahun|chain|arah": hasil taksir() } dari lapisan 2
 * @param konfigurasi entitas.json
 * @param parameter   parameter.json
 */
/**
 * Porsi pengguna Indonesia sebuah layanan asing pada satu tahun, setelah aturan wallet grup
 * (entitas.json aturan_grup): exchange lokal yang mungkin atau terbukti berbagi wallet dengan grupnya
 * dan penggunanya belum terhitung dalam porsi grup menambah porsi itu. Status 'mungkin' hanya
 * menambah skenario porsi tertinggi.
 */
export function pIdEfektif(e, tahun, s) {
  let p = e?.p_id?.[s] ?? 0;
  for (const c of e?.cabang_lokal || []) {
    if (c.tercakup_p || !c.porsi) continue;
    if (c.sejak && Number(tahun) < Number(c.sejak)) continue;
    if (c.sampai && Number(tahun) > Number(c.sampai)) continue;
    if (c.kustodi === "terbukti") p += c.porsi[s] ?? 0;
    else if (c.kustodi === "mungkin" && s === "tinggi") p += c.porsi.tinggi ?? 0;
  }
  return Math.min(1, p);
}

export function hitungNeraca({ ag, taksiran = {}, konfigurasi, parameter }) {
  const ent = new Map(konfigurasi.entitas.map((e) => [e.id, e]));
  const ring = ringkasAgregat(ag);
  const tahunan = [];
  for (const th of Object.keys(ring).sort()) {
    const A = { masuk: nol(), keluar: nol() };
    const B = { masuk: nol(), keluar: nol() };
    const dom = nol();
    const prot = { masuk: 0, keluar: 0 };
    const berlabel = { masuk: 0, keluar: 0 };
    const tak = { masuk: 0, keluar: 0 };
    // Arus dengan exchange luar negeri saja (berlabel + deposit address asing hasil sampel), tanpa wallet pribadi.
    const keAsing = { masuk: nol(), keluar: nol() };
    let usd = 0, idr = 0;
    const sumber = new Set();
    let nSampel = 0;
    for (const [rantai, kelasMap] of Object.entries(ring[th])) {
      for (const [k, v] of Object.entries(kelasMap)) {
        usd += v.masuk + v.keluar; idr += v.masuk_idr + v.keluar_idr;
        if (k.startsWith("asing:")) {
          const e = ent.get(k.slice(6));
          berlabel.masuk += v.masuk; berlabel.keluar += v.keluar;
          for (const s of SK) {
            A.masuk[s] += v.masuk; A.keluar[s] += v.keluar;
            keAsing.masuk[s] += v.masuk; keAsing.keluar[s] += v.keluar;
            const p = pIdEfektif(e, th, kebalikan[s]); // lintas batas rendah ⇢ porsi pengguna Indonesia tinggi
            B.masuk[s] += v.masuk * (1 - p); B.keluar[s] += v.keluar * (1 - p);
          }
        } else if (k.startsWith("id:")) {
          for (const s of SK) dom[s] += v.masuk + v.keluar;
        } else if (k.startsWith("protokol:")) {
          prot.masuk += v.masuk; prot.keluar += v.keluar;
        } else {
          tak.masuk += v.masuk; tak.keluar += v.keluar;
          for (const arah of ["masuk", "keluar"]) {
            const U = v[arah];
            if (!U) continue;
            const r = rasio(taksiran[`${th}|${rantai}|${arah}`], parameter.rasio_prior[arah], parameter);
            sumber.add(r.sumber); nSampel += r.n;
            const pAsingRata = rataPAsing(kelasMap, ent, th);
            for (const s of SK) {
              const geser = s === "rendah" ? -Z : s === "tinggi" ? Z : 0;
              const rAsing = Math.max(0, r.asing.r + geser * r.asing.se);
              const pribadiAsing = Math.max(0, r.pribadi.r - r.pribadi_id[kebalikan[s]]);
              A[arah][s] += U * (rAsing + pribadiAsing);
              keAsing[arah][s] += U * rAsing;
              B[arah][s] += U * (rAsing * (1 - pAsingRata[kebalikan[s]]) + pribadiAsing);
              dom[s] += U * (r.id.r + r.pribadi_id[s]);
            }
            prot[arah] += U * r.protokol.r;
          }
        }
      }
    }
    const kurs = usd > 0 ? idr / usd : null;
    tahunan.push({
      tahun: th, A, B, domestik: dom, protokol: prot, berlabel_asing: berlabel, tak_berlabel: tak,
      ke_exchange_asing: keAsing, bruto_teramati: { usd, idr },
      kurs_rata: kurs, sumber_rasio: [...sumber], n_sampel: nSampel,
    });
  }
  const kum = (def) => {
    const o = { masuk: nol(), keluar: nol(), bruto: nol() };
    for (const t of tahunan) { tambahSk(o.masuk, t[def].masuk); tambahSk(o.keluar, t[def].keluar); }
    SK.forEach((s) => (o.bruto[s] = o.masuk[s] + o.keluar[s]));
    return o;
  };
  const kumIdr = (def) => {
    const o = { masuk: nol(), keluar: nol(), bruto: nol() };
    for (const t of tahunan) {
      if (!t.kurs_rata) continue;
      for (const s of SK) { o.masuk[s] += t[def].masuk[s] * t.kurs_rata; o.keluar[s] += t[def].keluar[s] * t.kurs_rata; }
    }
    SK.forEach((s) => (o.bruto[s] = o.masuk[s] + o.keluar[s]));
    return o;
  };
  return { tahunan, kumulatif: { A: kum("A"), B: kum("B") }, kumulatif_idr: { A: kumIdr("A"), B: kumIdr("B") } };
}

/** Rata-rata tertimbang porsi pengguna Indonesia pada layanan asing yang terlihat tahun itu. */
function rataPAsing(kelasMap, ent, tahun) {
  const out = { rendah: 0, tengah: 0, tinggi: 0 };
  let tot = 0;
  for (const [k, v] of Object.entries(kelasMap)) {
    if (!k.startsWith("asing:")) continue;
    const e = ent.get(k.slice(6));
    const w = v.masuk + v.keluar;
    tot += w;
    for (const s of SK) out[s] += w * pIdEfektif(e, tahun, s);
  }
  for (const s of SK) out[s] = tot ? out[s] / tot : 0.02;
  return out;
}

/** Seri bulanan yang teramati langsung (tanpa model) untuk grafik. */
export function seriBulanan(ag) {
  const out = {};
  for (const [k, v] of Object.entries(ag.arus)) {
    const [bulan, , , kelas] = k.split("|");
    const o = (out[bulan] ||= { bulan, asing_masuk: 0, asing_keluar: 0, id: 0, protokol: 0, tak_masuk: 0, tak_keluar: 0 });
    if (kelas.startsWith("asing:")) { o.asing_masuk += v[0]; o.asing_keluar += v[3]; }
    else if (kelas.startsWith("id:")) o.id += v[0] + v[3];
    else if (kelas.startsWith("protokol:")) o.protokol += v[0] + v[3];
    else { o.tak_masuk += v[0]; o.tak_keluar += v[3]; }
  }
  return Object.values(out).sort((a, b) => a.bulan.localeCompare(b.bulan));
}

/** Counterparty berlabel terbesar sepanjang masa. */
export function lawanTerbesar(ag, konfigurasi, n = 15) {
  const ent = new Map(konfigurasi.entitas.map((e) => [e.id, e]));
  const per = {};
  for (const [k, v] of Object.entries(ag.arus)) {
    const kelas = k.split("|")[3];
    if (!kelas.startsWith("asing:") && !kelas.startsWith("id:") && !kelas.startsWith("protokol:")) continue;
    const o = (per[kelas] ||= { kunci: kelas, masuk: 0, keluar: 0, masuk_idr: 0, keluar_idr: 0 });
    o.masuk += v[0]; o.keluar += v[3]; o.masuk_idr += v[1]; o.keluar_idr += v[4];
  }
  return Object.values(per).map((o) => {
    const [jenis, id] = o.kunci.split(":");
    const e = ent.get(id);
    return { ...o, jenis, id, nama: e?.nama || id, yurisdiksi: e?.yurisdiksi || (jenis === "protokol" ? "—" : "?") };
  }).sort((a, b) => b.masuk + b.keluar - (a.masuk + a.keluar)).slice(0, n);
}
