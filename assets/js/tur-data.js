/* =========================================================
   Isi tur 3D AURANDA. File ini aman diedit tangan.
   Ukuran dalam cm. Denah: x ke timur, y ke utara (selatan = negatif), titik 0,0 di sudut barat laut.
   Geometri model (dinding, pintu, jendela, perabot) ada di tur-model.js, dibuat otomatis dari model SketchUp.

   CARA MENAMBAH FOTO BIASA
   1. Simpan gambar di assets/img/tur/ (webp, lebar sekitar 2400 px) dan versi kecilnya (lebar 480 px) dengan akhiran -s.webp.
   2. Salin satu blok di "scenes", ganti id, nama, room, pos (titik kamera di denah), arah (derajat kompas, 0 = utara, 90 = timur).
      Isi ar dengan lebar gambar dibagi tingginya.
   3. Titik pindah (hs) dan penanda ukuran (pins) memakai posisi [kiri, atas] dalam pecahan gambar, 0 sampai 1.
      Tambahkan ?edit di alamat tur, lalu Alt + klik di gambar untuk membaca posisinya.

   RUANG YANG BELUM PUNYA FOTO
   Semua ruang di tur-model.js yang belum punya scene tampil otomatis sebagai kartu "Foto menyusul" di daftar Ruang.
   Begitu kamu menambah scene dengan room yang sama (misal "kamar-1", "km-umum", "garasi"), kartunya berubah jadi foto.
   Kunci room yang tersedia: kamar-1, kamar-2, kamar-3, km-umum, km-dalam-k1, m-cuci, vestibul-k2, teras-depan, garasi, dan seterusnya (lihat id di tur-model.js).

   PINTU YANG TERBUKA SAAT PINDAH RUANG
   Di titik pindah (hs) tambahkan pintu: { jenis: "geser2" atau "engsel", q: [[kiri atas], [kanan atas], [kanan bawah], [kiri bawah]] }.
   q adalah empat sudut daun pintu di gambar, dalam pecahan 0 sampai 1 (bisa juga per suasana: { siang: [...], malam: [...] }).
   jenis "geser2" membuka dua daun ke kiri dan kanan. jenis "engsel" membuka satu daun, tambah engsel: "kiri" atau "kanan".
   Isi pintu yang terbuka hanya cahaya, bukan ruang tujuannya (sudut ambil fotonya berbeda, jadi ruangnya sengaja tidak diperlihatkan).
   Cahayanya putih. Untuk suasana malam otomatis hangat. Mau memaksa warnanya, tambah cahaya: "putih" atau "hangat" di dalam pintu.
   Setelah pintu terbuka, kamera masuk ke dalam cahaya, lalu ruang berikutnya muncul dari cahaya itu.
   Titik pindah yang arahnya ada di belakang kamera diberi balik: true supaya gambar berputar cepat, bukan maju.

   TV DAN KIPAS YANG BISA DINYALAKAN
   Di scene tambahkan fx: { tv: {...}, kipas: {...} }. Contoh ada di scene keluarga-1 dan keluarga-2.
   TV butuh empat sudut layarnya (q) dan posisi tombol. Kipas butuh gambar potongan di assets/img/tur/fx/ (tambal, poros, baling).

   CARA MENAMBAH PANORAMA 360 DERAJAT (Street View sungguhan)
   Ekspor panorama dari Enscape (gambar equirectangular, perbandingan 2 banding 1, lebar 4096 px sudah cukup).
   Simpan di assets/img/tur/pano/ lalu isi blok scene dengan type: "pano". Contoh ada di bagian paling bawah file ini.
   Buat juga versi kecil (lebar 480 px) berakhiran -s.webp untuk daftar Ruang, misal pano/keluarga-siang-s.webp.
   Lingkaran pindah di panorama memakai az (arah kompas, 0 = utara) dan el (naik turun, dalam derajat). Tambahkan ?edit di alamat tur, lalu Alt + klik di panorama untuk membaca az dan el-nya.
   Di mode panorama, tombol Ukur bisa mengukur jarak antara dua titik langsung di gambar, dihitung dari model 3D.
   ========================================================= */
window.TUR_DATA = {
  judul: "AURANDA",
  base: "assets/img/tur/",
  mulai: "teras-kayu",
  kembali: "pameran-semester-3.html",
  url: "https://musholirafi.my.id/tur-auranda.html",
  tinggiMata: 150,
  /* Alamat lama (#deck) tetap terbuka */
  alias: { deck: "teras-kayu" },

  lantai: {
    L1: "Granit 60 × 60 warna pasir, tidak mengilap",
    L2: "Keramik anti-slip 30 × 30",
    L3: "Kayu bengkirai yang dilapisi minyak",
    L4: "Keramik teras 40 × 40 anti-slip",
    L5: "Beton"
  },

  /* Info tiap ruang. Kunci sama dengan id ruang di tur-model.js. */
  rooms: {
    "ruang-tamu-luar": {
      jenis: "Teras kayu setengah terbuka",
      plafon: "Atap kayu, puncak +3,18 m",
      label: [289, -606],
      ringkas: "Teras berlantai kayu bengkirai bergaya teras rumah Jepang, di bawah atap kayu dengan plastik putih susu yang meneruskan cahaya. Tempat duduk santai yang menyambung taman dan ruang tamu dalam."
    },
    "ruang-tamu-dalam": {
      jenis: "Ruang tamu",
      label: [520, -585],
      ringkas: "Ruang tamu yang ringkas dengan sofa dua dudukan yang sarungnya bisa dilepas, kursi kayu berlengan, dan dinding foto keluarga. Pintu geser kaca buram dan jendela kaca kisi-kisi membukanya ke teras kayu."
    },
    "vestibul-k2": {
      jenis: "Lorong kecil",
      label: [635, -462],
      ab: "Lorong",
      ringkas: "Lorong kecil di depan pintu Kamar 2, supaya kamar terasa lebih tertutup dari ruang tamu."
    },
    "ruang-tengah": {
      jenis: "Ruang penghubung",
      label: [830, -450],
      ringkas: "Pusat rumah yang menghubungkan hampir semua ruang. Ada dapur 1 yang ringkas, lemari jati warisan, dan rak sekat dua sisi. Lubang cahaya B1 di atap memasukkan cahaya dan membantu udara panas naik keluar."
    },
    "ruang-keluarga": {
      jenis: "Ruang berkumpul",
      plafon: "3,00 m, bingkai plafon turun 2,75 m",
      label: [1128, -707],
      ringkas: "Ruang berkumpul yang nyaman untuk duduk lesehan. Sofa yang bisa jadi kasur menghadap TV 43 inci, ada meja kopi rendah, karpet tipis, dan kipas plafon. Bingkai plafon turun ke 2,75 m dengan lampu LED hangat. TV dan kipasnya bisa dinyalakan lewat tombol di tur ini."
    },
    "dapur-2": {
      jenis: "Dapur servis",
      label: [1345, -240],
      ringkas: "Dapur servis dan area cuci. Ada pawon dengan kompor satu tungku, rak besi untuk perlengkapan servis, freezer, dan tangga putar besi menuju tempat jemur di atas. Lubang cahaya B8 membawa cahaya dari atas."
    },
    "m-cuci": {
      jenis: "Area cuci",
      label: [1060, -60],
      ab: "Cuci",
      ringkas: "Sudut mesin cuci buka atas dengan keranjang cucian, bersebelahan dengan dapur 2."
    },
    "km-umum": {
      jenis: "Kamar mandi",
      label: [1052, -210],
      ab: "KM",
      ringkas: "Kamar mandi bersama dengan kloset duduk berpenyemprot, wastafel, dan area shower."
    },
    "kamar-1": {
      jenis: "Kamar utama",
      label: [800, -818],
      ringkas: "Kamar utama dengan tempat tidur 200 × 160 cm, meja kecil di samping kasur, dan lemari tanam setinggi plafon. Punya kamar mandi di dalam."
    },
    "km-dalam-k1": {
      jenis: "Kamar mandi",
      label: [530, -785],
      ab: "KM",
      ringkas: "Kamar mandi di dalam Kamar 1 dengan kloset duduk, wastafel, shower, dan pegangan dinding di samping kloset dan di area shower."
    },
    "kamar-2": {
      jenis: "Kamar tidur",
      label: [545, -262],
      ringkas: "Kamar dengan tempat tidur 200 × 90 cm, meja kerja dan gaming 120 × 60 cm, serta panel peredam suara di dinding. Jendelanya menghadap barat."
    },
    "kamar-3": {
      jenis: "Kamar tidur",
      label: [828, -158],
      ringkas: "Kamar dengan tempat tidur 200 × 120 cm, lemari tanam, dan lemari pajang kaca berkunci 160 × 40 × 200 cm untuk koleksi model kit."
    },
    "teras-depan": {
      jenis: "Teras",
      label: [1128, -944],
      ringkas: "Teras depan dengan rak sepatu keluarga dan bangku untuk melepas sepatu. Lantainya keramik anti-slip."
    },
    "garasi": {
      jenis: "Tempat parkir mobil",
      label: [1421, -730],
      ringkas: "Tempat parkir mobil dengan lemari garasi 170 × 80 × 240 cm dan rak gantung di atas kap mobil. Lantainya beton."
    },
    /* Bukan ruang di denah. Dipakai untuk foto dari luar rumah. */
    "halaman-depan": {
      jenis: "Halaman dan tampak depan",
      ringkas: "Rumah dilihat dari halaman depan pada malam hari. Teras depan ada di tengah gambar dan tempat parkir mobil di sisi kanan."
    }
  },

  /* Urutan di sini dipakai tombol Sebelumnya dan Berikutnya. */
  scenes: [
    {
      id: "teras-kayu",
      nama: "Ruang tamu luar, teras kayu",
      room: "ruang-tamu-luar",
      pos: [70, -610], arah: 90, fov: 112,
      cat: "Dari ujung barat teras kayu, menghadap pintu geser ke ruang tamu dalam.",
      v: {
        siang: { f: "deck-siang", ar: 2.1254 },
        malam: { f: "deck-malam", ar: 1.7914 }
      },
      hs: [
        {
          ke: "tamu-dalam", t: "Masuk ke ruang tamu dalam", p: { siang: [0.47, 0.5], malam: [0.465, 0.52] },
          pintu: { jenis: "geser2", q: { siang: [[0.430, 0.288], [0.512, 0.284], [0.515, 0.596], [0.441, 0.575]], malam: [[0.4367, 0.35], [0.5195, 0.35], [0.5195, 0.634], [0.442, 0.617]] } }
        },
        { ke: "teras-kayu-2", t: "Lihat teras dari sudut lain", p: { siang: [0.9, 0.8], malam: [0.9, 0.8] } }
      ],
      pins: [
        { t: "Bangku jati bersandaran", u: "125 × 55 cm, tinggi dudukan 42 cm", p: { siang: [0.585, 0.8], malam: [0.615, 0.85] } },
        { t: "Kursi teras", u: "55 × 55 cm, tinggi dudukan 42 cm", p: { siang: [0.36, 0.66], malam: [0.355, 0.73] } },
        { t: "Meja kopi rendah", u: "90 × 45 × 40 cm", p: { siang: [0.485, 0.75], malam: [0.485, 0.8] } },
        { t: "Rak sepatu tamu", u: "75 × 30 × 45 cm", p: { siang: [0.255, 0.635], malam: [0.215, 0.69] } },
        { t: "Keran taman dan bak cuci kaki", u: "30 × 30 cm", p: { siang: [0.215, 0.82], malam: [0.195, 0.84] } },
        { t: "Pintu geser teras", u: "lebar 140 cm, tinggi 255 cm", p: { siang: [0.47, 0.33], malam: [0.465, 0.36] } },
        { t: "Atap kayu", u: "puncak +3,18 m dari lantai", p: { siang: [0.4, 0.07], malam: [0.43, 0.09] } }
      ]
    },
    {
      id: "teras-kayu-2",
      nama: "Teras kayu, dari sudut lain",
      room: "ruang-tamu-luar",
      pos: [95, -690], arah: 62, fov: 150,
      cat: "Dari sisi barat teras kayu, menghadap pintu geser kaca. Kursi, meja kopi, dan bangku ada di bawah atap kayu.",
      v: { siang: { f: "teras-kayu-2", ar: 3.3806 } },
      hs: [
        {
          ke: "tamu-dalam-rak", t: "Masuk ke ruang tamu dalam", p: [0.53, 0.6],
          pintu: { jenis: "geser2", q: [[0.5016, 0.399], [0.5596, 0.379], [0.563, 0.745], [0.504, 0.75]] }
        },
        { ke: "teras-kayu", t: "Ke ujung barat teras", p: [0.3, 0.85], balik: true }
      ],
      pins: [
        { t: "Pintu geser teras", u: "lebar 140 cm, tinggi 255 cm", p: [0.53, 0.33] },
        { t: "Kursi teras", u: "55 × 55 cm, tinggi dudukan 42 cm", p: [0.435, 0.7] },
        { t: "Meja kopi rendah", u: "90 × 45 × 40 cm", p: [0.5, 0.86] },
        { t: "Bangku jati bersandaran", u: "125 × 55 cm, tinggi dudukan 42 cm", p: [0.66, 0.78] },
        { t: "Rak sepatu tamu", u: "75 × 30 × 45 cm", p: [0.375, 0.76] },
        { t: "Keran taman dan bak cuci kaki", u: "30 × 30 cm", p: [0.19, 0.8] },
        { t: "Atap kayu", u: "puncak +3,18 m dari lantai", p: [0.58, 0.12] }
      ]
    },
    {
      id: "tamu-dalam",
      nama: "Ruang tamu dalam",
      room: "ruang-tamu-dalam",
      pos: [452, -468], arah: 124, fov: 112,
      cat: "Dari sudut barat laut ruang, menghadap sofa dan dinding foto.",
      v: { siang: { f: "tamu-dalam", ar: 2.1413 } },
      hs: [
        { ke: "teras-kayu", t: "Keluar ke teras kayu", p: [0.69, 0.8] },
        { ke: "tengah-barat", t: "Ke ruang tengah", p: [0.15, 0.4] },
        { ke: "tamu-dalam-rak", t: "Ke sisi rak sekat", p: [0.42, 0.7] }
      ],
      pins: [
        { t: "Sofa 2 dudukan", u: "140 × 75 cm, tinggi dudukan 42 cm", p: [0.575, 0.64] },
        { t: "Meja tamu", u: "80 × 45 × 40 cm", p: [0.5, 0.86] },
        { t: "Kursi kayu berlengan", u: "52 × 50 cm, tinggi dudukan 42 cm", p: [0.385, 0.74] },
        { t: "Dinding foto keluarga", u: "lebar sekitar 130 cm", p: [0.6, 0.3] },
        { t: "Rak sekat dua sisi", u: "140 × 35 × 210 cm", p: [0.3, 0.4] },
        { t: "Kisi kayu geser", u: "bagian geser 85 cm dan bagian tetap 100 cm, tinggi 210 cm", p: [0.2, 0.76] }
      ]
    },
    {
      id: "tamu-dalam-rak",
      nama: "Ruang tamu dalam, rak sekat",
      room: "ruang-tamu-dalam",
      pos: [470, -545], arah: 100, fov: 150,
      cat: "Dari sisi barat ruang, menghadap rak sekat dua sisi. Kisi kayu ada di kiri, sofa dan dinding foto ada di kanan.",
      v: {
        siang: { f: "tamu-dalam-rak-siang", ar: 3.324 },
        malam: { f: "tamu-dalam-rak-malam", ar: 3.372 }
      },
      hs: [
        { ke: "tengah-barat", t: "Ke ruang tengah", p: [0.46, 0.8] },
        { ke: "teras-kayu-2", t: "Keluar ke teras kayu", p: [0.1, 0.7], balik: true }
      ],
      pins: [
        { t: "Kisi kayu geser", u: "bagian geser 85 cm dan bagian tetap 100 cm, tinggi 210 cm", p: [0.3, 0.35] },
        { t: "Rak sekat dua sisi", u: "140 × 35 × 210 cm", p: [0.5, 0.4] },
        { t: "Kursi kayu berlengan", u: "52 × 50 cm, tinggi dudukan 42 cm", p: [0.53, 0.75] },
        { t: "Meja tamu", u: "80 × 45 × 40 cm", p: [0.6, 0.88] },
        { t: "Sofa 2 dudukan", u: "140 × 75 cm, tinggi dudukan 42 cm", p: [0.76, 0.68] },
        { t: "Dinding foto keluarga", u: "lebar sekitar 130 cm", p: [0.78, 0.2] }
      ]
    },
    {
      id: "tengah-barat",
      nama: "Ruang tengah, ke arah barat",
      room: "ruang-tengah",
      pos: [1012, -468], arah: 272, fov: 112,
      cat: "Dari dekat dapur 1, menghadap ke barat. Lubang cahaya B1 terlihat di plafon.",
      v: { siang: { f: "tengah-barat", ar: 2.1467 } },
      hs: [
        { ke: "tamu-dalam", t: "Ke ruang tamu dalam", p: [0.6, 0.88] },
        { ke: "dapur-1", t: "Berbalik ke dapur 1", p: [0.165, 0.93], balik: true },
        {
          ke: "kamar-3", t: "Masuk ke Kamar 3", p: [0.84, 0.72],
          pintu: { jenis: "engsel", engsel: "kiri", buka: "jauh", q: [[0.80, 0.495], [0.898, 0.576], [0.877, 1.0], [0.78, 1.0]] }
        }
      ],
      pins: [
        { t: "Lemari jati warisan", u: "130 × 40 × 180 cm", p: [0.4, 0.56] },
        { t: "Rak sekat dua sisi", u: "140 × 35 × 210 cm", p: [0.515, 0.58] },
        { t: "Kulkas 2 pintu", u: "57 × 62 × 170 cm", p: [0.06, 0.74] },
        { t: "Lemari tanam A", u: "115 × 45 × 300 cm", p: [0.75, 0.42] },
        { t: "Lubang cahaya B1", u: "180 × 170 cm, atap putih susu di +3,85 m", p: [0.5, 0.12] },
        { t: "Pintu Kamar 1", u: "85 × 210 cm", p: [0.265, 0.62] },
        { t: "Pintu Kamar 3", u: "80 × 210 cm", p: [0.84, 0.56] }
      ]
    },
    {
      id: "dapur-1",
      nama: "Dapur 1 di ruang tengah",
      room: "ruang-tengah",
      pos: [990, -392], arah: 117, fov: 112,
      cat: "Dari sisi utara ruang tengah, menghadap dapur kecil di ujung timur.",
      v: { siang: { f: "dapur-1", ar: 2.1307 } },
      hs: [
        { ke: "dapur-2-pawon", t: "Ke dapur 2", p: [0.41, 0.47] },
        { ke: "keluarga-2", t: "Ke ruang keluarga", p: [0.95, 0.62] },
        { ke: "tengah-barat", t: "Berbalik ke arah barat", p: [0.5, 0.92], balik: true }
      ],
      pins: [
        { t: "Kulkas 2 pintu", u: "57 × 62 × 170 cm", p: [0.76, 0.72] },
        { t: "Kitchen set bentuk L", u: "200 × 62 cm dan 63 × 86 cm, tinggi 85 cm", p: [0.6, 0.82] },
        { t: "Bak cuci piring", u: "60 × 45 cm", p: [0.645, 0.62] },
        { t: "Kompor 2 tungku dan penyedot asap", u: "sekitar 60 × 45 cm, penyedot asap sampai plafon", p: [0.555, 0.48] },
        { t: "Lemari jati warisan", u: "130 × 40 × 180 cm", p: [0.47, 0.74] }
      ]
    },
    {
      id: "dapur-2-pawon",
      nama: "Dapur 2, pawon",
      room: "dapur-2",
      pos: [1425, -228], arah: 289, fov: 112,
      cat: "Dari sisi timur dapur 2, menghadap pawon dan dua pintu.",
      v: { siang: { f: "dapur-2-pawon", ar: 2.136 } },
      hs: [
        { ke: "dapur-1", t: "Ke ruang tengah", p: [0.37, 0.66] },
        { ke: "dapur-2-servis", t: "Ke tangga dan rak servis", p: [0.035, 0.75] }
      ],
      pins: [
        { t: "Meja pawon", u: "120 × 60 × 85 cm", p: [0.54, 0.8] },
        { t: "Troli saji", u: "60 × 40 × 80 cm", p: [0.455, 0.74] },
        { t: "Pintu ke garasi", u: "90 × 210 cm", p: [0.18, 0.52] },
        { t: "Pintu ke ruang tengah", u: "80 × 210 cm", p: [0.37, 0.45] }
      ]
    },
    {
      id: "dapur-2-servis",
      nama: "Dapur 2, servis dan tangga",
      room: "dapur-2",
      pos: [1168, -46], arah: 126, fov: 112,
      cat: "Dari sudut barat laut dapur 2, menghadap rak servis dan tangga putar ke tempat jemur.",
      v: { siang: { f: "dapur-2-servis", ar: 2.1413 } },
      hs: [
        { ke: "dapur-1", t: "Ke ruang tengah", p: [0.8, 0.78] },
        { ke: "dapur-2-pawon", t: "Ke pawon", p: [0.9, 0.9] }
      ],
      pins: [
        { t: "Rak servis besi", u: "175 × 40 × 200 cm", p: [0.3, 0.55] },
        { t: "Tangga putar besi", u: "diameter sekitar 140 cm, naik ke tempat jemur di +3,35 m", p: [0.535, 0.36] },
        { t: "Freezer", u: "85 × 60 cm, tinggi 86 cm", p: [0.09, 0.84] },
        { t: "Lubang cahaya B8", u: "115 × 115 cm, atap putih susu di +4,66 m", p: [0.3, 0.07] },
        { t: "Pintu ke ruang tengah", u: "80 × 210 cm", p: [0.82, 0.5] }
      ]
    },
    {
      id: "keluarga-2",
      nama: "Ruang keluarga, sudut timur laut",
      room: "ruang-keluarga",
      pos: [1255, -590], arah: 215, fov: 112,
      cat: "Dari sudut timur laut, menghadap jendela dan sofa. TV dan kipas bisa dinyalakan.",
      v: { siang: { f: "keluarga-2", ar: 2.1254 } },
      hs: [
        { ke: "tengah-barat", t: "Ke ruang tengah", p: [0.665, 0.55] },
        { ke: "keluarga-1", t: "Ke sudut pintu depan", p: [0.55, 0.88] }
      ],
      pins: [
        { t: "Sofa yang bisa jadi kasur", u: "150 × 80 cm", p: [0.4, 0.84] },
        { t: "Meja kopi rendah", u: "80 × 45 × 35 cm", p: [0.525, 0.8] },
        { t: "TV 43 inci dan meja TV", u: "meja TV 120 × 30 × 45 cm", p: [0.775, 0.66] },
        { t: "Kipas plafon", u: "diameter 120 cm", p: [0.56, 0.22] },
        { t: "Jendela ruang keluarga", u: "154 × 172 cm, tinggi dari lantai 38 cm", p: [0.28, 0.56] },
        { t: "Bingkai plafon", u: "turun ke 2,75 m, lampu LED hangat", p: [0.18, 0.16] }
      ],
      fx: {
        tv: { q: [[0.731, 0.523], [0.789, 0.765], [0.745, 0.903], [0.707, 0.649]], tombol: [0.745, 0.71] },
        kipas: {
          ref: [2576, 1212],
          tombol: [0.54, 0.37],
          tambal: { f: "fx/k2-patch.webp", x: 1125, y: 160, w: 567, h: 246 },
          poros: { f: "fx/k2-hub.webp", x: 1322, y: 160, w: 104, h: 190 },
          baling: { f: "fx/k2-fan.webp", ukuran: 520, h: [0.55684357, -0.58365956, 435.53473, 0.053455770, -0.041589713, 87.953406, 0.00030205347, -0.0010802405, 1] }
        }
      }
    },
    {
      id: "keluarga-1",
      nama: "Ruang keluarga, sudut pintu depan",
      room: "ruang-keluarga",
      pos: [1250, -835], arah: 288, fov: 112,
      cat: "Dari sudut tenggara, menghadap sofa, TV, dan pintu ke ruang tengah. TV bisa dinyalakan.",
      v: {
        siang: { f: "keluarga-1-siang", ar: 2.1413 },
        malam: { f: "keluarga-1-malam", ar: 2.1413 }
      },
      hs: [
        { ke: "tengah-barat", t: "Ke ruang tengah", p: { siang: [0.62, 0.38], malam: [0.625, 0.48] } },
        { ke: "keluarga-2", t: "Ke sudut timur laut", p: { siang: [0.8, 0.88], malam: [0.8, 0.9] } },
        { ke: "keluarga-3", t: "Ke sisi jendela dan pintu depan", p: { siang: [0.4, 0.83], malam: [0.36, 0.85] } }
      ],
      pins: [
        { t: "Sofa yang bisa jadi kasur", u: "150 × 80 cm", p: { siang: [0.45, 0.74], malam: [0.4, 0.84] } },
        { t: "Meja kopi rendah", u: "80 × 45 × 35 cm", p: { siang: [0.585, 0.64], malam: [0.56, 0.8] } },
        { t: "Meja TV", u: "120 × 30 × 45 cm", p: { siang: [0.76, 0.58], malam: [0.77, 0.76] } },
        { t: "TV 43 inci", u: "dipasang di dinding", p: { siang: [0.8, 0.3], malam: [0.8, 0.43] } },
        { t: "Karpet tipis", u: "190 × 140 cm, tebal maksimal 1 cm", p: { siang: [0.7, 0.84], malam: [0.66, 0.88] } }
      ],
      fx: {
        tv: {
          q: {
            siang: [[0.726, 0.174], [0.887, 0.226], [0.833, 0.439], [0.704, 0.336]],
            malam: [[0.724, 0.315], [0.879, 0.36], [0.834, 0.594], [0.706, 0.478]]
          },
          tombol: { siang: [0.79, 0.3], malam: [0.786, 0.437] }
        }
      }
    },
    {
      id: "keluarga-3",
      nama: "Ruang keluarga, ke arah pintu depan",
      room: "ruang-keluarga",
      pos: [1240, -598], arah: 224, fov: 165,
      cat: "Dari sudut timur laut, menghadap pintu depan dan jendela. Lubang pintu ke ruang tengah ada di kanan.",
      v: { siang: { f: "keluarga-3", ar: 3.0667 } },
      hs: [
        { ke: "tengah-barat", t: "Ke ruang tengah", p: [0.745, 0.7] },
        {
          ke: "tampak-malam", t: "Keluar lewat pintu depan", p: [0.3, 0.62],
          pintu: { jenis: "engsel", engsel: "kiri", buka: "jauh", q: [[0.263, 0.252], [0.3545, 0.318], [0.343, 0.896], [0.241, 0.96]] }
        },
        { ke: "keluarga-1", t: "Ke sudut tenggara", p: [0.12, 0.8], balik: true }
      ],
      pins: [
        { t: "Pintu depan", u: "90 × 210 cm", p: [0.3, 0.34] },
        { t: "Jendela ruang keluarga", u: "154 × 172 cm, tinggi dari lantai 38 cm", p: [0.41, 0.4] },
        { t: "Sofa yang bisa jadi kasur", u: "150 × 80 cm", p: [0.46, 0.76] },
        { t: "Meja kopi rendah", u: "80 × 45 × 35 cm", p: [0.5, 0.9] },
        { t: "Lubang pintu ke ruang tengah", u: "80 × 210 cm", p: [0.7, 0.34] },
        { t: "TV 43 inci", u: "dipasang di dinding", p: [0.84, 0.3] },
        { t: "Kipas plafon", u: "diameter 120 cm", p: [0.51, 0.1] }
      ]
    },
    {
      id: "kamar-3",
      nama: "Kamar 3",
      room: "kamar-3",
      pos: [850, -282], arah: 352, fov: 90,
      cat: "Dari dekat pintu, menghadap tempat tidur, jendela, dan lemari pajang model kit.",
      v: { siang: { f: "kamar-3", ar: 1.3575 } },
      hs: [
        { ke: "tengah-barat", t: "Keluar ke ruang tengah", p: [0.5, 0.85], balik: true }
      ],
      pins: [
        { t: "Tempat tidur", u: "200 × 120 cm (ukuran rata-rata)", p: [0.33, 0.82] },
        { t: "Jendela Kamar 3", u: "80 × 120 cm, tinggi dari lantai 90 cm", p: [0.44, 0.46] },
        { t: "Lemari pajang kaca berkunci", u: "160 × 40 × 200 cm", p: [0.68, 0.55] },
        { t: "Lemari tanam", u: "110 × 60 × 300 cm", p: [0.89, 0.45] }
      ]
    },
    {
      id: "tampak-malam",
      nama: "Tampak depan, malam hari",
      room: "halaman-depan",
      pos: [1080, -1240], arah: 4, fov: 150,
      cat: "Dari halaman depan pada malam hari. Teras depan ada di tengah dan tempat parkir mobil di kanan.",
      v: { malam: { f: "tampak-malam", ar: 3.3196 } },
      hs: [
        { ke: "keluarga-3", t: "Masuk lewat pintu depan", p: [0.545, 0.68] }
      ],
      pins: [
        { t: "Pintu depan", u: "90 × 210 cm", p: [0.545, 0.58] },
        { t: "Rak sepatu keluarga", u: "30 × 90 cm", p: [0.49, 0.74] },
        { t: "Rak gantung di atas kap mobil", u: "160 × 180 cm", p: [0.675, 0.6] },
        { t: "Tempat parkir mobil", u: "lantai beton, 270 × 619 cm", p: [0.67, 0.84] }
      ]
    }
  ]

  /* CONTOH BLOK PANORAMA 360 DERAJAT (hapus tanda komentar dan taruh di dalam "scenes" setelah gambarnya ada)
  ,{
    id: "keluarga-360",
    type: "pano",
    nama: "Ruang keluarga (360)",
    room: "ruang-keluarga",
    pos: [1128, -707],      // titik kamera di denah, cm
    tinggi: 150,            // tinggi kamera dari lantai, cm
    arah: 270,              // arah kompas yang tepat di tengah gambar panorama (0 = utara, 90 = timur)
    v: { siang: { f: "pano/keluarga-siang.webp" } },
    hs: [
      { ke: "tengah-barat", t: "Ke ruang tengah", az: 270, el: -8 }   // az = arah kompas, el = naik turun (derajat)
    ]
  }
  */
};
