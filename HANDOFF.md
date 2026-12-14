# HANDOFF — Portofolio + Sveltia CMS

Branch: `feat/sveltia-cms` (dibuat dari `feat/portfolio-modal-description`, bukan dari `main`)
Repo: https://github.com/Hanif-almasah/portofolio2
Hosting: Vercel (deploy dari `main`) · Domain: `.my.id` (tanpa server hosting)
Terakhir diperbarui: 2026-12-14

## Tujuan
Portofolio bisa diupdate sendiri lewat CMS dengan biaya Rp 0. Dipilih **Sveltia CMS** (git-based):
panel `/admin` menyimpan perubahan sebagai commit ke GitHub, lalu Vercel deploy otomatis.
Login pakai akun GitHub (personal access token).

## Sudah selesai (commit `2060605`, sudah di-push)
- Konten dipindah dari `index.html` ke `data/profile.json`, `data/portfolio.json`, `data/riwayat.json`.
- `content.js` me-render JSON ke halaman (pakai `textContent`, tanpa `innerHTML`). Dimuat setelah `script.js`.
- `index.html` sekarang hanya wadah kosong (`#about-text`, `#portfolio-content`, `#riwayat-work`, dst.)
  plus atribut `data-bind*` untuk nama, jabatan, foto, CV, dan link sosial.
- `admin/index.html` + `admin/config.yml`: form CMS berbahasa Indonesia untuk 3 file data di atas.
- Dihapus (masih ada di riwayat git): folder `video/`, `show_video.html`, `show_pic.html`,
  link VIDEO/GAMBAR di navbar, dan 10 foto brand/produk di `img/`.
- Dipertahankan: foto pribadi, sertifikat, dan 3 screenshot project (warnet, ko_san, Smk_darussalam).

## Terverifikasi
Di server lokal: 2 kelompok, 9 baris tabel, 8 kartu gambar, 3 highlight, 4 kartu riwayat tampil benar.
Console tanpa error.

## BELUM terverifikasi
- Klik kartu gambar membuka popup (logika `openPortoModal` tidak diubah, tapi belum dites setelah refactor).
- Tampilan visual dan responsive di mobile (ekstensi Chrome terputus sebelum sempat screenshot).
- Panel `/admin` belum pernah dibuka. `config.yml` ditulis dari dokumentasi Sveltia, belum dijalankan.
  Yang paling mungkin bermasalah:
  - `branch: main` di blok `backend` (tidak terkonfirmasi di docs yang dibaca)
  - `media_folder` / `public_folder` di level field `cv` (docs hanya mengonfirmasi level collection/file)
  - sintaks `summary: "{{fields.x}}"` pada list

## Langkah berikutnya
1. Tes lokal: jalankan lewat Laragon, buka `http://localhost/portofolio2/` (atau Live Server),
   cek tampilan, klik kartu project/sertifikat, cek di lebar mobile.
2. Tes CMS lokal: buka `/admin/index.html` di Chrome/Edge → **Work with Local Repository** → pilih folder proyek.
   Ubah satu field, simpan, pastikan file JSON berubah dan formatnya tetap sama.
3. Perbaiki `admin/config.yml` kalau ada field yang error.
4. Buka PR `feat/sveltia-cms` → `main` dan merge. CMS menulis langsung ke `main`, jadi harus merge dulu.
5. Buat fine-grained token GitHub: hanya repo `portofolio2`, izin **Contents: Read and write**.
   Login di `domainkamu.my.id/admin` lewat **Sign In with Token**. Jangan commit token ke repo.
6. Setelah live, tes edit dari `/admin` produksi dan pastikan Vercel deploy ulang.

## Catatan dan keputusan
- Situs tidak bisa dibuka lewat `file://` karena konten dimuat dengan `fetch`.
- Konten dirender di sisi klien, jadi tidak ada HTML statis untuk crawler non-JS. Googlebot menjalankan JS, jadi aman untuk portofolio.
- Format teks di CMS: `**tebal**`, `*miring*`, `***tebal+miring***`, Enter = baris baru.
- Baris yang dulu dikomentari ("AI-Assisted Content Creation", "Technical Troubleshooting")
  tidak dipindah ke JSON; teksnya ada di riwayat git (`git show 84646df:index.html`).
- Bagian "Galeri Visual" dan form "Kontak" masih berupa komentar HTML di `index.html` (sengaja tidak disentuh).

## Tidak ikut git (hanya ada di laptop rumah)
- `img/September 2026.jpg` — screenshot dashboard Generos (belum dipakai; jangan dihapus tanpa dipikir, tidak bisa dipulihkan)
- `IDEA.md`, folder `.worktrees/`

## Cleanup opsional
- `index copy.html` — cadangan lama, masih merujuk gambar yang sudah dihapus. Kandidat dihapus.
- Folder `.worktrees/` berisi worktree branch lain; tidak terkait pekerjaan ini.

## Cara lanjut di laptop kantor
```bash
git fetch origin
git checkout feat/sveltia-cms
```
