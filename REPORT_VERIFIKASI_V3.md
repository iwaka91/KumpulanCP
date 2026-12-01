# Laporan Verifikasi Isi CP — Kumpulan CP v3

Tanggal audit: **1 Desember 2026**.

## Bahan primer

1. Keputusan BSKAP Nomor 046/H/KR/2025, PDF digital **1.691 halaman**. SHA-256: `f8e5f478de4dc1790bfc800104135f992c8fe6cb2d8f770f46b616932a2aec34`.
2. Keputusan BKPDM Nomor 020 Tahun 2026, PDF pindaian **79 halaman**. SHA-256: `598278746b0f62333fdcab520d5dd4c1a9650c94bd3906acff4254100976552b`.

## Pencapaian

- **505 dari 505** CP digital aktif (046/2025) tepat cocok secara teks dengan kutipan pada rentang halaman asli setelah normalisasi spasi dan karakter tak terlihat. **Nol** entri gagal uji ini.
- Uji integritas database: **577 entri**, 303 bagian (291 keputusan 2025 + 12 keputusan 2026), 739 kombinasi unik jenjang–mapel–fase, tanpa duplikasi menurut logika aplikasi.
- Tes antarmuka mobile Playwright berhasil untuk SMA Sejarah E (rekomendasi IPS E), SMA Sejarah F, SMK Sejarah E, pendidikan khusus agama, dan PAUD Fondasi; tidak ada galat JavaScript.
- Pesan generik yang sebelumnya ditampilkan untuk semua entri sudah diganti dengan status verifikasi berdasarkan bukti.

## Batas bukti

- Pencocokan 2025 membuktikan **kesesuaian dengan lapisan teks digital yang dapat diekstrak dari PDF**, bukan pemeriksaan visual huruf demi huruf atau koreksi kesalahan redaksi asli.
- **72 entri dari 020/2026 belum terverifikasi secara visual seluruhnya.** PDF 2026 tidak mempunyai lapisan teks; pembacaan bergantung pada OCR. Bukti sebagian contoh menunjukkan salah baca `Al-Our'an` untuk `Al-Qur’an`, serta simbol usia mental yang salah terbaca.
- Deteksi indikator OCR menemukan **39 potongan yang perlu ditinjau** (bukan estimasi jumlah semua salah ketik). Rincian: potensi_keliru_Al-Quran: 13, simbol_usia_mental_terbaca_salah: 26.
- Pendidikan Kepercayaan belum dimasukkan karena keputusan 021/2026 tidak termasuk dua PDF yang diunggah.

## Keputusan editorial dan teknis

- 505 entri 2025 ditandai `verification.status=passed`, `level=digital_source_exact_match`, tanpa mengklaim `reviewed=true` atau pemeriksaan manual.
- 72 entri 2026 ditandai `verification.status=not_verified`, `level=ocr_requires_visual_proofreading`. Tidak boleh menyatakan lolos teks resmi.
- Antarmuka 2025: **Cocok dengan teks digital PDF sumber**. Antarmuka 2026: **PDF pindaian · Teks OCR, lihat dokumen asli**. Tautan dokumen dan halaman tersedia di setiap CP.
- `scripts/verify_source_text.py` menjadi gerbang pengujian dalam workflow GitHub Actions; jika ada teks 2025 tidak cocok, pembuatan database dihentikan.

## Sisa verifikasi substantif

Periksa 72 entri OCR terhadap gambar asli halaman 4–79, termasuk angka, nama diri, huruf khusus, tabel, aksara Tionghoa, dan bahasa agama. Setelah tiap entri lolos pemeriksaan visual, barulah ubah `verification.status` pada entri tersebut menjadi `passed_visual`, dengan bukti catatan audit. Jangan menghapus status belum diverifikasi dari semua entri sekaligus.
