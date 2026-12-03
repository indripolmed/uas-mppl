# UAS MPPL Online · Politeknik Negeri Medan

Web ujian statis (GitHub Pages) dengan database Google Sheet (Google Apps Script).

**Fitur:** timer 45 menit berbasis waktu server (aman dari refresh) · teks soal tidak bisa disalin · essay tidak bisa ditempel · koreksi pilihan ganda di server (kunci tidak ada di kode web) · satu NIM satu kali kumpul · pencatatan pindah tab dan percobaan tempel · watermark nama + NIM · auto-submit saat waktu habis · draf tersimpan di perangkat · palet warna logo Polmed.

## Struktur
| Berkas | Fungsi |
|---|---|
| `index.html` | Halaman ujian |
| `soal.js` | Bank soal (ubah soal di sini). Tanpa kunci jawaban |
| `config.js` | Tempat menaruh URL web app Apps Script |
| `logo.png` | Logo Polmed |
| `apps-script/Code.gs` | Backend untuk Google Sheet |

## Pemasangan
1. **Google Sheet:** buat spreadsheet baru > *Extensions > Apps Script* > tempel isi `apps-script/Code.gs` > simpan.
2. Jalankan fungsi `setup` sekali (izinkan akses). Akan terbentuk sheet `Jawaban`, `Sesi`, `Kunci`.
3. Isi sheet **Kunci** kolom B (B2:B16) dengan huruf A/B/C/D untuk soal 1 sampai 15.
4. *Deploy > New deployment > Web app*: **Execute as: Me**, **Who has access: Anyone** > Deploy > salin URL berakhiran `/exec`.
5. Tempel URL itu ke `config.js` (`scriptURL`).
6. Unggah semua berkas ke repositori GitHub (tanpa folder `apps-script` juga boleh), lalu *Settings > Pages > Deploy from branch > main / root*.
7. Bagikan tautan `https://<akun>.github.io/<repo>/` kepada mahasiswa.

Mengubah durasi: samakan `durasiMenit` di `soal.js` dan `DURASI_MENIT` di `Code.gs`. Setelah mengubah `Code.gs`, lakukan *Deploy > Manage deployments > Edit > New version*.

## Penilaian
Sheet `Jawaban` memuat skor PG otomatis. Isi kolom `Nilai E1` sampai `Nilai E5` secara manual; kolom `Total` dihitung otomatis.

## Catatan keamanan
Proteksi salin/tempel dan deteksi pindah tab berjalan di sisi browser, sehingga bersifat pencegahan dan tidak mutlak (tangkapan layar atau perangkat kedua tidak dapat dicegah). Karena itu ujian tetap sebaiknya diawasi lewat Google Meet. Jangan menaruh kunci jawaban di repositori publik.
