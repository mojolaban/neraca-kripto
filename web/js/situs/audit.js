// Halaman Audit pembaruan data: membaca data/audit.json yang ditulis scripts/audit.mjs.
import { pasang, ikon } from "./antarmuka.js";
import { el, bilangan, persen, ambilJson } from "./umum.js";

const $ = (id) => document.getElementById(id);
const waktu = (iso) => (iso ? new Date(iso).toLocaleString("id-ID", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" }) + " WIB" : "–");
const tglPendek = (iso) => new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short", timeZone: "Asia/Jakarta" });
const durasi = (d) => (d == null ? "–" : d < 90 ? `${d} detik` : d < 5400 ? `${Math.round(d / 60)} menit` : `${(d / 3600).toLocaleString("id-ID", { maximumFractionDigits: 1 })} jam`);
const STATUS = {
  berhasil: ["Berhasil", "centang"], sebagian: ["Sebagian", "peringatan"], gagal: ["Gagal", "tutup"], dilewati: ["Dilewati", "panah"], "tidak diketahui": ["Tidak diketahui", "info"],
  lengkap: ["Lengkap", "centang"], kosong: ["Tidak ada alamat", "info"],
};
const TINGKAT = { tinggi: "Dampak tinggi", sedang: "Dampak sedang", rendah: "Dampak rendah" };
const NAMA_SUMBER = {
  "eth-labels": "eth-labels (dawsbot, GitHub)", "etherscan-labels": "etherscan-labels (brianleect, GitHub)", "binance-por": "Proof of Reserves Binance",
  manual: "Label manual dengan bukti (alamat-manual.csv)", turunan: "Heuristik on-chain situs ini", ofac: "Daftar sanksi OFAC", darklist: "Darklist MyEtherWallet",
};

function lencana(status) {
  const [teks, ik] = STATUS[status] || [status, "info"];
  return el("span", { class: "lencana-audit", "data-s": status }, ikon(ik, 14), teks);
}

function bagian(id, judul, ket, ...isi) {
  return el("section", { class: "bagian", "aria-labelledby": id }, el("div", { class: "kepala-bagian" }, el("div", {}, el("h2", { id }, judul), ket ? el("p", {}, ket) : null)), ...isi);
}

function tampil(a) {
  $("meta-audit").replaceChildren(
    el("span", { "data-ikon": "jam" }, `Jalan terakhir: ${waktu(a.dibuat)}`),
    a.jalan?.url ? el("a", { href: a.jalan.url, rel: "noopener", "data-ikon": "github" }, "Log jalan di GitHub Actions") : el("span", { "data-ikon": "info" }, `Pemicu: ${a.jalan?.pemicu || "-"}`));
  $("meta-audit").querySelectorAll("[data-ikon]").forEach((x) => x.prepend(ikon(x.dataset.ikon, 16)));

  const kepala = el("div", { class: "audit-kepala", "data-s": a.status },
    el("div", { class: "audit-status" }, lencana(a.status), el("b", {}, a.judul)),
    el("dl", { class: "audit-angka" },
      el("div", {}, el("dt", {}, "Tahap selesai"), el("dd", {}, `${a.tahap.filter((t) => t.status === "berhasil").length} dari ${a.tahap.length}`)),
      el("div", {}, el("dt", {}, "Panggilan API"), el("dd", {}, bilangan(a.penyedia.reduce((s, p) => s + p.panggilan, 0)))),
      el("div", {}, el("dt", {}, "Panggilan gagal"), el("dd", {}, bilangan(a.penyedia.reduce((s, p) => s + p.gagal, 0)))),
      el("div", {}, el("dt", {}, "Catatan untuk pembaca"), el("dd", {}, bilangan(a.implikasi.length)))));

  const tahap = el("ol", { class: "alur-audit" }, ...a.tahap.map((t) => el("li", { "data-s": t.status },
    el("div", { class: "aa-kepala" }, el("b", {}, t.nama), lencana(t.status), el("small", {}, durasi(t.durasi_detik))),
    el("p", { class: "aa-peran" }, t.peran),
    t.ringkas ? el("p", { class: "aa-ringkas" }, t.ringkas) : null,
    t.peringatan?.length ? el("details", { class: "aa-log" }, el("summary", {}, `${t.peringatan.length} pesan dari log`), el("ul", {}, ...t.peringatan.map((p) => el("li", {}, p)))) : null)));

  const implikasi = a.implikasi.length
    ? el("ul", { class: "implikasi" }, ...a.implikasi.map((i) => el("li", { "data-t": i.tingkat },
      el("span", { class: "tingkat-imp" }, TINGKAT[i.tingkat]),
      el("b", {}, i.apa),
      el("dl", {}, el("div", {}, el("dt", {}, "Dampak pada angka"), el("dd", {}, i.dampak)), el("div", {}, el("dt", {}, "Tindak lanjut"), el("dd", {}, i.tindak))))))
    : el("p", { class: "bantu" }, "Tidak ada catatan. Semua tahap selesai dan tidak ada penyedia yang menolak permintaan.");

  const maksKuota = (p) => (p.batas_harian && p.kuota_hari_ini != null ? el("div", { class: "batang-kuota", title: `${bilangan(p.kuota_hari_ini)} dari ${bilangan(p.batas_harian)} panggilan hari ini (UTC)` },
    el("i", { style: `--p:${Math.min(100, (p.kuota_hari_ini / p.batas_harian) * 100)}%` }), el("span", {}, `${bilangan(p.kuota_hari_ini)} / ${bilangan(p.batas_harian)}`)) : "–");
  const penyedia = el("div", { class: "panel gulir" }, el("table", { class: "data" },
    el("thead", {}, el("tr", {}, el("th", {}, "Penyedia"), el("th", {}, "Data untuk"), el("th", { class: "ka" }, "Panggilan"), el("th", { class: "ka" }, "Berhasil"), el("th", { class: "ka" }, "Gagal"), el("th", { class: "ka" }, "Diulang"), el("th", {}, "Kuota harian terpakai"))),
    el("tbody", {}, ...a.penyedia.map((p) => el("tr", {},
      el("td", {}, el("b", {}, p.nama), p.diblokir ? el("small", { class: "tanda-blokir" }, "menolak berturut-turut") : null),
      el("td", {}, p.rantai.length ? p.rantai.join(", ") : "Harga dan kurs"),
      el("td", { class: "ka" }, bilangan(p.panggilan)),
      el("td", { class: "ka" }, bilangan(p.berhasil)),
      el("td", { class: "ka", "data-gagal": p.gagal > 0 ? "ya" : null }, bilangan(p.gagal), p.panggilan ? el("small", {}, ` ${persen(p.gagal / p.panggilan, 1)}`) : null),
      el("td", { class: "ka" }, bilangan(p.ulang)),
      el("td", {}, maksKuota(p)))))));

  const barisSumber = (s) => el("tr", {}, el("td", {}, NAMA_SUMBER[s.id] || s.id), el("td", { class: "ka" }, s.jumlah != null ? bilangan(s.jumlah) : "–"), el("td", {}, s.status === "berhasil" || s.status === "kosong" ? lencana(s.status) : el("span", { class: s.status.startsWith("gagal") ? "teks-galat" : "teks-redup" }, s.status)));
  // sumber yang gagal selalu tampil; sisanya 10 terbesar, lalu tombol untuk membuka semuanya
  const SL = a.sumber_label || [];
  const utama = [...SL.filter((s) => s.status.startsWith("gagal")), ...SL.filter((s) => s.jumlah > 0).slice(0, 10)];
  const sisa = SL.filter((s) => !utama.includes(s));
  const tbody = el("tbody", {}, ...utama.map(barisSumber));
  const buka = sisa.length ? el("button", { type: "button", class: "tombol kedua kecil", onclick: (e) => { tbody.append(...sisa.map(barisSumber)); e.currentTarget.remove(); } }, `Tampilkan ${sisa.length} sumber lainnya`) : null;
  const sumberLabel = SL.length ? el("div", {}, el("p", { class: "bantu" }, `${SL.length} sumber, ${bilangan(SL.reduce((x, s) => x + (s.jumlah || 0), 0))} alamat sebelum duplikat digabung.`),
    el("div", { class: "panel gulir" }, el("table", { class: "data" }, el("thead", {}, el("tr", {}, el("th", {}, "Sumber label"), el("th", { class: "ka" }, "Alamat"), el("th", {}, "Status"))), tbody)), buka) : null;

  const dompet = a.cakupan?.dompet?.length ? el("ul", { class: "cakupan-dompet" }, ...a.cakupan.dompet.map((d) => el("li", {},
    el("b", {}, d.nama), el("span", {}, `${d.selesai} dari ${d.alamat} wallet lengkap${d.galat ? `, ${d.galat} galat` : ""}`),
    el("div", { class: "batang-cakupan", role: "img", "aria-label": `${persen(d.selesai / d.alamat)} wallet ${d.nama} riwayatnya lengkap` }, el("i", { style: `--p:${(d.selesai / Math.max(1, d.alamat)) * 100}%` })),
    el("small", {}, `${bilangan(d.transfer)} transfer`)))) : null;

  const segar = el("div", { class: "panel gulir" }, el("table", { class: "data" },
    el("thead", {}, el("tr", {}, el("th", {}, "Isi"), el("th", {}, "Berkas"), el("th", {}, "Diperbarui"), el("th", { class: "ka" }, "Umur"), el("th", {}, "Catatan"))),
    el("tbody", {}, ...a.kesegaran.map((k) => el("tr", { "data-basi": k.umur_hari > 3 ? "ya" : null },
      el("td", {}, k.isi), el("td", {}, el("a", { href: `data/${k.berkas}` }, el("code", {}, k.berkas))),
      el("td", {}, /^\d{4}-\d{2}-\d{2}$/.test(k.terakhir) ? new Date(k.terakhir).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }) : waktu(k.terakhir)),
      el("td", { class: "ka" }, `${k.umur_hari.toLocaleString("id-ID")} hari`), el("td", {}, k.catatan || ""))))));

  const riwayat = el("div", { class: "riwayat-audit" },
    el("ol", { "aria-label": "Status setiap jalan, dari yang terlama" }, ...a.riwayat.map((r) => el("li", { "data-s": r.status, title: `${waktu(r.tanggal)}: ${STATUS[r.status]?.[0] || r.status}${r.transfer_baru != null ? `, ${bilangan(r.transfer_baru)} transfer baru` : ""}${r.gagal_panggilan ? `, ${bilangan(r.gagal_panggilan)} panggilan gagal` : ""}` },
      el("span", { class: "sr" }, `${tglPendek(r.tanggal)} ${r.status}`)))),
    el("div", { class: "legenda-riwayat" }, ...["lengkap", "sebagian", "gagal"].map((s) => el("span", { "data-s": s }, el("i"), STATUS[s][0]))));

  $("isi-audit").replaceChildren(
    bagian("j-hasil", "Hasil jalan terakhir", "Urutan tahap sama dengan urutan workflow harian. Tahap yang gagal tidak menghentikan tahap berikutnya; tahap itu memakai data terakhir yang tersedia.", kepala, tahap),
    bagian("j-implikasi", "Artinya bagi angka di situs", "Setiap catatan menjelaskan apa yang terjadi, bagian estimasi mana yang terpengaruh, dan apa yang dilakukan pipeline pada jalan berikutnya.", implikasi),
    bagian("j-penyedia", "Penyedia data", "Jumlah panggilan ke setiap API pada jalan ini. Panggilan yang ditolak sementara (batas laju atau gangguan server) diulang dengan jeda; yang tetap gagal dihitung sebagai gagal. Kuota harian dihitung per hari UTC untuk semua jalan.", penyedia),
    bagian("j-sumber", "Asal label dan cakupan wallet", "Label alamat layanan menentukan transfer mana yang dihitung lintas negara. Cakupan menunjukkan berapa wallet exchange lokal yang riwayatnya sudah ditarik sampai transfer pertamanya.", sumberLabel, dompet ? el("h3", { class: "judul-kecil" }, "Cakupan wallet exchange lokal") : null, dompet),
    bagian("j-segar", "Kesegaran berkas", "Berkas yang lebih dari tiga hari tidak diperbarui ditandai.", segar),
    bagian("j-riwayat", `Riwayat ${a.riwayat.length} jalan`, "Setiap kotak adalah satu jalan, dari yang terlama di kiri. Arahkan kursor untuk melihat rinciannya.", riwayat),
  );
}

pasang({ halaman: "audit" });
ambilJson("data/audit.json").then(tampil).catch(() => {
  $("isi-audit").replaceChildren(el("section", { class: "bagian" }, el("div", { class: "panel isi" },
    el("h3", {}, "Audit belum tersedia"),
    el("p", {}, "Audit pertama ditulis oleh jalan pembaruan data berikutnya. Jalan terjadwal dimulai setiap hari pukul 02.17 dan 14.17 WIB."),
    el("p", {}, el("a", { href: "metodologi.html#pembaruan" }, "Baca jadwal dan urutan pembaruan")))));
});
