# Kumpulan CP

**Kumpulan CP** adalah PWA sederhana untuk menelusuri Capaian Pembelajaran berdasarkan **Jenjang → Mata Pelajaran → Fase**. Dibuat tanpa login atau server aplikasi, menggunakan HTML, CSS, JavaScript, dan database JSON lokal yang dapat di-cache untuk penggunaan offline.

## Sumber utama
- [Kepka BSKAP 046/H/KR/2025](https://kurikulum.kemendikdasmen.go.id/file/1753929861_manage_file.pdf) — jenjang umum, kesetaraan, SMK, pendidikan khusus dan PAUD.
- [Kepka BKPDM 020 Tahun 2026](https://kurikulum.kemendikdasmen.go.id/file/Salinan%20Kepka%20BKPDM%20No.%20020%20Tahun%202026%20tentang%20Perubahan%20atas%20Keputusan%20Kepala%20BSKAP%20Kemendikdasmen%20No.%20046_H_KR_2025.pdf) — perubahan Pendidikan Agama dan Budi Pekerti, termasuk pendidikan khusus.

**Peringatan akurasi:** DB dibuat dari ekstraksi PDF otomatis. Sumber 2026 merupakan PDF pindaian (OCR). Redaksi CP belum diaudit baris demi baris. Selalu cocokkan ke dokumen resmi sebelum menjadi acuan administratif. Keputusan **021 Tahun 2026** (Pendidikan Kepercayaan terhadap Tuhan YME dan Budi Pekerti) belum masuk ke database.

## Fitur
- Pilih jenjang, mata pelajaran, fase; daftar otomatis menyesuaikan jenjang.
- Tampilkan CP berdasarkan fase, salin teks, buka PDF sumber dan lihat nomor halaman.
- Jika CP tidak ada, tampilkan rekomendasi yang benar-benar ada dalam data. Misalnya Sejarah SMA Fase E → IPS Fase E, Sejarah SMA Fase F, atau Sejarah SMK Fase E.
- Responsif dan siap dipasang sebagai PWA. Cache offline setelah pertama kali online.
- Tanpa analytics, iklan, login, atau data pribadi.

## Data
Berisi file `data/cp.json`, dihasilkan oleh workflow **Bangun database CP** dari kedua PDF di atas. Bila data belum tersedia di repositori, buka tab **Actions** dan jalankan workflow secara manual. Workflow akan mengunduh PDF asli, membaca teks 2025, melakukan OCR untuk 2026, memvalidasi entri, lalu melakukan commit hasil JSON.

Untuk menjalankan lokal: `python -m http.server 8000`, lalu buka `http://localhost:8000`. Membuka `index.html` langsung melalui file:// tidak akan memuat JSON dengan benar.

## Deploy
Situs statis dapat diterbitkan melalui GitHub Pages. Setelah workflow menghasilkan `data/cp.json`, buka **Settings → Pages → Deploy from branch**, pilih branch `main` folder `/ (root)`, kemudian simpan. Lokasi yang diharapkan jika Pages diaktifkan: `https://iwaka91.github.io/KumpulanCP/`.

## Catatan pengembangan
- Saran hanya muncul bila target alternatif tersedia dalam database, tidak dihasilkan AI.
- Pemetaan fase dan teks hasil OCR merupakan versi beta, membutuhkan tinjauan guru sebelum dipublikasikan sebagai CP final.
- Sebagian CP jenjang SMK mengikuti lampiran umum 046/2025 selain dokumen khusus SMK.
