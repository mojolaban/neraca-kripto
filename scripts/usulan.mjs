#!/usr/bin/env node
// Periksa satu usulan label wallet dari issue GitHub (dijalankan oleh .github/workflows/usulan-label.yml).
// Isi issue dibaca dari berkas event GitHub (GITHUB_EVENT_PATH), tidak pernah disisipkan ke perintah shell.
// Keluaran ditulis ke direktori --keluar: status (sah|tolak|lewati), baris.csv, komentar.md, judul.txt.
// Skrip ini tidak menulis ke repositori; langkah git dan pull request dijalankan workflow setelahnya.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { KONF, TERBIT, baca } from "./umum.mjs";
import { uraiIsu, validasi, barisCsv, KEPALA_CSV, RANTAI, DASAR } from "../web/js/inti/usulan.js";

const BATAS_TERBUKA = 5; // usulan terbuka per akun, untuk mencegah banjir usulan

function bacaCsvManual(teks) {
  const [kepala, ...baris] = teks.trim().split(/\r?\n/);
  const k = kepala.split(",");
  return baris.filter(Boolean).map((b) => Object.fromEntries(b.split(",").map((v, i) => [k[i], v])));
}

export function periksa({ event, konf = KONF, terbit = TERBIT, terbukaOlehPengusul = 0 }) {
  const isu = event.issue || {};
  const label = (isu.labels || []).map((l) => (typeof l === "string" ? l : l.name));
  if (!label.includes("usulan-label")) return { status: "lewati", alasan: "bukan usulan label" };
  if (isu.pull_request) return { status: "lewati", alasan: "pull request" };
  const u = uraiIsu(isu.body);
  const entitas = baca(join(konf, "entitas.json")).entitas;
  const jalurCsv = join(konf, "alamat-manual.csv");
  const manual = existsSync(jalurCsv) ? bacaCsvManual(readFileSync(jalurCsv, "utf8")) : [];
  const terdaftar = new Set(manual.map((r) => `${r.rantai}|${r.alamat}`));
  const reg = baca(join(terbit, "label", "alamat.json"), { label: [] });
  const labelLain = new Map(reg.label.filter((l) => l.sumber !== "manual").map((l) => [l.alamat, `${l.nama}, ${l.sumber}`]));
  const h = validasi({ ...u, tanggal: (isu.created_at || new Date().toISOString()).slice(0, 10) }, { entitas, terdaftar, label: labelLain });
  if (terbukaOlehPengusul > BATAS_TERBUKA) h.galat.push(`Akun ini memiliki lebih dari ${BATAS_TERBUKA} usulan terbuka. Tunggu sampai usulan sebelumnya diproses.`);
  const sah = h.sah && !h.galat.length;
  const daftar = (xs) => xs.map((x) => `- ${x}`).join("\n");
  const komentar = sah
    ? [`Usulan lolos pemeriksaan otomatis.`, "", "Baris yang akan ditambahkan:", "", "```csv", KEPALA_CSV, barisCsv(h.entri), "```", "",
      h.peringatan.length ? `Catatan:\n${daftar(h.peringatan)}\n` : "",
      "Pull request dibuka untuk ditinjau pengelola. Label baru dipakai pada pembaruan data berikutnya setelah pull request disetujui."].join("\n")
    : [`Usulan belum dapat diproses:`, "", daftar(h.galat), "", h.peringatan.length ? `Catatan:\n${daftar(h.peringatan)}\n` : "",
      "Silakan sunting issue ini. Pemeriksaan akan berjalan lagi secara otomatis.",
      "", `Kode chain yang diterima: ${Object.keys(RANTAI).join(", ")}. Kode dasar atribusi: ${Object.keys(DASAR).join(", ")}.`].join("\n");
  return { status: sah ? "sah" : "tolak", entri: h.entri, komentar, judul: sah ? `Label wallet: ${h.entri.entitas} (${h.entri.rantai})` : null };
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  const keluar = process.argv.find((a) => a.startsWith("--keluar="))?.slice(9) || "usulan-keluar";
  const terbuka = Number(process.argv.find((a) => a.startsWith("--terbuka="))?.slice(10) || 0);
  const event = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, "utf8"));
  const h = periksa({ event, terbukaOlehPengusul: terbuka });
  mkdirSync(keluar, { recursive: true });
  writeFileSync(join(keluar, "status"), h.status);
  if (h.komentar) writeFileSync(join(keluar, "komentar.md"), h.komentar);
  if (h.entri) writeFileSync(join(keluar, "baris.csv"), barisCsv(h.entri) + "\n");
  if (h.judul) writeFileSync(join(keluar, "judul.txt"), h.judul);
  console.log(`usulan: ${h.status}${h.alasan ? ` (${h.alasan})` : ""}`);
}
