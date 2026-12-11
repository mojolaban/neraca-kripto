// Panel pengunjung situs di halaman Tindak lanjut: tren harian, pola jam, halaman, sumber rujukan, negara, dan perangkat.
// Membaca data/pengunjung.json yang disusun workflow dari GoatCounter; selama layanan belum aktif, panel memakai data contoh sintetis.
import { el, svg, bilangan, persen } from "./umum.js";
import { pasangSegmen } from "./antarmuka.js";
import { deret, ringkas, polaJam, porsi, contoh, namaUkuran } from "../inti/pengunjung.js";

const HARI = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];
const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const tglPendek = (t) => { const [, m, d] = t.split("-"); return `${+d} ${BULAN[+m - 1]}`; };
const tglHari = (t) => `${HARI[(new Date(`${t}T00:00:00Z`).getUTCDay() + 6) % 7]}, ${tglPendek(t)} ${t.slice(0, 4)}`;
let wilayah;
try { wilayah = new Intl.DisplayNames(["id"], { type: "region" }); } catch { wilayah = null; }
const namaNegara = (x) => (wilayah && /^[A-Z]{2}$/.test(x.id || "") ? wilayah.of(x.id) : x.nama);
const NAMA_RINCI = {
  toprefs: ["Sumber kunjungan", (x) => (x.nama === "" || x.nama === "(no referrer)" ? "(langsung atau tidak diketahui)" : x.nama)],
  locations: ["Negara", namaNegara],
  languages: ["Bahasa browser", (x) => x.nama],
  sizes: ["Jenis perangkat", (x) => namaUkuran(x.nama)],
  browsers: ["Browser", (x) => x.nama],
  systems: ["Sistem operasi", (x) => x.nama],
};

export async function gambarPengunjung(wadah, konf) {
  let S = null;
  try { const r = await fetch("data/pengunjung.json", { cache: "no-cache" }); if (r.ok) S = await r.json(); } catch { /* belum ada */ }
  const nyata = !!S?.harian?.length;
  if (!nyata) S = contoh();
  const K = { hari: 30, path: null };
  const maksHari = S.harian.length;

  const status = el("div", { class: `pg-status ${nyata ? "aktif" : "contoh"}` },
    el("span", { class: "pg-titik" }),
    nyata ? el("span", {}, el("b", {}, "Aktif. "), `Rekap GoatCounter, diperbarui ${new Date(S.dibuat).toLocaleString("id-ID", { dateStyle: "long", timeStyle: "short" })}.`)
      : el("span", {}, el("b", {}, "Data contoh. "), "Penghitung belum aktif, jadi angka di bawah ini sintetis dan hanya memperlihatkan tampilannya."));
  const seg = el("div", { class: "segmen", role: "group", "aria-label": "Rentang waktu" },
    ...[7, 30, 90, maksHari].filter((v, i, a) => v <= maksHari && a.indexOf(v) === i).map((v) => el("button", { type: "button", "data-h": v, "aria-pressed": String(v === K.hari) }, v === maksHari && v > 90 ? `${v} hari` : `${v} hari`)));
  const pilihHal = el("select", { "aria-label": "Saring menurut halaman", class: "pg-pilih" }, el("option", { value: "" }, "Semua halaman"),
    ...S.halaman.map((h) => el("option", { value: h.path }, `${h.judul || h.path} (${h.path})`)));
  const kpi = el("div", { class: "pg-kpi" });
  const tren = el("div", { class: "pg-tren" }), tip = el("div", { class: "pg-tip", hidden: true });
  const jam = el("div", { class: "pg-jam" });
  const tabelHal = el("div", { class: "pg-hal" });
  const rinci = el("div", { class: "pg-rinci" });
  const unduh = el("button", { type: "button", class: "tombol kedua kecil", onclick: () => csv() }, "Unduh CSV harian");

  wadah.replaceChildren(
    status,
    el("div", { class: "pg-kendali" }, seg, pilihHal, unduh),
    kpi,
    el("div", { class: "panel isi pg-panel" }, el("h3", { class: "tl-sub" }, "Kunjungan per hari"), el("p", { class: "bantu" }, "Batang menunjukkan kunjungan harian, garis menunjukkan rata-rata tujuh hari. Latar abu-abu menandai Sabtu dan Minggu. Arahkan kursor ke batang untuk melihat angkanya."), el("div", { class: "pg-tren-wadah" }, tren, tip)),
    el("div", { class: "pg-dua" },
      el("div", { class: "panel isi pg-panel" }, el("h3", { class: "tl-sub" }, "Kapan pengunjung datang"), el("p", { class: "bantu" }, `Jumlah kunjungan menurut hari dan jam (${konf?.zona_waktu === "Asia/Jakarta" ? "WIB" : "zona waktu situs di GoatCounter"}). Makin gelap kotaknya, makin ramai.`), jam),
      el("div", { class: "panel isi pg-panel" }, el("h3", { class: "tl-sub" }, "Halaman yang dibuka"), el("p", { class: "bantu" }, "Klik nama halaman untuk menyaring grafik dan angka di atas."), tabelHal)),
    el("div", { class: "panel isi pg-panel" }, el("h3", { class: "tl-sub" }, `Asal dan perangkat pengunjung, ${S.harian.length} hari terakhir`), el("p", { class: "bantu" }, "Rincian ini dihitung GoatCounter untuk seluruh rentang data dan tidak ikut berubah saat rentang waktu atau halaman dipilih."), rinci),
    el("p", { class: "bantu pg-privasi" }, "GoatCounter tidak memakai cookie dan tidak menyimpan alamat IP. Yang terbit hanya jumlah agregat. Kunjungan dari browser yang sudah membuka halaman ini tidak dihitung, supaya angka tidak tercampur kunjungan pengelola."),
    nyata ? null : langkahAktif(konf));

  pasangSegmen(seg, (b) => { K.hari = +b.dataset.h; gambar(); });
  pilihHal.addEventListener("change", () => { K.path = pilihHal.value || null; gambar(); });

  function gambar() {
    gambarKpi(); gambarTren(); gambarJam(); gambarHal();
  }

  function gambarKpi() {
    const r = ringkas(S, K.hari, K.path);
    const hal = halamanRentang();
    const top = hal[0];
    const ubah = r.ubah == null ? "belum ada pembanding" : `${r.ubah >= 0 ? "naik" : "turun"} ${persen(Math.abs(r.ubah), 0)} dari ${K.hari} hari sebelumnya`;
    kpi.replaceChildren(
      kartu("Kunjungan", bilangan(r.total), ubah, r.ubah == null ? null : r.ubah >= 0 ? "naik" : "turun"),
      kartu("Rata-rata per hari", bilangan(Math.round(r.rata * 10) / 10), `${r.aktif} dari ${r.hari} hari ada kunjungan`),
      kartu("Hari teramai", r.puncak?.n ? bilangan(r.puncak.n) : "–", r.puncak?.n ? tglHari(r.puncak.t) : "belum ada kunjungan"),
      K.path ? kartu("Porsi halaman ini", persen(r.total / Math.max(1, ringkas(S, K.hari).total), 1), "dari seluruh kunjungan pada rentang yang sama")
        : kartu("Halaman teratas", top ? (top.judul || top.path) : "–", top ? `${persen(top.n / Math.max(1, hal.reduce((a, x) => a + x.n, 0)), 0)} dari kunjungan halaman` : ""));
  }

  function kartu(judul, nilai, ket, arah) {
    return el("article", {}, el("span", {}, judul), el("b", {}, nilai), el("small", { class: arah ? `pg-${arah}` : null }, ket));
  }

  function gambarTren() {
    const d = deret(S, K.hari, K.path);
    const W = Math.max(300, Math.round(tren.clientWidth || 920)), H = Math.round(Math.max(200, Math.min(260, W * 0.36))), ki = 40, ka = 10, at = 12, ba = 28;
    const maks = Math.max(4, ...d.map((x) => x.n));
    const lebar = (W - ki - ka) / d.length;
    const y = (v) => at + (H - at - ba) * (1 - v / maks);
    const rata = d.map((_, i) => { const a = d.slice(Math.max(0, i - 6), i + 1); return a.reduce((s, x) => s + x.n, 0) / a.length; });
    const g = svg("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": `Kunjungan harian ${K.hari} hari terakhir` });
    const langkah = Math.pow(10, Math.floor(Math.log10(maks))) * (maks / Math.pow(10, Math.floor(Math.log10(maks))) > 5 ? 2 : 1);
    for (let v = 0; v <= maks; v += langkah) g.append(svg("line", { x1: ki, x2: W - ka, y1: y(v), y2: y(v), class: "pg-kisi" }), svg("text", { x: ki - 6, y: y(v) + 4, class: "pg-sumbu", "text-anchor": "end" }, bilangan(v)));
    d.forEach((x, i) => {
      const hari = new Date(`${x.t}T00:00:00Z`).getUTCDay();
      if (hari === 0 || hari === 6) g.append(svg("rect", { x: ki + i * lebar, y: at, width: lebar, height: H - at - ba, class: "pg-akhir" }));
    });
    d.forEach((x, i) => {
      const b = svg("rect", { x: ki + i * lebar + lebar * 0.12, y: y(x.n), width: Math.max(1, lebar * 0.76), height: Math.max(0, H - ba - y(x.n)), rx: Math.min(3, lebar / 4), class: "pg-batang", tabindex: d.length <= 31 ? "0" : null, "aria-label": `${tglHari(x.t)}: ${x.n} kunjungan` });
      const tampil = () => { tip.hidden = false; tip.replaceChildren(el("b", {}, tglHari(x.t)), el("span", {}, `${bilangan(x.n)} kunjungan`), el("small", {}, `rata-rata 7 hari: ${bilangan(Math.round(rata[i] * 10) / 10)}`)); const p = (ki + (i + 0.5) * lebar) / W; tip.style.left = `${Math.min(82, Math.max(4, p * 100))}%`; b.classList.add("sorot"); };
      b.addEventListener("pointerenter", tampil); b.addEventListener("focus", tampil);
      b.addEventListener("pointerleave", () => { tip.hidden = true; b.classList.remove("sorot"); }); b.addEventListener("blur", () => { tip.hidden = true; b.classList.remove("sorot"); });
      g.append(b);
      const label = i % Math.max(1, Math.ceil(d.length / Math.max(3, Math.floor(W / 80)))) === 0;
      if (label) g.append(svg("text", { x: ki + (i + 0.5) * lebar, y: H - 9, class: "pg-sumbu", "text-anchor": "middle" }, tglPendek(x.t)));
    });
    g.append(svg("polyline", { points: rata.map((v, i) => `${ki + (i + 0.5) * lebar},${y(v)}`).join(" "), class: "pg-rata" }));
    tren.replaceChildren(g);
  }

  function gambarJam() {
    const m = polaJam(S, K.hari), maks = Math.max(1, ...m.flat());
    const kisi = el("div", { class: "pg-jam-kisi", role: "table", "aria-label": "Kunjungan menurut hari dan jam" });
    kisi.append(el("span", {}), ...Array.from({ length: 24 }, (_, j) => el("span", { class: "pg-jam-j" }, j % 3 === 0 ? String(j).padStart(2, "0") : "")));
    m.forEach((baris, i) => {
      kisi.append(el("span", { class: "pg-jam-h" }, HARI[i].slice(0, 3)));
      baris.forEach((v, j) => kisi.append(el("span", { class: "pg-sel", style: `--a:${v ? 0.12 + 0.88 * (v / maks) : 0}`, title: `${HARI[i]}, ${String(j).padStart(2, "0")}.00–${String(j).padStart(2, "0")}.59: ${bilangan(v)} kunjungan` })));
    });
    const jumlahJam = Array.from({ length: 24 }, (_, j) => m.reduce((a, b) => a + b[j], 0));
    const jamRamai = jumlahJam.indexOf(Math.max(...jumlahJam));
    const jumlahHari = m.map((b) => b.reduce((a, c) => a + c, 0));
    const hariRamai = jumlahHari.indexOf(Math.max(...jumlahHari));
    jam.replaceChildren(kisi, el("p", { class: "pg-catatan" }, Math.max(...jumlahJam) ? `Paling ramai pada ${HARI[hariRamai]} dan sekitar pukul ${String(jamRamai).padStart(2, "0")}.00. Pola ini dihitung dari seluruh halaman, tanpa saringan halaman.` : "Belum ada kunjungan pada rentang ini."));
  }

  function halamanRentang() {
    const hariList = S.harian.slice(-K.hari).map((x) => x.t);
    return S.halaman.map((h) => ({ ...h, n: hariList.reduce((a, t) => a + (h.harian[t] || 0), 0) })).filter((h) => h.n > 0).sort((a, b) => b.n - a.n);
  }

  function gambarHal() {
    const hal = halamanRentang(), tot = hal.reduce((a, x) => a + x.n, 0) || 1, maks = hal[0]?.n || 1;
    tabelHal.replaceChildren(hal.length ? el("ol", { class: "pg-daftar" }, ...hal.slice(0, 12).map((h) => el("li", { class: K.path === h.path ? "pilih" : null },
      el("button", { type: "button", onclick: () => { K.path = K.path === h.path ? null : h.path; pilihHal.value = K.path || ""; gambar(); } }, el("span", { class: "pg-nama" }, h.judul || h.path, el("small", {}, h.path))),
      el("span", { class: "pg-bt" }, el("i", { style: `width:${(h.n / maks) * 100}%` })),
      el("b", {}, bilangan(h.n), el("small", {}, ` ${persen(h.n / tot, 0)}`))))) : el("p", { class: "bantu" }, "Belum ada kunjungan pada rentang ini."));
  }

  function gambarRinci() {
    rinci.replaceChildren(...Object.entries(NAMA_RINCI).map(([k, [judul, nama]]) => {
      const p = porsi(S.rincian?.[k] || [], 7);
      return el("section", { class: "pg-kotak" }, el("h4", {}, judul),
        p.length ? el("ol", { class: "pg-daftar ringkas" }, ...p.map((x) => el("li", {}, el("span", { class: "pg-nama" }, x.nama === "Lainnya" && x.id == null ? "Lainnya" : nama(x)), el("span", { class: "pg-bt" }, el("i", { style: `width:${x.p * 100}%` })), el("b", {}, persen(x.p, 0)))))
          : el("p", { class: "bantu" }, "Belum ada data."));
    }));
  }

  function csv() {
    const baris = [["tanggal", "kunjungan", ...S.halaman.map((h) => h.path)]];
    for (const x of S.harian) baris.push([x.t, x.n, ...S.halaman.map((h) => h.harian[x.t] || 0)]);
    const a = el("a", { href: URL.createObjectURL(new Blob([baris.map((b) => b.join(",")).join("\n")], { type: "text/csv" })), download: `pengunjung-rasi-${S.sampai}${nyata ? "" : "-contoh"}.csv` });
    document.body.append(a); a.click(); a.remove();
  }

  gambar(); gambarRinci();
  let lebarLalu = tren.clientWidth, tunda;
  addEventListener("resize", () => { clearTimeout(tunda); tunda = setTimeout(() => { if (Math.abs(tren.clientWidth - lebarLalu) > 20) { lebarLalu = tren.clientWidth; gambarTren(); } }, 200); });
}

function langkahAktif(konf) {
  return el("details", { class: "tl-lipat pg-aktifkan" }, el("summary", {}, el("b", {}, "Cara mengaktifkan penghitung"), el("span", {}, "Empat langkah, sekitar sepuluh menit")),
    el("div", { class: "tl-isi-lipat" }, el("ol", {},
      el("li", {}, "Buat akun gratis di ", el("a", { href: "https://www.goatcounter.com/signup", rel: "noopener" }, "goatcounter.com"), " dan pilih kode situs, misalnya ", el("code", {}, "rasi"), ". Di pengaturan situs, setel zona waktu ke Asia/Jakarta."),
      el("li", {}, "Isi kode itu pada kolom ", el("code", {}, "kode"), " di ", el("a", { href: "data/konfigurasi/pengunjung.json" }, "pengunjung.json"), ". Sejak saat itu setiap halaman memuat skrip penghitung GoatCounter."),
      el("li", {}, "Buat API key di menu akun GoatCounter dengan izin membaca statistik, lalu simpan sebagai secret ", el("code", {}, "GOATCOUNTER_API_KEY"), " di Settings, Secrets and variables, Actions."),
      el("li", {}, "Jalankan workflow ", el("b", {}, "Perbarui rekap pengunjung"), " dari tab Actions. Selanjutnya rekap diperbarui otomatis setiap enam jam.")),
      el("p", { class: "bantu" }, `Layanan: ${konf?.layanan || "GoatCounter"}. Kunci API tidak pernah disimpan di repositori atau di halaman ini.`)));
}
