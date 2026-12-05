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


/* ===== Skylie hidup: boneka 2D dari sprite depan (tangan, mata, mulut, kepala bergerak) + efek sihir pixel ===== */
(()=>{
const stage=document.querySelector('.pm-stage'),anc=stage&&stage.querySelector('.pm-scene'),say=stage&&stage.querySelector('.pm-say'),cvs=stage?stage.querySelectorAll('canvas.pm-fx'):[];
if(!anc||cvs.length<2)return;
const cv=cvs[0],gl=cvs[1],g=cv.getContext('2d'),bg=gl.getContext('2d'),T0=performance.now(),now=()=>(performance.now()-T0)/1000;
const FX={"ring1":[0,0,255,256],"ring2":[255,0,250,256],"ring3":[505,0,256,248],"vortex":[761,0,256,256],"nebula":[0,256,256,224],"comet":[256,256,248,256],"cyan":[504,256,256,177],"gems":[760,256,230,250],"burst":[0,512,256,244],"shock":[256,512,245,230],"rainbow":[501,512,256,246],"fairy":[757,512,198,256],"slime":[0,768,165,160]},img=s=>{const i=new Image();i.src=s;return i},SK=img('assets/img/skylie.webp'),AT=img('assets/img/ergo-fx.webp');
const PAL=['#5DBDEE','#FFCC55','#FF8A5C','#ff7ad9','#9ec3ff','#ffffff'],cl=(v,a,b)=>Math.max(a,Math.min(b,v)),rnd=(a,b)=>a+Math.random()*(b-a);
const calm=()=>document.documentElement.classList.contains('calm'),mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
let R=null,W=300,H=300,D=1,n=1,S=1,ox=0,oy=0,ax=0,ay=0,aw=300,ah=360,vis=false,raf=0,last=0,shots=[],bursts=[],shake=0,glitch=0,boost=0,phi=0,blink=0,nextBlink=2.5,nextAt=3.5,seqI=0,lastPose='',lastHello=-99,wanderT=0,wander={x:0,y:0},ptr={x:0,y:0,t:-99},said='',saidN=0,saidHold=0,greeted=false;
const sp=()=>({x:0,v:0}),Z={aL:sp(),aR:sp(),hL:sp(),hR:sp(),ln:sp(),nod:sp(),gx:sp(),gy:sp(),jump:sp()};
let cur={aL:0,aR:0,hL:0,hR:0,ln:0,nod:0,gx:0,gy:0,jump:0,dL:0,dR:0,wL:0,wR:0,eye:'open',mouth:0,glow:0},pose={n:'idle',t:0,dir:1,fired:0};
const spr=(o,t,dt,k,c)=>{k=k||90;c=c||13;o.v+=(t-o.x)*k*dt;o.v*=Math.exp(-c*dt);o.x+=o.v*dt;return o.x};
const P=Array.from({length:70},(_,i)=>({x:Math.random(),y:Math.random(),z:2+i%3,v:.02+Math.random()*.05,c:PAL[i%6],p:Math.random()*9,k:i%7===0}));
const A2C=(x,y)=>[(ox+x*n)/D,(oy+y*n)/D];                       // ruang seni (1 = 1 piksel sprite) -> piksel CSS di panggung
/* ---- bongkar sprite depan jadi bagian-bagian: badan, 2 lengan (lengan baju + tangan), 2 mata ---- */
function rig(){
  const x=mk(336,204).getContext('2d');x.drawImage(SK,0,0);
  const fr=x.getImageData(0,0,84,204),d=fr.data;
  const take=t=>{const c=mk(84,204),o=c.getContext('2d'),im=o.createImageData(84,204);
    for(let y=0;y<204;y++)for(let i=0;i<84;i++){const k=(y*84+i)*4;if(d[k+3]&&t(i,y)){im.data.set(d.subarray(k,k+4),k);d[k+3]=0}}
    o.putImageData(im,0,0);const q=mk(336,816),p=q.getContext('2d');p.imageSmoothingEnabled=false;p.drawImage(c,0,0,336,816);return q};
  const eye=x0=>{const c=mk(6,5),o=c.getContext('2d'),im=o.createImageData(6,5);
    for(let y=0;y<5;y++)for(let i=0;i<6;i++){const k=((42+y)*84+x0+i)*4;im.data.set(d.subarray(k,k+4),(y*6+i)*4)}o.putImageData(im,0,0);return c};
  const col=(i,y)=>{const k=(y*84+i)*4;return 'rgb('+d[k]+','+d[k+1]+','+d[k+2]+')'};
  const L={s:take((i,y)=>i<=30&&y>=68&&y<105&&!(y>=96&&i>23)),h:take((i,y)=>y>=105&&y<=128&&i<=(y<112?19:15))};
  const Rr={s:take((i,y)=>i>=53&&y>=68&&y<105&&!(y>=96&&i<60)),h:take((i,y)=>y>=105&&y<=128&&i>=(y<112?64:68))};
  const body=mk(84,204);body.getContext('2d').putImageData(fr,0,0);
  R={L,R:Rr,body,eye:[{x:32,c:eye(32)},{x:44,c:eye(44)}],skin:col(38,47),lash:col(34,42),mouth:col(41,51)};
}
/* ---- pose: tiap pose hanya mengisi target; pegas yang membuat geraknya halus ---- */
const POSE={
 look:{d:2.6,f:(t,o)=>{o.gx=t<1.3?-.9:.9;o.gy=0;o.ln=o.gx*2}},
 hello:{d:3.2,say:['Hai, aku Skylie!','Halo! Ayo coba game-nya.'],f:(t,o)=>{o.aR=-2.5;o.wR=.45*Math.sin(t*9);o.dR=.08*Math.sin(t*9);o.ln=-2;o.eye=t<.3||t>2.8?'open':'happy';o.mouth=1;o.glow=.25}},
 wink:{d:2.2,say:'Psst, soalnya seru lho.',f:(t,o)=>{o.eye=t>.45&&t<1.5?'winkL':'open';o.ln=2;o.aR=-.5;o.wR=.2*Math.sin(t*4);o.mouth=1},on:()=>{const p=A2C(36,40);setTimeout(()=>burst(p[0],p[1],.22,0),600)}},
 cheer:{d:2.6,say:'Yatta! Ayo duel!',f:(t,o)=>{const w=Math.sin(t*11),v=Math.sin(t*11+1);o.aL=2.55;o.aR=-2.55;o.dL=.14*w;o.dR=-.14*v;o.wL=.3*w;o.wR=-.3*v;o.jump=5*Math.abs(Math.sin(t*5.5));o.eye='happy';o.mouth=2;o.glow=.7},on:()=>{const p=A2C(42,100);burst(p[0],p[1],1.1,0)}},
 cast:{d:1.9,say:'Sihir ergonomi!',f:(t,o,p)=>{if(p.dir>0)o.aR=-1.5;else o.aL=1.5;o.ln=p.dir*(t<.5?2:-1);o.mouth=t>.4&&t<1?2:1;o.glow=t<.5?t*2:Math.max(0,1-(t-.5)*.9)}},
 spin:{d:1.9,say:'Tada~',f:(t,o)=>{phi=cl(t/1.5,0,1)*Math.PI*2;o.jump=Math.abs(Math.sin(phi/2))*14;o.eye='happy';o.mouth=1;o.glow=.8},on:()=>{phi=0}}
};
function speak(t){said=t;saidN=0;saidHold=1.8;if(say)say.classList.add('on')}
function start(nm,dir){
  if(pose.n==='spin'||!POSE[nm])return;
  pose={n:nm,t:0,dir:dir||(Math.random()<.5?1:-1),fired:0};lastPose=nm;if(nm==='hello')lastHello=now();
  const s=POSE[nm].say;if(s&&!calm()&&say)speak(Array.isArray(s)?s[(Math.random()*s.length)|0]:s);
  if(POSE[nm].on)POSE[nm].on();
}
function burst(x,y,k,hit){bursts.push({x,y,k,t:0});if(hit){shake=1;glitch=1}}
function layout(){
  D=Math.min(3,devicePixelRatio||1);W=stage.clientWidth||300;H=stage.clientHeight||300;
  while(W*H*D*D>7e6&&D>1)D=Math.max(1,D-.5);
  ax=anc.offsetLeft;ay=anc.offsetTop;aw=anc.offsetWidth||300;ah=anc.offsetHeight||360;
  n=Math.max(1,Math.min(Math.floor(2.2*D),Math.floor((ah-44)*D/204),Math.floor(aw*D/92)));S=n/D;   // skala piksel seni selalu bulat di piksel layar
  cv.width=Math.round(W*D);cv.height=Math.round(H*D);gl.width=cv.width>>2;gl.height=cv.height>>2;
  ox=Math.round((ax+aw/2-42*S)*D);oy=Math.round((ay+ah-22-204*S)*D);
}
/* ---- langkah waktu ---- */
function step(dt,T){
  const r=stage.getBoundingClientRect(),hc=A2C(42,44);let gx,gy;
  if(T-ptr.t<3.5){gx=cl((ptr.x-r.left-hc[0])/Math.max(260,W*.4),-1,1);gy=cl((ptr.y-r.top-hc[1])/Math.max(200,H*.5),-1,1)*.9}
  else{if((wanderT-=dt)<=0){wander={x:rnd(-.9,.9),y:rnd(-.35,.35)};wanderT=rnd(1.6,3.4)}gx=wander.x;gy=wander.y}
  if(pose.n==='idle'){if((nextAt-=dt)<=0){const L=['look','hello','wink','cast','cheer','spin'].filter(k=>k!==lastPose);start(L[(Math.random()*L.length)|0]);nextAt=rnd(4,7)}}
  else{pose.t+=dt;if(pose.t>POSE[pose.n].d){if(pose.n==='spin')phi=0;pose={n:'idle',t:0,dir:1,fired:0};nextAt=rnd(4,7)}}
  const o={aL:.04*Math.sin(T*1.3),aR:-.04*Math.sin(T*1.3+1.2),hL:.06*Math.sin(T*1.7),hR:-.06*Math.sin(T*1.7+1),dL:0,dR:0,wL:0,wR:0,ln:gx*1.8,nod:gy>.5?1:0,gx,gy,jump:0,eye:'open',mouth:0,glow:0};
  if(pose.n!=='idle')POSE[pose.n].f(pose.t,o,pose,T);
  if(pose.n==='cast'&&!pose.fired&&pose.t>.5){pose.fired=1;const a=pose.dir>0?cur.aR:cur.aL,sh=pose.dir>0?[57,71]:[26,71],t=A2C(sh[0]-58*Math.sin(a),sh[1]+58*Math.cos(a));shots.push({x:t[0],y:t[1],d:pose.dir});burst(t[0],t[1],.45,0)}
  if(pose.n==='spin'&&!pose.fired&&pose.t>1.5){pose.fired=1;const p=A2C(42,100);burst(p[0],p[1],1.2,0)}
  if((nextBlink-=dt)<=0){blink=.12;nextBlink=rnd(2.4,5.5)}if(blink>0)blink-=dt;
  cur={aL:spr(Z.aL,o.aL,dt),aR:spr(Z.aR,o.aR,dt),hL:spr(Z.hL,o.hL,dt),hR:spr(Z.hR,o.hR,dt),ln:spr(Z.ln,o.ln,dt,70,12),nod:spr(Z.nod,o.nod,dt),gx:spr(Z.gx,o.gx,dt,120,16),gy:spr(Z.gy,o.gy,dt,120,16),jump:spr(Z.jump,o.jump,dt,120,14),
       dL:o.dL,dR:o.dR,wL:o.wL,wR:o.wR,eye:blink>0&&o.eye==='open'?'blink':o.eye,mouth:o.mouth,glow:o.glow};
  if(said){if(saidN<said.length){saidN=Math.min(said.length,saidN+dt*26);cur.mouth=Math.sin(T*22)>0?2:1}else if((saidHold-=dt)<=0){said='';if(say)say.classList.remove('on')}}
  boost+=(cur.glow-boost)*Math.min(1,dt*5);
  shots=shots.filter(s=>{s.x+=s.d*dt*Math.max(320,W*.9);if(s.d>0?s.x>ax+aw-20:s.x<ax+20){burst(s.x,s.y,1,1);return false}return true});
  bursts=bursts.filter(b=>(b.t+=dt)<.8);shake=Math.max(0,shake-dt*6);glitch=Math.max(0,glitch-dt*5);
  for(const p of P){p.y-=p.v*dt;if(p.y<-.05){p.y=1.05;p.x=Math.random()}}
}
/* ---- gambar ---- */
function fx(nm,x,y,w,o){o=o||{};const f=FX[nm];if(!f||!AT.naturalWidth)return;const h=w*f[3]/f[2];
  g.save();g.imageSmoothingEnabled=true;g.globalAlpha=cl(o.a==null?1:o.a,0,1);g.globalCompositeOperation=o.s?'source-over':'lighter';
  g.translate(x,y);if(o.sy)g.scale(1,o.sy);if(o.r)g.rotate(o.r);if(o.f)g.scale(-1,1);
  g.drawImage(AT,f[0],f[1],f[2],f[3],-w/2,-h/2,w,h);g.restore()}
function glow(x,y,r,a){const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,'rgba(127,232,255,1)');q.addColorStop(1,'rgba(127,232,255,0)');
  g.save();g.globalCompositeOperation='lighter';g.globalAlpha=cl(a,0,1);g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2);g.restore()}
const TMP=mk(190,190),tx=TMP.getContext('2d');tx.imageSmoothingEnabled=false;
function arm(A,sx,sy,wx,wy,ang,hang,by){                      // lengan baju berputar di bahu, tangan berputar lagi di pergelangan
  tx.clearRect(0,0,190,190);tx.save();tx.translate(95,95);tx.rotate(ang);
  tx.save();tx.scale(.25,.25);tx.drawImage(A.s,-sx*4,-sy*4);tx.restore();
  tx.translate(wx-sx,wy-sy);tx.rotate(hang);tx.scale(.25,.25);tx.drawImage(A.h,-wx*4,-wy*4);tx.restore();
  g.drawImage(TMP,sx-95,sy-95+by)}
function sky(T){                                               // ruang seni: 1 satuan = 1 piksel sprite
  const by=Math.round(Math.sin(T*2)*1.2)-Math.round(cur.jump);
  if(pose.n==='spin'&&phi>.05&&phi<6.2){                       // putar badan lewat 4 sisi: depan, kanan, belakang, kiri
    const q=Math.PI/2,s=Math.min(3,Math.floor(phi/q)),p=phi/q-s,v=[0,1,3,2][p<.5?s:(s+1)%4],sc=p<.5?1-1.4*p:.3+1.4*(p-.5);
    g.save();g.translate(42,0);g.scale(Math.max(.06,sc),1);g.drawImage(SK,v*84,0,84,204,-42,by,84,204);g.restore();return}
  const ln=cur.ln,nod=Math.round(cur.nod),b=R.body;
  g.drawImage(b,0,56,84,52,0,56+by,84,52);
  for(let r=108;r<151;r++){const w=cl((r-108)/14,0,1)*cl((150-r)/14,0,1);g.drawImage(b,0,r,84,1,Math.round(1.4*Math.sin(T*1.8+r*.09)*w),r+by,84,1)}   // rok bergoyang
  g.drawImage(b,0,151,84,53,0,151+by,84,53);
  for(let r=0;r<62;r++)g.drawImage(b,0,r,84,1,Math.round(ln*(62-r)/62),r+by+nod,84,1);                                                              // kepala miring dan mengangguk
  const hx=Math.round(ln*.29),hy=by+nod,gx=Math.round(cl(cur.gx,-1,1)*1.2),gy=Math.round(cl(cur.gy,-1,1)*.9),es=cur.eye;
  R.eye.forEach((E,i)=>{const x0=E.x+hx,y0=42+hy,shut=es==='blink'||es==='happy'||(es==='winkL'&&i===0);
    g.fillStyle=R.skin;g.fillRect(x0,y0,6,5);
    if(!shut)g.drawImage(E.c,x0+gx,y0+gy);
    else{g.fillStyle=R.lash;if(es==='happy'){g.fillRect(x0+1,y0+2,4,1);g.fillRect(x0,y0+3,1,1);g.fillRect(x0+5,y0+3,1,1)}else{g.fillRect(x0+1,y0+3,4,1);g.fillRect(x0,y0+2,1,1);g.fillRect(x0+5,y0+2,1,1)}}});
  const mx=Math.round(ln*.18),my=51+hy,m=cur.mouth;g.fillStyle=R.skin;g.fillRect(38+mx,50+hy,6,3);g.fillStyle=R.mouth;
  if(m===0)g.fillRect(39+mx,my,4,1);
  else if(m===1){g.fillRect(40+mx,my,2,1);g.fillRect(39+mx,50+hy,1,1);g.fillRect(42+mx,50+hy,1,1)}
  else{g.fillStyle='#8c3552';g.fillRect(40+mx,my,2,1);g.fillStyle='#e0708b';g.fillRect(40+mx,my+1,2,1);g.fillStyle=R.mouth;g.fillRect(39+mx,my,1,1);g.fillRect(42+mx,my,1,1)}
  arm(R.L,26,71,11,105,cur.aL+cur.dL,cur.hL+cur.wL,by);arm(R.R,57,71,72,105,cur.aR+cur.dR,cur.hR+cur.wR,by);
}
function bubble(){
  if(!say||!said)return;const txt=said.slice(0,Math.floor(saidN));if(say.textContent!==txt)say.textContent=txt;
  const bw=say.offsetWidth,bh=say.offsetHeight,hp=A2C(42,2),left=cl(hp[0]-bw/2,8,Math.max(8,W-bw-8));
  say.style.left=left+'px';say.style.top=Math.max(6,hp[1]-bh-16)+'px';say.style.setProperty('--tx',cl(hp[0]-left-5,10,Math.max(10,bw-22))+'px')}
function draw(T){
  const cx=ax+aw/2,fy=ay+ah-22,fu=Math.min(S,1.7),tc=A2C(42,100),sx=shake*(Math.random()-.5)*4,gb=boost;
  g.setTransform(D,0,0,D,sx*D,0);g.clearRect(-20,0,W+40,H);
  fx('nebula',W*.8+Math.sin(T*.2)*14,H*.25,Math.min(W*.5,520),{a:.38});
  const hr=Math.min(300*fu,aw*1.15);
  fx('ring2',tc[0],tc[1],hr,{r:-T*.15,a:.26+.3*gb});fx('ring3',tc[0],tc[1],hr*.82,{r:T*.25,a:.18+.35*gb});fx('vortex',tc[0],tc[1],180*fu,{r:T*(1.4+gb*4),a:.08+.6*gb});
  for(const p of P){const tw=.5+.5*Math.sin(T*3+p.p),x=Math.round(p.x*W+Math.sin(T+p.p)*8),y=Math.round(p.y*H);
    g.globalAlpha=.25+.75*tw;g.fillStyle=p.c;g.fillRect(x,y,p.z,p.z);if(p.k){g.fillRect(x-p.z,y,p.z*3,p.z);g.fillRect(x,y-p.z,p.z,p.z*3)}}
  g.globalAlpha=1;
  fx('ring1',cx,fy-2,Math.min(270*fu,aw*1.1),{sy:.28,r:T*(.5+gb*2.5),a:.85+.15*Math.sin(T*3)});
  fx('slime',cx-Math.min(115*fu,aw*.33),fy-14*fu-Math.abs(Math.sin(T*3))*14*fu,34*fu,{s:1});
  for(const o of bursts){const p=o.t/.8,a=1-p,k=o.k*fu;fx('burst',o.x,o.y,(50+150*p)*k,{a});fx('shock',o.x,o.y,(40+250*p)*fu,{a});fx('rainbow',o.x,o.y,(90+100*p)*k,{a,r:p*2});fx('gems',o.x,o.y,(100+120*p)*k,{a})}
  if(R&&SK.naturalWidth){g.setTransform(n,0,0,n,ox+Math.round(sx*D),oy);g.imageSmoothingEnabled=false;sky(T);g.setTransform(D,0,0,D,sx*D,0)}
  if(pose.n==='cast'&&cur.glow>.05){const a=pose.dir>0?cur.aR:cur.aL,sh=pose.dir>0?[57,71]:[26,71],t=A2C(sh[0]-58*Math.sin(a),sh[1]+58*Math.cos(a));glow(t[0],t[1],30*fu+40*cur.glow*fu,.8*cur.glow)}
  for(const q of shots)for(let k=0;k<4;k++)fx('cyan',q.x-q.d*k*20*fu,q.y,90*fu,{f:q.d<0,a:1-k*.25});
  const fa=T*.9,fr=Math.min(125*fu,aw*.36);
  fx('fairy',tc[0]+Math.cos(fa)*fr,tc[1]-40*fu+Math.sin(fa*2)*16*fu,54*fu,{s:1,f:Math.sin(fa)>0});
  const cs=(T%7)/7;if(cs<.16)fx('comet',W*(.95-cs*5.3),H*(.05+cs*2.6),90*fu,{a:Math.sin(cs/.16*Math.PI)});
  if(glitch>.05){g.setTransform(1,0,0,1,0,0);for(let k=0;k<3;k++){const y=(Math.random()*H*.8|0)*D,h=(6+Math.random()*10|0)*D;g.drawImage(cv,0,y,cv.width,h,(Math.random()-.5)*28*glitch*D,y,cv.width,h)}}
  bg.clearRect(0,0,gl.width,gl.height);bg.drawImage(cv,0,0,gl.width,gl.height);bubble()}
const still=()=>{if(R){step(.016,now());draw(now())}};
function frame(t){raf=0;if(!vis||document.hidden||calm())return;const dt=Math.min(.05,(t-last)/1000);last=t;const T=now();step(dt,T);draw(T);raf=requestAnimationFrame(frame)}
function run(){if(!raf&&vis&&!calm()){last=performance.now();raf=requestAnimationFrame(frame)}}
layout();
new ResizeObserver(()=>{layout();still()}).observe(stage);
new IntersectionObserver(e=>{vis=e[0].isIntersecting;if(vis){run();if(!greeted&&e[0].intersectionRatio>.3&&!calm()){greeted=true;setTimeout(()=>start('hello'),700)}}},{threshold:[0,.3]}).observe(stage);
document.addEventListener('visibilitychange',run);
addEventListener('pointermove',e=>{ptr={x:e.clientX,y:e.clientY,t:now()}},{passive:true});
stage.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'&&pose.n==='idle'&&now()-lastHello>8)start('hello')});
stage.addEventListener('pointerdown',e=>{const r=stage.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,bx=(ox+42*n)/D;ptr={x:e.clientX,y:e.clientY,t:now()};
  if(Math.abs(x-bx)<50*S&&y>oy/D&&y<oy/D+204*S)start(['hello','wink','cheer','spin'][seqI++%4]);else start('cast',x>bx?1:-1);run()});
SK.addEventListener('load',()=>{rig();still()});AT.addEventListener('load',still);
window.__skylie={start,layout};
})();
