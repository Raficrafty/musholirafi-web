(()=>{
/* musik latar: isi S.ergoGame.musicUrl di data.js dengan file musik yang kamu punya izinnya. Kosong = tanpa musik. */
const BGURL=window.ERGO_BGM_URL||'';
/* ERGO ARENA v6: kuis ergonomi + karakter pixel + bos + duel 1v1 dalam satu file.
   Gabungan v3 (menu, karakter, versus), v5 (PixelHeroes, duel online), dan server.js (relay LAN). */
const $=i=>document.getElementById(i),sh=a=>a.map(v=>[Math.random(),v]).sort((x,y)=>x[0]-y[0]).map(x=>x[1]);
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const store={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
let on=1,ac,bg,wbs;
function bp(f,d){if(!on)return;try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();const o=ac.createOscillator(),g=ac.createGain();o.type="square";o.frequency.value=f;g.gain.value=.04;o.connect(g);g.connect(ac.destination);o.start();g.gain.exponentialRampToValueAtTime(.0001,ac.currentTime+d);o.stop(ac.currentTime+d)}catch(e){}}
$('sd').addEventListener('click',e=>{on=!on;e.currentTarget.textContent=on?"Suara":"Senyap";e.currentTarget.setAttribute('aria-pressed',on?"true":"false");bgm(on);if(window.PixelHeroes)PixelHeroes.audio.enabled=!!on;bp(660,.1)});
function bgm(p){if(!BGURL)return;if(p){try{if(!bg){bg=new Audio(BGURL);bg.loop=true;bg.volume=.3}const r=bg.play();if(r&&r.catch)r.catch(()=>{})}catch(e){}}else{if(bg)bg.pause()}}
function wb(){}
const kick=()=>{if(on){bgm(true);removeEventListener('pointerdown',kick);removeEventListener('keydown',kick)}};
addEventListener('pointerdown',kick);addEventListener('keydown',kick);

/* ---------- navigasi ---------- */
const S=['menu','karakter','belajar','main','misi','versus'];let cur='';
function sfx(k){if(k==='mv')bp(700,.04);else if(k==='ok'){bp(520,.06);setTimeout(()=>bp(820,.11),65)}else if(k==='bk'){bp(420,.06);setTimeout(()=>bp(260,.1),60)}else bp(150,.2)}
/* di HP lima tautan tidak muat sekaligus: geser bilah supaya tab yang aktif selalu kelihatan */
function navSeen(){const a=document.querySelector('nav a[aria-current]');if(!a)return;const n=a.parentNode,r=a.getBoundingClientRect(),q=n.getBoundingClientRect();if(r.right>q.right)n.scrollLeft+=r.right-q.right+6;else if(r.left<q.left)n.scrollLeft-=q.left-r.left+6}
function app(id){S.forEach(x=>{$(x).hidden=x!==id});cur=id;const e=$(id);e.classList.remove('in');void e.offsetWidth;e.classList.add('in');document.querySelectorAll('nav a').forEach(a=>{const h=a.getAttribute('href').slice(1);if(h===id||(id==='main'&&h==='belajar'))a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});navSeen();$('bk').hidden=id==='menu';scrollTo(0,0);
if(id==='menu')setTimeout(()=>{const f=document.querySelector('#mn .mi');if(f&&!/Mobi|Android/i.test(navigator.userAgent))f.focus({preventScroll:true})},60);
if(window.onPage)onPage(id)}
const wantId=()=>{let h=(location.hash||'#menu').slice(1);if(h==='duel')h='versus';return S.includes(h)?h:'menu'};
function show(first){const id=wantId();if(first||id===cur){app(id);return}const w=$('wp');w.classList.remove('on');void w.offsetWidth;w.classList.add('on');setTimeout(()=>app(id),300)}
addEventListener('hashchange',()=>show());
document.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>{location.hash=b.dataset.go}));
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.classList&&e.target.classList.contains('zn')){e.preventDefault();e.target.dispatchEvent(new Event('click',{bubbles:true}))}});
/* duel yang sedang berjalan: pindah halaman dianggap menyerah, jadi tanya dulu (klik tautan, tombol Kembali, atau Esc) */
const duelJalan=()=>!!(window.DUEL&&DUEL.busy&&DUEL.busy());
const yakinKeluar=()=>!duelJalan()||confirm('Keluar sekarang dianggap kalah. Yakin?');
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"],#bk');if(!a)return;const h=a.id==='bk'?'':a.getAttribute('href');if(h==='#versus'||h==='#duel')return;if(!yakinKeluar()){e.preventDefault();e.stopImmediatePropagation()}},true);

function sp(c,k,w,x,y){const[h,s,t,b,l]=c,R=(a,d,e,f,g)=>'<rect x="'+a+'" y="'+d+'" width="'+e+'" height="'+f+'" fill="'+g+'"/>',n='#16203a',y2=11+k;
return '<svg class="sp" viewBox="0 0 12 19" width="'+w+'" height="'+(w*19/12)+'"'+(x!=null?' x="'+x+'" y="'+y+'"':'')+' shape-rendering="crispEdges"><g transform="translate(0,'+(4-2*k)+')">'
+(l?R(1,8,1,5,h)+R(10,8,1,5,h):'')+R(2,0,8,3,h)+R(1,3,1,5,h)+R(10,3,1,5,h)+R(2,3,8,5,s)+R(2,3,3,1,h)+R(7,3,3,1,h)
+R(3,5,2,2,n)+R(7,5,2,2,n)+R(3,5,1,1,'#fff')+R(7,5,1,1,'#fff')+R(2,7,1,1,'#fb7185')+R(9,7,1,1,'#fb7185')+R(5,7,2,1,'#9a3412')
+R(3,8,6,3+k,t)+R(2,8,1,2+k,t)+R(9,8,1,2+k,t)+R(2,10+k,1,1,s)+R(9,10+k,1,1,s)
+R(4,y2,2,3+k,b)+R(6,y2,2,3+k,b)+R(3,y2+3+k,3,1,n)+R(6,y2+3+k,3,1,n)+'</g></svg>'}
const P=[["Nara","P5 wanita",['#a855f7','#fcd5b5','#38bdf8','#475569',1],0],["Bayu","P50 pria",['#1e293b','#e8b894','#fb923c','#334155'],1],["Dika","P95 pria",['#06b6d4','#d9a37c','#6366f1','#1e293b'],2],["Eyang","lansia",['#cbd5e1','#e0b08a','#f472b6','#475569'],0]];
const Z={
z1:{n:"Pintu dan papan petunjuk",a:[40,206,280,62],c:'p',w:-1,f:[["Kognitif","Papan petunjuk bekerja bila ada di titik keputusan, kontras, dan konsisten. Pintu memerlukan signifier yang benar."],["Kognitif","Tengaran, simpul, dan titik buta membentuk peta mental pengunjung baru."],["Aman","Jalur keluar harus tetap terbaca saat orang panik."]]},
z2:{n:"Ramp",a:[262,138,58,64],c:'v',w:3,f:[["Inklusif","Satu akses landai yang dipakai semua orang lebih sesuai universal design daripada jalur terpisah."],["Fisik","Kemiringan dan permukaan memengaruhi upaya fisik dan risiko tergelincir."],["Sosial","Jalur terpisah bisa menandai pengguna sebagai berbeda."]]},
z3:{n:"Meja kerja dan kursi",a:[40,72,150,128],c:'s',w:0,f:[["Fisik","Tinggi dudukan mengikuti tinggi popliteal P5, tinggi meja mengikuti tinggi siku, kolong meja mengikuti P95."],["Fisik","Duduk lama adalah beban statis, jadi perlu penyetelan dan kesempatan berganti postur."],["Fisiologis","Layar yang silau dan posisi menunduk menambah lelah mata dan leher."]]},
z4:{n:"Jendela dan lampu",a:[196,10,124,124],c:'s',w:2,f:[["Fisiologis","Cahaya yang baik bukan sekadar terang: perhatikan iluminansi, silau, kontras, dan arah cahaya."],["Fisiologis","Kenyamanan termal dipengaruhi suhu, kelembapan, angin, suhu permukaan, aktivitas, dan pakaian."],["Fisiologis","Bunyi dinilai dari tingkat dan gangguannya, bukan hanya keras lembutnya."]]},
z5:{n:"Area duduk bersama",a:[40,10,150,56],c:'s',w:1,f:[["Sosial","Jarak intim, personal, sosial, dan publik menentukan nyaman tidaknya duduk berdekatan."],["Sosial","Susunan sosiopetal mengajak berbincang, sosiofugal menjauhkan."],["Sosial","Tas, jaket, atau laptop berfungsi sebagai penanda teritori."]]},
z6:{n:"Material",a:[196,138,60,64],c:'t',w:-1,f:[["Lestari","Material dinilai dari keawetan, perawatan, dan kemampuan beradaptasi, bukan hanya penampilan."],["Aman","Lantai licin saat basah dan rak tanpa penahan menambah risiko cedera."],["Fisik","Barang yang sering dipakai ditaruh di zona jangkauan yang mudah."]]}};
function mp(){let s='<svg viewBox="0 0 360 300" class="map" role="group" aria-label="Studio desain dilihat dari atas">';
for(const k in Z){const z=Z[k],[x,y,w,h]=z.a;s+='<rect class="zn z'+z.c+'" data-z="'+k+'" tabindex="0" role="button" aria-label="'+z.n+'" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="6"/><text x="'+(x+w/2)+'" y="'+(y+15)+'">'+z.n+'</text>'}
for(let i=0;i<4;i++)s+='<rect class="rk" x="54" y="'+(92+i*24)+'" width="70" height="12" rx="3"/>';
[[80,42],[150,42],[226,50],[226,100]].forEach(c=>{s+='<circle class="rk" cx="'+c[0]+'" cy="'+c[1]+'" r="12"/>'});
[[0,96,150],[1,106,28],[2,262,60],[3,270,160]].forEach(a=>{const p=P[a[0]];s+=sp(p[2],p[3],22,a[1],a[2])});
return s+'<text x="180" y="291">Pintu masuk</text></svg>'}
function inf(id){const z=Z[id],p=z.w>=0?P[z.w]:0;document.querySelectorAll('#mp .zn').forEach(e=>e.classList.toggle('on',e.dataset.z===id));
$('in').innerHTML='<div class="pc">'+(p?sp(p[2],p[3],56):'')+'<div><h3>'+z.n+'</h3>'+(p?'<small>Tokoh: '+p[0]+' ('+p[1]+')</small>':'')+'</div></div>'+z.f.map(f=>'<p><span class="bg">'+f[0]+'</span>'+f[1]+'</p>').join('')}
$('mp').innerHTML=mp();inf('z3');
$('mp').addEventListener('click',e=>{const z=e.target.closest('.zn');if(z){inf(z.dataset.z);bp(520,.08)}});
const SA=["Pernyataan benar, alasan benar, dan keduanya berhubungan sebab-akibat","Pernyataan benar, alasan benar, tetapi tidak berhubungan sebab-akibat","Pernyataan benar, alasan salah","Pernyataan salah, alasan benar","Pernyataan dan alasan keduanya salah"];
const LB={s:"Pernyataan dan alasan",p:"Pilihan ganda",m:"Pilih semua yang benar",j:"Jodohkan",o:"Urutkan",k:"Klik ilustrasi",e:"Esai"};
const L=[
{n:"Dasar dan peta",k:[["Sistem, bukan benda","Ergonomi memandang manusia, tugas, perabot, dan lingkungan sebagai satu sistem. Yang disesuaikan adalah rancangannya, bukan tubuh penggunanya. Tujuannya aman, nyaman, efisien, dan sehat."],["Tiga ranah, empat dimensi","IEA membagi ergonomi menjadi fisik, kognitif, dan organisasi. Di kelas dipakai empat dimensi manusia: fisik, fisiologis, psikologis dan kognitif, sosial dan budaya (REFERENSI: IEA 2000, slide Dimensi Manusia)."]],q:[
["s","Merancang untuk P50 menjamin sebagian besar pengguna nyaman di semua ukuran tubuh.","P50 adalah nilai tengah populasi.",3,"Alasannya benar, tetapi nilai tengah satu ukuran tidak mewakili ujung rentang maupun kombinasi ukuran, jadi pernyataannya salah."],
["m","Pilih semua pernyataan yang benar tentang ruang lingkup ergonomi",["Ergonomi berkaitan dengan kinerja sistem, bukan hanya kenyamanan.","Ergonomi hanya memperhatikan tubuh, bukan pikiran.","Ergonomi memanfaatkan data tentang kemampuan dan batas manusia untuk merancang.","Ergonomi selesai begitu produk diproduksi sehingga evaluasi pemakaian tidak perlu."],[0,2],"Ergonomi mencakup tubuh dan pikiran serta kinerja sistem, dan pemakaian nyata tetap perlu dievaluasi."],
["p","Seorang desainer menyebut sebuah kursi “ergonomis” hanya karena mahal dan berbusa tebal. Penilaian paling tepat adalah",["Benar, kenyamanan terlihat dari harga","Belum tentu, ergonomis dinilai dari kecocokan dengan pengguna dan tugasnya","Benar, busa tebal selalu mengurangi beban statis","Salah, kursi tidak bisa ergonomis"],1,"Label ergonomis perlu dibuktikan lewat kecocokan dimensi, tugas, dan durasi pemakaian."],
["s","Saat pengguna mengeluh pegal, langkah ergonomis yang utama adalah merancang ulang perabot atau tugasnya, bukan sekadar menyuruh pengguna duduk lebih tegak.","Ergonomi menyesuaikan rancangan dengan manusia, bukan manusia dengan rancangan.",0,"Imbauan dan pelatihan lebih lemah daripada mengubah sumber masalahnya."],
["m","Pilih semua pernyataan yang benar tentang ergonomi",["Sasaran ergonomi mencakup keselamatan, kenyamanan, dan efisiensi.","Ergonomi hanya berlaku di tempat kerja industri, bukan di rumah atau ruang publik.","Ergonomi memandang manusia, tugas, perabot, dan lingkungan sebagai satu sistem.","Perabot yang nyaman dipakai 5 menit pasti nyaman dipakai 5 jam."],[0,2],"Ergonomi berlaku di mana pun ada manusia dan benda. Ketidaknyamanan sering baru muncul setelah durasi panjang."],
["j","Jodohkan masalah dengan dimensi yang paling dominan",[["Kaki menggantung di kursi","Fisik"],["Silau layar dan ruang gerah","Fisiologis"],["Pengunjung tersesat karena denah rumit","Psikologis dan kognitif"],["Orang asing terpaksa duduk berdekatan","Sosial dan budaya"]],"Satu masalah bisa menyentuh beberapa dimensi, jadi pilih yang paling dominan."],
["p","Alasan paling kuat mengapa “rata-rata” bermasalah sebagai dasar desain adalah",["Rata-rata sulit dihitung","Hampir tidak ada orang yang rata-rata di semua ukuran sekaligus, dan rata-rata mengabaikan ujung rentang","Data rata-rata selalu salah","P50 hanya berlaku untuk pria"],1,"Orang yang rata-rata di satu ukuran sering tidak rata-rata di ukuran lain."],
["k","Klik area yang paling terkait dengan pengunjung baru yang kesulitan memahami arah masuk","z1","Pintu dan papan petunjuk berkaitan dengan keterbacaan ruang: tengaran, simpul, dan titik keputusan."],
["o","Urutkan intervensi ergonomi dari yang paling kuat ke paling lemah",["Hilangkan sumber masalah atau tugas yang bermasalah","Ubah rancangan perabot dan perlengkapan (rekayasa)","Atur jadwal, rotasi, dan prosedur kerja","Imbauan dan pelatihan perilaku"],"Makin dekat ke sumber masalah, makin andal. Solusi yang bergantung pada kedisiplinan pengguna paling mudah gagal."]]},
{n:"Tubuh",k:[["Antropometri","Statis mengukur tubuh diam (tinggi, panjang lengan), fungsional mengukur tubuh bergerak (jangkauan, rentang gerak). Ukuran berbeda menurut usia, jenis kelamin, etnis, pekerjaan, dan zaman, jadi data harus sesuai populasi pengguna."],["Memilih persentil","Ruang bebas mengikuti ujung besar (P95), jangkauan mengikuti ujung kecil (P5), yang sangat bervariasi dibuat bisa disetel, dan P50 hanya untuk penyetelan atau total. Duduk lama adalah beban statis, jadi gerak dan ganti postur penting."]],q:[
["s","Data antropometri mahasiswa dari satu universitas dapat dipakai langsung sebagai standar untuk seluruh penduduk.","Ukuran tubuh dipengaruhi etnis, usia, dan zaman.",3,"Alasan yang benar justru menjelaskan mengapa pernyataannya salah: sampel satu kampus tidak mewakili populasi."],
["j","Jodohkan keputusan desain dengan persentil pembatasnya",[["Tinggi pintu dan kolong meja","P95"],["Tinggi rak teratas yang harus terjangkau","P5"],["Tinggi dudukan agar kaki menapak lantai","P5"],["Rentang penyetelan kursi kantor","P5 sampai P95"]],"Ruang bebas dibatasi ujung besar, jangkauan dan tinggi dudukan dibatasi ujung kecil, dan penyetelan melayani seluruh rentang."],
["m","Pilih semua pernyataan yang benar tentang postur dan kelelahan",["Beban statis dapat melelahkan otot walaupun postur terlihat benar.","Postur duduk terbaik adalah satu posisi baku yang dipertahankan.","Sendi yang bekerja dekat posisi netral umumnya lebih hemat tenaga.","Makin sering berganti postur, makin besar risiko cedera otot."],[0,2],"Variasi postur dan gerak mengurangi beban statis, dan posisi netral lebih hemat tenaga."],
["p","Untuk kursi yang dipakai banyak orang dengan tubuh berbeda, strategi paling bertanggung jawab biasanya adalah",["Merancang untuk P50 saja","Menyediakan penyetelan atau beberapa ukuran untuk menjangkau rentang pengguna","Merancang untuk P95 karena yang besar paling berisiko","Memakai data luar negeri tanpa diperiksa"],1,"Penyetelan atau beberapa ukuran melayani rentang, bukan satu titik."],
["o","Urutkan alur memakai data antropometri dalam desain",["Tentukan populasi pengguna","Pilih dimensi tubuh yang relevan dengan tugas","Tentukan persentil pembatas tiap dimensi","Tambahkan kelonggaran (pakaian, sepatu, gerak)","Uji rancangan dengan pengguna nyata"],"Data dipilih sesuai populasi dan tugas, diterjemahkan lewat persentil dan kelonggaran, lalu diuji."],
["s","Tinggi pintu dirancang dengan persentil besar, sedangkan tinggi jangkauan rak dengan persentil kecil.","Hambatan ruang bebas menyulitkan orang bertubuh besar, sedangkan keterjangkauan menyulitkan orang bertubuh kecil.",0,"Pilih ujung rentang yang paling dirugikan oleh batasan tersebut."],
["m","Pilih semua pernyataan yang benar tentang antropometri",["Antropometri fungsional mengukur tubuh dalam keadaan bergerak, misalnya jangkauan.","Data antropometri satu populasi otomatis berlaku untuk populasi lain.","Ukuran tubuh bisa berubah antar generasi sehingga data lama perlu diperbarui.","Persentil ke-5 berarti 95 persen orang lebih kecil darinya."],[0,2],"Data harus sesuai populasi dan zaman. P5 berarti hanya 5 persen orang yang lebih kecil."],
["j","Jodohkan istilah dengan artinya",[["Fleksi","Menekuk sendi sehingga sudutnya mengecil"],["Ekstensi","Meluruskan sendi kembali"],["Posisi netral","Sendi dan tulang belakang pada kondisi paling santai"],["Beban statis","Otot menegang lama tanpa gerak sehingga cepat lelah"]],"Duduk membungkuk lama adalah fleksi yang menetap dan menjadi beban statis."],
["p","Semua berikut dapat mengurangi keluhan akibat duduk lama, KECUALI",["Dudukan dan sandaran yang bisa disetel","Kesempatan berganti postur dan bergerak","Satu postur yang dianggap benar dan dipertahankan sepanjang hari","Tinggi meja yang sesuai tinggi siku"],2,"Postur terbaik adalah postur berikutnya. Menahan satu postur menciptakan beban statis."],
["k","Seorang mahasiswi bertubuh kecil mengeluh bahunya pegal saat mengetik dan kakinya menggantung. Klik objek yang paling mungkin menjadi sumber masalah","z3","Meja dan kursi berukuran tetap sering tidak cocok untuk ujung bawah rentang, dan perlu penyetelan atau pijakan kaki."],
["e","Jelaskan mengapa kursi dan meja satu ukuran untuk semua pengguna hampir pasti merugikan sebagian orang, lalu sebutkan dua strategi desain untuk mengatasinya.","Poin: variasi tubuh (persentil, usia, jenis kelamin), mitos rata-rata, ruang bebas dibatasi ujung besar dan jangkauan ujung kecil, beban statis akibat ketidakcocokan. Strategi: penyetelan, beberapa ukuran, pijakan kaki atau penyangga, uji dengan pengguna nyata."]]},
{n:"Lingkungan dan otak",k:[["Fisiologis","Kenyamanan termal dipengaruhi suhu udara, kelembapan, kecepatan angin, suhu permukaan sekitar, aktivitas, dan pakaian. Cahaya yang baik bergantung pada iluminansi, silau, dan kontras, bukan hanya terang. Bunyi dinilai dari tingkat dan gangguannya."],["Kognitif","Memori kerja terbatas (sekitar 4 potong informasi menurut riset modern), jadi ruang harus mudah dibaca. Affordance adalah tindakan yang ditawarkan benda, signifier adalah petunjuk yang memperlihatkannya. Kesalahan bisa berupa slip (niat benar, tindakan keliru) atau mistake (niat yang keliru). REFERENSI: Norman, Reason, Cowan."]],q:[
["s","Memori kerja manusia terbatas sehingga ruang yang membingungkan menambah beban kognitif.","Memori kerja mampu menyimpan puluhan butir informasi sekaligus.",2,"Pernyataan benar, tetapi alasannya salah: kapasitas memori kerja sangat terbatas, dan itulah yang menjelaskan pernyataannya."],
["j","Jodohkan gejala dengan konsep penjelasnya",[["Orang berkali-kali salah memilih pintu yang mirip","Signifier yang menyesatkan"],["Pengunjung baru tidak menemukan arah dan terus bertanya","Keterbacaan ruang rendah"],["Mata cepat lelah karena kilau lampu pada layar","Silau"],["Ruang ber-AC terasa lembap walau suhunya rendah","Kelembapan dalam kenyamanan termal"]],"Setiap gejala punya konsep penjelas berbeda, jadi diagnosis dimulai dari gejalanya."],
["m","Pilih semua pernyataan yang benar tentang kesalahan manusia dalam desain",["Mistake adalah kesalahan niat atau rencana, bukan sekadar salah gerak.","Menyalahkan pengguna adalah cara paling efektif mencegah kesalahan berulang.","Forcing function membuat tindakan yang salah sulit atau mustahil dilakukan.","Umpan balik yang jelas membantu pengguna menyadari dan memperbaiki kesalahan."],[0,2,3],"Kesalahan yang berulang biasanya sinyal rancangan yang perlu diperbaiki, bukan semata kelalaian pengguna."],
["p","Papan petunjuk sebuah gedung sudah lengkap dan benar, tetapi terhalang tanaman besar di persimpangan koridor. Masalah utamanya adalah",["Informasinya salah","Informasi tidak terlihat di titik keputusan sehingga tidak bisa dipakai","Pengguna tidak mau membaca","Papan terlalu kecil menurut hukum"],1,"Informasi yang benar tetapi tidak terlihat di titik keputusan sama saja dengan tidak ada."],
["s","Ruangan dengan lampu sangat terang tetap bisa membuat mata cepat lelah.","Silau dan kontras berlebihan membebani mata walaupun iluminansinya tinggi.",0,"Terang saja tidak cukup, perhatikan juga silau, kontras, dan arah cahaya."],
["m","Pilih semua pernyataan yang benar",["Kenyamanan termal dipengaruhi kelembapan dan kecepatan angin, bukan hanya suhu udara.","Affordance dan signifier adalah dua istilah untuk hal yang sama.","Slip adalah kesalahan pelaksanaan padahal niat sudah benar.","Memori kerja manusia mampu menampung puluhan butir informasi sekaligus."],[0,2],"Affordance adalah kemungkinan tindakan, signifier adalah petunjuknya. Memori kerja sangat terbatas."],
["j","Jodohkan istilah dengan artinya",[["Affordance","Kemungkinan tindakan yang ditawarkan suatu benda"],["Signifier","Petunjuk yang memberi tahu tindakan apa yang mungkin"],["Beban kognitif","Seberapa berat otak bekerja memahami dan memutuskan"],["Tengaran","Penanda khas yang membantu orang mengenali tempat"]],"Pegangan pintu yang mengajak ditarik adalah contoh signifier."],
["p","Penjelasan yang paling tepat menurut desain kognitif adalah",["Pengguna kurang teliti dan perlu dilatih","Signifier pada pegangan menyiratkan tindakan yang salah","Pintunya terlalu berat","Pengguna lupa urutan tindakan"],1,"Pegangan yang mengajak menarik adalah signifier yang menyesatkan. Menyalahkan pengguna mengabaikan rancangan.","Di sebuah ruang tunggu, orang terus menarik pintu yang seharusnya didorong.",1],
["k","Klik area yang paling terkait dengan silau, suhu, dan bunyi","z4","Cahaya, panas matahari, dan bunyi luar masuk lewat jendela dan lampu, itulah ranah fisiologis."],
["p","Penyebab yang paling perlu diperiksa lebih dulu adalah",["Warna dinding","Kelembapan dan pertukaran udara","Tinggi meja","Jumlah kursi"],1,"Suhu rendah tidak menjamin nyaman: kelembapan, ventilasi, dan kualitas udara memengaruhi rasa pengap dan kewaspadaan.","Sebuah ruang kerja bersama ber-AC bersuhu rendah, tetapi penghuninya mengeluh pengap dan mengantuk.",2],
["e","Jelaskan mengapa ruang yang sudah memenuhi standar ukuran dan cahaya tetap bisa membingungkan pengunjung baru, lalu sebutkan dua perbaikan dari sisi kognitif.","Standar fisik tidak menjamin keterbacaan. Poin: memori kerja terbatas dan beban kognitif, tengaran dan simpul tidak jelas, titik buta, signifier menyesatkan. Perbaikan: penanda konsisten di titik keputusan, tengaran khas, pengelompokan fungsi, mengurangi pilihan sekaligus."]]},
{n:"Orang lain dan semua orang",k:[["Sosial dan budaya","Hall membagi jarak antarmanusia menjadi intim, personal, sosial, dan publik. Orang mengatur teritori dan privasi lewat penanda dan jarak. Ruang bisa sosiopetal (mengajak interaksi) atau sosiofugal (menjauhkan). Budaya membentuk postur dan kebiasaan, misalnya duduk lesehan (REFERENSI)."],["Inklusif dan lestari","Universal design punya tujuh prinsip (Mace dkk.): penggunaan adil, fleksibel, sederhana dan intuitif, informasi mudah ditangkap, toleran terhadap kesalahan, upaya fisik rendah, serta ukuran dan ruang memadai. UU 8 Tahun 2016 memandang disabilitas muncul dari pertemuan keterbatasan dengan hambatan lingkungan. Desain lestari menimbang keawetan, perawatan, dan kemampuan beradaptasi."]],q:[
["s","Susunan kursi sosiofugal cenderung mengurangi interaksi antar pengguna.","Hall membagi jarak antarmanusia menjadi intim, personal, sosial, dan publik.",1,"Keduanya benar, tetapi pembagian jarak Hall bukan penyebab susunan sosiofugal mengurangi interaksi."],
["j","Jodohkan konsep dengan contohnya dalam interior",[["Teritori","Tas dan laptop dipakai untuk menandai tempat duduk"],["Privasi","Pengguna mengatur seberapa terbuka dirinya terhadap orang lain"],["Sosiopetal","Kursi disusun melingkar saling berhadapan"],["Penyangga jarak","Kursi kosong di antara dua orang yang tidak saling kenal"]],"Konsep sosial ruang menjelaskan mengapa orang menata tempat dan jarak, bukan sekadar ukuran meja."],
["p","Sebuah mushala kampus hanya punya tempat wudu dengan keran tinggi dan lantai licin, dan yang paling dirugikan adalah lansia dan pengguna kursi roda. Pendekatan inklusif yang paling kuat adalah",["Membuat tempat wudu terpisah untuk kelompok itu","Merancang satu area dengan permukaan antiselip, ruang manuver, pegangan, keran mudah dijangkau, dan opsi duduk untuk semua","Memasang tulisan hati-hati","Menganggap kebutuhan itu jarang"],1,"Satu rancangan yang mengurangi hambatan bagi banyak pengguna lebih sesuai dengan universal design daripada fasilitas terpisah."],
["s","Fasilitas khusus yang dipisah untuk satu kelompok pengguna belum tentu sesuai dengan universal design.","Universal design berusaha menyediakan satu rancangan yang dapat dipakai sebanyak mungkin orang tanpa pemisahan.",0,"Pemisahan bisa memberi label pada pengguna dan menyisakan kelompok lain tanpa akses yang setara."],
["m","Pilih semua pernyataan yang benar",["Dalam model sosial, hambatan utama disabilitas berasal dari lingkungan dan sikap yang tidak aksesibel.","Universal design berarti satu desain yang memuaskan setiap individu secara sempurna.","Kursi kosong di antara orang asing dapat berfungsi sebagai penyangga jarak personal.","Kebiasaan budaya seperti duduk bersila tidak perlu dipertimbangkan dalam ergonomi."],[0,2],"Universal design mengejar pemakaian seluas mungkin, bukan kepuasan sempurna. Budaya membentuk postur dan kebiasaan."],
["j","Jodohkan prinsip universal design dengan contohnya",[["Penggunaan yang adil","Pintu otomatis yang sama untuk semua pengunjung"],["Fleksibel dalam penggunaan","Meja dengan tinggi yang bisa disetel dan nyaman bagi tangan kiri maupun kanan"],["Upaya fisik rendah","Tuas pintu yang bisa dioperasikan dengan siku"],["Informasi mudah ditangkap","Jalur lantai dengan kontras warna dan tekstur berbeda"]],"Satu rancangan bisa memenuhi beberapa prinsip sekaligus."],
["p","Semua kursi di ruang tunggu menghadap dinding sehingga orang tidak berhadapan. Susunan ini disebut",["Sosiopetal","Sosiofugal","Teritori primer","Defensible space"],1,"Sosiofugal menjauhkan orang dan mengurangi interaksi. Sosiopetal mengajak berhadapan."],
["k","Klik area tempat orang asing sering terpaksa duduk berdekatan dan memakai tas untuk menandai wilayah","z5","Area duduk bersama adalah tempat proksemik dan teritori paling terasa."],
["p","Penjelasan yang paling masuk akal dari sisi sosial dan ruang adalah",["Lansia tidak suka kafe","Kebutuhan akan batas teritori, rasa aman, dan sandaran di tepi ruang","Kursi di tengah selalu lebih mahal","Dinding selalu lebih terang"],1,"Banyak orang mencari tepi ruang untuk rasa aman dan kendali atas lingkungannya, dan sandaran juga mengurangi beban tubuh. Dugaan ini perlu diuji lewat observasi (HIPOTESIS).","Di sebuah kafe, pengunjung lansia selalu memilih kursi di dekat dinding dan menolak kursi di tengah ruangan.",3],
["k","Klik objek yang paling terkait dengan akses setara bagi pengguna kursi roda, lansia, dan orang dengan kereta bayi","z2","Satu akses landai yang dipakai semua orang sesuai dengan universal design."]]},
{n:"Bukti dan integrasi",k:[["Bukti berlabel","Keputusan ergonomis perlu bukti berlabel: UKUR (kamu ukur sendiri), OBSERVASI (kamu lihat), REFERENSI (dari sumber), ESTIMASI (hitungan kasar), HIPOTESIS (dugaan yang belum diuji). Data populasi lain atau data lama perlu diperiksa sebelum dipakai."],["Metode dan masa depan","Metode umum: observasi, wawancara, kuesioner keluhan, pengukuran, uji pengguna, dan simulasi tubuh digital. Prinsip yang sama dipakai untuk manusia dan robot: kenali tubuh dan tugas penggunanya sebelum merancang."]],q:[
["s","Angka yang dikutip dari sumber sekunder tidak perlu dicek asalnya jika sudah berlabel REFERENSI.","Label REFERENSI berarti angka itu pasti benar.",4,"Keduanya salah: REFERENSI hanya menunjukkan asal angka, dan angka itu tetap perlu dicek, termasuk ke sumber aslinya."],
["j","Jodohkan keadaan dengan label bukti yang paling tepat",[["Lebar lorong diukur sendiri dengan meteran","UKUR"],["Mencatat orang menunduk saat memakai HP","OBSERVASI"],["Mengutip persentil dari sebuah jurnal","REFERENSI"],["Menghitung kasar luas ruang dari hitungan ubin","ESTIMASI"],["Menduga lampu lorong terlalu redup padahal belum diukur","HIPOTESIS"]],"Label menunjukkan asal dan kekuatan bukti, bukan seberapa meyakinkan angkanya."],
["p","Dua studi sama-sama menyimpulkan kursi A mengurangi nyeri punggung. Studi 1 acak terkontrol dengan 200 pengguna, studi 2 hanya tanya jawab setelah penyuluhan pada satu kelompok kecil. Penilaian paling tepat adalah",["Keduanya sama kuat","Studi 1 lebih kuat untuk sebab-akibat, studi 2 lemah karena tanpa pembanding dan bergantung pada pengakuan","Studi 2 lebih kuat karena lebih personal","Tidak ada yang bisa dinilai"],1,"Desain studi menentukan kekuatan bukti: pembanding, ukuran sampel, dan pengukuran objektif."],
["s","Memakai satu angka dari satu jurnal tanpa memeriksa populasi dan tahun datanya berisiko menghasilkan desain yang salah.","Ukuran tubuh bergantung pada populasi dan zaman.",0,"Periksa asal data sebelum memakainya sebagai dasar keputusan."],
["m","Pilih semua pernyataan yang benar tentang bukti",["Hasil pengukuran sendiri di lapangan berlabel UKUR.","Dugaan yang belum diuji boleh diberi label UKUR jika terdengar meyakinkan.","Jurnal pengabdian masyarakat dengan evaluasi tanya jawab sama kuatnya dengan eksperimen terkontrol untuk membuktikan sebab-akibat.","Angka yang dikutip dari sumber lain tetap perlu dicek ke sumber aslinya bila dipakai sebagai dasar keputusan."],[0,3],"Label menjaga kejujuran, dan kekuatan bukti berbeda-beda tergantung desain studinya."],
["o","Urutkan langkah sebuah studi ergonomi",["Merumuskan masalah dan pengguna","Mengumpulkan data (observasi, ukur, wawancara)","Menganalisis kecocokan dengan rentang pengguna","Merancang rekomendasi","Menguji dan mengevaluasi hasil"],"Rekomendasi tanpa data adalah tebakan, dan tanpa evaluasi tidak diketahui berhasil atau tidak."],
["p","Klien ingin lantai yang awet untuk area yang sering dilewati lansia, tetapi permukaan kayu solid licin saat basah. Cara berpikir paling tepat adalah",["Pilih kayu karena awet, soal keselamatan urusan pengguna","Seimbangkan keawetan, daya cengkeram, dan perawatan, lalu uji pilihan material","Pilih yang termurah","Ganti dengan karpet di semua area"],1,"Ergonomi dan keberlanjutan sering saling bertukar guna. Keputusan dipertanggungjawabkan lewat beberapa kriteria sekaligus."],
["k","Seorang auditor menemukan lantai licin saat basah dan rak tanpa penahan di satu area. Klik area yang berkaitan dengan keselamatan dan keawetan material","z6","Material, lantai, dan rak menentukan keselamatan, perawatan, dan umur pakai."],
["o","Urutkan kekuatan bukti dari yang paling lemah ke paling kuat",["Dugaan tanpa pengujian","Observasi tunggal tanpa pembanding","Studi sampel kecil dengan pengukuran objektif","Studi terkontrol bersampel besar dengan pembanding"],"Makin ada pembanding, pengukuran objektif, dan sampel memadai, makin kuat bukti untuk sebab-akibat."],
["e","Pilih satu objek di studio, uraikan masalah ergonomisnya dari tiga dimensi berbeda, lalu usulkan satu perbaikan yang bisa diuji.","Poin: memilih objek, masalah pada tiga dimensi (fisik, fisiologis, kognitif, sosial), keterkaitan dengan konsep, usulan perbaikan yang spesifik, dan cara mengujinya lewat observasi, ukuran, atau keluhan dengan label bukti."],
["e","Seorang teman berkata ergonomi cukup dengan menghafal tabel ukuran dari buku. Tulis bantahanmu memakai sedikitnya tiga konsep.","Poin: data populasi dan zaman, mitos rata-rata dan rentang persentil, dimensi lain (fisiologis, kognitif, sosial), keberagaman pengguna dan universal design, bukti berlabel dan uji lapangan, durasi serta konteks pemakaian."]]}];
L.push({n:"Ujian simulasi",k:[["Cara kerja","Sepuluh soal acak dari semua level, tanpa esai supaya skor bisa dihitung. Ulangi untuk mendapat kombinasi baru."]],q:[]});

const DN=["..........gggg..",".........gggggg.",".........gwdggg.",".........gggggg.",".........gwgwgg.",".....gggggggggg.","...gggggggggg.g.","..ggggggggggg...",".ggggyyyyggg....","gggggyyyyggg....",".ggggyyyyggg....","..gg..gg.gg.....","..gg..gg.gg.....","..dd..dd.dd....."];
const KJ=["....s......s....","....ss....ss....","...gggggggggg...","..gggggggggggg..","..gwdgggggwdgg..","..gggggggggggg..","..gggwwwwwwggg..","...ggggggggggg..",".s.gggyyyyggg.s.",".gggggyyyyggggg.",".ggg.gyyyyg.ggg.",".gg..gyyyyg..gg.",".....gggggg.....",".....gg..gg.....",".....gg..gg.....","....ddd..ddd...."];
const MO=[["Dino Kecil",DN,{g:'#4ade80',y:'#fde68a'},84,1],["Raptor Lapar",DN,{g:'#fb923c',y:'#fef3c7'},100,1],["Dino Raksasa",DN,{g:'#a78bfa',y:'#ddd6fe'},120,1],["Kaiju Rawa",KJ,{g:'#22c55e',y:'#bbf7d0',s:'#facc15'},110,0],["Kaiju Api",KJ,{g:'#ef4444',y:'#fecaca',s:'#fde047'},124,0],["Raja Kaiju",KJ,{g:'#1e3a8a',y:'#7dd3fc',s:'#38bdf8'},140,0]],TS=[0,60,50,45,40,35];
function ms(m,c,w,f){const h=m.length;return '<svg class="sp'+(f?' fx':'')+'" viewBox="0 0 16 '+h+'" width="'+w+'" height="'+(w*h/16)+'" shape-rendering="crispEdges">'+m.map((r,y)=>[...r].map((ch,x)=>ch==='.'?'':'<rect x="'+x+'" y="'+y+'" width="1" height="1" fill="'+(ch==='w'?'#fff':ch==='d'?'#16203a':c[ch])+'"/>').join('')).join('')+'</svg>'}


/* ---------- bos: Ambaruwo dipindah dari tokoh pilihan menjadi bos terakhir (level 6) ---------- */
const PH=window.PixelHeroes,HERO=PH.HEROES,BOSS='ambaruwo',HID=PH.ORDER.filter(i=>i!==BOSS),NLV=7,BOSSLV=6,DUELLV=7;
L.push({n:"Roh Purnama",k:[
["Roh Purnama","Ambaruwo adalah bos terakhir Ergo Arena. Ia menyerang dengan cakar bayangan, panggilan serigala, kawanan gagak, dan aura kegelapan. Semua serangannya datang dari karakter yang sama dengan karakter pilihan, hanya saja kali ini ia berdiri di seberangmu."],
["Aturan bos","Dua belas soal acak dari semua level tanpa esai, waktu 30 detik per soal. Jawab benar untuk menyerang. Jawab salah atau kehabisan waktu, Ambaruwo menyerang dan kamu kehilangan 1 nyawa. Saat tiga nyawamu habis, ia melepas Purnama Kegelapan."],
["Cara menang","Habiskan darah Ambaruwo sebelum nyawamu habis. Serangan terakhirmu adalah ultimate dari karakter yang sedang kamu pakai."]],q:[]});
MO[BOSSLV]=["Ambaruwo",null,null,115,0];TS[BOSSLV]=30;

/* ---------- keadaan kuis ---------- */
let lv=0,qi=0,sc=0,lives=3,mx=1,mc=1,rl=0,tmr;
let ko=false,fz=0,finKe=0,akhir='',mulai=0;   /* ko: lawan sudah tumbang; fz: serangan penutup 0 belum, 1 berjalan, 2 selesai; akhir: '', 'menang', 'kalah' */
const hz=()=>'♥'.repeat(Math.max(lives,0))+'♡'.repeat(3-Math.max(lives,0));
const isBoss=()=>lv===BOSSLV,duelOn=()=>!!(window.DUEL&&DUEL.on);
const nSoal=i=>i===5?10:i===6?12:L[i].q.filter(q=>q[0]!=='e').length;

/* ---------- karakter pixel yang dipilih (dipakai kuis, bos, karakter, dan duel) ---------- */
const PFOTO={},PBIG={};
PH.ORDER.forEach(id=>{PFOTO[id]=PH.portrait(id,56).toDataURL()});
const potret=(id,n)=>{const k=id+'/'+n;return PBIG[k]||(PBIG[k]=PH.portrait(id,n).toDataURL())};
const okMine=h=>HERO[h]&&h!==BOSS?h:'paroro';
let px=okMine(store.get('ergo.hero'));
const setPx=id=>{px=okMine(id);store.set('ergo.hero',px)};
const normal=id=>HERO[id].skills.filter(s=>!s.final),ultOf=id=>HERO[id].skills.find(s=>s.final);

/* ---------- Arena: dua panggung PixelHeroes yang bergantian tampil ----------
   Panggung A: kamu di kiri, lawan di kanan. Semua jurusmu dimainkan di sini.
   Panggung B: lawan (pahlawan) berdiri sebagai penyerang dan kamu sebagai sasaran, lalu seluruh gambarnya dicerminkan,
   sehingga di layar kamu tetap di kiri dan lawan di kanan. Dengan begitu jurus lawan yang ditulis untuk "pahlawan di kiri"
   tampil benar tanpa mengubah satu pun kode jurus. Hanya satu kanvas yang terlihat pada satu waktu. */
function mkArena(){
  let A=null,B=null,cur='A',wrap=null,cA=null,cB=null,cfg={me:'paroro',foe:null,theme:''},mi=0,fi=0,sig='';
  const foeHero=()=>!!(cfg.foe&&cfg.foe.hero),style=()=>foeHero()?'fall':'shatter';
  function build(){if(wrap)return;wrap=document.createElement('div');wrap.className='stg';
    cA=document.createElement('canvas');cA.className='phc';cA.setAttribute('role','img');
    cB=document.createElement('canvas');cB.className='phc';cB.hidden=true;cB.setAttribute('aria-hidden','true');wrap.append(cA,cB)}
  const stA=()=>{build();if(!A){PH.audio.enabled=!!on;A=PH.createStage(cA,{hero:cfg.me})}return A};
  const stB=()=>{build();if(!B)B=PH.createStage(cB,{hero:cfg.foe.hero,foeHero:cfg.me,mirror:true});return B};
  function label(){if(!cA)return;const f=cfg.foe;cA.setAttribute('aria-label','Arena: '+HERO[cfg.me].name+(f?' melawan '+(f.hero?HERO[f.hero].name:'monster'):''))}
  function apply(){
    const a=stA(),f=cfg.foe;mi=fi=0;
    a.themeOv=cfg.theme||null;a.setHero(cfg.me);
    if(f&&f.monster)a.setEnemy(f.monster);else if(f&&f.hero)a.setEnemyHero(f.hero);else a.setEnemyNone();
    if(f&&f.hero){const b=stB();b.themeOv=cfg.theme||null;b.setHero(f.hero);b.setEnemyHero(cfg.me)}
    show('A');label()}
  function setup(me,foe,theme){cfg={me,foe:foe||null,theme:theme||''};sig=me+'|'+(foe?foe.hero||'m':'')+'|'+(theme||'');apply()}
  /* sama seperti setup, tetapi tidak mengulang kalau susunannya belum berubah (dipakai ruang tunggu duel) */
  function ensure(me,foe,theme){const s=me+'|'+(foe?foe.hero||'m':'')+'|'+(theme||'');if(s!==sig||!A)setup(me,foe,theme)}
  function show(w){
    if(!wrap)return;if(w==='B'&&!B)w='A';
    if(w!==cur){const old=cur==='B'?B:A;if(old&&old.busy)old._interrupt()}
    cA.hidden=w!=='A';cB.hidden=w!=='B';cur=w}
  function mount(el){build();if(el){if(wrap.parentNode!==el)el.appendChild(wrap)}else if(wrap.parentNode)wrap.remove()}
  /* jurusmu. key kosong = jurus biasa berikutnya */
  function me(key,o){const a=stA();show('A');const n=normal(cfg.me);return a.play(key||n[mi++%n.length].key,o||{})}
  /* serangan lawan: monster maju menerjang, pahlawan memakai jurus biasanya */
  function foe(key,o){
    if(foeHero()){const b=stB(),n=normal(cfg.foe.hero);show('B');return b.play(key||n[fi++%n.length].key,o||{})}
    const a=stA();show('A');return a.enemyAttack(o||{})}
  const ult=(side,o)=>{o=Object.assign({stay:true,koStyle:style()},o||{});return side==='foe'?foe('final',o):me('final',o)};
  function celebrate(side){const o={koStyle:style()};if(side==='foe'&&foeHero()){const b=stB();show('B');return b.result(true,o)}const a=stA();show('A');return a.result(true,o)}
  const lose=()=>{const a=stA();show('A');return a.result(false)};
  const stumble=o=>{const a=stA();show('A');return a.stumble(o||{})};
  const defeated=()=>{const a=stA();show('A');a.showDefeated()};
  const banner=(t,s,c)=>{const a=stA();show('A');a.showBanner(t,s,c)};
  const next=()=>{const n=normal(cfg.me);return n[mi%n.length].name};
  const busy=()=>!!((A&&A.busy)||(B&&B.busy));
  const settle=()=>{[A,B].forEach(s=>{if(s&&s.busy)s._interrupt()})};
  const dbg=()=>({cur,cfg,A:A&&{busy:A.busy,dead:A.enemy.dead,fallen:!!A.enemy.fallen,hero:A.heroId,theme:A.themeOv},B:B&&{busy:B.busy,dead:B.enemy.dead,fallen:!!B.enemy.fallen,hero:B.heroId}});
  return{setup,ensure,mount,show,me,foe,ult,celebrate,lose,stumble,defeated,banner,next,busy,settle,dbg,get cfg(){return cfg},get stageA(){return A},get stageB(){return B}}
}
const QA=mkArena(),DA=mkArena();


/* ---------- mesin kuis: lawan monster dan bos ---------- */
const hpW=()=>ko?0:Math.max(mc,0)/mx*100;
const musuh=()=>{const m=MO[lv];return{rows:m[1],colors:m[2],flip:!!m[4],scale:Math.min(8,Math.max(5,Math.round(m[3]/17.5)))}};
const foeOf=()=>duelOn()?{hero:DUEL.opHero()}:isBoss()?{hero:BOSS}:{monster:musuh()};
const themeOf=()=>duelOn()?'arena':isBoss()?HERO[BOSS].theme:'';
const AR=()=>duelOn()?DA:QA;
function pasang(){const h=$('phh');if(h)AR().mount(h)}
const sklHTML=()=>'<span>SKILL: <b>'+QA.next()+'</b></span><span>ULTIMATE: <b>'+ultOf(px).name+'</b></span>';
function hud(){const m=$('mhp');if(m)m.style.width=hpW()+'%';const z=$('hz');if(z)z.textContent=hz();const s=$('skl');if(s)s.innerHTML=sklHTML()}
/* gulir ke arena kalau sebagian besar tidak kelihatan, supaya jurusnya tertonton */
function intip(a){a=a||$('ar')||$('dhud');if(!a||!a.getClientRects().length)return;const r=a.getBoundingClientRect(),k=document.querySelector('header'),atas=k?k.getBoundingClientRect().bottom:0,terlihat=Math.min(r.bottom,innerHeight)-Math.max(r.top,atas);if(terlihat<Math.min(r.height,innerHeight-atas)*.96)a.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}
/* serangan penutup: ultimate karakter pilihanmu menumbangkan monster atau bos */
function seranganTerakhir(dmg){fz=1;const t=++finKe;intip();
QA.ult('me',{damage:Math.min(100,Math.max(1,Math.round(dmg))),onHit:()=>{if(t===finKe){ko=true;hud()}}}).then(()=>{if(t===finKe){fz=2;ko=true;hud();if(akhir==='menang')QA.celebrate('me')}})}
/* nyawamu habis di depan bos: Ambaruwo melepas ultimate-nya */
function bossAkhir(){fz=1;const t=++finKe;intip();
QA.ult('foe',{damage:1,onHit:()=>{if(t===finKe)hud()}}).then(()=>{if(t===finKe){fz=2;hud();if(akhir==='kalah')QA.celebrate('foe')}})}
function jurusBenar(){
/* serangan terakhir: darah lawan habis, atau ini soal bernilai yang terakhir */
const masihAda=L[lv].q.slice(qi+1).some(q=>q[0]!=='e');
if(lives>0&&(mc<=0||!masihAda))return seranganTerakhir(100*(mc+1)/mx);
intip();QA.me(null,{damage:Math.round(100/mx),onHit:hud})}
function seranganMusuh(){intip();if(isBoss()&&lives<=0)return bossAkhir();QA.foe(null,{damage:1,onHit:hud})}
function akhirKuis(w){akhir=w?'menang':'kalah';intip();
if(w){if(!fz)seranganTerakhir(100*Math.max(mc,1)/mx);       /* menang walau soal terakhir meleset */
else if(fz===2)QA.celebrate('me')}                          /* fz 1: serangan terakhir masih jalan, .then yang merayakan */
else if(isBoss()){if(!fz)bossAkhir();else if(fz===2)QA.celebrate('foe')}
else QA.lose();
hud()}
/* susun ulang panggung sesuai keadaan sekarang: ganti karakter, atau kembali dari halaman lain */
function pulihPanggung(){if(!$('phh'))return;QA.setup(px,foeOf(),themeOf());pasang();
if(akhir==='kalah'){if(isBoss())QA.celebrate('foe');else QA.lose()}
else if(akhir==='menang'||mc<=0||fz){ko=true;if(fz)fz=2;QA.defeated();if(akhir==='menang')QA.celebrate('me')}
hud()}
function resetPanggung(){ko=false;fz=0;akhir='';finKe++;QA.setup(px,foeOf(),themeOf())}
function pilihanHTML(){return '<div class="phpick" role="group" aria-label="Pilih karakter">'+['R','U','L'].map(t=>{const ids=HID.filter(id=>HERO[id].tier===t);return ids.length?'<div class="phg" data-tier="'+t+'" style="--tc:'+PH.TIERS[t].color+'"><span>'+PH.TIERS[t].name+'</span><div>'+ids.map(id=>'<button type="button" class="phb'+(px===id?' on':'')+'" data-px="'+id+'" aria-pressed="'+(px===id)+'"><img src="'+PFOTO[id]+'" alt="" width="56" height="56">'+HERO[id].name+'</button>').join('')+'</div></div>':''}).join('')+'</div>'}
function arena(){if(duelOn())return DUEL.hud();const m=MO[lv],bos=isBoss();
return '<div class="arena px'+(bos?' boss':'')+'" id="ar"><div class="hud"><span class="hz" id="hz">'+hz()+'</span><span><b>'+m[0]+(bos?' <i class="bt">BOS</i>':'')+'</b><span class="mbar"><i id="mhp" style="width:'+hpW()+'%"></i></span></span></div><div id="phh"></div><div class="skl" id="skl">'+sklHTML()+'</div><div class="tb"><i id="tbi"></i></div></div>'}
function tstart(s,f){let t=s;const i=$('tbi');i.style.width='100%';tmr=setInterval(()=>{t-=.1;i.style.width=Math.max(t/s*100,0)+'%';if(t<=0){clearInterval(tmr);f()}},100)}
function lvl(i){mulai=1;lv=i;qi=sc=0;
if(i===5)L[5].q=sh(L.slice(0,5).flatMap(l=>l.q).filter(q=>q[0]!=='e')).slice(0,10);
if(i===BOSSLV)L[BOSSLV].q=sh(L.slice(0,5).flatMap(l=>l.q).filter(q=>q[0]!=='e')).slice(0,12);
lives=3;mx=mc=L[i].q.filter(q=>q[0]!=='e').length;resetPanggung();
$('lv').innerHTML=L.slice(0,NLV).map((l,j)=>'<button data-l="'+j+'" class="'+(j===i?'on':'')+'"><span class="bg">'+(j===BOSSLV?'BOS':'LV '+j)+'</span>'+l.n+'</button>').join('');
$('ls').innerHTML='<h3>'+L[i].n+'</h3>'+L[i].k.map(k=>'<div class="card"><b>'+k[0]+'</b><p>'+k[1]+'</p></div>').join('')+'<h3>'+(i===BOSSLV?'Pertarungan bos':'Latihan: lawan monster')+'</h3><p class="m">'+(i===BOSSLV?'Jawab benar untuk menyerang. Jawab salah atau kehabisan waktu, Ambaruwo menyerang dan kamu kehilangan 1 nyawa. Tiga nyawa habis berarti kalah.':'Jawab benar untuk menyerang. Jawab salah atau kehabisan waktu, kamu kehilangan 1 nyawa. Tiga nyawa habis berarti kalah. Saat lawan dikalahkan, karaktermu mengeluarkan serangan terakhir.')+'</p>'+pilihanHTML()+'<div class="row"><label class="ck2"><input type="checkbox" id="rl"'+(rl?' checked':'')+'> Tanpa batas waktu</label></div><div class="card" id="qz"></div>';
qz();if(i===BOSSLV)QA.banner('BOS: AMBARUWO','Roh Purnama','#8fb4ff')}
$('ls').addEventListener('click',e=>{const b=e.target.closest('[data-px]');if(b){const baru=b.dataset.px;document.querySelectorAll('#ls [data-px]').forEach(x=>{x.classList.toggle('on',x===b);x.setAttribute('aria-pressed',String(x===b))});if(baru!==px){setPx(baru);pulihPanggung()}bp(520,.08)}});
$('ls').addEventListener('change',e=>{if(e.target.id==='rl')rl=e.target.checked});
$('lv').addEventListener('click',e=>{const b=e.target.closest('button');if(b){lvl(+b.dataset.l);bp(520,.08)}});


/* ---------- soal: semua model soal dari v5, diperlengkapi arena dan bos ---------- */
function qz(){const b=$('qz'),Q=L[lv].q,tot=Q.filter(q=>q[0]!=='e').length;
clearInterval(tmr);b.classList.remove('fd');void b.offsetWidth;b.classList.add('fd');
if(lives<=0||qi>=Q.length){const w=lives>0,m=MO[lv],bos=isBoss();b.innerHTML=arena()+'<div class="end '+(w?'win':'ko')+'">'+(w?'WINNER!':'K.O.')+'</div><h3>'+(w?(bos?'Menang! Ambaruwo tumbang dan semua level tamat':'Menang! '+m[0]+' tumbang'):'Kalah. '+m[0]+' menang kali ini')+'</h3><p>'+(w?'Nyawa tersisa '+lives+' dari 3, skor '+sc+' dari '+tot+'.':'Baca penjelasan tiap soal dan kartu di atas, lalu coba lagi.')+'</p><button class="p" id="rs">'+(w?'Ulangi':'Coba lagi')+'</button>'+(w&&lv<BOSSLV?' <button id="nl">'+(lv===BOSSLV-1?'Lawan bos Ambaruwo':'Level berikutnya')+'</button>':'')+(w&&bos?' <button id="dl">Duel 1 lawan 1</button>':'');pasang();akhirKuis(w);$('rs').addEventListener('click',()=>lvl(lv));if($('nl'))$('nl').addEventListener('click',()=>lvl(lv+1));if($('dl'))$('dl').addEventListener('click',()=>{location.hash='#versus'});bp(w?880:150,.3);return}
let x=Q[qi];const t0=x[0];let ty=t0;
if(ty==='s'){x=['p','<b>Pernyataan.</b> '+x[1]+'<br><b>Alasan.</b> '+x[2],SA,x[3],x[4]];ty='p'}
let h=arena()+'<p class="m">Soal '+(qi+1)+' dari '+Q.length+', model: '+LB[t0]+'</p><div class="bar"><i style="width:'+qi/Q.length*100+'%"></i></div>'+(ty==='p'&&x[5]?'<div class="sy">'+sp(P[x[6]][2],P[x[6]][3],44)+'<p>'+x[5]+'</p></div>':'')+'<h3>'+x[1]+'</h3><div id="qa">';
if(ty==='p'){const od=t0==='p'?sh(x[2].map((_,i)=>i)):x[2].map((_,i)=>i);h+=od.map((oi,ps)=>'<button class="opt" data-i="'+oi+'"><b>'+'ABCDE'[ps]+'</b>'+x[2][oi]+'</button>').join('')}
else if(ty==='m')h+=x[2].map((t,i)=>'<label class="ck"><input type="checkbox" value="'+i+'"> '+t+'</label>').join('')+'<button class="p" id="ck">Cek</button>';
else if(ty==='j'){const R=sh([...new Set(x[2].map(p=>p[1]))]);h+=x[2].map((p,i)=>'<div class="jr"><span>'+p[0]+'</span><select data-i="'+i+'" aria-label="'+p[0]+'"><option value="">Pilih</option>'+R.map(r=>'<option>'+r+'</option>').join('')+'</select></div>').join('')+'<button class="p" id="ck">Cek</button>'}
else if(ty==='o')h+=sh(x[2].map((t,i)=>[t,i])).map(a=>'<button class="opt" data-i="'+a[1]+'">'+a[0]+'</button>').join('');
else if(ty==='k')h+=mp();
else h+='<textarea id="ta" aria-label="Jawaban esai"></textarea><button class="p" id="ck">Lihat poin kunci</button>';
b.innerHTML=h+'</div><div id="fb"></div>';pasang();
const ex=ty==='p'||ty==='m'?x[4]:ty==='e'?'':x[3];
const fin=(ok,w)=>{clearInterval(tmr);$('qa').inert=true;if(window.DUEL&&DUEL.on)return DUEL.fin(ok,w);
if(ok===true){sc++;mc--;bp(784,.15);jurusBenar()}
else if(ok===false){lives--;bp(150,.3);seranganMusuh()}
$('fb').innerHTML=(ok===null?'<p>':'<p><b>'+(ok?'Tepat.':'Belum tepat.')+'</b> ')+w+'</p><button class="p" id="nx">'+(lives<=0||qi+1>=Q.length?'Lihat hasil':'Soal berikutnya')+'</button>';$('nx').addEventListener('click',()=>{qi++;qz()})};
if(window.DUEL&&DUEL.on)DUEL.arm(fin,ex,t0);else if(TS[lv]&&!rl&&ty!=='e')tstart(TS[lv],()=>fin(false,'Waktu habis. '+ex));
if(ty==='p')b.querySelectorAll('.opt').forEach(o=>o.addEventListener('click',()=>{const i=+o.dataset.i;b.querySelectorAll('.opt').forEach(e=>{e.disabled=true;const d=+e.dataset.i;if(d===x[3])e.classList.add('y');else if(d===i)e.classList.add('n')});fin(i===x[3],x[4])}));
else if(ty==='m')$('ck').addEventListener('click',()=>{const v=[...b.querySelectorAll('input:checked')].map(e=>+e.value);b.querySelectorAll('input').forEach(e=>{e.disabled=true;if(x[3].includes(+e.value))e.parentNode.classList.add('y')});$('ck').disabled=true;fin(v.length===x[3].length&&v.every(i=>x[3].includes(i)),x[4])});
else if(ty==='j')$('ck').addEventListener('click',()=>{let n=0;b.querySelectorAll('select').forEach(s=>{const ok=s.value===x[2][+s.dataset.i][1];if(ok)n++;s.disabled=true;s.parentNode.classList.add(ok?'y':'n')});$('ck').disabled=true;fin(n===x[2].length,n+' dari '+x[2].length+' benar. '+x[3]+' Kunci: '+x[2].map(p=>p[0]+' = '+p[1]).join(', ')+'.')});
else if(ty==='o'){const pk=[];b.querySelectorAll('.opt').forEach(o=>o.addEventListener('click',()=>{pk.push(+o.dataset.i);o.disabled=true;o.insertAdjacentHTML('afterbegin','<b>'+pk.length+'</b>');if(pk.length===x[2].length)fin(pk.every((v,j)=>v===j),x[3]+' Urutan benar: '+x[2].map((t,i)=>(i+1)+'. '+t).join(' '))}))}
else if(ty==='k')b.querySelectorAll('.zn').forEach(z=>z.addEventListener('click',()=>{if(b.querySelector('.zn.on'))return;z.classList.add('on');b.querySelectorAll('.zn').forEach(e=>{if(e.dataset.z===x[2])e.classList.add('ans')});fin(z.dataset.z===x[2],x[3])}));
else $('ck').addEventListener('click',()=>{$('ck').disabled=true;fin(null,'<b>Poin kunci:</b> '+x[2]+' Nilai sendiri dengan menghitung berapa poin yang sudah kamu sebut.')})}


/* ---------- daftar level dengan pratinjau lawan ---------- */
function lvm(){$('lvm').innerHTML=L.slice(0,NLV).map((l,i)=>'<li><a class="mi lvi'+(i===BOSSLV?' bos':'')+'" href="#main" data-l="'+i+'">'+(i===BOSSLV?'BOS':'LV '+i)+' '+l.n+'<small>Lawan: '+MO[i][0]+(i===BOSSLV?' (bos)':'')+'</small></a></li>').join('')}
function lvp(i){const m=MO[i],bos=i===BOSSLV;document.querySelectorAll('#lvm .mi').forEach(a=>a.classList.toggle('on',+a.dataset.l===i));
$('lvi').innerHTML='<div class="ban'+(bos?' bos':'')+'">'+(bos?'<img class="bimg" alt="Ambaruwo" src="'+potret(BOSS,112)+'" width="140" height="140">':ms(m[1],m[2],Math.round(m[3]*2),m[4]))+'</div><h3>'+m[0]+'</h3><dl><dt>Level</dt><dd>'+L[i].n+'</dd><dt>Soal</dt><dd>'+nSoal(i)+'</dd><dt>Nyawa</dt><dd>3</dd><dt>Waktu</dt><dd>'+(TS[i]?TS[i]+' detik per soal':'Tanpa batas')+'</dd></dl><p class="m">'+(bos?'Jawab benar untuk menyerang. Jawab salah, Ambaruwo menyerang dan kamu kehilangan 1 nyawa.':'Jawab benar untuk menyerang monster. Jawab salah, kamu kehilangan 1 nyawa.')+'</p>'}
lvm();lvp(0);
$('lvm').addEventListener('click',e=>{const a=e.target.closest('.lvi');if(a){e.preventDefault();lvl(+a.dataset.l);location.hash='#main'}});
$('lvm').addEventListener('mouseover',e=>{const a=e.target.closest('.lvi');if(a)lvp(+a.dataset.l)});
$('lvm').addEventListener('focusin',e=>{const a=e.target.closest('.lvi');if(a)lvp(+a.dataset.l)});
$('bk').addEventListener('click',()=>{location.hash=cur==='main'?'#belajar':'#menu'});

/* ---------- halaman karakter: kartu, detail, dan pratinjau hidup ---------- */
const CHL=PH.ORDER.slice(),K={st:null,cv:null,id:null};
let ci=Math.max(0,CHL.indexOf(px));
const cimg=(id,w)=>'<img class="sp" src="'+potret(id,w>64?112:64)+'" width="'+w+'" height="'+w+'" alt="'+HERO[id].name+'">';
const warna=id=>id===BOSS?'#ef4444':PH.TIERS[HERO[id].tier].color;
function cgrid(){$('cg').innerHTML=CHL.map((id,i)=>{const H=HERO[id],bos=id===BOSS;return '<button class="cc'+(i===ci?' on':'')+(px===id?' me':'')+(bos?' bos':'')+'" data-c="'+i+'" style="--tc:'+warna(id)+'"><span class="cs">'+cimg(id,64)+'</span><span>'+H.name.toUpperCase()+'</span><i>'+(bos?'BOS':PH.TIERS[H.tier].name.toUpperCase())+'</i></button>'}).join('')+[0,1,2,3].map(()=>'<div class="cc lk"><span class="cs"><span class="qm">?</span></span><span>COMING SOON</span><i>&nbsp;</i></div>').join('')}
/* panggung pratinjau: dibuat sekali, kanvasnya dipindah ke panel yang baru tiap kartu dipilih */
function kstage(id){const box=$('kst');if(!box)return;
if(!K.st){K.cv=document.createElement('canvas');K.cv.className='phc';K.cv.setAttribute('role','img');PH.audio.enabled=!!on;K.st=PH.createStage(K.cv,{hero:id,enemy:'golem'});K.id=id}
else if(K.id!==id){K.st.setHero(id);K.id=id}
K.cv.setAttribute('aria-label','Pratinjau '+HERO[id].name);box.appendChild(K.cv)}
function cdet(i){ci=i;cgrid();const id=CHL[i],H=HERO[id],bos=id===BOSS,u=ultOf(id),own=px===id,tn=bos?'BOS TERAKHIR':PH.TIERS[H.tier].name.toUpperCase();
$('cd').innerHTML='<div class="pc">'+cimg(id,88)+'<div><h3>'+H.name.toUpperCase()+'</h3><small style="color:'+warna(id)+'">'+tn+'</small></div></div>'
+'<p><b>Keunikan.</b> '+H.title+'.</p>'
+'<p><b>Skill.</b> Tekan nama skill untuk melihatnya di panggung.</p><ul class="sk">'+normal(id).map(s=>'<li><button type="button" class="ts" data-sk="'+s.key+'">'+s.name+'</button><span>'+s.desc+'</span></li>').join('')+'</ul>'
+'<p><b>Ultimate.</b></p><ul class="sk"><li><button type="button" class="ts ul" data-sk="final">'+u.name+'</button><span>'+u.desc+'</span></li></ul>'
+'<div class="row">'+(bos?'<button class="p" id="ba" type="button">Lawan bos ini</button><small>Ambaruwo adalah bos, jadi tidak bisa dipakai. Kalahkan dia di level 6.</small>':'<button class="p" id="pk" type="button"'+(own?' disabled':'')+'>'+(own?'Sedang dipakai':'Pakai karakter ini')+'</button>')+'</div>';
$('cpv').innerHTML='<div class="kst" id="kst"></div><div class="kn"><h2>'+H.name.toUpperCase()+'</h2><b style="color:'+warna(id)+'">'+tn+'</b></div>';kstage(id)}
$('cg').addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(b){cdet(+b.dataset.c);bp(520,.08)}});
$('cd').addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;
if(t.id==='pk'){setPx(CHL[ci]);cdet(ci);bp(784,.12)}
else if(t.id==='ba'){lvl(BOSSLV);location.hash='#main'}
else if(t.dataset.sk&&K.st){intip($('kst'));K.st.play(t.dataset.sk,{});bp(520,.08)}});

/* ---------- papan ketik, suara, dan pintu masuk tiap halaman ---------- */
document.addEventListener('keydown',e=>{const q=cur==='menu'?'#mn .mi':cur==='belajar'?'#lvm .mi':'';
if(q&&(e.key==='ArrowDown'||e.key==='ArrowUp')){const li=[...document.querySelectorAll(q)],i=li.indexOf(document.activeElement),n=li[(i+(e.key==='ArrowDown'?1:-1)+li.length)%li.length];if(n){e.preventDefault();n.focus()}}
if(e.key==='Escape'&&cur!=='menu'){if(e.target.matches&&e.target.matches('input,textarea,select'))return;if(!yakinKeluar())return;sfx('bk');location.hash=cur==='main'?'#belajar':'#menu'}});
document.addEventListener('click',e=>{const t=e.target.closest('a.mi,a.btn,nav a,#bk,.lvi,button.p:not(#pk)');if(t&&!t.closest('#qa'))sfx(t.id==='bk'?'bk':'ok')});
let lh;document.addEventListener('mouseover',e=>{const t=e.target.closest('a.mi,.cc[data-c],nav a');if(t&&t!==lh){lh=t;sfx('mv')}});
document.addEventListener('focusin',e=>{if(e.target.matches&&e.target.matches('a.mi,.cc[data-c]'))sfx('mv')});
window.onPage=id=>{
if(id==='main'){if(!mulai)lvl(0);else if(QA.cfg.me!==px)pulihPanggung()}
if(id==='karakter')cdet(ci);
if(id==='versus')DUEL.enter();else if(DUEL.active())DUEL.leave()};


/* ===== DUEL ONLINE 1 LAWAN 1 =====
   Jaringan (MQTT publik + relay server.js), kode ruangan, pesan hello/welcome/full/hero/start/a/hb/bye, serta aturan nyawa,
   skor, dan kecepatan sama persis dengan v5. Yang baru: layar duel memakai panggung PixelHeroes, jadi kedua karakter
   kelihatan, tiap ronde diputar sebagai serangan, penentuan pemenang ditutup dengan ultimate, dan pemenang pamer kemenangan. */
(()=>{
const DU=window.DUEL={on:0,LOSS:15000};

const BR=['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt','wss://test.mosquitto.org:8081']; // broker publik gratis, dipakai bersamaan // broker publik gratis, dipakai bersamaan
const rid=n=>{const a=n?'ABCDEFGHJKLMNPQRSTUVWXYZ23456789':'abcdefghijklmnopqrstuvwxyz0123456789';let s='';for(let i=0;i<(n||10);i++)s+=a[Math.random()*a.length|0];return s};
const ME=rid(),root=$('duel');
const clean=s=>String(s||'').replace(/\s+/g,' ').trim().slice(0,12)||'Pemain';
const okHero=h=>HERO[h]?h:'paroro';
let D=null;
const MY=(()=>{try{return JSON.parse(localStorage.getItem('ergo.duel'))||{}}catch(e){return{}}})();
const keep=()=>{try{localStorage.setItem('ergo.duel',JSON.stringify({name:MY.name}))}catch(e){}};
DU.dbg=()=>D&&{phase:D.phase,k:D.k,mine:D.mine,R:D.R,host:D.host,ST:D.ST,vis:D.vis,res:D.res,op:D.op&&D.op.name,arena:DA.dbg()};
DU.opHero=()=>D&&D.op?D.op.hero:BOSS;
DU.busy=()=>!!(D&&D.phase==='play');
DU.active=()=>!!D;
DU.leave=()=>leave();
DU.enter=()=>view();

/* ---------- jaringan: MQTT lewat WebSocket (hand-made) + relay server.js opsional ---------- */
function mqttLink(url,topic,onmsg,onup){
  const L={up:0,t:0,send(s){if(L.up)L.ws.send(pkt(0x30,[...str(topic),...enc.encode(s)]))},close(){clearInterval(L.t);try{L.ws.close()}catch(e){}}};
  const enc=new TextEncoder(),dec=new TextDecoder(),str=s=>{const b=enc.encode(s);return[b.length>>8,b.length&255,...b]};
  const len=n=>{const o=[];do{let d=n%128;n>>=7;if(n)d|=128;o.push(d)}while(n);return o};
  const pkt=(h,b)=>new Uint8Array([h,...len(b.length),...b]);
  let ws,buf=[];try{ws=L.ws=new WebSocket(url,'mqtt')}catch(e){return L}
  ws.binaryType='arraybuffer';
  ws.onopen=()=>ws.send(pkt(0x10,[...str('MQTT'),4,2,0,60,...str('ea'+rid())]));
  ws.onmessage=e=>{buf.push(...new Uint8Array(e.data));
    while(buf.length>=2){let n=0,m=1,i=1,d;do{d=buf[i++];if(d===undefined)return;n+=(d&127)*m;m*=128}while(d&128);
      if(buf.length<i+n)return;const b=buf.splice(0,i+n),t=b[0]>>4,body=b.slice(i);
      if(t===2){if(body[1])return ws.close();ws.send(pkt(0x82,[0,1,...str(topic),0]))}
      else if(t===9){L.up=1;onup();L.t=setInterval(()=>ws.send(new Uint8Array([0xc0,0])),20000)}
      else if(t===3){const off=2+(body[0]<<8|body[1])+(((b[0]>>1)&3)?2:0);onmsg(dec.decode(new Uint8Array(body.slice(off))))}}};
  ws.onclose=ws.onerror=()=>{L.up=0;clearInterval(L.t);onup()};
  return L;
}
function wsLink(room,onmsg,onup){
  const L={up:0,send(s){if(L.up)L.ws.send(JSON.stringify({t:'x',d:s}))},close(){try{L.ws.close()}catch(e){}}};
  let ws;try{ws=L.ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host)}catch(e){return L}
  ws.onopen=()=>ws.send(JSON.stringify({t:'join',room,name:'duel',ch:0}));
  ws.onmessage=e=>{try{const m=JSON.parse(e.data);if(m.t==='welcome'){L.up=1;onup()}else if(m.t==='x')onmsg(m.d)}catch(x){}};
  ws.onclose=ws.onerror=()=>{L.up=0;onup()};
  return L;
}
function open(room,onmsg,onup){
  const topic='ergo-arena/v1/'+room,seen=[],links=[];
  const got=s=>{let m;try{m=JSON.parse(s)}catch(e){return}if(!m||m.from===ME||seen.includes(m.id))return;seen.push(m.id);if(seen.length>200)seen.shift();onmsg(m)};
  const up=()=>onup(links.filter(l=>l.up).length,links.length);
  (new URLSearchParams(location.search).get('broker')||BR.join(',')).split(',').forEach(u=>links.push(mqttLink(u,topic,got,up)));
  if(location.port&&/^https?:$/.test(location.protocol))links.push(wsLink(room,got,up)); // dibuka dari server.js (WiFi/hotspot tanpa internet)
  return{send(m){m.from=ME;m.id=rid();const s=JSON.stringify(m);links.forEach(l=>l.send(s))},close(){links.forEach(l=>l.close())}};
}

/* ---------- sesi duel ---------- */
function session(host,room){
  D={host,room,me:{name:MY.name,hero:px},op:null,phase:'lobby',cfg:{lv:'x',n:10},link:[0,0],R:[],k:0};
  D.net=open(room,onMsg,(u,n)=>{if(!D)return;D.link=[u,n];if(D.phase==='lobby')view()});
  D.hb=setInterval(()=>{D.net.send({t:'hb'});if(D.op&&!D.gone&&Date.now()-D.op.seen>DU.LOSS)lost('Koneksi lawan terputus.')},3000);
  view();
}
const hello=()=>D.net.send({t:'hello',name:D.me.name,hero:D.me.hero});
function create(){setName();session(1,rid(4))}
function join(){setName();const c=($('dcode').value||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,4);
  if(c.length<4)return say('Kode ruangan 4 huruf/angka.');
  session(0,c);say2('Mencari ruangan '+c+'…');let n=0;hello();
  D.hi=setInterval(()=>{if(D.op||++n>12){clearInterval(D.hi);if(!D.op){leave();say('Ruangan nggak ketemu. Cek kodenya dan pastikan temanmu sudah membuat ruangan.')}}else hello()},2000)}
function setName(){const e=$('dn');if(e)MY.name=clean(e.value);keep()}
function onMsg(m){
  if(!D||(m.to&&m.to!==ME))return;
  const o=D.op;
  if(m.t==='hello'&&D.host){if(o&&o.id!==m.from)return D.net.send({t:'full',to:m.from});
    D.op=o||{id:m.from,seen:Date.now()};Object.assign(D.op,{name:clean(m.name),hero:okHero(m.hero),seen:Date.now()});
    D.net.send({t:'welcome',to:m.from,name:D.me.name,hero:D.me.hero});if(D.phase==='lobby')view()}
  else if(m.t==='welcome'&&!D.host&&!o){D.op={id:m.from,name:clean(m.name),hero:okHero(m.hero),seen:Date.now()};view()}
  else if(m.t==='full'&&!D.host){leave();say('Ruangan itu sudah penuh, cuma bisa 2 pemain.')}
  else if(o&&m.from===o.id){o.seen=Date.now();
    if(m.t==='hero'){o.hero=okHero(m.hero);if(D.phase==='lobby')view()}
    else if(m.t==='start'&&!D.host)begin(m.pairs);
    else if(m.t==='a')onAns(m);
    else if(m.t==='bye')lost('Lawan keluar dari duel.')}
}
function lost(why){if(D.phase==='play'){D.gone=1;D.why=why;finish(1)}else if(D.phase==='lobby'&&D.op){D.op=null;view()}else if(D.phase==='end'){D.gone=1;view()}}


/* ---------- pertandingan ---------- */
const makePairs=(v,n)=>{const p=[];(v==='x'?[0,1,2,3,4]:[+v]).forEach(a=>L[a].q.forEach((q,b)=>{if(q[0]!=='e')p.push([a,b])}));return sh(p).slice(0,n)};
function startDuel(){if(!D.op)return;const pairs=makePairs(D.cfg.lv,D.cfg.n);D.net.send({t:'start',pairs});begin(pairs)}
function begin(pairs){
  if(!Array.isArray(pairs)||!pairs.length||pairs.some(p=>!L[p[0]]||!L[p[0]].q[p[1]]||p[0]>4))return;
  clearTimeout(D.nt);clearInterval(D.nt2);clearTimeout(D.at);clearInterval(tmr);
  if(!D.sv)D.sv={lv,qi,sc,lives,mx,mc,rl};
  const q=pairs.map(([a,b])=>L[a].q[b]);L[DUELLV]={n:'Duel',k:[],q};MO[DUELLV]=MO[0];TS[DUELLV]=0;
  const z=()=>({lives:3,score:0,ben:0,sal:0,ms:0});
  Object.assign(D,{phase:'play',Q:q,k:0,R:[],res:0,why:'',tok:(D.tok||0)+1,ST:{me:z(),op:z()},vis:{me:z(),op:z()}});
  lv=DUELLV;rl=0;sc=0;lives=3;mx=mc=q.length;DU.on=1;
  DA.setup(D.me.hero,{hero:D.op.hero},'arena');
  banner(D.me.name,D.op.name);
  root.innerHTML=DU.hud()+'<div class="card dct"><h2 id="dct">Siap?</h2><p class="m">Soal sama, tiga nyawa. Salah atau telat, nyawa berkurang. Yang benar dan paling cepat dapat bonus 50 poin.</p></div>';pasang();
  let n=3;const tick=()=>{const e=$('dct');if(e)e.textContent=n>0?n:'Mulai!';if(n--<0)return round();D.nt=setTimeout(tick,800)};tick();
}
function round(){D.mine=0;qi=D.k;D.R[D.k]=D.R[D.k]||{};syncLives();syncScore();root.innerHTML='<div class="card" id="qz"></div><p><button id="dx">Keluar (dianggap kalah)</button></p>';qz()}

/* nyawa dan skor yang tampil di layar. D.ST = keadaan sebenarnya, D.vis = yang terlihat: nyawa baru berkurang saat serangan mendarat */
const hearts=n=>'♥'.repeat(Math.max(n,0))+'♡'.repeat(3-Math.max(n,0));
function paint(){if(!D||!D.vis)return;['me','op'].forEach(w=>{const v=D.vis[w],h=$('dh-'+w),s=$('ds-'+w),c=$('dp-'+w);if(h)h.textContent=hearts(v.lives);if(s)s.textContent=v.score;if(c)c.classList.toggle('out',v.lives<=0)})}
function syncScore(){if(!D||!D.ST)return;D.vis.me.score=D.ST.me.score;D.vis.op.score=D.ST.op.score;paint()}
function syncLives(...ws){if(!D||!D.ST)return;(ws.length?ws:['me','op']).forEach(w=>{D.vis[w].lives=D.ST[w].lives});paint()}
function banner(a,b){const l=$('vsl'),r=$('vsr');if(l)l.textContent=String(a||'KAMU').toUpperCase();if(r)r.textContent=String(b||'LAWAN').toUpperCase()}
DU.hud=()=>{const card=(w,p,me)=>{const v=D.vis[w];return '<div class="dp'+(v.lives<=0?' out':'')+'" id="dp-'+w+'"><img src="'+PFOTO[p.hero]+'" alt="" width="48" height="48"><div><b>'+esc(p.name)+(me?' (kamu)':'')+'</b><span class="hz" id="dh-'+w+'">'+hearts(v.lives)+'</span> <small id="ds-'+w+'">'+v.score+'</small></div></div>'};
  const r=D.R[D.k];return'<div class="arena duel" id="dhud"><div class="dr">'+card('me',D.me,1)+'<span class="vsx">VS</span>'+card('op',D.op,0)+'</div><div id="phh"></div><small id="dopa">'+(r&&r.op&&!r.me?'Lawan sudah menjawab!':'')+'</small><div class="tb"><i id="tbi"></i></div></div>'};
DU.arm=(fin,ex,ty)=>{D.fin=fin;D.ex=ex;D.t0=performance.now();D.lim=['m','j','o'].includes(ty)?45:30;
  tstart(D.lim,()=>fin(false,'Waktu habis. '+ex));if(D.R[D.k].op)cap()};
function cap(){if(D.mine||D.phase!=='play')return;const rem=D.lim-(performance.now()-D.t0)/1000;
  if(rem>10){clearInterval(tmr);D.lim=(performance.now()-D.t0)/1000+10;tstart(10,()=>D.fin(false,'Waktu habis. '+D.ex))}}
DU.fin=(ok,w)=>{if(D.mine)return;D.mine=1;const oa=$('dopa');if(oa)oa.textContent='';const k=D.k,ms=Math.round(performance.now()-D.t0),g=ok===true?1:0;
  D.R[k].me={ok:g,ms};D.net.send({t:'a',k,ok:g,ms});bp(g?784:150,.25);
  $('fb').innerHTML='<p><b>'+(g?'Tepat.':'Belum tepat.')+'</b> '+w+'</p><p class="m" id="dst">Menunggu lawan menjawab…</p>';tryResolve(k)};
function onAns(m){const r=D.R[m.k]=D.R[m.k]||{};if(r.op)return;r.op={ok:m.ok?1:0,ms:+m.ms||0};
  if(m.k===D.k&&D.phase==='play'){const e=$('dopa');if(e&&!r.me)e.textContent='Lawan sudah menjawab! Sisa 10 detik.';cap()}tryResolve(m.k)}
function tryResolve(k){const r=D.R[k];if(!r||!r.me||!r.op||r.done||D.phase!=='play')return;r.done=1;
  const fast=[r.me,r.op].filter(x=>x.ok).sort((a,b)=>a.ms-b.ms)[0];
  [['me',r.me],['op',r.op]].forEach(([w,x])=>{const s=D.ST[w];s.ms+=x.ms;if(x.ok){s.ben++;s.score+=100+(fast&&x.ms===fast.ms?50:0)}else{s.sal++;s.lives--}});
  const t=x=>(x.ok?'benar':'salah')+' ('+(x.ms/1000).toFixed(1)+' dtk)',who=fast?(fast===r.me&&fast.ms!==r.op.ms?'Kamu tercepat (+50)':fast===r.op&&fast.ms!==r.me.ms?'Lawan tercepat (+50)':'Sama cepat (+50 berdua)'):'';
  const over=D.ST.me.lives<=0||D.ST.op.lives<=0||k+1>=D.Q.length;
  if(k===D.k){syncScore();const e=$('dst');
    if(e)e.innerHTML='Kamu: '+t(r.me)+'<br>'+esc(D.op.name)+': '+t(r.op)+(who?'<br><b>'+who+'</b>':'')+'<br><span id="dnx"></span>';
    runRound(r,over);
    let n=over?9:6;const show=()=>{const x=$('dnx');if(x)x.textContent=(over?'Hasil keluar dalam ':'Soal berikutnya dalam ')+n+' dtk'};show();
    D.nt2=setInterval(()=>{n--;show();if(n<=0){clearInterval(D.nt2);if(over)finish();else{D.k++;round()}}},1000)}}

/* satu ronde diputar sebagai adegan.
   benar lawan salah: yang benar menyerang. Dua-duanya benar: yang tercepat menyerang tapi ditangkis (tidak ada nyawa hilang).
   Dua-duanya salah: keduanya terhuyung. Ronde penentu ditutup ultimate si pemenang. Semuanya dihitung lokal dari jawaban kedua pemain. */
function runRound(r,over){
  const m=r.me,o=r.op,tok=D.tok,J=over?judge():null;
  const fin=side=>ok=>{if(ok&&D&&D.tok===tok)DA.celebrate(side)};
  if(J&&J.r>0)DA.ult('me',{damage:o.ok?0:1,onHit:()=>syncLives()}).then(fin('me'));
  else if(J&&J.r<0)DA.ult('foe',{damage:m.ok?0:1,onHit:()=>syncLives()}).then(fin('foe'));
  else if(m.ok&&!o.ok)DA.me(null,{damage:1,onHit:()=>syncLives('op')});
  else if(!m.ok&&o.ok)DA.foe(null,{damage:1,onHit:()=>syncLives('me')});
  else if(m.ok&&o.ok){
    if(m.ms===o.ms)DA.stumble({text:'SAMA CEPAT',onHit:()=>syncLives()});
    else if(m.ms<o.ms)DA.me(null,{tag:'TANGKIS!',onHit:()=>syncLives()});
    else DA.foe(null,{tag:'TANGKIS!',onHit:()=>syncLives()})}
  else DA.stumble({damage:1,onHit:()=>syncLives()});
  intip();
  clearTimeout(D.at);D.at=setTimeout(()=>syncLives(),4500);   /* jaring pengaman kalau animasi tertahan, misalnya tab di latar belakang */
}
function judge(forfeit){const a=D.ST.me,b=D.ST.op;let r,why='';
  if(forfeit&&D.gone)r=1,why=D.why||'Lawan keluar.';
  else if(a.lives<=0&&b.lives>0)r=-1,why='Nyawamu habis duluan.';
  else if(b.lives<=0&&a.lives>0)r=1,why='Nyawa '+D.op.name+' habis duluan.';
  else{r=Math.sign((a.lives-b.lives)||(a.score-b.score)||(b.ms-a.ms));why='Penentu: nyawa, lalu skor, lalu kecepatan total.'}
  return{r,why}}
function finish(forfeit){if(D.phase==='end')return;D.phase='end';DU.on=0;clearInterval(tmr);clearTimeout(D.nt);clearInterval(D.nt2);clearTimeout(D.at);
  const J=judge(forfeit);D.res=J.r;D.why=J.why;syncLives();syncScore();
  if(forfeit&&D.gone){DA.defeated();DA.celebrate('me')}   /* lawan keluar: panggungnya kosong, kamu pamer kemenangan */
  else if(!forfeit)bp(D.res>0?880:D.res<0?150:440,.4);
  view()}
function leave(){if(!D)return;const d=D;D=null;d.net.send({t:'bye'});clearInterval(d.hb);clearInterval(d.hi);clearTimeout(d.nt);clearInterval(d.nt2);clearTimeout(d.at);clearInterval(tmr);
  setTimeout(()=>d.net.close(),400);DU.on=0;if(d.sv)({lv,qi,sc,lives,mx,mc,rl}=d.sv);DA.settle();view()}


/* ---------- tampilan ---------- */
const say=s=>{const e=$('dmsg');if(e)e.textContent=s},say2=say;
const picker=cur=>'<div class="phpick" role="group" aria-label="Pilih karakter">'+['R','U','L'].map(t=>{const ids=HID.filter(i=>HERO[i].tier===t);return ids.length?'<div class="phg" data-tier="'+t+'" style="--tc:'+PH.TIERS[t].color+'"><span>'+PH.TIERS[t].name+'</span><div>'+ids.map(i=>'<button type="button" class="phb'+(cur===i?' on':'')+'" data-dh="'+i+'" aria-pressed="'+(cur===i)+'"><img src="'+PFOTO[i]+'" alt="" width="56" height="56">'+HERO[i].name+'</button>').join('')+'</div></div>':''}).join('')+'</div>';
const face=p=>'<div class="dp"><img src="'+PFOTO[p.hero]+'" alt="" width="48" height="48"><div><b>'+esc(p.name)+'</b><small>'+HERO[p.hero].name+'</small></div></div>';
const stage=cap=>'<div class="arena duel" id="dprev"><div id="phh"></div>'+(cap?'<small class="dcap">'+cap+'</small>':'')+'</div>';
function view(){
  const nm=$('dn');if(nm)MY.name=nm.value;const cd=$('dcode'),c0=cd?cd.value:'';
  if(!D){
    DA.ensure(px,null,'arena');banner('','');
    root.innerHTML=stage('Pilih karakter, lalu buat ruangan atau gabung ke ruangan temanmu.')+'<p class="m">Dua HP, satu ruangan. Soalnya sama, nyawa tiga. Salah atau kehabisan waktu, nyawa berkurang. Yang nyawanya habis duluan kalah. Kalau sama-sama bertahan, yang lebih banyak benar dan lebih cepat menang. Pemenang menutup duel dengan ultimate.</p><div class="card"><label>Namamu<br><input id="dn" maxlength="12" autocomplete="off" placeholder="Nama" value="'+esc(MY.name||'')+'"></label><p class="m">Pilih karakter</p>'+picker(px)+'</div><div class="card"><div class="row"><button class="p" id="dmk">Buat ruangan</button></div><div class="row"><input id="dcode" maxlength="4" autocomplete="off" placeholder="Kode" value="'+esc(c0)+'" size="6" style="text-transform:uppercase"><button id="djn">Gabung ke ruangan teman</button></div><p class="m" id="dmsg"></p></div>'}
  else if(D.phase==='lobby'){const o=D.op,h=D.host;
    DA.ensure(D.me.hero,o?{hero:o.hero}:null,'arena');banner(D.me.name,o?o.name:'');
    root.innerHTML=stage(o?esc(D.me.name)+' ('+HERO[D.me.hero].name+') melawan '+esc(o.name)+' ('+HERO[o.hero].name+')':'Menunggu lawan masuk…')+'<h2>Ruangan <span class="code">'+D.room+'</span></h2><p class="m">'+(h?'Kasih kode ini ke temanmu, lalu tunggu dia masuk.':(o?'Sudah masuk. Tunggu tuan rumah memulai duel.':'Mencari ruangan…'))+' Server tersambung: '+D.link[0]+' dari '+D.link[1]+(D.link[0]?'.':'. Cek internetmu.')+'</p>'
    +(h?'<div class="card"><div class="row"><label>Materi <select id="dlv"><option value="x">Campuran semua level</option>'+L.slice(0,5).map((l,i)=>'<option value="'+i+'"'+(D.cfg.lv==i?' selected':'')+'>Level '+i+': '+l.n+'</option>').join('')+'</select></label><label>Jumlah soal <select id="dnq">'+[5,8,10].map(n=>'<option'+(D.cfg.n===n?' selected':'')+'>'+n+'</option>').join('')+'</select></label></div><button class="p" id="dgo"'+(o?'':' disabled')+'>Mulai duel</button></div>':'')
    +'<div class="card"><p class="m">Ganti karakter</p>'+picker(D.me.hero)+'</div><p><button id="dx">Keluar</button></p>'}
  else if(D.phase==='end'){const a=D.ST.me,b=D.ST.op,row=(n,x,y)=>'<tr><td>'+n+'</td><td>'+x+'</td><td>'+y+'</td></tr>',w=D.res>0?'win':D.res<0?'ko':'seri';
    root.innerHTML=stage(D.res>0?esc(D.me.name)+' pamer kemenangan!':D.res<0?esc(D.op.name)+' pamer kemenangan.':'Seri, kedua karakter bertahan.')+'<div class="card"><div class="end '+w+'">'+(D.res>0?'KAMU MENANG!':D.res<0?'KAMU KALAH':'SERI')+'</div><p>'+esc(D.why)+'</p><table class="dstat"><tr><th></th><th>'+esc(D.me.name)+'</th><th>'+esc(D.op.name)+'</th></tr>'+row('Nyawa',a.lives,b.lives)+row('Benar',a.ben,b.ben)+row('Salah',a.sal,b.sal)+row('Skor',a.score,b.score)+row('Waktu total',(a.ms/1000).toFixed(1)+' dtk',(b.ms/1000).toFixed(1)+' dtk')+'</table><div class="row">'+(D.gone?'':D.host?'<button class="p" id="dre">Main lagi</button>':'<span class="m">Menunggu tuan rumah…</span>')+'<button id="dx">Keluar</button></div></div>'}
  else return;
  DA.mount($('phh'));
}
root.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.dh){setName();setPx(b.dataset.dh);if(D){D.me.hero=px;D.net.send({t:'hero',hero:px})}view();return}
  if(b.id==='dmk')create();else if(b.id==='djn')join();else if(b.id==='dgo'||b.id==='dre')startDuel();
  else if(b.id==='dx'){if(D&&D.phase==='play'&&!confirm('Keluar sekarang dianggap kalah. Yakin?'))return;leave()}});
root.addEventListener('change',e=>{if(!D)return;if(e.target.id==='dlv')D.cfg.lv=e.target.value;if(e.target.id==='dnq')D.cfg.n=+e.target.value});
})();

show(1);
})();
