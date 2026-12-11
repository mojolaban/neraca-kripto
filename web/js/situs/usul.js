// Formulir usulan label wallet. Dibuka dari tombol mana pun yang memiliki atribut data-usul-label
// atau dari tautan #usul-label. Situs ini statis, sehingga usulan dikirim sebagai issue GitHub yang
// sudah terisi, disalin sebagai baris CSV, atau diunduh. Tidak ada data yang dikirim ke server situs.
import { el, ambilJson } from "./umum.js";
import { ikon, salin, roti, REPO } from "./antarmuka.js";
import { validasi, barisCsv, KEPALA_CSV } from "../inti/usulan.js";

const RANTAI = [
  { id: "ethereum", nama: "Ethereum", pola: /^0x[0-9a-fA-F]{40}$/, contoh: "0x…" },
  { id: "tron", nama: "TRON", pola: /^T[1-9A-HJ-NP-Za-km-z]{33}$/, contoh: "T…" },
  { id: "bitcoin", nama: "Bitcoin", pola: /^(bc1[02-9ac-hj-np-z]{11,71}|[13][1-9A-HJ-NP-Za-km-z]{25,34})$/, contoh: "bc1… / 1… / 3…" },
  { id: "polygon", nama: "Polygon", pola: /^0x[0-9a-fA-F]{40}$/, contoh: "0x…" },
  { id: "arbitrum", nama: "Arbitrum", pola: /^0x[0-9a-fA-F]{40}$/, contoh: "0x…" },
  { id: "base", nama: "Base", pola: /^0x[0-9a-fA-F]{40}$/, contoh: "0x…" },
  { id: "optimism", nama: "OP Mainnet", pola: /^0x[0-9a-fA-F]{40}$/, contoh: "0x…" },
  { id: "evm", nama: "EVM lain", pola: /^0x[0-9a-fA-F]{40}$/, contoh: "0x… (BNB Chain dan lain-lain)" },
];
const PERAN = [
  ["hot", "Hot wallet", "Wallet harian untuk melayani setoran dan penarikan"],
  ["cold", "Cold wallet", "Wallet simpanan cadangan"],
  ["setoran", "Deposit address layanan", "Alamat setoran khusus untuk satu nasabah"],
  ["por", "Wallet Proof of Reserves", "Ada dalam daftar Proof of Reserves resmi"],
  ["lain", "Lainnya", "Lainnya (jelaskan di catatan)"],
];
const DASAR = [
  { id: "por", nama: "Daftar Proof of Reserves resmi", ket: "Alamatnya ada di halaman PoR exchange atau di situs agregator yang mengutipnya.", yakin: "tinggi", bukti: "url" },
  { id: "resmi", nama: "Pengumuman resmi layanan", ket: "Alamat ini disebut di situs, blog, atau akun media sosial resmi layanan.", yakin: "tinggi", bukti: "url" },
  { id: "uji", nama: "Transaksi uji sendiri", ket: "Pengusul pernah menyetor ke atau menarik dari layanan ini dan melihat alamatnya sendiri.", yakin: "sedang", bukti: "tx" },
  { id: "explorer", nama: "Label explorer publik", ket: "Etherscan, Tronscan, atau explorer lain sudah melabeli alamat ini dengan nama layanannya.", yakin: "sedang", bukti: "url" },
  { id: "lain", nama: "Sumber lain", ket: "Tulis sumbernya di catatan supaya bisa diperiksa pengelola.", yakin: "rendah", bukti: "url" },
];
const NAMA_YAKIN = { tinggi: "Keyakinan tinggi", sedang: "Keyakinan sedang", rendah: "Keyakinan rendah" };

let dialog = null, registri = null, ENT = [];
const S = { langkah: 1, rantai: "ethereum", alamat: "", entitas: "", entitasLain: "", peran: "hot", dasar: "", bukti: "", catatan: "", setuju: false };

const $d = (s) => dialog.querySelector(s);
const hariIni = () => new Date().toISOString().slice(0, 10);
const kenali = (a) => {
  if (/^0x[0-9a-fA-F]{40}$/.test(a)) return null; // EVM: biarkan pilihan pengguna
  if (/^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(a)) return "tron";
  if (/^(bc1|[13])/.test(a)) return "bitcoin";
  return null;
};
const rantaiAktif = () => RANTAI.find((r) => r.id === S.rantai);
const alamatSah = () => rantaiAktif().pola.test(S.alamat);
const dasarAktif = () => DASAR.find((d) => d.id === S.dasar);
const namaEntitas = () => (S.entitas === "__lain" ? S.entitasLain.trim() : ENT.find((e) => e.id === S.entitas)?.nama || S.entitas);
const buktiSah = () => {
  const d = dasarAktif();
  if (!d) return false;
  if (d.bukti === "tx") return /^(0x)?[0-9a-fA-F]{64}$/.test(S.bukti.trim());
  try { const u = new URL(S.bukti.trim()); return u.protocol === "https:" || u.protocol === "http:"; } catch { return false; }
};
const sahLangkah = (n) => (n === 1 ? alamatSah() : n === 2 ? !!namaEntitas() && !!S.dasar && buktiSah() && S.setuju : true);

function baris() {
  const h = validasi({ rantai: S.rantai, alamat: S.alamat, entitas: S.entitas, peran: S.peran, dasar: S.dasar, bukti: S.bukti, catatan: S.catatan, setuju: S.setuju }, { entitas: ENT });
  if (h.entri) return barisCsv(h.entri);
  // Entitas baru belum ada di registri: baris tetap disusun, pengelola menambahkan entitasnya lebih dulu.
  const d = dasarAktif();
  const sel = (x) => (/[",\n]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x);
  const alamat = S.alamat.startsWith("0x") ? S.alamat.toLowerCase() : S.alamat;
  return [S.rantai, alamat, namaEntitas(), PERAN.find((p) => p[0] === S.peran)[1], `${d?.nama || ""}: ${S.bukti.trim()}${S.catatan.trim() ? ` (${S.catatan.trim()})` : ""}`, hariIni(), d?.yakin || "rendah"].map(sel).join(",");
}

async function periksaRegistri() {
  const info = $d("#usul-registri");
  if (!alamatSah()) { info.replaceChildren(); return; }
  info.replaceChildren(el("span", { class: "usul-cek muat" }, ikon("jam", 15), "Memeriksa registri label…"));
  try {
    registri ||= ambilJson("data/label/alamat.json");
    const r = await registri;
    const a = S.alamat.toLowerCase();
    const ada = (r.label || []).find((l) => l.alamat.toLowerCase() === a);
    if (S.alamat.toLowerCase() !== a && !S.alamat.startsWith("0x")) return;
    info.replaceChildren(ada
      ? el("span", { class: "usul-cek ada" }, ikon("info", 15), `Sudah berlabel sebagai "${ada.nama}" (${ada.sumber}). Usulan tetap dapat dikirim bila labelnya keliru.`)
      : el("span", { class: "usul-cek baru" }, ikon("centang", 15), "Alamat ini belum ada di registri label."));
  } catch { info.replaceChildren(el("span", { class: "usul-cek" }, "Registri label gagal dimuat, jadi pengecekan duplikat dilewati.")); }
}

function gambar() {
  const L = S.langkah;
  if (dialog.dataset.l !== String(L)) { dialog.dataset.l = String(L); const b = dialog.querySelector(".usul-badan"); if (b) b.scrollTop = 0; }
  dialog.querySelectorAll(".usul-langkah li").forEach((li, i) => { li.dataset.s = i + 1 < L ? "selesai" : i + 1 === L ? "aktif" : ""; });
  dialog.querySelectorAll(".usul-tahap").forEach((t) => { t.hidden = Number(t.dataset.l) !== L; });
  $d("#usul-kembali").hidden = L === 1;
  $d("#usul-lanjut").hidden = L === 3;
  $d("#usul-lanjut").disabled = !sahLangkah(L);
  if (L === 1) {
    dialog.querySelectorAll("#usul-rantai button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.r === S.rantai)));
    const inp = $d("#usul-alamat");
    inp.placeholder = rantaiAktif().contoh;
    const st = $d("#usul-status-alamat");
    if (!S.alamat) { st.textContent = ""; st.dataset.s = ""; inp.removeAttribute("aria-invalid"); }
    else if (alamatSah()) { st.textContent = `Format alamat ${rantaiAktif().nama} valid`; st.dataset.s = "ok"; inp.setAttribute("aria-invalid", "false"); }
    else { st.textContent = `Format belum sesuai alamat ${rantaiAktif().nama}`; st.dataset.s = "salah"; inp.setAttribute("aria-invalid", "true"); }
  }
  if (L === 2) {
    $d("#usul-entitas-lain").hidden = S.entitas !== "__lain";
    dialog.querySelectorAll("#usul-dasar label").forEach((x) => x.classList.toggle("pilih", x.dataset.d === S.dasar));
    const d = dasarAktif();
    const lb = $d("#usul-label-bukti"), inp = $d("#usul-bukti");
    lb.textContent = d?.bukti === "tx" ? "Hash transaksi uji" : "Tautan bukti";
    inp.placeholder = d?.bukti === "tx" ? "0x… atau 64 karakter heksadesimal" : "https://…";
    inp.disabled = !d;
    $d("#usul-status-bukti").textContent = !d ? "Pilih dulu dasar atribusinya." : S.bukti && !buktiSah() ? (d.bukti === "tx" ? "Hash transaksi harus 64 karakter heksadesimal." : "Masukkan tautan lengkap yang diawali https://") : "";
  }
  if (L === 3) {
    const d = dasarAktif();
    $d("#usul-ringkas").replaceChildren(
      ...[["Chain", rantaiAktif().nama], ["Alamat", el("span", { class: "kode" }, S.alamat)], ["Entitas", namaEntitas()], ["Peran", PERAN.find((p) => p[0] === S.peran)[1]],
        ["Dasar atribusi", d.nama], ["Bukti", el("span", { class: "kode" }, S.bukti.trim())], ["Tingkat keyakinan", el("span", { class: "lencana-yakin", "data-y": d.yakin }, NAMA_YAKIN[d.yakin])]]
        .flatMap(([k, v]) => [el("dt", {}, k), el("dd", {}, v)]));
    $d("#usul-csv").textContent = baris();
  }
}

function tautanIssue() {
  const entitas = S.entitas === "__lain" ? S.entitasLain.trim() : S.entitas;
  const p = new URLSearchParams({
    template: "usulan-label.yml", title: `Usulan label wallet: ${namaEntitas()} (${rantaiAktif().nama})`,
    rantai: S.rantai, alamat: S.alamat, entitas, peran: S.peran, dasar: S.dasar, bukti: S.bukti.trim(),
    catatan: [S.catatan.trim(), S.entitas === "__lain" ? "Entitas baru, belum ada di registri." : ""].filter(Boolean).join(" "),
  });
  return `https://github.com/${REPO}/issues/new?${p}`;
}

async function bangun() {
  let entitas = [];
  try { entitas = (await ambilJson("data/konfigurasi/entitas.json")).entitas; } catch { /* daftar kosong */ }
  ENT = entitas;
  const grup = [
    ["Exchange lokal berizin OJK", entitas.filter((e) => e.yurisdiksi === "ID" && e.jenis === "pedagang")],
    ["Kustodian dan penerbit di Indonesia", entitas.filter((e) => e.yurisdiksi === "ID" && e.jenis !== "pedagang")],
    ["Exchange luar negeri", entitas.filter((e) => e.yurisdiksi !== "ID")],
  ];
  const pilihan = el("select", { id: "usul-entitas", required: true },
    el("option", { value: "" }, "Pilih entitas"),
    ...grup.map(([n, xs]) => el("optgroup", { label: n }, ...xs.sort((a, b) => a.nama.localeCompare(b.nama)).map((e) => el("option", { value: e.id }, e.nama)))),
    el("option", { value: "__lain" }, "Entitas lain (tulis namanya)"));

  dialog = el("dialog", { class: "usul", "aria-labelledby": "usul-judul" },
    el("form", { method: "dialog", novalidate: true },
      el("header", { class: "usul-kepala" },
        el("div", {}, el("h2", { id: "usul-judul" }, "Usulkan label wallet"),
          el("p", {}, "Tahu alamat wallet milik exchange, kustodian, atau penerbit stablecoin? Kirimkan di sini. Makin banyak wallet yang dikenali, makin lengkap estimasinya. Setiap usulan kami periksa dulu sebelum dipakai.")),
        el("button", { class: "tombol-ikon tutup", type: "button", "aria-label": "Tutup formulir", value: "batal" }, ikon("tutup", 18))),
      el("ol", { class: "usul-langkah", "aria-label": "Langkah" }, ...["Alamat", "Atribusi", "Kirim"].map((t, i) => el("li", {}, el("span", {}, String(i + 1)), t))),
      el("div", { class: "usul-badan" },
        // Langkah 1
        el("section", { class: "usul-tahap", "data-l": "1" },
          el("p", { class: "usul-label", id: "lbl-rantai" }, "Chain"),
          el("div", { class: "usul-keping", role: "group", "aria-labelledby": "lbl-rantai", id: "usul-rantai" },
            ...RANTAI.map((r) => el("button", { type: "button", "data-r": r.id, "aria-pressed": "false" }, r.nama))),
          el("label", { class: "usul-label", for: "usul-alamat" }, "Alamat wallet"),
          el("input", { id: "usul-alamat", class: "usul-input kode", autocomplete: "off", spellcheck: "false", inputmode: "text" }),
          el("p", { class: "usul-status", id: "usul-status-alamat", "aria-live": "polite" }),
          el("div", { id: "usul-registri", "aria-live": "polite" })),
        // Langkah 2
        el("section", { class: "usul-tahap", "data-l": "2", hidden: true },
          el("div", { class: "usul-dua" },
            el("div", {}, el("label", { class: "usul-label", for: "usul-entitas" }, "Milik siapa?"), pilihan,
              el("input", { id: "usul-entitas-lain", class: "usul-input", placeholder: "Nama layanan", hidden: true })),
            el("div", {}, el("label", { class: "usul-label", for: "usul-peran" }, "Peran wallet"),
              el("select", { id: "usul-peran" }, ...PERAN.map(([v, n, k]) => el("option", { value: v, title: k }, n))))),
          el("p", { class: "usul-label" }, "Dasar atribusi"),
          el("div", { class: "usul-dasar", id: "usul-dasar", role: "radiogroup" },
            ...DASAR.map((d) => el("label", { "data-d": d.id },
              el("input", { type: "radio", name: "usul-dasar", value: d.id }),
              el("span", { class: "usul-dasar-isi" }, el("b", {}, d.nama), el("small", {}, d.ket)),
              el("span", { class: "lencana-yakin", "data-y": d.yakin }, d.yakin)))),
          el("label", { class: "usul-label", for: "usul-bukti", id: "usul-label-bukti" }, "Tautan bukti"),
          el("input", { id: "usul-bukti", class: "usul-input", autocomplete: "off", spellcheck: "false" }),
          el("p", { class: "usul-status", id: "usul-status-bukti", "aria-live": "polite" }),
          el("label", { class: "usul-label", for: "usul-catatan" }, "Catatan ", el("span", { class: "redup" }, "(tidak wajib)")),
          el("textarea", { id: "usul-catatan", class: "usul-input", rows: 2, placeholder: "Misalnya tanggal transaksi uji atau nomor halaman laporan PoR" }),
          el("label", { class: "usul-setuju" }, el("input", { type: "checkbox", id: "usul-setuju" }),
            el("span", {}, "Saya menyatakan alamat ini milik sebuah layanan, bukan wallet pribadi seseorang, dan usulan ini tidak memuat data wajib pajak."))),
        // Langkah 3
        el("section", { class: "usul-tahap", "data-l": "3", hidden: true },
          el("dl", { class: "usul-ringkas", id: "usul-ringkas" }),
          el("p", { class: "usul-label" }, "Baris yang akan ditambahkan ke registri"),
          el("pre", { class: "usul-csv kode", id: "usul-csv" }),
          el("div", { class: "usul-kirim" },
            el("a", { class: "tombol utama", id: "usul-github", target: "_blank", rel: "noopener" }, ikon("github", 18), "Kirim lewat GitHub"),
            el("button", { class: "tombol kedua", type: "button", id: "usul-salin" }, ikon("salin", 17), "Salin baris"),
            el("button", { class: "tombol kedua", type: "button", id: "usul-unduh" }, ikon("unduh", 17), "Unduh CSV")),
          el("p", { class: "usul-catatan" }, "Tombol GitHub membuka formulir issue yang sudah terisi. Centang pernyataannya, lalu kirim (perlu akun GitHub). Dalam satu-dua menit, sistem memeriksa usulan itu dan menyiapkan pull request. Setelah pengelola menyetujuinya, label baru ikut dipakai pada pembaruan data harian berikutnya. Tidak punya akun GitHub? Salin atau unduh barisnya, lalu kirim ke pengelola situs."))),
      el("footer", { class: "usul-kaki" },
        el("button", { class: "tombol kedua", type: "button", id: "usul-kembali", hidden: true }, "Kembali"),
        el("span", { class: "isi-ruang" }),
        el("button", { class: "tombol utama", type: "button", id: "usul-lanjut", disabled: true }, "Lanjut"))));
  document.body.append(dialog);

  dialog.querySelector(".tutup").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener("close", () => { if (location.hash === "#usul-label") history.replaceState(null, "", location.pathname + location.search); });
  dialog.querySelectorAll("#usul-rantai button").forEach((b) => b.addEventListener("click", () => { S.rantai = b.dataset.r; gambar(); periksaRegistri(); }));
  let tunda;
  $d("#usul-alamat").addEventListener("input", (e) => {
    S.alamat = e.target.value.trim();
    const r = kenali(S.alamat);
    if (r) S.rantai = r;
    gambar();
    clearTimeout(tunda); tunda = setTimeout(periksaRegistri, 350);
  });
  $d("#usul-entitas").addEventListener("change", (e) => { S.entitas = e.target.value; gambar(); if (S.entitas === "__lain") $d("#usul-entitas-lain").focus(); });
  $d("#usul-entitas-lain").addEventListener("input", (e) => { S.entitasLain = e.target.value; gambar(); });
  $d("#usul-peran").addEventListener("change", (e) => { S.peran = e.target.value; });
  dialog.querySelectorAll('#usul-dasar input').forEach((r) => r.addEventListener("change", () => { S.dasar = r.value; gambar(); $d("#usul-bukti").focus(); }));
  $d("#usul-bukti").addEventListener("input", (e) => { S.bukti = e.target.value; gambar(); });
  $d("#usul-catatan").addEventListener("input", (e) => { S.catatan = e.target.value; });
  $d("#usul-setuju").addEventListener("change", (e) => { S.setuju = e.target.checked; gambar(); });
  $d("#usul-lanjut").addEventListener("click", () => {
    if (!sahLangkah(S.langkah)) return;
    S.langkah += 1; gambar();
    if (S.langkah === 3) $d("#usul-github").href = tautanIssue();
    dialog.querySelector(`.usul-tahap[data-l="${S.langkah}"] input, .usul-tahap[data-l="${S.langkah}"] select, .usul-tahap[data-l="${S.langkah}"] a`)?.focus();
  });
  $d("#usul-kembali").addEventListener("click", () => { S.langkah -= 1; gambar(); });
  $d("#usul-salin").addEventListener("click", () => salin(baris(), "Baris CSV berhasil disalin"));
  $d("#usul-unduh").addEventListener("click", () => {
    const b = new Blob([`${KEPALA_CSV}\n${baris()}\n`], { type: "text/csv" });
    const a = el("a", { href: URL.createObjectURL(b), download: `usulan-label-${hariIni()}.csv` });
    document.body.append(a); a.click(); a.remove();
    roti("Berkas CSV diunduh");
  });
  $d("#usul-github").addEventListener("click", () => roti("Issue GitHub dibuka di tab baru"));
}

export async function buka({ entitas = "" } = {}) {
  if (!dialog) await bangun();
  if (entitas) { S.entitas = entitas; const p = $d("#usul-entitas"); if (p) p.value = entitas; }
  gambar();
  if (!dialog.open) dialog.showModal();
  $d(S.langkah === 1 ? "#usul-alamat" : "#usul-lanjut")?.focus();
}
