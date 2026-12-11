# Sistem desain

Acuan yang selalu terbaru ada di `web/gaya.css` dan `web/js/situs/antarmuka.js`.

## Arah

Nama dan identitas: **Rasi**. Rasi bintang adalah gugus bintang yang dipakai pelaut dan petani Nusantara untuk membaca arah; Gubuk Penceng (Crux, Bintang Pari) menunjuk ke selatan. Situs ini memperlakukan data dengan cara serupa: alamat-alamat dihubungkan menjadi gugus (entitas), lalu arus yang menyeberangi batas negara dibaca dari sana.

Gagasan itu diturunkan menjadi beberapa unsur visual yang dipakai secukupnya:

- **Langit** di bagian pembuka yang berlatar gelap: planisfer (lingkar lintang dan garis bujur langit) dengan skala derajat dan bintang kecil yang berkelip pelan (`latarBintang()`), sebagai ganti pola kotak atau jaringan acak.
- **Bintang empat sudut** sebagai penanda: titik huruf i pada logo tulisan, penanda halaman aktif di menu, penanda label kecil di atas judul, pemisah antarbagian teks, dan simpul pada diagram arus di bagian pembuka (Indonesia sebagai bintang emas).
- **Bingkai alat ukur** pada peraga: tanda sudut tipis berwarna emas.
- **Contoh nyata**: kotak bergaris kiri emas untuk kasus nyata (Ghozali Everyday, Uniswap/UNI), dan satu contoh konkret di bagian bawah setiap kartu Konsep kunci.

Selebihnya dibuat tenang: latar terang untuk membaca angka, tanpa gradasi pada tombol dan kartu, dan tanpa cahaya biru di balik panel.

## Token

| Peran | Nilai |
|---|---|
| Malam (bagian pembuka, kaki halaman, tooltip) | `#0B1B2E`, `#10253D`, `#18324F` |
| Kertas, putih | `#F5F7FA`, `#FFFFFF` |
| Garis | `#E3E8EF`, `#EEF2F6` |
| Tinta | `#0B1B2E`, `#45546A`, `#8392A7` |
| Masuk, keluar (terang) | `#1F6FD1`, `#E0651F` |
| Masuk, keluar (gelap, di atas malam) | `#4C9BFF`, `#E46A2E` |
| Pembanding | `#A44EA0` |
| Bintang (warna merek; lambang, penanda aktif, tombol utama di latar gelap) | `#F1C96B`; di permukaan terang `#8A6410` |
| Status | hijau `#0F7B53`, kuning `#94650A`, merah `#B42318` |

Palet data sudah diuji (rentang kecerahan, kroma, beda warna bagi penyandang buta warna ΔE ≥ 16, dan kontras), masing-masing untuk latar terang dan latar gelap.

## Huruf

- **Plus Jakarta Sans** (Tokotype, Jakarta; variabel 200–800) untuk seluruh antarmuka. Judul memakai ketebalan 700–750 dengan jarak huruf rapat; angka memakai `tabular-nums` agar lebarnya seragam.
- **IBM Plex Mono** hanya untuk alamat, txid, hash, dan rumus.

Keduanya disimpan lokal di `web/fonts/` (lisensi SIL OFL).

## Komponen

- Kepala halaman yang tetap di atas, berubah dari transparan menjadi buram saat halaman digulir, dan menu samping untuk ponsel.
- Bilah pemuatan, deret angka ringkasan yang berhitung naik beserta pita rentangnya, tombol segmen dengan penanda geser, dan tab yang bisa dipindah dengan tombol panah.
- Grafik kolom atas-bawah dengan garis rentang dan batang yang tumbuh, grafik garis dengan garis bantu saat kursor diarahkan, dan tooltip berlatar gelap.
- Tabel dengan pencarian, tombol saring, dan pengurutan; meter kemajuan; panel buka-tutup; kartu unduhan dengan tombol salin tautan; notifikasi singkat; tombol kembali ke atas.
- Daftar isi yang menandai bagian aktif dan kemajuan membaca, langkah proses di Cek Wallet, dan cincin peluang.

## Gerak

Animasi pembuka hanya berjalan sekali. Animasi arus di kanvas berhenti saat berada di luar layar atau saat tab tidak aktif. Selebihnya hanya efek muncul saat digulir dan transisi yang menanggapi tindakan pengguna. Bila pengguna memilih mengurangi gerakan (`prefers-reduced-motion`), semua animasi dimatikan dan kanvas digambar diam.

## Bahasa

Teks berbahasa Indonesia dengan huruf kapital hanya di awal kalimat, memakai kata "estimasi" atau "indikasi". Situs yang terbit tidak memuat angka contoh.

## Bahasa antarmuka

Bahasa Indonesia sehari-hari yang luwes. Istilah teknis tidak dipaksakan diterjemahkan: wallet, exchange (lokal / luar negeri), counterparty, deposit address, hot wallet, on-chain, chain, bridge, mixer, DeFi, sampling, standard error, HHI. Hindari terjemahan kaku seperti "dompet pedagang", "pihak lawan", "rantai", "galat baku".

Tulis kalimat utuh dengan subjek, predikat, dan kata penghubung yang lazim (yaitu, sehingga, karena itu, sedangkan). Hindari:

- Kalimat penggalan dengan titik dua sebagai pengganti predikat. Tulis "Aktivitas transaksi seseorang umumnya mengikuti pola harian, yaitu rendah pada dini hari lalu meningkat pada sore hingga malam hari", bukan "Orang bertransaksi mengikuti ritme harian: sepi dini hari, ramai sore sampai malam."
- Gaya terjemahan seperti "Yang kami ukur adalah…", "Di sini kami jelaskan…", atau "plus" sebagai kata sambung.
- Ragam lisan seperti "jadi", "tapi", "kalau", "bisa" di awal kalimat formal. Gunakan "sehingga", "tetapi", "apabila", "dapat".
- Tanda "=" atau "+" di dalam teks biasa. Tulis "Ketebalan garis menunjukkan total arus masuk dan keluar".

## Logo

Lambang: rasi Gubuk Penceng di atas persegi membulat navy `#0B1B2E`. Empat bintang empat sudut dihubungkan dua garis silang tipis; Gacrux di puncak berwarna emas `#F1C96B`, tiga lainnya putih, ditambah bintang kecil epsilon. Logo tulisan "rasi" berhuruf kecil, Plus Jakarta Sans 800, jarak huruf rapat, dengan titik huruf i diganti bintang emas. Favicon di `web/favicon.svg`; versi sebaris di `lambang()` dan `tandaKata()` pada `antarmuka.js`. Tidak memakai logo resmi DJP atau Kemenkeu.

## Halaman Pajak dan Panduan

Keduanya memakai tata letak bacaan dengan daftar isi yang tetap terlihat saat digulir (`bacaan.js`). Halaman Pajak memuat kartu ketentuan per periode, grafik penerimaan (satu seri, warna `--banding`), tabel tarif efektif, simulasi dengan segmen dasar dan skenario serta slider perputaran (batang `--keluar`), kartu sumber potensi, dua kolom on-chain dan off-chain, alur pemadanan bernomor, tabel on-ramp dan off-ramp, serta glosarium teknik pengaburan. Semua tarif, penerimaan, dan asumsi simulasi berada di `konfigurasi/pajak.json`.

## Halaman Analisis

Halaman ini memuat bilah filter yang tetap terlihat saat digulir (periode, chain, mata uang); kartu metrik yang berhitung naik; peta jaringan dua sisi (sankey) yang menyorot hubungan saat kursor diarahkan, mengunci pilihan saat diklik, dan menampilkan panel rincian serta animasi arah arus; batang per negara yang mengarah ke kiri dan kanan; garis waktu dengan pita periode dan penanda peristiwa bernomor; kartu periode dengan perubahan antarperiode; kalender aktivitas dengan gradasi biru; batang bertumpuk 100% untuk komposisi aset; grafik HHI dengan zona ambang; dan tabel transfer dengan alamat berisiko.

Warna kategori counterparty: exchange luar negeri `#1F6FD1`, exchange lokal `#0E9384`, protokol `#8E5CD9`, risiko `#B42318` (selalu disertai label), belum berlabel `#8392A7`. Kategori aset: stablecoin USD `#1F6FD1`, stablecoin rupiah `#0E9384`, BTC `#E0651F`, ETH `#8E5CD9`, lainnya `#8392A7`. Palet ini sudah diuji untuk penyandang buta warna (ΔE ≥ 12).
