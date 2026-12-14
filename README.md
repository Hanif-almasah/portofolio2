# Portofolio Hanif Almasah

Situs statis. Konten ada di `data/*.json` dan diedit lewat panel CMS (`/admin`, Sveltia CMS).
`build.mjs` mengubah JSON itu menjadi `dist/index.html` statis (isi halaman tetap terbaca Google dan pratinjau link).

## Alur kerja

1. Edit konten di `https://<domain>/admin` (login pakai token GitHub) atau langsung ubah file di `data/`.
2. Perubahan tersimpan sebagai commit ke `main`.
3. Vercel menjalankan `node build.mjs` (lihat `vercel.json`) lalu menyajikan folder `dist/`.

## Jalankan lokal

```bash
node build.mjs                                   # hasil di dist/
python -m http.server 8080 --directory dist      # buka http://127.0.0.1:8080/
```

Jalankan ulang `node build.mjs` setiap kali `data/*.json` berubah.

## Edit CMS secara lokal

Buka `http://127.0.0.1:8080/admin/index.html` di Chrome/Edge, pilih **Work with Local Repository**,
lalu pilih folder proyek ini. Perubahan langsung menulis ke file di disk.

## Login CMS di produksi

Buat fine-grained token GitHub: hanya repo `portofolio2`, izin **Contents: Read and write**.
Di `/admin` pilih **Sign In Using Access Token**. Jangan commit token ke repo.

## Struktur data

| File | Isi |
| --- | --- |
| `data/site.json` | URL situs, judul/deskripsi SEO, gambar pratinjau link, footer |
| `data/profile.json` | Hero, About, angka sorotan, tools, link sosial |
| `data/skills.json` | Kartu skill per bidang |
| `data/certificates.json` | Sertifikat |
| `data/projects.json` | Project (kategori di file ini, tidak diedit lewat CMS) |
| `data/riwayat.json` | Pengalaman kerja dan pendidikan |
| `data/activities.json` | Foto aktivitas bersama teman (`img/aktivitas/`) |

Gambar yang diunggah lewat CMS masuk ke `img/`. Kompres ke WebP dulu agar situs tetap cepat.
Format teks: `**tebal**`, `*miring*`, `***tebal+miring***`.
