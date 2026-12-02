// Lapisan 2: menafsirkan pihak lawan tak berlabel dari riwayatnya sendiri.
//
// Heuristik alamat setoran (Victor, FC 2020): bursa membuat alamat setoran unik
// untuk tiap nasabah, lalu menyapu saldonya ke dompet panas. Alamat yang
// meneruskan sebagian besar nilai keluarnya ke dompet satu bursa adalah alamat
// setoran bursa itu. Dengan demikian:
// - pihak yang MENGIRIM ke pedagang Indonesia dan berperilaku sebagai alamat
//   setoran pedagang itu adalah bagian internal pedagang; asal dananya yang
//   sebenarnya adalah pengirim ke alamat setoran tersebut (satu lompatan ke belakang);
// - pihak yang MENERIMA dari pedagang Indonesia lalu meneruskan ke bursa luar
//   negeri adalah alamat setoran bursa luar negeri: arus lintas batas;
// - selain itu pihak diperlakukan sebagai dompet pribadi, dengan peluang
//   residensi Indonesia dari prior lapisan dan koreksi zona waktu.

import { peluangIndonesia, ACUAN_BAWAAN } from "./zona.js";
import { normal } from "./kode.js";

const SKENARIO = ["rendah", "tengah", "tinggi"];

function ringkasKelas(transfer, sisi, kelas, nilai) {
  const per = {};
  let total = 0;
  for (const t of transfer) {
    const v = nilai(t);
    if (!v) continue;
    const k = kelas(t.rantai, sisi === "dari" ? t.dari : t.ke);
    const kunci = k.kelas === "id" ? `id:${k.entitas.id}` : k.kelas === "asing" ? `asing:${k.entitas.id}` : k.kelas === "protokol" ? "protokol" : "pribadi";
    per[kunci] = (per[kunci] || 0) + v.usd;
    total += v.usd;
  }
  return { per, total };
}

function petakanKelas(kunci, entitasSendiri) {
  if (kunci.startsWith("asing:")) return "layanan_asing";
  if (kunci.startsWith("id:")) return kunci === `id:${entitasSendiri}` ? "internal" : "layanan_id";
  if (kunci === "protokol") return "protokol";
  return "pribadi";
}

/**
 * @param alamat     alamat pihak lawan
 * @param arah       "masuk" (pihak mengirim ke entitas) | "keluar" (pihak menerima dari entitas)
 * @param entitas    id entitas Indonesia yang berinteraksi
 * @param transfer   transfer baku milik pihak lawan (kedua arah)
 * @returns { peran, porsi: {kelas: porsi}, p: {rendah,tengah,tinggi}, stempelKalibrasi }
 */
export function tafsirPihak({ alamat, arah, entitas, transfer, kelas, nilai, parameter, acuan = ACUAN_BAWAAN }) {
  const a = normal(alamat);
  const keluarDari = transfer.filter((t) => normal(t.dari) === a);
  const masukKe = transfer.filter((t) => normal(t.ke) === a);
  const ambang = parameter.ambang?.porsi_terusan ?? 0.8;
  const minN = parameter.ambang?.min_transfer_terusan ?? 2;
  const tujuan = ringkasKelas(keluarDari, "ke", kelas, nilai);
  const dominan = Object.entries(tujuan.per).sort((x, y) => y[1] - x[1])[0];
  const porsiDominan = dominan && tujuan.total > 0 ? dominan[1] / tujuan.total : 0;
  const pId = (stempel, prior) => Object.fromEntries(SKENARIO.map((s) => [s, peluangIndonesia(stempel, prior[s], parameter.zona, acuan).p]));
  const stempelSendiri = keluarDari.map((t) => t.waktu);

  if (arah === "masuk" && dominan && dominan[0] === `id:${entitas}` && porsiDominan >= ambang && keluarDari.length >= minN) {
    // alamat setoran entitas: uraikan asal dananya
    const asal = ringkasKelas(masukKe, "dari", kelas, nilai);
    const porsi = {};
    for (const [k, v] of Object.entries(asal.per)) {
      const kk = petakanKelas(k, entitas);
      porsi[kk] = (porsi[kk] || 0) + (asal.total ? v / asal.total : 0);
    }
    if (!asal.total) porsi.tak_diketahui = 1;
    const stempelPribadi = masukKe.filter((t) => kelas(t.rantai, t.dari).kelas === "tak-berlabel").map((t) => t.waktu);
    return {
      peran: "setoran-id", porsi,
      p: pId(stempelPribadi, parameter.p_nasabah),
      stempelKalibrasi: stempelPribadi,
    };
  }
  if (arah === "keluar" && dominan && porsiDominan >= ambang && keluarDari.length >= minN && dominan[0] !== "pribadi") {
    const kk = petakanKelas(dominan[0], entitas);
    const peran = kk === "layanan_asing" ? "setoran-asing" : kk === "layanan_id" ? "setoran-id-lain" : kk === "internal" ? "internal" : "protokol";
    return { peran, porsi: { [kk === "internal" ? "internal" : kk]: 1 }, p: pId(stempelSendiri, parameter.p_nasabah), stempelKalibrasi: [] };
  }
  return { peran: "pribadi", porsi: { pribadi: 1 }, p: pId(stempelSendiri, parameter.p_nasabah), stempelKalibrasi: [] };
}

/** Ubah tafsiran menjadi rincian nilai untuk penaksir sampel. */
export function rincianUnit(tafsir, nilaiTahun) {
  const r = {};
  for (const [k, porsi] of Object.entries(tafsir.porsi)) r[k] = porsi * nilaiTahun;
  const pribadi = r.pribadi || 0;
  for (const s of SKENARIO) r[`pribadi_id:${s}`] = pribadi * tafsir.p[s];
  return r;
}
