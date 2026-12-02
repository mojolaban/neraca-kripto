# Aturan kerja di repo ini

1. Hanya data on-chain publik dan sumber terbit. Jangan pernah memasukkan data wajib pajak nyata.
2. Jangan menulis kunci API ke berkas apa pun. Baca dari variabel lingkungan (Node) atau memori halaman (peramban).
3. Jangan menerbitkan alamat dompet pribadi tak berlabel. Yang terbit: agregat, rasio, label alamat layanan.
4. Setiap kesimpulan menyimpan hash bukti, nama heuristik, dan tingkat keyakinan (tinggi, sedang, rendah).
5. Teks antarmuka berbahasa Indonesia yang luwes dan tidak terasa terjemahan; istilah teknis tetap dalam bahasa Inggris (wallet, exchange, counterparty, deposit address, on-chain, chain, bridge, sampling, standard error). Pakai "estimasi" atau "indikasi", bukan "temuan pasti".
6. Tes wajib lolos tanpa jaringan (`npm test`). Jawaban API contoh disimpan di `tests/fixture/` dan sintetis.
7. Tanpa dependensi npm. Modul di `web/js/inti/` dipakai bersama oleh Node dan peramban.
8. Antarmuka mengikuti `DESIGN.md` dan token di `web/gaya.css`. Jangan memakai logo resmi DJP atau Kemenkeu.
9. Sebelum mengubah integrasi API, baca dokumentasi terbarunya; batas paket gratis sering berubah.
10. Asumsi model hanya di `web/data/konfigurasi/*.json`, tidak di kode.
