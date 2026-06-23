# JALANKU — Jaringan Aspirasi Layanan Infrastruktur Kota Medan

Website pelaporan infrastruktur kota untuk warga Kota Medan. Warga dapat melaporkan masalah jalan, lampu jalan, drainase, dan trotoar secara langsung, sementara petugas dapat meninjau dan memvalidasi laporan tersebut melalui dashboard khusus.

## Demo

Buka `index.html` di browser, atau aktifkan GitHub Pages pada repo ini (lihat bagian [Deploy ke GitHub Pages](#deploy-ke-github-pages) di bawah).

## Struktur halaman

| File | Keterangan |
|---|---|
| `index.html` | Landing page — pemilihan peran (Warga / Petugas) |
| `home.html` | Beranda warga — hero, statistik, cara kerja |
| `about.html` | Tentang JALANKU |
| `lapor.html` | Form buat laporan (warga) |
| `daftar-laporan.html` | Daftar & lacak laporan publik (warga) |
| `login-petugas.html` | Login petugas |
| `dashboard-petugas.html` | Dashboard validasi laporan (petugas) |
| `style.css` | Stylesheet bersama seluruh halaman |
| `app.js` | Logic bersama: data, storage, notifikasi |
| `logo.png` | Logo JALANKU di navbar — **ganti dengan logo Anda sendiri** |

## Login demo petugas

```
Username: petugas
Password: medan123
```

Ubah kredensial ini di `app.js` pada bagian `PETUGAS_ACCOUNTS` sebelum dipakai secara nyata.

## Cara menjalankan secara lokal

Karena seluruh halaman saling terhubung lewat link relatif dan file `app.js`/`style.css` bersama, jalankan lewat local server sederhana (jangan dobel klik file satu-satu dari file explorer):

```bash
# Python
python3 -m http.server 8000

# atau Node.js
npx serve .
```

Lalu buka `http://localhost:8000` di browser.

## Penyimpanan data

Project ini **tidak memakai backend/database** — seluruh data laporan, notifikasi, dan sesi login disimpan di `localStorage`/`sessionStorage` browser pengguna. Konsekuensinya:

- Cocok untuk demo, prototipe, dan tugas kuliah.
- Laporan yang dibuat warga **hanya terlihat di browser/device yang sama**. Warga dan petugas harus mengakses dari browser yang sama agar data nyambung (misal: keduanya dibuka dari laptop yang sama saat demo).
- Untuk implementasi nyata multi-pengguna, perlu ditambahkan backend (misalnya PHP + database, atau Firebase) yang menggantikan fungsi-fungsi storage di `app.js`.

## Mengganti logo

Ganti file `logo.png` dengan logo Anda sendiri (disarankan rasio 1:1, format PNG transparan). Jika file `logo.png` tidak ditemukan, navbar otomatis menampilkan fallback teks "JK".

## Deploy ke GitHub Pages

1. Push seluruh isi folder ini ke repository GitHub Anda.
2. Buka **Settings → Pages** di repo tersebut.
3. Pilih source: `Deploy from a branch`, branch `main`, folder `/ (root)`.
4. Tunggu beberapa menit, lalu situs akan dapat diakses di `https://<username>.github.io/<nama-repo>/`.

## Lisensi

Bebas digunakan dan dimodifikasi untuk keperluan pembelajaran/non-komersial.
