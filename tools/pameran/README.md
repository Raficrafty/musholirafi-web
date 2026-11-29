# Generator halaman Pameran

Halaman pameran (`pameran.html`, `kursi-divantara.html`, `kursi-pinarak.html`, `kursi-srawung.html`), halaman pengalih `kursi-selonjor.html`, dan `assets/js/pameran-data.js` dibuat oleh skrip di folder ini. Situsnya sendiri tetap statis dan tidak punya build step. Skrip ini hanya dijalankan kalau isi pameran berubah.

## Berkas

- `chairs.py`: semua isi kursi (nama, filosofi, material, sambungan, anyaman, gambar kerja, rincian biaya, gambar suasana, sketsa). Ubah teks dan angka di sini.
- `gen_site.py`: merangkai HTML dari `chairs.py`. Header, footer, dan dialog diambil dari `karya.html`, jadi hasilnya selalu sama dengan situs.

## Cara menjalankan

Dari akar repo (butuh Python 3, tanpa paket tambahan):

```
python3 tools/pameran/gen_site.py
```

Kalau berhasil, skrip mencetak `selesai` dan menimpa enam berkas hasil. Jangan mengedit keenam berkas itu langsung, karena akan tertimpa saat generator dijalankan lagi. Kalau header atau footer di `karya.html` berubah, jalankan ulang generatornya supaya semua halaman ikut berubah.

## Aturan isi

- Label bukti: UKUR GK (diambil dari gambar kerja), UKUR 3D (diukur dari model), REFERENSI, ESTIMASI, dan HIPOTESIS.
- Tidak ada nama dosen, NIM, atau wajah pemilik di halaman pameran.
- Gambar suasana dibuat dengan AI (Gemini). Atas permintaan pemilik (29 November 2026) halaman tidak lagi memuat label atau catatan AI. Jangan menyebut gambar itu foto, dan jangan menambah label AI lagi tanpa izin pemilik.
- Kursi masih rancangan. Jangan menulis "sudah dibuat" sebelum ada foto kursi jadi.

## Menambah gambar suasana

1. Simpan dua berkas WebP di `assets/img/`: `pameran-suasana-<kunci>-m.webp` (lebar 1100 px, untuk galeri) dan `pameran-suasana-<kunci>-l.webp` (lebar 1900 px, untuk layar penuh).
2. Tambah satu entri di `SUASANA` pada `chairs.py` (lebar dan tinggi berkas besar, keterangan pendek, teks alternatif) dan masukkan kuncinya ke `SUASANA_URUT`.
3. Kalau gambarnya mau tampil di halaman kursi tertentu, masukkan kuncinya ke daftar `suasana` kursi itu.
4. Jalankan generatornya.

## Mengganti nama kursi

Kursi pertama bernama Selonjor sampai 29 November 2026, lalu menjadi Divantara. Kalau nama berganti lagi:

1. Ubah `slug` dan `nama` kursi di `chairs.py`, lalu ganti penyebutan namanya di teks (kata kerja "selonjor" huruf kecil tidak ikut diganti). Ganti juga kunci kursi di `gen_site.py` (`TOGGLE`, `ALT_POSTER`, `PLACES`, dan pengecekan `c["slug"] ==`).
2. Ganti nama berkas `assets/model/<slug>.json` (isi `slug` dan nama grup di dalamnya ikut diganti), `assets/img/pameran-<slug>.webp`, `pameran-og-<slug>.jpg`, dan `pameran-sketsa-<slug>.webp`. Gambar bagikan dibuat ulang karena memuat nama.
3. Ganti token dan pemilih CSS: `--k-<slug>-a` dan `-b`, `[data-chair="<slug>"]`, `.p-<slug>` di `pameran.css`, dan `--pp-*` di `pameran-pintu.css`. Perbarui kartu di `karya.html`, `sitemap.xml`, dan entri `works` di `data.js`.
4. Halaman pengalih `pindah_page()` di `gen_site.py` mengarahkan alamat lama ke alamat baru. Sesuaikan alamatnya, lalu jalankan generatornya.
5. Tulisan nama di kop lembar gambar kerja ada di dalam gambarnya, jadi ganti lewat gambar (atau ekspor ulang dari CAD).
6. Ukuran judul besar di bagian atas halaman kursi diatur variabel `--nm-size` pada `.stage` di `pameran.css`. Nama yang panjang atau kursi yang tinggi bisa menutupi huruf terakhir judul di layar laptop. Kalau itu terjadi, tambahkan satu baris `[data-chair="<slug>"] .stage{--nm-size:...}` di blok `min-width:981px` (contohnya Divantara dan Pinarak), lalu cek di lebar 768, 1280, dan 1440 px. Di layar 980 px ke bawah, kursi 3D otomatis mulai tepat di bawah judul.
