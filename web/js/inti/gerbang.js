// Gerbang mutu sebelum data terbit. Fungsi murni: membandingkan neraca dan arus baru dengan
// terbitan sebelumnya dan memeriksa batas kewajaran. Batas ada di parameter.json (gerbang_mutu).
// Dipanggil oleh scripts/gerbang.mjs; bila ada temuan berat, terbitan lama dipertahankan.

const angkaSah = (x) => typeof x === "number" && Number.isFinite(x);

/** Telusuri semua angka dalam objek; kembalikan jalur angka yang tidak terhingga atau melewati batas. */
function telusuri(o, batas, jalur = "", out = []) {
  if (out.length >= 20) return out;
  if (typeof o === "number") {
    if (!Number.isFinite(o)) out.push({ jalur, nilai: String(o) });
    else if (Math.abs(o) > batas) out.push({ jalur, nilai: o });
  } else if (Array.isArray(o)) o.forEach((v, i) => telusuri(v, batas, `${jalur}[${i}]`, out));
  else if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) telusuri(v, batas, jalur ? `${jalur}.${k}` : k, out);
  return out;
}

/**
 * @param {object} m
 * @param {object} m.baru     { neraca, arus } hasil jalan ini
 * @param {object} m.lama     { neraca, arus } terbitan sebelumnya (boleh null)
 * @param {object} m.konf     parameter.json gerbang_mutu
 * @param {string} m.tahunBerjalan  "YYYY"
 * @returns {{ lolos: boolean, temuan: {tingkat:"berat"|"ringan", kode:string, teks:string}[] }}
 */
export function periksaGerbang({ baru, lama, konf = {}, tahunBerjalan }) {
  const temuan = [];
  const berat = (kode, teks) => temuan.push({ tingkat: "berat", kode, teks });
  const ringan = (kode, teks) => temuan.push({ tingkat: "ringan", kode, teks });
  const N = baru?.neraca, A = baru?.arus;
  if (!N) return { lolos: true, temuan: [{ tingkat: "ringan", kode: "tanpa-neraca", teks: "Neraca baru tidak ada; tidak ada yang diperiksa." }] };

  // 1. Angka tidak terhingga atau melewati batas mutlak (USD; IDR diperiksa dengan batas × kurs maksimum).
  const bUsd = konf.batas_usd_tahunan ?? 1e12;
  for (const t of N.tahunan || []) {
    const usd = t.bruto_teramati?.usd;
    if (usd != null && (!angkaSah(usd) || usd > bUsd)) berat("bruto-tak-wajar", `Arus bruto teramati ${t.tahun} bernilai ${usd} USD, di atas batas wajar ${bUsd}.`);
    const salah = telusuri({ A: t.A, B: t.B, domestik: t.domestik, tak_berlabel: t.tak_berlabel, ke_exchange_asing: t.ke_exchange_asing }, bUsd);
    for (const s of salah.slice(0, 3)) berat("estimasi-tak-wajar", `Estimasi ${t.tahun} (${s.jalur}) bernilai ${s.nilai}.`);
  }
  const bBulan = konf.batas_usd_bulanan ?? 2e11;
  for (const b of N.bulanan || []) {
    for (const [k, v] of Object.entries(b)) {
      if (k === "bulan" || typeof v !== "number") continue;
      if (!angkaSah(v) || v > bBulan) { berat("bulanan-tak-wajar", `Arus ${k} bulan ${b.bulan} bernilai ${v} USD.`); break; }
    }
  }
  if (A?.baris && A.kolom) {
    const iM = A.kolom.indexOf("masuk_usd"), iK = A.kolom.indexOf("keluar_usd");
    const bBaris = konf.batas_usd_per_baris_arus ?? 5e10;
    let n = 0;
    for (const r of A.baris) {
      for (const i of [iM, iK]) if (i >= 0 && (!angkaSah(r[i]) || r[i] > bBaris)) { if (n++ < 3) berat("arus-tak-wajar", `Arus ${r[0]} ${r[1]} ${r[2]} ${r[3]} bernilai ${r[i]} USD.`); }
    }
    if (n > 3) berat("arus-tak-wajar", `${n} baris arus melewati batas.`);
  }

  // 2. Lonjakan dibanding terbitan sebelumnya untuk tahun yang sudah selesai.
  const L = lama?.neraca;
  if (L?.tahunan) {
    const rasioMaks = konf.rasio_naik_maks ?? 3, rasioMin = konf.rasio_turun_min ?? 0.4;
    const peta = new Map(L.tahunan.map((t) => [String(t.tahun), t]));
    for (const t of N.tahunan || []) {
      if (String(t.tahun) >= String(tahunBerjalan)) continue;
      const a = peta.get(String(t.tahun))?.bruto_teramati?.usd, b = t.bruto_teramati?.usd;
      if (!angkaSah(a) || !angkaSah(b) || a < (konf.abaikan_di_bawah_usd ?? 1e7)) continue;
      const r = b / a;
      if (r > rasioMaks) berat("lonjakan", `Arus bruto ${t.tahun} naik ${r.toFixed(1)}× dari terbitan sebelumnya (${Math.round(a)} → ${Math.round(b)} USD).`);
      else if (r < rasioMin) berat("anjlok", `Arus bruto ${t.tahun} turun menjadi ${(r * 100).toFixed(0)}% dari terbitan sebelumnya.`);
      else if (r > 1.5 || r < 0.75) ringan("berubah", `Arus bruto ${t.tahun} berubah ${r.toFixed(2)}× dari terbitan sebelumnya.`);
    }
    const ka = L.cakupan?.transfer_dicatat, kb = N.cakupan?.transfer_dicatat;
    if (angkaSah(ka) && angkaSah(kb) && ka > 0 && kb > ka * (konf.rasio_transfer_naik_maks ?? 2.5)) ringan("transfer-melonjak", `Transfer tercatat naik dari ${ka} ke ${kb} dalam satu jalan.`);
  }
  return { lolos: !temuan.some((t) => t.tingkat === "berat"), temuan: temuan.slice(0, 25) };
}
