// Penarikan sampel berstrata dan penaksir Horvitz–Thompson.
//
// Kerangka: counterparty tak berlabel per (chain, tahun), masing-masing dengan
// nilai total arus bersama entitas Indonesia. Strata "pasti" berisi pihak
// bernilai terbesar (peluang terpilih 1); sisanya diambil acak sederhana
// tanpa pengembalian (peluang m/N). Dengan begitu pihak besar yang dominan
// tidak terlewat, sementara ekor panjang tetap terwakili secara tak bias.

/** Pembangkit bilangan acak bersemai (mulberry32) agar sampel dapat diulang. */
export function acak(semai) {
  let a = semai >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function semaiDari(teks) {
  let h = 2166136261;
  for (const c of String(teks)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

/**
 * @param kerangka larik {id, nilai}
 * @returns larik {id, nilai, pi, strata}
 */
export function pilihSampel(kerangka, { pasti = 30, acakN = 60, semai = 1 } = {}) {
  const urut = [...kerangka].filter((x) => x.nilai > 0).sort((a, b) => b.nilai - a.nilai);
  const top = urut.slice(0, pasti).map((x) => ({ ...x, pi: 1, strata: "pasti" }));
  const sisa = urut.slice(pasti);
  const m = Math.min(acakN, sisa.length);
  const r = acak(semai);
  // Fisher–Yates parsial
  const idx = sisa.map((_, i) => i);
  for (let i = 0; i < m; i++) {
    const j = i + Math.floor(r() * (idx.length - i));
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  const pi = sisa.length ? m / sisa.length : 1;
  const ac = idx.slice(0, m).map((i) => ({ ...sisa[i], pi, strata: "acak" }));
  return [...top, ...ac];
}

/**
 * Taksiran total dan rasio untuk tiap kelas tujuan.
 * @param unit larik {nilai, pi, strata, rincian: {kelas: nilai}}  (Σ rincian = nilai)
 * @param N    ukuran populasi strata acak (untuk koreksi populasi hingga)
 * @returns { total, kelas: {k: {total, rasio, se}}, n }
 */
export function taksir(unit, N) {
  const kelas = new Set(unit.flatMap((u) => Object.keys(u.rincian || {})));
  const pasti = unit.filter((u) => u.strata === "pasti");
  const ac = unit.filter((u) => u.strata === "acak");
  const m = ac.length;
  const w = m ? 1 / ac[0].pi : 0;
  const total = pasti.reduce((s, u) => s + u.nilai, 0) + w * ac.reduce((s, u) => s + u.nilai, 0);
  const out = { total, kelas: {}, n: unit.length };
  for (const k of kelas) {
    const y = (u) => u.rincian?.[k] || 0;
    const tk = pasti.reduce((s, u) => s + y(u), 0) + w * ac.reduce((s, u) => s + y(u), 0);
    const rasio = total > 0 ? tk / total : 0;
    // standard error penaksir rasio (linearisasi) untuk strata acak; strata pasti tanpa galat
    let se = 0;
    if (m > 1 && total > 0) {
      const d = ac.map((u) => y(u) - rasio * u.nilai);
      const rata = d.reduce((a, b) => a + b, 0) / m;
      const s2 = d.reduce((a, b) => a + (b - rata) ** 2, 0) / (m - 1);
      const fpc = N ? Math.max(0, 1 - m / N) : 1;
      se = Math.sqrt((N || m * w) ** 2 * fpc * s2 / m) / total;
    }
    out.kelas[k] = { total: tk, rasio, se };
  }
  return out;
}
