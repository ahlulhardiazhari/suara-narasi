# Suara Narasi

Aplikasi web yang mengubah naskah Bahasa Indonesia menjadi suara narasi (WAV) dan subtitel (SRT).
Suara dibuat di perangkat pemakai. Naskah tidak dikirim ke server.

## Cara memakai

1. Buka alamat aplikasi di Chrome. Pemakaian pertama mengunduh mesin suara sekitar 160 MB, sebaiknya memakai Wi-Fi.
2. Tempel naskah, pilih suara, mutu, dan tempo.
3. Buka "Periksa cara baca" untuk melihat pembacaan angka dan singkatan. Betulkan lewat "Kamus pengucapan" bila perlu.
4. Tekan "Buat suara", dengarkan, lalu unduh WAV dan SRT.

## Isi

| Berkas | Fungsi |
| --- | --- |
| `index.html` | Tampilan aplikasi |
| `teks-id.js` | Mengubah angka, rupiah, tanggal, jam, dan singkatan menjadi kata |
| `pekerja.js` | Menjalankan mesin suara di latar belakang |
| `sw.js` | Menyimpan aplikasi agar dapat dipakai tanpa internet |
| `model/` | Supertonic 3 (versi int8 dari proyek sherpa-onnx) |
| `mesin/` | ONNX Runtime Web 1.31.1 |

## Lisensi pihak ketiga

- Model Supertonic 3, Supertone Inc.: [BigScience Open RAIL-M](lisensi/MODEL-OpenRAIL-M.txt). Siapa pun yang memakai atau menyebarkan ulang model ini terikat pada pembatasan pemakaian di Lampiran A, termasuk kewajiban menyatakan bahwa isinya dibuat mesin. Berkas model merupakan versi yang dikuantisasi ke int8 oleh proyek sherpa-onnx, bukan berkas asli.
- Kode contoh Supertonic: [MIT](lisensi/SUPERTONIC-KODE-MIT.txt). Alur di `pekerja.js` mengikuti contoh tersebut.
- ONNX Runtime Web: [MIT](lisensi/ONNXRUNTIME-MIT.txt).

Keterangan yang disarankan pada video: "Narasi video ini menggunakan suara buatan (AI)."
