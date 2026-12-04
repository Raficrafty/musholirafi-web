/* premium.js — kartu "Ergonomi Desain x Ambastronge Pixel Games" di materi-premium.html.
   Menampilkan status gratis atau berbayar, hitung mundur, dan teks coming soon yang diketik. Pengaturan ada di data.js (SITE.ergoGame). */
(()=>{
const D=window.SITE||{},C=D.ergoGame||{},KEY='mr-akses-ergo',$=(s,r)=>(r||document).querySelector(s);
const rp=n=>'Rp '+Math.round(n).toLocaleString('id-ID');
const store=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
const t0=Date.parse(C.launchAt),hrs=Number(C.freeHours),end=t0+hrs*36e5,valid=!isNaN(t0)&&hrs>0,price=Number(C.price)||2000;
let off=0;
async function serverNow(){ // jam server (header Date), supaya tidak bisa diakali dengan mengubah jam HP
  try{const ac=new AbortController(),to=setTimeout(()=>ac.abort(),2500);
    const r=await fetch(location.href.split('#')[0],{method:'HEAD',cache:'no-store',signal:ac.signal});clearTimeout(to);
    const d=Date.parse(r.headers.get('date'));if(d)return d}catch(e){}
  return Date.now();
}
const now=()=>Date.now()+off;
const fmt=t=>new Date(t).toLocaleString('id-ID',{weekday:'long',day:'numeric',month:'long',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Jakarta'}).replace(/\./g,'.')+' WIB';
const dur=ms=>{ms=Math.max(0,Math.floor(ms/1000));const d=Math.floor(ms/86400),h=Math.floor(ms%86400/3600),m=Math.floor(ms%3600/60),s=ms%60,p=n=>String(n).padStart(2,'0');return(d?d+' hari ':'')+p(h)+':'+p(m)+':'+p(s)};
function paint(){
  const t=$('#pm-offer-t'),s=$('#pm-offer-s'),b=$('#pm-cta');if(!t||!s||!b)return;
  const has=Array.isArray(C.codeHashes)&&C.codeHashes.includes(store(KEY)||'');
  let st='cfg';if(has)st='ok';else if(valid)st=now()<t0?'soon':now()<end?'free':'locked';
  const X={
    ok:['Akses premium aktif di perangkat ini','Kodemu sudah dimasukkan, tinggal main.','Main sekarang'],
    cfg:['Segera hadir','Jadwal pembukaan akan kuumumkan di sini.','Lihat halaman game'],
    soon:['Dibuka '+fmt(t0),'Hitung mundur '+dur(t0-now())+'. Gratis '+hrs+' jam pertama, setelah itu '+rp(price)+'.','Lihat halaman game'],
    free:['Gratis sampai '+fmt(end),'Sisa '+dur(end-now())+'. Setelah itu '+rp(price)+' sebagai dukungan, bayar lewat QRIS.','Main gratis sekarang'],
    locked:[rp(price)+' untuk akses','Bayar lewat QRIS, lalu konfirmasi lewat WhatsApp. Kode akses kukirim setelah pembayaranmu kucek.','Buka dan masukkan kode']
  }[st];
  t.textContent=X[0];s.textContent=X[1];b.textContent=X[2];$('#pm-offer').dataset.state=st;
}
async function start(){off=(await serverNow())-Date.now();paint();setInterval(paint,1000)}
function typing(){ // teks coming soon diketik berulang
  const el=$('.pm-ty');if(!el)return;const T='coming soon (karakter)';let i=0,dir=1,wait=0;
  setInterval(()=>{if(!el.offsetParent)return;if(wait>0){wait--;return}i+=dir;el.textContent=T.slice(0,i);if(i>=T.length){dir=-1;wait=24}else if(i<=0){dir=1;wait=8}},85);
}
typing();start();
})();

/* ===== Skylie + efek sihir pixel (kartu Ergonomi). Gerak berhenti saat tidak terlihat atau mode gerak tenang (.calm). ===== */
(()=>{
const FX={"ring1":[0,0,255,256],"ring2":[255,0,250,256],"ring3":[505,0,256,248],"vortex":[761,0,256,256],"nebula":[0,256,256,224],"comet":[256,256,248,256],"cyan":[504,256,256,177],"gems":[760,256,230,250],"burst":[0,512,256,244],"shock":[256,512,245,230],"rainbow":[501,512,256,246],"fairy":[757,512,198,256],"slime":[0,768,165,160]},wrap=document.querySelector('.pm-scene');if(!wrap)return;
const cv=wrap.children[0],gl=wrap.children[1],g=cv.getContext('2d'),b=gl.getContext('2d');
const img=s=>{const i=new Image();i.src=s;return i},SK=img('assets/img/skylie.webp'),AT=img('assets/img/ergo-fx.webp');
const VIEW={Depan:0,Kanan:1,Kiri:2,Belakang:3},PAL=['#5DBDEE','#FFCC55','#FF8A5C','#ff7ad9','#9ec3ff','#ffffff'];
let W=300,H=290,D=1,vis=false,raf=0,last=0,shots=[],bursts=[],shake=0,glitch=0,boost=0,next=2.5,seq=0,st={n:'idle',t:0,view:'Depan',dir:1};
const T0=performance.now(),calm=()=>document.documentElement.classList.contains('calm');
const P=Array.from({length:42},(_,i)=>({x:Math.random(),y:Math.random(),z:2+i%3,v:.02+Math.random()*.05,c:PAL[i%6],p:Math.random()*9,k:i%6===0}));
function size(){D=Math.min(2,devicePixelRatio||1);W=wrap.clientWidth||300;H=wrap.clientHeight||290;cv.width=W*D;cv.height=H*D;gl.width=cv.width>>1;gl.height=cv.height>>1}
function fx(n,x,y,w,o){o=o||{};const f=FX[n];if(!f||!AT.naturalWidth)return;const h=w*f[3]/f[2];
  g.save();g.imageSmoothingEnabled=true;g.globalAlpha=Math.max(0,Math.min(1,o.a==null?1:o.a));g.globalCompositeOperation=o.s?'source-over':'lighter';
  g.translate(x,y);if(o.sy)g.scale(1,o.sy);if(o.r)g.rotate(o.r);if(o.f)g.scale(-1,1);
  g.drawImage(AT,f[0],f[1],f[2],f[3],-w/2,-h/2,w,h);g.restore()}
function glow(x,y,r,a){const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,'rgba(127,232,255,1)');q.addColorStop(1,'rgba(127,232,255,0)');
  g.save();g.globalCompositeOperation='lighter';g.globalAlpha=a;g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2);g.restore()}
function burst(x,y,k){bursts.push({x,y,k,t:0});shake=1;glitch=1}
function cast(v){if(st.n==='idle')st={n:'charge',t:0,view:v,dir:v==='Kiri'?-1:1}}
function step(dt){
  const cx=W/2,fy=H-34;
  if(st.n==='idle'){if((next-=dt)<=0){cast(['Kanan','Kiri','Belakang'][seq++%3]);next=6}}
  else{st.t+=dt;
    if(st.n==='charge'&&st.t>.7){st.n='fire';st.t=0;if(st.view==='Belakang')burst(cx,fy-110,1.4);else shots.push({x:cx+st.dir*26,y:fy-112,d:st.dir})}
    else if(st.n==='fire'&&st.t>.55){st.n='rest';st.t=0}
    else if(st.n==='rest'&&st.t>.45)st={n:'idle',t:0,view:'Depan',dir:1}}
  boost+=((st.n==='charge'?1:st.n==='fire'?.7:0)-boost)*Math.min(1,dt*5);
  shots=shots.filter(s=>{s.x+=s.d*dt*Math.max(300,W*1.2);if(s.d>0?s.x>W-30:s.x<30){burst(s.x,s.y,1);return false}return true});
  bursts=bursts.filter(o=>(o.t+=dt)<.8);shake=Math.max(0,shake-dt*6);glitch=Math.max(0,glitch-dt*5);
  for(const p of P){p.y-=p.v*dt;if(p.y<-.05){p.y=1.05;p.x=Math.random()}}}
function draw(T){
  const cx=W/2,fy=H-34,sx=shake*(Math.random()-.5)*6;
  g.setTransform(D,0,0,D,sx*D,0);g.clearRect(-20,0,W+40,H);
  fx('nebula',W*.78+Math.sin(T*.2)*14,H*.28,W*.6,{a:.4});
  const hr=Math.min(300,W*.9);
  fx('ring2',cx,fy-118,hr,{r:-T*.15,a:.3+.3*boost});fx('ring3',cx,fy-118,hr*.82,{r:T*.25,a:.2+.35*boost});
  fx('vortex',cx,fy-110,180,{r:T*(1.4+boost*4),a:.1+.6*boost});
  for(const p of P){const tw=.5+.5*Math.sin(T*3+p.p),x=Math.round(p.x*W+Math.sin(T+p.p)*8),y=Math.round(p.y*H);
    g.globalAlpha=.25+.75*tw;g.fillStyle=p.c;g.fillRect(x,y,p.z,p.z);if(p.k){g.fillRect(x-p.z,y,p.z*3,p.z);g.fillRect(x,y-p.z,p.z,p.z*3)}}
  g.globalAlpha=1;
  fx('ring1',cx,fy-2,Math.min(270,W*.82),{sy:.28,r:T*(.5+boost*2.5),a:.85+.15*Math.sin(T*3)});
  fx('slime',cx-Math.min(115,W*.3),fy-14-Math.abs(Math.sin(T*3))*14,34,{s:1});
  for(const o of bursts){const p=o.t/.8,a=1-p;
    fx('burst',o.x,o.y,(50+150*p)*o.k,{a});fx('shock',o.x,o.y,40+250*p,{a});fx('rainbow',o.x,o.y,90+100*p,{a,r:p*2});fx('gems',o.x,o.y,100+120*p,{a})}
  if(boost>.05)glow(cx+st.dir*20,fy-112,60+50*boost,.55*boost);
  const bob=Math.round(Math.sin(T*2)*3),up=Math.round(boost*(st.view==='Belakang'?10:4));
  if(SK.naturalWidth){g.imageSmoothingEnabled=false;g.drawImage(SK,VIEW[st.view]*84,0,84,204,Math.round(cx-42),fy-212+bob-up,84,204)}
  for(const q of shots)for(let k=0;k<4;k++)fx('cyan',q.x-q.d*k*20,q.y,90,{f:q.d<0,a:1-k*.25});
  const fa=T*.9,fr=Math.min(125,W*.34);
  fx('fairy',cx+Math.cos(fa)*fr,fy-140+Math.sin(fa*2)*16,54,{s:1,f:Math.sin(fa)>0});
  const cs=(T%7)/7;if(cs<.16)fx('comet',W*(.95-cs*5.3),H*(.05+cs*2.6),90,{a:Math.sin(cs/.16*Math.PI)});
  if(glitch>.05){g.setTransform(1,0,0,1,0,0);for(let k=0;k<3;k++){const y=(Math.random()*H*.8|0)*D,h=(6+Math.random()*10|0)*D;
    g.drawImage(cv,0,y,cv.width,h,(Math.random()-.5)*28*glitch*D,y,cv.width,h)}}
  b.clearRect(0,0,gl.width,gl.height);b.drawImage(cv,0,0,gl.width,gl.height)}
const now=()=>(performance.now()-T0)/1000;
function loop(t){raf=0;if(!vis||document.hidden||calm())return;const dt=Math.min(.05,(t-last)/1000);last=t;step(dt);draw(now());raf=requestAnimationFrame(loop)}
function run(){if(!raf&&vis&&!calm()){last=performance.now();raf=requestAnimationFrame(loop)}}
const side=e=>e.clientX-wrap.getBoundingClientRect().left>W/2?'Kanan':'Kiri';
size();
new ResizeObserver(()=>{size();draw(now())}).observe(wrap);
new IntersectionObserver(e=>{vis=e[0].isIntersecting;run()}).observe(wrap);
document.addEventListener('visibilitychange',run);
wrap.addEventListener('pointerdown',e=>{cast(side(e));run()});
wrap.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')cast(side(e))});
[SK,AT].forEach(m=>m.addEventListener('load',()=>draw(now())));
})();
