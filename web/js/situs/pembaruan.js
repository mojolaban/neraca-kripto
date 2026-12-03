// Panel Status pembaruan: membaca pembaruan.json dan tanggal di setiap berkas yang terbit.
import { el, ambilJson } from "./umum.js";
import { ambilJalur, nilaiSegar, jadwalBerikut } from "../inti/segar.js";

const CARA = { otomatis: "Otomatis", semi: "Dengan persetujuan", manual: "Manual" };
const LABEL = { segar: "Terkini", "perlu-cek": "Perlu dicek", lama: "Perlu diperbarui", "tak-ada": "Belum ada data" };
const tgl = (d) => new Date(d).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
const umurTeks = (h) => (h < 1 ? "hari ini" : h < 2 ? "kemarin" : `${Math.round(h)} hari lalu`);

export async function gambarPembaruan(tabel, ket) {
  let P;
  try { P = await ambilJson("data/konfigurasi/pembaruan.json"); }
  catch { tabel.replaceChildren(el("tbody", {}, el("tr", {}, el("td", { class: "kosong-tabel" }, "Daftar sumber gagal dimuat.")))); return; }
  const cache = new Map();
  const baca = (b) => cache.get(b) || cache.set(b, ambilJson(b).catch(() => null)).get(b);
  const kini = new Date();
  const baris = await Promise.all(P.sumber.map(async (s) => {
    const isi = s.berkas ? await baca(s.berkas) : null;
    const n = s.berkas ? nilaiSegar(isi ? ambilJalur(isi, s.jalur) : null, s.batas_hari, kini) : null;
    const berikut = s.cron ? jadwalBerikut(s.cron, kini) : null;
    return { s, n, berikut };
  }));
  tabel.replaceChildren(
    el("thead", {}, el("tr", {}, el("th", {}, "Sumber"), el("th", {}, "Cara"), el("th", {}, "Jadwal"), el("th", {}, "Data terakhir"), el("th", {}, "Status"))),
    el("tbody", {}, baris.map(({ s, n, berikut }) => el("tr", {},
      el("td", { class: "nama" }, s.nama, el("small", { class: "sub-sel" }, s.rincian || "")),
      el("td", {}, el("span", { class: "lencana-cara", "data-c": s.cara }, CARA[s.cara] || s.cara)),
      el("td", {}, s.jadwal, berikut ? el("small", { class: "sub-sel" }, `Berikutnya ${berikut.toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" })} WIB`) : null),
      el("td", {}, n?.tanggal ? el("span", {}, tgl(n.tanggal), el("small", { class: "sub-sel" }, umurTeks(n.umur))) : s.berkas ? "–" : "Mengikuti usulan"),
      el("td", {}, n ? el("span", { class: "lencana-segar", "data-s": n.status }, LABEL[n.status]) : el("span", { class: "lencana-segar", "data-s": "segar" }, "Aktif"))))));
  const perlu = baris.filter((b) => b.n && b.n.status !== "segar" && b.n.status !== "tak-ada").length;
  ket.textContent = perlu
    ? `${perlu} sumber sudah melewati batas umurnya. Pemantau mingguan akan mengingatkan pengelola lewat issue GitHub.`
    : "Semua sumber masih dalam batas umurnya.";
}
