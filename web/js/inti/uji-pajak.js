// Uji potensi pajak dan metode transfer pricing untuk halaman Tindak lanjut. Murni: tanpa DOM,
// tanpa jaringan, tanpa penyimpanan. Masukan berasal dari dua sisi, yaitu angka terbit (volume,
// kerugian, tarif) dan isian data internal yang diketik pengguna di perambannya. Setiap hasil
// adalah indikasi untuk diuji, bukan temuan pasti, dan menyimpan hash bukti, nama heuristik,
// serta tingkat keyakinan. Tarif dan ambang datang dari web/data/konfigurasi/tindak-lanjut.json.

import { hashBukti } from "./pinjaman.js";

const fmt = (x, d = 0) => Number(x).toLocaleString("id-ID", { minimumFractionDigits: d, maximumFractionDigits: d });
/** Rupiah ringkas: juta, miliar, atau triliun. */
export const rpS = (x) => {
  if (x == null || !Number.isFinite(x)) return "–";
  const a = Math.abs(x), t = x < 0 ? "−" : "";
  if (a >= 1e12) return `${t}Rp${fmt(a / 1e12, 2)} triliun`;
  if (a >= 1e9) return `${t}Rp${fmt(a / 1e9, 2)} miliar`;
  if (a >= 1e6) return `${t}Rp${fmt(a / 1e6, 1)} juta`;
  return `${t}Rp${fmt(a)}`;
};
export const pctS = (x, d = 2) => (x == null || !Number.isFinite(x) ? "–" : `${fmt(x * 100, d)}%`);

/** Baca angka yang diketik dengan kebiasaan Indonesia ("1.234,5") maupun titik desimal ("1234.5"). */
export function angka(teks) {
  if (typeof teks === "number") return Number.isFinite(teks) ? teks : null;
  let s = String(teks ?? "").trim().replace(/\s|rp|%/gi, "");
  if (!s) return null;
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}
/** Daftar angka dipisah titik koma atau baris baru, misalnya margin pembanding. */
export const daftarAngka = (teks) => String(teks ?? "").split(/[;\n]+/).map((x) => angka(x)).filter((x) => x != null);

export function kuartil(nilai) {
  const v = [...nilai].sort((a, b) => a - b), n = v.length;
  if (!n) return null;
  const di = (p) => { const i = (n - 1) * p, lo = Math.floor(i), hi = Math.ceil(i); return v[lo] + (v[hi] - v[lo]) * (i - lo); };
  return { n, min: v[0], q1: di(0.25), median: di(0.5), q3: di(0.75), maks: v[n - 1] };
}

const ada = (x) => x != null && Number.isFinite(x);
const hasil = (kode, heuristik, o) => ({ kode, heuristik, status: "kurang_data", keyakinan: "rendah", terbuka: null, spt: null, nilai: null, selisih: null, pajak: null, uraian: "", kurang: [], ...o, bukti: [hashBukti([kode, heuristik, o.dasar ?? null])] });

/**
 * Ekualisasi PPh Pasal 22 final. Bila volume per masa tarif diketahui, angkanya tunggal; bila
 * hanya volume setahun yang terbit, hasilnya kisaran antara tarif lama dan tarif baru.
 */
export function ujiPph22({ volume, volume_lama, volume_baru, disetor, p }) {
  const tepat = ada(volume_lama) && ada(volume_baru);
  if (!tepat && !ada(volume)) return hasil("P1", "ekualisasi_pph22", { kurang: ["volume"], uraian: "Nilai transaksi belum terbit dan belum diisi." });
  const bawah = tepat ? volume_lama * p.tarif_pph22_lama + volume_baru * p.tarif_pph22_baru : volume * p.tarif_pph22_lama;
  const atas = tepat ? bawah : volume * p.tarif_pph22_baru;
  const o = { nilai: { bawah, atas }, terbuka: tepat ? `${rpS(volume_lama)} × ${pctS(p.tarif_pph22_lama, 1)} + ${rpS(volume_baru)} × ${pctS(p.tarif_pph22_baru)}` : `${rpS(volume)} × ${pctS(p.tarif_pph22_lama, 1)} sampai ${pctS(p.tarif_pph22_baru)}`, keyakinan: "sedang", dasar: [Math.round(bawah), Math.round(atas), disetor ?? null] };
  if (!ada(disetor)) return hasil("P1", "ekualisasi_pph22", { ...o, kurang: ["pph22_disetor"], uraian: `PPh Pasal 22 yang semestinya dipungut ${tepat ? rpS(bawah) : `berada di antara ${rpS(bawah)} dan ${rpS(atas)}`}. Isi setoran menurut SPT Masa untuk melihat selisihnya.` });
  const selisih = disetor < bawah ? bawah - disetor : disetor > atas ? atas - disetor : 0;
  return hasil("P1", "ekualisasi_pph22", { ...o, status: selisih > 0 ? "indikasi" : "selaras", spt: disetor, selisih, pajak: Math.max(0, selisih),
    uraian: selisih > 0 ? `Setoran ${rpS(disetor)} lebih rendah ${rpS(selisih)} daripada batas bawah ${rpS(bawah)}. Selisih ini perlu dijelaskan, misalnya dengan definisi volume atau transaksi yang tidak dikenai pungutan.` : selisih < 0 ? `Setoran ${rpS(disetor)} melebihi batas atas ${rpS(atas)}; volume yang diumumkan mungkin tidak mencakup seluruh transaksi.` : `Setoran ${rpS(disetor)} berada di dalam kisaran ${rpS(bawah)} sampai ${rpS(atas)}.` });
}

/** Komisi yang tersirat dari volume dan tarif terbit, lalu PPN atas jasa penyediaan sarana. */
export function ujiPpnKomisi({ volume, tarif, komisi, ppn_disetor, p }) {
  if (!ada(komisi) && !(ada(volume) && tarif)) return hasil("P2", "ekualisasi_ppn_komisi", { kurang: ["volume"], uraian: "Nilai transaksi atau pendapatan komisi belum tersedia." });
  const kB = ada(komisi) ? komisi : volume * tarif[0], kA = ada(komisi) ? komisi : volume * tarif[1] * p.sisi_komisi;
  const bawah = kB * p.tarif_ppn_komisi, atas = kA * p.tarif_ppn_komisi;
  const o = { nilai: { bawah, atas }, keyakinan: ada(komisi) ? "sedang" : "rendah", terbuka: ada(komisi) ? `Komisi ${rpS(komisi)} × ${pctS(p.tarif_ppn_komisi, 0)}` : `Komisi tersirat ${rpS(kB)} sampai ${rpS(kA)} × ${pctS(p.tarif_ppn_komisi, 0)}`, komisi: { bawah: kB, atas: kA }, dasar: [Math.round(bawah), Math.round(atas), ppn_disetor ?? null] };
  if (!ada(ppn_disetor)) return hasil("P2", "ekualisasi_ppn_komisi", { ...o, kurang: ["ppn_disetor"], uraian: `PPN atas komisi semestinya ${bawah === atas ? rpS(bawah) : `${rpS(bawah)} sampai ${rpS(atas)}`}. Isi PPN keluaran atas komisi menurut SPT Masa untuk melihat selisihnya.` });
  const selisih = ppn_disetor < bawah ? bawah - ppn_disetor : 0;
  return hasil("P2", "ekualisasi_ppn_komisi", { ...o, status: selisih > 0 ? "indikasi" : "selaras", spt: ppn_disetor, selisih, pajak: selisih, uraian: selisih > 0 ? `PPN keluaran ${rpS(ppn_disetor)} lebih rendah ${rpS(selisih)} daripada batas bawah ${rpS(bawah)}.` : `PPN keluaran ${rpS(ppn_disetor)} tidak di bawah batas bawah ${rpS(bawah)}.` });
}

/** Peredaran usaha menurut SPT dibandingkan komisi yang tersirat dari volume terbit. */
export function ujiOmzet({ volume, tarif, peredaran, p }) {
  if (!(ada(volume) && tarif)) return hasil("P3", "ekualisasi_omzet", { kurang: ["volume"], uraian: "Nilai transaksi belum terbit dan belum diisi." });
  const bawah = volume * tarif[0], atas = volume * tarif[1] * p.sisi_komisi;
  const o = { nilai: { bawah, atas }, terbuka: `${rpS(volume)} × ${pctS(tarif[0])} sampai ${pctS(tarif[1])} × ${p.sisi_komisi} sisi`, dasar: [Math.round(bawah), Math.round(atas), peredaran ?? null] };
  if (!ada(peredaran)) return hasil("P3", "ekualisasi_omzet", { ...o, kurang: ["peredaran_usaha"], uraian: `Komisi yang tersirat dari volume dan tarif terbit ${rpS(bawah)} sampai ${rpS(atas)}. Isi peredaran usaha menurut SPT Tahunan untuk membandingkannya.` });
  const selisih = peredaran < bawah ? bawah - peredaran : 0;
  return hasil("P3", "ekualisasi_omzet", { ...o, status: selisih > 0 ? "indikasi" : "selaras", spt: peredaran, selisih, pajak: selisih * p.tarif_pph_badan, uraian: selisih > 0 ? `Peredaran usaha ${rpS(peredaran)} lebih rendah ${rpS(selisih)} daripada komisi tersirat terendah. Pengaruhnya terhadap PPh Badan sekitar ${rpS(selisih * p.tarif_pph_badan)} bila selisih itu memang penghasilan.` : `Peredaran usaha ${rpS(peredaran)} tidak di bawah komisi tersirat terendah ${rpS(bawah)}.` });
}

/** Kerugian luar biasa (peretasan): yang dibebankan dibandingkan kerugian bersih setelah penggantian. */
export function ujiPeretasan({ rugi, dibebankan, penggantian, p }) {
  if (!ada(rugi)) return hasil("B1", "kerugian_luar_biasa", { kurang: ["rugi"], uraian: "Nilai kerugian belum terbit." });
  const o = { nilai: rugi, terbuka: `Kerugian diumumkan ${rpS(rugi)}`, keyakinan: "sedang", dasar: [Math.round(rugi), dibebankan ?? null, penggantian ?? null] };
  if (!ada(dibebankan)) return hasil("B1", "kerugian_luar_biasa", { ...o, pajak: rugi * p.tarif_pph_badan, kurang: ["rugi_dibebankan", "penggantian"], uraian: `Bila seluruh kerugian dibebankan, pengaruhnya terhadap PPh Badan ${rpS(rugi * p.tarif_pph_badan)}. Isi jumlah yang dibebankan dan penggantian yang diterima untuk menguji selisihnya.` });
  const bersih = Math.max(0, rugi - (penggantian || 0)), selisih = Math.max(0, dibebankan - bersih);
  return hasil("B1", "kerugian_luar_biasa", { ...o, status: selisih > 0 ? "indikasi" : "selaras", spt: dibebankan, selisih, pajak: selisih * p.tarif_pph_badan, uraian: selisih > 0 ? `Kerugian yang dibebankan ${rpS(dibebankan)} melebihi kerugian bersih ${rpS(bersih)} sebesar ${rpS(selisih)}; pengaruh PPh Badan ${rpS(selisih * p.tarif_pph_badan)}.` : `Kerugian yang dibebankan ${rpS(dibebankan)} tidak melebihi kerugian bersih ${rpS(bersih)}.` });
}

/** Imbalan jasa dan royalti kepada afiliasi luar negeri: pemotongan, PPN jasa luar negeri, dan uji manfaat. */
export function ujiJasaAfiliasi({ jasa, royalti, tarif_p3b, dipotong, p }) {
  const total = (jasa || 0) + (royalti || 0);
  if (!(total > 0)) return hasil("T1", "imbalan_afiliasi_luar_negeri", { kurang: ["biaya_jasa_afiliasi", "royalti_afiliasi"], uraian: "Isi imbalan jasa atau royalti kepada afiliasi luar negeri menurut Lampiran 3A." });
  const tarif = ada(tarif_p3b) ? tarif_p3b : p.tarif_pph26, pph26 = total * tarif, ppn = total * p.tarif_ppn_jln, badan = total * p.tarif_pph_badan;
  const kurang = ada(dipotong) ? Math.max(0, pph26 - dipotong) : null;
  return hasil("T1", "imbalan_afiliasi_luar_negeri", { status: "indikasi", nilai: total, spt: total, terbuka: "Tidak terlihat dari data terbuka", selisih: kurang, pajak: kurang, rinci: { pph26, ppn, badan, tarif },
    uraian: `Atas imbalan ${rpS(total)}, PPh Pasal 26 pada tarif ${pctS(tarif, 0)} adalah ${rpS(pph26)} dan PPN jasa luar negeri ${rpS(ppn)}.${kurang != null ? ` Dibandingkan pemotongan ${rpS(dipotong)}, selisihnya ${rpS(kurang)}.` : ""} Bila uji manfaat atau uji eksistensi dalam tahapan pendahuluan tidak terpenuhi, seluruh imbalan tidak dapat dibebankan dengan pengaruh PPh Badan ${rpS(badan)}.`, dasar: [Math.round(total), tarif, dipotong ?? null] });
}

/** Perbandingan utang dan modal: bagian biaya pinjaman di atas batas tidak dapat dibebankan. */
export function ujiDer({ utang, modal, biaya_pinjaman, p }) {
  if (!ada(utang) || !ada(modal)) return hasil("T4b", "perbandingan_utang_modal", { kurang: ["utang_berbunga", "modal"], uraian: "Isi rata-rata utang berbunga dan modal menurut Lampiran 11B." });
  const batas = Math.max(0, modal) * p.der_maks, lebih = Math.max(0, utang - batas), rasio = modal > 0 ? utang / modal : Infinity;
  const tak = ada(biaya_pinjaman) && utang > 0 ? biaya_pinjaman * (lebih / utang) : null;
  return hasil("T4b", "perbandingan_utang_modal", { status: lebih > 0 ? "indikasi" : "selaras", keyakinan: "sedang", nilai: lebih, spt: utang, selisih: tak, pajak: tak != null ? tak * p.tarif_pph_badan : null, rasio,
    uraian: lebih > 0 ? `Utang ${rpS(utang)} melampaui ${p.der_maks} kali modal ${rpS(modal)} sebesar ${rpS(lebih)}${modal <= 0 ? " karena modal nihil atau negatif" : ` (rasio ${fmt(rasio, 2)}:1)`}.${tak != null ? ` Biaya pinjaman yang tidak dapat dibebankan ${rpS(tak)}, dengan pengaruh PPh Badan ${rpS(tak * p.tarif_pph_badan)}.` : " Isi biaya pinjaman untuk menghitung bagian yang tidak dapat dibebankan."}` : `Rasio utang terhadap modal ${fmt(rasio, 2)}:1, tidak melampaui ${p.der_maks}:1.`, dasar: [Math.round(utang), Math.round(modal), biaya_pinjaman ?? null] });
}

/** Metode laba bersih transaksional: margin operasi dibandingkan rentang antarkuartil pembanding. */
export function ujiTnmm({ penjualan, laba_usaha, pembanding, p }) {
  if (!ada(penjualan) || !ada(laba_usaha) || !(penjualan > 0)) return hasil("TNMM", "laba_bersih_transaksional", { kurang: ["peredaran_usaha", "laba_usaha"], uraian: "Isi peredaran usaha dan laba usaha menurut SPT Tahunan." });
  const margin = laba_usaha / penjualan, k = kuartil(pembanding || []);
  if (!k || k.n < p.pembanding_minimum) return hasil("TNMM", "laba_bersih_transaksional", { nilai: margin, spt: margin, kurang: ["margin_pembanding"], uraian: `Margin laba usaha ${pctS(margin)}. Isi sedikitnya ${p.pembanding_minimum} margin pembanding untuk membentuk rentang antarkuartil.` });
  const selisih = margin < k.q1 ? (k.median - margin) * penjualan : 0;
  return hasil("TNMM", "laba_bersih_transaksional", { status: selisih > 0 ? "indikasi" : "selaras", keyakinan: "sedang", nilai: margin, spt: margin, selisih, pajak: selisih * p.tarif_pph_badan, rentang: k,
    uraian: selisih > 0 ? `Margin laba usaha ${pctS(margin)} berada di bawah kuartil pertama ${pctS(k.q1)} dari ${k.n} pembanding. Penyesuaian ke median ${pctS(k.median)} menambah laba ${rpS(selisih)}, dengan pengaruh PPh Badan ${rpS(selisih * p.tarif_pph_badan)}.` : `Margin laba usaha ${pctS(margin)} tidak di bawah kuartil pertama ${pctS(k.q1)} (median ${pctS(k.median)}, kuartil ketiga ${pctS(k.q3)}).`, dasar: [Math.round(penjualan), Math.round(laba_usaha), k.q1, k.median, k.q3] });
}

/** Metode biaya-plus untuk jasa yang diberikan entitas kepada afiliasinya. */
export function ujiBiayaPlus({ biaya, imbalan, markup_pembanding, p }) {
  if (!ada(biaya) || !ada(imbalan)) return hasil("CPM", "biaya_plus", { kurang: ["biaya_jasa_diberikan", "imbalan_jasa_diterima"], uraian: "Isi biaya penyediaan jasa kepada afiliasi dan imbalan yang diterima." });
  const markup = biaya > 0 ? imbalan / biaya - 1 : null, k = kuartil(markup_pembanding || []);
  if (!k || k.n < p.pembanding_minimum) return hasil("CPM", "biaya_plus", { nilai: markup, spt: markup, kurang: ["markup_pembanding"], uraian: `Mark-up yang diterima ${pctS(markup)}. Isi sedikitnya ${p.pembanding_minimum} mark-up pembanding.` });
  const selisih = markup < k.q1 ? biaya * (1 + k.median) - imbalan : 0;
  return hasil("CPM", "biaya_plus", { status: selisih > 0 ? "indikasi" : "selaras", keyakinan: "sedang", nilai: markup, spt: markup, selisih, pajak: selisih * p.tarif_pph_badan, rentang: k, uraian: selisih > 0 ? `Mark-up ${pctS(markup)} di bawah kuartil pertama ${pctS(k.q1)}. Pada median ${pctS(k.median)}, imbalan semestinya lebih tinggi ${rpS(selisih)}.` : `Mark-up ${pctS(markup)} tidak di bawah kuartil pertama ${pctS(k.q1)}.`, dasar: [Math.round(biaya), Math.round(imbalan), k.median] });
}

/** Metode pembagian laba (analisis kontribusi): bagian entitas dibandingkan kunci alokasinya. */
export function ujiBagiLaba({ laba_gabungan, laba_entitas, porsi, p }) {
  if (!ada(laba_gabungan) || !ada(laba_entitas) || !ada(porsi)) return hasil("PSM", "pembagian_laba", { kurang: ["laba_gabungan", "laba_entitas", "porsi_kontribusi"], uraian: "Isi laba gabungan atas transaksi, bagian yang diterima entitas, dan porsi kontribusi entitas." });
  const wajar = laba_gabungan * porsi, selisih = Math.max(0, wajar - laba_entitas);
  return hasil("PSM", "pembagian_laba", { status: selisih > 0 ? "indikasi" : "selaras", nilai: wajar, spt: laba_entitas, selisih, pajak: selisih * p.tarif_pph_badan, uraian: selisih > 0 ? `Dengan kontribusi ${pctS(porsi, 1)}, bagian entitas atas laba gabungan ${rpS(laba_gabungan)} semestinya ${rpS(wajar)}, lebih tinggi ${rpS(selisih)} daripada yang diterima.` : `Bagian entitas ${rpS(laba_entitas)} tidak di bawah ${rpS(wajar)} menurut kontribusinya.`, dasar: [Math.round(laba_gabungan), Math.round(laba_entitas), porsi] });
}

/** Biaya bursa yang mengalir ke penyelenggara bursa tempat entitas menjadi pemegang saham. */
export function ujiBursaAfiliasi({ volume, tarif_bursa, tarif_sebelum, kepemilikan, p }) {
  if (!ada(volume) || !ada(tarif_bursa)) return hasil("T8", "biaya_bursa_terafiliasi", { kurang: ["volume"], uraian: "Nilai transaksi atau tarif biaya bursa belum tersedia." });
  const setahun = volume * tarif_bursa * p.sisi_komisi, naik = ada(tarif_sebelum) ? volume * (tarif_bursa - tarif_sebelum) * p.sisi_komisi : null;
  const afil = ada(kepemilikan) ? kepemilikan >= p.ambang_afiliasi : null;
  return hasil("T8", "biaya_bursa_terafiliasi", { status: afil === false ? "selaras" : "indikasi", keyakinan: afil ? "sedang" : "rendah", nilai: setahun, terbuka: `${rpS(volume)} × ${pctS(tarif_bursa, 4)} × ${p.sisi_komisi} sisi`, spt: ada(kepemilikan) ? kepemilikan : null, kurang: ada(kepemilikan) ? [] : ["kepemilikan_bursa"],
    uraian: `Pada volume setahun yang sama, biaya bursa yang mengalir ke penyelenggara bursa sekitar ${rpS(setahun)} setahun${naik != null ? `, naik ${rpS(naik)} dari tarif sebelumnya` : ""}. ${afil == null ? `Isi porsi kepemilikan pada penyelenggara bursa; pada ${pctS(p.ambang_afiliasi, 0)} atau lebih, transaksi ini dipengaruhi hubungan istimewa.` : afil ? `Dengan kepemilikan ${pctS(kepemilikan, 1)}, transaksi ini dipengaruhi hubungan istimewa dan tarifnya perlu diuji dengan tarif bagi anggota lain.` : `Dengan kepemilikan ${pctS(kepemilikan, 1)}, ambang ${pctS(p.ambang_afiliasi, 0)} tidak terpenuhi dari sisi penyertaan; penguasaan lewat manajemen tetap perlu diteliti.`}`, dasar: [Math.round(volume), tarif_bursa, kepemilikan ?? null] });
}

/** Ekualisasi nasional: pungutan yang tersirat dari nilai transaksi OJK dibandingkan realisasi pajak kripto. */
export function ujiNasional({ volume_lama, volume_baru, realisasi, p }) {
  const pph22 = volume_lama * p.tarif_pph22_lama + volume_baru * p.tarif_pph22_baru, ppn = volume_lama * p.tarif_ppn_lama;
  const tersirat = pph22 + ppn, selisih = tersirat - realisasi;
  return hasil("N1", "ekualisasi_nasional", { status: selisih > 0 ? "indikasi" : "selaras", nilai: tersirat, spt: realisasi, selisih, pajak: Math.max(0, selisih), rinci: { pph22, ppn },
    uraian: `Nilai transaksi yang dicatat OJK menyiratkan PPh Pasal 22 ${rpS(pph22)} dan PPN ${rpS(ppn)}, seluruhnya ${rpS(tersirat)}. Realisasi yang diumumkan ${rpS(realisasi)}, sehingga terdapat selisih ${rpS(selisih)} atau ${pctS(selisih / tersirat, 1)}. Hitungan ini menganggap setiap rupiah nilai transaksi dikenai PPh di sisi penjual dan PPN di sisi pembeli. Bila OJK mencatat jual dan beli sebagai dua nilai terpisah, pajak tersiratnya hanya separuh, yaitu ${rpS(tersirat / 2)}, dan realisasi justru lebih besar. Selisih karena itu bergantung pada cara OJK mencatat nilai transaksi, di samping pergeseran masa setor dan tarif bagi penyelenggara yang tidak terdaftar, sehingga baru berarti setelah diurai per pemungut.`, dasar: [Math.round(volume_lama), Math.round(volume_baru), Math.round(realisasi)] });
}
