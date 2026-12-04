// Visual pahlawan: arus antara layanan luar negeri dan pedagang Indonesia.
// Partikel biru bergerak masuk, jingga bergerak keluar. Bila ada data, laju
// partikel tiap jalur sebanding dengan nilai teramati; bila belum, ilustrasi.

const BIRU = "#4C9BFF", JINGGA = "#E46A2E";

export function arusPahlawan(kanvas, { simpul, ilustrasi, teksIlustrasi = "Ilustrasi. Data belum tersedia." }) {
  const ctx = kanvas.getContext("2d");
  const kurangi = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let W = 0, H = 0, dpr = 1, jalur = [], partikel = [], hidup = true, terlihat = true, tAkhir = 0, idUlang = 0;
  const maks = Math.max(1, ...simpul.map((s) => Math.max(s.masuk, s.keluar)));

  function ukur() {
    const r = kanvas.getBoundingClientRect();
    dpr = Math.min(2, devicePixelRatio || 1);
    W = r.width; H = r.height;
    kanvas.width = Math.round(W * dpr); kanvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = simpul.length;
    const id = { x: W * 0.8, y: H * 0.47 };
    const atas = H * 0.13, bawah = H * (W < 480 ? 0.72 : 0.8);
    ctx.font = "600 12.5px Jakarta, system-ui";
    const lebarLabel = Math.max(0, ...simpul.map((s) => ctx.measureText(s.nama).width));
    const xLuar = Math.min(W * 0.4, Math.max(W * 0.17, lebarLabel + 30));
    jalur = simpul.map((s, i) => {
      const y = n === 1 ? H / 2 : atas + ((bawah - atas) * i) / (n - 1);
      const a = { x: xLuar, y };
      return { s, a, b: id, c1: { x: xLuar + (id.x - xLuar) * 0.45, y }, c2: { x: W * 0.6, y: id.y + (y - id.y) * 0.25 },
        laju: { masuk: 0.25 + 1.6 * Math.sqrt(s.masuk / maks), keluar: 0.25 + 1.6 * Math.sqrt(s.keluar / maks) }, sisa: { masuk: Math.random(), keluar: Math.random() } };
    });
    if (kurangi) { partikel = []; for (const j of jalur) for (let k = 0; k < 4; k++) { partikel.push({ j, arah: "masuk", t: (k + 0.3) / 4 }); partikel.push({ j, arah: "keluar", t: (k + 0.8) / 4 }); } }
  }

  const titik = (j, t, geser) => {
    const u = 1 - t;
    const x = u * u * u * j.a.x + 3 * u * u * t * j.c1.x + 3 * u * t * t * j.c2.x + t * t * t * j.b.x;
    const y = u * u * u * j.a.y + 3 * u * u * t * j.c1.y + 3 * u * t * t * j.c2.y + t * t * t * j.b.y;
    // jalur masuk dan keluar digeser tegak lurus agar terpisah
    const dx = -3 * u * u * j.a.x + 3 * (u * u - 2 * u * t) * j.c1.x + 3 * (2 * u * t - t * t) * j.c2.x + 3 * t * t * j.b.x;
    const dy = -3 * u * u * j.a.y + 3 * (u * u - 2 * u * t) * j.c1.y + 3 * (2 * u * t - t * t) * j.c2.y + 3 * t * t * j.b.y;
    const L = Math.hypot(dx, dy) || 1;
    const g = geser * Math.sin(Math.PI * t);
    return { x: x - (dy / L) * g, y: y + (dx / L) * g };
  };

  function gambar(dt) {
    ctx.clearRect(0, 0, W, H);
    // batas yurisdiksi
    const bx = W * 0.64;
    ctx.save();
    ctx.strokeStyle = "rgba(255,255,255,.22)"; ctx.setLineDash([3, 6]); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(bx, H * 0.06); ctx.lineTo(bx, H * 0.86); ctx.stroke();
    ctx.restore();
    ctx.font = "600 11px Jakarta, system-ui"; ctx.fillStyle = "rgba(185,199,216,.75)"; ctx.textAlign = "center";
    ctx.fillText("Batas negara", bx, H * 0.045);
    // jalur
    for (const j of jalur) {
      ctx.strokeStyle = "rgba(255,255,255,.07)"; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(j.a.x, j.a.y); ctx.bezierCurveTo(j.c1.x, j.c1.y, j.c2.x, j.c2.y, j.b.x, j.b.y); ctx.stroke();
    }
    // partikel
    if (!kurangi) {
      for (const j of jalur) for (const arah of ["masuk", "keluar"]) {
        j.sisa[arah] += dt * j.laju[arah] * 1.15;
        while (j.sisa[arah] >= 1) { j.sisa[arah] -= 1; partikel.push({ j, arah, t: 0, v: 0.16 + Math.random() * 0.08 }); }
      }
      for (const p of partikel) p.t += dt * (p.v || 0.2);
      partikel = partikel.filter((p) => p.t < 1);
    }
    for (const p of partikel) {
      const t = p.arah === "masuk" ? p.t : 1 - p.t;
      const q = titik(p.j, t, p.arah === "masuk" ? -4 : 4);
      const w = p.arah === "masuk" ? BIRU : JINGGA;
      const alfa = Math.min(1, Math.sin(Math.PI * p.t) * 1.6);
      ctx.globalAlpha = alfa * 0.35; ctx.fillStyle = w;
      ctx.beginPath(); ctx.arc(q.x, q.y, 5, 0, 7); ctx.fill();
      ctx.globalAlpha = alfa; ctx.beginPath(); ctx.arc(q.x, q.y, 2.1, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
    const bintang = (x, y, r, warna) => {
      ctx.fillStyle = warna; ctx.beginPath();
      ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x + r * 0.14, y - r * 0.14, x + r, y); ctx.quadraticCurveTo(x + r * 0.14, y + r * 0.14, x, y + r);
      ctx.quadraticCurveTo(x - r * 0.14, y + r * 0.14, x - r, y); ctx.quadraticCurveTo(x - r * 0.14, y - r * 0.14, x, y - r); ctx.fill();
    };
    // simpul luar negeri
    ctx.textAlign = "right"; ctx.textBaseline = "middle";
    for (const j of jalur) {
      bintang(j.a.x, j.a.y, 6.5, "#DCE6F2");
      ctx.font = "600 12.5px Jakarta, system-ui"; ctx.fillStyle = "#DCE6F2";
      ctx.fillText(j.s.nama, j.a.x - 14, j.a.y - 1);
      if (j.s.yurisdiksi) { ctx.font = "500 10.5px Jakarta, system-ui"; ctx.fillStyle = "rgba(143,163,188,.9)"; ctx.fillText(j.s.yurisdiksi, j.a.x - 14, j.a.y + 13); }
    }
    // simpul Indonesia
    const id = jalur[0]?.b || { x: W * 0.8, y: H * 0.47 };
    const g = ctx.createRadialGradient(id.x, id.y, 2, id.x, id.y, 40);
    g.addColorStop(0, "rgba(241,201,107,.32)"); g.addColorStop(1, "rgba(241,201,107,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(id.x, id.y, 40, 0, 7); ctx.fill();
    ctx.strokeStyle = "rgba(241,201,107,.35)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(id.x, id.y, 19, 0, 7); ctx.stroke();
    bintang(id.x, id.y, 13, "#F1C96B");
    ctx.textAlign = "center";
    ctx.fillStyle = "#fff"; ctx.font = "700 13px Jakarta, system-ui"; ctx.fillText("Indonesia", id.x, id.y + 34);
    ctx.font = "500 11px Jakarta, system-ui"; ctx.fillStyle = "rgba(143,163,188,.95)"; ctx.fillText("exchange lokal", id.x, id.y + 50);
    if (ilustrasi) { ctx.textAlign = "left"; ctx.font = "600 11px Jakarta, system-ui"; ctx.fillStyle = "rgba(245,165,36,.95)"; ctx.fillText(teksIlustrasi, 16, 20); }
  }

  function putar(t) {
    if (!hidup) return;
    const dt = tAkhir ? Math.min(0.05, (t - tAkhir) / 1000) : 0;
    tAkhir = t;
    if (terlihat && !document.hidden) gambar(dt); else tAkhir = 0;
    idUlang = requestAnimationFrame(putar);
  }

  ukur();
  if (kurangi) { gambar(0); } else idUlang = requestAnimationFrame(putar);
  document.fonts?.ready.then(() => { ukur(); if (kurangi) gambar(0); });
  const ro = new ResizeObserver(() => { ukur(); if (kurangi) gambar(0); });
  ro.observe(kanvas);
  if ("IntersectionObserver" in window) new IntersectionObserver((e) => (terlihat = e[0].isIntersecting)).observe(kanvas);
  return { henti() { hidup = false; cancelAnimationFrame(idUlang); ro.disconnect(); } };
}
