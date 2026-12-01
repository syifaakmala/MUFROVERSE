# MUFROVERSE · Laporan integrasi

Ekstrak seluruh ZIP, lalu buka `index.html`. Untuk hosting statis, gunakan folder hasil ekstraksi sebagai direktori publik. Semua jalur aset relatif terhadap proyek.

## Sumber dan perubahan

Dasar integrasi adalah `MUFROVERSE-Version-H1-Image-Path-Fix(1).zip`. Arsip unggahan asli disimpan utuh sebagai cadangan. Pemeriksaan mencakup dua HTML masuk H1, CSS dan JavaScript tertanam, gambar pratinjau, dokumen versi H/H1, serta sembilan halaman planet dan dependensi relatifnya.

- **`index.html`** memuat landing, paspor, pemilih planet, panel informasi, dan kamera. Berkas ini kini menghubungkan kesembilan tujuan. Klik Enter Planet mulai memuat tujuan selama kamera mendekat. Halaman tujuan baru terlihat setelah zoom selesai dan HTML siap. Galaxy Map membawa pengguna kembali ke orbit.
- **`MUFROVERSE-Version-H1-Image-Path-Fix.html`** tetap dapat dibuka melalui nama lamanya dan mengarahkan ke halaman utama. Kedua titik masuk sebelumnya berisi salinan program yang sama.
- **`assets/orbit/`** berisi tambahan bentuk tematik dan sembilan animasi globe untuk peramban tanpa akselerasi grafis. Model diorama mengikuti permukaan bola. Jalan, jalur air, bangunan profesi, dan landmark membantu membedakan dunia ketika orbit diputar. Efek hover mempertahankan cahaya pada planet dan label. Lingkaran bidik, tombol panel Back to Orbit, dan layar pengantar dunia lama sudah dihapus.
- **`assets/identity/`, `assets/fonts/`, dan `assets/vendor/`** menampung gambar identitas, font, dan dependensi renderer lokal. Gambar pratinjau H1 tetap di `assets/planet-previews/`. Pemetaan membedakan nomor dunia dari awalan nama gambar lama untuk Time and Days dan Numbers.
- **Kinerja.** Halaman awal tidak lagi memuat data gambar besar yang berulang. Persiapan orbit dimulai saat paspor terbuka. Geometri statis digabungkan, pemeriksaan posisi kursor menggunakan permukaan planet, dan penggambaran orbit berhenti selama halaman planet tampil. Pemuat hanya menyiapkan dunia yang dipilih.

## Sembilan HTML yang terhubung

| No. | Dunia di orbit | Berkas asli dalam proyek |
|---|---|---|
| 01 | Fruits | `planets/01-fruits/MUFROVERSE-Fruit-Planet(1).html` |
| 02 | Animal | `planets/02-animals/MUFROVERSE-Animal-Planet(1).html` |
| 03 | Family and Home | `planets/03-family/MUFROVERSE-House-Family (1).html` |
| 04 | School | `planets/04-school/mufroverse-school-revisi.html` |
| 05 | Food | `planets/05-food/mufroverse-food.html` |
| 06 | Profession | `planets/06-professions/MUFROVERSE-Profession-Planet(1).html` |
| 07 | Places | `planets/07-places/MUFROVERSE-Places-Planet(1).html` |
| 08 | Time and Days | `planets/08-time/MUFROVERSE-Planet-Time-Days-Magical-Island.html` |
| 09 | Numbers | `planets/09-numbers/MUFROVERSE-Planet-Numbers-Living-Kingdom-Polished-Responsive.html` |

Seluruh HTML planet cocok dengan unggahan sumber hingga tingkat bita menurut SHA-256. Aset pendamping Time and Days ditempatkan pada jalur relatif aslinya. Dokumen versi H/H1 di direktori utama merupakan catatan versi sebelumnya.

## Verifikasi

- Di Chromium, alur Explore → Passport → Choose Your Planet berjalan dengan input nama, kedua pilihan gender, dan keenam peran. Kesembilan panel menampilkan tujuan yang sesuai. Tombol X menutup panel, Enter menjalankan zoom, dan setiap halaman tujuan dapat kembali ke orbit.
- Kesembilan halaman dapat dibuka mandiri. Dalam alur terintegrasi, semua 54 aksi simulasi misi diuji, termasuk syarat membuka Guardian dan progres akhir 6/6. Gambar tujuan termuat. Selama pengujian alur desktop tidak tercatat galat JavaScript, konsol, atau respons HTTP gagal.
- Pengujian WebGL mencakup rotasi sembilan mesh selama drag, pemilihan globe melalui posisi penunjuk, efek hover, serta penyelesaian animasi kamera sebelum halaman tujuan ditampilkan. Mode grafis ringan juga diuji untuk rotasi, drag, zoom, dan pengoperasian dengan sentuhan.
- Ukuran peramban yang diperiksa adalah 1440 × 900, 1366 × 768, 820 × 1180, dan 390 × 844. Pengujian mencakup panel dan tombol masuk, halaman tujuan, serta jalur kembali. Pembukaan lokal dari berkas hasil ekstraksi juga diuji.

## Batas hasil

Halaman planet sumber berisi dialog dan simulasi progres. Untuk menjalankan permainan atau materi audio lengkap dari versi lain, diperlukan berkas atau URL permainan dan audionya. Pengujian berlangsung di Chromium dengan ukuran layar tersimulasi. Pengujian fisik iOS/Android, Safari, dan publikasi ke hosting belum dilakukan.
