# Sistem desain

Acuan hidup: `web/gaya.css` dan `web/js/situs/antarmuka.js`.

## Arah

Produk analitik keuangan yang tenang dan tepercaya: pita gelap "malam" di bagian atas tempat visual arus berjalan, lalu permukaan terang untuk membaca angka. Satu elemen yang diingat adalah animasi arus di pahlawan, yang memakai data teramati bila tersedia. Sisanya sengaja tenang.

## Token

| Peran | Nilai |
|---|---|
| Malam (pahlawan, kaki, tooltip) | `#0B1B2E`, `#10253D`, `#18324F` |
| Kertas, putih | `#F5F7FA`, `#FFFFFF` |
| Garis | `#E3E8EF`, `#EEF2F6` |
| Tinta | `#0B1B2E`, `#45546A`, `#8392A7` |
| Masuk, keluar (terang) | `#1F6FD1`, `#E0651F` |
| Masuk, keluar (gelap, di atas malam) | `#4C9BFF`, `#E46A2E` |
| Pembanding | `#A44EA0` |
| Status | hijau `#0F7B53`, kuning `#94650A`, merah `#B42318` |

Palet data lolos pemeriksa palet (pita kecerahan, kroma, pemisahan buta warna ΔE ≥ 16, kontras) untuk permukaan terang dan malam secara terpisah.

## Huruf

- **Plus Jakarta Sans** (Tokotype, Jakarta; variabel 200–800) untuk seluruh antarmuka. Judul 700–750 dengan jarak huruf rapat; angka memakai `tabular-nums`.
- **IBM Plex Mono** hanya untuk alamat, txid, hash, dan rumus.

Keduanya disimpan lokal di `web/fonts/` (lisensi SIL OFL).

## Komponen

Kepala lengket yang berubah dari transparan ke kaca buram saat digulir; laci menu seluler; bilah muat; strip angka dengan hitung naik dan pita rentang; kontrol segmen dengan penanda geser; tab dengan garis geser dan navigasi panah; grafik kolom cermin dengan kumis rentang dan batang yang tumbuh; grafik garis dengan garis silang; tooltip gelap; tabel dengan pencarian, keping saring, dan urutan; meter kemajuan; akordeon; kartu unduh dengan salin tautan; roti panggang; tombol kembali ke atas; daftar isi aktif dan kemajuan membaca; langkah proses di Jelajah; cincin pengukur peluang.

## Gerak

Urutan masuk pahlawan satu kali, animasi arus kanvas (berhenti saat di luar layar atau tab tersembunyi), muncul saat digulir, dan transisi yang menjawab tindakan pengguna. `prefers-reduced-motion` mematikan semuanya dan menggambar kanvas diam.

## Bahasa

Teks berbahasa Indonesia, kalimat biasa (bukan huruf kapital), memakai "estimasi" atau "indikasi". Tidak ada angka contoh di situs terbit.

## Bahasa antarmuka

Bahasa Indonesia sehari-hari yang luwes. Istilah teknis tidak dipaksakan diterjemahkan: wallet, exchange (lokal / luar negeri), counterparty, deposit address, hot wallet, on-chain, chain, bridge, mixer, DeFi, sampling, standard error, HHI. Hindari terjemahan kaku seperti "dompet pedagang", "pihak lawan", "rantai", "galat baku".

## Halaman Analisis

Bilah filter lengket (periode, chain, mata uang); kartu metrik dengan hitung naik; peta jaringan sankey bipartit dengan sorotan saat hover, kunci pilihan saat klik, panel detail, dan animasi arah arus; batang divergen per negara; garis waktu dengan pita periode dan pin peristiwa bernomor; kartu periode dengan perubahan antarperiode; kalender aktivitas (ramp biru berurutan); batang 100% bertumpuk untuk komposisi aset; grafik HHI dengan zona ambang; tabel paparan risiko.

Warna kategori counterparty: exchange luar negeri `#1F6FD1`, exchange lokal `#0E9384`, protokol `#8E5CD9`, risiko `#B42318` (selalu disertai label), belum berlabel `#8392A7`. Kategori aset: stablecoin USD `#1F6FD1`, stablecoin rupiah `#0E9384`, BTC `#E0651F`, ETH `#8E5CD9`, lainnya `#8392A7`. Palet lolos pemeriksa (CVD ΔE ≥ 12).
