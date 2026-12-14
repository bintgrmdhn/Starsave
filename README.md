<p align="center"><img src="logo.png" alt="Starsave" width="120"></p>

# Starsave

Aplikasi pencatat keuangan pribadi (web). Semua data tersimpan di browser (localStorage), tanpa server.

## Menjalankan
Kamera (Scanner) dan beberapa fitur browser butuh `https` atau `localhost`, jadi jalankan lewat server lokal:

```
cd starsave
python3 -m http.server 8080
# buka http://localhost:8080
```

Untuk online, unggah isi folder ini ke hosting statis apa pun (Netlify, Vercel, GitHub Pages, Cloudflare Pages).
Akun demo: `demo@starsave.app` / `starsave123` (dibuat otomatis di browser).

## Struktur
- `index.html`  : markup (landing, masuk/daftar, dashboard, dialog)
- `style.css`   : seluruh gaya (tema terang/gelap, tampilan HP dan desktop)
- `app.js`      : seluruh logika (akun lokal, transaksi, budget, goals, aset, laporan, ekspor, scanner, STARC, bahasa ID/EN)

## Fitur
Dashboard, Transaksi, Ringkasan, Budget per kategori, Goals dengan milestone, Aset, Laporan,
Ekspor (PDF, Excel, CSV, cadangan JSON), Impor cadangan, Scanner struk, STARC (asisten), Panduan,
mode gelap, bahasa Indonesia/English, tampilan desktop dengan sidebar ikon.

## Yang berbeda dari versi di claude.ai
Dua hal di bawah dulu memakai kemampuan khusus claude.ai dan tidak ada di hosting biasa:
- **Scanner struk**: kamera dan foto tetap jalan, tetapi pembacaan otomatis (OCR) tidak ada. Formulir terbuka kosong untuk diisi manual.
- **STARC**: berjalan di **mode dasar** (perintah sederhana: catat pengeluaran, saldo, buka halaman). Versi penuh butuh AI di server.
- **Ekspor file**: memakai unduhan browser biasa (sudah disiapkan lewat `window.STARSAVE_STANDALONE` di `index.html`).
- Excel dan PDF memuat pustaka SheetJS dan jsPDF dari cdnjs saat pertama dipakai (butuh internet).

## Batasan saat ini
- Akun dan password hanya tersimpan di browser itu (hash SHA-256 + salt, bukan keamanan server). Tidak bisa masuk dari perangkat lain.
- Login Google dan "Lupa password" belum aktif (butuh server).
- Data tidak tersinkron antar perangkat. Gunakan Ekspor, Cadangan data (.json), lalu Impor di perangkat lain.

## Langkah berikutnya yang disarankan
1. Backend akun dan database (Supabase atau Firebase): login Google, reset password, sinkronisasi.
2. OCR struk dan STARC lewat server (API AI dengan kunci di server, jangan di browser).
3. Harga otomatis untuk aset (emas, saham, kripto).
4. PWA (manifest + service worker) agar bisa dipasang di HP dan jalan offline.

## Tampilan
- Tema Cloud Glass (terang dan gelap): `glass.css`
- Motion layer: `motion.js`, `fx.js`, `fx.css`
- Foto profil custom: `avatar.js`
- Logo dan brand mark: `logo.png`, `brand.css`
