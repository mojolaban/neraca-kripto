# Rasi: arus aset kripto lintas negara Indonesia

Estimasi terbuka nilai aset kripto yang **masuk ke** dan **keluar dari** Indonesia sepanjang riwayat on-chain, dari data blockchain publik. Situs statis di GitHub Pages; pipa data berjalan harian di GitHub Actions tanpa server dan tanpa dependensi npm.

Setiap angka adalah rentang estimasi (rendah, tengah, tinggi) dengan asumsi terbuka, hash bukti, nama heuristik, dan tingkat keyakinan. Bukan publikasi resmi DJP.

## Cara kerja singkat

| Lapisan | Isi |
|---|---|
| L1 | Seluruh riwayat dompet pedagang aset kripto berizin di Indonesia (label DefiLlama, eth-labels, daftar manual) ditarik dan setiap transfer diklasifikasikan menurut pihak lawan |
| L2 | Pihak lawan tak berlabel disampel berstrata (30 terbesar + 60 acak per tahun, rantai, arah) dan ditafsirkan dengan heuristik alamat setoran (Victor 2020); penaksir Horvitz–Thompson |
| L3 | Pembagian pengguna Indonesia di bursa luar negeri (definisi residensi, ala Chainalysis) |
| L4 | Koreksi residensi dompet pribadi dengan inferensi zona waktu Bayes, kurva dikalibrasi dari setoran ke pedagang Indonesia |
| L5 | Stablecoin rupiah dinilai dengan kurs harian |

Dua definisi dilaporkan: **A** lokasi exchange dan **B** domisili pengguna. Rincian di `web/metodologi.html`.

Halaman **Analisis** (`web/analisis.html`) menghitung di browser dari `data/arus.json`: peta jaringan exchange lokal ↔ counterparty (HHI, porsi top-5, kepadatan, timbal balik), arus per negara, periodisasi kebijakan (Bappebti, PMK 68/2022, OJK, PMK 50/2025; lihat `konfigurasi/periode.json`), kalender aktivitas, komposisi aset, dan paparan ke alamat berisiko.

Halaman **Potensi pajak** (`web/pajak.html`) memuat ketentuan pajak kripto per periode, realisasi penerimaan DJP dan tarif efektifnya, simulasi potensi pajak atas transaksi di platform luar negeri (triangulasi jalur on-chain dua arah dan pangsa platform; tarif dan asumsi di `konfigurasi/pajak.json`), panel potensi yang masih terbuka menurut daluwarsa penetapan, pemadanan data on-chain dan off-chain (CARF, travel rule), peta jalur uang, teknik pengaburan jejak, skenario proses bisnis DJP (`konfigurasi/proses-bisnis.json`), dan katalog teknik deanonimisasi. Label Nansen hanya dipakai sebagai petunjuk pribadi di cache kerja dan tidak diterbitkan. Halaman **Panduan** (`web/panduan.html`) adalah pengantar konsep kripto bagi pembaca awam dan kaitannya dengan bidang lain.

Halaman **Uji pinjaman afiliasi** (`web/pinjaman.html`) menguji pinjaman afiliasi berbentuk aset kripto terhadap unsur Pasal 13 ayat (4) PMK 172/2023: arus bulanan antara exchange lokal dan grupnya dari `data/arus.json`, mesin uji klaim pinjaman (`web/js/inti/pinjaman.js`) yang dijalankan pada pinjaman Bitget kepada Bybit Februari 2025 dan pada berkas pengguna, bunga pinjam Aave v3 dari log on-chain sebagai pembanding, serta kalkulator indikasi potensi koreksi. Asumsi di `konfigurasi/pinjaman.json`; data ditarik `scripts/pinjaman.mjs`.

Chain: Ethereum, Polygon, Arbitrum (Etherscan API V2 paket gratis), Base dan OP Mainnet (Blockscout PRO API bila secret `BLOCKSCOUT_API_KEY` ada, instans publik bila tidak, lalu Routescan tanpa kunci sebagai cadangan; Blockscout juga cadangan saat kuota Etherscan habis), TRON (TronGrid), Bitcoin (mempool.space, cadangan blockstream.info). Harga: DefiLlama. Kurs: Frankfurter (ECB). Label dan OSINT: adapter DefiLlama, eth-labels, etherscan-labels, Binance PoR, daftar sanksi OFAC SDN (0xB10C), dan MyEtherWallet darklist.

## Menyiapkan

1. **Rahasia.** Settings → Secrets and variables → Actions → tambahkan `ETHERSCAN_API_KEY` dan `TRONGRID_API_KEY`. Kunci tidak pernah ditulis ke berkas.
2. **Pages.** Settings → Pages → Build and deployment → Source: **GitHub Actions** (bukan *Deploy from a branch*). Alamat situs: `https://<pemilik>.github.io/neraca-kripto/`. Bila Source masih *Deploy from a branch*, `index.html` di akar mengalihkan ke `web/` sebagai cadangan, tetapi pembaruan data harian hanya terbit otomatis lewat GitHub Actions.
3. **Jalankan** alur kerja *Perbarui data* dari tab Actions (juga terjadwal setiap hari 02.17 WIB).

Riwayat lengkap dibangun bertahap: setiap jalan melanjutkan dari titik terakhir dengan anggaran di bawah kuota harian (`parameter.json` → `anggaran`). Keadaan antarjalan disimpan di cache Actions (`.cache/`, tidak diterbitkan). Cache yang tidak dipakai 7 hari dihapus GitHub; bila cache hilang, `olah.mjs` menolak menimpa neraca terbit dengan hasil bercakupan lebih kecil.

## Menjalankan di komputer sendiri

```sh
npm test                                   # tanpa jaringan
node scripts/label.mjs                     # registri label
node scripts/harga.mjs                     # harga dan kurs
ETHERSCAN_API_KEY=… TRONGRID_API_KEY=… node scripts/tarik.mjs --menit=30
ETHERSCAN_API_KEY=… TRONGRID_API_KEY=… node scripts/sampel.mjs --menit=15
node scripts/olah.mjs
python3 -m http.server --directory web     # buka http://localhost:8000
```

## Memperkuat estimasi

Label terbuka untuk pedagang Indonesia masih tipis, sehingga estimasi awal adalah batas bawah. Tambahkan dompet yang diketahui ke `web/data/konfigurasi/alamat-manual.csv` (kolom: `rantai,alamat,entitas,peran,dasar,tanggal_cek,keyakinan`) dengan dasar atribusi yang dapat diperiksa. Ganti asumsi `p_id` di `entitas.json` bila tersedia data yang lebih baik (misalnya CARF).

## Struktur

```
scripts/            pipa data: label, harga, tarik (L1), sampel (L2), olah (L3–L4)
web/js/inti/        modul bersama Node dan peramban (sumber API, normalisasi, model)
web/js/situs/       halaman ringkasan dan jelajah
web/data/           konfigurasi, label, harga, sampel, neraca terbit, unduhan CSV
tests/              tes unit dan pipa ujung ke ujung dengan fixture sintetis
```

## Privasi

Hanya data blockchain publik dan sumber terbit. Tidak ada data wajib pajak. Alamat dompet pribadi tak berlabel hanya ada di cache kerja dan tidak pernah diterbitkan. Halaman Cek Wallet mengirim permintaan langsung dari browser ke penyedia API.

Indikator minat pencarian (Google Trends melalui SerpApi) ditarik sebulan sekali oleh `.github/workflows/tren.yml` dengan secret `SERPAPI_API_KEY`; kueri di `konfigurasi/tren.json`, hasil di `web/data/osint/tren.json`. Untuk Bitcoin, bila mempool.space dan blockstream.info menolak runner, pipeline beralih ke blockchain.info (anggaran di `parameter.json`).

## Pembaruan otomatis

Jadwal, cara, dan batas umur setiap sumber konten tercatat di `web/data/konfigurasi/pembaruan.json`. Halaman Metodologi (`#pembaruan`) menampilkan statusnya secara langsung, dan pemantau mingguan membuka issue bila ada sumber yang melewati batas umur. Angka resmi tanpa API (OJK, DJP, whitelist, regulasi) tetap diperbarui manual, tetapi pengingatnya otomatis.

Setiap jalan *Perbarui data* diakhiri `scripts/audit.mjs`, yang merangkum laporan tiap tahap (`.cache/laporan/*.json`), statistik panggilan setiap penyedia, dan buku kuota harian menjadi `web/data/audit.json`. Halaman `audit.html` menampilkannya: status tiap tahap, panggilan berhasil dan gagal, kesegaran berkas, asal label, cakupan wallet, riwayat 90 jalan, dan implikasinya bagi estimasi. Tahap data diberi `continue-on-error` agar tahap berikutnya tetap jalan dengan data terakhir; langkah terakhir menandai jalan gagal bila ada tahap yang gagal.

| Workflow | Jadwal | Isi |
|---|---|---|
| `data.yml` | harian | Registri label (eth-labels, Etherscan, DefiLlama, Binance PoR, OFAC, darklist), harga dan kurs, riwayat wallet, sampling, neraca |
| `tren.yml` | bulanan | Google Trends melalui SerpApi |
| `pinjaman.yml` | mingguan dan saat konfigurasinya berubah | Bunga pinjam Aave v3 per awal bulan dan transfer kasus pinjaman yang terbit, lewat Etherscan API V2 (`ETHERSCAN_API_KEY`) |
| `pantau.yml` | mingguan | Pemeriksaan semua tautan rujukan dan rilis baru di siaran pers DJP dan OJK, whitelist OJK, JDIH Kemenkeu, Chainalysis, dan OECD. Tautan baru dinyatakan rusak bila permintaan GET juga menjawab 404 atau 410, karena sebagian situs menolak permintaan HEAD. Temuan dilaporkan dalam satu issue berlabel `pantau`; angka model tetap diperbarui lewat pull request yang ditinjau. |
| `usulan-label.yml` | saat issue usulan dibuat atau disunting | Memeriksa usulan label wallet dari formulir situs dan membuka pull request ke `alamat-manual.csv`. Tidak pernah menggabungkan sendiri ke `main`. |

Agar `usulan-label.yml` dapat membuka pull request, aktifkan *Settings → Actions → General → Allow GitHub Actions to create and approve pull requests*. Label `usulan-label`, `perlu-perbaikan`, dan `pantau` dibuat otomatis oleh `pantau.yml`; jalankan workflow itu sekali secara manual sebelum formulir dipakai.

## Lisensi

Dirancang dan dikembangkan oleh Yayan Puji R., pegawai Direktorat Jenderal Pajak. Kode berlisensi MIT. Huruf Plus Jakarta Sans (Tokotype) dan IBM Plex Mono berlisensi SIL OFL; berkas lisensi ada di `web/fonts/`. Sistem desain dijelaskan di `DESIGN.md`.
