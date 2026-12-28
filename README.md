# Rasi: arus aset kripto lintas negara Indonesia

Rasi menaksir nilai aset kripto yang **masuk ke** dan **keluar dari** Indonesia sepanjang riwayat on-chain, hanya dari data blockchain publik dan sumber yang sudah terbit. Situsnya statis dan disajikan GitHub Pages. Pengolahan datanya berjalan setiap hari di GitHub Actions, tanpa server dan tanpa dependensi npm.

Setiap angka disajikan sebagai rentang (rendah, tengah, tinggi), lengkap dengan asumsi, hash bukti, nama heuristik, dan tingkat keyakinan. Situs ini bukan publikasi resmi DJP.

## Cara kerja singkat

| Lapisan | Isi |
|---|---|
| L1 | Seluruh riwayat wallet exchange berizin di Indonesia ditarik dari blockchain, lalu setiap transfer dikelompokkan menurut counterparty-nya. Labelnya berasal dari DefiLlama, eth-labels, explorer, dan daftar manual. |
| L2 | Counterparty tanpa label diambil sampelnya per tahun, chain, dan arah (30 terbesar ditambah 60 acak), lalu dikenali dengan heuristik deposit address (Victor, 2020). Hasilnya diperluas dengan estimator Horvitz–Thompson. |
| L3 | Arus di exchange luar negeri dibagi menurut porsi pengguna Indonesia, dengan cara yang sama seperti Chainalysis. |
| L4 | Wallet pribadi diberi peluang domisili Indonesia dari pola jam transaksinya (inferensi zona waktu Bayes), dengan kurva acuan dari setoran ke exchange lokal. |
| L5 | Stablecoin rupiah dinilai dengan kurs harian. |

Ada dua definisi yang dilaporkan: **A** menurut lokasi exchange dan **B** menurut domisili pengguna. Uraian lengkapnya ada di halaman Metodologi (`web/metodologi.html`).

## Isi situs

- **Ringkasan** (`web/index.html`): estimasi tahunan, asal-usul angka, counterparty terbesar, kelengkapan data, dan perbandingan dengan nilai transaksi OJK.
- **Analisis** (`web/analisis.html`): dihitung langsung di browser dari `data/arus.json`. Isinya peta jaringan exchange lokal dengan counterparty-nya (HHI, porsi lima terbesar, kepadatan, hubungan dua arah), arus per negara, perbandingan antarperiode kebijakan (Bappebti, PMK 68/2022, OJK, PMK 50/2025; lihat `konfigurasi/periode.json`), kalender aktivitas, komposisi aset, dan transfer dengan alamat berisiko.
- **Pajak** (`web/pajak.html`): aturan pajak kripto dari masa ke masa, realisasi penerimaan DJP dan tarif efektifnya, simulasi potensi pajak atas transaksi di platform luar negeri, potensi yang masih bisa ditetapkan sebelum daluwarsa, pemadanan data on-chain dan off-chain (CARF, travel rule), peta jalur uang, teknik pengaburan jejak, skenario proses bisnis DJP, dan katalog teknik deanonimisasi. Tarif dan asumsinya ada di `konfigurasi/pajak.json`. Label Nansen hanya dipakai sebagai petunjuk di cache kerja dan tidak diterbitkan.
- **Panduan** (`web/panduan.html`): pengantar konsep kripto untuk pembaca umum, termasuk kaitannya dengan pajak, moneter, pengawasan keuangan, dan penegakan hukum.
- **Cek Wallet** (`web/jelajah.html`): memeriksa satu alamat dengan model yang sama, langsung dari browser.

## Sumber data

- **Chain:** Ethereum, Polygon, dan Arbitrum lewat Etherscan API V2 paket gratis. OP Mainnet lewat Blockscout PRO API bila secret `BLOCKSCOUT_API_KEY` tersedia, atau instans publik Blockscout bila tidak, dengan Routescan sebagai cadangan. Base tidak tersedia gratis di Etherscan, Blockscout PRO, maupun Routescan, sehingga ditarik lewat Alchemy (paket Free, secret `ALCHEMY_API_KEY`), yang juga menjadi cadangan terakhir chain EVM lain. TRON lewat TronGrid. Bitcoin lewat mempool.space, dengan blockstream.info, blockchain.info, dan BlockCypher sebagai cadangan.
- **Harga dan kurs:** DefiLlama dan Frankfurter (ECB).
- **Label dan OSINT:** DefiLlama, eth-labels, label Etherscan dan Tronscan, Proof of Reserves exchange, daftar sanksi OFAC SDN, dan darklist MyEtherWallet. Rincian sumber per exchange ada di `konfigurasi/entitas.json`.

## Menyiapkan

1. **Secret.** Di Settings → Secrets and variables → Actions, tambahkan `ETHERSCAN_API_KEY` dan `TRONGRID_API_KEY`. Untuk Base, tambahkan juga `ALCHEMY_API_KEY` dari paket Free Alchemy. Semua penyedia memakai paket gratis, dan kunci API tidak pernah ditulis ke berkas.
2. **Pages.** Di Settings → Pages → Build and deployment, pilih Source **GitHub Actions** (bukan *Deploy from a branch*). Alamat situs menjadi `https://<pemilik>.github.io/neraca-kripto/`. Bila Source masih *Deploy from a branch*, `index.html` di akar repo tetap mengalihkan ke `web/`, tetapi pembaruan data harian hanya terbit lewat GitHub Actions.
3. **Jalankan** workflow *Perbarui data* dari tab Actions. Workflow ini juga terjadwal dua kali sehari, pukul 02.17 dan 14.17 WIB.

Riwayat lengkap dikumpulkan bertahap. Setiap jalan melanjutkan dari titik terakhir dengan jatah panggilan di bawah kuota harian (`parameter.json` → `anggaran`). Tahap tarik membagi waktunya per kelompok penyedia: Bitcoin lebih dulu, chain lain (Litecoin, Stellar, XRP Ledger, Algorand, Cardano) bersamaan, lalu wallet EVM bersamaan dengan wallet TRON dan Solana dalam dua antrean terpisah. Keadaan antarjalan disimpan di cache Actions (`.cache/`, tidak diterbitkan). GitHub menghapus cache yang tidak dipakai selama 7 hari; bila cache hilang, `olah.mjs` tidak akan menimpa angka yang sudah terbit dengan hasil yang cakupannya lebih kecil.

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

## Sumber label exchange lokal

Selain dataset label terbuka, `scripts/label.mjs` mencari nama setiap exchange lokal di layanan metadata Blockscout (gratis, tanpa key) untuk lima chain EVM dan mengambil seluruh alamat pada tag yang cocok, termasuk tag deposit address dan pemasok biaya gas. Deposit address berlabel menjadi acuan profil exchange pada mesin pencocokan. `scripts/perluas.mjs` juga memeriksa counterparty tanpa label terbesar ke endpoint metadata Blockscout secara berkelompok, dan mencari nama exchange lokal di Tronscan bila `TRONSCAN_API_KEY` tersedia. Istilah pencarian per entitas diatur lewat field `cari` di `entitas.json`.

## Mengenali deposit address dari banyak bukti

Kandidat deposit address exchange lokal dinilai oleh `web/js/inti/sidik.js` dengan beberapa bukti yang saling bebas: porsi dana yang diteruskan ke exchange (sweep ratio), pola diisi biaya gas lalu dikosongkan (gas top-up, then sweep), nominal biaya gas yang selalu sama (gas-amount fingerprint), wallet penampung yang sama (shared consolidation wallet), jeda dan jam dana diteruskan (sweep latency, hour-of-day profile), banyaknya pengirim (fan-in), serta bukti yang melemahkan (counter-evidence). Bukti-bukti itu dijumlahkan sebagai log-likelihood ratio menjadi satu peluang. Fitur setiap kandidat disimpan di cache kerja, jadi seluruh kandidat dinilai ulang setiap hari tanpa panggilan API baru. Setiap jalan juga menjalankan uji silang (leave-one-out dan kontrol negatif) yang hasilnya ditulis ke `web/data/label/turunan.json`. Bobot dan ambang ada di `web/data/konfigurasi/deteksi.json`.

Pemasok biaya gas (gas funder) dan wallet penampung (consolidation wallet) yang belum berlabel dicari dengan penelusuran berantai (pivoting). Alamat tanpa label yang membayari biaya gas atau menampung dana dari minimal tiga deposit address yang sudah yakin, dan tidak melayani exchange lain, diberi label wallet internal exchange itu (`heuristik:poros-pengisi-gas` atau `heuristik:poros-kolektor`). Penilaian diulang dengan label baru itu sampai tidak ada poros baru, paling banyak tiga putaran. Jalan berikutnya menarik riwayat alamat poros, sehingga deposit address lain yang dilayaninya ikut menjadi kandidat. Alamat tiruan (address poisoning), yaitu alamat yang empat karakter heksadesimal awal dan akhirnya sama dengan wallet berlabel tetapi alamatnya berbeda, tidak pernah dijadikan poros, dan label poros lama yang ternyata alamat tiruan dicabut. Pelaku address poisoning mengirim koin kecil ke deposit address yang pernah berinteraksi dengan wallet exchange, sehingga polanya mirip pemasok biaya gas. Batasnya ada di bagian `poros` pada `deteksi.json`.

## Memperkuat estimasi

Label terbuka untuk exchange Indonesia masih sedikit, sehingga estimasi awal sebaiknya dibaca sebagai batas bawah. Wallet yang sudah diketahui bisa ditambahkan ke `web/data/konfigurasi/alamat-manual.csv` (kolom `rantai,alamat,entitas,peran,dasar,tanggal_cek,keyakinan`) beserta dasar atribusi yang bisa diperiksa. Pengunjung situs juga bisa mengusulkan label lewat formulir di halaman Ringkasan. Asumsi `p_id` di `entitas.json` sebaiknya diganti bila ada data yang lebih baik, misalnya CARF.

## Struktur

```
scripts/            pengolahan data: label, harga, tarik (L1), sampel (L2), olah (L3–L4)
web/js/inti/        modul yang dipakai bersama oleh Node dan browser (sumber API, normalisasi, model)
web/js/situs/       kode setiap halaman situs
web/data/           konfigurasi, label, harga, sampel, angka terbit, dan unduhan CSV
tests/              tes unit dan tes pengolahan data dengan contoh jawaban API sintetis
```

## Privasi

Hanya data blockchain publik dan sumber terbit yang dipakai. Tidak ada data wajib pajak. Alamat wallet pribadi tanpa label hanya ada di cache kerja dan tidak pernah diterbitkan. Halaman Cek Wallet mengirim permintaan langsung dari browser ke penyedia API.

Minat pencarian (Google Trends lewat SerpApi) ditarik sebulan sekali oleh `.github/workflows/tren.yml` dengan secret `SERPAPI_API_KEY`. Kuerinya ada di `konfigurasi/tren.json` dan hasilnya di `web/data/osint/tren.json`.

## Pembaruan otomatis

Jadwal, cara, dan batas umur setiap sumber tercatat di `web/data/konfigurasi/pembaruan.json`. Halaman Metodologi (`#pembaruan`) menampilkan statusnya, dan pemeriksaan mingguan membuka issue bila ada sumber yang sudah terlalu lama. Angka resmi yang tidak punya API (OJK, DJP, whitelist, regulasi) tetap diperbarui manual, tetapi pengingatnya berjalan otomatis.

Setiap jalan *Perbarui data* diakhiri `scripts/audit.mjs`. Skrip ini merangkum laporan setiap tahap (`.cache/laporan/*.json`), statistik panggilan ke setiap penyedia, dan catatan kuota harian menjadi `web/data/audit.json`. Halaman `audit.html` menampilkan status setiap tahap, panggilan yang berhasil dan gagal, umur setiap berkas, asal label, cakupan wallet, riwayat 90 jalan terakhir, dan artinya bagi estimasi. Tahap pengambilan data memakai `continue-on-error`, sehingga tahap berikutnya tetap berjalan dengan data terakhir; langkah penutup menandai jalan itu gagal bila ada tahap yang gagal.

| Workflow | Jadwal | Isi |
|---|---|---|
| `data.yml` | harian | Registri label (eth-labels, Etherscan, DefiLlama, Proof of Reserves, OFAC, darklist), harga dan kurs, riwayat wallet, sampling, dan angka estimasi |
| `tren.yml` | bulanan | Google Trends lewat SerpApi |
| `pinjaman.yml` | mingguan, dan setiap kali konfigurasinya berubah | Bunga pinjam Aave v3 per awal bulan dan transfer kasus pinjaman yang sudah terbit, lewat Etherscan API V2 (`ETHERSCAN_API_KEY`) |
| `pengunjung.yml` | setiap 6 jam | Rekap kunjungan situs dari GoatCounter (`GOATCOUNTER_API_KEY`) |
| `pantau.yml` | mingguan | Memeriksa semua tautan rujukan dan rilis baru di siaran pers DJP dan OJK, whitelist OJK, JDIH Kemenkeu, Chainalysis, dan OECD. Tautan baru dianggap rusak bila permintaan GET juga menjawab 404 atau 410, karena sebagian situs menolak permintaan HEAD. Hasilnya dilaporkan dalam satu issue berlabel `pantau`; angka model tetap diubah lewat pull request yang ditinjau. |
| `usulan-label.yml` | saat issue usulan dibuat atau diubah | Memeriksa usulan label wallet dari formulir situs, lalu membuka pull request ke `alamat-manual.csv`. Tidak pernah menggabungkan sendiri ke `main`. |

Supaya `usulan-label.yml` bisa membuka pull request, aktifkan *Settings → Actions → General → Allow GitHub Actions to create and approve pull requests*. Label `usulan-label`, `perlu-perbaikan`, dan `pantau` dibuat oleh `pantau.yml`, jadi jalankan workflow itu sekali secara manual sebelum formulir dipakai.

## Lisensi

Dirancang dan dikembangkan oleh Yayan Puji R., pegawai Direktorat Jenderal Pajak. Kode berlisensi MIT. Huruf Plus Jakarta Sans (Tokotype) dan IBM Plex Mono berlisensi SIL OFL; berkas lisensinya ada di `web/fonts/`. Sistem desain dijelaskan di `DESIGN.md`.
