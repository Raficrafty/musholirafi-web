# CLAUDE.md · Website musholirafi.my.id (v3)

File ini dibaca otomatis oleh Claude Code setiap kali sesi dibuka di repo ini. Di claude.ai, pemilik mengunggah ZIP repo dari GitHub dan Claude membaca file ini lebih dulu. Isinya konteks permanen, jadi pemilik tidak perlu menjelaskan ulang dari nol.

## Pemilik
- Musholi Rafi (nama lengkap Musholi Rafi Nurtova, panggilan Rafi), mahasiswa Program Studi Desain Interior ISI Yogyakarta.
- Mimpi: menjadi dosen lalu profesor. Khawatir teknologi dan AI membuat orang malas berpikir.
- Kekuatan: berpikir kritis, rasional, dan berbasis data di lingkungan kampus seni yang banyak berangkat dari rasa.
- Menjual ilmu: modul, buku (penulis pemula, terbit mandiri, belum di penerbit besar), jurnal, dan bimbel privat lewat Discord (ergonomi, software desain, AI, cara belajar).
- Toko lama di Lynk (lynk.id/catatankuliah.di). Newsletter Catatan Rafi sekarang lewat Google Sheet milik pemilik (lihat bagian Newsletter dan kode promo). Halaman Substack lama (musholirafi.substack.com) masih ditautkan sebagai profil. LinkedIn: linkedin.com/in/musholirafi.

## Pasar dan pesan utama
- Target 90 persen mahasiswa Desain Interior ISI Yogyakarta (semua angkatan) dan dosennya, 10 persen publik.
- Pesan utama: "Desain pakai rasa. Jelaskan pakai data."
- Sistem nilai: beri manfaat dulu (catatan dan modul gratis), lalu orang membeli sebagai bentuk dukungan.
- Strategi lengkap (SWOT, segmentasi, saluran) ada di `STRATEGI-SWOT.md` di luar folder situs.

## Struktur repo
- Website dibagi per halaman (sejak November 2026, setelah masukan teman bahwa satu halaman panjang terlalu melelahkan di HP). Fondasi utamanya ruang belajar mahasiswa. Toko, bimbel, dan karya adalah pendukung.
  - `index.html`: beranda pendek. Pembuka, edisi musim, kartu pintu ke tiap halaman (`#mulai`), dan newsletter. Di bawah kartu pintu ada dua pintu lebar (`.door-wide`): Materi premium (`.prem-door`, ke `materi-premium.html`) lalu Jasa pembuatan website.
  - `belajar.html`: bantuan per topik (`#bantu`), belajar gratis (`#belajar`), dan lembar rasa dan data (`#posisi`).
  - `karya.html`: karya dan riset. `bimbel.html`: bimbel Discord dan testimoni.
  - `jasa-website.html`: jasa pembuatan website (paket Santai, Reguler, Kilat, kegunaan, contoh, FAQ). Harga ditulis langsung di HTML, bukan di data.js. Tidak masuk menu utama, ditautkan dari pintu lebar di beranda (`.door-wide`) dan ajakan di bawah karya. Gambar contoh `assets/img/jasa-contoh-beranda.webp` adalah tangkapan layar beranda, perbarui kalau beranda berubah banyak.
  - `materi-premium.html`: pintu ke semua materi premium (sekarang hanya Bahasa Inggris yang tersedia, mata kuliah lain tampil "Sedang kusiapkan" dengan tombol Kabari aku lewat `data-wa`). Teksnya ditulis langsung di HTML.
  - `belajar-inggris.html`: paket Bahasa Inggris (preview gratis, harga, cara bayar, pembuka kode). Isi berbayar tersimpan terenkripsi di `assets/data/inggris.enc.json` dan dibuka `assets/js/inggris.js` lewat kode akses; tema materi mengikuti tombol tema website. Produknya `inggris-tense-uts` di data.js punya isian `page`.
  - `toko.html`: toko (`#toko`), Catatan Semester 1 (`#maba`), buku, cara pesan, dan FAQ.
  - `tentang.html`: cerita singkat, kolase, galeri cerita foto, sedang dikerjakan, denah ilmu, dan alat kerja.
  - `pameran-semester-3.html`: halaman Pameran Semester 3 (kartu karya AURANDA dan enam langkah cara menjelajah). Kode QR dihapus atas permintaan pemilik (27 November 2026) karena di HP tombol Mulai tur 3D langsung membuka tur. Dibuka dari tombol "Semester 3" di blok `#pameran` pada `karya.html`. Blok yang sama juga memuat kartu "Pameran tiga kursi" (lihat di bawah), jadi kalimat pengantarnya berbunyi "Pilih pamerannya", bukan "Pilih semesternya". Memakai header, footer, keranjang, dan dialog yang sama seperti halaman lain. Angka di kartunya (13 titik lihat, 14 ruang, 16 gambar render) ditulis langsung di HTML, perbarui kalau isi tur berubah.
  - `tur-auranda.html`: tur 3D rumah AURANDA (Street View dari render, denah mini di kanan atas, kartu keterangan ruang, alat ukur, pintu yang terbuka berisi cahaya saat pindah ruang, TV dan kipas yang bisa dinyalakan, Gerak HP lewat sensor gerak, kartu "Foto menyusul" untuk ruang yang belum punya foto). Ini halaman aplikasi layar penuh, jadi SATU-SATUNYA halaman yang sengaja tidak memakai header, footer, keranjang, dan dialog situs. Script kecil di `<head>`, token warna dan font dari `style.css`, serta aturan tampilan HP tetap berlaku. Tidak menyimpan apa pun di browser dan tidak memanggil server lain.
    - `assets/js/tur.js`: mesin tur (foto dengan geser dan zoom, panorama 360 derajat lewat WebGL, denah SVG, ukur). `assets/css/tur.css`: gayanya. Dua-duanya tidak perlu diedit untuk menambah isi.
    - `assets/js/tur-data.js`: isi tur yang aman diedit tangan (titik lihat, keterangan ruang, lingkaran pindah, `pintu` di lingkaran pindah, `fx` untuk TV dan kipas, penanda ukuran). Petunjuk menambah foto, pintu, TV, kipas, dan panorama ada di komentar paling atas file itu dan di PANDUAN.md bagian 13. Alamat lama `#deck` dialihkan ke `teras-kayu` lewat `alias`, dan nama file gambar teras masih berawalan `deck-` supaya tidak perlu diunggah ulang.
    - `assets/js/tur-model.js`: bentuk denah (dinding, pintu, jendela, perabot) hasil ekspor otomatis dari model SketchUp. Jangan diedit tangan, minta Claude membuatnya ulang kalau model berubah.
    - `assets/img/tur/`: render (lebar 2400 px, plus versi kecil berakhiran `-s.webp`). `assets/img/tur/fx/`: potongan gambar kipas angin untuk animasi putar. `assets/img/qr-tur-auranda.svg` dan `.png` sudah tidak dipakai dan boleh dihapus. `auranda-tur-cover.webp`: sampul di halaman pameran. `auranda-tur-og.jpg`: gambar bagikan (1200 × 630).
    - Nama keluarga dan alamat klien AURANDA tidak boleh muncul di situs, tur, data, atau repo publik ini.
    - Bahasa di tur dan halaman pamerannya memakai kata sehari-hari: "titik lihat" (bukan titik pandang), "teras kayu" (bukan deck). Atas permintaan pemilik (27 November 2026) catatan "visualisasi AI" dihapus dari tur dan dari `pameran-semester-3.html`. Jangan menambahkannya lagi tanpa izin pemilik.
    - Cara kerja pintu: isinya cahaya saja (putih, hangat di suasana malam), bukan ruang tujuan, karena sudut ambil gambar tiap ruang berbeda dan ruang tujuan yang terlihat di balik pintu membuat rumah tampak melayang. Setelah pintu terbuka, kamera masuk ke dalam cahaya lalu ruang berikutnya muncul. Gerak dibuat halus dan tidak boleh mengagetkan.
    - Gerak HP memakai sensor gerak (`deviceorientation`). Di iPhone, izinnya diminta lewat `DeviceOrientationEvent.requestPermission()` dari ketukan tombol. Tombolnya hanya tampil di perangkat sentuh yang punya sensor. Penghalusan geraknya dijalankan per frame layar. Diuji hanya dengan emulasi sensor di Chromium, belum di HP sungguhan.
  - Pameran tiga kursi (sejak 28 November 2026): `pameran.html` (galeri), `kursi-divantara.html`, `kursi-pinarak.html`, `kursi-srawung.html`. Dibuka dari kartu "Pameran tiga kursi" di blok `#pameran` pada `karya.html` (di bawah kartu AURANDA) dan dari tab "Pameran" di atas halaman Karya. Kursi pertama bernama Selonjor sampai 29 November 2026, lalu diganti menjadi Divantara sesuai konsep Divantara Yutori di PowerPoint tugas Desain Mebel I. `kursi-selonjor.html` sekarang hanya halaman pengalih ke `kursi-divantara.html` (tidak masuk sitemap, noindex), dibuat generator juga, jangan dihapus supaya tautan lama tetap bekerja. Kelima halaman ini DIBUAT oleh `tools/pameran/gen_site.py` dari isi di `tools/pameran/chairs.py`. Ubah isinya di `chairs.py`, lalu jalankan `python3 tools/pameran/gen_site.py` dari akar repo. Jangan mengedit HTML hasilnya langsung, karena tertimpa. Header, footer, dan dialog diambil dari `karya.html`, jadi kalau itu berubah jalankan ulang generatornya. Cara lengkap ada di `tools/pameran/README.md`.
  - Gaya pameran: `assets/css/pameran.css` (galeri dan halaman kursi) dan `assets/css/pameran-pintu.css` (tab dan kartu pintu, hanya dimuat `karya.html`). Kelas `.pameran` di `style.css` dipakai blok Pameran di `karya.html`, jadi `<main>` galeri memakai kelas `pameran-kursi` supaya tidak bentrok. Ukuran judul besar di bagian atas halaman kursi diatur variabel `--nm-size` pada `.stage`. Divantara dan Pinarak memakai judul lebih kecil di layar lebar supaya huruf terakhirnya tidak tertutup kursi 3D (cara menambah aturan serupa ada di `tools/pameran/README.md` butir 6). Kode: `assets/js/pameran-3d.js` (penampil 3D, three.js r149 lokal di `assets/vendor/three.min.js`), `pameran-sambungan.js` (animasi sambungan), `pameran.js` (bab, rakit, anyaman, gambar kerja, biaya), `pameran-suasana.js` (penampil gambar suasana), `pameran-data.js` (dibuat generator). Model 3D di `assets/model/*.json`, tekstur di `assets/tekstur/`, keduanya berasal dari ZIP SketchUp.
  - Gambar pameran: `pameran-gk-*.webp` dari lembar gambar kerja revisi 02. Nama kursi di kop kelima lembar diganti menjadi DIVANTARA (hanya teks namanya, isi gambar tidak diubah), jadi kalau lembar diekspor ulang dari CAD, pakai kop baru itu. `pameran-tampak-*.webp` dibuat dari model 3D dan BUKAN gambar kerja resmi, jadi diberi label begitu. `pameran-suasana-*` adalah gambar suasana ruang buatan AI (Gemini). Atas permintaan pemilik (29 November 2026) label dan catatan "Visualisasi AI" dihapus dari halaman pameran. Yang tersisa hanya kalimat bahwa kursinya masih rancangan dan gambarnya bukan foto kursi jadi. Jangan menyebut gambar suasana sebagai foto, dan jangan menambahkan label AI lagi tanpa izin pemilik. `pameran-sketsa-divantara.webp` sudah dipotong supaya kolom judul (NIM dan catatan dosen) tidak tampil. Jangan menaruh nama dosen, NIM, atau wajah pemilik di halaman pameran.
  - Halaman pameran dipilih lewat `<main data-chair="slug">`. Warna dan font tetap lewat token (`--st-*` untuk panggung malam, `--k-*` per kursi), tetap ada versi terang dan gelap.
  - Header, footer, keranjang, dan dialog sama di semua halaman. Kalau mengubahnya, ubah di semua halaman.
  - Menu memakai tautan halaman dengan `aria-current="page"` di halaman yang sedang dibuka.
  - Tautan `#bagian` dari `data.js` yang bagiannya ada di halaman lain dialihkan oleh `PAGE_OF` di `main.js`. Bagian baru yang dirujuk dari halaman lain ditambahkan juga di sana.
  - Teks penting ditulis langsung di HTML supaya terbaca mesin pencari. Bagian pertama tiap halaman memakai `<h1>`.
- `cerita.html`: cerita lengkap. `kebijakan-privasi.html`, `404.html`, `maintenance.html` (tidak diindeks, tidak masuk sitemap).
- `assets/files/`: file gratis yang bisa langsung diunduh (misal `lembar-tujuan-3-bulan.pdf`).
- `assets/css/style.css`: semua gaya. Token warna di `:root`, versi gelap di `@media (prefers-color-scheme:dark)` dan `:root[data-theme="dark"]`.
- `assets/css/premium.css`: gaya kecil untuk pintu Materi premium (`.prem-door`, ikon permata beranimasi). Ditautkan setelah style.css di halaman yang memakai pintu itu (sekarang belajar.html dan index.html). Dasarnya kartu `.help`, jadi warna dan mode gelap ikut situs.
- `assets/js/data.js`: SEMUA isi yang sering berubah (produk, harga, diskon, edisi musim, event, bimbel, kontak, FAQ, testimoni). Ubah data di sini, jangan menulis ulang HTML.
- `assets/js/main.js`: mesin website (animasi scroll, edisi musim, partikel, diskon, toko, keranjang, checkout, lembar rasa dan data, slideshow residensial, denah ilmu yang bisa dibuka, grafik, buku yang terbuka saat di-scroll). Semua fitur dicek dulu keberadaan elemennya, jadi aman dipakai di halaman turunan.
- `assets/img/`: maskot, gambar kerja residensial, ikon, `og-image.png` (1200 × 630).
- `favicon.ico` (16, 32, 48 px) dan `assets/img/icon-192.png`, `icon-512.png`, `icon-512-maskable.png`, `apple-touch-icon.png`: ikon maskot untuk tab browser dan hasil pencarian Google. `favicon.svg` hanya cadangan berisi gambar maskot yang sama. Lalu `site.webmanifest`, `robots.txt`, `sitemap.xml`.
- Tidak ada build step.

## Cara mengubah isi (di `data.js`)
- Produk `cat: "catatan"` (Catatan Semester 1) tidak tampil di toko utama. Mereka tampil di bagian "Khusus mahasiswa baru" (`#maba` di toko.html), dikelompokkan per `subject` (nama mata kuliah). Diatur lewat `MABA_CAT` di main.js.
- Tidak ada lagi label "contoh". Yang belum siap diberi `soon: true` (tampil "Coming soon", tombol Kabari aku, tidak bisa masuk keranjang).
- `draft: true` hanya menampilkan bilah draf dan pemilih pratinjau edisi. `maintenance: true` mengarahkan semua pengunjung ke `maintenance.html` (pemilik tetap bisa melihat situs dengan menambahkan `?pratinjau` di alamat).
- Proyek residensial: gambar di `residential.images` (`fit: "contain"` untuk gambar kerja, `"cover"` untuk render). Gambar berganti otomatis tiap 6 detik.
- Isi ruang di Denah ilmu: `rooms` (kunci sama dengan `data-room` di `tentang.html`).
- Obrolan gambaran Discord: `seasons.<nama>.chat`, berganti tiap edisi. Nama server dan channel di `discord`.
- Produk baru: tambah objek di `products` dengan `id` unik, `sku` berformat `MR-<KODE>-<NO>`, `cat` salah satu kunci `categories`, `price` dalam rupiah tanpa titik, `art` salah satu pola sampul (ruler, chat, cube, chair, plan, lines, grid, gift, book, spark).
- Diskon produk: `discount: { percent: 10, until: "2026-12-15" }`. Diskon edisi: `seasons.<nama>.discount` dengan `cats`. Yang dipakai adalah diskon terbesar. Harga dibulatkan ke Rp100.
- Edisi musim: `season: "auto"` memilih dari bulan, lalu `events` menimpa saat tanggalnya aktif. Bisa dipaksa dengan nama edisi. Pratinjau di browser: tambahkan `?edisi=salju` di alamat.
- Testimoni: hanya yang ASLI, format `{ name, role, text, stars }`. Kosong berarti bagian testimoni disembunyikan.
- Setelah tautan media sosial diisi di `socials`, JSON-LD `sameAs` terisi otomatis.

## Aturan gaya
- Bahasa Indonesia santai, memakai "aku" dan "kamu".
- Jangan memakai tanda pisah panjang (em dash) dan titik koma di teks yang tampil.
- Hindari kalimat tanya di teks yang tampil. FAQ ditulis sebagai topik.
- Jangan mengarang prestasi, testimoni, jumlah pembeli, atau jumlah pengikut. Tanyakan ke pemilik.
- Angka riset harus punya sumber. Pakai label bukti UKUR, REFERENSI, ESTIMASI, atau HIPOTESIS.
- Bahasa sesederhana mungkin, untuk orang awam. Hindari istilah teknis tanpa penjelasan.
- Pandangan pemilik yang boleh muncul: beli karena butuh, bukan ikut-ikutan; AI dipakai dengan berpikir kritis; tujuan per 3 bulan; kuliah bukan cuma soal IPK; pikir besar, mulai kecil.
- Nama dan NIM teman satu kelompok tidak ditampilkan tanpa izin mereka.
- Warna tidak pernah solid: biru muda, kuning ke oranye, dan oranye selalu sebagai gradien. Warna dan font hanya lewat token CSS di `:root` (ada versi terang dan gelap).
- Setiap bagian baru diberi animasi masuk (`data-reveal`, `data-stagger`). Gerak besar yang baru (geser, putar, berulang terus) wajib dimatikan di bawah kelas `.calm` di bagian "Gerak tenang" di `style.css`.
- Pemilik minta animasi SELALU penuh untuk semua pengunjung (November 2026). Tombol "Animasi penuh" di footer sudah dihapus, dan `main.js` membuang kelas `.calm` lalu memakai `const reduce = false`. Aturan `.calm` di CSS dibiarkan supaya gampang dinyalakan lagi. Jangan menambah tombol animasi lagi tanpa izin pemilik.
- Script kecil di `<head>` harus sama di semua halaman (tema dan mode animasi).
- Tampilan HP (lebar 360 sampai 420 px) harus tetap rapi tanpa scroll ke samping.

## Pembayaran (tahap sekarang)
- QRIS statis, ditambah kode unik 1 sampai 199 rupiah, lalu konfirmasi lewat WhatsApp. Belum ada backend.
- Nomor WA admin di `contact.whatsapp` (format 628...). Gambar QRIS di `payment.qrisImage`.
- Jangan pernah menaruh API key, password, token, atau server key payment gateway di repo ini. Isi `index.html` bisa dilihat siapa saja lewat browser.

## Penyimpanan di browser
`mr-theme`, `mr-cart`, `mr-cat`, `mr-last-order` (localStorage), `mr-season-preview`, `mr-draft-hidden` (sessionStorage). Kalau menambah kunci baru, perbarui juga tabel di `kebijakan-privasi.html`. Tur 3D (`tur-auranda.html`) tidak memakai kunci apa pun.

## Deploy
- Alamat aktif sekarang: https://musholirafi.my.id (domain dari DomaiNesia, dibeli November 2026, perpanjangan sekitar Rp35.000 per tahun belum PPN, perpanjang sebelum habis). Disajikan GitHub Pages dari repo `Raficrafty/musholirafi-web`, branch `main`, folder root. File `CNAME` berisi nama domain dan wajib tetap ada. DNS di DomaiNesia: empat A record `@` ke 185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153, dan CNAME `www` ke `raficrafty.github.io`. Pindah dari Netlify karena kuota gratis Netlify hanya sekitar 20 update per bulan. GitHub Pages tidak membatasi jumlah update. Alamat `*.workers.dev` diblokir sebagian besar internet Indonesia, jadi jangan dipakai. Kalau domain berganti lagi, ganti semua `https://musholirafi.my.id` (canonical, og, JSON-LD, sitemap, robots, CNAME, _redirects, `domain` dan `url` di data.js).
- GitHub Pages mengabaikan file `_headers` dan `_redirects` (keduanya khusus Netlify), jadi Content-Security-Policy dari `_headers` tidak berlaku di sana. `_redirects` mengalihkan alamat lama musholirafi.netlify.app ke domain baru setiap kali Netlify men-deploy. File `.nojekyll` wajib tetap ada. Repo harus publik. Setiap commit ke `main` tayang dalam 1 sampai 2 menit.
- Situs statis. Bisa di Netlify, Cloudflare Pages, atau GitHub Pages. Setiap perubahan di branch `main` tayang otomatis.
- Cara update: pemilik mengunggah file yang berubah lewat GitHub web (Add file, Upload files) langsung ke branch `main`. Claude memberi satu ZIP berisi file yang berubah saja, dengan jalur folder sama seperti di repo. Sejak 25 November 2026 pemilik mengizinkan `assets/js/data.js` ikut di ZIP, supaya pemilik tidak perlu mengeditnya sendiri. Claude mengedit data.js dari salinan yang diunggah pemilik, jadi kalau pemilik sempat mengubah data.js langsung di GitHub, minta data.js terbaru dulu supaya tidak tertimpa.
- GitHub Pages menyimpan salinan file sampai 10 menit. Kalau perubahan belum terlihat, cek di jendela penyamaran.
- Halaman baru wajib masuk `sitemap.xml`.
- File `_headers` memasang Content-Security-Policy. Efek sampingnya badge "Powered by Netlify" (paket gratis) tidak tampil. Setiap script inline di HTML wajib punya hash sha256 di `_headers`. Kalau script kecil di `<head>` diubah atau script inline baru ditambahkan, hitung ulang hash-nya, kalau tidak script itu diblokir browser. Jangan menambah `onclick=` atau atribut event lain di HTML.

## Cerita foto dan cerita lengkap
- Galeri "Cerita di balik foto" ada di `tentang.html`, bagian `#tentang`, blok `#cerita-foto`. Isinya HTML biasa, bukan dari `data.js`.
- Menambah foto: simpan file `.webp` di `assets/img/` dengan awalan `cerita-`, tinggi maksimal sekitar 640 px. Salin satu `<figure class="pf-card">`, lalu ganti `--ar` (lebar dibagi tinggi foto), `--rot` (kemiringan kecil, misal -2deg sampai 2deg), gambar, alt, label, judul, dan cerita. Ubah juga angka total di `.pf-count` (sekarang "/ 11") dan kata jumlahnya di judul kecilnya (sekarang "Sebelas").
- Kelas tambahan di `.pf-photo`: `rain` untuk foto hujan, `glow` untuk cahaya hangat.
- Kolase di samping "Cerita singkat" (`.collage`): `.f1` maskot, `.f2` berisi beberapa `.xf` yang berganti tiap 5 detik, `.f3` satu foto. Kalau jumlah `.xf` diubah, sesuaikan `--d` per foto dan durasi siklus `20s` di CSS (cari `.collage .xf`).
- Wajah orang lain yang ikut terfoto juga dipotong, begitu juga tanggal kamera di pojok foto.
- Wajah pemilik tidak boleh terlihat di foto mana pun. Foto dari belakang atau gambar saja.
- Halaman `cerita.html` berisi perjalanan per tahun (`.journey`), ditulis dari folder jurnal pemilik. Hal yang berat boleh ditulis, tapi tanpa nama teman, tanpa masalah keluarga, tanpa nominal uang, dan tanpa menjelekkan orang atau kampus.

## Sebelum menyatakan selesai
- Buka halaman di lebar 1280, 390, dan 360 px, mode terang dan gelap. Pastikan tidak ada error di console dan tidak ada scroll ke samping.
- Uji alur: tambah produk, isi data, muncul nominal plus kode unik, tautan WhatsApp berisi pesan yang benar.
- Uji `?edisi=hujan`, `?edisi=salju`, dan `?edisi=idulfitri`.
- Animasi harus tetap penuh walaupun "reduce motion" di perangkat menyala.
- Kalau menyentuh tur 3D: buka `tur-auranda.html` di 1280, 390, dan 360 px (terang dan gelap), coba pindah ruang (termasuk lewat pintu), siang dan malam, denah besar, ukur jarak, tombol TV dan kipas di Ruang keluarga, serta Gerak HP (di Chrome DevTools, menu Sensors, Orientation). Tidak boleh ada error di console atau scroll ke samping.
- Tulis ringkasan perubahan dengan bahasa sederhana untuk pemilik.

## Rencana berikutnya
1. Isi baris GANTI yang masih kosong di `data.js` (misal `links.discordInvite`). `draft` sudah `false`.
2. 7 Desember 2026 (kuota Netlify reset): Trigger deploy di Netlify supaya `_redirects` mengalihkan musholirafi.netlify.app ke musholirafi.my.id, cek pengalihannya, matikan build Netlify, lalu pakai Perubahan alamat di Google Search Console dari properti lama ke musholirafi.my.id. Domain, Search Console, dan sitemap untuk musholirafi.my.id sudah beres.
3. Halaman catatan baru per topik (belajar efektif, belajar AI, metodologi) untuk SEO.
4. Payment gateway (Midtrans atau Xendit) dengan QRIS dinamis lewat serverless function. Kunci disimpan di environment variable hosting.

## Newsletter dan kode promo
- Form newsletter (`[data-newsletter]` di index.html) mengirim email ke Google Apps Script di `S.newsletterEndpoint` (data.js) dengan `fetch` mode `no-cors`, lalu Apps Script menyimpannya di tab Pelanggan di Google Sheet milik pemilik. Kode Apps Script ada di `tools/newsletter-apps-script.gs`. Kalau `newsletterEndpoint` kosong, form kembali ke Substack.
- Isian `website` di form newsletter adalah jebakan bot (disembunyikan dengan `.nl-hp`). Jangan dihapus.
- Newsletter dikirim manual dari Gmail dengan Bcc (sel G1 di Sheet berisi semua email aktif, rumusnya memakai titik koma karena lokal Sheet Indonesia). Panduannya di PANDUAN.md bagian 11.
- Kode promo ada di `S.promoCodes` (data.js): `{ code, percent, from?, until? }`. Kolom kode promo di checkout dibuat oleh main.js hanya kalau daftar ini berisi. Potongan dihitung dari subtotal setelah diskon produk dan ikut tercatat di pesan WhatsApp.
