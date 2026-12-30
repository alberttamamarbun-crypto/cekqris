# CekQRIS

Pemeriksa isi kode QR di browser: memindai kode QR lewat kamera atau gambar unggahan, membaca data QRIS (EMVCo TLV + CRC16-CCITT-FALSE), dan menandai ciri mencurigakan pada tautan tanpa membuka atau mengambil isinya.

## Fitur

- **Pindai QR** dengan kamera (`Html5Qrcode`) atau unggah gambar QR.
- **Pembaca QRIS**: parser TLV EMVCo yang ketat, validasi CRC16-CCITT-FALSE, tag wajib, dan template bersarang. Data rusak ditolak utuh, bukan ditampilkan sebagian.
- **Ringkasan QRIS**: merchant, kota, nominal, jenis (QRIS Statis/Dinamis), lalu pertanyaan konfirmasi Ya/Tidak.
- **Pemeriksa tautan lokal** (tanpa membuka tautan/`fetch`): menandai HTTP, alamat IP, punycode (`xn--`), pemendek tautan, `@` sebelum domain, berkas `.apk`, dan domain mirip bank/e-wallet populer di Indonesia, lengkap dengan alasan tiap tanda.
- **Cek Pesan**: tempel pesan WhatsApp/SMS untuk diperiksa dengan aturan lokal (desakan, janji hadiah, permintaan OTP/PIN/kata sandi, berkas/pemasangan APK, dan tautan). Tautan di dalam pesan diperiksa memakai pemeriksa tautan yang sama; setiap tanda ditampilkan beserta alasannya. Pesan tidak disimpan atau dikirim.
- **Sudah Terlanjur Tertipu**: pilih kejadian (klik tautan, pasang APK, beri OTP, transfer dana) untuk melihat langkah darurat sesuai kejadian dan draf kronologi yang bisa diisi lalu disalin. Semua berjalan di perangkat dan tidak disimpan.
- **Halaman**: Beranda, Cek Pesan, Hasil, Sudah Terlanjur Tertipu (langkah penanganan + tautan `iasc.ojk.go.id`), dan Privasi.
- **PWA**: dapat dipasang di perangkat dan dibuka offline (aset di-precache oleh service worker).
- Teks ditampilkan dengan `textContent`; tautan tidak pernah dibuka otomatis.

## Cara Menjalankan

```bash
npm install
npm run dev       # server pengembangan
npm run test      # unit test (Vitest)
npm run build     # typecheck + build produksi ke dist/
npm run preview   # pratinjau hasil build
```

Kamera memerlukan konteks aman: `http://localhost` saat pengembangan atau HTTPS saat di-deploy.

## Deploy ke Vercel

1. Unggah repositori ke GitHub/GitLab, lalu impor proyek di dashboard Vercel.
2. Atau lewat CLI:

   ```bash
   npm install -g vercel
   vercel
   ```

3. Pengaturan proyek:
   - Framework Preset: **Vite**
   - Build Command: `npm run build`
   - Output Directory: `dist`
4. Aplikasi memakai routing hash (`#/hasil`, `#/tertipu`, `#/privasi`), jadi tidak perlu aturan rewrite tambahan.
5. Vercel menyajikan HTTPS secara default sehingga kamera dan service worker PWA berfungsi.

## Batasan

- Pemeriksaan hanya berdasarkan isi kode QR yang diberikan; aplikasi tidak memverifikasi merchant ke penyelenggara QRIS, bank, atau e-wallet, dan tidak membuka tautan yang ditemukan.
- Deteksi domain mirip memakai heuristik (kemiripan nama, normalisasi angka, dan selisih satu huruf); bisa saja salah tandai atau melewatkan domain.
- Pemeriksa tautan hanya memeriksa URL `http://`, `https://`, dan `www.`; skema lain ditampilkan sebagai teks.
- Cek Pesan memakai aturan kata kunci dan pola lokal; bisa saja melewatkan pesan penipuan atau menandai pesan biasa. Bila tidak ada tanda, itu belum berarti pesan bebas risiko.
- Bila tidak ada tanda, itu bukan jaminan bebas risiko.
- Hasil pindai, teks pesan, pilihan kejadian, dan draf kronologi tidak disimpan permanen; memuat ulang atau berpindah halaman menghapusnya. Draf kronologi hanya disalin ke papan klip saat tombol salin ditekan.
- Mode offline hanya mencakup aset yang sudah di-precache; pemindaian kamera tetap butuh izin browser dan perangkat berkamera.
- Tidak ada backend, analitik, atau unggah gambar ke server.

## Tempat Screenshot

Simpan tangkapan layar di `docs/screenshots/` dengan nama berkas berikut agar tampil di README:

| Halaman | Berkas |
| --- | --- |
| Beranda | `docs/screenshots/beranda.png` |
| Hasil QRIS | `docs/screenshots/hasil-qris.png` |
| Hasil tautan | `docs/screenshots/hasil-tautan.png` |
| Sudah Terlanjur Tertipu | `docs/screenshots/terlanjur-tertipu.png` |
| Privasi | `docs/screenshots/privasi.png` |

Contoh penempatan:

```markdown
![Beranda](docs/screenshots/beranda.png)
![Hasil QRIS](docs/screenshots/hasil-qris.png)
![Hasil tautan](docs/screenshots/hasil-tautan.png)
```
