# Pemeriksaan rilis MUFROVERSE

- 225 baris CSV dicocokkan berdasarkan pasangan topik dan ID. Terdapat 225 ilustrasi WebP yang dapat didekode dan 225 MP3 yang identik hingga tingkat bita dengan ZIP audio sumber. Browser membaca durasi semua rekaman. Kecocokan pengucapan setiap rekaman belum ditinjau secara linguistik.
- Sembilan dunia dibuka melalui orbit, modul belajar bisa dibuka dari setiap peta, dan tombol Galaxy Map mengembalikan pemain ke orbit. Logo, avatar, dan gambar panel memakai data gambar asli H1. Untuk membuka seluruh dunia secara lokal, ekstrak seluruh ZIP terlebih dahulu.
- Alur progres diuji secara otomatis untuk 199 ronde di sembilan planet, termasuk ronde sisa di Time and Days dan Numbers. Untuk menelusuri semua cabang dengan cepat, pengujian progres mengendalikan penyelesaian puzzle dan waktu secara terpisah dari pengujian mekanisme asli.
- Pemeriksaan puzzle meliputi 45 papan Memory, urutan Arab pada 450 Word Explorer dan 450 Letter Forge, serta 675 tantangan Sound Hunter. Rangkaian huruf dan harakat dibandingkan dalam bentuk Unicode NFC. Frasa di Word Explorer dapat ditemukan per bagian secara berurutan. Susunan akhir di Letter Forge mengembalikan spasi frasa dari CSV.
- Pemeriksaan tantangan akhir meliputi 10 soal Guardian dari tema aktif, 5 target Catch Character, 3 pemanggilan rekaman tiap target, gerak satu arah, kegagalan setelah target ketiga lolos, satu retry, dan pengulangan Guardian tanpa kehilangan progres game utama. Pemutaran tiga MP3 berturut-turut dan penangkapan objek bergerak juga diuji di browser dengan audio dan animasi sebenarnya.
- Di tampilan Chromium 390 × 844, pengujian sentuh membuka modul dan memutar audio, menyelesaikan satu ronde Memory, serta membuka puzzle Word Explorer tanpa luapan horizontal. Uji perangkat fisik Android/iOS dan Safari belum dilakukan.
- Revisi berlaku di semua sembilan peta. Di ronde terakhir Numbers, Sound Match mempertahankan dua angka sebagai target dan mengambil pilihan pengecoh ketiga dari planet Numbers. Tidak ada nilai kelulusan, skor, atau badge baru.

---

## Revisi Master — pemeriksaan tambahan

Pemeriksaan kode dan struktur untuk revisi Master dilakukan setelah perubahan:

- Semua file JavaScript project dan dua blok JavaScript inline di `index.html` lolos `node --check`.
- Parser HTML tidak menemukan ID duplikat pada `index.html`.
- Semua referensi lokal script dan stylesheet pada halaman utama serta sembilan halaman planet mengarah ke file yang tersedia.
- Stylesheet pertama di `index.html` lolos parsing CSS.
- Pilihan role terverifikasi tepat empat: General Scientist, Adventure Captain, Inventor, Navigator.
- Panel konfirmasi lama sudah tidak ada; alur Continue diarahkan langsung ke orbit setelah akun dan identitas siap.
- Tombol Back to Orbit tersedia di samping Enter Planet.
- Progress logic diuji dengan 45 Game Badges Gold, 9 Planet Master Emblems, dan Galactic Master: total 14.500 XP. Pengulangan badge yang sudah Gold tidak memberi XP ganda.
- Uji tier dan isolasi akun lulus: skor di bawah 60 tidak memberi badge; Bronze→Silver dan Silver→Gold hanya memberi selisih XP; data akun berbeda tidak tercampur.
- Uji pemetaan kesalahan lulus: 0 kesalahan = 100, 1 = 80, 2 = 60, 3 atau lebih = 40.
- Word Explorer telah diubah ke drag-and-trace berurutan dengan sel huruf terpisah dan tanpa garis konektor.

### Batas verifikasi revisi Master

Pengujian interaksi browser penuh belum berhasil diselesaikan di lingkungan eksekusi ini. Supabase belum dapat diuji karena URL dan anon/public key belum diisi serta Google Provider belum dikonfigurasi. Artwork 45 Game Badges dan 9 Planet Master Emblems tidak ditemukan dalam ZIP sumber, sehingga integrasi visualnya belum selesai. Empat ilustrasi Time & Days baru juga belum digenerasi; file lama tetap dipertahankan. Lihat `docs/REVISION_STATUS.md` dan `docs/ASSET_AUDIT.md`.

Catatan historis pada bagian sebelumnya menggambarkan versi sumber sebelum revisi Master ini. Bagian revisi Master di atas adalah status terbaru untuk ZIP ini.
