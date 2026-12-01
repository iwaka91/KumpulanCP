# Audit CP Agama 2026 – hasil pemeriksaan 1 Desember 2026

## Basis

- Keputusan Kepala BKPDM No. 020 Tahun 2026: PDF pindaian 79 halaman dari sumber yang diunggah pengguna. Enam mata pelajaran agama (Islam, Kristen, Katolik, Hindu, Buddha, Khonghucu), 2 kelompok (umum dan pendidikan khusus), 6 fase masing-masing.
- 505 entri aktif BSKAP 046/H/KR/2025 tetap identik dengan database v3 dan lolos pencocokan lapisan teks digital sumber.

## Pencapaian

| Kategori | Jumlah | Makna status |
|---|---:|---|
| Teks digital 2025 (`passed`) | 505 | Cocok dengan teks asli PDF digital setelah normalisasi spasi/karakter tak terlihat |
| Pendidikan Agama 2026 (`passed_visual`) | 54 | Transkripsi diperiksa dan dikoreksi berdasarkan gambar halaman asli PDF pindaian. Simbol, istilah, nomor elemen dan aksara disesuaikan |
| Pendidikan Agama 2026 (`table_review_pending`) | 18 | Tabel dipisahkan per baris, subelemen dan CP dengan OCR resolusi asli. Redaksi per sel masih membutuhkan audit visual akhir |

Total 577 entri. **Belum benar untuk menyatakan semua 72 entri OCR sudah diverifikasi kata demi kata.**

## Temuan dan koreksi

- Nomor dan istilah unsur Islam yang keliru (`Al-Our'an`, `Al-Guran`), penulisan Arab, dan kombinasi fase A–F sudah diperbaiki pada 12 entri Islam (umum dan pendidikan khusus).
- Istilah Sanskerta serta tanda `–` (tanpa rumusan CP) yang memang tertulis pada naskah diikuti dari sumber, bukan diisi dengan perkiraan.
- Aksara Han pada 12 entri Khonghucu (reguler dan pendidikan khusus) dipulihkan secara visual dari halaman sumber. Diakritik romanisasi telah ditata untuk keterbacaan.
- CP Buddha reguler dan pendidikan khusus (12 entri) dibandingkan terhadap gambar sumber, termasuk istilah `Paññadika Bodhisattva` dan `alam kehidupan` yang sebelumnya terdistorsi OCR.
- Katolik pendidikan khusus (6) dan Hindu reguler/khusus (12) dipulihkan dari sumber visual.
- Untuk tabel: 18 entri Kristen/Katolik yang memakai beberapa kolom dan sel melintas halaman direkonstruksi berdasarkan posisi. Entri tersebut tetap berstatus menunggu telaah akhir sehingga pemformatan tidak disalahartikan sebagai verifikasi redaksi.

## Perlindungan versi

- Workflow GitHub Actions audit dokumen tidak lagi menimpa `data/cp.json`. Pembangunan ulang OCR secara buta berisiko menghapus koreksi yang telah dilihat manual. Kini `verify_source_text.py --readonly` membandingkan 505 entri digital dengan PDF yang diunduh tanpa menulis berkas.
- `data/cp-2026-visual-overrides.json` menyimpan 54 hasil transkripsi yang telah diperiksa visual, untuk pelacakan dan penyelarasan di masa depan.
- Service worker cache dinaikkan ke `kumpulan-cp-v4.0.0` untuk memaksa pemuatan ulang data PWA.

## Batas audit

- 18 teks tabel memerlukan perbandingan karakter per sel terhadap gambar PDF (khususnya fragmen tabel yang tersebar di halaman berbeda). Di UI status ini tetap transparan.
- Dokumen BKPDM 021/2026 Pendidikan Kepercayaan belum tercakup.
