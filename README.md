# Kumpulan CP — PWA v2 (Audit Struktur)

PWA statis untuk mencari CP menurut **Jenjang → Mata Pelajaran → Fase**. Ringan, tanpa akun, mendukung offline setelah sumber daya ter-cache.

## Status data (1 Desember 2026)
- **577 entri per fase**: 505 dari BSKAP 046/H/KR/2025 (teks PDF digital), 72 dari BKPDM 020/2026 (OCR scan).
- **303 judul bagian ditemukan** (291 dokumen 2025 + 12 dokumen 2026). Termasuk **40 judul 2025 yang terlewat** pada versi sebelumnya.
- Batas antarbagian, phase heading, halaman tepat, dan risiko salah mewarisi CP umum ke SMK diperbaiki.
- Entri lama agama 2025 tidak dipakai; agama baru mengikuti 020/2026 termasuk pendidikan khusus.
- **Belum diaudit redaksi kata demi kata**; OCR 2026 masih memerlukan pengecekan manual dan beberapa simbol Mandarin mungkin salah.
- CP Pendidikan Kepercayaan terhadap Tuhan Yang Maha Esa **belum dimasukkan** (menunggu keputusan 021/2026).

Lihat `AUDIT.md`, `data/index_audit.json`, dan `tests/audit_db.py`.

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

## Memperbarui database
`GitHub Actions → Bangun database CP → Run workflow` menjalankan parser v2. Aktivasi manual, karena tautan unduh PDF pemerintah pernah mengalami kegagalan. Workflow akan gagal aman tanpa menimpa data apabila PDF gagal diunduh. Ekstraksi lokal dari berkas PDF yang telah disimpan:

```bash
OMP_THREAD_LIMIT=1 python scripts/rebuild_v2.py --pdf2025 2025.pdf --pdf2026 2026.pdf --cache-dir /tmp/cp/cache --out data/cp.json
python tests/audit_db.py
```

Kedua dokumen sumber harus identik dengan berkas resmi. Perbaikan OCR tidak boleh otomatis diklaim sebagai teks final yang resmi.
