> **Arsip audit versi v3, bukan status terbaru.** Hasil audit terbaru ada pada [`AUDIT_2026_V5.md`](AUDIT_2026_V5.md). Semua 72 entri OCR 2026 telah ditelaah visual pada versi v5.

# Catatan audit database Kumpulan CP — 1 Desember 2026 (pembaruan v3)


## Hasil verifikasi lanjutan — 1 Desember 2026

- **505/505 entri aktif tahun 2025 lulus perbandingan penuh teks digital** dengan PDF asli. Setiap `record.text` wajib menjadi subrentang kontigu hasil `PyMuPDF.get_text(sort=True)` pada `pageStart..pageEnd`, dengan satu-satunya normalisasi berupa spasi dan karakter tak terlihat (`\uFEFF`, `\u200B`, `\u00AD`, `\u200C`). Tidak dilakukan parafrase atau pembetulan kata otomatis.
- Berkas sumber PDF 2025 diidentifikasi SHA-256: `f8e5f478de4dc1790bfc800104135f992c8fe6cb2d8f770f46b616932a2aec34`.
- **72 entri 2026 belum dapat dinyatakan lulus verifikasi kata demi kata** karena sumbernya berupa 79 halaman gambar pindai. Pencocokan dua hasil OCR bukan bukti kecocokan dengan gambar asli. Ditemukan misalnya OCR `Al-Our'an` dan simbol usia mental yang berubah.
- Antarmuka menampilkan status verifikasi sesuai jenis sumber tanpa peringatan panjang yang sama untuk semua entri. Entri 2026 tetap menampilkan label `PDF pindaian · Teks OCR, lihat dokumen asli`.
- Pemeriksaan ini memverifikasi **kesetiaan teks 2025 kepada lapisan teks digital PDF**, bukan menjamin kebenaran redaksi pada gambar apabila lapisan teks sumber sendiri mengandung kesalahan. Dua ketidaksesuaian `Pada akhir Fase E` di bawah judul `Fase F` adalah cacat yang terdapat pada PDF, bukan kesalahan parser.
- Verifikator `scripts/verify_source_text.py` harus sukses sebelum GitHub Actions mengunggah database hasil rebuild. Bila PDF tidak cocok, verifikator gagal sehingga status lulus tidak diterbitkan.

## Hasil audit struktur setelah perbaikan

| Indikator | Hasil |
|---|---:|
| PDF BSKAP 046/H/KR/2025 | 1.691 halaman |
| PDF BKPDM 020 Tahun 2026 | 79 halaman (scan) |
| Judul bagian PDF 2025 terdeteksi | 291 |
| Judul bagian PDF 2026 terdeteksi | 12 |
| Judul bagian lama yang kini sudah terindeks | 40 |
| Entri CP digital 2025 yang aktif | 505 |
| Entri CP OCR 2026 yang aktif | 72 |
| **Total entri per fase** | **577** |
| Kombinasi jenjang–mapel–fase unik dalam uji | 739 |
| Duplikasi kombinasi pada uji filter | 0 |

## Perbaikan

1. Parser judul menerima variasi spasi dan nomor romawi; semua 291 judul PDF 2025 kini dikenali.
2. Isi bagian dibatasi oleh posisi judul berikutnya (bukan hanya batas halaman), sehingga CP tidak mengandung mata pelajaran tetangga.
3. Pemisahan fase mengutamakan nomor dan judul Fase resmi. Bila isi PDF menyebut fase keliru pada kalimat pembuka, pembagian tetap mengikuti judul fasenya.
4. Nomor halaman sumber menunjuk awal teks fase, bukan halaman awal mata pelajaran.
5. Aplikasi hanya mewarisi CP mata pelajaran umum ke SMK jika daftar Lampiran III secara eksplisit merujuk Lampiran II; CP SMK spesifik tetap terpisah.
6. Mapel seni umum dan konsentrasi keahlian SMK dengan judul sama ditampilkan sebagai dua opsi berlabel berbeda.
7. OCR 2026 untuk bagian Khonghucu dibaca ulang dengan mesin bahasa Indonesia plus Tionghoa sederhana (12 halaman), untuk mengurangi karakter aksara yang berubah menjadi simbol acak.
8. Nomor halaman dan blok penandatangan yang terbawa dalam teks OCR dibersihkan.
9. Daftar uji otomatis `tests/audit_db.py` mencakup batas halaman, sumber regulasi, tidak adanya judul lintas bagian, duplikasi, 12×6 fase agama, dan kasus khusus Sejarah/IPS.

## Yang belum dapat dinyatakan lolos

- **Audit redaksi kata demi kata terhadap PDF digital 2025 belum dilakukan sepenuhnya**. Struktur telah lolos, tetapi tabel bertingkat, simbol, dan pemenggalan kata perlu audit editorial.
- **72 entri agama 2026 masih berstatus OCR belum terverifikasi**. Campuran huruf Latin, aksara Tionghoa, dan tanda ± berisiko terdistorsi. Untuk rujukan formal wajib lihat PDF aslinya.
- Keputusan 021 Tahun 2026 tentang Pendidikan Kepercayaan belum tersedia dalam sumber lokal dan karenanya belum diterbitkan di aplikasi.
- Pengujian kompatibilitas PWA pada semua model telepon belum dilakukan.

**Kesimpulan:** audit struktur terotomasi lulus; audit transkripsi resmi belum lulus dan tidak boleh dinyatakan selesai.

## Ketidaksesuaian fase yang ditemukan pada sumber 2025

Pada **Informatika Fase F** (halaman PDF 184) dan **Koding dan Kecerdasan Artifisial Fase F** (halaman PDF 345), judul fase menunjukkan F tetapi kalimat pembuka tertulis "Pada akhir Fase E". Database **tidak mengubah redaksi PDF**; aplikasi menampilkan catatan sumber dan memilih fase sesuai judul bagian bernomor.
