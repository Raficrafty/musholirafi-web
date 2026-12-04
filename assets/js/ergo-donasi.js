/* ergo-donasi.js: opsi donasi sukarela (QRIS) untuk halaman Materi premium dan game Ergonomi.
   Tidak pernah muncul sendiri. Hanya terbuka kalau pengunjung menekan tombol berkelas .dn-open.
   Gambar QRIS dan nama merchant diambil dari data.js (SITE.payment). */
(()=>{
const PY=(window.SITE&&window.SITE.payment)||{},IMG=PY.qrisImage||'assets/img/qris.jpg',NM=PY.merchantName||'';
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const st=document.createElement('style');
st.textContent=`.dn-open{font:inherit;color:inherit;background:none;border:0;padding:0;text-decoration:underline;text-underline-offset:3px;cursor:pointer}
.dn-open:focus-visible,.dn-b:focus-visible,.dn-x:focus-visible{outline:2px solid #FFCC55;outline-offset:2px}
.dn-soft{margin:14px 0 0;font-size:.85rem;opacity:.85}.dn-foot{margin-left:.8em}
.dn{width:100%;max-width:min(94vw,420px);max-height:92vh;padding:0;border:0;background:transparent;color:#fff;overflow:auto}
.dn::backdrop{background:rgba(5,6,20,.72);backdrop-filter:blur(3px)}
.dn[open]{animation:dnIn .18s ease-out}@keyframes dnIn{from{opacity:0;transform:translateY(8px)}}
@media(prefers-reduced-motion:reduce){.dn[open]{animation:none}}.calm .dn[open]{animation:none}
.dn-box{position:relative;padding:22px 20px 18px;border-radius:18px;border:1px solid rgba(255,255,255,.22);background:radial-gradient(120% 140% at 8% -20%,#2d4fb4 0,#131a40 50%,#090b1d 100%);font-family:"Plus Jakarta Sans","Fira Sans",system-ui,sans-serif;font-size:.95rem;line-height:1.6;text-align:left}
.dn h2{margin:0 34px 10px 0;font:800 1.3rem/1.2 "Fraunces",Georgia,serif;color:#fff}
.dn p{margin:0 0 12px}.dn-s{font-size:.82rem;opacity:.8}.dn-c{text-align:center}
.dn-qr{display:grid;place-items:center;margin:12px 0 6px}.dn-qr img{display:block;width:min(100%,260px);height:auto;border-radius:10px;background:#fff}
.dn ol{margin:10px 0 12px;padding-left:1.3em}.dn li{margin:3px 0}
.dn-row{display:flex;flex-wrap:wrap;gap:8px}
.dn-b{display:inline-block;padding:9px 14px;border-radius:10px;border:1.5px solid #FFCC55;background:#FFCC55;color:#241a00;font-family:inherit;font-weight:700;font-size:.88rem;line-height:1;text-decoration:none;cursor:pointer}
.dn-g{background:transparent;color:#fff;border-color:rgba(255,255,255,.4)}
.dn-x{position:absolute;top:10px;right:10px;width:32px;height:32px;padding:0;border-radius:50%;border:1px solid rgba(255,255,255,.3);background:transparent;color:#fff;font-size:1.2rem;line-height:1;cursor:pointer}`;
document.head.append(st);
let dlg=null,from=null;
function build(){
  dlg=document.createElement('dialog');dlg.className='dn';dlg.setAttribute('aria-labelledby','dn-t');
  dlg.innerHTML=`<div class="dn-box"><button type="button" class="dn-x" aria-label="Tutup">×</button>
<h2 id="dn-t">Traktir aku, kalau kamu mau</h2>
<p>Game ini kubuat pelan-pelan dan memakan cukup banyak waktu. Kalau kamu merasa terbantu, kamu boleh mengganti waktuku yang terpakai lewat QRIS, nominalnya seikhlasnya. Kalau belum, tidak apa-apa. Terima kasih sudah mencoba.</p>
<div class="dn-qr"><img src="${esc(IMG)}" alt="Kode QRIS untuk donasi" width="260" height="313" decoding="async"></div>
${NM?`<p class="dn-s dn-c">QRIS atas nama ${esc(NM)}</p>`:''}
<ol><li>Buka aplikasi e-wallet atau m-banking, pilih bayar QRIS.</li><li>Scan kode di atas, lalu ketik nominal seikhlasnya.</li></ol>
<p class="dn-s">Main di HP yang sama? Simpan gambar QRIS, lalu pilih unggah dari galeri di aplikasi pembayaranmu.</p>
<p class="dn-row"><a class="dn-b" href="${esc(IMG)}" download="qris-musholi-rafi.jpg">Simpan QRIS</a><button type="button" class="dn-b dn-g" data-dn-close>Tutup</button></p>
<p class="dn-s">Sifatnya sukarela dan terpisah dari akses game. Ada atau tidak ada donasi, tidak ada yang berubah di dalam game.</p></div>`;
  document.body.append(dlg);
  dlg.addEventListener('click',e=>{if(e.target===dlg||e.target.closest('.dn-x,[data-dn-close]'))dlg.close()});
  dlg.addEventListener('close',()=>{if(from&&from.isConnected)from.focus()});
}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('.dn-open');if(!t)return;e.preventDefault();from=t;if(!dlg)build();dlg.showModal?dlg.showModal():dlg.setAttribute('open','')});
['keydown','keyup'].forEach(k=>addEventListener(k,e=>{if(dlg&&dlg.open)e.stopPropagation()},true)); // supaya tombol game tidak ikut bereaksi saat dialog terbuka
})();
