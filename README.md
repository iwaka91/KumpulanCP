# Kumpulan CP — PWA v4 (Audit visual agama 2026)

PWA statis untuk mencari CP menurut **Jenjang → Mata Pelajaran → Fase**. Ringan, tanpa akun, mendukung offline setelah sumber daya ter-cache.

## Status data (1 Desember 2026)
- **577 entri per fase**: 505 dari BSKAP 046/H/KR/2025 (teks PDF digital), 72 dari BKPDM 020/2026 (OCR scan).
- **303 judul bagian ditemukan** (291 dokumen 2025 + 12 dokumen 2026). Termasuk **40 judul 2025 yang terlewat** pada versi sebelumnya.
- Batas antarbagian, phase heading, halaman tepat, dan risiko salah mewarisi CP umum ke SMK diperbaiki.
- Entri lama agama 2025 tidak dipakai; agama baru mengikuti 020/2026 termasuk pendidikan khusus.
- **505 dari 505 entri 2025 cocok dengan teks digital PDF resmi** (hanya spasi dan karakter tak terlihat dinormalisasi); ini pemeriksaan otomatis tekstual, bukan audit visual setiap halaman. **54 dari 72 entri CP agama 2026 telah ditelaah visual dan diperbaiki**. Sisa **18 entri tabel** sudah direkonstruksi per elemen, subelemen, dan sel namun masih memerlukan pemeriksaan redaksi akhir.
- CP Pendidikan Kepercayaan terhadap Tuhan Yang Maha Esa **belum dimasukkan** (menunggu keputusan 021/2026).

Lihat `AUDIT_2026_V4.md`, `AUDIT.md`, `data/verification_status.csv`, `data/index_audit.json`, dan `tests/audit_db.py`.

## Memulai

```bash
python -m http.server 8000
```

Buka `http://localhost:8000` pada folder root. GitHub Pages: Settings → Pages → Deploy from a branch → main / root. Gunakan HTTPS untuk instal PWA. Offline perlu membuka situs sekali saat online.

## Basis regulasi dan pewarisan
- Lampiran I 046/2025: PAUD/Fondasi.
- Lampiran II 046/2025: mapel umum SD/MI, SMP/MTs, SMA/MA dan kelompok umum Paket A–C.
- Lampiran III 046/2025: SMK/MAK; mapel umum SMK hanya yang secara eksplisit mengacu pada Lampiran II.
- Lampiran IV 046/2025: muatan pemberdayaan dan keterampilan Paket A–C.
- Lampiran V 046/2025: pendidikan khusus selain mapel agama yang digantikan 020/2026.
- Lampiran I–II 020/2026: agama reguler dan pendidikan khusus.

## Audit sumber dan perlindungan koreksi visual

`GitHub Actions → Audit sumber CP (aman untuk transkripsi) → Run workflow` akan mengunduh PDF primer, membandingkan 505 entri digital dengan PDF 2025 dan menjalankan pengujian. **Workflow tidak lagi menulis ulang `data/cp.json`** karena regenerasi OCR akan menghapus 54 koreksi visual yang sudah dilakukan.

Untuk menjalankan pemeriksaan lokal tanpa mengubah data yang sudah diperbaiki:

```bash
python scripts/verify_source_text.py --readonly --pdf2025 2025.pdf --pdf2026 2026.pdf --data data/cp.json
python tests/check_data.py
python tests/audit_db.py
```

File `data/cp-2026-visual-overrides.json` menyimpan salinan 54 transkripsi visual. `scripts/rebuild_v2.py` tetap disimpan sebagai alat pembanding mentah, **bukan** alat untuk menimpa database publik tanpa menggabungkan hasil koreksi.

## Status keterbatasan

Sumber 020/2026 berupa pindaian: 18 tabel Kristen dan Katolik yang membentang beberapa halaman masih memerlukan pemeriksaan akhir kata per kata. Tidak ada klaim bahwa seluruh 72 entri sudah lolos. CP Pendidikan Kepercayaan 021/2026 belum diimpor.
