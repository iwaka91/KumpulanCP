# Kumpulan CP

**Situs resmi: [kumpulancp.totogutomo.com](https://kumpulancp.totogutomo.com/)**

PWA statis untuk mencari CP menurut **Jenjang → Mata Pelajaran → Fase**. Ringan, tanpa akun, mendukung offline setelah sumber daya ter-cache.

## Status data (1 Desember 2026)
- **583 entri per fase**: 505 dari BSKAP 046/H/KR/2025, 72 dari BKPDM 020/2026, dan 6 dari BKPDM 021/2026.
- **304 judul bagian ditemukan** (291 dokumen 046/2025 + 12 dokumen 020/2026 + 1 dokumen 021/2026). Termasuk **40 judul 2025 yang terlewat** pada versi sebelumnya.
- Batas antarbagian, phase heading, halaman tepat, dan risiko salah mewarisi CP umum ke SMK diperbaiki.
- Entri lama agama 2025 tidak dipakai; agama baru mengikuti 020/2026 termasuk pendidikan khusus.
- **505 dari 505 entri 2025 cocok dengan teks digital PDF resmi** (hanya spasi dan karakter tak terlihat dinormalisasi); ini pemeriksaan otomatis tekstual, bukan audit visual setiap halaman. **72 dari 72 entri CP agama 2026 telah ditelaah visual terhadap PDF pindaian dan diperbaiki**, termasuk 18 entri tabel yang berlanjut lintas halaman.
- CP Pendidikan Kepercayaan terhadap Tuhan Yang Maha Esa dan Budi Pekerti 021/2026 telah ditranskripsi langsung dan ditelaah terhadap PDF sumber (6 fase, 30 elemen).

Lihat `AUDIT_2026_V5.md`, `AUDIT.md`, `data/verification_status.csv`, `data/index_audit.json`, dan `tests/audit_db.py`.

## Menggunakan Kumpulan CP

1. Buka [situs resmi](https://kumpulancp.totogutomo.com/) di ponsel atau komputer, tanpa perlu mengunduh repositori atau membuat akun.
2. Pilih **Jenjang → Mata Pelajaran → Fase**, atau cari dengan kata kunci.
3. Buka hasil untuk membaca CP lengkap, menyalin teks, dan melihat rujukan halaman dokumen sumber.

Untuk memasang aplikasi di layar utama, gunakan opsi **Instal aplikasi** atau **Tambahkan ke Layar Utama** jika tersedia di peramban. Buka aplikasi saat online terlebih dahulu agar berkas yang diperlukan tersimpan untuk penggunaan offline.

## Menjalankan secara lokal (pengembang)

Jalankan perintah berikut dari folder utama repositori:

```bash
python -m http.server 8000
```

Lalu buka `http://localhost:8000`. Alamat ini hanya untuk pengembangan lokal; bagikan tautan situs resmi kepada pengguna.

## Basis regulasi dan pewarisan
- Lampiran I 046/2025: PAUD/Fondasi.
- Lampiran II 046/2025: mapel umum SD/MI, SMP/MTs, SMA/MA dan kelompok umum Paket A–C.
- Lampiran III 046/2025: SMK/MAK; mapel umum SMK hanya yang secara eksplisit mengacu pada Lampiran II.
- Lampiran IV 046/2025: muatan pemberdayaan dan keterampilan Paket A–C.
- Lampiran V 046/2025: pendidikan khusus selain mapel agama yang digantikan 020/2026.
- Lampiran I–II 020/2026: agama reguler dan pendidikan khusus.

## Audit sumber dan perlindungan koreksi visual

`GitHub Actions → Audit sumber CP (aman untuk transkripsi) → Run workflow` akan mengunduh PDF primer, membandingkan 505 entri digital dengan PDF 2025 dan menjalankan pengujian. **Workflow tidak lagi menulis ulang `data/cp.json`** karena regenerasi OCR akan menghapus 72 koreksi visual yang sudah dilakukan.

Untuk menjalankan pemeriksaan lokal tanpa mengubah data yang sudah diperbaiki:

```bash
python scripts/verify_source_text.py --readonly --pdf2025 2025.pdf --pdf2026 2026.pdf --data data/cp.json
python tests/check_data.py
python tests/audit_db.py
```

File `data/cp-2026-visual-overrides.json` menyimpan salinan 72 transkripsi visual. `scripts/rebuild_v2.py` tetap disimpan sebagai alat pembanding mentah, **bukan** alat untuk menimpa database publik tanpa menggabungkan hasil koreksi.

## Status keterbatasan

Sumber 020/2026 berupa pindaian: seluruh 72 entri sudah ditelaah dari gambar asli, namun audit visual tidak berarti jaminan kesempurnaan karakter. Periksa PDF primer saat mengutip untuk penggunaan formal. CP Pendidikan Kepercayaan 021/2026 telah diimpor pada v11.


## Tampilan CP v6

Teks CP di `data/cp.json` tidak diubah. `cp-formatter.js` memisahkan judul fase, elemen, pengantar, paragraf, butir, serta tabel menjadi bagian responsif. Tombol salin tetap menggunakan teks asli. Uji: `node tests/formatting.test.cjs`.

## Saran CP induk (v7)

Relasi pada `cp-relations.js` dibatasi untuk **SMA/MA dan Paket C Fase E**:

- Sejarah, Geografi, Ekonomi, Sosiologi, Antropologi → Ilmu Pengetahuan Sosial (IPS).
- Fisika, Kimia, Biologi → Ilmu Pengetahuan Alam (IPA).

Saran hanya tampil jika CP induk tersedia di `data/cp.json`. Fase F dan SMK/MAK tidak dialihkan otomatis. Uji: `node tests/relations.test.cjs`. Acuan BSKAP 046/H/KR/2025 Lampiran II.


## Modularisasi sumber CP / manajemen versi aktif (v8)

Database telah dipisahkan tanpa mengubah redaksi seluruh 577 CP:
- `data/regulasi/046-2025.json` = **505 entri 2025 yang masih aktif**; arsip terstruktur, bukan salinan seluruh PDF 2025.
- `data/regulasi/020-2026.json` = 72 entri CP Agama 2026 yang telah ditelaah visual.
- `data/active.json` = konfigurasi sumber aktif dan pengecualian.
- `data/build-metadata.json` = provenance dan metadata audit versi dasar.
- `data/cp.json` = **hasil kompilasi** untuk aplikasi; tidak disunting manual.

Periksa sinkronisasi dan uji pergantian keputusan dari root repo:

```bash
python scripts/compile_active_db.py --check
python tests/test_regulation_switch.py
```

Jika nanti CP umum 2026 benar-benar menggantikan CP 2025:
1. Ekstrak dan verifikasi PDF baru, lalu simpan entri dalam `data/regulasi/umum-2026.json` dengan `schemaVersion:1`, `id`, `sourceUrl`, `records` dan `record.source` sesuai id.
2. Nonaktifkan 046-2025 di `data/active.json`, aktifkan sumber baru; **jangan nonaktifkan 020-2026** bila CP Agama masih berlaku.
3. Jalankan `python scripts/compile_active_db.py`, lalu `--check`. Jika revisi hanya sebagian, gunakan selector `exclude` dengan `group`, `subject` atau `phase` pada regulasi lama.
4. Audit hasil dan cek relasi IPS/IPA, fase dan jenjang berdasarkan keputusan yang baru. Compiler menolak konflik duplikasi dan selector yang salah; audit lama **tidak diwariskan otomatis** pada komposisi baru.

Saran IPS/IPA Fase E dalam `cp-relations.js` dibatasi untuk 046-2025. Pada perubahan regulasi, perbarui relasi secara eksplisit. Tampilan PWA dan penggunaan offline tetap menggunakan `data/cp.json`.

## Pencarian cepat (v9)

- Cari nama mapel atau kata/frasa dalam teks 577 CP secara lokal, termasuk alias IPS/IPA/PJOK.
- Filter opsional Jenjang dan Fase (independen dari pemilih CP lama).
- Urutan hasil memprioritaskan nama mapel, lalu relevansi isi; hasil ditampilkan 12 per halaman.
- Hasil menampilkan cuplikan dan sumber, dapat membuka CP lengkap dengan penanda kata yang dicari. Tombol salin tetap menggunakan teks asli.
- Tidak ada server atau layanan pencarian eksternal. Berfungsi offline setelah seluruh sumber daya tersimpan di cache PWA.
- Tes: `node tests/search.test.cjs`.

## v10 — Autocomplete Mapel, Salin per Bagian, Favorit/Riwayat dan Koreksi

- Input Mata Pelajaran berupa combobox yang dapat diketik; contoh `sej` → `Sejarah`. Mendukung tombol panah, Enter, Escape dan ketuk layar.
- Tombol **Salin bagian/elemen** ditambahkan pada bagian CP; penyalinan mempertahankan isi teks sumber.
- **Favorit** dan **Riwayat** disimpan lokal dalam `localStorage`, tanpa akun, dan dapat digunakan offline. CP lama yang sudah tidak aktif ditandai tidak tersedia.
- **Laporkan kesalahan** menyertakan identitas, fase, halaman, PDF primer dan catatan. Laporan bisa disalin atau dibuat sebagai GitHub Issue (akun GitHub diperlukan).
- Tidak ada perubahan pada 577 entri CP. Unit test: `node tests/extras.test.cjs`.

## BKPDM 021/2026 (v11)

- `data/regulasi/021-2026.json` berisi enam CP Fase A–F; setiap fase memiliki lima elemen. Berlaku pada satuan reguler dan Paket A–C, termasuk SMK untuk E–F; tidak dibuat CP PAUD atau pendidikan khusus yang tidak tercantum dalam keputusan.
- Sumber: salinan PDF yang diunggah pengguna, SHA-256 dicatat pada modul dan audit. Tautan aplikasi mengarah ke katalog SIKN karena URL PDF langsung belum berhasil diverifikasi.
- Teks lama footer tentang OCR masih diaudit dihapus; 577 entri sebelumnya dipertahankan. Lihat `AUDIT_021_2026.md`.


## Kecepatan dan offline (bundle 2)
- `data/cp.json` tetap hasil kompilasi utama. `python scripts/build_shards.py` membuat turunan `data/shards/*.json` (per kelompok) dan `manifest.json`; jalankan lagi setiap `cp.json` berubah (`--check` dipakai CI). Aplikasi memuat shard `umum` dahulu, sisanya di latar belakang, dan memakai `cp.json` bila shard gagal.
- Normalisasi teks untuk pencarian berjalan di Web Worker (`cp-worker.js`).
- Service worker: berkas aplikasi dari cache versi yang konsisten; data (`/data/`) ambil jaringan lebih dulu (batas 5 detik) lalu cadangan cache. Versi baru **tidak** langsung aktif: muncul tombol "Perbarui sekarang". **Naikkan `CACHE` di `sw.js` setiap berkas aplikasi berubah.**

## Bundle 3–5: tampilan, UX, dan fitur lanjutan
- **Tampilan:** tab "Cari kata kunci"/"Telusuri bertahap", kartu hasil ringkas, aksen emas, tiga tema pilihan, tampilan cetak.
- **UX:** kartu "Lanjutkan membaca", pilihan terakhir diingat, "Salin + sumber", toleransi salah ketik (`CPSearch.correct`, saran mapel), tautan langsung `#cp=<id>&j=<jenjang>`, tombol "↓ Lihat CP lengkap".
- **Fitur:** Bandingkan fase, ekspor **Word** (`cp-export.js`, .doc berbasis HTML, tanpa pustaka luar), ekspor **PDF** lewat dialog cetak peramban, folder dan catatan pada favorit (disimpan lokal di `localStorage`, ikut kunci `kumpulan-cp-library-v1`).

## Pengaturan dan tema
- Tombol **⚙ Pengaturan** membuka dialog tema (**Neo Ceria** sebagai bawaan, **Aurora Kaca**, dan **Editorial Elegan** yang punya daftar isi CP) dan ukuran teks CP. Tema disimpan di `localStorage` (`kumpulan-cp-theme`); tema baru hanya mengubah variabel warna di `styles.css` (`:root[data-theme="rimba"|"sepia"]`).
- Bagian Tentang memuat ajakan dukungan lewat Saweria (saweria.co/totogutomo).

## Alur layar (v16)
- Tiga layar: **Beranda** (form saja), **Hasil** (muncul hanya setelah menekan Cari/Enter; kartu ringkas), dan **CP lengkap** (lapisan dengan efek fade dan zoom). Mengetuk judul atau teks kartu membuka CP lengkap.
- Tombol Kembali: CP lengkap → Hasil → Beranda. Di Beranda, Kembali memunculkan "Keluar dari aplikasi?"; Kembali sekali lagi atau tombol Keluar menutup aplikasi, Tetap di sini kembali ke aplikasi.
- Favorit dan Riwayat punya layar sendiri (menu bawah atau tombol ★ Favorit).
- Aurora Kaca di layar lebar tetap dua panel: pencarian di kiri, hasil di kanan.
- Di tab browser biasa, "Keluar" hanya mundur ke halaman sebelumnya (situs tidak dapat menutup tab); pada aplikasi terpasang (PWA) aplikasi tertutup.
