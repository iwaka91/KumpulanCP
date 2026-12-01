# Audit lanjutan CP Agama 2026 — Kumpulan CP v5

**Tanggal:** 1 Desember 2026  
**Sumber primer:** Keputusan Kepala BKPDM Nomor 020 Tahun 2026 (79 halaman, PDF pindai yang diunggah pengguna).  
**Ruang lingkup:** 72 entri/kelompok fase untuk 6 Pendidikan Agama dan Budi Pekerti, pada pendidikan reguler dan pendidikan khusus; tidak mencakup Keputusan BKPDM 021/2026 tentang Pendidikan Kepercayaan.

## Hasil

| Jenis | Entri | Cara pengujian dan status |
|---|---:|---|
| BSKAP 046/H/KR/2025 (teks digital) | 505 | Lulus pencocokan kontigu dengan teks PDF digital (hanya normalisasi spasi dan karakter tak terlihat) |
| BKPDM 020/2026 (telaah gambar pindai) | 72 | Entri telah ditelaah terhadap gambar halaman sumber dan kesalahan OCR yang ditemukan telah dikoreksi |
| Sisa status `table_review_pending` | 0 | Tabel antarhalaman sudah dibaca dan disusun sebagai elemen/subelemen/CP sesuai sumber |
| **Total entri** | **577** | Tidak ada duplikasi ID; uji struktur dan kombinasi jenjang–mapel–fase lulus |

**Audit berjenjang:** 54 entri agama non-tabel telah diperiksa pada v4. Pada v5, 18 entri tabel diperiksa berdasarkan sel dan sambungan halaman pindaian, mencakup Kristen reguler (6), Katolik reguler (6), dan Kristen pendidikan khusus (6). Tabel Kristen memakai 10 subelemen per fase; Katolik memakai 4 elemen per fase. Statusnya telah diubah menjadi `passed_visual` setelah koreksi.

## Perbaikan ditemukan pada 18 tabel

- Kristen reguler Fase A: tanda apostrof OCR yang tidak terdapat pada sumber dihapus. `–` pada Allah Penyelamat/Pembaru tetap dipertahankan.
- Katolik reguler Fase A–F: pengantar fase dipisahkan dari hasil OCR tabel yang terduplikasi; struktur empat elemen dipertahankan; tanda baca `;` dipulihkan berdasarkan pindaian, termasuk tabel yang bersambung pada halaman 21–22 dan 23–24.
- Katolik Fase C: nama tokoh, penggalan `me-nubuat-kan` pada gambar sumber, dan kalimat panjang tentang Yesus Kristus dipulihkan lengkap.
- Katolik Fase D: redaksi `aptis` pada salah satu sel yang terlihat demikian di sumber **dibiarkan apa adanya**, bukan diperbaiki otomatis menjadi `baptis` tanpa dasar. Frasa itu merupakan keunikan/salah ketik dokumen yang perlu ditinjau saat mengutip.
- Katolik Fase E: simbol kutip OCR yang menyusup dalam elemen Masyarakat dihapus.
- Katolik Fase F: baris Yesus Kristus bertanda `–`, bukan ada CP yang hilang.
- Kristen pendidikan khusus Fase B: usia mental `± 7` dan subelemen Masyarakat Majemuk dikoreksi; Allah Pembaru di sumber bertanda `–`.
- Kristen pendidikan khusus Fase C: usia mental `± 8`, kelanjutan sel Hakikat Manusia halaman 54–55, serta frasa *lingkungan hidup* dipulihkan.
- Kristen pendidikan khusus Fase D: redaksi Allah Pencipta dan bagian Hakikat Manusia yang berlanjut halaman 55–56 dikoreksi.
- Kristen pendidikan khusus Fase E: kalimat pemeliharaan Allah yang sempat masuk ke subelemen Allah Pencipta dihapus dari sel itu, tetap tersedia di sel Allah Pemelihara; batas fase E berakhir di halaman 57.
- Kristen pendidikan khusus Fase F: bagian Tanggung Jawab Manusia Terhadap Alam disambung dari halaman 58 ke 59.

Berkas audit rinci: `data/cp-2026-18-table-review.json`. Salinan semua transkripsi visual 2026 tersedia pada `data/cp-2026-visual-overrides.json` dan berasal dari hasil penelaahan terhadap gambar halaman asli.

## Jaminan dan keterbatasan

1. **Pencocokan 505 entri tahun 2025** adalah pemeriksaan kesetiaan terhadap *lapisan teks digital* PDF, bukan pembacaan manual visual seluruh halaman. Redaksi sumber yang tidak konsisten pada dua bagian fase F ditampilkan dengan catatan khusus.
2. **72 entri tahun 2026 sudah ditelaah dengan gambar sumber**, termasuk bagian tabel kompleks, tetapi status `passed_visual` merekam metode telaah yang dilakukan — bukan jaminan hukum bahwa tidak mungkin ada satu karakter yang terlewat. PDF sumber primer tetap tersedia melalui tautan rujukan untuk pengecekan.
3. **Keputusan BKPDM 021/2026** tentang Pendidikan Kepercayaan dan Budi Pekerti belum tersedia dalam database ini; jangan tampilkan hasil lama sebagai versi mutakhir.
4. **Workflow GitHub** hanya melakukan verifikasi dan tidak otomatis menimpa transkripsi hasil koreksi visual 2026. Semua pembaruan berikutnya harus menjaga status dan berkas koreksi hasil audit.
5. Tidak ada pengujian instalasi PWA menyeluruh pada semua model perangkat; uji aplikasi web dan PWA adalah ranah berbeda dengan audit redaksi database.

## Pengujian dapat diulang

```bash
python tests/check_data.py
python tests/audit_db.py
python scripts/verify_source_text.py --readonly --pdf2025 2025.pdf --pdf2026 2026.pdf --data data/cp.json
node --check app.js
```

Perlu menyediakan kedua sumber PDF asli pada nama path yang dipilih saat menjalankan verifikator. Sumber 2026 tetap berupa pindaian; status visual adalah hasil telaah isi, tidak dibuktikan melalui pencocokan byte-level OCR.
