# MUFROVERSE v5 · Laporan implementasi dan pengujian

**2 Desember 2026.** Sumber utama adalah ZIP v4 Targeted Improvements. ZIP lama digunakan untuk menemukan konfigurasi publik Supabase, nama tabel, dan format data akun. Semua halaman, permainan, artwork, dan audio dalam revisi ini berasal dari v4.

## Hasil pengukuran

| Pengukuran | v4 | v5 |
|---|---:|---:|
| Ukuran dokumen utama sebelum kompresi | 3.446.206 byte | 144.172 byte |
| Dokumen utama melalui HTTP, gzip | 2.518.086 byte | 38.246 byte |
| DOMContentLoaded, buka file dari disk | 274 ms | 30 ms |
| DOMContentLoaded, HTTP dengan jaringan uji | 1.597 ms | 207 ms |
| Pembacaan progres planet per pembukaan koleksi | 18 | 9 |
| Slot koleksi yang digunakan kembali saat dibuka ulang | 0 dari 54 | 54 dari 54 |
| Buffer atribut dan indeks geometri mesh orbit | 27.992.384 byte | 10.925.300 byte |
| Node adegan 3D | 811 | 571 |
| Segitiga mesh / bintang orbit | 370.800 / 1.390 | 370.800 / 1.390 |

Waktu adalah median tiga kunjungan dengan konteks browser baru di Chromium 137. Server statis memakai gzip dengan simulasi latensi 40 ms dan unduhan 2 MiB/detik. DOMContentLoaded mengukur kesiapan dokumen utama. Pengukuran ini tidak mencakup waktu menyelesaikan login atau merakit seluruh orbit. Angka geometri dihitung dari atribut dan indeks mesh unik dalam adegan WebGL 2 pada WebKitGTK. Angka itu tidak mencakup tekstur, memori driver, atau seluruh heap.

## Penyebab yang dapat direproduksi dan perubahan

- **Pengiriman halaman.** Dokumen utama mengandung avatar, logo, dan sembilan gambar pratinjau dalam Base64. Saat dihosting, byte untuk semua pratinjau harus ditransfer sebelum skrip di akhir dokumen dapat berjalan. V5 menggunakan gambar asli yang cocok byte demi byte. Pratinjau diminta saat panel planet dibuka. Sebanyak 87 kemunculan gambar tertanam pada halaman utama dan sembilan peta diganti dengan referensi berkas relatif. Terdapat 60 gambar peta yang sebelumnya hanya tersedia dalam HTML dan kini dapat di-cache secara mandiri.
- **Orbit dan navigasi.** V4 mengembangkan segitiga terindeks menjadi salinan verteks dan tetap menelusuri kelompok adegan yang telah kosong. V5 mempertahankan indeks jika didukung, membuang node kosong hasil penggabungan, dan membekukan matriks lokal objek statis. Pivot animasi tetap aktif. Selama koleksi layar penuh terbuka, penghitungan frame orbit berhenti dan kembali aktif setelah ditutup. Proses tersembunyi pada peta kereta Places dan orb Numbers juga berhenti saat pemain masuk ke aktivitas. Navigasi memeriksa iframe yang sedang masuk serta mencegah aksi kembali ganda.
- **Rocket Cursor dan drag.** V4 menggerakkan roket sebesar 24% dari sisa jarak setiap frame. V5 memakai koordinat pointer terbaru pada frame berikutnya, dengan satu pembaruan posisi per frame. Pada pengujian perpindahan pointer desktop yang sama, jarak tersisa setelah frame pertama melalui HTTP memiliki median 344 px pada v4 dan 0 px pada v5. SVG roket, nyala api, kilau interaktif, serta jejaknya tetap digunakan. Hover raycast berbagi loop orbit, drag mengikuti ID pointer aktif, dan orbit cadangan menggabungkan pembaruan posisi dalam satu frame. Word Explorer menyimpan ukuran sel dan batas grid selama gestur serta hanya membersihkan sel yang ditelusuri.
- **Koleksi dan achievement.** Dialog dan 54 slot dipakai kembali. Artwork, tier, serta label slot diperbarui ketika datanya berubah. Gambar menggunakan decoding asinkron dan lazy loading pada koleksi. Pembuatan PNG Game Badge, Planet Master, dan Galactic Master kini berjalan berurutan sesudah animasi skor. V4 memberikan detail pencapaian di panel hasil dan tidak memiliki dialog detail terpisah yang terbuka dengan mengeklik slot. Efek medal, glow, tier dan struktur itu dipertahankan.
- **Catch Character.** V4 mengandalkan klik yang selesai setelah pointer dilepas, sehingga target dapat bergerak selama sentuhan. V5 menangkap pointer saat pertama menyentuh tombol yang sedang dianimasikan. Artwork anak meneruskan hit ke tombol, gambar tidak dapat diseret, dan pencegahan seleksi dibatasi ke arena. Aktivasi keyboard tetap berfungsi dan satu objek memiliki satu penyelesaian. Tiga artwork gelombang mulai didekode selama instruksi audio. Arah, interval, kecepatan, ukuran, jumlah objek, dan aturan misi mengikuti v4.
- **Layar game dan audio.** Bagian navigasi dan judul aktivitas digunakan kembali antartugas. Audio yang diputar mengikuti jalur langsung. Pada HTTP, pekerjaan unduh dan decode antisipatif dibatasi menjadi dua sekaligus. Musik, rekaman pengucapan, serta suara keberhasilan dan kegagalan tetap menggunakan sumber v4.
- **Mufro License dan akun lama.** Kartu identitas mempertahankan urutan nama, gender, empat role, barcode, akun, email, password, dan Continue. Masuk, daftar, Google, serta pemulihan tersedia pada kartu yang sama. Login membaca identitas akun sebelum membuka orbit. Bila pengambilan data gagal, pemain dapat mencoba kembali dan aplikasi menahan penulisan. Perubahan game masuk antrean persisten khusus akun dan digabungkan ke format payload lama dengan pemeriksaan versi baris. Panel profil tetap membuka koleksi.

## Berkas yang berubah

| Bagian | Berkas |
|---|---|
| Halaman utama dan peta | `index.html` dan satu HTML asli di setiap direktori `planets/01-fruits` sampai `planets/09-numbers` |
| Interaksi, game, audio, koleksi | `assets/academy/cursor.js`, `challenges.js`, `academy.js`, `academy.css`, `audio-controls.js`, `license.js`, `license.css` |
| Akun | `assets/account/account.js`, `account.css`, `config.js`. Ditambahkan `progress-sync.js`, SDK resmi `supabase-client.js` dan lisensinya |
| Aset hasil ekstraksi | `assets/map-art/`, berisi 60 salinan biner gambar dari HTML v4 |
| Dokumentasi | `BACA-DULU.md`, `supabase/PANDUAN.md`, panduan SQL opsional `supabase/legacy-player-data.sql` dan laporan ini |

Pemeriksaan membandingkan 688 berkas media, font, dan CSV asli secara biner. Semua cocok. Seluruh 225 pasangan gambar dan audio kosakata dapat ditemukan. Setiap berkas pada ZIP v4 masih tersedia.

## Pengujian fungsi

- **Navigasi dan input.** Chromium desktop membuka sembilan peta melalui orbit, lalu kembali. Chromium dengan emulasi layar sentuh 390 × 844 menguji drag orbit, panel profil, scroll koleksi, Word Explorer melalui sentuhan, aktivitas Fruits, serta peta Places dan Numbers. Skenario navigasi dijalankan melalui HTTP dan file lokal. Jalur yang diuji selesai tanpa exception JavaScript atau kegagalan permintaan aset. Orbit WebGL juga diuji dengan renderer perangkat lunak di WebKitGTK. Saat koleksi menutupi orbit, pencacah render v5 tidak bertambah, kemudian kembali bertambah sesudah dialog ditutup.
- **Koleksi.** Tier Bronze, Silver dan Gold memuat artwork masing-masing. Setelah 4 lalu 20 siklus buka/tutup, pemeriksaan pasca-garbage-collection di Chromium menunjukkan satu dokumen dan 1.118 node pada kedua titik ukur. Jumlah listener tercatat 145 dan 144. Pengukuran ini mencakup skenario koleksi saja.
- **Guardian dan badge.** Dari checkpoint terkontrol, input mouse dan sentuhan pada target yang bergerak memicu satu suara tangkap per target. Rekaman diputar tiga kali. Pengujian mencakup tiga target terlewat, satu retry, pemulihan checkpoint, serta kembali ke sepuluh soal setelah kegagalan kedua. Pada fixture yang tinggal menyelesaikan Guardian, skor 100 membuka badge, emblem dan Galactic Master, koleksi mencapai 54/54 dan 14.500 XP. Ketiga PNG dapat diunduh melalui HTTP.
- **Akun dan progres.** SDK resmi diuji dengan respons Auth/PostgREST terisolasi. Skenario meliputi daftar dengan sesi langsung, pendaftaran saat konfirmasi diwajibkan, login yang memulihkan identitas lama meski isi form berbeda, kegagalan baca tanpa penulisan, retry, keluar, tautan pemulihan PKCE, dan ganti password. Browser kedua memulihkan draf Letter Forge dua huruf. Pengujian penulisan bersamaan mempertahankan bidang lain di server. Tautan langsung `main.html` juga diuji dengan akun aktif.
- **Batas pengujian.** URL deployment publik yang mengalami lag belum tersedia. Paket statis diuji melalui HTTP dengan konfigurasi jaringan terkontrol. FPS 60 pada perangkat fisik, latensi produksi Vercel, popup Google, pengiriman email nyata, dan lembar berbagi native belum terverifikasi. Chromium membatasi ekspor canvas PNG ketika HTML dibuka lewat `file://`. Pesan pada panel mengarahkan pemain ke versi HTTP/HTTPS untuk mengunduh atau membagikan PNG.

## Status Supabase produksi

Project URL dan publishable key berasal dari ZIP lama. Endpoint pengaturan Auth proyek tersebut mengembalikan HTTP 200. Email dan Google aktif. Pengaturan `mailer_autoconfirm=false` masih mewajibkan konfirmasi email. Untuk registrasi langsung, pemilik perlu menonaktifkan **Confirm email**.

API REST untuk `public.mufroverse_player_data` mengembalikan HTTP 404 dengan kode `PGRST205` pada pemeriksaan tanpa data pemain. Periksa keberadaan tabel, akses peran authenticated, RLS, serta cache schema di dashboard sesuai `supabase/PANDUAN.md`. Tidak ada akun nyata yang dibuat, baris pemain yang dibaca atau diubah, maupun migrasi yang dijalankan pada proyek lama selama revisi ini.
