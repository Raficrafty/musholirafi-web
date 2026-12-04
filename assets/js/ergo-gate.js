/* ergo-gate.js — pintu akses "Ergonomi Desain x Ambastronge Pixel Games" + kotak karakter coming soon.
   Gratis sekian jam sejak launching, setelah itu berbayar (QRIS + kode akses dari WhatsApp).
   Semua pengaturan ada di data.js, objek S.ergoGame. Kode akses dibuat lewat tools/kode-akses.html. */
(()=>{
const D=window.SITE||(typeof S!=='undefined'&&S)||{},C=D.ergoGame||{},CT=D.contact||{},PY=D.payment||{};
const KEY='mr-akses-ergo',SALT='ergo-arena|',$=(s,r)=>(r||document).querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),rp=n=>'Rp '+Math.round(n).toLocaleString('id-ID');
const store=(k,v)=>{try{return v===undefined?localStorage.getItem(k):localStorage.setItem(k,v)}catch(e){return null}};
const root=document.documentElement;root.classList.add('eg-wait');
window.ERGO_BGM_URL=/youtu\.?be/i.test(C.musicUrl||'')?'':(C.musicUrl||'');  // link YouTube bukan file audio, diabaikan

/* ---------- SHA-256 (domain publik), cuma untuk mencocokkan kode akses dengan daftar hash di data.js ---------- */
function sha256(ascii){
  const rrot=(v,a)=>(v>>>a)|(v<<(32-a)),mp=Math.pow,mx=mp(2,32);let res='',i,j;const words=[],len=ascii.length*8;
  let hash=sha256.h=sha256.h||[],k=sha256.k=sha256.k||[],pc=k.length;const comp={};
  for(let c=2;pc<64;c++)if(!comp[c]){for(i=0;i<313;i+=c)comp[i]=c;hash[pc]=(mp(c,.5)*mx)|0;k[pc++]=(mp(c,1/3)*mx)|0}
  ascii+='\x80';while(ascii.length%64-56)ascii+='\x00';
  for(i=0;i<ascii.length;i++){j=ascii.charCodeAt(i);if(j>>8)return'';words[i>>2]|=j<<((3-i)%4)*8}
  words[words.length]=((len/mx)|0);words[words.length]=len;
  for(j=0;j<words.length;){const w=words.slice(j,j+=16),old=hash;hash=hash.slice(0,8);
    for(i=0;i<64;i++){const w15=w[i-15],w2=w[i-2],a=hash[0],e=hash[4];
      const t1=hash[7]+(rrot(e,6)^rrot(e,11)^rrot(e,25))+((e&hash[5])^((~e)&hash[6]))+k[i]+(w[i]=(i<16)?w[i]:(w[i-16]+(rrot(w15,7)^rrot(w15,18)^(w15>>>3))+w[i-7]+(rrot(w2,17)^rrot(w2,19)^(w2>>>10)))|0);
      const t2=(rrot(a,2)^rrot(a,13)^rrot(a,22))+((a&hash[1])^(a&hash[2])^(hash[1]&hash[2]));
      hash=[(t1+t2)|0].concat(hash);hash[4]=(hash[4]+t1)|0}
    for(i=0;i<8;i++)hash[i]=(hash[i]+old[i])|0}
  for(i=0;i<8;i++)for(j=3;j+1;j--){const b=(hash[i]>>(j*8))&255;res+=((b<16)?0:'')+b.toString(16)}
  return res;
}
const norm=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,''),hashOf=c=>sha256(SALT+norm(c));
const okHash=h=>!!h&&Array.isArray(C.codeHashes)&&C.codeHashes.includes(h);

/* ---------- waktu: pakai jam server (header Date) supaya tidak bisa diakali dengan mengubah jam HP ---------- */
const t0=Date.parse(C.launchAt),hrs=Number(C.freeHours),end=t0+hrs*36e5,valid=!isNaN(t0)&&hrs>0;
let off=0,box=null,chip=null,shown='',justOk=0;
async function serverNow(){
  try{const ac=new AbortController(),to=setTimeout(()=>ac.abort(),2500);
    const r=await fetch(location.href.split('#')[0],{method:'HEAD',cache:'no-store',signal:ac.signal});clearTimeout(to);
    const d=Date.parse(r.headers.get('date'));if(d)return d}catch(e){}
  return Date.now();
}
const now=()=>Date.now()+off;
const state=()=>okHash(store(KEY))?'ok':!valid?'cfg':now()<t0?'soon':now()<end?'free':'locked';
const dur=ms=>{ms=Math.max(0,Math.floor(ms/1000));const d=Math.floor(ms/86400),h=Math.floor(ms%86400/3600),m=Math.floor(ms%3600/60),s=ms%60,p=n=>String(n).padStart(2,'0');return(d?d+' hari ':'')+p(h)+':'+p(m)+':'+p(s)};
const fmt=t=>new Date(t).toLocaleString('id-ID',{dateStyle:'full',timeStyle:'short',timeZone:'Asia/Jakarta'})+' WIB';
const price=Number(C.price)||2000,uniq=(C.uniqueCode!==undefined?C.uniqueCode:PY.uniqueCode)!==false?1+Math.floor(Math.random()*199):0,total=price+uniq;

/* ---------- tampilan ---------- */
const lock=on=>{document.querySelectorAll('body>header,body>main,body>footer,body>#bk').forEach(e=>on?e.setAttribute('inert',''):e.removeAttribute('inert'))};
const swallow=e=>{if(box&&box.isConnected&&!box.contains(e.target))e.stopImmediatePropagation()};
['keydown','keyup'].forEach(t=>addEventListener(t,swallow,true));
const head='<p class="eg-kick">MATERI PREMIUM</p><h1 id="egt" class="eg-h"><span class="eg-bloom" data-t="Ergonomi">Ergonomi</span> Desain <i>x</i> Ambastronge Pixel Games</h1>';
function body(st){
  if(st==='cfg')return'<p class="eg-lead">Pengaturan game belum lengkap. Pemilik situs perlu mengisi <b>ergoGame</b> di data.js.</p>';
  if(st==='soon')return`<p class="eg-lead">Game ini dibuka pada <b>${fmt(t0)}</b>. Gratis ${hrs} jam pertama, setelah itu ${rp(price)} sebagai dukungan untuk aku.</p><div class="eg-count" id="egc">${dur(t0-now())}</div>`;
  const wa=String(CT.whatsapp||'').replace(/\D/g,''),msg=encodeURIComponent('Halo Rafi, aku sudah bayar '+rp(total)+' untuk Ergonomi Desain x Ambastronge Pixel Games. Mohon dikirimkan kode aksesnya. Namaku: ');
  return`<p class="eg-lead">Masa gratis sudah selesai. Sekarang game ini ${rp(price)}, sebagai dukungan untuk waktu yang sudah aku habiskan membuatnya.</p>
<ol class="eg-steps"><li>Bayar tepat <b>${rp(total)}</b>${uniq?` (${rp(price)} plus kode unik ${uniq})`:''} lewat QRIS di bawah.</li><li>Kirim konfirmasi lewat WhatsApp. Aku cek dulu pembayarannya.</li><li>Aku kirim kode akses lewat WhatsApp, lalu masukkan di kolom paling bawah.</li></ol>
${PY.qrisImage?`<img class="eg-qris" src="${esc(PY.qrisImage)}" alt="Kode QRIS pembayaran" width="220" height="220">`:''}
${PY.merchantName?`<p class="eg-note">QRIS atas nama ${esc(PY.merchantName)}</p>`:''}
${wa?`<a class="eg-btn eg-wa" href="https://wa.me/${wa}?text=${msg}" target="_blank" rel="noopener">Konfirmasi lewat WhatsApp</a>`:'<p class="eg-note">Nomor WhatsApp belum diisi di data.js.</p>'}`;
}
function openGate(st){
  if(!box){box=document.createElement('div');box.id='eg';box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-labelledby','egt');document.body.append(box)}
  box.innerHTML=`<div class="eg-box">${head}${body(st)}<div class="eg-code"><label for="egi">Sudah punya kode akses</label><div class="eg-row"><input id="egi" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX" maxlength="20"><button type="button" id="egg" class="eg-btn">Buka game</button></div><p id="egm" class="eg-msg" role="status"></p></div><a class="eg-link" href="/materi-premium.html">Kembali ke Materi Premium</a></div>`;
  lock(true);hideChip();
  const go=()=>{const h=hashOf($('#egi').value);if(okHash(h)){store(KEY,h);justOk=1;render()}else{const m=$('#egm');m.textContent='Kode belum cocok. Cek lagi huruf dan angkanya.';m.classList.remove('shake');void m.offsetWidth;m.classList.add('shake')}};
  $('#egg').onclick=go;$('#egi').onkeydown=e=>{if(e.key==='Enter')go()};
}
function closeGate(){if(box){box.classList.add('out');const b=box;box=null;setTimeout(()=>b.remove(),420)}lock(false)}
function setChip(t,cls){if(!chip){chip=document.createElement('div');chip.id='egchip';chip.setAttribute('role','status');document.body.append(chip);root.classList.add('eg-chip')}chip.className=cls||'';chip.textContent=t}
function hideChip(){if(chip){chip.remove();chip=null;root.classList.remove('eg-chip')}}
function render(){
  const st=state();
  if(st==='soon'||st==='locked'||st==='cfg'){shown=st;openGate(st)}
  else{shown=st;closeGate();if(st==='ok'){if(justOk){setChip('Akses premium aktif','ok');setTimeout(hideChip,4500)}else hideChip()}}
  root.classList.remove('eg-wait');
}
function tick(){
  const st=state();
  if(shown==='soon'){const e=$('#egc');if(e)e.textContent=dur(t0-now())}
  if(st!==shown&&!(shown==='free'&&st==='locked')&&shown!=='ok')render();
  if(shown==='free'){if(now()<end)setChip('Gratis, sisa '+dur(end-now()),'free');else setChip('Masa gratis selesai. Muat ulang halaman untuk memasukkan kode.','end')}
}
async function start(){
  try{off=(await serverNow())-Date.now();render();setInterval(tick,1000);tick()}catch(e){shown='cfg';openGate('cfg');root.classList.remove('eg-wait')}
}

/* ---------- karakter coming soon: di-blur, teks diketik berulang ---------- */
function soon(){
  const sec=$('#karakter');if(!sec||$('.eg-soon'))return;
  const list=(C.soon&&C.soon.length)?C.soon:Array.from({length:10},(_,i)=>'assets/img/ergo-soon-'+String(i+1).padStart(2,'0')+'.webp');
  const w=document.createElement('div');w.className='eg-soon';
  w.innerHTML='<h2 class="eg-st"><span class="eg-ty" aria-hidden="true"></span><span class="eg-caret" aria-hidden="true"></span><span class="eg-sr">coming soon (karakter)</span></h2><div class="eg-sg">'+list.map((u,i)=>`<figure class="eg-tile" style="--i:${i}"><img src="${esc(u)}" alt="" loading="lazy" decoding="async"><figcaption>coming soon</figcaption></figure>`).join('')+'</div><p class="eg-sn">Karakter baru hadir lewat pembaruan berikutnya.</p>';
  sec.append(w);
  const el=$('.eg-ty',w),T='coming soon (karakter)';let i=0,dir=1,wait=0;
  setInterval(()=>{if(!w.offsetParent)return;if(wait>0){wait--;return}i+=dir;el.textContent=T.slice(0,i);if(i>=T.length){dir=-1;wait=24}else if(i<=0){dir=1;wait=8}},85);
}
window.ERGO_GATE={hash:hashOf,state};
soon();start();
})();
