CLOUDVAULT — ACADEMIC STORAGE
Versi: 1.0.0
Stack: Next.js + React + Supabase + Vercel

============================================================
1. PERUBAHAN DARI PROJECT PHP LAMA
============================================================
Project lama menggunakan PHP, MySQL lokal, dan folder uploads di filesystem.
Vercel tidak menjalankan aplikasi PHP biasa seperti Laragon. Karena itu project
ini ditulis ulang menggunakan Next.js (TypeScript) untuk aplikasi web, Supabase
Postgres untuk data metadata, dan Supabase Storage untuk file. Vercel menjadi
platform deployment aplikasi Next.js.

File tidak disimpan di filesystem Vercel. File disimpan di Supabase Storage.
Database dan file tetap tersedia walaupun deployment Vercel dibuat ulang.

============================================================
2. FITUR APLIKASI
============================================================
- Registrasi dan login email/password dengan Supabase Auth.
- Lima bucket awal:
  1. bucket-akademik
  2. bucket-dosen
  3. bucket-materi
  4. bucket-administrasi
  5. bucket-arsip
- Struktur folder awal pada masing-masing bucket.
- Membuat folder tambahan.
- Upload dengan tombol atau drag-and-drop.
- Format: PDF, DOCX, XLSX, JPG/JPEG, dan PNG.
- Maksimal 15 MB per file pada aplikasi dan bucket.
- Pencarian nama file pada seluruh bucket.
- Download memakai signed URL sementara.
- Menghapus file dan folder kosong.
- Tampilan responsif untuk desktop dan ponsel.

Catatan: semua pengguna yang berhasil login berbagi workspace dan dapat
mengelola file di lima bucket tersebut. Untuk demo kelas, buat akun yang
memang diperlukan saja. Jangan unggah dokumen akademik pribadi atau data asli.

============================================================
3. BUAT PROJECT SUPABASE
============================================================
1. Buka https://supabase.com/ lalu daftar/login.
2. Klik New project.
3. Beri nama: cloudvault-academic-storage.
4. Buat password database yang kuat dan simpan sendiri.
5. Pilih region terdekat yang tersedia.
6. Tunggu sampai project selesai dibuat.

JALANKAN SQL:
1. Buka project Supabase.
2. Masuk ke SQL Editor.
3. Klik New query.
4. Buka file supabase/schema.sql dari project ini.
5. Salin seluruh isinya ke SQL Editor.
6. Klik Run.
7. Pastikan tabel public.buckets, public.folders, public.files dibuat dan lima
   bucket muncul di Storage.

PENTING: jalankan file SQL satu kali pada project Supabase baru. Script dibuat
agar seed folder/bucket dapat dijalankan ulang tanpa menggandakan folder.

============================================================
4. AMBIL URL DAN PUBLISHABLE KEY SUPABASE
============================================================
1. Buka Supabase Project Settings atau menu Connect/API Keys.
2. Salin Project URL.
3. Salin Publishable key (biasanya diawali sb_publishable_).
4. Jangan gunakan atau membagikan service_role/secret key ke browser.

Project ini membutuhkan dua environment variable:
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY

============================================================
5. COBA DI LAPTOP (OPSIONAL)
============================================================
Persyaratan: Node.js 20.9 atau lebih baru.

1. Ekstrak folder project.
2. Buka folder cloudvault-vercel di VS Code.
3. Buat file baru bernama .env.local di root project.
4. Isi:

NEXT_PUBLIC_SUPABASE_URL=https://PROJECT_ID.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_GANTI_DENGAN_KEY

5. Buka terminal VS Code pada folder project.
6. Jalankan:

npm install
npm run dev

7. Buka http://localhost:3000

Jangan upload file .env.local ke GitHub. File tersebut sudah masuk .gitignore.

============================================================
6. UPLOAD KE GITHUB
============================================================
1. Buka https://github.com/ dan login.
2. Klik tombol + lalu New repository.
3. Nama repository: cloudvault-academic-storage.
4. Pilih Public atau Private sesuai kebutuhan tugas.
5. Klik Create repository.
6. Ekstrak ZIP source code ini.
7. Buka repository GitHub yang baru dibuat.
8. Pilih Add file > Upload files.
9. Upload ISI folder cloudvault-vercel (bukan folder pembungkusnya dan bukan
   file ZIP-nya).
10. Pastikan package.json, app/, lib/, dan supabase/ terlihat pada root repo.
11. Jangan upload .env.local atau password/key apa pun.
12. Klik Commit changes.

Struktur root repository yang benar:
package.json
next.config.ts
tsconfig.json
app/
lib/
supabase/

============================================================
7. DEPLOY KE VERCEL
============================================================
1. Buka https://vercel.com/new
2. Login menggunakan GitHub.
3. Berikan izin akses ke repository cloudvault-academic-storage.
4. Pilih repository tersebut lalu klik Import.
5. Framework Preset seharusnya terdeteksi sebagai Next.js.
6. Root Directory: ./ (default, jika file package.json berada di root repo).
7. Buka Environment Variables sebelum deploy.
8. Tambahkan:
   Name: NEXT_PUBLIC_SUPABASE_URL
   Value: Project URL dari Supabase
9. Tambahkan:
   Name: NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
   Value: Publishable key dari Supabase
10. Pilih environment Production, Preview, dan Development bila tersedia.
11. Klik Deploy.
12. Tunggu sampai deployment selesai dengan status Ready.
13. Klik Visit untuk membuka website.

Jika project sudah pernah di-deploy sebelum environment variable ditambahkan,
masuk ke Settings > Environment Variables, tambahkan variabelnya, lalu buka
Deployments dan lakukan Redeploy.

============================================================
8. BUAT AKUN DAN TES
============================================================
1. Buka website Vercel.
2. Klik Daftar sekarang.
3. Isi email dan password minimal 8 karakter.
4. Jika Supabase meminta verifikasi email, buka email lalu klik tautan verifikasi.
5. Masuk ke CloudVault.
6. Pastikan lima bucket dan folder awal terlihat.
7. Upload minimal tiga file contoh ke setiap bucket sesuai persyaratan tugas.
8. Coba cari file menggunakan kotak pencarian.
9. Coba download satu file.
10. Coba hapus satu file uji.

Jika email konfirmasi tidak masuk, cek folder Spam/Junk. Untuk pengujian kelas,
konfigurasi email dapat disesuaikan di Authentication > Providers > Email pada
Supabase. Jangan menonaktifkan keamanan autentikasi pada aplikasi produksi.

============================================================
9. BATASAN DAN KEAMANAN
============================================================
- Project menggunakan Supabase Free untuk percobaan. Batas dan kuota dapat
  berubah; cek halaman harga resmi sebelum mengunggah banyak file.
- Kuota Supabase Free yang tercantum saat penyusunan README: file storage 1 GB,
  database 500 MB, dan egress 5 GB. Project Free dapat dijeda setelah satu minggu
  tidak aktif. Batas dapat berubah mengikuti kebijakan Supabase.
- Bucket dibuat PRIVATE. Download memakai signed URL 60 detik.
- Hanya pengguna yang login dapat mengakses bucket.
- Semua pengguna terdaftar berbagi hak kelola file. Batasi pendaftaran akun
  setelah akun demo dibuat atau tambahkan role admin sebelum penggunaan luas.
- Publishable key memang digunakan pada browser dan dibatasi oleh Row Level
  Security (RLS). Jangan pernah memasukkan service_role/secret key ke source
  code frontend, GitHub, atau environment variable berawalan NEXT_PUBLIC_.
- Jangan unggah data pribadi mahasiswa/dosen, nilai, atau dokumen rahasia untuk
  demo. Gunakan dokumen contoh yang tidak sensitif.

============================================================
10. DOKUMENTASI RESMI
============================================================
Vercel + Next.js:
https://vercel.com/docs/frameworks/full-stack/nextjs

Deploy repository Git ke Vercel:
https://vercel.com/docs/git

Supabase Auth untuk Next.js:
https://supabase.com/docs/guides/auth/quickstarts/nextjs

Supabase Storage:
https://supabase.com/docs/guides/storage

Supabase Pricing:
https://supabase.com/pricing
