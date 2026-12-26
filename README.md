# Ketuk

**Tap. Pay. The books close themselves.**

Aplikasi kasir (POS) untuk kafe dan warung. Pesanan diketuk di tablet, pembayaran tunai, QRIS, atau kartu selesai dalam beberapa detik, pesanan langsung masuk antrean bar dan dapur, stok bahan berkurang sendiri, dan setiap malam laporan harian terkirim ke WhatsApp pemilik tanpa ada yang perlu merekap.

**Live demo: [ketuk.adfastones.com](https://ketuk.adfastones.com)**

![Ketuk: layar kasir Kedai Teduh](docs/screenshots/01-kasir.png)

> **Concept project.** Ketuk dibuat oleh [ADFA STONES](https://adfastones.com) sebagai contoh layanan sistem kasir. Kedai Teduh, kafe di Malang yang tampil di sini, bukan usaha sungguhan. Semua transaksi, QRIS, dan pesan WhatsApp hanya simulasi.

## 🇬🇧 In English

Ketuk is a point-of-sale app for cafés and small eateries. The cashier taps items on a tablet, takes cash, QRIS or card in seconds, and the order lands in the bar and kitchen queue. Ingredient stock is deducted from each item's recipe, and every night at 22:05 a daily report goes to the owner's WhatsApp, even if nobody remembers to close the register.

It is a concept project by [ADFA STONES](https://adfastones.com). The café, Kedai Teduh in Malang, is fictional and every transaction is simulated. Thirty days of sales are generated in the browser from each date, so the reports always look alive without a server. Switch to English with the `ENG` button, or open [the English view](https://ketuk.adfastones.com/?lang=en) directly.

## Masalah yang dijawab

Di banyak kafe kecil, kasir mencatat di buku atau aplikasi kasir yang hanya mencatat. Pemilik baru tahu omzet setelah menelepon kasir malam hari, stok susu habis di tengah jam ramai, dan selisih uang di laci baru ketahuan minggu depan.

| Pertanyaan sehari-hari | Jawaban di Ketuk |
| --- | --- |
| Berapa yang harus dibayar pelanggan? | Subtotal, happy hour otomatis, promo, PB1, service charge, dan pembulatan dihitung sekali ketuk |
| Kembaliannya berapa? | Tombol uang pas dan pecahan yang paling mungkin, kembalian tampil besar |
| Pesanan meja 6 sudah dibuat belum? | Antrean bar dan dapur dengan status Baru, Dibuat, Siap, dan penanda pesanan yang terlambat |
| Apa yang hampir habis? | Stok bahan dihitung dari resep, lengkap dengan perkiraan jam habis; menu yang bahannya kurang otomatis tidak bisa dipesan |
| Hari ini laku berapa, dan bagaimana dibanding minggu lalu? | Laporan harian live: penjualan bersih, laba kotor, jam tersibuk, menu terlaris, metode bayar, dan catatan otomatis |
| Uang di laci pas atau tidak? | Tutup kasir dengan hitung pecahan, selisih langsung terlihat dan ikut terkirim ke pemilik |

## Fitur

- **Layar kasir untuk tablet dan HP.** Kategori, pencarian (tekan `/`), pilihan suhu, tingkat manis, level pedas, tambahan, dan catatan per item. Di HP, pesanan berubah jadi lembar bawah dengan tombol bayar yang selalu terlihat.
- **Tiga jenis pesanan.** Makan di sini (dengan nomor meja), bawa pulang, dan ojol dengan harga +20% yang dibayar lewat aplikasi.
- **Bill terbuka.** Simpan pesanan meja yang belum bayar, lanjutkan kapan saja.
- **Promo yang masuk akal.** Happy hour kopi 20% berlaku otomatis pukul 14.00 sampai 16.00, diskon pelajar dengan batas maksimal, voucher dengan minimal belanja. Tombol promo menjelaskan sendiri kenapa tidak bisa dipakai.
- **Pembayaran.** Tunai dengan keypad dan saran nominal, QRIS dengan kode QR simulasi dan hitung mundur, kartu lewat mesin EDC.
- **Struk.** Gaya kertas thermal 58 mm, bisa dicetak atau dikirim lewat WhatsApp.
- **Antrean bar dan dapur.** Tiket dipisah per stasiun, warna berubah saat pesanan menunggu terlalu lama.
- **Riwayat dan pembatalan.** Cari transaksi menurut nomor, nama, atau meja; cetak ulang struk; batalkan dengan alasan yang tercatat di laporan.
- **Stok bahan.** 21 bahan dengan resep per menu, perkiraan jam habis, dan tombol barang masuk.
- **Laporan harian otomatis.** Grafik 30 hari yang sekaligus menjadi pemilih tanggal, KPI dengan pembanding hari yang sama minggu lalu, penjualan per jam, rincian uang dari penjualan kotor sampai laba kotor, dan pratinjau pesan WhatsApp yang diterima pemilik. Bisa dicetak atau disimpan sebagai PDF.
- **Tutup kasir.** Hitung uang per pecahan, lihat selisih, lalu kirim laporan.
- **Tetap jalan saat internet putus.** Bisa dipasang sebagai aplikasi (PWA) dan dibuka tanpa koneksi.
- **Dua bahasa** (Indonesia dan Inggris), tema terang dan gelap.

| QRIS | Laporan harian |
| --- | --- |
| ![Pembayaran QRIS simulasi](docs/screenshots/02-qris.png) | ![Laporan harian](docs/screenshots/03-laporan.png) |

| Antrean bar & dapur | Tutup kasir dan laporan ke WhatsApp |
| --- | --- |
| ![Antrean bar dan dapur](docs/screenshots/04-antrean.png) | ![Tutup kasir](docs/screenshots/05-tutup-kasir.png) |

![Tampilan di HP](docs/screenshots/07-hp.png)

Tampilan tablet dengan tema gelap dan bahasa Inggris ada di [docs/screenshots/06-tablet-gelap-en.png](docs/screenshots/06-tablet-gelap-en.png).

## Cara mencoba

1. Ketuk beberapa menu. Item dengan pilihan membuka detail dulu.
2. Pilih meja, lalu tekan **Bayar**. Coba QRIS dan tekan **Simulasikan pembayaran masuk**.
3. Buka **Pesanan** untuk melihat tiket Anda di antrean bar dan dapur.
4. Buka **Laporan**, lalu **Tutup kasir & kirim laporan** untuk melihat pesan yang diterima pemilik.
5. Data demo tersimpan di browser. Untuk mengulang, buka **Pengaturan** lalu **Ulang data demo**.

## Dari mana datanya

Tidak ada server dan tidak ada database. Transaksi Kedai Teduh dibangkitkan dari tanggalnya sendiri dengan generator acak berbenih, jadi tanggal yang sama selalu menghasilkan transaksi yang sama. Saat demo dibuka, transaksi hari ini diisi sampai jam sekarang (WIB), lalu transaksi Anda ditambahkan di atasnya.

Pola yang ditanamkan dibuat mirip kafe sungguhan:

- ramai saat sarapan, makan siang, sore, dan malam; akhir pekan dan tanggal gajian lebih ramai;
- pagi lebih banyak kopi tubruk dan nasi pecel, siang teh manis dan rawon, malam wedang jahe dan nasi goreng;
- minuman es lebih laku siang dan sore;
- croissant dipanggang terbatas, jadi sering habis sore hari di akhir pekan;
- setiap penjualan memakai bahan sesuai resep, dan menu tidak terjual bila bahannya habis.

Pada proyek nyata, bagian ini diganti dengan database pemilik usaha, pembayaran QRIS dari penyedia pembayaran resmi, printer struk Bluetooth, dan pengiriman WhatsApp lewat API. Tampilan dan perhitungannya tetap sama.

## Perhitungan

Urutan hitung mengikuti kebiasaan kasir di Indonesia: subtotal, diskon, service charge (hanya makan di tempat), PB1 10% dari subtotal setelah diskon dan service, lalu pembulatan ke Rp100 terdekat. HPP setiap menu dihitung dari harga bahan di resep ditambah biaya kemasan, sehingga laba kotor di laporan bisa ditelusuri sampai per gram kopi.

Semua aturan ini ada di `src/lib/cart.ts` dan diuji di `tests/`.

## Struktur

```
src/
  data/        menu, resep, dan bahan
  lib/         perhitungan pesanan, data contoh, stok, laporan, teks dua bahasa
  components/  kasir, pembayaran, struk, antrean, laporan, stok, tutup kasir
public/sw.js   service worker untuk mode offline
tests/         tes perhitungan, data, alur kasir, dan teks
```

## Stack

- React 19 dan TypeScript, dibangun dengan Vite
- CSS biasa dengan design token, font Figtree di-host sendiri
- Grafik SVG buatan sendiri, QR code dengan `uqr`
- PWA dengan service worker, tanpa tracker dan tanpa cookie, Content Security Policy yang ketat
- Deploy di Vercel

## Menjalankan di komputer sendiri

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # tes perhitungan, data, alur kasir, dan teks
npm run typecheck
npm run build
```

Butuh Node.js 22 atau lebih baru.

## Lisensi

Hak cipta dilindungi, bukan open source. Lihat [LICENSE](LICENSE).
