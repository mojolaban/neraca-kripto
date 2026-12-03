// Kesegaran data: membaca tanggal dari berkas terbit atau konfigurasi dan menilai apakah perlu diperbarui.
// Dipakai bersama oleh peramban (panel Status pembaruan) dan Node (laporan pantau mingguan).

/** Ambil nilai dari objek dengan jalur sederhana: "a.b", "seri[id=ojk].nilai[-1].sampai". */
export function ambilJalur(obj, jalur) {
  let x = obj;
  for (const bagian of String(jalur).split(".")) {
    if (x == null) return null;
    const m = bagian.match(/^([^[\]]+)((?:\[[^\]]+\])*)$/);
    if (!m) return null;
    x = x[m[1]];
    for (const [, isi] of m[2].matchAll(/\[([^\]]+)\]/g)) {
      if (!Array.isArray(x)) return null;
      const kv = isi.match(/^(\w+)=(.+)$/);
      if (kv) x = x.find((e) => String(e?.[kv[1]]) === kv[2]);
      else { const i = Number(isi); x = x[i < 0 ? x.length + i : i]; }
      if (x == null) return null;
    }
  }
  return x;
}

/** Ubah "2026-09", "2026-09-30", atau ISO menjadi Date. Bulan saja dianggap akhir bulan. */
export function keTanggal(v) {
  if (!v) return null;
  const s = String(v);
  if (/^\d{4}-\d{2}$/.test(s)) { const [y, m] = s.split("-").map(Number); return new Date(Date.UTC(y, m, 0, 12)); }
  if (/^\d{4}$/.test(s)) return new Date(Date.UTC(Number(s), 11, 31));
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Nilai kesegaran: segar (≤ batas), perlu-cek (≤ 2× batas), lama (> 2× batas), atau tak-ada. */
export function nilaiSegar(tanggal, batasHari, kini = new Date()) {
  const d = keTanggal(tanggal);
  if (!d) return { status: "tak-ada", umur: null, tanggal: null };
  const umur = Math.max(0, (kini - d) / 86400000);
  const status = !batasHari ? "segar" : umur <= batasHari ? "segar" : umur <= 2 * batasHari ? "perlu-cek" : "lama";
  return { status, umur, tanggal: d.toISOString() };
}

/** Jadwal berikutnya dari cron sederhana "m h dom * dow" (UTC). Mendukung angka atau "*". */
export function jadwalBerikut(cron, kini = new Date()) {
  if (!cron) return null;
  const [mi, ja, tg, , hr] = cron.trim().split(/\s+/);
  const t = new Date(kini.getTime());
  t.setUTCSeconds(0, 0);
  for (let i = 0; i < 60 * 24 * 40; i++) {
    t.setUTCMinutes(t.getUTCMinutes() + 1);
    if (mi !== "*" && t.getUTCMinutes() !== Number(mi)) continue;
    if (ja !== "*" && t.getUTCHours() !== Number(ja)) continue;
    if (tg !== "*" && t.getUTCDate() !== Number(tg)) continue;
    if (hr !== "*" && t.getUTCDay() !== Number(hr)) continue;
    return t;
  }
  return null;
}
