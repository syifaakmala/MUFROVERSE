# MUFROVERSE — Catatan pemeriksaan revisi 2 Desember 2026

## Pemeriksaan yang berhasil

- Seluruh JavaScript eksternal dan delapan blok JavaScript inline pada `index.html` lolos pemeriksaan sintaks `node --check`.
- Pemetaan sembilan planet dari konfigurasi `index.html` mengarah ke sembilan file HTML yang tersedia.
- Katalog memuat 225 kosakata: tujuh tema berisi 20 kosakata, Time and Days 35, dan Numbers 50. Tidak ditemukan ID duplikat atau jalur ilustrasi/audio yang hilang.
- Keempat ilustrasi waktu telah diperiksa secara visual: pagi, siang, sore, dan malam. Keempatnya berupa lanskap tanpa jam.
- Uji ledger terisolasi menghasilkan 45 Game Badges, 9 Planet Master Emblems, 54 achievement utama, status Galactic Master terbuka, dan total maksimum 14.500 XP.
- Semua sembilan halaman planet tetap menyertakan program Rocket Cursor, kontrol audio, katalog kosakata, badge art, license, challenges, dan academy.
- Asset badge yang ada dipertahankan; 54 koleksi utama tetap menggunakan file badge per planet dan tier dari folder `assets/achievements/`.

## Batas pemeriksaan

- Browser automation tidak dapat menavigasi halaman lokal/localhost pada runtime ini karena diblokir oleh kebijakan lingkungan (`ERR_BLOCKED_BY_ADMINISTRATOR`). Karena itu, uji interaksi produksi untuk klik, drag, audio yang terdengar, FPS, dan perangkat fisik belum dapat dinyatakan lulus dari sesi ini.
- Tidak ada klaim bahwa target 60 FPS telah terukur. Optimalisasi kode telah diterapkan, tetapi pengukuran FPS perlu dilakukan pada perangkat sasaran.
- Uji Safari, perangkat Android/iOS fisik, dan deploy Vercel belum dilakukan.
- Artwork Galactic Master final dengan aksen cyan tipis dipasang sebagai asset `locked` dan `unlocked`, ditampilkan pada koleksi achievement dan notifikasi unlock.
- Kartu unduh/bagikan kini memiliki jalur terpisah untuk Game Badge, Planet Master Emblem, dan Galactic Master; setiap kartu memakai artwork pencapaian yang tepat dan mempertahankan rasio gambar.
- Progress meter peta misi diselaraskan menjadi 5 jalur yang dinilai (empat game utama + Guardian); Learn Mufradat tetap merupakan area belajar bebas.
- Penyelesaian pertama memicu Game Completion. Replay tanpa achievement baru menampilkan ringkasan replay tanpa mengulang completion sound/notifikasi. Upgrade achievement saat replay tetap memunculkan notifikasi dan kartu pencapaian.


## Pemeriksaan statis lanjutan setelah integrasi Galactic Master

- Seluruh file JavaScript eksternal lolos `node --check`.
- Seluruh 13 blok JavaScript inline pada halaman utama dan sembilan halaman planet lolos pemeriksaan sintaks.
- Pemeriksaan referensi lokal HTML dan CSS menemukan 0 asset yang hilang.
- Sembilan halaman planet masing-masing memuat enam node aktivitas: Learn Mufradat, empat game utama, dan Guardian.
- Direktori achievement berisi 45 × 4 variasi tier game badge, 9 × 2 Planet Master Emblems, serta 2 varian Galactic Master.
- Pengujian browser otomatis tetap tidak dapat dijalankan karena navigasi lokal/localhost diblokir oleh kebijakan lingkungan (`ERR_BLOCKED_BY_ADMINISTRATOR`). Oleh karena itu klik/drag langsung, suara yang terdengar, canvas share card pada browser nyata, FPS, dan perangkat fisik masih memerlukan uji manual pemilik proyek.


## Implementasi scoring task-tier dan agregasi ronde

- Skor task: 0 kesalahan = 100; 1 = 80; 2 = 60; 3+ = 40. Task belum dijawab tidak menghasilkan skor.
- Memory Quest: satu pasangan = satu task; satu mismatch dua kartu dihitung satu kesalahan.
- Word Explorer dan Letter Forge: satu kosakata = satu task; kesalahan dari level wajib digabung untuk task tersebut.
- Sound Hunter: satu pertanyaan pada tiap sesi = satu task; rata-rata tiga skor sesi memberi bobot yang sama pada tiap sesi.
- Skor ronde = rata-rata skor task dalam ronde; skor game = rata-rata seluruh ronde wajib. Nilai pecahan dipertahankan selama agregasi dan skor akhir ditampilkan sebagai bilangan bulat.
- Guardian Quiz: rata-rata 10 skor task. Catch Character: skor dasar 100/80/60 untuk 0/1/2 target terlewat; target ketiga menyebabkan Mission Failed. Retry yang berhasil mengurangi 10 poin dari skor dasar retry. Final Guardian = 70% Quiz + 30% Catch.
- Best Score dan badge lama tidak diturunkan; replay tanpa upgrade tidak memberi XP tambahan. Upgrade tier memberi selisih XP +50.
- Format skor ronde lama yang telah tersimpan tetap dibaca sebagai legacy score agar akses progres tidak hilang. Ronde aktif dari skema lama dimulai ulang hanya pada ronde tersebut agar kesalahan task dapat dicatat dengan benar. Percobaan Guardian aktif dari skema lama dimulai ulang pada 10 soal baru; progres game utama dan badge tersimpan tetap dipertahankan.

### Uji formula scoring

- 0/1/2/3+ kesalahan menghasilkan 100/80/60/40.
- Task scores `[100, 80, 100, 60, 100]` menghasilkan skor ronde 88.
- Tiga sesi Sound Hunter dengan skor sesi 80, 100, 60 menghasilkan skor ronde 80 (bobot sesi sama).
- Guardian Quiz 90 dan Catch 70 menghasilkan Guardian 84.
- Catch retry: base 80 dikurangi 10 menghasilkan 70.

## Catatan yang masih memerlukan definisi pemilik proyek

- Memory Quest: mode standar 10 kartu/5 pasangan dan task scoring telah diterapkan. Dokumen menyebut pola lanjutan horizontal, vertikal, dan diagonal, tetapi tidak menjelaskan apakah pola tersebut mengubah tata letak kartu, posisi pasangan, atau gesture pemilihan. Tidak dibuat mekanisme baru tanpa definisi tersebut.
- Catch Character: brief mencantumkan nilai dasar 40 untuk 3 target terlewat, sekaligus menetapkan bahwa target ketiga yang terlewat menggagalkan misi. Implementasi mengikuti aturan gagal pada target ketiga; karena itu nilai dasar 40 tidak diberikan pada misi yang gagal. Keputusan ini perlu dikonfirmasi jika maksudnya berbeda.
