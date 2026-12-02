# Supabase untuk MUFROVERSE v5

Konfigurasi publik di `assets/account/config.js` mengarah ke proyek lama `xrzlwpdbnqdjyfpqfkgt`. SDK browser Supabase versi 2.120.0 sudah disertakan di ZIP. Publikasikan isi ZIP dari direktori yang memuat `index.html` sebagai situs statis. Proses build, pemasangan npm, dan CDN eksternal tidak diperlukan. Berkas HTML yang dibuka langsung dari disk menyediakan latihan lokal.

## Dua pemeriksaan untuk pemilik proyek

1. Pada 2 Desember 2026, endpoint Auth mengembalikan HTTP 200. Provider email serta Google aktif dan `mailer_autoconfirm` bernilai `false`. Agar pemain baru langsung mendapat sesi, nonaktifkan **Confirm email** di pengaturan Authentication proyek tersebut. Selama konfirmasi masih diwajibkan, formulir memberi tahu bahwa pendaftaran langsung belum tersedia sebelum membuat akun.
2. Permintaan REST yang memakai publishable key dan `limit=0` mengembalikan HTTP 404, kode `PGRST205`, untuk `public.mufroverse_player_data`. Periksa relasi di SQL Editor pada **proyek lama** dengan kueri baca berikut.

```sql
select to_regclass('public.mufroverse_player_data') as tabel;
```

Jika tabel sudah ada, periksa kolom `user_id`, `payload` dan `updated_at`, schema exposure, cache PostgREST, dan hak pengguna **authenticated**. Periksa RLS untuk SELECT, INSERT, dan UPDATE dengan `auth.uid() = user_id`. Peran pemain harus hanya dapat mengakses barisnya sendiri. Uji dengan akun khusus. Pemeriksaan anonim dengan publishable key belum membuktikan apakah akun terautentikasi dapat mengakses data.

Jika hasil kueri kosong, periksa tempat penyimpanan data lama dan cadangannya terlebih dahulu. Jika memang perlu **membuat tabel kosong dengan kontrak lama**, gunakan `legacy-player-data.sql`. Skrip membuat tabel dan kebijakan bila relasi belum ada. Skrip tidak memulihkan riwayat yang berada pada tabel atau proyek lain. Berkas `migrations/202611290001_mufroverse.sql` dan `verify_ledger.sql` adalah rancangan ledger terpisah bawaan v4 dan tidak diperlukan untuk koneksi ini.

## Login, pemulihan, dan penyimpanan

- Setel **Site URL** ke alamat deployment. Tambahkan URL aplikasi dan URL pemulihan sampai pathname yang digunakan, termasuk halaman `index.html?mufro-reset=1` jika menggunakan `/index.html`. Tautan pemulihan dari root memakai `/?mufro-reset=1`. Google memakai konfigurasi provider dan callback milik proyek lama. Pemulihan PKCE diselesaikan pada browser yang memulai permintaan.
- Pemain baru melengkapi identitas dan kredensial pada Mufro License, lalu menekan Continue. Pemain lama memilih Masuk dan cukup mengisi kredensial. Aplikasi membaca identitas tersimpan sebelum masuk orbit. Nama, gender, dan role yang sempat diketik tidak menimpa identitas akun.
- Progres disimpan ke baris pemilik di `mufroverse_player_data`. Nama bidang lama tetap digunakan, termasuk `identity`, `planetProgress_<topik>` dan `achievements`. Status ronde, draf aktif, nilai terbaik, tier badge, XP, Planet Master, dan Galactic Master disinkronkan. Riwayat dan bidang lain yang telah ada dipertahankan.
- Browser menampung antrean perubahan per akun. Koneksi yang pulih memicu pengiriman ulang. Waktu pembaruan baris diperiksa pada setiap penulisan. Bila dua perangkat mengubah draf ronde yang sama pada saat bersamaan, draf yang telah tersimpan di server diprioritaskan ketika kedua versi bertentangan. Pencapaian dan progres selesai dipertahankan pada nilai tertinggi. Status antrean tersedia pada koleksi pemain.
- Sebelum rilis publik, masuk dengan akun uji lama, cocokkan nama dan koleksinya, mainkan satu ronde, lalu periksa dari browser kedua. Gunakan akun uji baru untuk memastikan pendaftaran langsung. Periksa juga tautan pemulihan dari email sungguhan dan pengembalian dari Google.

Dokumentasi resmi: [Email dan password](https://supabase.com/docs/guides/auth/passwords), [Redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls), [Reset password](https://supabase.com/docs/reference/javascript/auth-resetpasswordforemail).
