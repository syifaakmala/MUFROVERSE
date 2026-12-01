# MUFROVERSE · Panduan

**Membuka di komputer.** Ekstrak seluruh ZIP, lalu buka `index.html` dari folder hasil ekstraksi. Simpan folder `assets`, `audio`, dan `planets` di samping berkas tersebut. Untuk hosting statis, gunakan seluruh isi folder hasil ekstraksi sebagai direktori publik.

**Mencoba modul.** Pilih Explore MUFROVERSE, lengkapi paspor, pilih planet, lalu tekan Enter Planet. Setiap lokasi memiliki satu briefing. Learn Mufrodat dapat dibuka kapan saja. Pilih Dengarkan pada kartu untuk memutar MP3 asli.

**Progres.** Memory Quest, Word Explorer, Letter Forge, dan Sound Hunter menyimpan ronde yang telah selesai secara mandiri, per planet di peramban yang dipakai. Progres pada tautan daring dan berkas lokal dapat berbeda karena browser menyimpan data menurut asal halaman. Tombol Galaxy Map di atas peta mengembalikan pemain ke orbit.

**Tantangan akhir.** Selesaikan keempat game di sebuah planet untuk membuka Guardian. Sepuluh tantangan acak mengantar ke Catch Character dengan lima kosakata. Rekaman target diputar tiga kali. Target ketiga yang lolos mengakhiri percobaan. Satu retry tersedia. Kegagalan kedua mengembalikan pemain ke sepuluh soal Guardian baru. Progres empat game utama tetap tersimpan.

**Materi.** Ada 225 kartu untuk sembilan planet. Berkas sumber `assets/academy/AUDIO.csv` menyimpan teks persis seperti kiriman. Sebutan draf dan status rekaman lama di CSV juga dipertahankan. Semua rekaman asli ada di `audio/vocabulary/`. Contoh yang memerlukan tinjauan editorial ialah arti Indonesia untuk pukul 16.00 dan 17.00. Ilustrasi jam mengikuti angka 24 jam pada ID. Pencocokan teknis mengikuti planet dan nama berkas. Verifikasi pelafalan serta harakat untuk penerbitan materi ajar memerlukan penelaahan penutur atau pengajar.

**Visual.** Ilustrasi baru ada di `assets/vocabulary/`. Objek, karakter, makanan, dan tempat menggunakan ilustrasi kartun 3D. Angka, jam, kalender, dan waktu dalam hari memakai render terukur agar angka, jarum, dan label tidak tertukar. Identitas visual sembilan pulau berasal dari proyek MUFROVERSE yang disediakan.

## Revisi Master — akun, progres, dan achievement

Identitas awal kini menggunakan judul **MUFRO LICENSE** dan empat role: General Scientist, Adventure Captain, Inventor, dan Navigator. Pemain perlu menghubungkan akun melalui Google atau email/password sebelum menekan Continue. Isi URL dan anon/public key Supabase pada `assets/academy/auth-config.js`, aktifkan Google Provider bila digunakan, lalu jalankan SQL di `dokumen/SUPABASE_SETUP.md`. Jangan menaruh service_role key pada project browser.

Progres ronde tiap planet dan achievement kini dipisahkan menurut ID akun. Penyimpanan lokal tetap tersedia; sinkronisasi lintas perangkat menggunakan tabel Supabase `mufroverse_player_data` setelah konfigurasi dan SQL selesai. Logout tidak menghapus data akun.

Achievement memiliki 54 pencapaian utama (45 Game Badges + 9 Planet Master Emblems). Galactic Master adalah Ultimate Achievement terpisah. Logika tier, XP, dan unlock telah ditambahkan. Namun, ZIP sumber yang diterima tidak berisi artwork 45 Game Badges maupun 9 Planet Master Emblems; koleksi menandai artwork yang belum tersedia dan tidak membuat gambar pengganti. Lihat `docs/ASSET_AUDIT.md`.

Empat ilustrasi Time & Days (morning, noon, afternoon, night) masih memakai file asli sampai empat visual baru dibuat melalui Higgsfield. Semua ilustrasi Time & Days lainnya dan seluruh MP3 asli dipertahankan.

Untuk status pengerjaan, batas verifikasi, dan langkah deployment, baca `docs/REVISION_STATUS.md`, `dokumen/SUPABASE_SETUP.md`, serta `REVISION-README.txt`.
