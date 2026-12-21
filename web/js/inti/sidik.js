// Pencocokan wallet multibukti ("sidik jari" operasional exchange).
//
// Satu heuristik saja mudah tertipu: alamat nasabah yang kebetulan hanya menyetor ke satu exchange
// tampak seperti deposit address, dan deposit address yang belum pernah diisi gas tampak seperti
// wallet pribadi. Modul ini menggabungkan beberapa bukti yang saling bebas menjadi satu peluang
// dengan aturan Bayes (jumlah log-likelihood ratio), lalu menurunkan tingkat keyakinan dari peluang
// itu. Setiap bukti menyimpan nama heuristik dan hash transaksi, sehingga hasilnya bisa diperiksa.
//
// Bukti yang dipakai, semuanya dari riwayat on-chain kandidat itu sendiri:
//  1. porsi sapuan     : porsi nilai keluar yang menuju wallet berlabel satu exchange;
//  2. gas lalu sapu    : exchange mengirim koin asli kecil, lalu token disapu tak lama kemudian;
//  3. jumlah gas khas  : besar kiriman gas sama persis dengan pola exchange itu (dipelajari dari
//                        deposit address yang sudah dikenal);
//  4. kolektor bersama : sapuan menuju kolektor yang juga dipakai deposit address exchange itu;
//  5. irama sapuan     : jeda antara setoran masuk dan sapuan mirip dengan kebiasaan exchange itu;
//  6. jam operasional  : sebaran jam sapuan mirip dengan profil exchange itu (jarak Jensen–Shannon);
//  7. banyak penyetor  : alamat menerima dari banyak pengirim berbeda, ciri alamat setoran;
//  8. bukti penolak    : menerima penarikan besar dari exchange, mengirim ke layanan lain, atau
//                        menahan saldo lama; semuanya menurunkan peluang.
//
// Bobot, prior, dan ambang ada di web/data/konfigurasi/deteksi.json.

import { normal } from "./kode.js";

const logit = (p) => Math.log(p / (1 - p));
const sigmoid = (x) => 1 / (1 + Math.exp(-x));
const median = (xs) => { if (!xs.length) return null; const s = [...xs].sort((a, b) => a - b); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

/** Bulatkan jumlah koin asli ke 6 angka penting agar kiriman gas yang sama persis bisa dihitung. */
export function kunciJumlah(x) { return x > 0 ? Number(x.toPrecision(6)).toString() : "0"; }

/**
 * Ekstrak fitur ringkas dari riwayat kandidat. Hasilnya kecil dan aman disimpan di cache kerja
 * (tidak diterbitkan), sehingga skor bisa dihitung ulang setiap jalan tanpa panggilan API baru.
 * @param transfer  transfer baku kandidat (kedua arah) berbentuk normalisasi.js
 * @param kelas     (rantai, alamat) → { kelas, entitas }
 * @param nilai     transfer → { usd } | null
 */
export function ekstrakFitur({ alamat, rantai, transfer, kelas, nilai, entitas, gasMaksUsd = 50, zona = 7 }) {
  const a = normal(alamat);
  const f = {
    rantai, entitas, keluar_usd: 0, keluar_ke_usd: 0, keluar_lain_usd: 0, masuk_usd: 0, masuk_dari_ent_usd: 0,
    sapuan: 0, pengirim: 0, gas: [], gas_lalu_sapu: 0, kolektor: {}, jeda: [], jam: new Array(24).fill(0), tahan_hari: null, bukti: [],
    // alamat tanpa label yang mengirim koin asli kecil (calon pengisi gas) dan yang menerima nilai keluar (calon kolektor)
    pengisi: {}, tujuan_lain: {}, gas_lalu_sapu_tl: 0,
  };
  const urut = [...transfer].sort((x, y) => x.waktu - y.waktu);
  const pengirim = new Set();
  let gasTerakhir = null, gasTlTerakhir = null, masukTerakhir = null;
  let saldoUsd = 0, saldoSejak = null, tahanMaks = 0;
  for (const t of urut) {
    const dari = normal(t.dari), ke = normal(t.ke);
    const v = nilai(t)?.usd || 0;
    if (dari === a && ke !== a) {
      const k = kelas(t.rantai, t.ke);
      f.keluar_usd += v;
      if (k.kelas === "id" && k.entitas.id === entitas) {
        f.keluar_ke_usd += v; f.sapuan++;
        f.kolektor[ke] = (f.kolektor[ke] || 0) + v;
        f.jam[(new Date((t.waktu + zona * 3600) * 1000)).getUTCHours()]++;
        if (masukTerakhir != null) f.jeda.push(Math.max(0, t.waktu - masukTerakhir));
        if (gasTerakhir != null && t.aset !== "asli" && t.waktu - gasTerakhir <= 86400) { f.gas_lalu_sapu++; gasTerakhir = null; }
        if (f.bukti.length < 4) f.bukti.push(t.tx);
      } else if (k.kelas === "id" || k.kelas === "asing" || k.kelas === "protokol") f.keluar_lain_usd += v;
      else if (k.kelas === "tak-berlabel" && v > 0) {
        f.tujuan_lain[ke] = (f.tujuan_lain[ke] || 0) + v;
        // gas dari alamat tanpa label lalu disapu ke alamat tanpa label: pola yang sama, pelakunya belum dikenal
        if (gasTlTerakhir != null && t.aset !== "asli" && t.waktu - gasTlTerakhir <= 86400) { f.gas_lalu_sapu_tl++; gasTlTerakhir = null; }
      }
      saldoUsd -= v;
      if (saldoUsd <= 1 && saldoSejak != null) { tahanMaks = Math.max(tahanMaks, t.waktu - saldoSejak); saldoSejak = null; }
    } else if (ke === a && dari !== a) {
      const k = kelas(t.rantai, t.dari);
      f.masuk_usd += v;
      if (k.kelas === "id" && k.entitas.id === entitas) {
        f.masuk_dari_ent_usd += v;
        if (t.aset === "asli" && v <= gasMaksUsd) { f.gas.push(kunciJumlah(t.jumlah)); gasTerakhir = t.waktu; }
      } else {
        pengirim.add(dari);
        if (t.aset === "asli" && v > 0 && v <= gasMaksUsd && k.kelas === "tak-berlabel") { f.pengisi[dari] = (f.pengisi[dari] || 0) + 1; f.gas.push(kunciJumlah(t.jumlah)); gasTlTerakhir = t.waktu; }
        else if (v > 0) masukTerakhir = t.waktu;
      }
      if (saldoUsd <= 1 && v > 1) saldoSejak = t.waktu;
      saldoUsd += v;
    }
  }
  if (saldoSejak != null && urut.length) tahanMaks = Math.max(tahanMaks, urut[urut.length - 1].waktu - saldoSejak);
  f.pengirim = pengirim.size;
  f.tahan_hari = tahanMaks / 86400;
  return f;
}

/**
 * Profil operasional per exchange dari fitur deposit address yang sudah dikonfirmasi:
 * jumlah gas yang sering dipakai, kolektor sapuan, median jeda sapuan, dan sebaran jam.
 * @param daftar  [{ fitur, kunci }] milik satu entitas
 * @param kecuali kunci yang dikeluarkan (untuk uji silang leave-one-out)
 */
export function bangunProfil(daftar, { kecuali = null, minGas = 3, poros = null } = {}) {
  const gas = {}, kolektor = {}, jam = new Array(24).fill(0), jeda = [];
  let n = 0;
  for (const { fitur: f, kunci } of daftar) {
    if (kunci === kecuali) continue;
    n++;
    for (const g of new Set(f.gas)) gas[g] = (gas[g] || 0) + 1;
    for (const k of Object.keys(f.kolektor)) kolektor[k] = (kolektor[k] || 0) + 1;
    f.jam.forEach((x, i) => { jam[i] += x; });
    jeda.push(...f.jeda);
  }
  return {
    n,
    gas_khas: Object.entries(gas).filter(([, c]) => c >= minGas).map(([g]) => g),
    kolektor: Object.entries(kolektor).filter(([, c]) => c >= 2).map(([k]) => k),
    jam: jam.reduce((a, b) => a + b, 0) ? jam : null,
    jeda_median: median(jeda),
    // alamat internal exchange yang ditemukan lewat poros (lihat temukanPoros)
    pengisi: poros?.pengisi || [],
    kolektor_poros: poros?.kolektor || [],
  };
}

/** Jarak Jensen–Shannon (basis 2, 0 sampai 1) antara dua histogram. */
export function jensenShannon(p, q) {
  const sp = p.reduce((a, b) => a + b, 0), sq = q.reduce((a, b) => a + b, 0);
  if (!sp || !sq) return null;
  let js = 0;
  for (let i = 0; i < p.length; i++) {
    const a = p[i] / sp, b = q[i] / sq, m = (a + b) / 2;
    if (a) js += 0.5 * a * Math.log2(a / m);
    if (b) js += 0.5 * b * Math.log2(b / m);
  }
  return Math.min(1, Math.max(0, js));
}

/**
 * Gabungkan bukti menjadi peluang bahwa kandidat adalah deposit address exchange `fitur.entitas`.
 * @returns { p, keyakinan, llr, bukti: [{ heuristik, llr, rincian }] }
 */
export function skorDeposit(fitur, profil, konf) {
  const W = konf.bobot, A = konf.ambang;
  const bukti = [];
  const tambah = (heuristik, llr, rincian) => { if (llr) bukti.push({ heuristik, llr: Number(llr.toFixed(3)), rincian }); };
  const f = fitur;
  // nilai yang disapu ke kolektor exchange yang ditemukan lewat poros ikut dihitung sebagai sapuan ke exchange itu
  const kePoros = (profil?.kolektor_poros || []).reduce((s, k) => s + (f.tujuan_lain?.[k] || 0), 0);
  let porsi = f.keluar_usd ? (f.keluar_ke_usd + kePoros) / f.keluar_usd : 0;
  const pengisiCocok = !!(profil?.pengisi?.length && Object.keys(f.pengisi || {}).some((k) => profil.pengisi.includes(k)));
  // Bila gas datang dari pengisi gas exchange ini dan hampir semua nilai keluar menuju satu alamat tanpa label,
  // alamat itu diperlakukan sebagai calon kolektor exchange: porsi sapuan dihitung termasuk alamat itu.
  let calonKolektor = null;
  if (pengisiCocok && porsi < A.porsi_sapuan && f.keluar_usd) {
    const [top, v] = Object.entries(f.tujuan_lain || {}).sort((x, y) => y[1] - x[1])[0] || [];
    if (top && porsi + v / f.keluar_usd >= A.porsi_sapuan) { calonKolektor = top; porsi += v / f.keluar_usd; }
  }
  // 1. porsi sapuan: positif bila ≥ batas, negatif kuat bila sebagian besar ke tempat lain
  if (f.keluar_usd >= A.min_keluar_usd) tambah(calonKolektor ? "porsi dana yang diteruskan ke exchange (termasuk calon wallet penampung)" : "porsi dana yang diteruskan ke exchange", porsi >= A.porsi_sapuan ? W.porsi_sapuan * (porsi - A.porsi_sapuan) / (1 - A.porsi_sapuan + 1e-9) + W.porsi_dasar : W.porsi_rendah, `${(porsi * 100).toFixed(1)}% nilai keluar`);
  else tambah("nilai keluar terlalu kecil", W.keluar_kecil, `US$${Math.round(f.keluar_usd)}`);
  // 2. gas lalu sapu
  const gls = f.gas_lalu_sapu + (pengisiCocok ? f.gas_lalu_sapu_tl || 0 : 0);
  if (gls > 0) tambah("diisi biaya gas oleh exchange lalu dikosongkan", W.gas_lalu_sapu + W.gas_ulang * Math.min(3, gls - 1), `${gls} kali`);
  else if (f.gas.length) tambah("menerima biaya gas dari exchange", W.gas_saja, `${f.gas.length} kiriman`);
  // 3. jumlah gas khas
  if (profil?.gas_khas?.length && f.gas.some((g) => profil.gas_khas.includes(g))) tambah("nominal biaya gas sama dengan pola exchange", W.gas_khas, `cocok dengan ${profil.gas_khas.length} jumlah khas`);
  // 4. kolektor bersama (berlabel atau ditemukan lewat poros)
  const semuaKolektor = [...(profil?.kolektor || []), ...(profil?.kolektor_poros || [])];
  if (semuaKolektor.length) {
    const sama = [...Object.keys(f.kolektor), ...Object.keys(f.tujuan_lain || {})].filter((k) => semuaKolektor.includes(k));
    if (sama.length) tambah("bermuara di wallet penampung yang sama dengan deposit address lain", W.kolektor, `${sama.length} kolektor`);
  }
  // 4b. pengisi gas bersama: gas datang dari alamat yang juga mengisi deposit address lain milik exchange itu
  if (pengisiCocok) tambah("biaya gas dari pemasok yang sama dengan deposit address lain", W.pengisi_bersama ?? W.gas_lalu_sapu, "pengisi gas exchange");
  // 5. irama sapuan
  const jm = median(f.jeda);
  if (jm != null && profil?.jeda_median != null && profil.n >= A.min_profil) {
    const rasio = Math.abs(Math.log((jm + 60) / (profil.jeda_median + 60)));
    tambah("jeda sebelum diteruskan mirip kebiasaan exchange", rasio <= Math.log(3) ? W.irama : rasio >= Math.log(30) ? W.irama_jauh : 0, `median ${Math.round(jm / 60)} menit`);
  }
  // 6. jam operasional
  if (profil?.jam && f.sapuan >= A.min_sapuan_jam && profil.n >= A.min_profil) {
    const js = jensenShannon(f.jam, profil.jam);
    if (js != null) tambah("jam dana diteruskan mirip profil exchange", js <= A.js_mirip ? W.jam : js >= A.js_jauh ? W.jam_jauh : 0, `jarak JS ${js.toFixed(2)}`);
  }
  // 7. banyak penyetor
  if (f.pengirim >= A.pengirim_banyak) tambah("menerima dari banyak pengirim", W.pengirim, `${f.pengirim} pengirim`);
  // 8. bukti penolak
  if (f.keluar_lain_usd > Math.max(A.lain_toleransi_usd, f.keluar_usd * 0.02)) tambah("mengirim ke layanan lain", W.ke_layanan_lain, `US$${Math.round(f.keluar_lain_usd)}`);
  if (f.masuk_dari_ent_usd > Math.max(A.gas_maks_usd * 4, f.keluar_ke_usd * 0.02)) tambah("menerima penarikan dari exchange", W.menerima_penarikan, `US$${Math.round(f.masuk_dari_ent_usd)}`);
  if (f.tahan_hari != null && f.tahan_hari >= A.tahan_hari) tambah("menahan saldo lama sebelum diteruskan", W.tahan_lama, `${Math.round(f.tahan_hari)} hari`);
  const llr = bukti.reduce((s, b) => s + b.llr, 0);
  const p = sigmoid(logit(konf.prior) + llr);
  const keyakinan = p >= A.tinggi ? "tinggi" : p >= A.sedang ? "sedang" : p >= A.rendah ? "rendah" : null;
  return { p: Number(p.toFixed(4)), llr: Number(llr.toFixed(3)), keyakinan, bukti: bukti.sort((x, y) => Math.abs(y.llr) - Math.abs(x.llr)) };
}

/**
 * Poros (pivot): alamat tanpa label yang melayani banyak deposit address satu exchange adalah wallet
 * internal exchange itu. Dua peran yang dicari:
 *  - pengisi gas (gas funder): mengirim koin asli kecil ke minimal `min_deposit` deposit address;
 *  - kolektor (consolidation wallet): menerima sapuan dari minimal `min_deposit` deposit address.
 * Alamat yang juga melayani deposit address exchange lain dibuang, karena bisa jadi layanan pihak ketiga
 * yang dipakai bersama (misalnya penyedia kustodi atau gas station).
 * Alamat tiruan (address poisoning) juga dibuang: pelaku membuat alamat vanity yang empat karakter
 * heksadesimal awal dan akhirnya sama dengan wallet exchange, lalu mengirim koin kecil ke deposit address
 * yang pernah berinteraksi dengan wallet itu. Pola kirimannya mirip pemasok biaya gas.
 * @param fitur  { kunci: fitur }
 * @param yakin  Set kunci deposit address dengan keyakinan minimal sedang
 * @param kenal  daftar alamat yang sudah berlabel (pembanding untuk alamat tiruan)
 */
export function temukanPoros(fitur, yakin, { min_deposit = 3, min_tinggi = 10 } = {}, kenal = []) {
  const hitung = { pengisi: {}, kolektor: {} };
  for (const kunci of yakin) {
    const f = fitur[kunci];
    if (!f) continue;
    const rantai = kunci.slice(0, kunci.indexOf(":"));
    for (const [peran, sumber] of [["pengisi", f.pengisi], ["kolektor", f.tujuan_lain]]) {
      for (const a of Object.keys(sumber || {})) {
        const k = `${rantai}:${a}`;
        const x = (hitung[peran][k] ||= { entitas: {}, bukti: [] });
        x.entitas[f.entitas] = (x.entitas[f.entitas] || 0) + 1;
        if (x.bukti.length < 4 && f.bukti?.[0]) x.bukti.push(f.bukti[0]);
      }
    }
  }
  // Kelompokkan semua alamat EVM (kandidat dan yang sudah berlabel) menurut sidik tiruan. Kelompok yang
  // berisi lebih dari satu alamat menandai alamat tiruan; anggota yang belum berlabel tidak dijadikan poros.
  const berlabel = new Set((kenal || []).map((a) => String(a).toLowerCase()));
  const kelompok = new Map();
  const catat = (a) => { const s = sidikTiruan(a); if (s) (kelompok.get(s) || kelompok.set(s, new Set()).get(s)).add(String(a).toLowerCase()); };
  berlabel.forEach(catat);
  for (const peta of Object.values(hitung)) for (const k of Object.keys(peta)) catat(k.slice(k.indexOf(":") + 1));
  const tiruan = (a) => { const s = sidikTiruan(a); return !!s && kelompok.get(s).size > 1 && !berlabel.has(String(a).toLowerCase()); };
  const label = [], perEntitas = {}, dibuang = [];
  for (const [peran, peta] of Object.entries(hitung)) {
    for (const [k, x] of Object.entries(peta)) {
      const ent = Object.entries(x.entitas);
      if (ent.length !== 1 || ent[0][1] < min_deposit) continue;
      if (tiruan(k.slice(k.indexOf(":") + 1))) { dibuang.push(k); continue; }
      const [entitas, n] = ent[0];
      const rantai = k.slice(0, k.indexOf(":")), alamat = k.slice(k.indexOf(":") + 1);
      label.push({ rantai, alamat, entitas, peran, n, keyakinan: n >= min_tinggi ? "tinggi" : "sedang", bukti: x.bukti });
      const p = ((perEntitas[entitas] ||= { pengisi: [], kolektor: [] })[peran]);
      p.push(alamat);
    }
  }
  return { label, perEntitas, tiruan: dibuang };
}

/**
 * Label poros yang ternyata alamat tiruan dari alamat berlabel (sidik sama, alamat berbeda).
 * Dipakai untuk mencabut label poros lama yang diterbitkan sebelum pengaman alamat tiruan ada.
 * @returns Set kunci `rantai:alamat` yang harus dicabut
 */
export function porosTiruan(label, kenal) {
  const peta = new Map();
  for (const a of kenal || []) { const s = sidikTiruan(a); if (s) (peta.get(s) || peta.set(s, new Set()).get(s)).add(String(a).toLowerCase()); }
  const out = new Set();
  for (const l of label || []) {
    if (!String(l.sumber || "").startsWith("heuristik:poros")) continue;
    const s = sidikTiruan(l.alamat);
    const grup = s && peta.get(s);
    if (grup && !grup.has(String(l.alamat).toLowerCase())) out.add(`${l.rantai}:${l.alamat}`);
  }
  return out;
}

/** Sidik alamat EVM untuk mengenali alamat tiruan: empat karakter heksadesimal awal dan akhir. */
export function sidikTiruan(alamat) {
  const a = String(alamat || "").toLowerCase();
  return /^0x[0-9a-f]{40}$/.test(a) ? `${a.slice(2, 6)}…${a.slice(-4)}` : null;
}

/**
 * Nilai semua fitur yang tersimpan. Profil tiap exchange dipelajari dari kandidat yang lolos aturan
 * dasar dengan bukti gas (keyakinan sedang dari ujiDeposit) agar tidak melingkar ke skor itu sendiri.
 * Sekalian menjalankan uji silang:
 *  - leave-one-out pada deposit address acuan: berapa yang tetap dikenali bila dirinya dikeluarkan
 *    dari profil (perkiraan recall);
 *  - kontrol negatif: deposit address acuan exchange lain dinilai sebagai milik exchange ini; berapa
 *    yang lolos (perkiraan salah pasang).
 * @param fitur  { [kunci]: fitur } dari cache
 * @param acuan  Set kunci yang menjadi acuan profil
 */
export function nilaiSemua(fitur, acuan, konf, { kenal = [] } = {}) {
  const perEnt = {};
  for (const [kunci, f] of Object.entries(fitur)) if (acuan.has(kunci)) (perEnt[f.entitas] ||= []).push({ kunci, fitur: f });
  // Putaran bertahap (snowball): nilai, cari poros dari deposit address yang yakin, lalu nilai ulang
  // dengan poros itu. Berhenti bila poros tidak bertambah atau setelah `putaran_maks` putaran.
  let poros = { label: [], perEntitas: {} }, profil = {}, hasil = {};
  const P = konf.poros || {};
  for (let putaran = 0; putaran < (P.putaran_maks ?? 3); putaran++) {
    profil = Object.fromEntries([...new Set([...Object.keys(perEnt), ...Object.keys(poros.perEntitas)])].map((e) => [e, bangunProfil(perEnt[e] || [], { minGas: konf.ambang.min_gas_khas, poros: poros.perEntitas[e] })]));
    hasil = {};
    for (const [kunci, f] of Object.entries(fitur)) hasil[kunci] = skorDeposit(f, profil[f.entitas], konf);
    if (P.aktif === false) break;
    const yakin = new Set(Object.entries(hasil).filter(([, s]) => s.keyakinan === "sedang" || s.keyakinan === "tinggi").map(([k]) => k));
    const baru = temukanPoros(fitur, yakin, P, kenal);
    if (baru.label.length <= poros.label.length) { poros = baru.label.length ? baru : poros; break; }
    poros = baru;
  }
  // uji silang
  const evaluasi = {};
  for (const [e, d] of Object.entries(perEnt)) {
    if (d.length < konf.ambang.min_uji_silang) continue;
    let kenal = 0;
    for (const x of d) if (skorDeposit(x.fitur, bangunProfil(d, { kecuali: x.kunci, minGas: konf.ambang.min_gas_khas }), konf).keyakinan) kenal++;
    // kontrol negatif: deposit address exchange lain, dinilai dengan profil exchange ini
    let lolos = 0, nNeg = 0;
    for (const [e2, d2] of Object.entries(perEnt)) {
      if (e2 === e) continue;
      for (const x of d2) {
        nNeg++;
        // Pura-pura sapuannya menuju exchange ini: porsi sapuan, kolektor, dan jamnya tetap milik exchange asalnya.
        const palsu = { ...x.fitur, entitas: e, keluar_ke_usd: 0, keluar_lain_usd: x.fitur.keluar_ke_usd, sapuan: 0, gas_lalu_sapu: 0, gas: [] };
        if (skorDeposit(palsu, profil[e], konf).keyakinan) lolos++;
      }
    }
    evaluasi[e] = { acuan: d.length, dikenali_loo: kenal, recall: Number((kenal / d.length).toFixed(3)), kontrol_negatif: nNeg, salah_pasang: lolos, fpr: nNeg ? Number((lolos / nNeg).toFixed(4)) : null, gas_khas: profil[e].gas_khas.length, kolektor: profil[e].kolektor.length };
  }
  return { hasil, profil, evaluasi, poros: poros.label, tiruan: poros.tiruan || [] };
}
