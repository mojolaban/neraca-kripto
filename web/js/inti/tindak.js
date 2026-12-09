// Indikator tindak lanjut per exchange dari data terbuka: arus bulanan berlabel (arus.json)
// dan angka terbit (volume, proof of reserves). Murni, tanpa DOM dan tanpa jaringan.
// Keluaran berupa indikasi untuk diuji dengan data internal, bukan temuan pasti. Setiap indikasi
// menyimpan hash bukti, nama heuristik, dan tingkat keyakinan. Ambang datang dari
// web/data/konfigurasi/tindak-lanjut.json.

import { hashBukti } from "./pinjaman.js";

const fmt = (x, d = 0) => Number(x).toLocaleString("id-ID", { minimumFractionDigits: d, maximumFractionDigits: d });
export const usd = (x) => (!x ? "nihil" : Math.abs(x) >= 1e9 ? `US$${fmt(x / 1e9, 2)} miliar` : Math.abs(x) >= 1e6 ? `US$${fmt(x / 1e6, 1)} juta` : `US$${fmt(x / 1e3, 0)} ribu`);
export const buatIndikasi = (skenario, heuristik, keyakinan, uraian, bukti) => ({ skenario, heuristik, keyakinan, uraian, bukti: [hashBukti(bukti)] });

/** Rekap arus satu entitas: per kelompok counterparty, per counterparty, dan per tahun. */
export function ringkasEntitas(arus, entitas) {
  const K = Object.fromEntries(arus.kolom.map((k, i) => [k, i]));
  const kelompok = {}, lawan = new Map(), tahun = new Map(), rantai = new Map();
  let awal = null, akhir = null;
  for (const b of arus.baris) {
    if (b[K.entitas] !== entitas) continue;
    const l = b[K.lawan], g = l.includes(":") ? l.split(":")[0] : l;
    const m = b[K.masuk_usd], k = b[K.keluar_usd], n = b[K.masuk_n] + b[K.keluar_n], bl = b[K.bulan];
    const tambah = (o) => { o.masuk += m; o.keluar += k; o.n += n; return o; };
    kelompok[g] = tambah(kelompok[g] || { masuk: 0, keluar: 0, n: 0 });
    const x = tambah(lawan.get(l) || { lawan: l, masuk: 0, keluar: 0, n: 0, awal: bl, akhir: bl });
    if (bl < x.awal) x.awal = bl; if (bl > x.akhir) x.akhir = bl;
    lawan.set(l, x);
    if (g === "asing") tahun.set(bl.slice(0, 4), tambah(tahun.get(bl.slice(0, 4)) || { tahun: bl.slice(0, 4), masuk: 0, keluar: 0, n: 0 }));
    rantai.set(b[K.rantai], (rantai.get(b[K.rantai]) || 0) + m + k);
    if (!awal || bl < awal) awal = bl; if (!akhir || bl > akhir) akhir = bl;
  }
  const total = Object.values(kelompok).reduce((s, o) => ({ masuk: s.masuk + o.masuk, keluar: s.keluar + o.keluar, n: s.n + o.n }), { masuk: 0, keluar: 0, n: 0 });
  return {
    entitas, awal, akhir, total, kelompok,
    lawan: [...lawan.values()].sort((a, b) => b.masuk + b.keluar - (a.masuk + a.keluar)),
    tahun: [...tahun.values()].sort((a, b) => a.tahun.localeCompare(b.tahun)),
    rantai: [...rantai.entries()].sort((a, b) => b[1] - a[1]).map(([nama, nilai]) => ({ nama, nilai })),
  };
}

/**
 * Seberapa besar arus masuk wallet berlabel entitas berasal dari satu exchange luar negeri.
 * Porsi tinggi sejalan dengan model perantara: pesanan nasabah dipenuhi dari akun entitas di luar negeri.
 */
export function ketergantungan(r, lawan, p, nama) {
  const x = r.lawan.find((l) => l.lawan === lawan);
  if (!x || r.total.masuk <= 0) return { porsi: 0, nilai: 0, indikasi: null };
  const porsi = x.masuk / r.total.masuk;
  if (x.masuk < p.nilai_minimum_usd) return { porsi, nilai: x.masuk, indikasi: null };
  const y = porsi >= p.porsi_tinggi ? "sedang" : "rendah";
  return {
    porsi, nilai: x.masuk,
    indikasi: buatIndikasi("P6/T2", "sumber_likuiditas_luar_negeri", y,
      `${fmt(porsi * 100, 1)}% arus masuk wallet berlabel ${nama.entitas} (${usd(x.masuk)} dari ${usd(r.total.masuk)}) berasal dari wallet ${nama.lawan}, dalam ${fmt(x.n)} transfer sepanjang ${x.awal} sampai ${x.akhir}. ${porsi >= p.porsi_tinggi ? "Porsi sebesar ini sejalan dengan pemenuhan pesanan nasabah dari akun di luar negeri, tetapi bisa juga berasal dari nasabah yang menarik aset langsung ke alamat setor." : "Porsi sekecil ini lazim pada exchange yang likuiditasnya bertumpu pada order book sendiri."}`,
      [r.entitas, lawan, Math.round(x.masuk), Math.round(r.total.masuk), x.n]),
  };
}

/** Arus ke alamat berlabel risiko (phishing, sanksi, mixer, jembatan). */
export function paparan(r, nama) {
  const baris = r.lawan.filter((l) => l.lawan.startsWith("protokol:") && l.keluar + l.masuk >= 1000);
  if (!baris.length) return { baris, total: 0, indikasi: null };
  const total = baris.reduce((s, l) => s + l.keluar + l.masuk, 0);
  const berat = baris.filter((l) => /phishing|sanksi|mixer/.test(l.lawan));
  return {
    baris, total,
    indikasi: buatIndikasi("pengawasan", "paparan_alamat_berisiko", berat.length ? "sedang" : "rendah",
      `Wallet berlabel ${nama} tercatat bertransaksi ${usd(total)} dengan alamat berlabel ${baris.map((l) => `${l.lawan.split(":")[1]} (${usd(l.masuk + l.keluar)}, ${l.awal}${l.awal === l.akhir ? "" : ` sampai ${l.akhir}`})`).join("; ")}.`,
      baris.map((l) => [l.lawan, Math.round(l.masuk), Math.round(l.keluar), l.n])),
  };
}

/** Perbandingan arus yang terlihat on-chain dengan aset nasabah yang diumumkan (proof of reserves). */
export function cakupanKustodi({ terpantau_usd, por_usd, nama, kustodian, diumumkan }) {
  const rasio = por_usd > 0 ? terpantau_usd / por_usd : null;
  return {
    rasio,
    indikasi: buatIndikasi("T5", "aset_di_kustodi_grup", diumumkan ? "tinggi" : "sedang",
      `${nama} mengumumkan aset nasabah ${usd(por_usd)}${diumumkan ? ` dan menyatakan memakai layanan wallet ${kustodian}` : ""}. Arus yang terlihat antara wallet berlabel ${nama} dan ${kustodian} hanya ${usd(terpantau_usd)}, atau ${fmt((rasio || 0) * 100, 2)}% dari aset yang diumumkan. Sebagian besar hubungan keuangan kedua pihak berlangsung di dalam pembukuan internal kustodian dan tidak terlihat dari luar.`,
      [nama, kustodian, Math.round(terpantau_usd), Math.round(por_usd)]),
  };
}

/**
 * Kisaran PPh Pasal 22 atas volume setahun yang diumumkan exchange. Tarif berubah di tengah
 * tahun, sedangkan volume bulanan tidak terbit, sehingga hasilnya kisaran: seluruh volume
 * pada tarif lama (batas bawah) sampai seluruh volume pada tarif baru (batas atas).
 */
export function kisaranPph22({ volume_idr, tarif_lama, tarif_baru, porsi_baru = null }) {
  if (!(volume_idr > 0)) throw new Error("Volume belum diisi.");
  const bawah = volume_idr * Math.min(tarif_lama, tarif_baru), atas = volume_idr * Math.max(tarif_lama, tarif_baru);
  const tengah = porsi_baru == null ? null : volume_idr * ((1 - porsi_baru) * tarif_lama + porsi_baru * tarif_baru);
  return { bawah, atas, tengah };
}

/** Imbal hasil setahun atas saldo stablecoin yang dititipkan, pada suku bunga simpan pasar terbuka. */
export function imbalTitipan({ saldo_usd, apr_simpan, kurs, tarif_badan }) {
  const usdSetahun = saldo_usd * apr_simpan;
  return { usd: usdSetahun, rp: usdSetahun * kurs, pph_badan_rp: usdSetahun * kurs * tarif_badan };
}
