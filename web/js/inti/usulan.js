// Usulan label wallet: aturan validasi, pengurai issue form GitHub, dan baris CSV.
// Dipakai bersama oleh formulir di peramban (web/js/situs/usul.js) dan workflow
// .github/workflows/usulan-label.yml (scripts/usulan.mjs). Fungsi murni, tanpa jaringan.

export const RANTAI = {
  ethereum: { nama: "Ethereum", pola: /^0x[0-9a-fA-F]{40}$/ },
  tron: { nama: "TRON", pola: /^T[1-9A-HJ-NP-Za-km-z]{33}$/ },
  bitcoin: { nama: "Bitcoin", pola: /^(bc1[02-9ac-hj-np-z]{11,71}|[13][1-9A-HJ-NP-Za-km-z]{25,34})$/ },
  polygon: { nama: "Polygon", pola: /^0x[0-9a-fA-F]{40}$/ },
  arbitrum: { nama: "Arbitrum", pola: /^0x[0-9a-fA-F]{40}$/ },
  evm: { nama: "EVM lain", pola: /^0x[0-9a-fA-F]{40}$/ },
};

export const PERAN = { hot: "Hot wallet", cold: "Cold wallet", setoran: "Deposit address layanan", por: "Wallet Proof of Reserves", lain: "Lainnya" };

export const DASAR = {
  por: { nama: "Daftar Proof of Reserves resmi", yakin: "tinggi", bukti: "url" },
  resmi: { nama: "Pengumuman resmi layanan", yakin: "tinggi", bukti: "url" },
  uji: { nama: "Transaksi uji milik sendiri", yakin: "sedang", bukti: "tx" },
  explorer: { nama: "Label explorer publik", yakin: "sedang", bukti: "url" },
  lain: { nama: "Sumber lain", yakin: "rendah", bukti: "url" },
};

export const KEPALA_CSV = "rantai,alamat,entitas,peran,dasar,tanggal_cek,keyakinan";

const evm = (r) => ["ethereum", "polygon", "arbitrum", "base", "optimism", "bsc", "avalanche", "evm"].includes(r);
export const normalAlamat = (rantai, a) => (evm(rantai) ? String(a).trim().toLowerCase() : String(a).trim());

/** Kenali chain dari bentuk alamat; null untuk alamat EVM (bisa di beberapa chain). */
export function kenaliRantai(a) {
  if (RANTAI.tron.pola.test(a)) return "tron";
  if (RANTAI.bitcoin.pola.test(a)) return "bitcoin";
  return null;
}

export function buktiSah(dasar, bukti) {
  const d = DASAR[dasar];
  if (!d || !bukti) return false;
  const b = String(bukti).trim();
  if (d.bukti === "tx") return /^(0x)?[0-9a-fA-F]{64}$/.test(b);
  try { const u = new URL(b); return u.protocol === "https:"; } catch { return false; }
}

/**
 * Validasi satu usulan. u = {chain, alamat, entitas (id), peran, dasar, bukti, catatan, setuju}.
 * konteks = {entitas: [{id,nama}], terdaftar: Set("chain|alamat") untuk label manual yang sudah ada}.
 * Mengembalikan {sah, galat: [teks], peringatan: [teks], entri}.
 */
export function validasi(u, konteks = {}) {
  const galat = [], peringatan = [];
  const r = RANTAI[u.rantai];
  if (!r) galat.push("Chain tidak dikenal. Pilih salah satu: " + Object.values(RANTAI).map((x) => x.nama).join(", ") + ".");
  const alamat = normalAlamat(u.rantai, u.alamat || "");
  if (r && !r.pola.test(alamat)) galat.push(`Format alamat tidak sesuai alamat ${r.nama}.`);
  const ent = (konteks.entitas || []).find((e) => e.id === u.entitas || e.nama === u.entitas);
  if (!ent) galat.push("Entitas tidak ada di registri. Pengelola perlu menambahkannya ke entitas.json terlebih dahulu.");
  if (!PERAN[u.peran]) galat.push("Peran wallet tidak dikenal.");
  if (!DASAR[u.dasar]) galat.push("Dasar atribusi tidak dikenal.");
  else if (!buktiSah(u.dasar, u.bukti)) galat.push(DASAR[u.dasar].bukti === "tx" ? "Bukti harus berupa hash transaksi 64 karakter heksadesimal." : "Bukti harus berupa tautan lengkap yang diawali https://");
  if (!u.setuju) galat.push("Pernyataan bahwa alamat ini milik layanan, bukan wallet pribadi, belum dicentang.");
  if (/[\n\r]/.test(`${u.catatan || ""}${u.bukti || ""}`)) peringatan.push("Baris baru dalam catatan atau bukti diganti spasi.");
  if (konteks.terdaftar?.has(`${u.rantai}|${alamat}`)) galat.push("Alamat ini sudah ada di daftar label manual.");
  if (konteks.label?.has(alamat)) peringatan.push(`Alamat ini sudah berlabel dari sumber lain (${konteks.label.get(alamat)}). Usulan akan menimpa label itu bila disetujui.`);
  const entri = galat.length ? null : {
    rantai: u.rantai, alamat, entitas: ent.id, peran: PERAN[u.peran],
    dasar: `${DASAR[u.dasar].nama}: ${String(u.bukti).trim()}${u.catatan ? ` (${String(u.catatan).replace(/[\r\n]+/g, " ").trim()})` : ""}`,
    tanggal_cek: u.tanggal || new Date().toISOString().slice(0, 10), keyakinan: DASAR[u.dasar].yakin,
  };
  return { sah: !galat.length, galat, peringatan, entri };
}

const sel = (x) => (/[",\n]/.test(x) ? `"${String(x).replace(/"/g, '""')}"` : String(x));
export const barisCsv = (e) => [e.rantai, e.alamat, e.entitas, e.peran, e.dasar, e.tanggal_cek, e.keyakinan].map(sel).join(",");

/** Kunci bidang issue form (.github/ISSUE_TEMPLATE/usulan-label.yml) menurut judul bagiannya. */
export const BIDANG = {
  "Chain": "rantai", "Alamat wallet": "alamat", "ID entitas": "entitas", "Peran wallet": "peran",
  "Dasar atribusi": "dasar", "Bukti": "bukti", "Catatan": "catatan", "Pernyataan": "setuju",
};

/** Urai isi issue yang dibuat dari issue form: bagian "### Judul" diikuti nilainya. */
export function uraiIsu(isi) {
  const out = {};
  const bagian = String(isi || "").replace(/\r/g, "").split(/^###\s+/m).slice(1);
  for (const b of bagian) {
    const [judul, ...sisa] = b.split("\n");
    const kunci = BIDANG[judul.trim()];
    if (!kunci) continue;
    let nilai = sisa.join("\n").trim();
    if (nilai === "_No response_" || nilai === "Tidak ada respons") nilai = "";
    if (kunci === "setuju") out.setuju = /- \[[xX]\]/.test(nilai);
    else out[kunci] = nilai.replace(/^`+|`+$/g, "").trim();
  }
  // Nilai pilihan disimpan dengan kode di depan, misalnya "uji: Transaksi uji milik sendiri".
  for (const k of ["rantai", "peran", "dasar", "entitas"]) if (out[k]) out[k] = out[k].split(/[:\s]/)[0].trim().toLowerCase();
  return out;
}
