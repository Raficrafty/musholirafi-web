
/*! PixelHeroes 1.1 (1.0 + lawan pahlawan, cermin, K.O. rebah)
 * 8 karakter game pixel + efek skill, serangan terakhir, ultimate, dan suara.
 * Semua gambar dan suara dibuat langsung lewat kode (tanpa file gambar atau audio).
 *
 * Cara pakai singkat (muat file ini lebih dulu, lalu di skrip game-mu):
 *   // di HTML:  <canvas id="arena"> ... </canvas>
 *     const panggung = PixelHeroes.createStage(document.getElementById('arena'), { hero: 'rushd' });
 *     panggung.play('bulu');                        // skill (lihat PixelHeroes.HEROES[id].skills)
 *     panggung.play('final', { stay: true });       // serangan terakhir / ultimate (stay: monster tetap K.O.)
 *     panggung.enemyAttack();                       // monster menyerang balik
 *     panggung.result(false);                       // karakter tumbang (true = menang)
 *     panggung.setHero('ambaruwo');                 // ganti karakter
 *     panggung.reset();                             // hidupkan monster lagi
 *     panggung.showDefeated();                      // langsung tampilkan monster sudah kalah
 *
 * Id karakter: paroro, fuadgh, puank, ambasuper, jakawy, geng, rushd, ambaruwo
 * Suara mati/hidup: PixelHeroes.audio.enabled = false / true
 *
 * Tambahan 1.1 (bos & duel):
 *   createStage(cv, { hero, foeHero, mirror, theme })   foeHero = id pahlawan yang jadi lawan; mirror = tampilan dicerminkan
 *   panggung.setEnemyHero('ambaruwo')   lawan berupa pahlawan (menghadap kiri, sprite sendiri)
 *   panggung.setEnemyNone()             tanpa lawan (ruang tunggu)
 *   panggung.play('final', { stay: true, koStyle: 'fall' | 'shatter' })   lawan rebah / hancur
 *   panggung.stumble({ damage, onHit }) kedua petarung sama-sama terhuyung
 *   panggung.result(true, { koStyle })  pesta kemenangan
 */
;(function () {
'use strict';

/* ===== 01-core.js ===== */
/* ============================================================
   PixelHeroes — mesin gambar pixel (tanpa gambar/aset luar)
   ============================================================ */
const PH = {};

/* ---------- warna ---------- */
const rgb = (r, g, b, a = 255) => (((a & 255) << 24) | ((b & 255) << 16) | ((g & 255) << 8) | (r & 255)) >>> 0;
const hex = h => {
  if (typeof h === 'number') return h >>> 0;
  let s = h.slice(1);
  if (s.length === 3) s = [...s].map(c => c + c).join('');
  const n = parseInt(s.slice(0, 6), 16), a = s.length === 8 ? parseInt(s.slice(6), 16) : 255;
  return rgb((n >> 16) & 255, (n >> 8) & 255, n & 255, a);
};
const mixC = (c1, c2, t) => {
  const f = (a, b) => Math.round(a + (b - a) * t);
  return rgb(f(c1 & 255, c2 & 255), f((c1 >>> 8) & 255, (c2 >>> 8) & 255), f((c1 >>> 16) & 255, (c2 >>> 16) & 255), f(c1 >>> 24, c2 >>> 24));
};
const mulC = (c, k) => rgb(Math.min(255, (c & 255) * k), Math.min(255, ((c >>> 8) & 255) * k), Math.min(255, ((c >>> 16) & 255) * k), c >>> 24);
const cssC = c => `rgba(${c & 255},${(c >>> 8) & 255},${(c >>> 16) & 255},${((c >>> 24) / 255).toFixed(3)})`;
/* ramp = [garis, gelap, bayang, dasar, terang, kilau] */
const R6 = s => s.split(' ').map(hex);

/* angka acak tetap (supaya tekstur tidak berkedip) */
const hash = (x, y, s = 0) => {
  let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const ease = t => t * t * (3 - 2 * t);
const easeOut = t => 1 - (1 - t) * (1 - t);
const TAU = Math.PI * 2;

/* ---------- kanvas pixel ---------- */
const mkCanvas = (w, h) => {
  const c = typeof document !== 'undefined' ? document.createElement('canvas') : null;
  if (c) { c.width = w; c.height = h; }
  return c;
};

class Mask {
  constructor(spr) {
    this.w = spr.w; this.h = spr.h; this.ox = spr.ox; this.oy = spr.oy;
    this.m = new Uint8Array(this.w * this.h);
    this.x0 = this.w; this.y0 = this.h; this.x1 = -1; this.y1 = -1;
  }
  _put(ix, iy, v) {
    if (ix < 0 || iy < 0 || ix >= this.w || iy >= this.h) return;
    this.m[iy * this.w + ix] = v;
    if (v) {
      if (ix < this.x0) this.x0 = ix; if (ix > this.x1) this.x1 = ix;
      if (iy < this.y0) this.y0 = iy; if (iy > this.y1) this.y1 = iy;
    }
  }
  has(ix, iy) { return ix >= 0 && iy >= 0 && ix < this.w && iy < this.h && this.m[iy * this.w + ix] === 1; }
  /* poligon: pts = [[x,y],...] koordinat lokal */
  poly(pts, v = 1) {
    const P = pts.map(p => [p[0] + this.ox, p[1] + this.oy]);
    let mn = 1e9, mx = -1e9;
    for (const p of P) { mn = Math.min(mn, p[1]); mx = Math.max(mx, p[1]); }
    for (let iy = Math.floor(mn); iy <= Math.ceil(mx); iy++) {
      const cy = iy + 0.5, xs = [];
      for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
        const [xi, yi] = P[i], [xj, yj] = P[j];
        if ((yi > cy) !== (yj > cy)) xs.push(xi + (cy - yi) / (yj - yi) * (xj - xi));
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2)
        for (let ix = Math.ceil(xs[k] - 0.5); ix + 0.5 <= xs[k + 1]; ix++) this._put(ix, iy, v);
    }
    return this;
  }
  ellipse(cx, cy, rx, ry, rot = 0, v = 1) {
    const X = cx + this.ox, Y = cy + this.oy, R = Math.max(rx, ry) + 1, co = Math.cos(rot), si = Math.sin(rot);
    for (let iy = Math.floor(Y - R); iy <= Y + R; iy++)
      for (let ix = Math.floor(X - R); ix <= X + R; ix++) {
        const dx = ix + 0.5 - X, dy = iy + 0.5 - Y;
        const u = dx * co + dy * si, w = -dx * si + dy * co;
        if ((u * u) / (rx * rx) + (w * w) / (ry * ry) <= 1) this._put(ix, iy, v);
      }
    return this;
  }
  /* kapsul meruncing: cocok untuk lengan & kaki */
  capsule(x0, y0, r0, x1, y1, r1, v = 1) {
    const ax = x0 + this.ox, ay = y0 + this.oy, bx = x1 + this.ox, by = y1 + this.oy;
    const R = Math.max(r0, r1) + 1, dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1;
    for (let iy = Math.floor(Math.min(ay, by) - R); iy <= Math.max(ay, by) + R; iy++)
      for (let ix = Math.floor(Math.min(ax, bx) - R); ix <= Math.max(ax, bx) + R; ix++) {
        const px = ix + 0.5, py = iy + 0.5;
        const t = clamp(((px - ax) * dx + (py - ay) * dy) / L, 0, 1);
        const r = r0 + (r1 - r0) * t, ex = px - (ax + dx * t), ey = py - (ay + dy * t);
        if (ex * ex + ey * ey <= r * r) this._put(ix, iy, v);
      }
    return this;
  }
  rect(x, y, w, h, v = 1) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this._put(Math.round(x + this.ox) + i, Math.round(y + this.oy) + j, v);
    return this;
  }
  clip(o) { for (let i = 0; i < this.m.length; i++) if (!o.m[i]) this.m[i] = 0; return this; }
  cut(o) { for (let i = 0; i < this.m.length; i++) if (o.m[i]) this.m[i] = 0; return this; }
}

class Sprite {
  constructor(w = 176, h = 168, ox = 88, oy = 156) {
    this.w = w; this.h = h; this.ox = ox; this.oy = oy;
    this.d = new Uint32Array(w * h);
    this.glow = [];            /* titik cahaya untuk efek bloom: [x,y,r,warna] */
  }
  mask() { return new Mask(this); }
  ix(x) { return Math.floor(x + this.ox); }
  iy(y) { return Math.floor(y + this.oy); }
  get(x, y) { const i = this.ix(x), j = this.iy(y); return i < 0 || j < 0 || i >= this.w || j >= this.h ? 0 : this.d[j * this.w + i]; }
  set(x, y, c) { const i = this.ix(x), j = this.iy(y); if (i >= 0 && j >= 0 && i < this.w && j < this.h) this.d[j * this.w + i] = hex(c); }
  /* hanya mewarnai pixel yang sudah ada isinya */
  tint(x, y, c) { if (this.get(x, y)) this.set(x, y, c); }

  /* cat sebuah mask dengan shading otomatis (cahaya dari kiri-atas) */
  paint(mask, R, o = {}) {
    const outline = o.outline !== false, sw = o.sw ?? 2, shade = o.shade !== false, tex = o.tex;
    const W = this.w, d = this.d;
    if (mask.x1 < 0) return mask;
    if (outline) {
      const oc = o.oc ?? R[0];
      for (let j = Math.max(0, mask.y0 - 1); j <= Math.min(this.h - 1, mask.y1 + 1); j++)
        for (let i = Math.max(0, mask.x0 - 1); i <= Math.min(W - 1, mask.x1 + 1); i++) {
          const k = j * W + i;
          if (!mask.m[k] && d[k] && (mask.has(i - 1, j) || mask.has(i + 1, j) || mask.has(i, j - 1) || mask.has(i, j + 1))) d[k] = oc;
        }
    }
    for (let j = mask.y0; j <= mask.y1; j++)
      for (let i = mask.x0; i <= mask.x1; i++) {
        if (!mask.m[j * W + i]) continue;
        let idx = 3;
        if (shade) {
          const h = (a, b) => mask.has(i + a, j + b);
          if (!h(1, 0) && !h(0, 1)) idx = 1;
          else if (sw >= 1 && (!h(1, 0) || !h(0, 1))) idx = 2;
          else if (sw >= 2 && (!h(2, 0) || !h(1, 1) || !h(0, 2))) idx = 2;
          else if (sw >= 3 && (!h(3, 1) || !h(2, 2) || !h(1, 3))) idx = 2;
          else if (sw >= 4 && (!h(4, 1) || !h(3, 3) || !h(1, 4))) idx = 2;
          else if (!h(-1, 0) || !h(0, -1)) idx = 4;
          else if (o.light >= 2 && (!h(-2, -1) || !h(-1, -2))) idx = 4;
        }
        let c = R[idx];
        if (tex) { const t = tex(i - this.ox, j - this.oy, idx, R); if (t !== undefined && t !== null) c = t; }
        d[j * W + i] = c;
      }
    return mask;
  }
  /* bentuk cepat */
  P(pts, R, o) { return this.paint(this.mask().poly(pts), R, o); }
  E(cx, cy, rx, ry, R, o = {}) { return this.paint(this.mask().ellipse(cx, cy, rx, ry, o.rot || 0), R, o); }
  C(x0, y0, r0, x1, y1, r1, R, o) { return this.paint(this.mask().capsule(x0, y0, r0, x1, y1, r1), R, o); }
  /* isi warna rata, tanpa outline */
  F(pts, c) { return this.paint(this.mask().poly(pts), [c, c, c, c, c, c].map(hex), { outline: false, shade: false }); }
  /* gelapkan / terangkan area yang sudah tergambar */
  shadeArea(mask, k) {
    for (let j = mask.y0; j <= mask.y1; j++) for (let i = mask.x0; i <= mask.x1; i++) {
      const q = j * this.w + i; if (mask.m[q] && this.d[q]) this.d[q] = mulC(this.d[q], k);
    }
  }
  line(x0, y0, x1, y1, c, onlyOpaque = false) {
    c = hex(c);
    let a = this.ix(x0), b = this.iy(y0); const e = this.ix(x1), f = this.iy(y1);
    const dx = Math.abs(e - a), dy = -Math.abs(f - b), sx = a < e ? 1 : -1, sy = b < f ? 1 : -1;
    let err = dx + dy;
    for (let n = 0; n < 600; n++) {
      if (a >= 0 && b >= 0 && a < this.w && b < this.h && (!onlyOpaque || this.d[b * this.w + a])) this.d[b * this.w + a] = c;
      if (a === e && b === f) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; a += sx; }
      if (e2 <= dx) { err += dx; b += sy; }
    }
  }
  path(pts, c, only) { for (let i = 0; i + 1 < pts.length; i++) this.line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], c, only); }
  /* tempel potongan pixel-art dari teks */
  stamp(x, y, rows, pal, flip = false) {
    for (let j = 0; j < rows.length; j++) {
      const r = rows[j];
      for (let i = 0; i < r.length; i++) {
        const ch = r[flip ? r.length - 1 - i : i];
        if (ch !== '.' && ch !== ' ' && pal[ch] !== undefined) this.set(x + i, y + j, pal[ch]);
      }
    }
  }
  /* garis luar siluet supaya karakter menonjol di latar apa pun */
  rim(color = '#120a16') {
    const c = hex(color), W = this.w, H = this.h, s = this.d.slice();
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const k = j * W + i;
      if (s[k]) continue;
      if ((i > 0 && s[k - 1]) || (i < W - 1 && s[k + 1]) || (j > 0 && s[k - W]) || (j < H - 1 && s[k + W])) this.d[k] = c;
    }
    return this;
  }
  toCanvas() {
    const cv = mkCanvas(this.w, this.h), cx = cv.getContext('2d');
    const im = cx.createImageData(this.w, this.h);
    new Uint32Array(im.data.buffer).set(this.d);
    cx.putImageData(im, 0, 0);
    cv.ox = this.ox; cv.oy = this.oy; cv.glow = this.glow;
    return cv;
  }
}

/* ---------- huruf pixel 5x7 ---------- */
const FONT = {
  A: '0E11111F111111', B: '1E11111E11111E', C: '0E11101010110E', D: '1C12111111121C', E: '1F10101E10101F',
  F: '1F10101E101010', G: '0E11101713110F', H: '1111111F111111', I: '0E04040404040E', J: '0702020202120C',
  K: '11121418141211', L: '1010101010101F', M: '111B1515111111', N: '11111915131111', O: '0E11111111110E',
  P: '1E11111E101010', Q: '0E11111115120D', R: '1E11111E141211', S: '0F10100E01011E', T: '1F040404040404',
  U: '1111111111110E', V: '11111111110A04', W: '1111111515150A', X: '11110A040A1111', Y: '1111110A040404',
  Z: '1F01020408101F', 0: '0E11131519110E', 1: '040C040404040E', 2: '0E11010204081F', 3: '1F02040201110E',
  4: '02060A121F0202', 5: '1F101E0101110E', 6: '0608101E11110E', 7: '1F010204080808', 8: '0E11110E11110E',
  9: '0E11110F01020C', '!': '04040404040004', '?': '0E110102040004', '-': '0000001F000000', '+': '0004041F040400',
  ':': '000C0C000C0C00', '.': '00000000000C0C', ' ': '00000000000000', "'": '0C040800000000', ',': '000000000C0408',
  '%': '18190204081303', '/': '00010204081000', '★': '04041F0E0A1100', '♥': '000A1F1F0E0400',
  '&': '0C12140815120D'
};
const textW = (s, sc = 1) => s.length * 6 * sc - sc;
function drawText(ctx, s, x, y, color, sc = 1, outline = '#0b0612', align = 'left') {
  s = String(s).toUpperCase();
  const w = textW(s, sc);
  if (align === 'center') x -= w / 2; else if (align === 'right') x -= w;
  x = Math.round(x); y = Math.round(y);
  const each = (fn) => {
    for (let n = 0; n < s.length; n++) {
      const g = FONT[s[n]]; if (!g) continue;
      for (let r = 0; r < 7; r++) {
        const bits = parseInt(g.substr(r * 2, 2), 16);
        for (let c = 0; c < 5; c++) if (bits & (16 >> c)) fn(x + (n * 6 + c) * sc, y + r * sc);
      }
    }
  };
  if (outline) {
    ctx.fillStyle = outline;
    each((px, py) => ctx.fillRect(px - sc, py - sc, sc * 3, sc * 3));
  }
  ctx.fillStyle = color;
  each((px, py) => ctx.fillRect(px, py, sc, sc));
}
/* huruf mini 3x5 untuk tulisan di jaket */
const MINI = { G: '74557', E: '74647', N: '65555', S: '74717', O: '75557', L: '44447', W: '55775', ' ': '00000' };
function miniText(spr, s, x, y, c) {
  for (let n = 0; n < s.length; n++) {
    const g = MINI[s[n]]; if (!g) continue;
    for (let r = 0; r < 5; r++) for (let k = 0; k < 3; k++) if (+g[r] & (4 >> k)) spr.set(x + n * 4 + k, y + r, c);
  }
}

/* ===== 02-rig.js ===== */
/* ---------- palet bersama ---------- */
const SKIN = {
  tan:   R6('#3b1a14 #8a4631 #b4694a #d6906a #e9ae88 #f7cfad'),
  fair:  R6('#4a2420 #a45a4b #c68270 #e3a791 #f2c3ad #fddbc9'),
  java:  R6('#34160e #6c3628 #94503a #b87050 #cf8d68 #e6ac86'),
  brown: R6('#1b0b06 #3c1d12 #582d1d #764129 #935638 #b16f4a'),
  deep:  R6('#170905 #321710 #4b2518 #663621 #82482e #a2623f'),
  ghost: R6('#0c0e18 #2c3148 #47506a #68728f #8c97b2 #bac3da')
};
const M = {
  hair:    R6('#030206 #0a0810 #131019 #1e1a27 #332d41 #5d5372'),
  goatee:  R6('#050304 #0e0907 #17100c #211712 #31241c #4b382c'),
  leather: R6('#030205 #0b0911 #14111c #211d2b #3b354b #8c85a6'),
  pants:   R6('#030206 #0a0911 #12111b #1c1b27 #2e2c3e #686484'),
  purple:  R6('#0a0512 #170c26 #231236 #321a49 #482663 #65388a'),
  gold:    R6('#3a2204 #764908 #a96b0f #db981e #f6c53c #fff1a6'),
  silver:  R6('#1a1f2c #454d61 #6d788f #99a4bb #c6cedd #f4f7fc'),
  feather: R6('#030207 #09080f #100e1c #1a172e #2c2751 #504795'),
  denim:   R6('#0c132a #19254b #243565 #30467f #4059a0 #6682c4'),
  straw:   R6('#4a300c #86601c #b28a34 #d6ae54 #eaca78 #faE5a8'),
  bandana: R6('#0d2a09 #275a14 #3a7d1d #55a72a #79c844 #abe96c'),
  lime:    R6('#2b3a08 #567010 #7ea216 #a9d324 #c9ee4a #eaff90'),
  white:   R6('#4d5262 #959cae #bcc3d1 #dbe0e9 #eef1f6 #ffffff'),
  gunmetal:R6('#0b0c11 #232733 #383e4d #535c6e #7c869a #c0c8d8'),
  wood:    R6('#271206 #4c240d #6a3515 #8a4a1f #a9632f #ca884a'),
  belt:    R6('#1f0e07 #3d1e10 #592d17 #743d20 #92522b #b26e3e'),
  coat:    R6('#05070d #0f1320 #171d2d #212a40 #303b58 #4b5b82'),
  fur:     R6('#1b1511 #39302a #594a41 #7c6a5e #a7958a #dacfc2'),
  trousers:R6('#060709 #111218 #1a1c24 #252833 #353946 #525870'),
  red:     R6('#2c0306 #62090f #8a1017 #b31a20 #d32f30 #f05b4c'),
  navy:    R6('#04060e #0c1121 #121a31 #1c2646 #2a3660 #425388'),
  tie:     R6('#03040b #090e25 #10183a #1a2757 #283a72 #425aa0'),
  green:   R6('#06240d #0d461d #15602a #1e7d36 #2e9c47 #57c064'),
  leaf:    R6('#0b2909 #1a4b15 #2a691e #3f8a28 #5baa36 #92d052'),
  leafD:   R6('#061b06 #11340f #1b4916 #27601d #377b27 #4f9a36'),
  bark:    R6('#291609 #48280f #65401e #86592c #a8773e #c99a59'),
  barkTip: R6('#1e290a #384714 #52651d #6f8329 #8da239 #b1c154'),
  armor:   R6('#03050c #0c1120 #141c32 #1f2a47 #303f66 #5c73a8'),
  cyan:    R6('#042c3a #0a5a76 #1391b3 #25c6e6 #7aebff #e6ffff'),
  robe:    R6('#010104 #05040d #0a0917 #11102a #1d1a42 #353074'),
  wraith:  R6('#010103 #040309 #080711 #0e0c1c #1a172f #342e57'),
  steel:   R6('#111521 #2f3748 #475267 #667389 #8e9bb1 #c7d0df')
};

/* ---------- pose / kerangka ---------- */
const basePose = () => ({
  bob: 0, lean: 0, hx: 0, hy: 0, sway: 0, face: 'normal',
  lh: [-6, -47], rh: [6, -47], lk: [-9, -26], rk: [9, -26], lf: [-11, -4], rf: [11, -4],
  ls: [-14, -75], rs: [14, -75], le: [-19, -61], re: [19, -61], lw: [-20, -48], rw: [20, -48],
  lHand: 'relaxed', rHand: 'relaxed'
});
const JOINTS = ['lh', 'rh', 'lk', 'rk', 'lf', 'rf', 'ls', 'rs', 'le', 're', 'lw', 'rw'];
function blend(a, b, t) {
  const o = Object.assign({}, a, t < 0.5 ? {} : b);
  for (const k of ['bob', 'lean', 'hx', 'hy']) o[k] = lerp(a[k] || 0, b[k] ?? a[k] ?? 0, t);
  for (const k of JOINTS) { const q = b[k] || a[k]; o[k] = [lerp(a[k][0], q[0], t), lerp(a[k][1], q[1], t)]; }
  return o;
}
/* keys = [[waktu0..1, perubahan], ...] */
function keyed(base, keys, t) {
  let prevT = 0, prev = base;
  for (const [kt, ch] of keys) {
    const cur = Object.assign({}, base, ch);
    if (t <= kt) return blend(prev, cur, ease(clamp((t - prevT) / (kt - prevT || 1), 0, 1)));
    prev = cur; prevT = kt;
  }
  return prev;
}

const ANIM = {
  idle:   { frames: 8,  fps: 6,  loop: true },
  run:    { frames: 8,  fps: 14, loop: true },
  attack: { frames: 12, fps: 20 },
  cast:   { frames: 12, fps: 14 },
  aim:    { frames: 6,  fps: 12, loop: true },
  shoot:  { frames: 4,  fps: 16, loop: true },
  charge: { frames: 6,  fps: 12, loop: true },
  hurt:   { frames: 6,  fps: 12 },
  win:    { frames: 8,  fps: 7,  loop: true },
  ride:   { frames: 8,  fps: 12, loop: true },
  point:  { frames: 4,  fps: 8,  loop: true },
  ult:    { frames: 8,  fps: 9,  loop: true },
  fall:   { frames: 1,  fps: 1 }
};

function makePose(ch, anim, f) {
  const n = ANIM[anim].frames, t = f / n;
  const idle = basePose();
  if (ch.stance) ch.stance(idle);
  const P = Object.assign(basePose(), idle);
  P.anim = anim; P.f = f;
  const breathe = [0, 0, 1, 1, 1, 1, 0, 0][f % 8];
  if (anim === 'idle') {
    P.bob = breathe; P.sway = Math.sin(t * TAU);
    if (f === 6) P.face = 'blink';
    for (const k of ['le', 're', 'lw', 'rw']) P[k] = [P[k][0], P[k][1] + (breathe ? 0.4 : 0)];
  } else if (anim === 'run') {
    const s = Math.sin(t * TAU), c = Math.cos(t * TAU);
    Object.assign(P, {
      lean: 7, bob: -Math.abs(s) * 3 + 1, sway: s * 1.6,
      rf: [4 + 17 * c, -4 - Math.max(0, -s) * 12], rk: [8 + 11 * c, -26 - Math.max(0, -s) * 6],
      lf: [-4 - 17 * c, -4 - Math.max(0, s) * 12], lk: [0 - 9 * c, -26 - Math.max(0, s) * 6],
      le: [-14 + 9 * c, -63], lw: [-8 + 18 * c, -57 - Math.abs(c) * 4],
      re: [18 - 9 * c, -63], rw: [22 - 18 * c, -57 - Math.abs(c) * 4],
      lHand: 'fist', rHand: 'fist', face: 'serious'
    });
  } else if (anim === 'attack') {
    const wind = { lean: -4, bob: 1, re: [4, -64], rw: [-2, -70], rHand: 'fist', le: [-22, -64], lw: [-14, -58], lHand: 'fist', face: 'serious', rf: [14, -4], lf: [-13, -4], sway: -1.5 };
    const hit  = { lean: 8, bob: 2, rs: [15, -74], re: [29, -72], rw: [43, -72], rHand: 'fist', le: [-24, -66], lw: [-20, -54], lHand: 'fist', face: 'shout', rf: [20, -4], rk: [17, -26], lf: [-19, -4], lk: [-11, -25], sway: 2.5 };
    const keys = [[0.25, wind], [0.45, hit], [0.72, hit], [1, { face: 'normal' }]];
    if (ch.attackKeys) return Object.assign(keyed(P, ch.attackKeys, t), { anim, f });
    return Object.assign(keyed(P, keys, t), { anim, f });
  } else if (anim === 'cast') {
    const up = { bob: -1, le: [-25, -80], lw: [-24, -97], re: [25, -80], rw: [24, -97], lHand: 'open', rHand: 'open', face: 'shout', lf: [-15, -4], rf: [15, -4], lk: [-12, -26], rk: [12, -26], sway: 2 };
    const keys = ch.castKeys || [[0.35, up], [0.8, up], [1, { face: 'normal' }]];
    return Object.assign(keyed(P, keys, t), { anim, f });
  } else if (anim === 'aim' || anim === 'shoot' || anim === 'charge') {
    Object.assign(P, {
      lean: 2, rf: [18, -4], rk: [15, -26], lf: [-17, -4], lk: [-10, -26],
      re: [28, -72], rw: [41, -73], rHand: 'point', le: [-21, -63], lw: [-14, -56], lHand: 'fist', face: 'serious', sway: Math.sin(t * TAU)
    });
    if (anim === 'shoot') { const k = f % 2; P.rw = [41 - k * 4, -73 - k * 3]; P.re = [28 - k * 3, -71]; P.lean = 2 - k * 2; }
    if (anim === 'charge') { P.le = [-4, -64]; P.lw = [24, -68]; P.lHand = 'open'; P.bob = f % 2; }
    if (ch.aimPose) ch.aimPose(P, anim, f);
  } else if (anim === 'hurt') {
    const o = { lean: -9, bob: 3, hx: -2, le: [-26, -70], lw: [-30, -84], re: [22, -68], rw: [30, -80], lHand: 'open', rHand: 'open', face: 'hurt', rf: [16, -4], lf: [-17, -4], sway: -3 };
    return Object.assign(keyed(P, [[0.2, o], [0.6, o], [1, { face: 'normal' }]], t), { anim, f });
  } else if (anim === 'win') {
    P.bob = breathe; P.sway = Math.sin(t * TAU) * 1.5; P.face = 'smile';
    Object.assign(P, { re: [24, -78], rw: [22, -96], rHand: 'fist' });
    if (ch.winPose) ch.winPose(P, f);
  } else if (anim === 'ride') {
    const b = Math.round(Math.sin(t * TAU) * 1.5);
    Object.assign(P, {
      /* duduk menyamping: dua kaki menjuntai di sisi banteng yang terlihat */
      bob: b, lean: 5, lh: [-5, -47], rh: [6, -47], lk: [8, -37], rk: [16, -39], lf: [6, -20], rf: [15, -22],
      le: [-8, -61], lw: [10, -58], lHand: 'fist', re: [24, -82], rw: [26, -99], rHand: 'rock', face: 'shout', sway: -2 + Math.sin(t * TAU)
    });
  } else if (anim === 'ult') {
    P.bob = breathe - 2; P.sway = Math.sin(t * TAU) * 2.4; P.face = 'shout';
    Object.assign(P, { le: [-28, -70], lw: [-40, -80], re: [28, -70], rw: [40, -80], lHand: 'claw', rHand: 'claw', lf: [-16, -4], rf: [16, -4], lk: [-13, -26], rk: [13, -26] });
    if (ch.ultPose) ch.ultPose(P, f);
  } else if (anim === 'fall') {
    Object.assign(P, { face: 'hurt', le: [-24, -66], lw: [-28, -54], re: [24, -66], rw: [28, -54], lHand: 'open', rHand: 'open' });
  } else if (anim === 'point') {
    Object.assign(P, { bob: breathe, re: [29, -75], rw: [43, -79], rHand: 'point', face: 'shout', rf: [16, -4], lf: [-14, -4] });
    if (ch.pointPose) ch.pointPose(P, f);
  }
  return P;
}

/* titik tubuh atas mengikuti napas & condong badan */
const up = (P, x, y) => [x + P.lean * clamp((-y - 47) / 38, 0, 1.5), y + P.bob];
const upx = (P, pts) => pts.map(p => up(P, p[0], p[1]));
const headAt = P => { const h = up(P, 0, -93); return [h[0] + (P.hx || 0), h[1] + (P.hy || 0)]; };
/* sendi lengan ikut condong badan */
const armPts = (P, side) => {
  const s = up(P, ...P[side + 's']), e = up(P, ...P[side + 'e']), w = up(P, ...P[side + 'w']);
  return [s, e, w];
};

/* ---------- bagian tubuh umum ---------- */
function drawLeg(S, P, side, o) {
  const hip = [P[side + 'h'][0] + P.lean * 0.15, P[side + 'h'][1] + P.bob], knee = P[side + 'k'], foot = P[side + 'f'];
  const r = o.r || [6.2, 4.6, 3.4];
  if (o.thigh) S.C(hip[0], hip[1], r[0], knee[0], knee[1], r[1], o.thigh, { tex: o.tex, sw: 3 });
  if (o.shin) S.C(knee[0], knee[1], r[1], foot[0], foot[1] - 1, r[2], o.shin, { tex: o.shinTex, sw: 2 });
  if (o.shoe) drawShoe(S, foot, side === 'l' ? -1 : 1, o.shoe, o);
}
function drawShoe(S, foot, dir, R, o = {}) {
  const [x, y] = foot, d = dir, gy = y + 4;
  const pts = [[x - 4 * d, y - 3], [x + 2.5 * d, y - 3], [x + 4.5 * d, y], [x + 8 * d, y + 1.2], [x + 9 * d, gy], [x - 4.5 * d, gy]];
  S.P(pts, R, { sw: 2 });
  if (o.sole) S.P([[x - 4.5 * d, gy - 1.6], [x + 9 * d, gy - 1.6], [x + 9 * d, gy + .4], [x - 4.5 * d, gy + .4]], o.sole, { outline: false });
}
function drawArm(S, P, side, o) {
  const [s, e, w] = armPts(P, side), r = o.r || [5, 3.9, 2.8];
  const upper = o.upper, lower = o.lower || o.upper;
  S.C(s[0], s[1], r[0], e[0], e[1], r[1], upper, { tex: o.tex, sw: 2 });
  S.C(e[0], e[1], r[1], w[0], w[1], r[2], lower, { tex: o.lowerTex, sw: 2 });
  if (o.cuff) {
    const a = [lerp(e[0], w[0], .74), lerp(e[1], w[1], .74)];
    S.C(a[0], a[1], r[2] + .9, w[0], w[1], r[2] + .6, o.cuff, { sw: 1 });
  }
  if (!o.noHand) drawHand(S, w, e, P[side + 'Hand'], o.skin, o, side);
  return [s, e, w];
}
function drawHand(S, w, e, type, R, o = {}, side) {
  let dx = w[0] - e[0], dy = w[1] - e[1]; const L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L;
  const nx = -dy, ny = dx, at = (f, s) => [w[0] + dx * f + nx * s, w[1] + dy * f + ny * s];
  const cap = (a, ra, b, rb) => S.C(a[0], a[1], ra, b[0], b[1], rb, R, { sw: 1 });
  const nail = o.claw;
  const tipClaw = (a, b) => { if (nail !== undefined) { const t = [b[0] + (b[0] - a[0]) * .55, b[1] + (b[1] - a[1]) * .55]; S.line(b[0], b[1], t[0], t[1], nail); } };
  if (type === 'relaxed') {
    cap(at(1, 0), 2.9, at(5.4, 0), 2.1);
    const th = side === 'l' ? -1 : 1;
    cap(at(1.5, 2.2 * th), 1.3, at(4, 2.8 * th), 1.1);
    const a = at(3.4, -.5 * th), b = at(6.4, -.5 * th); S.line(a[0], a[1], b[0], b[1], R[1], true);
  } else if (type === 'fist') {
    const c = at(3, 0); S.E(c[0], c[1], 3.7, 3.6, R, { sw: 1 });
    for (const k of [-1.2, 1.2]) { const a = at(3.5, k), b = at(5.6, k); S.line(a[0], a[1], b[0], b[1], R[1], true); }
  } else if (type === 'open' || type === 'claw') {
    const c = at(2.6, 0); S.E(c[0], c[1], 3.2, 3.2, R, { sw: 1 });
    const len = type === 'claw' ? 9 : 7.4;
    [[-3.4, -4.6], [-1.2, -1.7], [1, 1.2], [3, 3.8]].forEach(([a0, a1], i) => {
      const a = at(3.4, a0 * .75), b = at(len - Math.abs(i - 1.5) * .9, a1); cap(a, 1.25, b, .95); tipClaw(a, b);
    });
    const a = at(1.4, 3), b = at(4.4, 5.6); cap(a, 1.5, b, 1); tipClaw(a, b);
  } else if (type === 'point') {
    const c = at(2.8, 0); S.E(c[0], c[1], 3.5, 3.4, R, { sw: 1 });
    cap(at(3.6, -1.4), 1.4, at(9.4, -1.6), 1.1);
    const a = at(3.4, 1), b = at(5.6, 1); S.line(a[0], a[1], b[0], b[1], R[1], true);
  } else if (type === 'rock') {
    const c = at(2.8, 0); S.E(c[0], c[1], 3.4, 3.5, R, { sw: 1 });
    cap(at(3.6, -2.4), 1.35, at(10, -3.4), 1.05);
    cap(at(3.6, 2.2), 1.25, at(9, 3.6), 1);
    cap(at(1.2, -3), 1.4, at(2.6, -6.4), 1);
    const a = at(3.2, -.2), b = at(5.8, -.2); S.line(a[0], a[1], b[0], b[1], R[1], true);
  } else if (type === 'gun') {
    const c = at(2.4, 0);
    drawRevolver(S, c, o.gunDir ?? (Math.abs(dx) > .5 ? [1, 0] : [dx, dy]));
    S.E(c[0], c[1], 3.4, 3.4, R, { sw: 1 });
    S.line(c[0] - 1, c[1] + 1, c[0] + 2, c[1] + 1, R[1], true);
  }
}
function drawRevolver(S, c, d) {
  const L = Math.hypot(d[0], d[1]) || 1, ux = d[0] / L, uy = d[1] / L, vx = -uy, vy = ux;
  const q = (f, s) => [c[0] + ux * f + vx * s, c[1] + uy * f + vy * s];
  const flip = ux < -0.2 ? -1 : 1, v = s => s * flip;
  S.P([q(-2, v(0)), q(1, v(0)), q(-1, v(6)), q(-4, v(5))], M.wood, { sw: 1 });
  S.P([q(-1, v(-4)), q(6, v(-4)), q(6, v(0.5)), q(-1, v(0.5))], M.gunmetal, { sw: 1 });
  S.P([q(5, v(-4)), q(14, v(-4)), q(14, v(-1.4)), q(5, v(-1.4))], M.gunmetal, { sw: 1 });
  S.line(...q(6.5, v(-3.5)), ...q(13, v(-3.5)), M.gunmetal[5]);
  S.line(...q(1, v(-2)), ...q(4, v(-2)), M.gunmetal[5]);
  S.set(...q(14, v(-5)), M.gunmetal[4]);
}

/* ---------- wajah ---------- */
const FACE_SHAPES = {
  oval:  [[-9.5, -5], [-8, -10], [-4, -12.5], [3, -12.5], [7.5, -10], [9.6, -5], [10, 1], [8.6, 6], [5.6, 10], [2.4, 12], [-1.4, 12], [-5, 10], [-8, 6], [-9.6, 1]],
  round: [[-10, -5], [-8.5, -10.5], [-4, -12.5], [4, -12.5], [8.5, -10.5], [10.6, -4], [11, 2], [9.6, 7], [6, 10.6], [2, 12], [-2, 12], [-6.5, 10.6], [-9.8, 7], [-11, 1]],
  square:[[-9.5, -6], [-8, -10.5], [-4, -12.5], [4, -12.5], [8, -10.5], [9.8, -6], [10, 2], [9, 7.5], [6, 11], [3, 12.2], [-2.5, 12.2], [-5.8, 11], [-8.8, 7.5], [-9.8, 2]],
  slim:  [[-8.8, -6], [-7.5, -10.5], [-3.5, -12.5], [3.5, -12.5], [7.5, -10.5], [9, -5], [8.8, 2], [7.4, 6.5], [4.6, 10.4], [2, 12.4], [-.8, 12.4], [-3.8, 10.4], [-7, 6], [-8.7, 1]],
  heart: [[-9, -5], [-7.6, -10], [-3.6, -12], [3.6, -12], [7.6, -10], [9.2, -4], [9, 2], [7.2, 6.8], [4, 10], [1.6, 11.4], [-.6, 11.4], [-3.4, 10], [-6.6, 6.8], [-8.8, 1]]
};
/* o: {shape, skin, eyes, brow, browC, brows, lids, nose, mouth, lip, beard, stubble, glasses, face} */
function drawFace(S, cx, cy, o) {
  const R = o.skin, x = Math.round(cx), y = Math.round(cy), state = o.face || 'normal';
  if (!o.noEars) {
    S.E(x - 9.6, y + 1.6, 2.4, 3.4, R, { sw: 1 });
    S.E(x + 10.2, y + 1.6, 2.1, 3.2, R, { sw: 1 });
    S.set(x - 10, y + 1, R[1]); S.set(x - 10, y + 2, R[1]);
  }
  const shape = FACE_SHAPES[o.shape || 'oval'].map(([px, py]) => [x + px, y + py]);
  S.paint(S.mask().poly(shape), R, { sw: 2, light: 2 });
  const tx = x + 1;   /* sedikit menoleh ke kanan (arah musuh) */
  const dark = o.lash ?? R[0];
  /* kilau dahi & pipi */
  S.tint(tx - 4, y - 8, R[5]); S.tint(tx - 3, y - 8, R[5]); S.tint(tx - 5, y - 7, R[4]);
  for (const [px, py] of [[-6, 2], [-5, 2], [-6, 3], [-5, 3]]) S.tint(tx + px, y + py, R[4]);
  /* alis */
  const bc = o.browC ?? M.hair[1];
  let tilt = o.browTilt ?? 0;
  if (state === 'serious' || state === 'shout') tilt = Math.max(tilt, 1);
  if (state === 'hurt') tilt = -1;
  const brow = (bx, dirIn) => {
    for (let i = 0; i < 5; i++) {
      const inner = dirIn > 0 ? i : 4 - i;
      const yy = y - 4 + (o.browY || 0) + (inner >= 3 ? tilt : 0) - (inner === 2 && o.browArch ? 1 : 0) + (inner <= 0 ? (o.browArch ? 0 : 0) : 0);
      S.set(bx + i, yy, bc);
      if (o.browThick && inner >= 1) S.set(bx + i, yy - 1, bc);
    }
  };
  brow(tx - 8, 1); brow(tx + 2, -1);
  /* mata */
  const eye = (ex, side) => {
    const ey = y - 1;
    if (state === 'blink' || o.eyes === 'closed') {
      for (let i = 0; i < 4; i++) { S.set(ex + i, ey + 1, dark); S.set(ex + i, ey, R[2]); }
      return;
    }
    if (state === 'hurt') {
      const s = side < 0 ? 1 : -1, mx = ex + (s > 0 ? 0 : 3);
      S.set(mx, ey - 0, dark); S.set(mx + s, ey + 1, dark); S.set(mx + 2 * s, ey + 1, dark); S.set(mx + s, ey + 2, dark); S.set(mx, ey + 2, dark);
      return;
    }
    if (o.glowEye) {
      for (let i = 0; i < 4; i++) { S.set(ex + i, ey, o.glowEye); S.set(ex + i, ey + 1, i === 0 || i === 3 ? mixC(hex(o.glowEye), hex(R[1]), .4) : '#ffffff'); }
      S.set(ex + 1, ey, '#ffffff');
      for (let i = 0; i < 4; i++) S.set(ex + i, ey - 1, dark);
      S.glow.push([ex + 2, ey + 1, 6, o.glowColor || o.glowEye]);
      return;
    }
    for (let i = 0; i < 4; i++) S.set(ex + i, ey - 0, dark);
    if (o.lids === 'half') {
      for (let i = 0; i < 4; i++) { S.set(ex + i, ey - 1, R[2]); }
      S.set(ex, ey + 1, '#cdbbb0'); S.set(ex + 1, ey + 1, '#150a06'); S.set(ex + 2, ey + 1, '#150a06'); S.set(ex + 3, ey + 1, '#cdbbb0');
    } else {
      const w = '#efe6df', p = o.iris || '#1c0d07';
      S.set(ex, ey + 1, w); S.set(ex + 1, ey + 1, p); S.set(ex + 2, ey + 1, p); S.set(ex + 3, ey + 1, w);
      S.set(ex + 1, ey + 1, '#3a2014'); S.set(ex + 2, ey + 1, p);
    }
    for (let i = 0; i < 3; i++) S.tint(ex + i + (side < 0 ? 0 : 1), ey + 2, R[2]);
    if (o.lash2) { S.set(side < 0 ? ex - 1 : ex + 4, ey - 1, dark); S.set(side < 0 ? ex - 1 : ex + 4, ey, dark); }
  };
  if (!o.glasses) { eye(tx - 7, -1); eye(tx + 2, 1); }
  /* hidung */
  const nw = o.noseW ?? 2;
  for (let j = 0; j <= 3; j++) S.set(tx + 1, y + j, R[2]);
  S.set(tx - 1, y + 1, R[4]); S.set(tx - 1, y + 2, R[4]); S.set(tx - 1, y + 3, R[5]);
  S.set(tx - nw, y + 4, R[2]); S.set(tx - nw + 1, y + 5, R[1]); S.set(tx + nw, y + 5, R[1]); S.set(tx + nw + 1, y + 4, R[2]);
  for (let i = -nw + 2; i < nw; i++) S.set(tx + i, y + 5, R[2]);
  S.set(tx - 1, y + 4, R[4]); S.set(tx, y + 4, R[4]);
  /* jenggot tipis */
  if (o.stubble) {
    for (let j = 5; j <= 12; j++) for (let i = -9; i <= 9; i++)
      if (hash(i, j, 7) < o.stubble && (j > 8 || Math.abs(i) > 5)) S.tint(x + i, y + j, mixC(R[1], hex('#0d0806'), .45));
  }
  /* mulut */
  const lip = hex(o.lip ?? mixC(R[2], hex('#8e3a35'), .55)), ink = hex(o.mouthInk ?? '#2a0d0a');
  let m = o.mouth || 'neutral';
  if (state === 'shout') m = 'open';
  if (state === 'hurt') m = 'hurt';
  if (state === 'smile') m = 'grin';
  const my = y + 8;
  if (m === 'neutral') {
    for (let i = -3; i <= 3; i++) S.set(tx + i, my, ink);
    for (let i = -2; i <= 2; i++) S.set(tx + i, my + 1, lip);
    S.set(tx - 1, my + 1, mixC(lip, R[5], .35));
  } else if (m === 'smile') {
    S.set(tx - 4, my - 1, ink); for (let i = -3; i <= 3; i++) S.set(tx + i, my, ink); S.set(tx + 4, my - 1, ink);
    for (let i = -2; i <= 2; i++) S.set(tx + i, my + 1, lip);
    S.set(tx - 5, my - 2, R[2]); S.set(tx + 5, my - 2, R[2]);
  } else if (m === 'lips') {
    const hiLip = mixC(lip, R[5], .45);
    S.set(tx - 4, my - 1, mixC(ink, R[2], .4)); S.set(tx + 4, my - 1, mixC(ink, R[2], .4));
    for (const i of [-2, -1, 1, 2]) S.set(tx + i, my - 1, lip);
    for (let i = -3; i <= 3; i++) S.set(tx + i, my, ink);
    for (let i = -2; i <= 2; i++) S.set(tx + i, my + 1, lip);
    S.set(tx - 1, my + 1, hiLip); S.set(tx, my + 1, hiLip);
  } else if (m === 'grin') {
    S.set(tx - 4, my - 1, ink); for (let i = -3; i <= 3; i++) { S.set(tx + i, my - 1, ink); S.set(tx + i, my, '#f6efe6'); }
    S.set(tx + 4, my - 1, ink); for (let i = -2; i <= 2; i++) { S.set(tx + i, my + 1, ink); S.set(tx + i, my + 2, lip); }
    S.set(tx - 3, my + 1, ink); S.set(tx + 3, my + 1, ink);
  } else if (m === 'smirk') {
    for (let i = -3; i <= 2; i++) S.set(tx + i, my, ink); S.set(tx + 3, my - 1, ink); S.set(tx + 4, my - 2, R[2]);
    for (let i = -2; i <= 1; i++) S.set(tx + i, my + 1, lip);
  } else if (m === 'open') {
    for (let i = -3; i <= 3; i++) { S.set(tx + i, my - 1, ink); S.set(tx + i, my + 2, ink); }
    for (let i = -3; i <= 3; i++) { S.set(tx + i, my, Math.abs(i) < 3 ? '#f2eadf' : ink); S.set(tx + i, my + 1, '#4a0f12'); }
    S.set(tx - 3, my + 1, ink); S.set(tx + 3, my + 1, ink); S.set(tx, my + 1, '#a8383a'); S.set(tx + 1, my + 1, '#a8383a');
    for (let i = -2; i <= 2; i++) S.set(tx + i, my + 3, lip);
    if (o.fangs) { S.set(tx - 2, my + 1, '#eef0ff'); S.set(tx + 2, my + 1, '#eef0ff'); }
  } else if (m === 'snarl') {
    for (let i = -4; i <= 4; i++) S.set(tx + i, my - 1 + (Math.abs(i) > 2 ? 1 : 0), ink);
    for (let i = -2; i <= 2; i++) { S.set(tx + i, my, '#1a0610'); S.set(tx + i, my + 1, ink); }
    S.set(tx - 2, my, '#f4f6ff'); S.set(tx + 2, my, '#f4f6ff'); S.set(tx - 2, my + 1, '#c9cfe6'); S.set(tx + 2, my + 1, '#c9cfe6');
    for (let i = -1; i <= 1; i++) S.set(tx + i, my + 2, lip);
  } else if (m === 'hurt') {
    for (let i = -3; i <= 3; i++) S.set(tx + i, my + ((i + 3) % 4 < 2 ? 0 : 1), ink);
  }
  return { x, y, tx };
}

/* ===== 03-parts.js ===== */
/* ---------- hiasan yang dipakai berulang ---------- */
const bez = (a, c, b, t) => [(1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0], (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1]];

/* pelepah sawit: tulang daun melengkung + anak daun meruncing */
function frond(S, a, c, b, R, len, o = {}) {
  const N = o.n || 9;
  for (let k = 0; k < N; k++) {
    const t = .1 + k * (.86 / N), p = bez(a, c, b, t), q = bez(a, c, b, Math.min(1, t + .05));
    const ang = Math.atan2(q[1] - p[1], q[0] - p[0]), L = len * (1 - .45 * t);
    for (const side of [-1, 1]) {
      const g = ang + side * (.95 - .4 * t);
      const e = [p[0] + Math.cos(g) * L, p[1] + Math.sin(g) * L + L * .12];
      const m = [lerp(p[0], e[0], .45), lerp(p[1], e[1], .45)];
      const nx = -Math.sin(g) * 1.35, ny = Math.cos(g) * 1.35;
      const col = (side > 0) !== !!o.alt ? R : (o.R2 || R);
      S.paint(S.mask().poly([p, [m[0] + nx, m[1] + ny], e, [m[0] - nx, m[1] - ny]]), col, { sw: 1, oc: col[1] });
    }
  }
  const pts = []; for (let i = 0; i <= 10; i++) pts.push(bez(a, c, b, i / 10 * .94));
  S.path(pts, o.rib || '#a9bd52');
}

/* tandan buah sawit */
const FRUIT = [
  { t: '#3a0c04', a: '#ffd36a', b: '#f4871f', c: '#a92e0e' },
  { t: '#2a0703', a: '#ffa845', b: '#d9501a', c: '#7e1d0b' },
  { t: '#150301', a: '#e8652c', b: '#a12710', c: '#520c06' }
];
function sawitBunch(S, cx, cy, rx, ry, seed = 1) {
  /* duri-duri tandan di sekeliling */
  for (let i = 0; i < 22; i++) {
    const a = i / 22 * TAU + hash(i, seed, 1) * .2, L = 1.6 + hash(i, seed, 2) * 1.8;
    S.line(cx + Math.cos(a) * (rx - .5), cy + Math.sin(a) * (ry - .5), cx + Math.cos(a) * (rx + L), cy + Math.sin(a) * (ry + L), i % 3 ? '#6b4a14' : '#8d6a1e');
  }
  S.E(cx, cy, rx + .3, ry + .3, R6('#170302 #2a0603 #3c0a05 #4a1007 #5c170a #6c200c'), { sw: 1 });
  let row = 0;
  for (let yy = -ry + 2.2; yy <= ry - .8; yy += 2.7, row++) {
    for (let xx = -rx + 1.8 + (row % 2) * 1.5; xx <= rx - 1; xx += 3) {
      if ((xx * xx) / (rx * rx) + (yy * yy) / (ry * ry) > .9) continue;
      const lit = (xx / rx + yy / ry), r = hash(row, Math.round(xx * 3), seed);
      const pal = FRUIT[lit < -.35 ? (r < .75 ? 0 : 1) : lit < .45 ? (r < .35 ? 0 : r < .8 ? 1 : 2) : (r < .3 ? 1 : 2)];
      const jx = hash(row, Math.round(xx), seed + 5) < .3 ? 1 : 0;
      S.stamp(Math.round(cx + xx) - 1 + jx - (jx ? 1 : 0), Math.round(cy + yy) - 2, r < .5 ? ['.t.', 'abb', 'abc', '.c.'] : ['.t', 'ab', 'bc', 'c.'], pal);
    }
  }
}

/* helaian bulu (gagak / siluman) */
function plume(S, x, y, ang, len, w, R) {
  const e = [x + Math.cos(ang) * len, y + Math.sin(ang) * len], nx = -Math.sin(ang) * w, ny = Math.cos(ang) * w;
  const m = [lerp(x, e[0], .5), lerp(y, e[1], .5)];
  S.paint(S.mask().poly([[x, y], [m[0] + nx, m[1] + ny], e, [m[0] - nx, m[1] - ny]]), R, { sw: 1 });
  S.line(lerp(x, e[0], .15), lerp(y, e[1], .15), lerp(x, e[0], .72), lerp(y, e[1], .72), R[4], true);
}
/* gumpalan bulu mantel musim dingin */
function furClump(S, x, y, r, ang, seed) {
  for (let i = 0; i < 7; i++) {
    const a = ang + (i - 3) * .42 + (hash(i, seed, 21) - .5) * .3, L = r * (1.45 + hash(seed, i, 22) * .55);
    plume(S, x + Math.cos(a) * r * .3, y + Math.sin(a) * r * .3, a, L, 1.7, M.fur);
  }
  S.C(x, y, r * .92, x + Math.cos(ang) * r * .8, y + Math.sin(ang) * r * .8, r * .6, M.fur, { sw: 2, oc: M.fur[2] });
  for (let i = 0; i < 8; i++) {
    const a = hash(i, seed, 3) * TAU, d = hash(seed, i, 5) * r * .85;
    const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d;
    S.tint(px, py, hash(i, seed, 9) < .55 ? '#efe7dc' : M.fur[2]);
    S.tint(px + 1, py + 1, hash(i, seed, 11) < .5 ? M.fur[4] : M.fur[1]);
  }
}
/* kuncir pilin */
function twist(S, a, b, r0, r1, R) {
  S.C(a[0], a[1], r0, b[0], b[1], r1, R, { sw: 1 });
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.floor(L / 2.2));
  const ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L;
  for (let i = 1; i < n; i++) {
    const x = a[0] + ux * i * L / n, y = a[1] + uy * i * L / n;
    S.tint(x - uy * .8, y + ux * .8, R[4]); S.tint(x + uy * .9, y - ux * .9, R[1]);
  }
}
const FISH = ['..aaaa..a', '.aeaaaaaa', 'abbbbbaaa', '..bbbb..b'];
const FISH_PAL = { a: '#e4f4fa', b: '#9cc3d2', e: '#14222e' };

/* ===== 04-chars-rare.js ===== */
const CHARS = {};

/* =============== 1. PARORO — penjaga sawit =============== */
CHARS.paroro = {
  stance(P) { Object.assign(P, { le: [-22, -61], lw: [-25, -48], re: [22, -61], rw: [25, -48] }); },
  /* tangan diangkat jauh ke samping supaya tidak tertutup tandan bahu */
  winPose(P) { Object.assign(P, { re: [36, -74], rw: [45, -96], rHand: 'open', le: [-24, -63], lw: [-27, -50] }); },
  castKeys: [
    [.35, { bob: -1, le: [-36, -76], lw: [-44, -97], re: [36, -76], rw: [44, -97], lHand: 'open', rHand: 'open', face: 'shout', lf: [-15, -4], rf: [15, -4], lk: [-12, -26], rk: [12, -26], sway: 2 }],
    [.8, { bob: -1, le: [-36, -76], lw: [-44, -97], re: [36, -76], rw: [44, -97], lHand: 'open', rHand: 'open', face: 'shout', lf: [-15, -4], rf: [15, -4], lk: [-12, -26], rk: [12, -26], sway: 2 }],
    [1, { face: 'normal' }]
  ],
  attackKeys: [
    [.28, { lean: -6, re: [8, -88], rw: [-6, -98], rHand: 'open', le: [-24, -66], lw: [-20, -55], face: 'serious', rf: [14, -4], lf: [-14, -4], sway: -2 }],
    [.46, { lean: 8, re: [30, -78], rw: [44, -74], rHand: 'open', le: [-22, -62], lw: [-27, -52], face: 'shout', rf: [20, -4], rk: [16, -26], lf: [-18, -4], sway: 2.5 }],
    [.74, { lean: 8, re: [30, -70], rw: [40, -60], rHand: 'open', face: 'smile', rf: [20, -4], rk: [16, -26], lf: [-18, -4], sway: 2 }],
    [1, { face: 'normal' }]
  ],
  draw(S, P) {
    const [hx, hy] = headAt(P), sw = P.sway || 0;
    const U = (x, y) => up(P, x, y);
    /* pelepah di belakang kepala & bahu */
    const back = [[-172, 47, 12], [-156, 52, 8], [-137, 50, 3], [-116, 44, 0], [-94, 42, 0], [-72, 45, 0], [-50, 50, 3], [-27, 52, 8], [-8, 47, 12], [158, 36, 6], [22, 36, 6]];
    back.forEach(([deg, len, droop], i) => {
      const a = deg * Math.PI / 180, wob = Math.sin((P.f || 0) / 8 * TAU + i) * 1.1 + sw * .6;
      const base = [hx + Math.cos(a) * 6, hy + 2 + Math.sin(a) * 5];
      const ctrl = [hx + Math.cos(a) * len * .62, hy + Math.sin(a) * len * .62 - 4];
      const tip = [hx + Math.cos(a) * len + wob, hy + Math.sin(a) * len * .86 + droop + Math.abs(wob) * .5];
      frond(S, base, ctrl, tip, i % 2 ? M.leafD : M.leaf, 11.5, { n: 10, rib: i % 2 ? '#6e8a30' : '#b4c85a' });
    });
    /* kaki: celana hijau + bot pelepah */
    for (const s of ['l', 'r']) {
      drawLeg(S, P, s, { thigh: M.green, r: [6.6, 5, 3.8], shin: M.green });
      const k = P[s + 'k'], f = P[s + 'f'];
      const mid = [lerp(k[0], f[0], .28), lerp(k[1], f[1], .28)];
      S.C(mid[0], mid[1], 5.6, f[0], f[1] - 1, 4.4, M.bark, { sw: 2 });
      for (let i = 1; i <= 3; i++) {
        const x = lerp(mid[0], f[0], i / 3.7), y = lerp(mid[1], f[1], i / 3.7);
        S.path([[x - 4, y - 1.5], [x, y + 1.5], [x + 4, y - 1.5]], M.bark[1], true);
        S.path([[x - 3, y - 2.6], [x, y + .2], [x + 3, y - 2.6]], M.bark[4], true);
      }
      drawShoe(S, f, s === 'l' ? -1 : 1, M.bark);
    }
    /* rompi batang sawit bersisik */
    const body = upx(P, [[-14, -80], [14, -80], [18, -68], [15, -55], [18, -44], [21, -32], [11, -29], [0, -32], [-11, -29], [-21, -32], [-18, -44], [-15, -55], [-18, -68]]);
    S.P(body, M.bark, { sw: 4 });
    let row = 0;
    for (let y = -70; y <= -33; y += 6.4, row++) {
      const half = y < -56 ? 14 : y < -46 ? 15 : 17.5;
      for (let x = -half + (row % 2 ? 3.6 : 0); x <= half + .5; x += 7.2) {
        const q = [[x - 4.6, y + 4.6], [x - 3, y - .6], [x, y - 5.6], [x + 3, y - .6], [x + 4.6, y + 4.6], [x, y + 2.4]];
        S.P(upx(P, q), M.bark, { sw: 2, oc: M.bark[0] });
        const tip = U(x, y - 4.4);
        S.tint(tip[0], tip[1] - 1, M.barkTip[4]); S.tint(tip[0], tip[1], M.barkTip[3]); S.tint(tip[0] - 1, tip[1] + 1, M.barkTip[3]);
        S.tint(tip[0], tip[1] + 1, M.barkTip[2]); S.tint(tip[0] + 1, tip[1] + 1, M.barkTip[2]);
      }
    }
    /* lengan kemeja hijau + daun pergelangan */
    for (const s of ['l', 'r']) {
      const [, e, w] = drawArm(S, P, s, { upper: M.green, r: [5.4, 4.4, 3.2], skin: SKIN.tan });
      const dir = Math.atan2(e[1] - w[1], e[0] - w[0]);
      const base = [lerp(e[0], w[0], .8), lerp(e[1], w[1], .8)];
      [-.75, -.25, .3, .8].forEach((o, i) => plume(S, base[0], base[1], dir + o, 11 + (i % 2) * 2.5, 2, i % 2 ? M.leaf : M.leafD));
      S.C(lerp(e[0], w[0], .76), lerp(e[1], w[1], .76), 3.9, lerp(e[0], w[0], .88), lerp(e[1], w[1], .88), 3.7, M.leaf, { sw: 1 });
    }
    /* pelepah bahu menjuntai */
    for (const d of [-1, 1]) {
      const a = U(d * 13, -78);
      frond(S, a, [a[0] + d * 17, a[1] - 5], [a[0] + d * 21 + sw, a[1] + 15], M.leaf, 9, { n: 7 });
    }
    /* pelepah dada */
    frond(S, U(1, -79), U(6, -66), U(5 + sw * .8, -50), M.leaf, 10.5, { n: 7, R2: M.leafD });
    /* tandan sawit di bahu */
    const bl = U(-14.5, -69), br = U(15, -70);
    sawitBunch(S, bl[0], bl[1], 9, 11, 3);
    sawitBunch(S, br[0], br[1], 9, 11, 8);
    /* leher & tudung hijau */
    S.C(...U(0, -86), 4.6, ...U(0, -79), 5, SKIN.tan);
    S.E(hx, hy - .5, 13.2, 14.6, M.green, { sw: 3 });
    const f = drawFace(S, hx, hy + .5, { shape: 'round', skin: SKIN.tan, mouth: 'smile', face: P.face, noEars: true, browArch: true, browC: '#2b1a12' });
    /* garis senyum & kerut mata */
    if (P.face !== 'hurt') {
      for (const [x, y] of [[-6, 5], [-6, 6], [-5, 7], [6, 5], [6, 6], [6, 7]]) S.tint(f.tx + x - (x > 0 ? 0 : 0), f.y + y, SKIN.tan[2]);
      S.tint(f.tx - 9, f.y + 1, SKIN.tan[2]); S.tint(f.tx + 7, f.y + 1, SKIN.tan[2]);
    }
    /* tepi tudung bawah dagu */
    S.path([[hx - 10, hy + 8], [hx - 6, hy + 12], [hx - 2, hy + 14], [hx + 3, hy + 14], [hx + 7, hy + 12], [hx + 11, hy + 8]], M.green[4], true);
    /* mahkota: daun lalu tandan di dahi */
    [[-2.55, 15], [-2.15, 18], [-1.72, 20], [-1.38, 20], [-.98, 18], [-.58, 15]].forEach(([a, L], i) =>
      frond(S, [hx + Math.cos(a) * 3, hy - 13], [hx + Math.cos(a) * L * .7, hy - 15 + Math.sin(a) * L * .7], [hx + Math.cos(a) * L * 1.15 + sw * .5, hy - 10 + Math.sin(a) * L * .9], i % 2 ? M.leaf : M.leafD, 6.5, { n: 6 }));
    sawitBunch(S, hx - 10.5, hy - 10, 5.4, 6, 11);
    sawitBunch(S, hx + 11.5, hy - 10, 5.4, 6, 12);
    sawitBunch(S, hx - 4.5, hy - 14.6, 5, 5.6, 13);
    sawitBunch(S, hx + 5, hy - 14.8, 5, 5.6, 14);
    sawitBunch(S, hx + .5, hy - 18, 4.6, 5.2, 15);
    [[-1, 'L'], [1, 'R']].forEach(([d]) => plume(S, hx + d * 2, hy - 11.5, Math.PI / 2 - d * 1.25, 9, 2.6, M.leaf));
    plume(S, hx + .5, hy - 11.5, Math.PI / 2, 5.5, 2.4, M.leaf);
  }
};

/* =============== 4. FUADGH — koboi =============== */
const gingham = (x, y, idx) => {
  const a = ((x + 200) >> 1) & 1, b = ((y + 400) >> 1) & 1;
  let c = a && b ? hex('#74ab6e') : (a || b) ? hex('#abd0a3') : hex('#e6f3de');
  if (idx <= 2) c = mulC(c, idx === 1 ? .6 : .76); else if (idx >= 4) c = mixC(c, hex('#ffffff'), .35);
  return c;
};
const denimTex = (x, y, idx, R) => (hash(x, y, 2) < .16 ? R[Math.max(1, idx - 1)] : hash(x, y, 4) < .07 ? R[Math.min(5, idx + 1)] : null);
CHARS.fuadgh = {
  stance(P) { Object.assign(P, { le: [-23, -62], lw: [-14, -52], lHand: 'fist', re: [22, -61], rw: [25, -50], rHand: 'gun', lf: [-13, -4], rf: [13, -4], lk: [-10, -26], rk: [10, -26] }); P.gunDir = [.45, .9]; },
  aimPose(P) { P.rHand = 'gun'; P.gunDir = [1, 0]; if (P.anim === 'charge') { P.lHand = 'gun'; P.lw = [30, -62]; P.le = [4, -61]; } },
  /* pistol diacungkan jauh ke samping-atas, menjauh dari kepala */
  winPose(P) { Object.assign(P, { rHand: 'gun', re: [34, -72], rw: [47, -84], le: [-23, -62], lw: [-14, -52] }); P.gunDir = [.74, -.67]; P.face = 'smile'; },
  draw(S, P) {
    const [hx, hy] = headAt(P), U = (x, y) => up(P, x, y), sk = SKIN.brown;
    const gunDir = P.gunDir || [1, 0];
    /* kaki: betis terbuka, kaus kaki pendek, sneaker hijau */
    for (const s of ['l', 'r']) {
      const k = P[s + 'k'], f = P[s + 'f'];
      S.C(k[0], k[1], 4.5, lerp(k[0], f[0], .42), lerp(k[1], f[1], .42), 4.8, sk, { sw: 2 });
      S.C(lerp(k[0], f[0], .4), lerp(k[1], f[1], .4), 4.8, f[0], f[1] - 3, 2.9, sk, { sw: 2 });
      const d = s === 'l' ? -1 : 1, [x, y] = f;
      S.C(x, y - 6.4, 3.4, x, y - 4, 3.6, M.white, { sw: 1 });
      S.P([[x - 4.4 * d, y - 6], [x + 2.6 * d, y - 6], [x + 4.4 * d, y - 1.4], [x + 8.6 * d, y], [x + 9.6 * d, y + 4], [x - 4.8 * d, y + 4]], M.lime, { sw: 2 });
      S.P([[x - 4.8 * d, y + 2.4], [x + 9.6 * d, y + 2.4], [x + 9.6 * d, y + 4.4], [x - 4.8 * d, y + 4.4]], M.white, { sw: 1 });
      for (let i = 0; i < 3; i++) S.line(x - 1 * d, y - 4.6 + i * 2, x + 3.4 * d, y - 3.6 + i * 1.7, '#f4fff0', true);
      S.line(x - 3.6 * d, y - 3, x - 3.6 * d, y + 1, M.lime[5], true);
    }
    /* celana monyet selutut */
    for (const s of ['l', 'r']) {
      const hip = [P[s + 'h'][0] + P.lean * .15, P[s + 'h'][1] + P.bob], k = P[s + 'k'];
      const end = [lerp(hip[0], k[0], 1.06), lerp(hip[1], k[1], 1.06)];
      S.C(hip[0], hip[1], 6.8, end[0], end[1], 5.8, M.denim, { sw: 3, tex: denimTex });
      const a = [lerp(hip[0], end[0], .9), lerp(hip[1], end[1], .9)];
      S.line(a[0] - 5, a[1], a[0] + 5, a[1], '#c79a45', true);
      S.line(hip[0] + (s === 'l' ? -3 : 3), hip[1], end[0] + (s === 'l' ? -3 : 3), end[1] - 3, '#8d733f', true);
    }
    /* kemeja kotak-kotak */
    S.P(upx(P, [[-15, -80], [15, -80], [16, -71], [12, -60], [11, -48], [-11, -48], [-12, -60], [-16, -71]]), M.white, { tex: gingham, sw: 3 });
    /* badan celana + bib */
    S.P(upx(P, [[-11.5, -53], [11.5, -53], [12.5, -45], [10, -39], [2, -39], [0, -42], [-2, -39], [-10, -39], [-12.5, -45]]), M.denim, { tex: denimTex, sw: 3 });
    S.P(upx(P, [[-8.6, -70], [8.6, -70], [10, -60], [11.4, -51], [-11.4, -51], [-10, -60]]), M.denim, { tex: denimTex, sw: 3 });
    for (const d of [-1, 1]) {
      S.C(...U(d * 7.4, -69), 1.7, ...U(d * 10.6, -80), 1.9, M.denim, { sw: 1 });
      const b = U(d * 7.4, -68);
      S.E(b[0], b[1], 1.6, 1.6, M.gold, { sw: 1 });
    }
    for (let x = -7; x <= 7; x += 2) { S.set(...U(x, -68.4), '#d9a441'); S.set(...U(x, -51.6), '#b88c3d'); }
    S.path(upx(P, [[-5.6, -65.6], [5.6, -65.6], [5.6, -58], [0, -56], [-5.6, -58], [-5.6, -65.6]]), M.denim[1], true);
    const fp = U(-4.5, -64);
    S.stamp(Math.round(fp[0]), Math.round(fp[1]), FISH, FISH_PAL);
    const kp = [lerp(P.lh[0], P.lk[0], .62), lerp(P.lh[1], P.lk[1], .62) + P.bob * .4];
    S.stamp(Math.round(kp[0] - 4), Math.round(kp[1] - 2), FISH, FISH_PAL);
    /* sabuk peluru + sarung pistol */
    S.P(upx(P, [[-12.4, -52], [12.6, -48.4], [12.6, -43.6], [-12.4, -47.2]]), M.belt, { sw: 1 });
    for (let x = -10; x <= 9; x += 3) { const q = U(x, -49.8 + (x + 10) * .15); S.set(q[0], q[1], M.gold[5]); S.set(q[0], q[1] + 1, M.gold[3]); }
    S.P(upx(P, [[-17, -49], [-10, -49], [-10.6, -35], [-15, -33], [-17.4, -38]]), M.belt, { sw: 2 });
    S.P(upx(P, [[-15.6, -53.6], [-11.4, -54.4], [-10.6, -49], [-14, -48.6]]), M.wood, { sw: 1 });
    S.path(upx(P, [[-16, -45], [-11.5, -45]]), M.gold[3], true);
    /* leher */
    S.C(...U(0, -87), 4.8, ...U(0, -79), 5.6, sk);
    /* lengan: kekar, lengan kemeja pendek */
    for (const side of ['l', 'r']) {
      const [s, e, w] = armPts(P, side);
      S.C(s[0], s[1], 5.4, e[0], e[1], 4.1, sk, { sw: 2 });
      S.C(e[0], e[1], 4.1, w[0], w[1], 2.8, sk, { sw: 2 });
      const m = [lerp(s[0], e[0], .62), lerp(s[1], e[1], .62)];
      S.C(s[0], s[1], 6.1, m[0], m[1], 5.1, M.white, { tex: gingham, sw: 2 });
      if (side === 'l') {
        const a = [lerp(e[0], w[0], .82), lerp(e[1], w[1], .82)];
        S.E(a[0], a[1], 3.3, 3.3, M.belt, { sw: 1 }); S.E(a[0], a[1], 1.9, 1.9, M.silver, { sw: 1 });
      }
      drawHand(S, w, e, P[side + 'Hand'], sk, { gunDir }, side);
    }
    /* sapu tangan leher */
    S.P(upx(P, [[-9.5, -84.5], [9.5, -84.5], [8, -79], [1.5, -70.6], [-1.5, -71.4], [-8, -79]]), M.bandana, { sw: 2 });
    S.path(upx(P, [[-8, -81.5], [-2, -78], [1, -73]]), M.bandana[2], true);
    S.path(upx(P, [[7, -81], [3, -77.5]]), M.bandana[4], true);
    for (let i = 0; i < 9; i++) { const q = U(-6 + hash(i, 1, 4) * 12, -82 + hash(i, 2, 4) * 8); S.tint(q[0], q[1], M.bandana[5]); }
    const kn = U(7.6, -81.6);
    plume(S, kn[0], kn[1], 1.15 + (P.sway || 0) * .08, 9, 2.4, M.bandana); plume(S, kn[0], kn[1], .5 + (P.sway || 0) * .08, 8, 2.2, M.bandana);
    S.E(kn[0], kn[1], 2.4, 2.3, M.bandana, { sw: 1 });
    /* kepala */
    const f = drawFace(S, hx, hy, { shape: 'square', skin: sk, glasses: true, mouth: 'smirk', face: P.face, stubble: .22, noseW: 3, lip: '#8a4638', mouthInk: '#200806' });
    /* kumis & janggut */
    for (let i = -4; i <= 4; i++) if (i) S.tint(f.tx + i, f.y + 6, M.goatee[2]);
    S.P([[f.tx - 3.4, f.y + 10], [f.tx + 3.4, f.y + 10], [f.tx + 2, f.y + 12.8], [f.tx - 2, f.y + 12.8]], M.goatee, { sw: 1, outline: false });
    /* kacamata hitam */
    const lens = (cx) => {
      S.P([[cx - 3.6, f.y - 3], [cx + 3.8, f.y - 3], [cx + 3.8, f.y + .4], [cx + 1.8, f.y + 2.4], [cx - 1.8, f.y + 2.4], [cx - 3.6, f.y + .4]], R6('#c89a34 #050407 #0b090f #15121c #2c2838 #8f8aa6'), { sw: 1, oc: M.gold[3] });
      S.line(cx - 2, f.y - 1, cx + .4, f.y - 2.4, '#d9d6f0', true); S.set(cx - 2.6, f.y, '#9b96b8');
    };
    lens(f.tx - 5); lens(f.tx + 4.6);
    S.line(f.tx - 1, f.y - 2, f.tx + 1, f.y - 2, M.gold[4]);
    S.line(f.tx - 9, f.y - 2, f.x - 10.5, f.y - .6, M.gold[3]); S.line(f.tx + 8.6, f.y - 2, f.x + 11, f.y - .6, M.gold[3]);
    if (P.face === 'hurt') { S.line(f.tx - 7, f.y - 3, f.tx - 3, f.y + 2, '#ffffff'); }
    /* rambut pendek di pelipis */
    for (const [x, y] of [[-10, -5], [-9, -6], [-10, -4], [-10, -3], [10, -5], [9, -6], [10, -4], [10, -3]]) S.tint(f.x + x, f.y + y, M.goatee[1]);
    /* topi jerami */
    const straw = (x, y, idx, R) => ((x + y * 2) % 4 === 0 && hash(x, y, 8) < .8 ? R[Math.max(1, idx - 1)] : (x - y * 2) % 5 === 0 ? R[Math.min(5, idx + 1)] : null);
    const hb = hy - .5;
    S.P([[hx - 21, hb - 12.4], [hx - 17, hb - 9.4], [hx - 8, hb - 7.4], [hx + 2, hb - 7], [hx + 12, hb - 8.2], [hx + 19, hb - 10.4], [hx + 22.4, hb - 14], [hx + 15, hb - 14.4], [hx + 8, hb - 13], [hx - 8, hb - 13], [hx - 15, hb - 15]], M.straw, { tex: straw, sw: 2 });
    S.P([[hx - 9.6, hb - 11], [hx - 9, hb - 19], [hx - 5.6, hb - 23.4], [hx - 1, hb - 21.4], [hx + 1.6, hb - 21.4], [hx + 6, hb - 23.4], [hx + 9.4, hb - 19], [hx + 10.4, hb - 11], [hx, hb - 9.4]], M.straw, { tex: straw, sw: 3 });
    S.P([[hx - 9.8, hb - 15], [hx + 10.4, hb - 15], [hx + 10.6, hb - 10.8], [hx, hb - 9.6], [hx - 9.8, hb - 10.8]], M.white, { tex: gingham, sw: 1 });
    S.stamp(Math.round(hx - 2.5), Math.round(hb - 19.6), ['..g..', '..G..', 'gGhGg', '.GgG.', '.g.g.'], { g: '#a86e10', G: '#f6c53c', h: '#fff6c0' });
    S.path([[hx - 1, hb - 21.4], [hx + 1.6, hb - 21.4]], M.straw[1], true);
  }
};

/* =============== 6. PUANK — penunggang banteng =============== */
CHARS.puank = {
  stance(P) { Object.assign(P, { le: [-23, -62], lw: [-17.5, -76], lHand: 'rock', re: [20, -61], rw: [21, -48], lf: [-9, -4], rf: [10, -4], lk: [-8, -26], rk: [8, -26], ls: [-12.5, -75], rs: [12.5, -75] }); },
  winPose(P) { Object.assign(P, { re: [23, -80], rw: [20, -98], rHand: 'rock' }); },
  draw(S, P) {
    const [hx, hy] = headAt(P), U = (x, y) => up(P, x, y), sk = SKIN.fair, sw = P.sway || 0;
    /* rambut belakang + sanggul */
    S.E(hx - 10.4, hy - 4.4, 6.6, 7, M.hair, { sw: 2 });
    S.path([[hx - 14.6, hy - 6.6], [hx - 11, hy - 9], [hx - 7, hy - 8]], M.hair[4], true);
    S.path([[hx - 15, hy - 2], [hx - 12.4, hy - 4.6], [hx - 9, hy - 4]], M.hair[1], true);
    S.P([[hx - 12.4, hy - 6], [hx - 6, hy - 13.6], [hx + 5, hy - 13.6], [hx + 12.4, hy - 6], [hx + 12.8, hy + 5], [hx + 9, hy + 10], [hx - 9, hy + 10], [hx - 12.8, hy + 5]], M.hair, { sw: 3 });
    /* kaki: celana hitam + bot berhak */
    for (const s of ['l', 'r']) {
      drawLeg(S, P, s, { thigh: M.trousers, shin: M.trousers, r: [5.8, 4.2, 3] });
      const f = P[s + 'f'], d = s === 'l' ? -1 : 1, [x, y] = f;
      S.P([[x - 3.4 * d, y - 4.6], [x + 2.6 * d, y - 4.6], [x + 4 * d, y - 1], [x + 7.8 * d, y + 1.4], [x + 8 * d, y + 3], [x + 1.6 * d, y + 3], [x - 1 * d, y + 1.6], [x - 1.6 * d, y + 4], [x - 3.8 * d, y + 4]], M.leather, { sw: 1 });
      S.line(x - 3.4 * d, y - 3.6, x + 2.8 * d, y - 3.6, M.red[4], true);
      S.line(x + 3 * d, y, x + 6 * d, y + 1.4, M.leather[5], true);
      const k = P[s + 'k'];
      S.line(k[0] + 1, k[1] - 14, f[0] + 1, f[1] - 6, M.trousers[4], true);
    }
    S.P(upx(P, [[-10, -53], [10, -53], [11.6, -44], [2, -41], [0, -43], [-2, -41], [-11.6, -44]]), M.trousers, { sw: 2 });
    /* blazer merah */
    S.P(upx(P, [[-12.8, -79], [-6, -81], [6, -81], [12.8, -79], [13.4, -71], [9.6, -61], [9.6, -55], [13.4, -45], [8, -43.6], [0, -45.6], [-8, -43.6], [-13.4, -45], [-9.6, -55], [-9.6, -61], [-13.4, -71]]), M.red, { sw: 3 });
    /* kaus dalam putih */
    S.P(upx(P, [[-4.6, -81.4], [4.6, -81.4], [1.4, -69.4], [-.6, -69]]), M.white, { sw: 2 });
    for (const d of [-1, 1]) {
      S.P(upx(P, [[d * 4, -85], [d * 8.4, -82.4], [d * 6.4, -76], [d * 1.4, -68.6], [d * 3.6, -77.4]]), M.red, { sw: 1 });
      S.path(upx(P, [[d * 4.6, -84], [d * 7.4, -82], [d * 5.6, -76.6]]), M.red[4], true);
    }
    S.path(upx(P, [[0, -68.6], [.4, -45.8]]), M.red[1], true);
    S.path(upx(P, [[1.4, -68], [1.8, -46.4]]), M.red[4], true);
    for (const y of [-63, -57, -51]) { const q = U(2.6, y); S.set(q[0], q[1], M.gold[5]); S.set(q[0] + 1, q[1], M.gold[3]); S.set(q[0], q[1] + 1, M.gold[2]); }
    for (const d of [-1, 1]) S.path(upx(P, [[d * 5, -57], [d * 9.4, -58.6]]), M.red[1], true);
    /* leher */
    S.C(...U(0, -86.6), 3.4, ...U(0, -80.4), 3.8, sk);
    S.tint(...U(-1, -83), sk[2]); S.tint(...U(0, -83), sk[2]); S.tint(...U(1, -83), sk[2]);
    /* lengan */
    for (const s of ['l', 'r']) drawArm(S, P, s, { upper: M.red, r: [4.9, 3.7, 2.7], cuff: M.red, skin: sk });
    /* wajah */
    const f = drawFace(S, hx, hy, { shape: 'heart', skin: sk, mouth: P.face === 'normal' || P.face === 'blink' || !P.face ? 'lips' : 'smile', lash2: true, browArch: true, browY: -1, browC: '#2c181c', lip: '#c94450', mouthInk: '#862030', face: P.face, noseW: 2 });
    for (const [x, y] of [[-7, 4], [-6, 4], [6, 4]]) S.tint(f.tx + x, f.y + y, mixC(sk[3], hex('#f07a80'), .45));
    /* rambut depan: belah samping, disisir ke belakang */
    S.P([[hx - 11.6, hy + 1], [hx - 12.6, hy - 6], [hx - 9, hy - 12.6], [hx - 2, hy - 15.2], [hx + 6, hy - 14.4], [hx + 11, hy - 10], [hx + 12.4, hy - 3], [hx + 11, hy + 2], [hx + 9.6, hy - 4], [hx + 7, hy - 8], [hx + 4.4, hy - 9.4], [hx + 3, hy - 11], [hx + 1, hy - 8.6], [hx - 3, hy - 7], [hx - 7, hy - 5], [hx - 9.4, hy - 2]], M.hair, { sw: 2 });
    S.path([[hx + 3, hy - 14], [hx + 3.4, hy - 11]], '#6a5a74', true);
    S.path([[hx + 2, hy - 13.4], [hx - 3, hy - 12.4], [hx - 8, hy - 8.6], [hx - 10.6, hy - 4]], M.hair[5], true);
    S.path([[hx + 1, hy - 11.4], [hx - 4, hy - 9.4], [hx - 8.4, hy - 5.4]], M.hair[4], true);
    S.path([[hx + 4.6, hy - 13], [hx + 8.6, hy - 10.4], [hx + 10.8, hy - 5]], M.hair[4], true);
    /* helai tipis menjuntai + anting */
    S.path([[hx - 10.4, hy - 2], [hx - 11.4 + sw * .4, hy + 5], [hx - 10 + sw * .6, hy + 10]], M.hair[3]);
    S.path([[hx + 10.6, hy - 3], [hx + 11.6 + sw * .3, hy + 4]], M.hair[3]);
    S.E(hx - 10.2, hy + 5.8, 1.3, 1.5, M.gold, { sw: 1 }); S.E(hx + 11, hy + 5.8, 1.2, 1.4, M.gold, { sw: 1 });
  }
};

/* ===== 05-chars-ultra.js ===== */
/* =============== 2. AMBASUPER — armor kilat (desain asli) =============== */
const PLATE = R6('#04060e #182040 #25305a #354479 #50649f #9db4ee');
const BRAID = R6('#030202 #0b0807 #150f0c #231a15 #3a2b21 #6a5040');
CHARS.ambasuper = {
  stance(P) { Object.assign(P, { le: [-23, -62], lw: [-24, -49], lHand: 'fist', re: [23, -62], rw: [26, -50], rHand: 'fist', lf: [-13, -4], rf: [13, -4], lk: [-10, -26], rk: [10, -26] }); },
  /* menang: telunjuk diacungkan ke langit, jauh dari kepala */
  winPose(P) { Object.assign(P, { re: [32, -76], rw: [41, -94], rHand: 'point', le: [-23, -62], lw: [-14, -52] }); },
  aimPose(P) { if (P.anim !== 'charge') P.rHand = 'open'; },
  draw(S, P) {
    const [hx, hy] = headAt(P), U = (x, y) => up(P, x, y), sk = SKIN.brown, sw = P.sway || 0;
    const ph = (P.f || 0) / (ANIM[P.anim || 'idle'].frames) * TAU, fast = P.anim === 'run';
    /* syal energi berkibar */
    for (let r = 0; r < 2; r++) {
      const A = [], B = [];
      for (let i = 0; i <= 10; i++) {
        const t = i / 10, p = U(-7 - t * (fast ? 56 : 44 - r * 7), -83 + r * 7 + t * (fast ? r * 4 : r ? 20 : -5) + Math.sin(t * 5.6 - ph - r * 1.7) * 4.6 * t);
        const w = 5.4 * (1 - t) + .9;
        A.push([p[0], p[1] - w]); B.unshift([p[0], p[1] + w]);
        if (i === 8) S.glow.push([p[0], p[1], 7, '#35d8ff']);
      }
      S.P(A.concat(B), r ? R6('#032532 #064258 #0a647f #12889e #22b0cc #7eeaff') : M.cyan, { sw: 2 });
    }
    /* kaki */
    for (const s of ['l', 'r']) {
      const d = s === 'l' ? -1 : 1, k = P[s + 'k'], f = P[s + 'f'], hip = [P[s + 'h'][0] + P.lean * .15, P[s + 'h'][1] + P.bob];
      S.C(hip[0], hip[1], 6.3, k[0], k[1], 4.6, M.armor, { sw: 3 });
      const a = [lerp(hip[0], k[0], .22), lerp(hip[1], k[1], .22)], b = [lerp(hip[0], k[0], .78), lerp(hip[1], k[1], .78)];
      S.P([[a[0] - 3.4 + d, a[1]], [a[0] + 3.4 + d, a[1] + 1], [b[0] + 2.6 + d, b[1]], [b[0] + d * .6, b[1] + 2.6], [b[0] - 2.6 + d, b[1]]], PLATE, { sw: 2 });
      S.line(a[0] + d * 3.8, a[1] + 1.4, b[0] + d * 3, b[1], M.silver[4], true);
      const m = [lerp(k[0], f[0], .1), lerp(k[1], f[1], .1)];
      S.C(m[0], m[1], 4.4, lerp(k[0], f[0], .55), lerp(k[1], f[1], .55), 5.2, PLATE, { sw: 2 });
      S.C(lerp(k[0], f[0], .55), lerp(k[1], f[1], .55), 5.2, f[0], f[1] - 1.5, 3.8, PLATE, { sw: 2 });
      S.line(lerp(k[0], f[0], .25) + d, lerp(k[1], f[1], .25), f[0] + d, f[1] - 5, M.silver[4], true);
      S.line(lerp(k[0], f[0], .25) + d * 2, lerp(k[1], f[1], .25) + 1, f[0] + d * 2, f[1] - 5, M.silver[2], true);
      S.E(k[0], k[1] - .6, 4.2, 4.8, PLATE, { sw: 2 });
      S.E(k[0], k[1] - .6, 2, 2.4, M.cyan, { sw: 1 });
      S.set(k[0] - 1, k[1] - 2, M.cyan[5]);
      drawShoe(S, f, d, PLATE);
      S.line(f[0] - 4 * d, f[1] + 2.6, f[0] + 8 * d, f[1] + 2.6, M.silver[3], true);
      S.set(f[0] - 3 * d, f[1] - 1, M.cyan[4]); S.set(f[0] - 3 * d, f[1], M.cyan[3]);
      S.glow.push([f[0] - 3 * d, f[1], 5, '#35d8ff']);
    }
    S.P(upx(P, [[-11, -52], [11, -52], [11.6, -45], [3, -41], [0, -43], [-3, -41], [-11.6, -45]]), M.armor, { sw: 2 });
    /* badan */
    S.P(upx(P, [[-13, -80], [13, -80], [14.4, -70], [11, -60], [10, -49], [-10, -49], [-11, -60], [-14.4, -70]]), M.armor, { sw: 3 });
    for (const [y, w] of [[-61, 7.6], [-56.6, 7], [-52.4, 6.6]]) {
      S.P(upx(P, [[-w, y], [-.6, y + .6], [-.6, y + 3.4], [-w + 1.4, y + 3]]), PLATE, { sw: 1 });
      S.P(upx(P, [[.6, y + .6], [w, y], [w - 1.4, y + 3], [.6, y + 3.4]]), PLATE, { sw: 1 });
    }
    S.P(upx(P, [[-13.8, -80], [-4, -78.4], [0, -74.4], [4, -78.4], [13.8, -80], [13, -69], [6, -63], [0, -65], [-6, -63], [-13, -69]]), PLATE, { sw: 3 });
    S.path(upx(P, [[-12.4, -69], [-6, -64.4], [0, -66.4], [6, -64.4], [12.4, -69]]), M.silver[4], true);
    S.path(upx(P, [[-12.4, -78], [-5, -76.6], [-3, -74]]), M.silver[3], true);
    S.path(upx(P, [[12.4, -78], [5, -76.6], [3, -74]]), M.silver[3], true);
    const c = U(.5, -70.6);
    const hexP = r => [0, 1, 2, 3, 4, 5].map(i => [c[0] + Math.cos(i / 6 * TAU - Math.PI / 2) * r, c[1] + Math.sin(i / 6 * TAU - Math.PI / 2) * r]);
    S.P(hexP(5.2), M.silver, { sw: 1 });
    S.P(hexP(3.6), M.cyan, { sw: 1 });
    S.stamp(Math.round(c[0] - 1.5), Math.round(c[1] - 1.5), ['.w.', 'wwc', '.c.'], { w: '#ffffff', c: '#b9f6ff' });
    S.glow.push([c[0], c[1], 11 + (P.anim === 'charge' ? 8 : 0), '#4fe8ff']);
    /* sabuk tipis + kantong */
    S.P(upx(P, [[-10.6, -50.4], [10.6, -50.4], [10.8, -47.6], [-10.8, -47.6]]), M.silver, { sw: 1 });
    for (const d of [-1, 1]) S.P(upx(P, [[d * 6, -49], [d * 11.4, -49.4], [d * 11.4, -43.6], [d * 6.4, -43]]), M.leather, { sw: 1 });
    /* leher & kerah */
    S.C(...U(0, -87), 4.4, ...U(0, -80), 5, sk);
    S.P(upx(P, [[-8.4, -84.6], [-3.4, -80.4], [0, -79.4], [3.4, -80.4], [8.4, -84.6], [9.4, -79], [0, -75.4], [-9.4, -79]]), PLATE, { sw: 2 });
    S.path(upx(P, [[-8, -84], [-3.2, -80], [0, -79], [3.2, -80], [8, -84]]), M.silver[4], true);
    /* lengan + sarung laser */
    for (const side of ['l', 'r']) {
      const [s, e, w] = armPts(P, side);
      S.C(s[0], s[1], 4.9, e[0], e[1], 3.7, M.armor, { sw: 2 });
      S.C(e[0], e[1], 3.9, lerp(e[0], w[0], .45), lerp(e[1], w[1], .45), 4.8, PLATE, { sw: 2 });
      S.C(lerp(e[0], w[0], .45), lerp(e[1], w[1], .45), 4.8, w[0], w[1], 3.3, PLATE, { sw: 2 });
      for (const t of [.24, .86]) {
        const a = [lerp(e[0], w[0], t), lerp(e[1], w[1], t)], L = Math.hypot(w[0] - e[0], w[1] - e[1]) || 1, nx = -(w[1] - e[1]) / L, ny = (w[0] - e[0]) / L;
        S.line(a[0] - nx * 4, a[1] - ny * 4, a[0] + nx * 4, a[1] + ny * 4, M.silver[4], true);
      }
      S.E(e[0], e[1], 2.6, 2.6, M.silver, { sw: 1 });
      if (side === 'r') {
        const a = [lerp(e[0], w[0], .58), lerp(e[1], w[1], .58)];
        S.E(a[0], a[1], 2.5, 2.5, M.cyan, { sw: 1 }); S.set(a[0] - 1, a[1] - 1, '#ffffff');
        S.glow.push([a[0], a[1], 7, '#4fe8ff']);
      }
      drawHand(S, w, e, P[side + 'Hand'], M.leather, {}, side);
    }
    /* pelindung bahu berlapis */
    for (const d of [-1, 1]) {
      const [x, y] = U(...(d < 0 ? P.ls : P.rs));
      S.P([[x - 7, y + 5.4], [x - 6.4, y], [x + 6.4, y], [x + 7, y + 5.4], [x, y + 3.4]], M.armor, { sw: 2 });
      S.P([[x - 8, y + 1.6], [x - 6, y - 4.6], [x, y - 6.6], [x + 6, y - 4.6], [x + 8, y + 1.6], [x, y - .4]], PLATE, { sw: 2 });
      S.path([[x - 7.6, y + 1], [x, y - 1], [x + 7.6, y + 1]], M.silver[4], true);
      S.line(x - 3, y - 4, x + 3, y - 4, M.cyan[4], true);
    }
    /* kepala */
    const hc = [hx, hy];
    for (const [a, b] of [[[-8, -5], [-13.6, 7]], [[-9.4, -7], [-15.4, 1]], [[-7, -4], [-10.4, 10]]])
      twist(S, [hc[0] + a[0], hc[1] + a[1]], [hc[0] + b[0] + sw * .5, hc[1] + b[1]], 2, 1.4, BRAID);
    const f = drawFace(S, hx, hy, { shape: 'oval', skin: sk, mouth: 'neutral', face: P.face, stubble: .1, browTilt: 1, noseW: 3, lip: '#82432f', mouthInk: '#1f0705' });
    for (let i = -4; i <= 4; i++) if (i) S.tint(f.tx + i, f.y + 7, BRAID[2]);
    S.tint(f.tx - 5, f.y + 8, BRAID[2]); S.tint(f.tx + 5, f.y + 8, BRAID[2]);
    S.P([[f.tx - 3, f.y + 10.2], [f.tx + 3, f.y + 10.2], [f.tx + 1.8, f.y + 13], [f.tx - 1.8, f.y + 13]], BRAID, { sw: 1, outline: false });
    S.P([[hx - 10, hy - 4], [hx - 9.4, hy - 11], [hx - 4, hy - 14], [hx + 4, hy - 14], [hx + 9.6, hy - 11], [hx + 10.4, hy - 4], [hx + 8, hy - 8.4], [hx + 3, hy - 9.6], [hx, hy - 8.6], [hx - 4, hy - 9.6], [hx - 8, hy - 7.6]], BRAID, { sw: 2 });
    for (const [a, b] of [[[-8, -8.6], [-6.4, -15.4]], [[-4.6, -10], [-2, -17]], [[0, -9.6], [2.4, -17.4]], [[4.4, -10], [6.6, -16]], [[8, -8.6], [10.4, -13]]])
      twist(S, [hx + a[0], hy + a[1]], [hx + b[0], hy + b[1]], 2.2, 2, BRAID);
    S.E(hx - 2.4, hy - 18.2, 6.2, 4.6, BRAID, { sw: 2 });
    twist(S, [hx - 7, hy - 18], [hx + 2, hy - 19.8], 1.8, 1.6, BRAID);
    twist(S, [hx - 5, hy - 15.8], [hx + 3, hy - 17], 1.6, 1.4, BRAID);
    twist(S, [hx - 7.6, hy - 18], [hx - 14 + sw * .6, hy - 14.6], 2, 1.2, BRAID);
    S.line(hx - 6.4, hy - 15.6, hx + 1.6, hy - 15.2, M.silver[4], true);
    twist(S, [hx + 9.4, hy - 7], [hx + 12.4 + sw * .3, hy + 3], 1.6, 1.1, BRAID);
    /* alat dengar + antena */
    S.E(hx - 10.4, hy + 1.6, 2.4, 3, M.gunmetal, { sw: 1 });
    S.set(hx - 11, hy + 1, M.cyan[4]); S.set(hx - 10, hy + 1, M.cyan[4]); S.set(hx - 11, hy + 2, M.cyan[3]);
    S.line(hx - 11.4, hy - 1, hx - 15, hy - 8, M.gunmetal[4]);
    S.set(hx - 15, hy - 9, M.cyan[4]); S.glow.push([hx - 15, hy - 8, 4, '#4fe8ff']);
  }
};

/* =============== 5. JAKAWY — penguasa salju =============== */
const COAT_D = R6('#030509 #090c15 #0f1421 #171e2f #222b42 #36445f');
CHARS.jakawy = {
  stance(P) { Object.assign(P, { le: [-20.6, -61], lw: [-22, -47], re: [20.6, -61], rw: [22, -47], lf: [-9, -4], rf: [10, -4], lk: [-8, -26], rk: [9, -26], ls: [-13.4, -75], rs: [13.4, -75] }); },
  winPose(P) { Object.assign(P, { re: [31, -70], rw: [38, -90], rHand: 'open', face: 'smile' }); },
  draw(S, P) {
    const [hx, hy] = headAt(P), U = (x, y) => up(P, x, y), sk = SKIN.java, sw = P.sway || 0;
    /* ekor mantel */
    S.P(upx(P, [[-14, -70], [14, -70], [18, -46], [22 + sw * 1.4, -20], [13, -23], [7, -19], [0, -26], [-7, -19], [-13, -23], [-22 + sw * 1.4, -20], [-18, -46]]), COAT_D, { sw: 4 });
    /* kaki */
    for (const s of ['l', 'r']) {
      drawLeg(S, P, s, { thigh: M.trousers, shin: M.trousers, r: [5.9, 4.4, 3.4] });
      const f = P[s + 'f'], k = P[s + 'k'], d = s === 'l' ? -1 : 1;
      S.line(k[0] + 1, k[1] - 12, f[0] + 1, f[1] - 5, M.trousers[4], true);
      drawShoe(S, f, d, M.leather);
      S.line(f[0] + 3 * d, f[1], f[0] + 6.4 * d, f[1] + 1.4, M.leather[5], true);
      S.set(f[0] + 5 * d, f[1], '#eaf6ff'); S.set(f[0] + 6 * d, f[1], '#eaf6ff'); S.set(f[0] + 7 * d, f[1] + 1, '#c8e2f6');
    }
    S.P(upx(P, [[-10.4, -53], [10.4, -53], [11, -44], [2, -41], [0, -43], [-2, -41], [-11, -44]]), M.trousers, { sw: 2 });
    /* kemeja putih */
    S.P(upx(P, [[-7.6, -81], [7.6, -81], [6, -49], [-6, -49]]), M.white, { sw: 2 });
    for (const y of [-72, -66, -60, -54]) { const q = U(.6, y); S.set(q[0], q[1], '#8e97ab'); }
    S.path(upx(P, [[0, -76], [0, -50]]), M.white[2], true);
    for (const d of [-1, 1]) S.P(upx(P, [[d * 1, -80], [d * 6.4, -84.4], [d * 6.8, -77.4], [d * 4, -75.4]]), M.white, { sw: 1 });
    /* panel mantel */
    for (const d of [-1, 1]) {
      S.P(upx(P, [[d * 15, -79], [d * 6.4, -80.6], [d * 3.2, -66], [d * 4.6, -49], [d * 7, -29], [d * 19, -27.4], [d * 13.6, -47], [d * 12, -59], [d * 16.4, -71]]), M.coat, { sw: 3 });
      S.P(upx(P, [[d * 6.4, -80.6], [d * 11, -75], [d * 8, -72.6], [d * 9.4, -70], [d * 3.2, -61]]), M.coat, { sw: 1 });
      S.path(upx(P, [[d * 6.8, -79], [d * 10, -75], [d * 7, -72.8], [d * 8.4, -70], [d * 3.8, -63]]), M.coat[5], true);
      S.path(upx(P, [[d * 9.6, -44], [d * 14.6, -45]]), M.coat[0], true);
    }
    for (const y of [-58, -52, -40]) { const q = U(7.4, y); S.set(q[0], q[1], M.silver[5]); S.set(q[0] + 1, q[1], M.silver[3]); S.set(q[0], q[1] + 1, M.silver[2]); }
    S.P(upx(P, [[-12.4, -52.4], [-4.4, -52], [-4.4, -48.4], [-12.6, -48.8]]), M.belt, { sw: 1 });
    S.P(upx(P, [[4.4, -52], [12.4, -52.4], [12.6, -48.8], [4.4, -48.4]]), M.belt, { sw: 1 });
    S.P(upx(P, [[-6, -52.6], [-3.4, -52.4], [-3.4, -47.8], [-6, -48]]), M.silver, { sw: 1 });
    /* leher */
    S.C(...U(0, -87), 4, ...U(0, -80.6), 4.4, sk);
    S.tint(...U(-1, -83), sk[2]); S.tint(...U(0, -83), sk[2]); S.tint(...U(1, -83), sk[2]); S.tint(...U(2, -83), sk[2]);
    /* lengan + manset bulu */
    for (const s of ['l', 'r']) {
      const [, e, w] = drawArm(S, P, s, { upper: M.coat, r: [5.8, 4.5, 3.4], skin: sk });
      const L = Math.hypot(w[0] - e[0], w[1] - e[1]) || 1, ux = (w[0] - e[0]) / L, uy = (w[1] - e[1]) / L;
      const c = [w[0] - ux * 2.4, w[1] - uy * 2.4];
      S.C(c[0] + uy * 2.6, c[1] - ux * 2.6, 2.4, c[0] - uy * 2.6, c[1] + ux * 2.6, 2.4, M.fur, { sw: 1 });
      for (let i = -3; i <= 3; i += 2) S.tint(c[0] + uy * i, c[1] - ux * i, '#efe7dc');
    }
    /* mantel bulu tebal di bahu */
    const arc = [[-19, -70, 2.3], [-17, -74.6, 2.1], [-12.6, -78.4, 1.9], [19, -70, .8], [17, -74.6, 1], [12.6, -78.4, 1.2]];
    arc.forEach(([x, y, a], i) => furClump(S, ...U(x, y), 4.8, a, i + 1));
    [[-13.6, -73, 2], [-9, -76.6, 1.9], [13.6, -73, 1.1], [9, -76.6, 1.2]].forEach(([x, y, a], i) => furClump(S, ...U(x, y), 3.8, a, i + 20));
    /* kepala */
    const f = drawFace(S, hx, hy, { shape: 'slim', skin: sk, mouth: 'neutral', face: P.face, lids: P.face === 'normal' || !P.face ? 'half' : null, browArch: true, browC: '#1b100c', noseW: 2, lip: '#95584a', mouthInk: '#34130e' });
    for (const [x, y] of [[-6, 6], [-6, 7], [-5, 8], [6, 6], [6, 7], [5, 8], [-6, 2], [-5, 3]]) S.tint(f.tx + x, f.y + y, sk[2]);
    S.tint(f.tx - 3, f.y - 7, sk[2]); S.tint(f.tx - 2, f.y - 7, sk[2]); S.tint(f.tx, f.y - 7, sk[2]); S.tint(f.tx + 1, f.y - 7, sk[2]);
    /* rambut rapi belah samping */
    S.P([[hx - 10, hy + 1], [hx - 11, hy - 6], [hx - 9.4, hy - 12], [hx - 4, hy - 15.4], [hx + 3, hy - 15.6], [hx + 9, hy - 13], [hx + 11, hy - 7], [hx + 10.4, hy + 1], [hx + 8.8, hy - 4], [hx + 7.6, hy - 8.4], [hx + 4, hy - 9.4], [hx - 1, hy - 9], [hx - 5, hy - 8.2], [hx - 7.6, hy - 6.4], [hx - 8.6, hy - 2]], M.hair, { sw: 2 });
    S.path([[hx - 3, hy - 14.6], [hx - 4.4, hy - 9.4]], mixC(hex(M.hair[5]), sk[2], .35), true);
    for (const pts of [[[-2, -14], [3, -13], [8, -10]], [[-2, -12], [3, -11.4], [7.4, -8.8]], [[-6, -13.4], [-9, -10], [-9.6, -5]]])
      S.path(pts.map(([x, y]) => [hx + x, hy + y]), M.hair[5], true);
    S.path([[hx - 1, hy - 10.4], [hx + 4, hy - 10.6]], M.hair[4], true);
  }
};

/* =============== 7. GENG SOLLOW — ketua & anggota =============== */
function drawGangster(S, P, o = {}) {
  const [hx, hy] = headAt(P), U = (x, y) => up(P, x, y), sk = o.skin || SKIN.java;
  for (const s of ['l', 'r']) {
    drawLeg(S, P, s, { thigh: M.trousers, shin: M.trousers, r: [6, 4.5, 3.4] });
    const f = P[s + 'f'], k = P[s + 'k'], d = s === 'l' ? -1 : 1;
    S.line(k[0] + d, k[1] - 12, f[0] + d, f[1] - 5, M.trousers[4], true);
    drawShoe(S, f, d, M.leather);
    S.line(f[0] + 3 * d, f[1], f[0] + 6.4 * d, f[1] + 1.4, M.leather[5], true);
  }
  S.P(upx(P, [[-11, -53], [11, -53], [11.6, -44], [2, -41], [0, -43], [-2, -41], [-11.6, -44]]), M.trousers, { sw: 2 });
  const torso = [[-15, -79.4], [-6, -81.6], [6, -81.6], [15, -79.4], [15.6, -70], [12.4, -60], [12, -49], [-12, -49], [-12.4, -60], [-15.6, -70]];
  if (!o.back) {
    S.P(upx(P, torso), M.navy, { sw: 3 });
    S.P(upx(P, [[-6.4, -81.6], [6.4, -81.6], [3.4, -49.4], [-3.4, -49.4]]), M.white, { sw: 2 });
    S.P(upx(P, [[-1.9, -80], [2, -80], [1.1, -77], [3, -62], [.2, -57.4], [-2.6, -62], [-.9, -77]]), M.tie, { sw: 1 });
    S.path(upx(P, [[-.2, -75], [-1.4, -63]]), M.tie[5], true);
    for (const d of [-1, 1]) {
      S.P(upx(P, [[d * 1, -80.4], [d * 5.6, -85], [d * 7, -78.6], [d * 3.6, -76]]), M.white, { sw: 1 });
      S.P(upx(P, [[d * 5.4, -83.4], [d * 11, -80], [d * 6.6, -70], [d * 4.4, -72.6]]), M.navy, { sw: 1 });
      for (let y = -69; y <= -50; y += 2) { const q = U(d * (4.8 - (y + 69) * .05), y); S.tint(q[0], q[1], M.silver[3]); }
    }
    const e = U(-11.4, -69);
    S.stamp(Math.round(e[0]), Math.round(e[1]), ['kkkkkkkkk', 'krrrkrrrk', 'krkkkrkkk', 'krkrkrrrk', 'krkrkkkrk', 'krrrkrrrk', 'kkkkkkkkk'], { k: '#2b0508', r: '#ff4a42' });
    S.line(...U(7, -66), ...U(11.4, -66.6), M.navy[1], true);
  } else {
    S.P(upx(P, torso), M.navy, { sw: 3 });
    S.path(upx(P, [[-12, -76.6], [12, -76.6]]), M.navy[1], true);
    const a = U(-7.5, -73.6), b = U(-11.5, -65.6);
    miniText(S, 'GENG', Math.round(a[0]) + 1, Math.round(a[1]) + 1, '#45080b'); miniText(S, 'GENG', Math.round(a[0]), Math.round(a[1]), '#ff4038');
    miniText(S, 'SOLLOW', Math.round(b[0]) + 1, Math.round(b[1]) + 1, '#45080b'); miniText(S, 'SOLLOW', Math.round(b[0]), Math.round(b[1]), '#ff4038');
  }
  /* pinggang jaket bergaris */
  S.P(upx(P, [[-12.4, -52], [-3.8, -52], [-3.8, -47.4], [-12.4, -47.4]]), M.navy, { sw: 1 });
  S.P(upx(P, [[3.8, -52], [12.4, -52], [12.4, -47.4], [3.8, -47.4]]), M.navy, { sw: 1 });
  if (o.back) S.P(upx(P, [[-12.4, -52], [12.4, -52], [12.4, -47.4], [-12.4, -47.4]]), M.navy, { sw: 1 });
  for (let x = -11; x <= 11; x += 2) if (o.back || Math.abs(x) > 4) S.line(...U(x, -51), ...U(x, -48.4), M.navy[1], true);
  S.C(...U(0, -87), 4.4, ...U(0, -80.8), 5, sk);
  for (const side of ['l', 'r']) {
    const [s, e, w] = drawArm(S, P, side, { upper: M.navy, r: [5.6, 4.4, 3.3], cuff: M.tie, skin: sk });
    for (const t of [.5, .66]) {
      const c = [lerp(s[0], e[0], t), lerp(s[1], e[1], t)], L = Math.hypot(e[0] - s[0], e[1] - s[1]) || 1, nx = -(e[1] - s[1]) / L, ny = (e[0] - s[0]) / L;
      S.line(c[0] - nx * 4.6, c[1] - ny * 4.6, c[0] + nx * 4.6, c[1] + ny * 4.6, t < .6 ? '#e33a36' : '#8f1519', true);
    }
  }
  const hairR = o.hairR || M.hair;
  if (o.back) {
    S.E(hx - 9.6, hy + 1.6, 2.2, 3.2, sk, { sw: 1 }); S.E(hx + 9.6, hy + 1.6, 2.2, 3.2, sk, { sw: 1 });
    S.P([[hx - 9.6, hy + 2], [hx - 10.4, hy - 6], [hx - 6, hy - 12.8], [hx, hy - 14.2], [hx + 6, hy - 12.8], [hx + 10.4, hy - 6], [hx + 9.6, hy + 2], [hx + 6.4, hy + 8], [hx, hy + 9.6], [hx - 6.4, hy + 8]], hairR, { sw: 3 });
    for (const x of [-5, -1, 3]) S.path([[hx + x, hy - 12], [hx + x + 2.4, hy - 4], [hx + x + 1.4, hy + 5]], hairR[4], true);
    return;
  }
  const f = drawFace(S, hx, hy, { shape: o.shape || 'square', skin: sk, mouth: o.mouth || 'neutral', face: P.face, browThick: o.thick !== false, browTilt: o.tilt ?? 1, noseW: 2, stubble: o.stubble || 0, glasses: o.shades, lip: '#8e4e42', mouthInk: '#300f0b' });
  if (o.glasses) {
    for (const cx of [f.tx - 5, f.tx + 4]) {
      for (let i = -3; i <= 2; i++) { S.set(cx + i, f.y - 3, '#10121c'); S.set(cx + i, f.y + 2, '#10121c'); }
      for (let j = -2; j <= 1; j++) { S.set(cx - 4, f.y + j, '#10121c'); S.set(cx + 3, f.y + j, '#10121c'); }
      S.set(cx - 2, f.y - 2, '#cfe4ff');
    }
    S.line(f.tx - 1, f.y - 1, f.tx, f.y - 1, '#10121c');
  }
  if (o.shades) {
    S.P([[f.tx - 9, f.y - 2.6], [f.tx + 8.6, f.y - 2.6], [f.tx + 7.6, f.y + 1.6], [f.tx + 2, f.y + 1.6], [f.tx - .2, f.y - 1], [f.tx - 2.4, f.y + 1.6], [f.tx - 8, f.y + 1.6]], R6('#05050a #07070c #0c0c14 #151520 #2a2a3c #8a8aa8'), { sw: 1 });
    S.line(f.tx - 7, f.y, f.tx - 5, f.y - 2, '#d8dcff', true);
  }
  if (o.mustache) for (let i = -4; i <= 4; i++) if (i) S.tint(f.tx + i, f.y + 6, hairR[2]);
  const style = o.hair || 'neat';
  if (style === 'buzz') {
    for (let j = -15; j <= -7; j++) for (let i = -10; i <= 10; i++) if (S.get(hx + i, hy + j) && hash(i, j, 12) < .78) S.tint(hx + i, hy + j, hairR[j < -10 ? 2 : 1]);
  } else {
    const top = style === 'tall' ? -18 : style === 'slick' ? -15 : -15.4;
    S.P([[hx - 10, hy], [hx - 10.8, hy - 7], [hx - 8.4, hy - 12.6], [hx - 3, hy + top], [hx + 5, hy + top + .6], [hx + 9.4, hy - 12], [hx + 11, hy - 6], [hx + 10.2, hy], [hx + 8.8, hy - 5], [hx + 7, hy - 8.6], [hx + 2, hy - (style === 'side' ? 7.2 : 9.4)], [hx - 3, hy - 9.4], [hx - 7.4, hy - 7.6], [hx - 8.8, hy - 3]], hairR, { sw: 2 });
    for (const d of [0, 2.4]) S.path([[hx - 7 + d, hy - 11 - d * .4], [hx - 1 + d, hy + top + 2 + d * .5], [hx + 6 + d * .6, hy - 12.4 + d]], hairR[5 - (d ? 1 : 0)], true);
  }
}
const GANG_VARIANTS = {
  geng_a: { skin: SKIN.tan, hair: 'side', glasses: true, tilt: 0 },
  geng_b: { skin: SKIN.brown, hair: 'buzz', stubble: .25, mouth: 'smirk' },
  geng_c: { skin: SKIN.java, hair: 'tall', shades: true, mouth: 'smirk' },
  geng_d: { skin: SKIN.fair, hair: 'slick', mustache: true },
  geng_back: { skin: SKIN.java, hair: 'neat', back: true },
  geng_back2: { skin: SKIN.tan, hair: 'neat', back: true }
};
CHARS.geng = {
  stance(P) { Object.assign(P, { le: [-23, -62], lw: [-24, -49], lHand: 'fist', re: [23, -62], rw: [24, -49], rHand: 'fist', lf: [-14, -4], rf: [14, -4], lk: [-11, -26], rk: [11, -26] }); },
  draw(S, P) { drawGangster(S, P, { shape: 'square', hair: 'neat', mouth: 'neutral' }); }
};
const BUDDIES = {};
for (const k in GANG_VARIANTS) BUDDIES[k] = { stance: CHARS.geng.stance, draw(S, P) { drawGangster(S, P, GANG_VARIANTS[k]); } };

/* ===== 06-chars-legend.js ===== */
/* =============== 3. RUSH-D — villain legend =============== */
const LINING = R6('#17020a #34061a #500a25 #6e1032 #931a46 #c52f62');
const COATB = R6('#020103 #07060b #0d0b13 #15121d #26202f #50476a');
const leatherShine = (S, a, b, off = -1.6, c = M.leather[5]) => {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L;
  const k = nx < 0 ? 1 : -1;
  S.line(lerp(a[0], b[0], .2) + nx * k * -off, lerp(a[1], b[1], .2) + ny * k * -off, lerp(a[0], b[0], .62) + nx * k * -off, lerp(a[1], b[1], .62) + ny * k * -off, c, true);
};
CHARS.rushd = {
  stance(P) { Object.assign(P, { le: [-23, -61], lw: [-24, -48], lHand: 'relaxed', re: [25, -61], rw: [31, -57], rHand: 'claw', lf: [-14, -4], rf: [14, -4], lk: [-10.6, -26], rk: [10.6, -26], ls: [-14.4, -75], rs: [14.4, -75] }); },
  castKeys: [[.35, { bob: 0, le: [-28, -70], lw: [-38, -82], re: [28, -70], rw: [38, -82], lHand: 'claw', rHand: 'claw', face: 'shout', lf: [-16, -4], rf: [16, -4], lk: [-13, -26], rk: [13, -26], sway: 3 }], [.82, { le: [-28, -70], lw: [-39, -83], re: [28, -70], rw: [39, -83], lHand: 'claw', rHand: 'claw', face: 'shout', lf: [-16, -4], rf: [16, -4], lk: [-13, -26], rk: [13, -26], sway: -3 }], [1, { face: 'normal' }]],
  ultPose(P) { Object.assign(P, { face: 'smirk', re: [30, -72], rw: [45, -75], rHand: 'point', le: [-24, -62], lw: [-30, -52], lHand: 'claw' }); },
  /* menang: kedua tangan dibentangkan lebar */
  winPose(P) { Object.assign(P, { face: 'smirk', re: [33, -70], rw: [47, -83], rHand: 'claw', le: [-33, -70], lw: [-47, -83], lHand: 'claw' }); },
  draw(S, P) {
    const [hx, hy] = headAt(P), U = (x, y) => up(P, x, y), sk = SKIN.brown, sw = P.sway || 0;
    const power = P.anim === 'cast' || P.anim === 'ult' || P.anim === 'win';
    const fl = power ? 7 : 0;
    /* jubah panjang robek-robek */
    S.P(upx(P, [[-16, -76], [16, -76], [21, -52], [27 + sw + fl, -28], [32 + sw * 1.6 + fl, -6], [25 + fl * .6, -13], [22 + sw, -3], [17, -14], [11, -8], [8, -22], [0, -28], [-8, -22], [-11, -8], [-17, -14], [-22 + sw, -3], [-25 - fl * .6, -13], [-32 + sw * 1.6 - fl, -6], [-27 + sw - fl, -28], [-21, -52]]), COATB, { sw: 4 });
    for (const d of [-1, 1]) {
      S.P(upx(P, [[d * 8, -50], [d * 17, -46], [d * (20 + fl * .5) + sw, -16], [d * 14, -20], [d * 11, -14], [d * 9, -28]]), LINING, { sw: 3 });
      S.path(upx(P, [[d * 20, -54], [d * (26 + fl) + sw, -28], [d * (30 + fl) + sw * 1.5, -9]]), M.leather[4], true);
    }
    /* kaki: celana kulit + sepatu bot bergesper */
    for (const s of ['l', 'r']) {
      const d = s === 'l' ? -1 : 1, k = P[s + 'k'], f = P[s + 'f'], hip = [P[s + 'h'][0] + P.lean * .15, P[s + 'h'][1] + P.bob];
      S.C(hip[0], hip[1], 6.3, k[0], k[1], 4.7, M.pants, { sw: 3 });
      S.C(k[0], k[1], 4.7, f[0], f[1] - 2, 3.5, M.pants, { sw: 2 });
      leatherShine(S, hip, k, 2.2, M.pants[5]); leatherShine(S, k, f, 1.8, M.pants[4]);
      S.line(k[0] - 3, k[1] - 1, k[0] + 1, k[1] + 1, M.pants[5], true);
      const m = [lerp(k[0], f[0], .48), lerp(k[1], f[1], .48)];
      S.C(m[0], m[1], 4.9, f[0], f[1] - 1.5, 4.2, M.leather, { sw: 2 });
      S.line(m[0] - 5, m[1] - 3.4, m[0] + 5, m[1] - 3.4, M.leather[4], true);
      for (const t of [.16, .62]) {
        const y = lerp(m[1], f[1] - 2, t), x = lerp(m[0], f[0], t);
        S.line(x - 4.6, y, x + 4.6, y, M.silver[2], true);
        S.set(x + d * 1.6, y, M.silver[5]); S.set(x + d * 2.6, y, M.silver[4]); S.set(x + d * 1.6, y - 1, M.silver[4]);
      }
      drawShoe(S, f, d, M.leather);
      S.line(f[0] - 4 * d, f[1] + 3, f[0] + 8.6 * d, f[1] + 3, M.silver[1], true);
      S.line(f[0] + 3 * d, f[1] - .4, f[0] + 6.6 * d, f[1] + 1, M.leather[5], true);
    }
    S.P(upx(P, [[-11, -54], [11, -54], [11.8, -45], [3, -40.6], [0, -43], [-3, -40.6], [-11.8, -45]]), M.pants, { sw: 2 });
    /* kaus dalam ungu gelap */
    S.P(upx(P, [[-12, -80], [12, -80], [11, -64], [9.4, -52], [-9.4, -52], [-11, -64]]), M.purple, { sw: 3 });
    S.path(upx(P, [[-6, -70], [-2, -68], [0, -66], [2, -68], [6, -70]]), M.purple[1], true);
    /* sabuk + gesper */
    S.P(upx(P, [[-11, -54], [11, -54], [11.2, -50], [-11.2, -50]]), M.leather, { sw: 1 });
    for (let x = -9; x <= 9; x += 3) if (Math.abs(x) > 4) { const q = U(x, -52.4); S.set(q[0], q[1], M.silver[4]); }
    const bk = U(0, -52); S.E(bk[0], bk[1], 4, 3.2, M.silver, { sw: 1 }); S.E(bk[0], bk[1], 1.9, 1.6, R6('#14041a #2a0832 #3f0d4a #571466 #7c2290 #b04ccf'), { sw: 1 });
    /* kalung rantai + medali ular */
    for (const d of [-1, 1]) {
      for (let i = 0; i <= 9; i++) {
        const t = i / 9, q = U(d * lerp(6, 1.4, t), lerp(-80, -67.6, t) + Math.sin(t * Math.PI) * 1.4);
        S.set(q[0], q[1], i % 2 ? M.gold[5] : M.gold[2]); S.set(q[0], q[1] + 1, M.gold[1]);
      }
    }
    const md = U(0, -63);
    S.E(md[0], md[1], 5.4, 5.4, M.gold, { sw: 2 });
    S.E(md[0], md[1], 4, 4, R6('#3a2204 #5a3606 #7e520a #a8740f #d49c20 #fbd75a'), { sw: 1, outline: false });
    /* kepala kobra dari depan: tudung, mata merah, lidah bercabang */
    S.stamp(Math.round(md[0] - 3.5), Math.round(md[1] - 3.6), ['.kkkkk.', 'kyyyyyk', 'kyryryk', 'kkyyykk', '.kkykk.', '..kyk..', '...r...', '..r.r..'], { k: '#2a1602', y: '#fff0a6', r: '#e0212f' });
    S.glow.push([md[0], md[1], 6, '#ffcc44']);
    /* panel jaket kulit terbuka */
    for (const d of [-1, 1]) {
      S.P(upx(P, [[d * 17, -79.6], [d * 6, -81], [d * 4.6, -68], [d * 7.6, -52], [d * 8, -43], [d * 16.4, -41], [d * 13, -57], [d * 17.6, -69]]), M.leather, { sw: 3 });
      S.P(upx(P, [[d * 6.2, -81], [d * 11.4, -76], [d * 8.2, -73.4], [d * 10.4, -70.6], [d * 5, -61]]), M.leather, { sw: 1 });
      S.path(upx(P, [[d * 6.6, -79.6], [d * 10.4, -76], [d * 7.4, -73.6], [d * 9.4, -70.8], [d * 5.4, -63]]), M.leather[5], true);
      S.path(upx(P, [[d * 6.4, -59], [d * 8.8, -52.4], [d * 9, -44.4]]), M.silver[2], true);
      S.path(upx(P, [[d * 14.6, -68], [d * 12, -58], [d * 14, -47]]), M.leather[4], true);
      S.path(upx(P, [[d * 10, -49.6], [d * 13.6, -48.4]]), M.silver[3], true);
    }
    /* kerah tinggi di belakang kepala */
    for (const d of [-1, 1]) {
      S.P(upx(P, [[d * 4, -79], [d * 10.4, -85], [d * 18.6, -97 - fl * .4], [d * 17, -84], [d * 18.4, -77]]), COATB, { sw: 2 });
      S.P(upx(P, [[d * 7, -80], [d * 11.6, -85], [d * 16.2, -92 - fl * .4], [d * 14.6, -82]]), LINING, { sw: 1 });
      S.path(upx(P, [[d * 10.6, -85.4], [d * 18.4, -96.4 - fl * .4]]), M.leather[5], true);
    }
    /* leher */
    S.C(...U(0, -87.4), 4.6, ...U(0, -80), 5.4, sk);
    /* lengan kulit */
    for (const side of ['l', 'r']) {
      const [s, e, w] = armPts(P, side);
      S.C(s[0], s[1], 5.6, e[0], e[1], 4.3, M.leather, { sw: 2 });
      S.C(e[0], e[1], 4.4, lerp(e[0], w[0], .9), lerp(e[1], w[1], .9), 3.5, M.leather, { sw: 2 });
      leatherShine(S, s, e); leatherShine(S, e, w, -1.2, M.leather[4]);
      const c = [lerp(e[0], w[0], .84), lerp(e[1], w[1], .84)];
      S.C(lerp(e[0], w[0], .78), lerp(e[1], w[1], .78), 3.9, c[0], c[1], 3.8, COATB, { sw: 1 });
      S.line(c[0] - 3, c[1], c[0] + 3, c[1], M.silver[3], true);
      if (side === 'l') { S.E(w[0], w[1] - .6, 3.1, 2.4, M.silver, { sw: 1 }); S.set(w[0], w[1] - 1, '#1b2132'); }
      drawHand(S, w, e, P[side + 'Hand'], sk, { claw: P[side + 'Hand'] === 'claw' ? '#1b0b06' : undefined }, side);
      const L = Math.hypot(w[0] - e[0], w[1] - e[1]) || 1, ux = (w[0] - e[0]) / L, uy = (w[1] - e[1]) / L;
      S.tint(w[0] + ux * 4.2 - uy * 1.6, w[1] + uy * 4.2 + ux * 1.6, M.gold[5]); S.tint(w[0] + ux * 4.2 + uy * 1.8, w[1] + uy * 4.2 - ux * 1.8, M.gold[4]);
    }
    /* mantel bulu gagak */
    for (const d of [-1, 1]) {
      const rows = [[17, 5, .52], [13.4, 4.6, .3], [9.6, 4, .08]];
      rows.forEach(([len, n, lift], r) => {
        for (let i = 0; i < n; i++) {
          const t = i / (n - 1), x = d * lerp(7.6, 17.6 - r * 1.4, t), y = lerp(-81.4, -75.6, t) - r * .9;
          const a0 = lerp(1.18, .1, t) - lift * .6 + Math.sin((P.f || 0) / 8 * TAU + i + r) * .05;
          const ang = d > 0 ? a0 : Math.PI - a0, p = U(x, y);
          plume(S, p[0], p[1], ang, len - Math.abs(t - .6) * 3, 2.7, M.feather);
        }
      });
      const q = U(d * 12.6, -80);
      S.E(q[0], q[1], 4, 3, M.feather, { sw: 2 });
      S.E(q[0] - d * .4, q[1] - .4, 1.7, 1.7, M.silver, { sw: 1 });
      S.set(q[0] - d * .4, q[1] - .4, '#ff2f55');
    }
    /* wajah */
    const eyesGlow = power;
    const f = drawFace(S, hx, hy, { shape: 'oval', skin: sk, mouth: P.face === 'shout' ? 'open' : 'smirk', face: P.face === 'shout' ? 'shout' : P.face, lids: 'half', stubble: .08, browTilt: 1, noseW: 3, lip: '#7c3d2c', mouthInk: '#1c0605', glowEye: eyesGlow && P.face !== 'hurt' ? '#ff3a6a' : null, glowColor: '#ff2060', browThick: false });
    if (!eyesGlow && P.face !== 'blink' && P.face !== 'hurt') { S.tint(f.tx - 5, f.y, '#d11e44'); S.tint(f.tx + 4, f.y, '#d11e44'); S.glow.push([f.tx - 5, f.y, 3, '#ff2050'], [f.tx + 4, f.y, 3, '#ff2050']); }
    for (let i = -4; i <= 4; i++) if (i) S.tint(f.tx + i, f.y + 6, M.goatee[2]);
    S.tint(f.tx - 5, f.y + 7, M.goatee[2]); S.tint(f.tx + 5, f.y + 7, M.goatee[2]);
    S.P([[f.tx - 2.8, f.y + 9.8], [f.tx + 2.8, f.y + 9.8], [f.tx + 1.4, f.y + 13.2], [f.tx - 1.4, f.y + 13.2]], M.goatee, { sw: 1, outline: false });
    /* rambut pelipis */
    S.P([[hx - 10.4, hy - 7], [hx - 7.6, hy - 6.4], [hx - 9, hy - 1.6], [hx - 10.2, hy - 1]], M.goatee, { sw: 1 });
    S.P([[hx + 10.6, hy - 7], [hx + 8.4, hy - 6.4], [hx + 9.6, hy - 1.6], [hx + 10.8, hy - 1]], M.goatee, { sw: 1 });
    /* topi terbalik */
    S.P([[hx - 15, hy - 6.4], [hx - 9, hy - 9.6], [hx - 9.4, hy - 6], [hx - 13.4, hy - 4]], M.leather, { sw: 1 });
    S.P([[hx + 15, hy - 6.4], [hx + 9, hy - 9.6], [hx + 9.4, hy - 6], [hx + 13.4, hy - 4]], M.leather, { sw: 1 });
    const CAP = R6('#030205 #0b0a10 #14121b #1f1c29 #363147 #6a6286');
    S.P([[hx - 11, hy - 5.4], [hx - 11.2, hy - 11], [hx - 7.4, hy - 15.6], [hx - 1, hy - 17], [hx + 5.6, hy - 16.2], [hx + 10, hy - 12.4], [hx + 11.4, hy - 5.4], [hx + 8, hy - 8], [hx + 2, hy - 9], [hx - 3, hy - 9], [hx - 8, hy - 7.8]], CAP, { sw: 3 });
    S.P([[hx - 4.6, hy - 8.8], [hx - 3.6, hy - 11.8], [hx - .8, hy - 13], [hx + 2.4, hy - 12.8], [hx + 5, hy - 11], [hx + 5.6, hy - 8.8]], M.goatee, { sw: 1, oc: CAP[5] });
    S.line(hx - 4, hy - 10, hx + 5, hy - 10, CAP[4]); S.line(hx - 4, hy - 9.2, hx + 5, hy - 9.2, CAP[2]);
    for (let x = -3; x <= 4; x += 2) S.set(hx + x, hy - 10, CAP[5]);
    S.path([[hx - 1, hy - 16.4], [hx - 4.4, hy - 13], [hx - 5.4, hy - 9.4]], CAP[4], true);
    S.path([[hx + 1.4, hy - 16.4], [hx + 5.6, hy - 13.4], [hx + 7.4, hy - 9]], CAP[4], true);
    S.E(hx + .6, hy - 17.2, 2, 1.3, CAP, { sw: 1 });
    S.path([[hx - 8.4, hy - 13.6], [hx - 5, hy - 15.4]], CAP[5], true);
  }
};

/* =============== 8. AMBARUWO — roh bayangan legend =============== */
const SHADE = R6('#010102 #04030a #090714 #100d22 #1d193a #3a3470');
const WRAP = R6('#15131f #2b283c #403c56 #575272 #746e92 #a29cc0');
CHARS.ambaruwo = {
  stance(P) { Object.assign(P, { le: [-27, -61], lw: [-31, -44], lHand: 'claw', re: [27, -61], rw: [31, -44], rHand: 'claw', lf: [-15, -4], rf: [15, -4], lk: [-13, -26], rk: [13, -26], ls: [-15.4, -76], rs: [15.4, -76] }); },
  winPose(P) { Object.assign(P, { le: [-30, -78], lw: [-34, -97], re: [30, -78], rw: [34, -97], rHand: 'claw', face: 'shout' }); },
  ultPose(P) { P.face = 'shout'; P.hy = -1; },
  draw(S, P) {
    const [hx, hy] = headAt(P), U = (x, y) => up(P, x, y), sk = SKIN.ghost, sw = P.sway || 0;
    const power = P.anim === 'cast' || P.anim === 'ult' || P.anim === 'win';
    const ph = (P.f || 0) / (ANIM[P.anim || 'idle'].frames) * TAU;
    const wv = (i, a = 1) => Math.sin(ph + i * 1.7) * 1.8 * a;
    const lift = power ? 12 : 0;
    /* rambut belakang yang sangat panjang */
    S.P([[hx - 8, hy - 13], [hx + 8, hy - 13], [hx + 15, hy - 5], [hx + 18 + wv(1), hy + 12], [hx + 25 + wv(2) + lift, hy + 24 - lift * .6], [hx + 19, hy + 28], [hx + 27 + wv(3) + lift, hy + 46 - lift * 1.4], [hx + 17, hy + 40], [hx + 19 + wv(4), hy + 58 - lift], [hx + 10, hy + 46], [hx + 6, hy + 55], [hx, hy + 42], [hx - 7, hy + 57], [hx - 11, hy + 46], [hx - 20 + wv(5), hy + 60 - lift], [hx - 18, hy + 40], [hx - 29 + wv(6) - lift, hy + 47 - lift * 1.4], [hx - 20, hy + 27], [hx - 26 + wv(7) - lift, hy + 23 - lift * .6], [hx - 18 + wv(8), hy + 11], [hx - 15, hy - 5]], M.wraith, { sw: 3 });
    for (let i = 0; i < 12; i++) {
      const d = i % 2 ? 1 : -1, k = (i >> 1);
      const a = [hx + d * (5 + k * 1.6), hy - 8 + k * 1.4], b = [hx + d * (13 + k * 2.4) + wv(i, .7), hy + 18 + k * 3], c = [hx + d * (11 + k * 2.6) + wv(i + 2), hy + 40 + (k % 3) * 5 - lift * .7];
      const pts = []; for (let j = 0; j <= 8; j++) pts.push(bez(a, b, c, j / 8));
      S.path(pts, i % 3 === 0 ? M.wraith[5] : M.wraith[4], true);
    }
    /* kaki: celana compang-camping, lilitan kain, kaki bercakar */
    for (const s of ['l', 'r']) {
      const d = s === 'l' ? -1 : 1, k = P[s + 'k'], f = P[s + 'f'], hip = [P[s + 'h'][0] + P.lean * .15, P[s + 'h'][1] + P.bob];
      S.C(k[0], k[1], 4.2, f[0], f[1] - 1, 2.9, sk, { sw: 2 });
      S.C(hip[0], hip[1], 6.6, k[0], k[1], 5, SHADE, { sw: 3 });
      S.P([[k[0] - 5.6, k[1] - 3], [k[0] + 5.6, k[1] - 3], [k[0] + 5.4, k[1] + 5], [k[0] + 2.6, k[1] + 2.4], [k[0] + 1.4, k[1] + 9], [k[0] - 1.4, k[1] + 3], [k[0] - 3.8, k[1] + 7.6], [k[0] - 5.6, k[1] + 2]], SHADE, { sw: 2 });
      for (let i = 0; i < 4; i++) {
        const t = .5 + i * .12, x = lerp(k[0], f[0], t), y = lerp(k[1], f[1], t);
        S.C(x - 3.6, y - 1 + (i % 2) * 2, 1.25, x + 3.6, y + 1 - (i % 2) * 2, 1.25, WRAP, { sw: 1 });
      }
      const toe = (dx, len) => { const a = [f[0] + d * 1, f[1] + 1], b = [f[0] + d * dx, f[1] + 2.6]; S.C(a[0], a[1], 2.4, b[0], b[1], 1.4, sk, { sw: 1 }); S.line(b[0] + d * 1, b[1], b[0] + d * len, b[1] + 1.6, '#e9e4ff'); S.line(b[0] + d * 1, b[1] + .8, b[0] + d * (len - 1), b[1] + 1.6, '#6f648f'); };
      S.E(f[0] + d * 1, f[1] + .8, 4.4, 3.2, sk, { sw: 2 });
      toe(8.4, 3.2); toe(5.2, 2.6); toe(-3.4, -.5);
    }
    S.P(upx(P, [[-12, -54], [12, -54], [13, -44], [5, -37], [2, -43], [-2, -39], [-6, -43.6], [-13, -40]]), SHADE, { sw: 2 });
    /* jubah asap */
    S.P(upx(P, [[-15.6, -79], [-6, -81.6], [6, -81.6], [15.6, -79], [17, -66], [12.6, -54], [16, -42], [21 + wv(2), -27], [14, -34], [12 + wv(3), -22], [8, -36], [5, -26], [2, -41], [-3, -31], [-6, -39], [-10 + wv(4), -24], [-13, -35], [-21 + wv(5), -28], [-16, -42], [-12.6, -54], [-17, -66]]), SHADE, { sw: 4 });
    for (const [a, b] of [[[-11, -70], [-8, -56]], [[11, -70], [8, -56]], [[-9, -50], [-13, -36]], [[9, -50], [13, -34]], [[3, -48], [6, -34]]])
      S.line(...U(...a), ...U(...b), SHADE[4], true);
    /* dada pucat di bukaan jubah + liontin bulan */
    S.P(upx(P, [[-6.4, -81], [6.4, -81], [1.4, -62.4], [-1.4, -62.4]]), R6('#0c0e18 #22263c #353a54 #4b516d #666d8b #8f97b6'), { sw: 2 });
    for (const y of [-71, -67]) { S.line(...U(-3, y - .6), ...U(0, y + .6), '#2c3148', true); S.line(...U(0, y + .6), ...U(3, y - .6), '#2c3148', true); }
    for (const d of [-1, 1]) S.path(upx(P, [[d * 6.6, -80.4], [d * 2.4, -65], [d * .6, -60.6]]), '#463d86', true);
    S.path(upx(P, [[-4.4, -81], [0, -73.6], [4.4, -81]]), '#8e88b8', true);
    const mp = U(0, -70.6);
    S.path(upx(P, [[-5, -80], [-1, -73.4]]), M.silver[3]); S.path(upx(P, [[5, -80], [1, -73.4]]), M.silver[3]);
    S.E(mp[0], mp[1], 3.5, 3.5, R6('#0d2742 #2b5d8c #4f8cc0 #86c2ec #bfe6ff #ffffff'), { sw: 1 });
    S.E(mp[0] + 1.8, mp[1] - .9, 2.7, 2.7, R6('#04060e #10162a #151d36 #1a2442 #202c50 #2a3862'), { sw: 1, outline: false });
    S.glow.push([mp[0] - 1, mp[1], 10 + lift * .6, '#86c8ff']);
    /* ikat pinggang kain */
    S.P(upx(P, [[-13, -55], [13, -55], [12.6, -49.4], [-12.6, -49.4]]), M.purple, { sw: 2 });
    S.line(...U(-12, -52.2), ...U(12, -52.2), M.purple[1], true);
    for (const [x, l, w] of [[-5, 21, 0], [-1.6, 15, 2]]) {
      S.P(upx(P, [[x - 2.4, -50.6], [x + 2, -50.6], [x + 1.6 + wv(w), -50 + l], [x - .6 + wv(w), -53 + l], [x - 2.6 + wv(w), -49 + l]]), M.purple, { sw: 1 });
    }
    const kn = U(-3.4, -52); S.E(kn[0], kn[1], 3, 2.8, M.purple, { sw: 1 });
    /* leher */
    S.C(...U(0, -87), 4.2, ...U(0, -80), 4.8, sk);
    /* lengan, lengan jubah lebar compang-camping, cakar */
    for (const side of ['l', 'r']) {
      const [s, e, w] = armPts(P, side), d = side === 'l' ? -1 : 1;
      S.C(s[0], s[1], 5.6, e[0], e[1], 4.4, SHADE, { sw: 2 });
      const m = [lerp(e[0], w[0], .62), lerp(e[1], w[1], .62)];
      S.C(e[0], e[1], 4.6, m[0], m[1], 5.6, SHADE, { sw: 2 });
      const L = Math.hypot(w[0] - e[0], w[1] - e[1]) || 1, ux = (w[0] - e[0]) / L, uy = (w[1] - e[1]) / L, nx = -uy, ny = ux;
      for (const [off, ln] of [[-5, 4], [-1.6, 9], [2, 6], [5, 10]]) {
        const a = [m[0] + nx * off, m[1] + ny * off];
        plume(S, a[0] - ux * 2, a[1] - uy * 2, Math.atan2(uy + .9, ux * .6 + d * .15 + wv(off) * .05), ln + 3, 2.2, SHADE);
      }
      S.C(m[0], m[1], 2.9, w[0], w[1], 2.4, sk, { sw: 1 });
      S.line(m[0] - nx * 3, m[1] - ny * 3, m[0] + nx * 3, m[1] + ny * 3, WRAP[3], true);
      drawHand(S, w, e, P[side + 'Hand'], sk, { claw: '#efeaff' }, side);
    }
    /* bulu hitam di pundak */
    for (const d of [-1, 1]) {
      for (let i = 0; i < 8; i++) {
        const t = i / 7, x = d * lerp(7, 18.4, t), y = lerp(-81.6, -74, t);
        const a0 = lerp(-.55, .85, t) + Math.sin(ph + i) * .07, ang = d > 0 ? a0 : Math.PI - a0, p = U(x, y);
        plume(S, p[0], p[1], ang, 9 + (i % 3) * 3.4, 2.5, i % 2 ? M.feather : SHADE);
      }
      for (let i = 0; i < 5; i++) {
        const p = U(d * (8 + i * 2.6), -79.4 + i * 1.1);
        plume(S, p[0], p[1], Math.PI / 2 - d * (i * .16 - .1), 8 + (i % 2) * 3, 2.4, M.feather);
      }
    }
    /* wajah roh */
    const state = P.face === 'hurt' ? 'hurt' : 'normal';
    const f = drawFace(S, hx, hy, { shape: 'slim', skin: sk, mouth: 'snarl', face: P.face === 'shout' ? 'shout' : state, glowEye: state === 'hurt' ? null : '#e8f7ff', glowColor: '#79c4ff', browThick: true, browTilt: 2, browC: '#0a0712', noseW: 2, lip: '#59607e', mouthInk: '#0c0612', fangs: true, noEars: true });
    for (const [x, y] of [[-7, 3], [-6, 4], [-5, 5], [-5, 6], [-6, 6], [7, 3], [6, 4], [5, 5], [5, 6], [6, 6], [-8, -1], [8, -1]]) S.tint(f.tx + x, f.y + y, sk[1]);
    for (let i = -8; i <= 8; i++) if (Math.abs(i) > 2 && Math.abs(i) < 8) S.tint(f.tx + i, f.y + 1 + (Math.abs(i) > 5 ? -1 : 0), sk[2]);
    S.tint(f.tx - 1, f.y - 5, sk[1]); S.tint(f.tx, f.y - 4, sk[1]); S.tint(f.tx + 1, f.y - 5, sk[1]);
    /* kumis & janggut runcing */
    const my = f.y + 6;
    for (const d of [-1, 1]) S.path([[f.tx + d, my + .4], [f.tx + d * 4, my], [f.tx + d * 6, my + 2], [f.tx + d * 6.6, my + 5]], SHADE[2]);
    S.line(f.tx - 3, my + .8, f.tx - 1, my + .4, SHADE[2]); S.line(f.tx + 1, my + .4, f.tx + 3, my + .8, SHADE[2]);
    S.P([[f.tx - 3, f.y + 11.4], [f.tx + 3, f.y + 11.4], [f.tx + 1.6, f.y + 14], [f.tx + wv(1, .6), f.y + 19], [f.tx - 1.6, f.y + 14]], SHADE, { sw: 1, outline: false });
    /* rambut depan menutupi sisi wajah */
    for (const d of [-1, 1]) {
      S.P([[hx + d * 1, hy - 14], [hx + d * 8.4, hy - 12.4], [hx + d * 12.6, hy - 5], [hx + d * 13.4, hy + 8], [hx + d * 16.6 + wv(d + 3), hy + 21], [hx + d * 11.6, hy + 16], [hx + d * 12.4 + wv(d + 5), hy + 30], [hx + d * 9, hy + 19], [hx + d * 10, hy + 9], [hx + d * 8.8, hy - 2], [hx + d * 7.4, hy - 7], [hx + d * 4, hy - 8.4], [hx + d * 1.4, hy - 11]], M.wraith, { sw: 2 });
      S.path([[hx + d * 3, hy - 12.4], [hx + d * 9, hy - 8.4], [hx + d * 11.4, hy + 2], [hx + d * 11.6, hy + 13]], M.wraith[5], true);
      S.path([[hx + d * 6, hy - 12], [hx + d * 11, hy - 4], [hx + d * 12.4, hy + 9], [hx + d * 14, hy + 18]], M.wraith[4], true);
    }
    S.P([[hx - 3, hy - 14], [hx + 3, hy - 14], [hx + 1, hy - 8.4], [hx - 1.4, hy - 3.6], [hx - 2.4, hy - 10]], M.wraith, { sw: 1 });
    [[-6, -12, -17, -19, -19, -5, 2.4], [-2, -14, -12, -22, -17, -15, 2], [2, -14, 6, -21, -2, -20, 1.8], [5, -13, 15, -19, 18, -12, 2], [7, -11, 17, -12, 19, -2, 2.4]].forEach(([x0, y0, cx2, cy2, x1, y1, r], i) => {
      const k = Math.sin(ph + i * 1.9) * 1.3;
      let prev = [hx + x0, hy + y0];
      for (let j = 1; j <= 6; j++) {
        const q = bez([hx + x0, hy + y0], [hx + cx2 + k, hy + cy2], [hx + x1 + k * 1.4, hy + y1 + k], j / 6);
        S.C(prev[0], prev[1], r * (1 - (j - 1) / 7.4), q[0], q[1], r * (1 - j / 7.4), M.wraith, { sw: 1, outline: false });
        prev = q;
      }
    });
    S.path([[hx - 8, hy - 12.4], [hx - 2, hy - 14.6], [hx + 5, hy - 14]], M.wraith[5], true);
  }
};

/* ---------- gambar sprite (disimpan supaya cepat) ---------- */
const _cache = new Map();
const OUTLINES = { ambaruwo: '#5a52b8', rushd: '#5c1c52', ambasuper: '#0a1220' };
function renderSprite(id, anim = 'idle', f = 0, raw = false) {
  const key = id + ':' + anim + ':' + f;
  if (!raw && _cache.has(key)) return _cache.get(key);
  const ch = CHARS[id] || BUDDIES[id];
  const S = new Sprite();
  const P = makePose(ch, anim, f % ANIM[anim].frames);
  ch.draw(S, P);
  S.rim(OUTLINES[id] || '#130a14');
  if (raw) return S;
  const cv = S.toCanvas();
  _cache.set(key, cv);
  return cv;
}

/* ===== 07-creatures.js ===== */
/* ============================================================
   Makhluk & benda panggilan: banteng, serigala, gagak, kobra,
   golem, bulan, sawit, uang, dan tim.
   ============================================================ */
const BULL = R6('#050203 #100a0a #1b1211 #291d1b #3f2d28 #6b5046');
const BULL_FAR = R6('#030102 #090505 #0f0a09 #170f0e #241916 #3a2b25');
const HORN = R6('#3a2a12 #87704a #b8996a #dcc294 #f0ddb6 #fff8e6');
const HOOF = R6('#040303 #100e0f #1b1719 #282326 #3d373b #6e656a');
const WOLF = R6('#02020a #0a0a1a #12122a #1d1d40 #303062 #5a5aa8');
const WOLF_FAR = R6('#010106 #060611 #0a0a19 #10102a #1b1b3e #35356a');
const CROW = R6('#010103 #070610 #0d0b19 #151228 #26214a #4a4296');
const STONE = R6('#17141f #302b3b #474155 #615a70 #807891 #ada6bd');
const MOSS = R6('#10240c #1f4416 #2f621f #44802a #62a23a #98cc5c');
const SCALE = R6('#030106 #0b0710 #140d1c #20152c #342348 #6a4a8e');
const BELLY = R6('#241606 #4a3210 #6e4c1a #957028 #bd953e #e8c870');

function drawBull(S, anim, f) {
  const n = anim === 'idle' ? 4 : 6, ph = f / n * TAU, run = anim === 'run';
  const bob = run ? Math.round(-Math.abs(Math.sin(ph)) * 3.4) : (anim === 'idle' && (f === 1 || f === 2) ? 1 : 0);
  const drop = anim === 'charge' || run ? 7 : anim === 'rear' ? -8 : 0;
  const Y = y => y + bob;
  const leg = (hx, phase, hind, R) => {
    const sw = run ? Math.sin(phase) * 12 : 0, lf = run ? Math.max(0, Math.cos(phase)) * 9 : 0;
    const stomp = anim === 'rear' && !hind ? 12 : 0;
    const k = [hx + sw * .55 + (hind ? -5 : 2) + stomp * .6, -15 - lf * .55 - stomp], h = [hx + sw + (hind ? -2 : 1) + stomp, -4 - lf - stomp * 1.2];
    S.C(hx, Y(-31), hind ? 8 : 6.8, k[0], k[1], 3.7, R, { sw: 2 });
    S.C(k[0], k[1], 3.7, h[0], h[1], 2.7, R, { sw: 1 });
    S.P([[h[0] - 3.4, h[1] - 1], [h[0] + 3, h[1] - 1], [h[0] + 4.6, h[1] + 4], [h[0] - 3.8, h[1] + 4]], HOOF, { sw: 1 });
    S.line(h[0] - 2, h[1], h[0] + 2, h[1], HOOF[4], true);
  };
  leg(23, ph + .9, false, BULL_FAR); leg(-18, ph + Math.PI + .9, true, BULL_FAR);
  /* ekor */
  const wag = Math.sin(ph) * 4, a = [-39, Y(-46)], c = [-56 - wag * .4, Y(-44)], b = [-52 - wag, Y(run ? -34 : -18)];
  let prev = a;
  for (let i = 1; i <= 8; i++) { const q = bez(a, c, b, i / 8); S.C(prev[0], prev[1], 2.2, q[0], q[1], 1.7, BULL, { sw: 1 }); prev = q; }
  for (let i = -2; i <= 2; i++) plume(S, b[0], b[1] - 1, Math.PI / 2 + i * .33 + (run ? .7 : 0), 9, 1.8, BULL);
  /* badan */
  S.E(-25, Y(-39), 17, 16, BULL, { sw: 4 });
  S.C(-24, Y(-38), 15.4, 8, Y(-37), 15.6, BULL, { sw: 5 });
  S.E(11, Y(-45), 19, 17.4, BULL, { sw: 5 });
  S.path([[-33, Y(-48)], [-27, Y(-40)], [-29, Y(-30)], [-23, Y(-25)]], BULL[4], true);
  S.path([[-1, Y(-54)], [-5, Y(-44)], [0, Y(-33)], [8, Y(-27)]], BULL[4], true);
  S.path([[0, Y(-55)], [10, Y(-61)], [21, Y(-57)]], BULL[5], true);
  S.path([[-35, Y(-52)], [-20, Y(-54)], [-6, Y(-51)]], BULL[4], true);
  for (let i = 0; i < 5; i++) plume(S, 3 + i * 4.6, Y(-58 - Math.sin(i / 4 * Math.PI) * 4), -2.1 + i * .14, 7, 1.8, BULL);
  leg(16, ph, false, BULL); leg(-28, ph + Math.PI, true, BULL);
  /* leher & kepala */
  S.C(19, Y(-44), 13.4, 33, Y(-41 + drop * .7), 9.4, BULL, { sw: 4 });
  for (let i = 0; i < 3; i++) S.path([[21 + i * 4, Y(-38 + i * 2 + drop * .4)], [25 + i * 4, Y(-31 + i + drop * .5)]], BULL[1], true);
  const H = (x, y) => [x, Y(y + drop)];
  const horn = (pts, R, r0) => { let p = pts[0]; for (let i = 1; i < pts.length; i++) { S.C(p[0], p[1], r0 * (1 - (i - 1) / pts.length), pts[i][0], pts[i][1], r0 * (1 - i / pts.length) + .35, R, { sw: 1 }); p = pts[i]; } };
  horn([H(34, -46), H(29, -51), H(28, -57), H(31, -62)], R6('#2a1e0c #6a5638 #8e774f #ac936a #c4ae86 #dccaa8'), 3.2);
  plume(S, ...H(33, -45), Math.PI + .35, 11, 3, BULL);
  S.P([H(30, -47), H(40, -48), H(47, -43), H(53, -34), H(53, -28), H(46, -26), H(38, -29), H(30, -35)], BULL, { sw: 3 });
  S.E(...H(51, -30), 6.8, 6, R6('#140b0a #2a1c1a #3d2b27 #513a34 #6b4f46 #92736a'), { sw: 2 });
  S.stamp(Math.round(53), Math.round(Y(-31 + drop)), ['kk', 'kk'], { k: '#080303' }); S.set(...H(49, -31), '#080303');
  const nr = H(53, -24);
  for (const [dx, dy] of [[-3, 0], [-3, 1], [-2, 2], [-1, 3], [0, 3], [1, 2], [2, 1], [2, 0]]) S.set(nr[0] + dx, nr[1] + dy, dy > 1 ? M.gold[3] : M.gold[5]);
  const hot = anim === 'charge' || run || anim === 'rear';
  S.path([H(39, -44), H(45, -40)], BULL[0]);
  S.stamp(...H(41, -41).map(Math.round), hot ? ['rrr', '.wr'] : ['wk.', '.kk'], { r: '#ff2a1e', w: hot ? '#ffd23a' : '#e8ddd2', k: '#140806' });
  if (hot) S.glow.push([...H(42, -40), 6, '#ff3a1e']);
  horn([H(39, -45), H(41, -52), H(47, -55.4), H(54, -55), H(59, -59), H(61, -64)], HORN, 3.9);
  S.rim('#2a1418');
}

function drawWolf(S, anim, f) {
  const ph = f / 6 * TAU, run = anim === 'run', howl = anim === 'howl', leap = anim === 'leap';
  const bob = run ? Math.round(-Math.abs(Math.sin(ph)) * 2.6) : 0;
  const Y = y => y + bob;
  const leg = (hx, hy, phase, hind, R) => {
    let k, h;
    if (howl) { k = hind ? [hx + 8, -7] : [hx + 2, -11]; h = hind ? [hx + 1, -2] : [hx + 2, -2]; }
    else if (leap) { k = hind ? [hx - 9, -15] : [hx + 8, -17]; h = hind ? [hx - 17, -9] : [hx + 17, -13]; }
    else {
      const sw = run ? Math.sin(phase) * 10 : 0, lf = run ? Math.max(0, Math.cos(phase)) * 7 : 0;
      k = [hx + sw * .5 + (hind ? -5 : 1), -10 - lf * .5]; h = [hx + sw + (hind ? -2 : 1), -2 - lf];
    }
    S.C(hx, hy, hind ? 5.4 : 3.8, k[0], k[1], 2.2, R, { sw: 2 });
    S.C(k[0], k[1], 2.2, h[0], h[1], 1.6, R, { sw: 1 });
    S.E(h[0] + 1.4, h[1] + .6, 2.8, 1.8, R, { sw: 1 });
    S.set(h[0] + 3.6, h[1] + 1, '#d9d6ff');
  };
  const hipY = howl ? -11 : Y(-19), chestY = howl ? -23 : Y(-21);
  leg(12, chestY + 3, ph + .8, false, WOLF_FAR); leg(-12, hipY + 2, ph + Math.PI + .8, true, WOLF_FAR);
  /* ekor lebat */
  const tw = Math.sin(ph) * .18;
  const tb = howl ? [-17, -7] : [-18, Y(-23)];
  for (let i = 0; i < 6; i++) plume(S, tb[0], tb[1], Math.PI + (howl ? -.15 : .38) + (i - 2.5) * .17 + tw, 15 + (i % 3) * 3.4, 2.8, WOLF);
  S.E(-13, hipY, 9.4, 9, WOLF, { sw: 3 });
  S.C(-12, hipY, 7.6, 8, chestY, 8.4, WOLF, { sw: 3 });
  S.E(10, chestY, 10, 10.6, WOLF, { sw: 3 });
  leg(8, chestY + 3, ph, false, WOLF); leg(-15, hipY + 2, ph + Math.PI, true, WOLF);
  for (let i = 0; i < 8; i++) {
    const t = i / 7, x = lerp(-16, 12, t), y = lerp(hipY - 7, chestY - 9, t);
    plume(S, x, y + 1, Math.PI + .55 + (i % 2) * .18, 6.4 + (i % 3) * 1.6, 1.8, WOLF);
  }
  for (let i = 0; i < 5; i++) plume(S, 14 + i * 1.2, chestY - 3 + i * 2.2, 1.9 - i * .12, 7, 1.7, WOLF);
  const neckEnd = howl ? [18, -37] : [21, Y(-29)];
  S.C(12, chestY - 3, 7.4, neckEnd[0], neckEnd[1], 5.4, WOLF, { sw: 2 });
  const ang = howl ? -1.08 : leap ? -.08 : .16, c = Math.cos(ang), s = Math.sin(ang);
  const base = [neckEnd[0] + (howl ? 1 : 2), neckEnd[1] - (howl ? 2 : 1)];
  const R = (x, y) => [base[0] + x * c - y * s, base[1] + x * s + y * c];
  const ear = (x, R2) => S.P([R(x - 3, -4), R(x - 4.4, -13), R(x + 2, -5.4)], R2, { sw: 1 });
  ear(-.5, WOLF_FAR);
  S.P([R(-2, 3), R(5, 3.6), R(13.4, howl ? 6.4 : 5.2), R(12.6, howl ? 8 : 7), R(3, 7.6), R(-3, 5)], WOLF, { sw: 1 });
  S.P([R(-1, 2.6), R(12, 3), R(11, howl ? 5.4 : 4.6), R(1, 5)], R6('#1c0208 #38040e #540814 #700d1c #8c1426 #b83048'), { sw: 1, outline: false });
  S.E(...R(0, 0), 6.4, 5.8, WOLF, { sw: 2 });
  S.P([R(2, -4.4), R(8, -2.6), R(15.4, -.6), R(15.4, 2.2), R(9, 2.8), R(2, 3)], WOLF, { sw: 2 });
  S.set(...R(15, -.4), '#05050a'); S.set(...R(14.4, 0), '#05050a');
  for (const x of [4.6, 7.4, 10.4, 13]) S.set(...R(x, 3.4), '#f2f0ff');
  for (const x of [6, 9.4, 12]) S.set(...R(x, howl ? 5.8 : 4.8), '#c9c6e8');
  ear(2, WOLF);
  S.line(...R(1.4, -8), ...R(1, -6), '#6a3a8a', true);
  const e = R(4.4, -1.6);
  S.set(e[0] - 1, e[1], '#ff9aa8'); S.set(e[0], e[1], '#ff2f4e'); S.set(e[0] + 1, e[1] + 1, '#ff2f4e'); S.line(e[0] - 2, e[1] - 2, e[0] + 2, e[1] - 1, '#02020a');
  S.glow.push([e[0], e[1], 7, '#ff2048']);
  for (let i = 0; i < 4; i++) plume(S, ...R(-3, 1 + i * 1.8), ang + Math.PI - .5 + i * .22, 6, 1.6, WOLF);
  S.rim('#4a3a92');
}

function drawCrow(S, anim, f) {
  const wing = [
    [[1, -2], [-3, -16], [-9, -23], [-9, -17], [-15, -19], [-12, -12], [-17, -12], [-11, -7], [-14, -5], [-6, 0]],
    [[2, -2], [-8, -9], [-19, -13], [-16, -8], [-22, -7], [-15, -4], [-19, -2], [-11, 0], [-13, 2], [-3, 1]],
    [[2, -1], [-4, 8], [-10, 18], [-6, 14], [-6, 20], [-2, 13], [0, 17], [2, 10], [5, 12], [5, 1]]
  ][[0, 1, 2, 1][f % 4]];
  /* sayap jauh: lebih gelap, sedikit di depan */
  S.P(wing.map(([x, y]) => [x * .82 + 6, y * .82 - 1.4]), WOLF_FAR, { sw: 1 });
  S.P([[-5, -1], [-15, -3.4], [-13, 0], [-15, 2.6], [-5, 2]], CROW, { sw: 1 });
  S.E(0, 0, 7.4, 3.8, CROW, { sw: 2, rot: -.12 });
  S.E(6.6, -2.2, 3.6, 3.2, CROW, { sw: 2 });
  S.P([[9, -3.6], [15.6, -1.2], [13.4, -.2], [9, -.4]], R6('#0a0a0e #1c1c24 #2c2c38 #3e3e4e #5a5a70 #a0a0b8'), { sw: 1 });
  S.set(7.6, -3, '#ff3a50'); S.glow.push([8, -3, 3, '#ff2040']);
  S.P(wing, CROW, { sw: 2 });
  for (const i of [2, 4, 6]) S.line(-1, -1, wing[i][0] * .78, wing[i][1] * .78, CROW[5], true);
  S.rim('#3b3478');
}

/* kobra raja: o = {open, sway, spread, k} */
function drawCobra(S, o) {
  const k = o.k || 1, sw = (o.sway || 0), spread = o.spread ?? 1;
  const T = (x, y) => [x * k + sw * k * clamp(-y / 140, 0, 1) * 2.4, y * k];
  const TP = pts => pts.map(p => T(p[0], p[1]));
  const scales = (x, y, idx, R) => {
    const a = (((x + (((y / 3) | 0) % 2) * 2 + 400) % 4) === 0), b = ((y + 600) % 3) === 0;
    return a && b ? R[Math.min(5, idx + 1)] : (!a && b && hash(x, y, 31) < .5) ? R[Math.max(1, idx - 1)] : null;
  };
  const tube = (a, b, r0, r1) => S.C(...T(...a), r0 * k, ...T(...b), r1 * k, SCALE, { tex: scales, sw: 4 });
  /* ekor & gulungan */
  const tail = [[-40, -7], [-52, -3], [-62, -6], [-66, -14]];
  for (let i = tail.length - 1; i > 0; i--) tube(tail[i], tail[i - 1], 1.4 + (3 - i) * 1.7, 1.4 + (4 - i) * 1.7);
  tube([-30, -23], [22, -22], 9.4, 9.4);
  tube([-42, -9], [28, -8], 10, 10);
  for (let x = -36; x <= 24; x += 5) { S.path(TP([[x, -2.4], [x + 3, .6]]), BELLY[3], true); S.path(TP([[x + 2, -16.6], [x + 5, -13.8]]), BELLY[2], true); }
  /* leher melengkung S */
  const a = [8, -22], c1 = [-40, -42], c2 = [-14, -86], b = [4, -104];
  const cub = t => [0, 1].map(i => (1 - t) ** 3 * a[i] + 3 * (1 - t) ** 2 * t * c1[i] + 3 * (1 - t) * t * t * c2[i] + t ** 3 * b[i]);
  let prev = cub(0);
  for (let i = 1; i <= 12; i++) { const q = cub(i / 12); tube(prev, q, 11 - i * .16, 11 - (i + 1) * .16); prev = q; }
  for (let i = 1; i < 22; i++) {
    const p = cub(i / 22), q = cub((i + 1) / 22), L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = -(q[1] - p[1]) / L, ny = (q[0] - p[0]) / L;
    const m = [p[0] + nx * 4, p[1] + ny * 4];
    S.C(...T(m[0] - nx * 3, m[1] - ny * 3), 1.7 * k, ...T(m[0] + nx * 4.4, m[1] + ny * 4.4), 1.5 * k, BELLY, { sw: 1 });
  }
  tube([4, -104], [9, -142], 9.4, 8.6);
  /* tudung */
  const w = .34 + .66 * spread, H = (x, y) => [4 + x * w, y];
  const hood = [H(-6, -142), H(-20, -132), H(-31, -113), H(-29, -97), H(-20, -86), H(-12, -74), H(-7, -66), H(8, -66), H(13, -76), H(23, -88), H(31, -100), H(32, -116), H(22, -132), H(9, -142)];
  S.P(TP(hood), SCALE, { tex: scales, sw: 5 });
  S.path(TP([H(-9, -131), H(-23, -123), H(-28, -110), H(-25, -96), H(-15, -83), H(-8, -70)]), SCALE[5], true);
  S.path(TP([H(11, -131), H(23, -124), H(28, -112), H(27, -101), H(19, -90)]), SCALE[4], true);
  for (const d of [-1, 1]) {
    for (let i = 0; i < 4; i++) S.path(TP([H(d * 11, -112 + i * 7), H(d * (26 - i * 3.4), -118 + i * 9)]), SCALE[1], true);
    S.E(...T(...H(d * 19, -110)), 5.6 * w * k, 7 * k, R6('#2a0206 #50040e #780818 #a30e22 #cc1c32 #ff5a66'), { sw: 2 });
    S.E(...T(...H(d * 19, -110)), 2.4 * w * k, 3.4 * k, R6('#000000 #050003 #0c0008 #14000e #200418 #401030'), { sw: 1, outline: false });
    S.set(...T(...H(d * 19 - 1, -112)), '#ffd0d6');
    S.glow.push([...T(...H(d * 19, -110)), 10 * k, '#ff1840']);
  }
  S.P(TP([H(-10, -124), H(10, -124), H(11, -102), H(8, -82), H(5, -68), H(-4, -68), H(-8, -82), H(-11, -102)]), BELLY, { sw: 4 });
  for (let y = -117; y <= -72; y += 6.4) {
    const hw = y < -100 ? 9.6 : y < -84 ? 7.6 : 5;
    S.path(TP([H(-hw, y - 1), H(0, y + 2), H(hw, y - 1)]), BELLY[1], true);
    S.path(TP([H(-hw + 1, y + .4), H(0, y + 3.4), H(hw - 1, y + .4)]), BELLY[5], true);
  }
  /* kepala */
  const open = o.open ? 1 : 0;
  if (open) {
    S.P(TP([[2, -138], [34, -137], [38, -127], [26, -119], [8, -124]]), R6('#1a0006 #360010 #550418 #760a22 #98122e #c42a46'), { sw: 2 });
    S.P(TP([[4, -130], [14, -125], [28, -121], [39, -122], [34, -116], [20, -115], [6, -121]]), SCALE, { tex: scales, sw: 2 });
    S.path(TP([[8, -123], [20, -118], [33, -118]]), BELLY[4], true);
    for (const [x, y] of [[27, -123], [31, -123.6]]) S.P(TP([[x - 1.2, y + .4], [x + 1.4, y], [x + .2, y - 5]]), M.white, { sw: 1 });
  }
  const lift = open ? -4 : 0;
  S.P(TP([[-3, -142 + lift], [3, -151 + lift], [15, -153 + lift], [28, -148 + lift], [41, -140 + lift], [43, -136 + lift], [36, -133 + lift], [22, -133 + lift * .6], [6, -132], [-2, -135]]), SCALE, { tex: scales, sw: 3 });
  S.P(TP([[7, -149 + lift], [18, -149.4 + lift], [28, -143 + lift], [17, -144.6 + lift], [8, -143.6 + lift]]), SCALE, { sw: 1 });
  S.path(TP([[3, -149.6 + lift], [14, -152 + lift], [28, -147 + lift], [39, -140 + lift]]), SCALE[5], true);
  S.path(TP([[8, -135.4 + lift * .6], [22, -135.6 + lift], [36, -135.4 + lift]]), BELLY[4], true);
  const eye = T(21, -142.4 + lift);
  S.E(eye[0], eye[1], 4.6 * k, 3.2 * k, R6('#4a1a00 #8a3a00 #c26a00 #f2a200 #ffd23a #fff6a0'), { sw: 1, oc: hex('#0a0204') });
  for (let j = -2; j <= 2; j++) S.set(eye[0] + 1, eye[1] + j, '#140400');
  S.set(eye[0] - 2, eye[1] - 1, '#ffffff');
  S.path(TP([[13, -147 + lift], [20, -147.4 + lift], [28, -143.4 + lift]]), '#050208');
  S.glow.push([eye[0], eye[1], 13 * k, '#ffb000']);
  if (open) for (const [x, y] of [[33, -133.4], [38, -134]]) {
    S.P(TP([[x - 1.8, y + lift], [x + 1.8, y + lift], [x + .4, y + 7.6 + lift]]), M.white, { sw: 1 });
  }
  S.set(...T(39, -139 + lift), '#05020a'); S.set(...T(40, -139 + lift), '#05020a');
  S.rim('#7a1c62');
}

function drawGolem(S, anim, f) {
  const br = anim === 'idle' ? [0, 1, 2, 1][f % 4] : 0, atk = anim === 'attack', hurt = anim === 'hit';
  const Y = (x, y) => [x + (hurt ? 5 * clamp(-y / 70, 0, 1.2) : atk ? -8 * clamp(-y / 70, 0, 1.2) : 0), y + (y < -28 ? br : 0)];
  const P = pts => pts.map(p => Y(p[0], p[1]));
  const grain = (x, y, idx, R) => hash(x >> 1, y >> 1, 41) < .13 ? R[Math.max(1, idx - 1)] : hash(x, y, 43) < .05 ? R[Math.min(5, idx + 1)] : null;
  const rock = (pts, o = {}) => S.P(P(pts), STONE, Object.assign({ tex: grain, sw: 4, light: 2 }, o));
  const moss = (x, y, n, seed) => { for (let i = 0; i < n; i++) { const p = Y(x + (hash(i, seed, 1) - .5) * 17, y + (hash(seed, i, 2) - .5) * 5); S.E(p[0], p[1], 2 + hash(i, seed, 3) * 2, 1.6 + hash(i, seed, 4), MOSS, { sw: 1, oc: MOSS[1] }); if (i % 3 === 0) S.line(p[0], p[1] + 1, p[0], p[1] + 3 + hash(i, seed, 5) * 4, MOSS[2]); } };
  rock([[16, -62], [30, -66], [40, -52], [30, -42], [18, -48]], { sw: 2 });
  rock([[30, -46], [43, -44], [45, -26], [33, -24]], { sw: 2 });
  rock([[29, -26], [46, -28], [50, -13], [40, -6], [29, -12]]);
  for (const d of [-1, 1]) {
    rock([[d * 8, -34], [d * 22, -34], [d * 24, -16], [d * 7, -15]]);
    rock([[d * 6, -18], [d * 25, -18], [d * 29, -2], [d * 27, 3], [d * 5, 3], [d * 4, -4]]);
    S.path(P([[d * 8, -2], [d * 13, -8], [d * 20, -7]]), STONE[1], true);
  }
  rock([[-19, -44], [19, -44], [15, -28], [0, -24], [-15, -28]]);
  rock([[-30, -66], [-19, -79], [5, -83], [25, -75], [31, -57], [21, -38], [-3, -33], [-23, -39], [-34, -52]], { sw: 6 });
  for (const c of [[[-28, -60], [-19, -57], [-17, -48]], [[27, -64], [17, -60], [19, -49], [11, -43]], [[-8, -82], [-5, -74], [-11, -68]], [[3, -34], [7, -40], [15, -39]]]) {
    S.path(P(c), STONE[0], true); S.path(P(c.map(([x, y]) => [x - 1, y - 1])), STONE[4], true);
  }
  const core = Y(-3, -57);
  const hx2 = r => [0, 1, 2, 3, 4, 5].map(i => [core[0] + Math.cos(i / 6 * TAU) * r, core[1] + Math.sin(i / 6 * TAU) * r]);
  S.P(hx2(10.4), STONE, { sw: 2 });
  S.P(hx2(7), R6('#3a0e00 #7a2400 #b84200 #ee6c06 #ffa028 #ffe080'), { sw: 2 });
  S.E(core[0] - 1, core[1] - 1, 2.8, 2.8, R6('#c86000 #f09000 #ffc030 #ffe070 #fff4b0 #ffffff'), { outline: false });
  S.glow.push([core[0], core[1], 16 + br * 2, '#ff8a14']);
  for (const d of [-1, 1]) S.path(P([[-3 + d * 11, -57], [-3 + d * 17, -55 + d * 3]]), '#e86a0a', true);
  rock([[-17, -91], [-6, -101], [10, -99], [17, -89], [13, -77], [-1, -72], [-16, -78]], { sw: 4 });
  rock([[-18, -91], [-6, -95], [2, -90.6], [10, -94], [15, -90], [9, -86], [1, -85], [-7, -87], [-16, -85]], { sw: 2 });
  for (const [x, w] of [[-12, 7], [3, 6]]) {
    const e = Y(x, -84.6);
    S.stamp(Math.round(e[0]), Math.round(e[1]), hurt ? ['y' + '.'.repeat(w - 2) + 'y', '.' + 'y'.repeat(w - 2) + '.'] : ['w' + 'y'.repeat(w - 1), '.' + 'o'.repeat(w - 2) + '.'], { w: '#fff6c0', y: '#ffd028', o: '#f07a00' });
    S.glow.push([e[0] + w / 2, e[1] + 1, 7, '#ffb000']);
  }
  S.path(P([[-11, -77], [-8, -79], [-5, -76.6], [-2, -79], [1, -76.6], [4, -79], [7, -77]]), STONE[0], true);
  const ax = atk ? -26 : 0, ay = atk ? -18 : 0;
  rock([[-18, -76], [-34, -76], [-43, -62], [-36, -50], [-22, -56]]);
  rock([[-34, -56], [-46 + ax * .4, -54 + ay * .6], [-50 + ax * .6, -34 + ay * .8], [-36 + ax * .3, -32 + ay * .7]], { sw: 3 });
  rock([[-50 + ax, -36 + ay], [-36 + ax, -38 + ay], [-28 + ax, -26 + ay], [-31 + ax, -10 + ay], [-45 + ax, -8 + ay], [-55 + ax, -20 + ay]], { sw: 5 });
  for (const i of [0, 1, 2]) S.path(P([[-52 + ax + i * 7, -17 + ay], [-50 + ax + i * 7, -9.4 + ay]]), STONE[0], true);
  moss(-30, -75, 9, 2); moss(22, -73, 7, 5); moss(-2, -99, 7, 9); moss(-44 + ax, -37 + ay, 4, 13); moss(13, -4, 3, 17);
  S.rim('#0e0a14');
}

function drawMoon(S, blood) {
  const R = blood ? R6('#2c0205 #5a0a0e #861214 #ad2420 #cf3f2c #f06a44') : R6('#7c86b8 #9ea8d4 #bcc5e8 #d9e0f6 #ecf0ff #ffffff');
  S.paint(S.mask().ellipse(0, 0, 34, 34), R, { outline: false, sw: 6, light: 2, tex: (x, y, idx) => { const d = Math.hypot(x + 10, y + 12); const n = hash(x >> 2, y >> 2, 51) + hash(x >> 1, y >> 1, 52) * .5; if (d > 52) return R[1]; if (d > 44) return R[2]; return n < .34 ? R[2] : n > 1.2 ? R[4] : null; } });
  for (const [x, y, r] of [[-12, -10, 8], [10, -15, 4.6], [14, 8, 9.4], [-5, 15, 5.4], [-21, 7, 4], [2, -2, 3], [23, -8, 2.8], [-10, 25, 2.6]]) {
    S.paint(S.mask().ellipse(x, y, r, r * .86), [R[1], R[1], R[1], R[2], R[4], R[4]], { oc: R[4], sw: 0, shade: false });
    S.paint(S.mask().ellipse(x + 1, y + 1, r * .72, r * .6), [R[1], R[1], R[1], R[1], R[1], R[1]], { outline: false, shade: false });
  }
}

function drawHelper(S, P, o) {
  const [hx, hy] = headAt(P), U = (x, y) => up(P, x, y), sk = o.skin, J = o.jacket;
  for (const s of ['l', 'r']) {
    drawLeg(S, P, s, { thigh: M.trousers, shin: M.trousers, r: [5.8, 4.4, 3.4] });
    const f = P[s + 'f'], d = s === 'l' ? -1 : 1;
    drawShoe(S, f, d, M.belt);
    S.C(f[0] - 3.4, f[1] - 3.6, 1.8, f[0] + 3.4, f[1] - 3.6, 1.8, M.fur, { sw: 1 });
  }
  S.P(upx(P, [[-15, -79.6], [-6, -82], [6, -82], [15, -79.6], [16.4, -68], [13.4, -58], [14.4, -46], [-14.4, -46], [-13.4, -58], [-16.4, -68]]), J, { sw: 4 });
  for (const y of [-69, -61, -53]) { S.path(upx(P, [[-14, y - 1], [0, y + .6], [14, y - 1]]), J[1], true); S.path(upx(P, [[-14, y], [0, y + 1.6], [14, y]]), J[4], true); }
  S.path(upx(P, [[0, -79], [0, -47]]), M.silver[4], true);
  S.C(...U(0, -86), 4.2, ...U(0, -80), 4.8, sk);
  for (const side of ['l', 'r']) {
    const [s, e, w] = armPts(P, side);
    S.C(s[0], s[1], 5.8, e[0], e[1], 4.8, J, { sw: 2 }); S.C(e[0], e[1], 4.8, w[0], w[1], 3.6, J, { sw: 2 });
    drawHand(S, w, e, P[side + 'Hand'], M.leather, {}, side);
  }
  S.P(upx(P, [[-9, -86], [9, -86], [10, -80], [0, -76.4], [-10, -80]]), o.scarf, { sw: 2 });
  S.P(upx(P, [[3, -79], [9, -80], [11 + (P.sway || 0), -66], [5 + (P.sway || 0), -65]]), o.scarf, { sw: 2 });
  drawFace(S, hx, hy, { shape: o.shape || 'oval', skin: sk, mouth: 'smile', face: P.face, noseW: 2 });
  S.P([[hx - 10.6, hy - 4], [hx - 11, hy - 9], [hx - 6, hy - 15], [hx, hy - 16.4], [hx + 6, hy - 15], [hx + 11, hy - 9], [hx + 10.6, hy - 4], [hx + 6, hy - 6], [hx - 6, hy - 6]], o.hat, { sw: 3 });
  S.P([[hx - 11.4, hy - 8.6], [hx + 11.4, hy - 8.6], [hx + 11, hy - 4], [hx, hy - 5.4], [hx - 11, hy - 4]], o.hat, { sw: 1 });
  for (let x = -9; x <= 9; x += 3) S.line(hx + x, hy - 8, hx + x, hy - 5.4, o.hat[1], true);
  S.E(hx, hy - 17.4, 3.6, 3.4, M.fur, { sw: 1 });
  const [, , w] = armPts(P, 'r');
  if (o.item === 'ball') S.E(w[0] + 4, w[1] - 3, 4.6, 4.6, R6('#6a7aa0 #a8bcd8 #c8d8ee #e4eefc #f6faff #ffffff'), { sw: 2 });
  if (o.item === 'case') {
    S.P([[w[0] - 7, w[1] + 4], [w[0] + 9, w[1] + 4], [w[0] + 9, w[1] + 16], [w[0] - 7, w[1] + 16]], M.belt, { sw: 3 });
    S.path([[w[0] - 2, w[1] + 4], [w[0] - 1, w[1] + 1], [w[0] + 3, w[1] + 1], [w[0] + 4, w[1] + 4]], M.leather[3]);
    S.stamp(w[0] - 1, w[1] + 8, ['gggg', 'gyyg', 'gggg'], { g: M.gold[3], y: M.gold[5] });
  }
  if (o.item === 'horn') {
    S.P([[w[0] + 1, w[1] - 3], [w[0] + 5, w[1] - 4], [w[0] + 16, w[1] - 10], [w[0] + 16, w[1] + 5], [w[0] + 5, w[1] - .4], [w[0] + 1, w[1] - 1]], M.white, { sw: 3 });
    S.C(w[0] + 16, w[1] - 9.6, 1.4, w[0] + 16, w[1] + 4.6, 1.4, M.red, { sw: 1 });
  }
}
const HELPERS = {
  tim_a: { skin: SKIN.tan, jacket: R6('#022a2e #08474d #0e6068 #157a83 #2698a0 #62c8cc'), hat: M.red, scarf: M.white, item: 'ball' },
  tim_b: { skin: SKIN.brown, jacket: R6('#2a040e #4c0a1a #690f26 #861834 #a82746 #d65a74'), hat: M.navy, scarf: M.straw, item: 'case', shape: 'square' },
  tim_c: { skin: SKIN.fair, jacket: R6('#3a2604 #664408 #8c5f0c #b27c12 #d49b22 #f2c556'), hat: M.green, scarf: M.red, item: 'horn', shape: 'heart' }
};
for (const k in HELPERS) BUDDIES[k] = {
  stance(P) { Object.assign(P, { le: [-22, -61], lw: [-23, -48], lHand: 'fist', re: [22, -61], rw: [25, -51], rHand: 'fist' }); },
  draw(S, P) { drawHelper(S, P, HELPERS[k]); }
};

const CREATURE = {
  bull:  { size: [170, 112, 78, 104], draw: drawBull },
  wolf:  { size: [96, 74, 44, 66], draw: drawWolf },
  crow:  { size: [50, 52, 28, 26], draw: drawCrow },
  golem: { size: [150, 132, 78, 122], draw: drawGolem },
  moon:  { size: [76, 76, 38, 38], draw: (S, a) => drawMoon(S, a === 'blood') },
  sawit: { size: [30, 32, 15, 16], draw(S) { S.C(0, -14, 1.6, 0, -9, 2, M.barkTip, { sw: 1 }); sawitBunch(S, 0, 1, 9, 10, 4); S.rim('#160402'); } },
  buah:  { size: [10, 10, 5, 5], draw(S, a, f) { S.stamp(-2, -3, ['.tt.', 'habb', 'abbc', 'abcc', '.cc.'], Object.assign({ h: '#fff0b0' }, FRUIT[f % 3])); S.rim('#160402'); } },
  pohon: { size: [78, 78, 39, 72], draw(S, a, f) {
    S.P([[-5, 0], [-6.4, -10], [-4, -24], [4, -24], [6.4, -10], [5, 0]], M.bark, { sw: 3 });
    for (let y = -3; y > -23; y -= 4.4) { S.path([[-5.4, y - 2], [0, y + 1], [5.4, y - 2]], M.bark[1], true); S.path([[-4.4, y - 3], [0, y], [4.4, y - 3]], M.bark[4], true); }
    for (const [x, y] of [[-3, 0], [0, 1], [3, 0]]) S.line(x, y, x * 2.4, y + 4, M.bark[2]);
    [[-172, 28, 16], [-145, 30, 8], [-115, 28, 2], [-90, 28, 0], [-65, 28, 2], [-35, 30, 8], [-8, 28, 16]].forEach(([deg, len, droop], i) => {
      const an = deg * Math.PI / 180;
      frond(S, [0, -24], [Math.cos(an) * len * .65, -24 + Math.sin(an) * len * .8 - 7], [Math.cos(an) * len, -24 + Math.sin(an) * len * .75 + droop], i % 2 ? M.leafD : M.leaf, 9, { n: 7 });
    });
    sawitBunch(S, -4.4, -23, 4.4, 5, 5); sawitBunch(S, 5, -22, 4.2, 4.8, 6);
    S.rim('#0a1806'); } },
  daun:  { size: [22, 14, 11, 7], draw(S) { frond(S, [-9, 3], [0, -4], [9, 1], M.leaf, 5, { n: 5 }); S.rim('#0a1806'); } }
};
function renderCreature(name, anim = 'idle', f = 0, raw = false) {
  const key = '#' + name + ':' + anim + ':' + f;
  if (!raw && _cache.has(key)) return _cache.get(key);
  const c = CREATURE[name], S = new Sprite(...c.size);
  c.draw(S, anim, f);
  if (raw) return S;
  const cv = S.toCanvas(); _cache.set(key, cv); return cv;
}
function renderCobra(open, sway, spread, k, raw = false) {
  const sv = [0, 1, 2, 1, 0, -1, -2, -1][sway % 8], key = '~cobra:' + [!!open, sv, spread, k].join(',');
  if (!raw && _cache.has(key)) return _cache.get(key);
  const S = new Sprite(Math.ceil(150 * k), Math.ceil(176 * k), Math.ceil(80 * k), Math.ceil(165 * k));
  drawCobra(S, { open, sway: sv, spread, k });
  if (raw) return S;
  const cv = S.toCanvas(); _cache.set(key, cv); return cv;
}

/* ===== 08-sound.js ===== */
/* ============================================================
   Suara sintetis (WebAudio) — tanpa file audio sama sekali
   ============================================================ */
const SFX = (() => {
  let ac = null, master, echo, noiseBuf, enabled = true;
  function init() {
    if (ac) return ac;
    const C = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    if (!C) return null;
    ac = new C();
    master = ac.createGain(); master.gain.value = .6;
    const comp = ac.createDynamicsCompressor();
    master.connect(comp); comp.connect(ac.destination);
    echo = ac.createGain();
    const dl = ac.createDelay(1), fb = ac.createGain(), lp = ac.createBiquadFilter();
    dl.delayTime.value = .24; fb.gain.value = .36; lp.type = 'lowpass'; lp.frequency.value = 1900;
    echo.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(master);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return ac;
  }
  const out = (node, send) => { node.connect(master); if (send) { const g = ac.createGain(); g.gain.value = send; node.connect(g); g.connect(echo); } };
  function envelope(t, a, v, d, hold = 0) {
    const g = ac.createGain();
    g.gain.setValueAtTime(.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(v, .0002), t + a);
    if (hold) g.gain.setValueAtTime(Math.max(v, .0002), t + a + hold);
    g.gain.exponentialRampToValueAtTime(.0001, t + a + hold + d);
    return g;
  }
  const sweep = (param, t, pts) => { param.setValueAtTime(pts[0][1], t + pts[0][0]); for (let i = 1; i < pts.length; i++) param.exponentialRampToValueAtTime(Math.max(pts[i][1], 1), t + pts[i][0]); };
  function lfo(param, t, rate, depth, dur, type = 'sine') {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.value = rate; g.gain.value = depth; o.connect(g); g.connect(param); o.start(t); o.stop(t + dur);
  }
  function filt(type, f, q = 1) { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }
  function tone({ t, type = 'sine', f = 440, f1, a = .005, d = .2, hold = 0, v = .2, send = 0, lp, vib, am, pts }) {
    const o = ac.createOscillator(); o.type = type;
    const dur = a + hold + d + .05;
    sweep(o.frequency, t, pts || [[0, f], [a + hold + d, f1 || f]]);
    if (vib) lfo(o.frequency, t, vib[0], vib[1], dur);
    const g = envelope(t, a, v, d, hold);
    let last = o;
    if (lp) { const b = filt('lowpass', lp); last.connect(b); last = b; }
    last.connect(g);
    let end = g;
    if (am) { const m = ac.createGain(); m.gain.value = 1 - am[1] / 2; lfo(m.gain, t, am[0], am[1] / 2, dur, 'square'); g.connect(m); end = m; }
    out(end, send); o.start(t); o.stop(t + dur);
  }
  function noise({ t, type = 'lowpass', f = 2000, f1, q = 1, a = .003, d = .2, hold = 0, v = .3, send = 0, am, pts, fl }) {
    const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const b = filt(type, f, q), dur = a + hold + d + .05;
    sweep(b.frequency, t, pts || [[0, f], [a + hold + d, f1 || f]]);
    if (fl) lfo(b.frequency, t, fl[0], fl[1], dur);
    const g = envelope(t, a, v, d, hold);
    s.connect(b); b.connect(g);
    let end = g;
    if (am) { const m = ac.createGain(); m.gain.value = 1 - am[1] / 2; lfo(m.gain, t, am[0], am[1] / 2, dur); g.connect(m); end = m; }
    out(end, send); s.start(t, Math.random() * 1.2); s.stop(t + dur);
  }
  const R = (a, b) => a + Math.random() * (b - a);
  const S = {
    click: t => tone({ t, type: 'square', f: 660, d: .06, v: .06 }),
    swish: t => noise({ t, type: 'bandpass', f: 500, f1: 2600, q: 1.6, a: .04, d: .18, v: .35 }),
    whoosh: t => noise({ t, type: 'bandpass', pts: [[0, 260], [.16, 1600], [.38, 240]], q: 1.4, a: .1, d: .3, v: .45 }),
    thud: t => { tone({ t, f: 170, f1: 48, d: .2, v: .5 }); noise({ t, f: 900, f1: 200, d: .1, v: .35 }); },
    punch: t => { noise({ t, f: 2800, f1: 320, d: .1, v: .55 }); tone({ t, type: 'triangle', f: 150, f1: 58, d: .12, v: .45 }); },
    boom: t => { tone({ t, f: 96, f1: 28, d: .85, v: .75 }); noise({ t, f: 1500, f1: 70, d: .75, v: .65, send: .2 }); },
    leaves: t => noise({ t, type: 'highpass', f: 2600, a: .03, d: .34, v: .2, am: [31, .8] }),
    grow: t => { tone({ t, type: 'triangle', f: 130, f1: 520, a: .05, d: .45, v: .18, vib: [14, 18] }); S.leaves(t + .15); },
    shot: t => { noise({ t, type: 'highpass', f: 2400, d: .035, v: .6 }); noise({ t, f: 7600, f1: 520, d: .17, v: .8 }); tone({ t, type: 'square', f: 170, f1: 36, d: .13, v: .38 }); noise({ t: t + .03, f: 1300, f1: 300, d: .34, v: .16, send: .45 }); },
    ricochet: t => tone({ t, f: 2700, f1: 880, d: .3, v: .09, vib: [34, 120], send: .3 }),
    cock: t => { noise({ t, type: 'bandpass', f: 3100, q: 7, d: .028, v: .5 }); noise({ t: t + .08, type: 'bandpass', f: 2100, q: 7, d: .035, v: .6 }); },
    shell: t => { tone({ t: t + .34, f: 3400, d: .05, v: .045 }); tone({ t: t + .46, f: 3900, d: .04, v: .03 }); },
    charge: (t, o) => { const d = o.dur || .8; tone({ t, type: 'sawtooth', f: 90, f1: 880, a: d * .8, d: .15, v: .13, lp: 2600 }); tone({ t, f: 420, f1: 2000, a: d * .85, d: .12, v: .09, vib: [22, 40] }); },
    laser: t => { tone({ t, type: 'square', f: 1500, f1: 170, d: .55, v: .13, lp: 4200 }); tone({ t, type: 'sawtooth', f: 760, f1: 96, hold: .2, d: .4, v: .15 }); noise({ t, type: 'bandpass', f: 2600, f1: 700, q: 2, hold: .24, d: .34, v: .25, am: [46, .7] }); },
    zap: t => { tone({ t, type: 'square', f: R(2100, 2700), f1: 360, d: .11, v: .09 }); noise({ t, type: 'highpass', f: 3000, d: .06, v: .22 }); },
    teleport: t => { tone({ t, f: 290, f1: 2500, d: .18, v: .15, send: .4 }); tone({ t: t + .09, type: 'triangle', f: 2400, f1: 330, d: .2, v: .13, send: .4 }); noise({ t, type: 'bandpass', f: 900, f1: 5200, q: 5, d: .24, v: .2 }); },
    wind: (t, o) => { const d = o.dur || 2; noise({ t, type: 'bandpass', f: 620, q: 5.5, a: .35, hold: Math.max(0, d - .9), d: .6, v: .5, fl: [1.35, 300] }); noise({ t, type: 'highpass', f: 3400, a: .5, hold: Math.max(0, d - 1.1), d: .6, v: .07, am: [3.3, .7] }); },
    ice: t => { for (let i = 0; i < 6; i++) tone({ t: t + i * .045 + R(0, .02), f: R(2100, 4300), d: .22, v: .055, send: .4 }); },
    shatter: t => { noise({ t, type: 'highpass', f: 2900, d: .3, v: .5 }); for (let i = 0; i < 10; i++) tone({ t: t + R(0, .22), type: 'triangle', f: R(1800, 5200), d: .12, v: .06, send: .3 }); S.thud(t); },
    coin: t => { const k = R(.96, 1.06); tone({ t, type: 'triangle', f: 1760 * k, d: .05, v: .11 }); tone({ t: t + .05, type: 'triangle', f: 2637 * k, d: .24, v: .1, send: .2 }); },
    bill: t => noise({ t, type: 'bandpass', f: R(2400, 4200), q: 1.2, a: .02, d: .12, v: .16, am: [40, .9] }),
    alarm: t => { for (let i = 0; i < 6; i++) tone({ t: t + i * .19, type: 'square', f: i % 2 ? 554 : 740, hold: .12, d: .05, v: .075, lp: 2400 }); tone({ t, type: 'sawtooth', f: 150, f1: 42, a: .05, hold: .5, d: .7, v: .2, lp: 700 }); },
    crash: t => { [880, 740, 587, 466, 349, 262, 175].forEach((f, i) => tone({ t: t + i * .075, type: 'square', f, f1: f * .93, d: .1, v: .075 })); S.thud(t + .55); },
    whistle: t => { tone({ t, f: 2150, d: .13, hold: .03, v: .14, vib: [38, 90] }); tone({ t: t + .2, pts: [[0, 2100], [.08, 2750], [.42, 2700]], hold: .2, d: .12, v: .15, vib: [38, 110], send: .25 }); },
    pop: t => { tone({ t, f: 360, f1: 920, d: .07, v: .2 }); noise({ t, f: 2400, f1: 500, d: .13, v: .22 }); },
    megaphone: t => { for (let i = 0; i < 3; i++) tone({ t: t + i * .12, type: 'sawtooth', f: 430, f1: 390, hold: .05, d: .06, v: .13, lp: 1800 }); },
    moo: (t, o) => {
      const p = o.pitch || 1;
      const shape = [[0, 90 * p], [.24, 134 * p], [.72, 122 * p], [1.35, 76 * p]];
      const o1 = ac.createOscillator(), o2 = ac.createOscillator(), mix = ac.createGain(), lp = filt('lowpass', 480, 6), g = envelope(t, .13, .62, .45, .78), g2 = ac.createGain();
      o1.type = 'sawtooth'; o2.type = 'square'; g2.gain.value = .35;
      sweep(o1.frequency, t, shape); sweep(o2.frequency, t, shape.map(([a, f]) => [a, f * .503]));
      lfo(o1.frequency, t, 6.6, 3.4, 1.45); sweep(lp.frequency, t, [[0, 300], [.3, 900], [.8, 760], [1.35, 300]]);
      o1.connect(mix); o2.connect(g2); g2.connect(mix); mix.connect(lp); lp.connect(g); out(g, .22);
      o1.start(t); o2.start(t); o1.stop(t + 1.5); o2.stop(t + 1.5);
      noise({ t, type: 'bandpass', f: 430, q: 2.4, a: .15, hold: .6, d: .4, v: .17 });
    },
    snort: t => { for (let i = 0; i < 2; i++) { noise({ t: t + i * .17, type: 'bandpass', f: 720, f1: 420, q: 1.3, a: .012, d: .12, v: .55 }); tone({ t: t + i * .17, type: 'sawtooth', f: 96, f1: 66, d: .1, v: .12, lp: 500 }); } },
    hoof: (t, o) => { const n = o.n || 4; for (let i = 0; i < n; i++) [0, .085, .15].forEach((k, j) => { const at = t + i * .3 + k; tone({ t: at, f: j === 2 ? 140 : 112, f1: 52, d: .07, v: .34 }); noise({ t: at, type: 'bandpass', f: 1100, q: 1.4, d: .035, v: .2 }); }); },
    rumble: (t, o) => { const d = o.dur || 1.5; noise({ t, f: 150, a: .25, hold: Math.max(0, d - .7), d: .45, v: .75, am: [13, .6] }); tone({ t, type: 'triangle', f: 46, f1: 38, a: .2, hold: Math.max(0, d - .6), d: .4, v: .3 }); },
    crow: (t, o) => {
      const n = o.n || 2;
      for (let i = 0; i < n; i++) {
        const at = t + i * .3 + R(0, .04), k = R(.9, 1.12);
        const os = ac.createOscillator(), bp = filt('bandpass', 1350 * k, 2.8), g = envelope(at, .018, .5, .13, .08), am = ac.createGain();
        os.type = 'sawtooth'; sweep(os.frequency, at, [[0, 500 * k], [.05, 610 * k], [.23, 420 * k]]);
        am.gain.value = .65; lfo(am.gain, at, 62, .35, .28, 'square');
        os.connect(bp); bp.connect(g); g.connect(am); out(am, .24); os.start(at); os.stop(at + .3);
        noise({ t: at, type: 'bandpass', f: 1750 * k, f1: 1250 * k, q: 3.6, a: .02, hold: .07, d: .13, v: .26 });
      }
    },
    howl: (t, o) => {
      const voice = (at, p, v) => {
        const a = ac.createOscillator(), b = ac.createOscillator(), lp = filt('lowpass', 1500, 1), g = envelope(at, .28, v, .75, 1.25), bg = ac.createGain();
        a.type = 'triangle'; b.type = 'sawtooth'; bg.gain.value = .16;
        const shape = [[0, 300 * p], [.42, 590 * p], [1.05, 632 * p], [1.6, 600 * p], [2.28, 392 * p]];
        sweep(a.frequency, at, shape); sweep(b.frequency, at, shape.map(([k, f]) => [k, f * 1.004]));
        lfo(a.frequency, at + .45, 5.3, 9 * p, 1.8); lfo(b.frequency, at + .45, 5.3, 9 * p, 1.8);
        a.connect(lp); b.connect(bg); bg.connect(lp); lp.connect(g); out(g, .55); a.start(at); b.start(at); a.stop(at + 2.4); b.stop(at + 2.4);
        noise({ t: at, type: 'bandpass', pts: [[0, 600], [.42, 1200], [2.2, 760]], q: 8, a: .3, hold: 1.2, d: .6, v: .1 });
      };
      voice(t, 1, .3);
      if (o.pack) { voice(t + .38, 1.17, .17); voice(t + .72, .84, .15); }
    },
    growl: t => { tone({ t, type: 'sawtooth', f: 74, f1: 58, a: .06, hold: .22, d: .2, v: .27, lp: 620, am: [29, .85] }); noise({ t, type: 'bandpass', f: 360, q: 2, a: .05, hold: .2, d: .2, v: .25, am: [29, .8] }); },
    hiss: (t, o) => { const d = o.dur || 1.1; noise({ t, type: 'highpass', f: 4300, a: .14, hold: Math.max(0, d - .55), d: .38, v: .38, am: [19, .35] }); noise({ t, type: 'bandpass', f: 6400, f1: 5200, q: 2.4, a: .1, hold: Math.max(0, d - .5), d: .36, v: .3, send: .25 }); },
    lash: t => { noise({ t, type: 'bandpass', pts: [[0, 700], [.09, 4200], [.12, 900]], q: 2.2, a: .02, hold: .05, d: .06, v: .5 }); noise({ t: t + .1, type: 'highpass', f: 2600, a: .001, d: .045, v: .75, send: .35 }); tone({ t: t + .1, type: 'triangle', f: 210, f1: 62, d: .1, v: .35 }); },
    venom: t => { for (let i = 0; i < 12; i++) tone({ t: t + i * .055 + R(0, .02), f: R(190, 420), f1: R(560, 900), d: .055, v: .085 }); },
    dark: t => { tone({ t, type: 'sawtooth', f: 58, f1: 118, a: .25, d: .75, v: .26, lp: 620, send: .3 }); tone({ t, type: 'sawtooth', f: 61, f1: 111, a: .25, d: .75, v: .2, lp: 560 }); noise({ t, type: 'bandpass', f: 190, f1: 760, q: 1.3, a: .3, d: .6, v: .4 }); },
    slash: t => { noise({ t, type: 'bandpass', f: 5200, f1: 900, q: 2.2, d: .16, v: .55 }); tone({ t, type: 'sawtooth', f: 920, f1: 120, d: .13, v: .09, send: .3 }); },
    drone: (t, o) => { const d = o.dur || 2.4; for (const f of [55, 55.7, 82.4]) tone({ t, type: 'sawtooth', f, a: .5, hold: Math.max(0, d - 1.2), d: .7, v: .09, lp: 460, send: .2 }); },
    bell: t => { [[196, .22], [196 * 2.76, .08], [196 * 5.4, .035], [98, .15]].forEach(([f, v]) => tone({ t, f, d: 2.2, v, send: .4 })); },
    heartbeat: t => { for (let i = 0; i < 2; i++) { tone({ t: t + i * .62, f: 72, f1: 44, d: .13, v: .55 }); tone({ t: t + i * .62 + .17, f: 62, f1: 40, d: .15, v: .4 }); } },
    riser: (t, o) => { const d = o.dur || 1.1; tone({ t, type: 'sawtooth', f: 52, f1: 240, a: d * .9, d: .12, v: .17, lp: 1500 }); noise({ t, type: 'highpass', f: 600, f1: 5200, a: d * .92, d: .1, v: .22 }); },
    hitstar: t => tone({ t, type: 'square', f: R(500, 700), f1: 190, d: .07, v: .06 }),
    ko: t => { S.boom(t); [523, 415, 330, 262].forEach((f, i) => tone({ t: t + .1 + i * .11, type: 'square', f, d: .16, v: .08, send: .3 })); },
    win: t => { [392, 494, 587, 784, 587, 784].forEach((f, i) => tone({ t: t + i * .12, type: 'square', f, hold: i === 5 ? .22 : .02, d: .14, v: .075, send: .25 })); },
    lose: t => { [330, 294, 247, 196].forEach((f, i) => tone({ t: t + i * .2, type: 'triangle', f, d: .3, v: .2, send: .3 })); },
    hurt: t => { tone({ t, type: 'square', f: 230, f1: 90, d: .18, v: .11 }); noise({ t, f: 1400, f1: 300, d: .14, v: .35 }); }
  };
  return {
    get enabled() { return enabled; },
    set enabled(v) { enabled = !!v; if (master) master.gain.value = enabled ? .6 : 0; },
    names: Object.keys(S),
    unlock() { const c = init(); if (c && c.state === 'suspended') c.resume(); },
    play(name, o = {}) {
      if (!enabled || !S[name]) return;
      const c = init(); if (!c) return;
      if (c.state === 'suspended') c.resume();
      try { S[name](c.currentTime + .01 + (o.delay || 0), o); } catch (e) { console.warn('suara gagal:', name, e.message); }
    }
  };
})();

/* ===== 09-stage.js ===== */
/* ============================================================
   Panggung: waktu, aktor, partikel, cahaya, kamera
   ============================================================ */
const CANCEL = { dibatalkan: true };
/* untuk animasi yang boleh tidak ditunggu: pembatalan bukan error, error lain tetap dicatat */
const quiet = p => { p.catch(e => { if (e !== CANCEL) console.error(e); }); return p; };
const rnd = (a, b) => a + Math.random() * (b - a);
const rndI = (a, b) => Math.floor(rnd(a, b + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const linear = t => t;
const easeIn = t => t * t;
const rgba = (h, a) => { const n = parseInt(h.slice(1, 7), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; };
const quad = (a, c, b, t) => [lerp(lerp(a[0], c[0], t), lerp(c[0], b[0], t), t), lerp(lerp(a[1], c[1], t), lerp(c[1], b[1], t), t)];
const curvePts = (a, c, b, n = 12) => Array.from({ length: n + 1 }, (_, i) => quad(a, c, b, i / n));

/* ---------- bentuk pixel langsung di kanvas ---------- */
function pxDisc(g, x, y, r, c) {
  if (c) g.fillStyle = c;
  if (r < .9) { g.fillRect(Math.round(x - .5), Math.round(y - .5), 1, 1); return; }
  const r2 = r * r, y1 = Math.ceil(y + r);
  for (let iy = Math.floor(y - r); iy < y1; iy++) {
    const dy = iy + .5 - y, w = r2 - dy * dy;
    if (w <= 0) continue;
    const half = Math.sqrt(w), a = Math.round(x - half), b = Math.round(x + half);
    if (b > a) g.fillRect(a, iy, b - a, 1);
  }
}
function pxEllipse(g, x, y, rx, ry, c) {
  if (c) g.fillStyle = c;
  const y1 = Math.ceil(y + ry);
  for (let iy = Math.floor(y - ry); iy < y1; iy++) {
    const dy = (iy + .5 - y) / Math.max(ry, .01), w = 1 - dy * dy;
    if (w <= 0) continue;
    const half = Math.sqrt(w) * rx, a = Math.round(x - half), b = Math.round(x + half);
    if (b > a) g.fillRect(a, iy, b - a, 1);
  }
}
function pxRing(g, x, y, r, th, c, sy = 1) {
  if (c) g.fillStyle = c;
  const ri = Math.max(0, r - th), ry = r * sy, y1 = Math.ceil(y + ry);
  for (let iy = Math.floor(y - ry); iy < y1; iy++) {
    const dy = (iy + .5 - y) / sy, wo = r * r - dy * dy;
    if (wo <= 0) continue;
    const ho = Math.sqrt(wo), wi = ri * ri - dy * dy, hi = wi > 0 ? Math.sqrt(wi) : 0;
    const a = Math.round(x - ho), b = Math.round(x - hi), cc = Math.round(x + hi), d = Math.round(x + ho);
    if (!hi) { if (d > a) g.fillRect(a, iy, d - a, 1); continue; }
    if (b > a) g.fillRect(a, iy, b - a, 1);
    if (d > cc) g.fillRect(cc, iy, d - cc, 1);
  }
}
function pxLine(g, x0, y0, x1, y1, w, c) {
  if (c) g.fillStyle = c;
  const dx = x1 - x0, dy = y1 - y0, n = Math.min(500, Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)))));
  const s = Math.max(1, Math.round(w || 1)), o = s / 2;
  for (let i = 0; i <= n; i++) { const t = i / n; g.fillRect(Math.round(x0 + dx * t - o), Math.round(y0 + dy * t - o), s, s); }
}
/* garis meruncing: lidah, sulur, duri cahaya */
function pxTaper(g, pts, w0, w1, c) {
  if (c) g.fillStyle = c;
  const n = pts.length - 1;
  for (let i = 0; i < n; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1], len = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay)));
    for (let j = 0; j <= len; j++) {
      const u = j / len;
      pxDisc(g, lerp(ax, bx, u), lerp(ay, by, u), lerp(w0, w1, (i + u) / n) / 2);
    }
  }
}
/* lidah api: dipakai untuk api hitam menyala */
function drawFlame(g, x, y, r, outer, inner, t, seed) {
  const sway = Math.sin(t * 13 + seed) * r * .5;
  pxDisc(g, x, y, r, outer);
  for (let i = 1; i <= 4; i++) { const k = i / 4; pxDisc(g, x + sway * k * k * 1.8, y - r * 1.9 * k, r * (1 - k * .86), outer); }
  pxDisc(g, x, y + r * .16, r * .66, inner);
  pxDisc(g, x + sway * .25, y - r * .55, r * .4, inner);
}
function drawRot(g, img, x, y, rot = 0, sc = 1, flip = false, sy = 1) {
  g.save(); g.translate(Math.round(x), Math.round(y)); if (rot) g.rotate(rot); g.scale(flip ? -sc : sc, sc * sy);
  g.drawImage(img, -(img.ox ?? img.width >> 1), -(img.oy ?? img.height >> 1)); g.restore();
}

const _glowCache = new Map();
function glowSprite(color) {
  let c = _glowCache.get(color);
  if (c) return c;
  c = mkCanvas(64, 64);
  const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, rgba(color, .8)); gr.addColorStop(.28, rgba(color, .36)); gr.addColorStop(.62, rgba(color, .1)); gr.addColorStop(1, rgba(color, 0));
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  _glowCache.set(color, c);
  return c;
}
/* siluet berwarna (kilat putih, beku, racun, bayangan) */
let _tintCv = null;
function tinted(img, color, amt = 1) {
  if (!_tintCv) _tintCv = mkCanvas(200, 200);
  if (_tintCv.width < img.width || _tintCv.height < img.height) { _tintCv.width = Math.max(_tintCv.width, img.width); _tintCv.height = Math.max(_tintCv.height, img.height); }
  const g = _tintCv.getContext('2d');
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, _tintCv.width, _tintCv.height);
  g.drawImage(img, 0, 0);
  g.globalCompositeOperation = 'source-atop'; g.globalAlpha = amt; g.fillStyle = color; g.fillRect(0, 0, img.width, img.height);
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  return _tintCv;
}
function pxPoly(g, pts, c) {
  if (c) g.fillStyle = c;
  let mn = 1e9, mx = -1e9;
  for (const p of pts) { if (p[1] < mn) mn = p[1]; if (p[1] > mx) mx = p[1]; }
  for (let y = Math.floor(mn); y <= mx; y++) {
    const cy = y + .5, xs = [];
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if ((yi > cy) !== (yj > cy)) xs.push(xi + (cy - yi) / (yj - yi) * (xj - xi));
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) { const a = Math.round(xs[k]), b = Math.round(xs[k + 1]); if (b > a) g.fillRect(a, y, b - a, 1); }
  }
}
function bakeTint(img, color, amt) {
  const c = mkCanvas(img.width, img.height), g = c.getContext('2d');
  g.drawImage(tinted(img, color, amt), 0, 0);
  c.ox = img.ox; c.oy = img.oy;
  return c;
}
/* salinan siluet berwarna yang disimpan (tidak berubah) */
function silhouette(img, color) {
  const c = mkCanvas(img.width, img.height), g = c.getContext('2d');
  g.drawImage(img, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height);
  c.ox = img.ox; c.oy = img.oy;
  return c;
}
/* garis tepi setebal r di luar sprite (untuk aura menyala); disimpan per frame */
const _rimCache = new WeakMap();
function rimImage(img, color, r) {
  let m = _rimCache.get(img);
  if (!m) _rimCache.set(img, m = new Map());
  const key = color + r;
  let c = m.get(key);
  if (c) return c;
  c = mkCanvas(img.width + r * 2, img.height + r * 2);
  const g = c.getContext('2d'), sil = silhouette(img, color);
  for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8; g.drawImage(sil, r + Math.round(Math.cos(a) * r), r + Math.round(Math.sin(a) * r)); }
  g.globalCompositeOperation = 'destination-out'; g.drawImage(img, r, r);
  c.ox = img.ox + r; c.oy = img.oy + r;
  m.set(key, c);
  return c;
}

let _feathers = null;
function featherSprites() {
  if (_feathers) return _feathers;
  const violet = R6('#14021c #2a0838 #3f0f55 #571a72 #7c2e9c #c06ae8');
  _feathers = [0, 1, 2].map(v => {
    const S = new Sprite(28, 16, 14, 8), col = v === 2 ? violet : CROW;
    S.P([[-8, 0], [-5, -3.4], [1, -4.4 + v * .4], [7, -2.6], [12, 0], [7, 1.8], [0, 3.2 - v * .3], [-6, 2.2]], col, { sw: 2 });
    S.line(-12, 1.4, 10, -.4, v === 2 ? '#e0a0ff' : '#7a72c8');
    S.line(-3, -.2, 0, -3.4, col[1], true); S.line(2, -.4, 5, -3, col[1], true); S.line(-1, .4, 2, 2.8, col[1], true);
    S.rim(v === 2 ? '#a64ae0' : '#4a3492');
    return S.toCanvas();
  });
  return _feathers;
}
let _weed = null;
function tumbleweedSprite() {
  if (_weed) return _weed;
  const S = new Sprite(32, 32, 16, 16), cols = ['#6b4a22', '#8a6430', '#a8803e', '#c99f55'];
  for (let i = 0; i < 30; i++) {
    const a = hash(i, 1, 7) * TAU, b = hash(i, 2, 7) * TAU, r = 7 + hash(i, 3, 7) * 5;
    const p0 = [Math.cos(a) * r, Math.sin(a) * r], p1 = [Math.cos(b) * r, Math.sin(b) * r];
    S.path(curvePts(p0, [(p0[0] + p1[0]) / 2 + (hash(i, 4, 7) - .5) * 12, (p0[1] + p1[1]) / 2 + (hash(i, 5, 7) - .5) * 12], p1, 6), cols[i % 4]);
  }
  S.rim('#2a1a0a');
  return (_weed = S.toCanvas());
}

/* jumlah frame & kecepatan animasi makhluk */
const CANIM = {
  bull: { idle: [4, 5], run: [6, 15], charge: [6, 11], rear: [6, 9] },
  wolf: { idle: [6, 5], run: [6, 16], howl: [6, 5], leap: [1, 1] },
  golem: { idle: [4, 4], attack: [1, 1], hit: [1, 1] }
};

class Actor {
  constructor(o) {
    Object.assign(this, {
      kind: 'hero', id: null, img: null, x: 0, y: 0, z: 10, dx: 0, dy: 0, flip: false, alpha: 1, visible: true,
      scale: 1, sx: 1, sy: 1, rot: 0, anim: 'idle', t: 0, speed: 1, tint: null, tintA: 0, flash: 0, knock: 0, clipY: null,
      shadow: 1, sw: 22, glowK: 1, glitch: 0, hurtT: 0, h: 96, temp: true, persist: false, onUpdate: null
    }, o);
  }
  set(anim, speed = 1, restart = true) { if (restart || this.anim !== anim) this.t = 0; this.anim = anim; this.speed = speed; return this; }
  frame() {
    if (this.kind === 'creature') {
      const m = (CANIM[this.id] || {})[this.anim] || [1, 1];
      return Math.floor(this.t * m[1]) % m[0];
    }
    const A = ANIM[this.anim] || ANIM.idle, f = Math.floor(this.t * A.fps);
    return A.loop ? f % A.frames : Math.min(f, A.frames - 1);
  }
  image() {
    if (this.img) return typeof this.img === 'function' ? this.img(this) : this.img;
    if (this.kind === 'creature') return renderCreature(this.id, this.anim, this.frame());
    return renderSprite(this.id, this.anim, this.frame());
  }
}

/* monster dari data grid (format: baris teks + warna) */
function monsterCanvas(spec) {
  const rows = spec.rows, cols = Math.max(...rows.map(r => r.length));
  const s = spec.scale || clamp(Math.floor(Math.min(104 / rows.length, 120 / cols)), 3, 8);
  const S = new Sprite(cols * s + 4, rows.length * s + 4, (cols * s + 4) >> 1, rows.length * s + 2);
  const pal = Object.assign({ w: '#ffffff', d: '#16203a' }, spec.colors);
  const at = (i, j) => { const r = rows[j]; if (!r) return '.'; const c = r[spec.flip ? cols - 1 - i : i]; return c === undefined ? '.' : c; };
  for (let j = 0; j < rows.length; j++) for (let i = 0; i < cols; i++) {
    const c = at(i, j); if (!pal[c]) continue;
    const base = hex(pal[c]), flat = c === 'w' || c === 'd';
    for (let b = 0; b < s; b++) for (let a = 0; a < s; a++) {
      let k = 1;
      if (!flat) {
        if (b < 2 && at(i, j - 1) === '.') k = 1.28;
        else if (b >= s - 2 && at(i, j + 1) === '.') k = .66;
        else if (a >= s - 1 && at(i + 1, j) === '.') k = .74;
        else if (a < 1 && at(i - 1, j) === '.') k = 1.16;
        else if (hash(i * s + a, j * s + b, 61) < .07) k = .88;
      }
      S.d[(j * s + b + 2) * S.w + i * s + a + 2] = k === 1 ? base : mulC(base, k);
    }
  }
  S.rim('#0a0814'); S.rim('#0a0814');
  return S.toCanvas();
}
function opaqueBox(img) {
  const w = img.width, h = img.height, d = img.getContext('2d').getImageData(0, 0, w, h).data;
  let x0 = w, x1 = 0, y0 = h;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 60) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; }
  return { w: Math.max(10, x1 - x0), h: Math.max(10, img.oy - y0) };
}

class Stage {
  constructor(canvas, opts = {}) {
    this.cv = canvas;
    this.mirror = !!opts.mirror; this.themeOv = opts.theme || null;
    this.W = opts.width || 400; this.H = opts.height || 225;
    this.ground = this.H - (opts.groundPad || 22);
    this.homeX = Math.round(this.W * .24); this.foeX = Math.round(this.W * .75);
    canvas.width = this.W; canvas.height = this.H;
    canvas.style.imageRendering = 'pixelated';
    this.out = canvas.getContext('2d');
    const mk = (w, h) => { const c = mkCanvas(w, h); return [c, c.getContext('2d')]; };
    [this.world, this.wg] = mk(this.W, this.H);
    [this.em, this.eg] = mk(this.W, this.H);
    [this.b4, this.b4g] = mk(this.W >> 2, this.H >> 2);
    [this.b8, this.b8g] = mk(this.W >> 3, this.H >> 3);
    this.parts = []; this.fxs = []; this.glows = []; this.actors = [];
    this.timers = []; this.tweens = [];
    this.time = 0; this.q = opts.quality || 1; this.fixedQ = !!opts.quality; this._avg = 1 / 60; this._acc = {};
    this.fx = { dim: 0, lb: 0, flash: 0, flashColor: '#ffffff', tint: 0, tintColor: '#000000', tintMode: 'source-over', vig: 0, vigColor: '#000000' };
    this.cam = { z: 1, x: this.W / 2, y: this.H / 2 };
    this.shakeT = 0; this.shakeDur = 1; this.shakeMag = 0;
    this.banner = null; this.cut = null; this.busy = false; this.token = null; this.running = false;
    this._vigs = new Map();
    this.hero = new Actor({ kind: 'hero', id: 'paroro', x: this.homeX, y: this.ground, z: 20, temp: false });
    this.enemy = new Actor({ kind: 'creature', id: 'golem', x: this.foeX, y: this.ground, z: 10, temp: false, sw: 36 });
    this.actors = [this.hero, this.enemy];
    this.setEnemy(opts.enemy || 'golem');
    if (opts.foeHero) this.setEnemyHero(opts.foeHero);
    this.setHero(opts.hero || 'paroro', true);
    this.render();
    if (opts.auto !== false) this.start();
  }

  /* ---------- putaran waktu ---------- */
  start() {
    if (this.running || typeof requestAnimationFrame === 'undefined') return;
    this.running = true;
    let last = performance.now();
    const loop = now => {
      if (!this.running) return;
      this._raf = requestAnimationFrame(loop);
      const dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now;
      if (document.hidden || !this.cv.isConnected || !this.cv.getClientRects().length) return;
      if (!this.fixedQ) {
        this._avg = this._avg * .96 + dt * .04;
        if (this._avg > .037) this.q = .5; else if (this._avg < .024) this.q = 1;
      }
      this.step(dt);
    };
    this._raf = requestAnimationFrame(loop);
  }
  destroy() { this.running = false; if (this._raf) cancelAnimationFrame(this._raf); this.cancel(); }
  /* siapkan sprite sedikit demi sedikit supaya tidak patah-patah saat pertama dipakai */
  prewarm(id) {
    const H = HEROES[id], jobs = [], seen = new Set();
    const job = (key, fn) => { if (!seen.has(key)) { seen.add(key); jobs.push(fn); } };
    const w = {
      sprite: (sid, ...anims) => { for (const a of anims) for (let f = 0; f < ANIM[a].frames; f++) job(sid + a + f, () => renderSprite(sid, a, f)); },
      creature: (name, anim, n = CANIM[name] && CANIM[name][anim] ? CANIM[name][anim][0] : 1) => { for (let f = 0; f < n; f++) job('#' + name + anim + f, () => renderCreature(name, anim, f)); },
      job: (key, fn) => job(key, fn)
    };
    w.sprite(id, 'idle', 'cast', 'attack', 'win', 'hurt', ...(H.warmAnims || []));
    if (H.aura) for (let f = 0; f < ANIM.idle.frames; f++) job('rim' + f, () => { const img = renderSprite(id, 'idle', f); for (const [c, r] of [[H.aura.glow, 6], [H.aura.glow, 7], [H.aura.glow, 4], [H.aura.core, 3]]) rimImage(img, c, r); });
    if (H.warm) H.warm(w, this);
    this._warm = jobs.concat(this._foeJobs || []);
  }
  _prewarmStep() {
    const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
    do { this._warm.shift()(); } while (this._warm.length && performance.now() - t0 < 3);
  }
  step(dt) {
    this.time += dt;
    if (this._warm && this._warm.length) this._prewarmStep();
    this._tick(dt);
    for (const a of this.actors) {
      a.t += dt * a.speed;
      if (a.flash > 0) a.flash = Math.max(0, a.flash - dt * 5.5);
      if (a.knock) { a.knock *= Math.exp(-dt * 9); if (Math.abs(a.knock) < .3) a.knock = 0; }
      if (a.hurtT > 0) { a.hurtT -= dt; if (a.hurtT <= 0 && (a.anim === 'hit' || (a === this.enemy && a.anim === 'hurt' && !a.dead))) a.set('idle'); }
      if (a.onUpdate) a.onUpdate(a, dt);
    }
    this._particles(dt);
    if (this.fx.flash > 0) this.fx.flash = Math.max(0, this.fx.flash - dt * 3);
    if (this.shakeT > 0) this.shakeT -= dt;
    if (this.banner && (this.banner.t += dt) >= this.banner.dur) this.banner = null;
    if (this.cut && (this.cut.t += dt) >= this.cut.dur) this.cut = null;
    const amb = HEROES[this.heroId] && HEROES[this.heroId].ambient;
    if (amb) amb(this, dt);
    this.render();
  }
  wait(sec) { return quiet(new Promise((res, rej) => this.timers.push({ left: sec, res, rej }))); }
  tween(dur, fn, ez = ease) {
    return quiet(new Promise((res, rej) => { this.tweens.push({ t: 0, dur: Math.max(.001, dur), fn, ez, res, rej }); fn(ez(0), 0); }));
  }
  _tick(dt) {
    const T = this.timers; this.timers = [];
    for (const t of T) { t.left -= dt; if (t.left <= 0) t.res(); else this.timers.push(t); }
    const W = this.tweens; this.tweens = [];
    for (const w of W) {
      w.t += dt;
      const k = clamp(w.t / w.dur, 0, 1);
      try { w.fn(w.ez(k), k); } catch (e) { w.rej(e); continue; }
      if (k >= 1) w.res(); else this.tweens.push(w);
    }
  }
  cancel() {
    const list = this.timers.concat(this.tweens);
    this.timers = []; this.tweens = [];
    for (const p of list) p.rej(CANCEL);
  }
  /* jalankan urutan paralel dengan aman */
  fork(fn) { return quiet((async () => fn())()); }
  every(key, perSec, dt) {
    let a = (this._acc[key] || 0) + perSec * dt * this.q, n = 0;
    while (a >= 1) { a -= 1; n++; }
    this._acc[key] = a;
    return n;
  }

  /* ---------- efek dasar ---------- */
  glow(x, y, r, color, a = 1) { this.glows.push({ x, y, r, color, a }); }
  flash(color = '#ffffff', a = .8) { if (a >= this.fx.flash) { this.fx.flash = a; this.fx.flashColor = color; } }
  shake(mag, dur = .2) { const cur = this.shakeT > 0 ? this.shakeMag * (this.shakeT / this.shakeDur) : 0; if (mag >= cur) { this.shakeMag = mag; this.shakeT = dur; this.shakeDur = dur; } }
  sfx(name, o) { SFX.play(name, o); }
  fade(prop, to, dur) { const from = this.fx[prop]; return this.tween(dur, k => { this.fx[prop] = lerp(from, to, k); }); }
  zoom(z, x, y, dur) { const c = this.cam, z0 = c.z, x0 = c.x, y0 = c.y; return this.tween(dur, k => { c.z = lerp(z0, z, k); c.x = lerp(x0, x, k); c.y = lerp(y0, y, k); }); }

  spawn(p) {
    const q = Object.assign({ type: 'px', x: 0, y: 0, vx: 0, vy: 0, g: 0, drag: 0, life: 1, age: 0, delay: 0, s: 1, color: '#ffffff', layer: 'front', alpha: 1, fadeAt: .6, rot: 0, vr: 0, seed: Math.random() * 99 }, p);
    if (this.parts.length > (this.q > .7 ? 1500 : 800)) this.parts.splice(0, 40);
    this.parts.push(q);
    return q;
  }
  burst(x, y, o = {}) {
    const n = Math.max(1, Math.round((o.n || 10) * this.q));
    for (let i = 0; i < n; i++) {
      const ang = rnd(o.a0 ?? 0, o.a1 ?? TAU), v = rnd(o.v0 ?? 40, o.v1 ?? 160);
      const p = {
        type: o.type || 'spark', x: x + rnd(-(o.jx || 0), o.jx || 0), y: y + rnd(-(o.jy || 0), o.jy || 0),
        vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, g: o.g || 0, drag: o.drag ?? 3, life: rnd(o.l0 ?? .22, o.l1 ?? .55),
        s: Array.isArray(o.s) ? rndI(o.s[0], o.s[1]) : (o.s || 1),
        color: Array.isArray(o.color) ? pick(o.color) : (o.color || '#ffffff'), layer: o.layer || 'front',
        alpha: o.alpha ?? 1, fadeAt: o.fadeAt ?? .5, rot: o.vr ? rnd(0, TAU) : 0, vr: o.vr ? rnd(-o.vr, o.vr) : 0
      };
      for (const k of ['em', 'glow', 'len', 'floor', 'bounce', 'name', 'frames', 'fps', 'inner', 'grow', 'sc', 'glowColor']) if (o[k] !== undefined) p[k] = o[k];
      if (o.img) p.img = Array.isArray(o.img) ? pick(o.img) : o.img;
      if (o.fr !== undefined) p.f = rndI(0, o.fr - 1);
      this.spawn(p);
    }
  }
  dust(x, y, n = 6, o = {}) {
    for (let i = 0; i < Math.max(1, Math.round(n * this.q)); i++)
      this.spawn({ type: 'smoke', x: x + rnd(-6, 6), y: y + rnd(-3, 1), vx: rnd(-34, 34) + (o.vx || 0), vy: rnd(-28, -4), drag: 2.4, life: rnd(.35, .85), s: rnd(1, 2.6), grow: rnd(3, 7), color: pick(o.colors || ['#b89a7a', '#9c7f62', '#d2b894']), layer: o.layer || 'front' });
  }
  smoke(x, y, n, colors, o = {}) {
    for (let i = 0; i < Math.max(1, Math.round(n * this.q)); i++)
      this.spawn({ type: 'smoke', x: x + rnd(-(o.jx ?? 8), o.jx ?? 8), y: y + rnd(-(o.jy ?? 8), o.jy ?? 8), vx: rnd(-26, 26), vy: rnd(-40, -8), drag: 2, life: rnd(.45, 1), s: rnd(1.5, 4), grow: rnd(4, 10), color: pick(colors), layer: o.layer || 'front' });
  }
  say(x, y, text, color = '#ffffff', sc = 1, o = {}) {
    const half = textW(text, sc + 1) / 2 + 4;
    return this.spawn({ type: 'text', x: clamp(x, half, this.W - half), y: clamp(y, 12, this.H - 30), vy: o.vy ?? -26, drag: 2.6, life: o.life || .85, text, color, sc, layer: 'ui', fadeAt: .7 });
  }
  slash(x, y, o = {}) {
    return this.spawn({ type: 'slash', x, y, r: o.r || 24, a0: o.a0 ?? -2.3, a1: o.a1 ?? .6, th: o.th || 6, color: o.color || '#ffffff', core: o.core || '#ffffff', sq: o.sq || 1, life: o.life || .28, delay: o.delay || 0, em: o.em !== false, fadeAt: .55, layer: 'front' });
  }
  claw(x, y, o = {}) {
    const gap = o.gap || 9;
    for (let i = -1; i <= 1; i++) this.slash(x + i * gap, y + i * gap * .45 * (o.mirror ? -1 : 1), { r: o.r || 28, a0: o.a0 ?? -2.5, a1: o.a1 ?? -.2, th: o.th || 4.5, color: o.color || '#8a6bff', core: o.core, life: o.life || .34, delay: (i + 1) * .025 + (o.delay || 0) });
  }
  impact(x, y, color = '#fff3b0', r = 10, o = {}) { return this.spawn({ type: 'impact', x, y, r, color, life: o.life || .2, em: true, fadeAt: .4, glow: r * 1.2, glowColor: color }); }
  ring(x, y, o = {}) { return this.spawn({ type: 'ring', x, y, r0: o.r0 || 3, r1: o.r1 || 40, th: o.th || 4, color: o.color || '#ffffff', sq: o.sq || 1, life: o.life || .45, em: o.em !== false, layer: o.layer || 'front', delay: o.delay || 0, fadeAt: .3 }); }
  bolt(x, y, x2, y2, color = '#7ff4ff', life = .14) { return this.spawn({ type: 'bolt', x, y, x2, y2, color, life, em: true, s: 1, fadeAt: .3 }); }

  addFx(o) { if (!o.layer) o.layer = 'front'; this.fxs.push(o); return o; }
  removeFx(o) { const i = this.fxs.indexOf(o); if (i >= 0) this.fxs.splice(i, 1); }

  /* benda terbang dengan lintasan melengkung */
  async projectile(o) {
    const [x0, y0] = o.from, [x1, y1] = o.to, dur = o.dur || .4;
    const p = this.addFx({ layer: o.layer || 'front', em: o.em, x: x0, y: y0, px: x0, py: y0, k: 0, rot: o.rot0 || 0, draw: (g, st, isEm) => o.draw(g, p, st, isEm) });
    try {
      await this.tween(dur, k => {
        p.px = p.x; p.py = p.y; p.k = k;
        p.x = lerp(x0, x1, k); p.y = lerp(y0, y1, k) - Math.sin(k * Math.PI) * (o.arc || 0);
        p.rot = (o.rot0 || 0) + (o.spin || 0) * k * dur;
        if (o.trail) o.trail(p);
      }, o.ease || linear);
    } finally { this.removeFx(p); }
  }

  /* ---------- aktor ---------- */
  actor(o) { const a = new Actor(Object.assign({ y: this.ground }, o)); this.actors.push(a); return a; }
  remove(a) { const i = this.actors.indexOf(a); if (i >= 0 && a !== this.hero && a !== this.enemy) this.actors.splice(i, 1); }
  /* posisi dunia dari titik di tubuh aktor (koordinat dari telapak kaki) */
  at(a, x, y) { return [a.x + a.dx + (a.flip ? -x : x), a.y + a.dy + y]; }
  hand(a, side = 'r') {
    const pose = makePose(CHARS[a.id] || BUDDIES[a.id], a.anim, a.frame()), w = up(pose, ...pose[side + 'w']);
    return this.at(a, w[0], w[1]);
  }
  mid(k = .5) { const e = this.enemy; return [e.x + e.dx + e.knock, e.y + e.dy - e.h * k]; }
  move(a, to, dur, ez = ease) {
    const from = {};
    for (const k in to) from[k] = a[k];
    return this.tween(dur, k => { for (const key in to) a[key] = lerp(from[key], to[key], k); }, ez);
  }
  async hop(a, to, arc, dur, ez = linear) {
    const from = { x: a.x, dy: a.dy, y: a.y };
    await this.tween(dur, k => {
      if (to.x !== undefined) a.x = lerp(from.x, to.x, k);
      if (to.y !== undefined) a.y = lerp(from.y, to.y, k);
      a.dy = lerp(from.dy, to.dy ?? from.dy, k) - Math.sin(k * Math.PI) * arc;
    }, ez);
  }
  ghost(a, color = '#4fe8ff', life = .28, alpha = .6) {
    const img = a.image();
    this.spawn({ type: 'image', img: silhouette(img, color), x: a.x + a.dx, y: a.y + a.dy, flip: a.flip, alpha: alpha * a.alpha, life, fadeAt: 0, layer: 'back', em: true });
  }
  async dash(a, x, dur, o = {}) {
    const x0 = a.x;
    let last = 0;
    await this.tween(dur, k => {
      a.x = lerp(x0, x, k);
      if (o.ghost && (k - last > (o.every || .13) || k === 0)) { last = k; this.ghost(a, o.ghost); }
      if (o.dust && Math.random() < .6) this.dust(a.x - Math.sign(x - x0) * 10, this.ground, 1);
    }, o.ease || ease);
  }

  /* ---------- kena serang ---------- */
  hit(o = {}) {
    if (this._onHit) { const f = this._onHit; this._onHit = null; f(); }
    const e = this.enemy;
    if (!e || !e.visible || e.dead) return;
    e.flash = o.flash ?? .85;
    const kb = o.kb ?? 5;
    if (Math.abs(kb) > Math.abs(e.knock)) e.knock = kb;
    if (e.id === 'golem' && e.anim !== 'attack') { e.set('hit', 1, false); e.hurtT = .22; }
    else if (e.kind === 'hero' && !e.fallen) { e.set('hurt', 1, true); e.hurtT = .34; }
    this.shake(o.shake ?? 2.4, o.shakeT ?? .18);
    const [x, y] = o.at || [e.x + e.dx + rnd(-20, 4), e.y + e.dy - e.h * rnd(.34, .74)];
    if (o.sparks !== 0) this.burst(x, y, { n: o.sparks ?? 9, color: o.colors || ['#ffffff', '#ffe27a', '#ffb03a'], v0: 60, v1: 200, l0: .14, l1: .38, s: [1, 2], em: true });
    if (o.star !== false) this.impact(x, y, o.starColor || '#fff3b0', o.starR || 9);
    if (o.word) this.say(x + rnd(-8, 8), y - 14, o.word, o.wordColor || '#fff27a', o.wordSize || 2);
    if (this.dmg && !this._dmgShown) { this.say(e.x + 6, e.y - e.h - 8, '-' + this.dmg, '#ff7a6a', 2, { life: 1.2 }); this._dmgShown = true; }
    if (this.tag && !this._tagShown) { this.say(e.x + 4, e.y - e.h - 8, this.tag, '#9fe8ff', 2, { life: 1.2 }); this._tagShown = true; }
    if (o.sfx !== null) SFX.play(o.sfx || 'punch');
  }
  shatterImage(img, ex, ey, flip) {
    const w = img.width, h = img.height, d = img.getContext('2d').getImageData(0, 0, w, h).data, s = this.q > .7 ? 3 : 5;
    for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) {
      const sx = Math.min(w - 1, x + (s >> 1)), sy = Math.min(h - 1, y + (s >> 1)), i = (sy * w + sx) * 4;
      if (d[i + 3] < 128) continue;
      const wx = ex + (flip ? -(x - img.ox) : x - img.ox), wy = ey + y - img.oy;
      this.spawn({ type: 'px', x: wx, y: wy, s, color: `rgb(${d[i]},${d[i + 1]},${d[i + 2]})`, vx: (wx - ex) * rnd(1, 3.2) + rnd(-10, 70), vy: rnd(-190, -20), g: 430, floor: this.ground + rnd(-3, 5), bounce: .35, life: rnd(1.1, 2.1), fadeAt: .75 });
    }
  }
  async ko(o = {}) {
    const e = this.enemy;
    if (!e || e.dead) return;
    if (this._onHit) { const f = this._onHit; this._onHit = null; f(); }
    e.dead = true; e.flash = 0; e.tintA = 0;
    if ((o.style || this.koStyle) === 'fall' && e.kind === 'hero') {
      /* lawan sesama pahlawan: rebah ke belakang, tidak hancur */
      e.fallen = true; e.set('hurt');
      SFX.play('ko'); this.shake(6, .4); this.flash('#ffffff', .55);
      const ky = clamp(e.y - e.h * .72, 12, this.H - 30);
      for (const p of this.parts) if (p.type === 'text' && p.text[0] !== '-' && Math.abs(p.x - e.x) < 86 && Math.abs(p.y - ky) < 30) p.y = Math.max(12, ky - 30);
      this.say(e.x, ky, 'K.O.!', '#ffe14a', 3, { life: 1.5, vy: -14 });
      await this.wait(.3);
      e.set('fall'); e.glowK = 0;
      await this.tween(.5, k => { e.rot = Math.PI / 2 * k; e.dy = -15 * k; e.dx = -38 * k; }, easeIn);
      this.shake(4, .2); this.dust(e.x - 10, this.ground, 14); SFX.play('thud');
      await this.wait(.5);
      return;
    }
    this.shatterImage(o.tint ? bakeTint(e.image(), o.tint, .72) : e.image(), e.x + e.dx + e.knock, e.y + e.dy, e.flip);
    e.visible = false;
    SFX.play('ko'); this.shake(7, .5); this.flash('#ffffff', .75);
    this.ring(e.x, e.y - e.h * .5, { r1: 70, th: 7, color: '#ffffff', life: .5 });
    /* kata efek yang menimpa tulisan K.O. digeser ke atasnya */
    const ky = clamp(e.y - e.h * .72, 12, this.H - 30);
    for (const p of this.parts) if (p.type === 'text' && p.text[0] !== '-' && Math.abs(p.x - e.x) < 86 && Math.abs(p.y - ky) < 30) p.y = Math.max(12, ky - 30);
    this.say(e.x, ky, 'K.O.!', '#ffe14a', 3, { life: 1.5, vy: -14 });
    await this.wait(.95);
  }
  reviveEnemy(animate) {
    const e = this.enemy;
    Object.assign(e, { dead: false, visible: true, dx: 0, dy: 0, rot: 0, sy: 1, scale: 1, tintA: 0, knock: 0, flash: 0, alpha: 1, fallen: false, glowK: 1 });
    e.set('idle');
    if (animate) {
      e.alpha = 0;
      this.smoke(e.x, e.y - e.h * .4, 18, ['#3a2a5a', '#5a3a8a', '#231838'], { jx: 24, jy: e.h * .35 });
      return this.tween(.5, k => { e.alpha = k; e.dy = (1 - k) * 14; });
    }
    return Promise.resolve();
  }
  setEnemy(spec) {
    const e = this.enemy;
    if (!spec || spec === 'golem') Object.assign(e, { kind: 'creature', id: 'golem', img: null, flip: false });
    else if (spec.rows) Object.assign(e, { kind: 'enemy', id: 'kustom', img: monsterCanvas(spec), flip: false });
    else if (spec.image) Object.assign(e, { kind: 'enemy', id: 'kustom', img: spec.image, flip: !!spec.flip });
    e.aura = null; e.fallen = false; this.foeId = null; this._foeJobs = null;
    e.anim = 'idle'; e.t = 0;
    const box = opaqueBox(e.image());
    e.h = box.h; e.sw = Math.min(52, box.w * .4);
    /* monster kustom "bernapas" naik turun */
    e.onUpdate = e.kind === 'enemy' ? a => { a.sy = a.dead ? 1 : 1 + Math.sin(this.time * 3.2) * .018; } : null;
    this._enemyUpdate = e.onUpdate;
    this.reviveEnemy(false);
  }
  /* lawan berupa pahlawan (bos atau lawan duel): pakai sprite & animasinya sendiri, menghadap kiri */
  setEnemyHero(id) {
    if (!CHARS[id]) return;
    const e = this.enemy, H = HEROES[id];
    Object.assign(e, { kind: 'hero', id, img: null, flip: true, sw: 22, aura: H.aura || null, fallen: false });
    e.anim = 'idle'; e.t = 0;
    e.h = opaqueBox(renderSprite(id, 'idle', 0)).h;
    e.onUpdate = null; this._enemyUpdate = null;
    this.foeId = id;
    this.reviveEnemy(false);
    const jobs = [];
    for (const a of ['idle', 'hurt', 'fall', 'win']) for (let f = 0; f < ANIM[a].frames; f++) jobs.push(() => renderSprite(id, a, f));
    if (H.aura) for (let f = 0; f < ANIM.idle.frames; f++) jobs.push(() => { const img = renderSprite(id, 'idle', f); for (const [c, r] of [[H.aura.glow, 6], [H.aura.glow, 7], [H.aura.glow, 4], [H.aura.core, 3]]) rimImage(img, c, r); });
    this._foeJobs = jobs; this._warm = (this._warm || []).concat(jobs);
  }
  /* tidak ada lawan (misalnya ruang tunggu duel) */
  setEnemyNone() { const e = this.enemy; e.visible = false; e.dead = true; e.fallen = false; }

  /* ---------- ganti pahlawan & ulang ---------- */
  setHero(id, initial) {
    if (!CHARS[id]) return;
    if (this.token) this.token.silent = true;
    this.cancel(); this.busy = false;
    this.heroId = id; this.hero.id = id;
    this.parts.length = 0; this._acc = {};
    this.bg = paintBackground(this.W, this.H, this.ground, this.themeOv || HEROES[id].theme);
    this.actors = [this.hero, this.enemy];
    this.fxs = [];
    this.hero.aura = HEROES[id].aura || null;
    if (HEROES[id].extras) HEROES[id].extras(this);
    this._restore();
    if (this.enemy.dead || initial) this.reviveEnemy(false);
    this.prewarm(id);
  }
  reset() { this.setHero(this.heroId); this.reviveEnemy(false); }
  /* tampilkan monster yang sudah kalah tanpa animasi, misalnya setelah ganti karakter */
  showDefeated() { if (this.busy) this._interrupt(); this.enemy.dead = true; this.enemy.visible = false; this.hero.set('win'); }
  /* kembalikan semuanya ke posisi awal */
  _restore() {
    this.fxs = this.fxs.filter(f => f.persist);
    for (const p of this.parts) p.onDie = null;
    this.banner = null; this.cut = null; this._onHit = null; this.dmg = 0;
    this.actors = this.actors.filter(a => !a.temp || a.persist);
    for (const a of this.actors) if (a.persist && a.home) Object.assign(a, a.home, { dx: 0, dy: 0, alpha: 1, visible: true });
    Object.assign(this.hero, { x: this.homeX, y: this.ground, dx: 0, dy: 0, flip: false, alpha: 1, visible: true, scale: 1, sx: 1, sy: 1, rot: 0, tintA: 0, flash: 0, knock: 0, glitch: 0, shadow: 1, glowK: 1, z: 20, onUpdate: null });
    this.hero.set('idle');
    const e = this.enemy;
    if (e.fallen) Object.assign(e, { x: this.foeX, y: this.ground, sy: 1, scale: 1, tintA: 0, flash: 0, knock: 0, z: 10 });
    else Object.assign(e, { x: this.foeX, y: this.ground, dx: 0, dy: 0, rot: 0, sy: 1, scale: 1, tintA: 0, flash: 0, knock: 0, z: 10, onUpdate: this._enemyUpdate });
    if (!e.dead) { e.alpha = 1; e.visible = true; e.set('idle'); }
    Object.assign(this.fx, { dim: 0, lb: 0, tint: 0, vig: 0 });
    Object.assign(this.cam, { z: 1, x: this.W / 2, y: this.H / 2 });
  }
  _interrupt() { this.cancel(); this._restore(); this.busy = false; }

  /* ---------- tampilan sinematik ---------- */
  showBanner(title, sub, color) { this.banner = { title, sub, color, t: 0, dur: 1.5 }; }
  async cutIn(title, label, color, dark) {
    const portrait = HEROES[this.heroId].portraitPose || ['win', 0];
    this.cut = { title, label, color, dark, t: 0, dur: 1.4, img: renderSprite(this.heroId, portrait[0], portrait[1]) };
    SFX.play('riser', { dur: .55 }); SFX.play('slash', { delay: .05 });
    await this.wait(1.34);
  }

  /* ---------- urutan serangan ---------- */
  async play(key, opts = {}) {
    const info = findSkill(this.heroId, key), fn = info && SKILLS[this.heroId][info.key];
    if (!fn) return false;
    SFX.unlock();
    if (this.busy) this._interrupt(); else this._restore();
    if (this.enemy.dead) this.reviveEnemy(false);
    const token = this.token = { silent: false };
    this.busy = true;
    let delivered = false;
    const deliver = () => { if (!delivered) { delivered = true; if (opts.onHit) opts.onHit(); } };
    this._onHit = deliver;
    this.dmg = opts.damage || 0; this._dmgShown = false;
    this.tag = opts.tag || ''; this._tagShown = false; this.koStyle = opts.koStyle || null;
    const meta = HEROES[this.heroId];
    try {
      if (info.final) await this.cutIn(info.name, info.ultimate ? 'ULTIMATE LEGEND' : 'SERANGAN TERAKHIR', meta.color, meta.dark);
      else this.showBanner(info.name, null, meta.color);
      await fn(this, this.hero, this.enemy);
      deliver();
      if (info.final) {
        if (!this.enemy.dead) await this.ko({ style: opts.koStyle });
        await Promise.all([this.fade('dim', 0, .4), this.fade('lb', 0, .4), this.fade('tint', 0, .4), this.fade('vig', 0, .4)]);
        this._restore();
        this.hero.set('win');
        SFX.play('win');
        if (!opts.stay) { await this.wait(1.7); await this.reviveEnemy(true); this.hero.set('idle'); }
      } else this._restore();
      return true;
    } catch (err) {
      if (err !== CANCEL) { console.error(err); deliver(); if (this.token === token) this._restore(); }
      else if (!token.silent) deliver();
      return false;
    } finally {
      if (this.token === token) this.busy = false;
    }
  }
  async enemyAttack(opts = {}) {
    SFX.unlock();
    if (this.busy) this._interrupt(); else this._restore();
    if (this.enemy.dead) this.reviveEnemy(false);
    const token = this.token = { silent: false };
    this.busy = true;
    let delivered = false;
    const deliver = () => { if (!delivered) { delivered = true; if (opts.onHit) opts.onHit(); } };
    const e = this.enemy, h = this.hero;
    try {
      SFX.play('growl');
      await this.tween(.3, k => { e.dx = 14 * k; e.rot = .07 * k; });
      if (e.id === 'golem') e.set('attack');
      SFX.play('whoosh');
      const reach = -(e.x - h.x - 62);
      await this.tween(.17, k => { e.dx = lerp(14, reach, k); e.rot = lerp(.07, -.12, k); }, easeIn);
      const [hx, hy] = this.at(h, 16, -66);
      h.set('hurt'); h.flash = .9;
      this.shake(6, .3); this.flash('#ff2a2a', .28);
      this.slash(hx + 4, hy, { r: 24, a0: -1.1, a1: 1.5, th: 7, color: '#ff5a4a' });
      this.impact(hx, hy, '#ffd0b0', 13);
      this.burst(hx, hy, { n: 14, color: ['#ffffff', '#ff8a5a', '#ff3a3a'], a0: 1.9, a1: 4.4, v1: 220, s: [1, 2], em: true });
      if (opts.damage) this.say(h.x, h.y - 118, '-' + opts.damage, '#ff6a5a', 2, { life: 1.1 });
      SFX.play('hurt'); SFX.play('thud');
      deliver();
      await this.move(h, { dx: -16 }, .14, easeOut);
      await this.wait(.22);
      e.set('idle');
      await this.tween(.34, k => { e.dx = lerp(reach, 0, k); e.rot = lerp(-.12, 0, k); h.dx = -16 * (1 - k); });
      this._restore();
      return true;
    } catch (err) {
      if (err !== CANCEL) console.error(err);
      if (!token.silent) deliver();
      return false;
    } finally {
      if (this.token === token) this.busy = false;
    }
  }
  /* kedua petarung sama-sama salah: keduanya terhuyung, tidak ada yang menyerang */
  async stumble(opts = {}) {
    SFX.unlock();
    if (this.busy) this._interrupt(); else this._restore();
    if (this.enemy.dead) this.reviveEnemy(false);
    const token = this.token = { silent: false };
    this.busy = true;
    let delivered = false;
    const deliver = () => { if (!delivered) { delivered = true; if (opts.onHit) opts.onHit(); } };
    const h = this.hero, e = this.enemy;
    try {
      this.showBanner(opts.text || 'SAMA-SAMA MELESET', null, '#ff7a6a');
      SFX.play('whoosh');
      await this.tween(.25, k => { h.dx = 12 * k; e.dx = -12 * k; });
      h.set('hurt'); h.flash = .8; e.flash = .8;
      if (e.kind === 'hero') { e.set('hurt', 1, true); e.hurtT = .45; }
      this.shake(5, .3); this.flash('#ff2a2a', .22);
      this.impact(h.x + h.dx + 12, h.y - 66, '#ffd0b0', 11);
      this.impact(e.x + e.dx - 12, e.y - e.h * .6, '#ffd0b0', 11);
      if (opts.damage) { this.say(h.x, h.y - 118, '-' + opts.damage, '#ff6a5a', 2, { life: 1.1 }); this.say(e.x, e.y - e.h - 8, '-' + opts.damage, '#ff6a5a', 2, { life: 1.1 }); }
      SFX.play('hurt'); SFX.play('thud');
      deliver();
      await this.tween(.2, k => { h.dx = lerp(12, -14, k); e.dx = lerp(-12, 14, k); }, easeOut);
      await this.wait(.35);
      await this.tween(.3, k => { h.dx = -14 * (1 - k); e.dx = 14 * (1 - k); });
      this._restore();
      return true;
    } catch (err) {
      if (err !== CANCEL) console.error(err);
      if (!token.silent) deliver();
      return false;
    } finally {
      if (this.token === token) this.busy = false;
    }
  }
  /* layar akhir: menang (monster hancur) atau kalah (pahlawan tumbang) */
  async result(win, opts = {}) {
    this.koStyle = opts.koStyle || null;
    SFX.unlock();
    if (this.busy) this._interrupt(); else this._restore();
    const token = this.token = { silent: false };
    this.busy = true;
    const h = this.hero, meta = HEROES[this.heroId];
    try {
      if (win) {
        if (!this.enemy.dead) await this.ko({ style: opts.koStyle });
        h.set('win'); SFX.play('win');
        for (let i = 0; i < 5; i++) {
          this.burst(h.x + rnd(-60, 150), rnd(20, 80), { n: 22, type: 'px', color: [meta.color, '#ffffff', '#ffe14a'], v0: 20, v1: 120, g: 90, drag: 2, l0: .7, l1: 1.5, s: [1, 2], em: true });
          SFX.play('pop');
          await this.wait(.28);
        }
      } else {
        h.set('hurt'); SFX.play('lose'); this.flash('#ff2a2a', .35); this.shake(5, .35);
        await this.wait(.3);
        h.set('fall'); h.glowK = 0;
        /* digeser ke kanan sambil rebah supaya badannya tetap di dalam layar */
        await this.tween(.5, k => { h.rot = -Math.PI / 2 * k; h.dy = -15 * k; h.dx = 38 * k; }, easeIn);
        this.shake(4, .2); this.dust(h.x - 12, this.ground, 14); SFX.play('thud');
        await this.fade('dim', .45, .6);
      }
      return true;
    } catch (err) {
      if (err !== CANCEL) console.error(err);
      return false;
    } finally {
      if (this.token === token) this.busy = false;
    }
  }

  /* ---------- partikel ---------- */
  _particles(dt) {
    const P = this.parts;
    let n = 0;
    for (let i = 0; i < P.length; i++) {
      const p = P[i];
      if (p.delay > 0) { p.delay -= dt; P[n++] = p; continue; }
      p.age += dt;
      if (p.age >= p.life) { if (p.onDie) p.onDie(p, this); continue; }
      if (p.drag) { const k = Math.max(0, 1 - p.drag * dt); p.vx *= k; p.vy *= k; }
      p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      if (p.floor !== undefined && p.y > p.floor) {
        p.y = p.floor;
        if (p.bounce && Math.abs(p.vy) > 34) { p.vy = -p.vy * p.bounce; p.vx *= .7; p.vr *= .6; }
        else { p.vy = 0; p.vx *= .5; p.vr = 0; p.g = 0; }
      }
      if (p.update) p.update(p, dt, this);
      P[n++] = p;
    }
    P.length = n;
  }
  _paint(g, p, k, a, col) {
    g.globalAlpha = a;
    switch (p.type) {
      case 'px': { const s = p.s; g.fillStyle = col; g.fillRect(Math.round(p.x - s / 2), Math.round(p.y - s / 2), s, s); break; }
      case 'spark': pxLine(g, p.x, p.y, p.x - p.vx * (p.len || .035), p.y - p.vy * (p.len || .035), p.s, col); break;
      case 'disc': pxDisc(g, p.x, p.y, p.s + (p.grow || 0) * k, col); break;
      case 'smoke': g.globalAlpha = a * (1 - k * .65) * .72; pxDisc(g, p.x, p.y, p.s + (p.grow ?? 5) * easeOut(k), col); break;
      case 'ring': pxRing(g, p.x, p.y, lerp(p.r0, p.r1, easeOut(k)), Math.max(1, p.th * (1 - k)), col, p.sq || 1); break;
      case 'flame': drawFlame(g, p.x, p.y, Math.max(.8, p.s * (1 - k * .75)), col, p.inner || '#08020e', this.time, p.seed); break;
      case 'snow': { const s = p.s; g.fillStyle = col; g.fillRect(Math.round(p.x + Math.sin(p.age * 3 + p.seed) * 3 - s / 2), Math.round(p.y - s / 2), s, s); break; }
      case 'bill': {
        /* lembaran uang rekaan: persegi hijau polos, bukan uang asli */
        const s = p.sc || 1, w = Math.max(1, Math.round(Math.abs(Math.cos(p.age * 8 + p.seed)) * 9 * s)), h = Math.round(4 * s), x = Math.round(p.x - w / 2), y = Math.round(p.y - h / 2 + Math.sin(p.age * 7 + p.seed) * 1.3);
        g.fillStyle = '#0f3a20'; g.fillRect(x - 1, y - 1, w + 2, h + 2);
        g.fillStyle = p.seed % 2 < 1 ? '#86d690' : '#5db56c'; g.fillRect(x, y, w, h);
        if (w > 4) { g.fillStyle = '#e2fad2'; g.fillRect(x + (w >> 1) - 1, y + 1, 3, h - 2); g.fillRect(x + 1, y + 1, 1, h - 2); g.fillRect(x + w - 2, y + 1, 1, h - 2); }
        break;
      }
      case 'coin': {
        const s = p.sc || 1, w = Math.max(1, Math.round(Math.abs(Math.cos(p.age * 11 + p.seed)) * 5 * s)), h = Math.round(5 * s), x = Math.round(p.x - w / 2), y = Math.round(p.y - h / 2);
        g.fillStyle = '#6b4400'; g.fillRect(x - 1, y, w + 2, h); g.fillRect(x, y - 1, w, h + 2);
        g.fillStyle = '#ffc928'; g.fillRect(x, y, w, h);
        if (w > 2) { g.fillStyle = '#fff4b0'; g.fillRect(x + 1, y + 1, 1, h - 2); g.fillStyle = '#b57800'; g.fillRect(x + w - 2, y + 1, 1, h - 2); }
        break;
      }
      case 'image': case 'creature': {
        const img = p.type === 'image' ? p.img : renderCreature(p.name, p.anim || 'idle', p.frames ? Math.floor(p.age * (p.fps || 12) + p.seed) % p.frames : (p.f || 0));
        const src = p.tint ? tinted(img, p.tint, p.tintA ?? 1) : img;
        g.save(); g.translate(Math.round(p.x), Math.round(p.y)); if (p.rot) g.rotate(p.rot);
        const sc = p.sc || 1; g.scale(p.flip ? -sc : sc, sc);
        g.drawImage(src, -(img.ox ?? img.width >> 1), -(img.oy ?? img.height >> 1)); g.restore();
        break;
      }
      case 'text': drawText(g, p.text, p.x, p.y, col, p.sc + (p.age < .09 ? 1 : 0), '#14061e', 'center'); break;
      case 'bolt': {
        let px = p.x, py = p.y;
        const tick = Math.floor(this.time * 30);
        g.fillStyle = col;
        for (let i = 1; i <= 7; i++) {
          const t = i / 7, j = i < 7 ? 1 : 0;
          const nx = lerp(p.x, p.x2, t) + (hash(i, tick, p.seed | 0) - .5) * 11 * j, ny = lerp(p.y, p.y2, t) + (hash(i, tick, (p.seed | 0) + 7) - .5) * 11 * j;
          pxLine(g, px, py, nx, ny, p.s);
          px = nx; py = ny;
        }
        break;
      }
      case 'slash': {
        const head = clamp(k * 2.5, 0, 1), tail = clamp(k * 2.5 - 1, 0, 1);
        const a0 = lerp(p.a0, p.a1, tail), a1 = lerp(p.a0, p.a1, head), n = Math.max(2, Math.ceil(Math.abs(a1 - a0) * p.r));
        for (let i = 0; i <= n; i++) {
          const u = i / n, ang = lerp(a0, a1, u), th = p.th * Math.sin(Math.PI * clamp(u * .86 + .07, 0, 1));
          const cx = p.x + Math.cos(ang) * p.r, cy = p.y + Math.sin(ang) * p.r * p.sq;
          pxDisc(g, cx, cy, th / 2, col);
          if (th > 2.4) pxDisc(g, cx + Math.cos(ang) * th * .1, cy + Math.sin(ang) * th * .1, th * .2, p.core);
        }
        break;
      }
      case 'impact': {
        const R = p.r * (.55 + easeOut(k) * .8), w = 3.4 * (1 - k) + .6;
        for (let i = 0; i < 8; i++) {
          const ang = i * Math.PI / 4 + (p.seed % 1) * .5, len = i % 2 ? R * .6 : R * 1.15;
          pxTaper(g, [[p.x + Math.cos(ang) * len * .25, p.y + Math.sin(ang) * len * .25], [p.x + Math.cos(ang) * len, p.y + Math.sin(ang) * len]], w, .5, col);
        }
        pxDisc(g, p.x, p.y, R * .34 * (1 - k) + 1, '#ffffff');
        break;
      }
    }
    g.globalAlpha = 1;
  }
  _layer(g, layer) {
    for (const f of this.fxs) if (f.layer === layer) {
      f.draw(g, this, false);
      if (f.em) { this._emUsed = true; f.draw(this.eg, this, true); }
      g.globalAlpha = 1; this.eg.globalAlpha = 1;
    }
    for (const p of this.parts) {
      if (p.layer !== layer || p.delay > 0) continue;
      if (this.mirror && p.type === 'text') continue; /* tulisan digambar terpisah supaya tidak terbalik */
      const k = clamp(p.age / p.life, 0, 1);
      let a = p.alpha * (k > p.fadeAt ? 1 - (k - p.fadeAt) / (1 - p.fadeAt) : 1);
      if (p.fadeIn) a *= clamp(p.age / p.fadeIn, 0, 1);
      if (a <= .02) continue;
      const col = p.colors ? p.colors[Math.min(p.colors.length - 1, (k * p.colors.length) | 0)] : p.color;
      this._paint(g, p, k, a, col);
      if (p.em) { this._emUsed = true; this._paint(this.eg, p, k, a, p.emColor || col); }
      if (p.glow) this.glow(p.x, p.y, p.glow, p.glowColor || col, a);
    }
  }
  _drawActor(g, a) {
    if (!a.visible || a.alpha <= .01) return;
    const img = a.image();
    if (!img) return;
    const x = Math.round(a.x + a.dx + a.knock), y = Math.round(a.y + a.dy);
    if (a.shadow > 0) {
      const gy = a.shadowY ?? a.y, lift = Math.max(0, gy - y);
      const rw = Math.max(5, a.sw * a.scale * (1 - Math.min(.55, lift / 150)));
      pxEllipse(g, x, gy + 2, rw, Math.max(2, rw * .17), `rgba(0,0,0,${(.4 * a.alpha * a.shadow * (1 - Math.min(.75, lift / 170))).toFixed(3)})`);
    }
    if (a.aura && a.alpha > .35 && a.glowK > 0 && a.clipY === null) this._drawAura(g, a, img, x, y);
    let src = img;
    if (a.flash > .03) src = tinted(img, '#ffffff', Math.min(1, a.flash));
    else if (a.tint && a.tintA > .02) src = tinted(img, a.tint, a.tintA);
    g.save();
    if (a.clipY !== null) { g.beginPath(); g.rect(-50, -200, this.W + 100, a.clipY + 200); g.clip(); }
    g.globalAlpha = clamp(a.alpha, 0, 1);
    g.translate(x, y);
    if (a.rot) g.rotate(a.rot);
    g.scale((a.flip ? -1 : 1) * a.scale * a.sx, a.scale * a.sy);
    if (a.glitch > .02) {
      const tick = Math.floor(this.time * 28);
      for (let j = 0; j < img.height; j += 3) {
        if (hash(j, tick, 3) < a.glitch * .45) continue;
        const off = Math.round((hash(j, tick, 5) - .5) * 20 * a.glitch);
        g.drawImage(src, 0, j, img.width, 3, -img.ox + off, -img.oy + j, img.width, 3);
      }
    } else g.drawImage(src, -img.ox, -img.oy);
    g.restore();
    if (img.glow && a.glowK > 0) for (const [gx, gy, r, c] of img.glow) {
      const wy = y + gy * a.scale * a.sy;
      if (a.clipY === null || wy < a.clipY) this.glow(x + (a.flip ? -gx : gx) * a.scale, wy, r * a.scale, c, a.alpha * a.glowK);
    }
  }
  /* aura Legend: api hitam bergelombang, bertepi cahaya berdenyut + bloom */
  _drawAura(g, a, img, x, y) {
    const au = a.aura, p = .5 + .5 * Math.sin(this.time * 3.4), wavy = this.q > .7;
    const halo = rimImage(img, au.glow, p > .6 ? 7 : 6), edge = rimImage(img, au.glow, 4), core = rimImage(img, au.core, 3);
    /* digambar per irisan 3 px supaya tepinya meliuk seperti api; makin ke atas makin goyang */
    const put = (cx, cv, alpha, amp = 0, lift = 0) => {
      cx.save(); cx.globalAlpha = clamp(alpha, 0, 1); cx.translate(x, y - lift); if (a.rot) cx.rotate(a.rot);
      cx.scale((a.flip ? -1 : 1) * a.scale * a.sx, a.scale * a.sy);
      if (amp && wavy) {
        for (let r = 0; r < cv.height; r += 3) {
          const k = clamp(1 - r / cv.oy, 0, 1), off = Math.round(Math.sin(this.time * 11 - r * .42) * amp * (.25 + k));
          cx.drawImage(cv, 0, r, cv.width, 3, off - cv.ox, r - cv.oy, cv.width, 3);
        }
      } else cx.drawImage(cv, -cv.ox, -cv.oy);
      cx.restore();
    };
    put(g, halo, a.alpha * (.2 + .2 * p), 2.2);
    for (let i = 0; i < 2; i++) { const k = (this.time * 1.35 + i * .5) % 1; put(g, core, a.alpha * .62 * (1 - k), 2.6, Math.round(2 + k * 11)); }
    put(g, edge, a.alpha * (.72 + .28 * p), 1.4);
    put(g, core, a.alpha, 1.4);
    put(this.eg, halo, a.alpha * (.1 + .16 * p), 2.2);
    this._emUsed = true;
  }
  _vignette(color) {
    let c = this._vigs.get(color);
    if (c) return c;
    c = mkCanvas(this.W, this.H);
    const g = c.getContext('2d'), gr = g.createRadialGradient(this.W / 2, this.H / 2, this.H * .22, this.W / 2, this.H / 2, this.W * .6);
    gr.addColorStop(0, rgba(color, 0)); gr.addColorStop(.62, rgba(color, .35)); gr.addColorStop(1, rgba(color, 1));
    g.fillStyle = gr; g.fillRect(0, 0, this.W, this.H);
    this._vigs.set(color, c);
    return c;
  }
  render() {
    if (!this.bg) return;
    const g = this.wg, W = this.W, H = this.H, f = this.fx;
    this.glows.length = 0; this.eg.clearRect(0, 0, W, H); this._emUsed = false;
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.imageSmoothingEnabled = false;
    g.drawImage(this.bg, 0, 0);
    if (this.bg.live) this.bg.live(g, this);
    if (f.dim > .01) { g.fillStyle = `rgba(3,1,10,${f.dim.toFixed(3)})`; g.fillRect(0, 0, W, H); }
    this._layer(g, 'sky');
    this._layer(g, 'back');
    const order = this.actors.slice().sort((a, b) => a.z - b.z);
    let mid = false;
    for (const a of order) {
      if (!mid && a.z > 25) { this._layer(g, 'mid'); mid = true; }
      this._drawActor(g, a);
    }
    if (!mid) this._layer(g, 'mid');
    this._layer(g, 'front');
    /* cahaya & bloom */
    g.globalCompositeOperation = 'lighter'; g.imageSmoothingEnabled = true;
    for (const l of this.glows) {
      const R = l.r * 1.75 * (.94 + .06 * Math.sin(this.time * 7 + l.x));
      g.globalAlpha = clamp(l.a, 0, 1) * .72;
      g.drawImage(glowSprite(l.color), l.x - R, l.y - R, R * 2, R * 2);
    }
    if (this._emUsed) {
      const w4 = this.b4.width, h4 = this.b4.height;
      this.b4g.clearRect(0, 0, w4, h4); this.b4g.imageSmoothingEnabled = true; this.b4g.drawImage(this.em, 0, 0, w4, h4);
      g.globalAlpha = .8; g.drawImage(this.b4, 0, 0, W, H);
      if (this.q > .7) {
        const w8 = this.b8.width, h8 = this.b8.height;
        this.b8g.clearRect(0, 0, w8, h8); this.b8g.imageSmoothingEnabled = true; this.b8g.drawImage(this.b4, 0, 0, w8, h8);
        g.globalAlpha = .75; g.drawImage(this.b8, 0, 0, W, H);
      }
    }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.imageSmoothingEnabled = false;
    if (f.tint > .01) { g.globalCompositeOperation = f.tintMode; g.globalAlpha = f.tint; g.fillStyle = f.tintColor; g.fillRect(0, 0, W, H); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    if (f.vig > .01) { g.globalAlpha = clamp(f.vig, 0, 1); g.drawImage(this._vignette(f.vigColor), 0, 0); g.globalAlpha = 1; }
    this._layer(g, 'ui');
    /* ke layar */
    const o = this.out, c = this.cam;
    o.setTransform(1, 0, 0, 1, 0, 0); o.imageSmoothingEnabled = false;
    o.fillStyle = '#000000'; o.fillRect(0, 0, W, H);
    let sx = 0, sy = 0;
    if (this.shakeT > 0) { const k = this.shakeT / this.shakeDur; sx = rnd(-1, 1) * this.shakeMag * k; sy = rnd(-1, 1) * this.shakeMag * k * .7; }
    const z = c.z, ty = clamp(H / 2 - c.y * z, H - H * z, 0);
    if (this.mirror) {
      /* dicerminkan kiri-kanan: pahlawan (kanan layar) menyerang ke kiri; tulisan tetap terbaca */
      const txm = clamp(W / 2 - (W - c.x) * z, W - W * z, 0);
      o.setTransform(-z, 0, 0, z, Math.round(z * W + txm + sx), Math.round(ty + sy));
      o.drawImage(this.world, 0, 0);
      o.setTransform(z, 0, 0, z, Math.round(txm + sx), Math.round(ty + sy));
      this._texts(o);
    } else {
      const tx = clamp(W / 2 - c.x * z, W - W * z, 0);
      o.setTransform(z, 0, 0, z, Math.round(tx + sx), Math.round(ty + sy));
      o.drawImage(this.world, 0, 0);
    }
    o.setTransform(1, 0, 0, 1, 0, 0);
    if (f.flash > .01) { o.globalAlpha = Math.min(.95, f.flash); o.fillStyle = f.flashColor; o.fillRect(0, 0, W, H); o.globalAlpha = 1; }
    if (f.lb > .01) { const bar = Math.round(16 * f.lb); o.fillStyle = '#000000'; o.fillRect(0, 0, W, bar); o.fillRect(0, H - bar, W, bar); }
    if (this.banner) this._drawBanner(o);
    if (this.cut) this._drawCut(o);
  }
  /* tulisan (angka kerusakan, K.O.) untuk panggung bercermin: posisi x dicerminkan, hurufnya tidak */
  _texts(o) {
    for (const p of this.parts) {
      if (p.type !== 'text' || p.delay > 0) continue;
      const k = clamp(p.age / p.life, 0, 1);
      let a = p.alpha * (k > p.fadeAt ? 1 - (k - p.fadeAt) / (1 - p.fadeAt) : 1);
      if (p.fadeIn) a *= clamp(p.age / p.fadeIn, 0, 1);
      if (a <= .02) continue;
      this._paint(o, Object.assign({}, p, { x: this.W - p.x }), k, a, p.color);
    }
  }
  _drawBanner(o) {
    const b = this.banner, k = b.t / b.dur;
    const inK = easeOut(clamp(b.t / .18, 0, 1)), outK = clamp((k - .8) / .2, 0, 1);
    const sc = 2, w = textW(b.title, sc) + 30, h = 7 * sc + 9;
    const x = Math.round(this.W / 2 - w / 2 - (1 - inK) * 60), y = this.fx.lb > .4 ? 21 : 7;
    o.globalAlpha = inK * (1 - outK);
    o.fillStyle = 'rgba(8,4,18,.74)'; o.fillRect(x, y, w, h);
    o.fillStyle = b.color; o.fillRect(x, y, 3, h); o.fillRect(x + w - 3, y, 3, h); o.fillRect(x, y + h - 1, w, 1); o.fillRect(x, y, w, 1);
    drawText(o, b.title, x + w / 2, y + 5, '#ffffff', sc, '#14071f', 'center');
    o.globalAlpha = 1;
  }
  _drawCut(o) {
    const c = this.cut, W = this.W, k = c.t / c.dur, cy = Math.round(this.H * .47), half = 38;
    const inK = easeOut(clamp(c.t / .22, 0, 1)), outK = easeIn(clamp((k - .84) / .16, 0, 1));
    const off = Math.round((1 - inK) * -W + outK * W);
    o.globalAlpha = .42 * inK * (1 - outK); o.fillStyle = '#000000'; o.fillRect(0, 0, W, this.H); o.globalAlpha = 1;
    const band = () => { o.beginPath(); o.moveTo(off - 20, cy - half + 11); o.lineTo(off + W + 20, cy - half - 11); o.lineTo(off + W + 20, cy + half - 11); o.lineTo(off - 20, cy + half + 11); o.closePath(); };
    o.save();
    band(); o.fillStyle = c.dark; o.fill(); o.clip();
    for (let i = 0; i < 22; i++) {
      const y = cy - half - 11 + hash(i, 3, 9) * (half * 2 + 22), x = ((hash(i, 5, 9) * W + this.time * (260 + i * 34)) % (W + 140)) - 70;
      o.fillStyle = rgba(c.color, .2 + hash(i, 7, 9) * .4);
      o.fillRect(Math.round(off + W - x), Math.round(y), 18 + (i % 5) * 13, i % 3 ? 1 : 2);
    }
    const img = c.img, px = off + 76 + c.t * 7;
    o.imageSmoothingEnabled = false;
    o.drawImage(img, Math.round(px - img.ox * 2), Math.round(cy + 2 + 90 * 2 - img.oy * 2), img.width * 2, img.height * 2);
    o.restore();
    band(); o.strokeStyle = c.color; o.lineWidth = 3; o.stroke();
    const tx = off + 266 - (1 - inK) * 40;
    const sc = textW(c.title, 3) <= 250 ? 3 : 2;
    drawText(o, c.label, tx, cy - (7 * sc >> 1) - 15, c.color, 1, '#0c0414', 'center');
    drawText(o, c.title, tx, cy - (7 * sc >> 1) - 2, '#ffffff', sc, '#0c0414', 'center');
  }
}

/* ===== 10-bg.js ===== */
/* ============================================================
   Latar tiap pahlawan (digambar sekali, lalu disimpan)
   ============================================================ */
function bandSky(g, W, y0, y1, cols) {
  const hh = (y1 - y0) / cols.length;
  for (let i = 0; i < cols.length; i++) {
    const a = Math.round(y0 + hh * i), b = Math.round(y0 + hh * (i + 1));
    g.fillStyle = cols[i]; g.fillRect(0, a, W, b - a);
    if (i === cols.length - 1) break;
    g.fillStyle = cols[i + 1];
    for (let d = 0; d < 6; d++) {
      const step = d < 3 ? 4 : 2;
      for (let x = (d % 2) * (step >> 1); x < W; x += step) g.fillRect(x, b - 6 + d, 1, 1);
    }
  }
}
const noise1 = (x, seed) => { const i = Math.floor(x); return lerp(hash(i, seed, 5), hash(i + 1, seed, 5), ease(x - i)); };
function ridge(g, W, base, amp, freq, seed, color, bottom) {
  g.fillStyle = color;
  for (let x = 0; x < W; x++) {
    const h = noise1(x * freq, seed) * amp + noise1(x * freq * 3.3, seed + 9) * amp * .28, top = Math.round(base - h);
    g.fillRect(x, top, 1, bottom - top);
  }
}
function speckle(g, x0, y0, w, h, colors, density, seed, sw = 1) {
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x += sw) if (hash(x, y, seed) < density) {
    g.fillStyle = colors[(hash(x, y, seed + 1) * colors.length) | 0]; g.fillRect(x, y, sw, 1);
  }
}
function stars(g, W, h, n, seed, colors = ['#ffffff', '#b8c8ff', '#7f8ac0']) {
  for (let i = 0; i < n; i++) { g.fillStyle = colors[i % colors.length]; g.fillRect((hash(i, 1, seed) * W) | 0, (hash(i, 2, seed) * h) | 0, 1, 1); }
}
function bgPalm(g, x, base, h, leaf, trunk, seed) {
  const lean = (hash(seed, 1, 8) - .5) * h * .3, tx = x + lean, ty = base - h;
  pxTaper(g, curvePts([x, base], [x + lean * .1, base - h * .6], [tx, ty], 10), Math.max(2, h * .075), Math.max(1.6, h * .048), trunk);
  for (let i = 0; i < 8; i++) {
    const a = -Math.PI - .3 + i * (Math.PI + .6) / 7 + (hash(seed, i, 9) - .5) * .22, L = h * (.34 + hash(seed, i, 10) * .14);
    const fr = curvePts([tx, ty], [tx + Math.cos(a) * L * .72, ty + Math.sin(a) * L * .72 - h * .07], [tx + Math.cos(a) * L, ty + Math.sin(a) * L * .5 + L * .34], 11);
    pxTaper(g, fr, Math.max(1.4, h * .03), 1, leaf);
    g.fillStyle = leaf;
    for (let j = 2; j < fr.length - 1; j++) { const [fx, fy] = fr[j]; pxLine(g, fx, fy, fx + Math.cos(a) * h * .03, fy + h * .07, 1); }
  }
  pxDisc(g, tx, ty + 2, Math.max(2, h * .05), trunk);
}
function bgDeadTree(g, x, base, h, color, seed) {
  const branch = (x0, y0, ang, len, w, d) => {
    const x1 = x0 + Math.cos(ang) * len, y1 = y0 + Math.sin(ang) * len;
    pxTaper(g, [[x0, y0], [(x0 + x1) / 2 + (hash(seed, d, len | 0) - .5) * len * .3, (y0 + y1) / 2], [x1, y1]], w, Math.max(1, w * .62), color);
    if (d > 0) {
      branch(x1, y1, ang - .38 - hash(seed, d, 1) * .55, len * .72, w * .62, d - 1);
      branch(x1, y1, ang + .32 + hash(seed, d, 2) * .55, len * .66, w * .56, d - 1);
    }
  };
  branch(x, base, -Math.PI / 2 + (hash(seed, 0, 3) - .5) * .3, h * .46, Math.max(2, h * .095), 3);
}
function bgPine(g, x, base, h, color, snow) {
  g.fillStyle = color; g.fillRect(x - 1, base - Math.round(h * .14), 3, Math.round(h * .14));
  for (let i = 0; i < 4; i++) {
    const ty = base - h + i * h * .19, bh = h * .32, bw = (i + 2) * h * .068;
    for (let r = 0; r < bh; r++) {
      const w = Math.round(bw * r / bh);
      g.fillStyle = color; g.fillRect(x - w, Math.round(ty + r), w * 2 + 1, 1);
      if (snow && (r < 3 || (r > bh - 3 && hash(i, r, x) < .45))) { g.fillStyle = snow; g.fillRect(x - w, Math.round(ty + r), r < 3 ? w * 2 + 1 : Math.max(2, w), 1); }
    }
  }
}
function bgCloud(g, x, y, w, c1, c2) {
  for (let i = 0; i < 5; i++) pxEllipse(g, x + i * w / 5, y + (i % 2) * 2 - (i === 2 ? 4 : 0), w / 5.2 + (i === 2 ? 4 : 0), w / 13 + (i === 2 ? 3 : 0), c1);
  g.fillStyle = c2; g.fillRect(Math.round(x - w / 8), Math.round(y + w / 16), Math.round(w * 1.02), 2);
}

const BACKDROPS = {
  kebun(g, W, H, gy) {
    bandSky(g, W, 0, gy - 18, ['#1c2a54', '#30406f', '#5c5486', '#9c6488', '#d88364', '#f2ae66', '#ffd68c']);
    pxDisc(g, W * .6, gy - 56, 21, '#ffcf72'); pxDisc(g, W * .6, gy - 56, 17, '#fff0b4');
    bgCloud(g, 40, 48, 74, '#b3718c', '#8a5c80'); bgCloud(g, 252, 34, 92, '#a8688a', '#7d5782'); bgCloud(g, 318, 82, 58, '#e29a6c', '#c47c66');
    ridge(g, W, gy - 24, 20, .018, 3, '#4a4a4e', gy);
    for (let x = 6; x < W; x += 21) bgPalm(g, x + ((hash(x, 1, 2) * 10) | 0), gy - 12, 26 + hash(x, 2, 2) * 18, '#303d2c', '#35322a', x);
    ridge(g, W, gy - 9, 7, .04, 11, '#26321c', gy);
    for (const [x, h] of [[18, 118], [56, 78], [W - 20, 128], [W - 62, 84]]) bgPalm(g, x, gy - 1, h, '#162610', '#2c1e0e', x + 40);
    g.fillStyle = '#4c3118'; g.fillRect(0, gy - 5, W, H - gy + 5);
    g.fillStyle = '#557c28'; g.fillRect(0, gy - 6, W, 3);
    for (let x = 0; x < W; x += 3) if (hash(x, 3, 4) < .6) { g.fillStyle = hash(x, 4, 4) < .5 ? '#6f9a34' : '#44661f'; g.fillRect(x, gy - 7 - ((hash(x, 5, 4) * 4) | 0), 1, 5); }
    for (let y = gy + 5; y < H; y += 6) { g.fillStyle = '#3a240f'; for (let x = (y % 12); x < W; x += 14) g.fillRect(x, y, 9, 1); }
    speckle(g, 0, gy - 2, W, H - gy + 2, ['#6a4624', '#38230e', '#7a5430'], .09, 21);
    speckle(g, 0, gy + 6, W, H - gy - 6, ['#d85a1a', '#9a2e0c'], .004, 33, 2);
  },
  kota(g, W, H, gy) {
    bandSky(g, W, 0, gy - 4, ['#03030d', '#070920', '#0c1032', '#141848', '#221e5e', '#38266e', '#53307a']);
    stars(g, W, 90, 70, 12);
    const tower = (x, w, h, col, lit, seed) => {
      g.fillStyle = col; g.fillRect(x, gy - 5 - h, w, h);
      if (hash(seed, 1, 3) < .5) g.fillRect(x + (w >> 1), gy - 5 - h - 9, 1, 9);
      for (let wy = gy - h; wy < gy - 12; wy += 6) for (let wx = x + 3; wx < x + w - 3; wx += 5) if (hash(wx, wy, seed) < lit) {
        g.fillStyle = hash(wx, wy, seed + 1) < .6 ? '#ffe08a' : '#74f0ff'; g.fillRect(wx, wy, 2, 3);
      }
    };
    for (let x = -6, i = 0; x < W; i++) { const w = 20 + ((hash(i, 1, 14) * 22) | 0); tower(x, w, 52 + ((hash(i, 2, 14) * 70) | 0), '#151c48', .1, i + 5); x += w + 2; }
    for (let x = -4, i = 0; x < W; i++) {
      const w = 26 + ((hash(i, 1, 15) * 30) | 0), h = 26 + ((hash(i, 2, 15) * 52) | 0);
      tower(x, w, h, '#0a0e27', .17, i + 40);
      if (i % 2 === 0) { g.fillStyle = i % 4 ? '#ff4fd8' : '#35e0ff'; g.fillRect(x + 2, gy - 5 - h + 2, w - 4, 1); }
      x += w + 6;
    }
    g.fillStyle = '#131522'; g.fillRect(0, gy - 5, W, H - gy + 5);
    g.fillStyle = '#35e0ff'; g.fillRect(0, gy - 6, W, 1); g.fillStyle = '#1c5f7a'; g.fillRect(0, gy - 5, W, 2);
    for (let x = 8; x < W; x += 34) { g.fillStyle = '#8d90ab'; g.fillRect(x, gy + 12, 18, 2); }
    for (let i = 0; i < 40; i++) { const x = (hash(i, 3, 16) * W) | 0; g.fillStyle = i % 3 ? 'rgba(53,224,255,.22)' : 'rgba(255,79,216,.2)'; g.fillRect(x, gy - 2 + ((hash(i, 4, 16) * 6) | 0), 1, 5 + ((hash(i, 5, 16) * 12) | 0)); }
    speckle(g, 0, gy - 2, W, H - gy + 2, ['#1f2233', '#0c0e18'], .1, 22);
    return (c, st) => {
      for (let i = 0; i < 6; i++) if (((st.time * 1.3 + i * .37) % 2) < 1) { c.fillStyle = i % 2 ? '#ff3a3a' : '#74f0ff'; c.fillRect((hash(i, 7, 17) * W) | 0, 40 + ((hash(i, 8, 17) * 90) | 0), 2, 2); }
    };
  },
  reruntuhan(g, W, H, gy) {
    bandSky(g, W, 0, gy - 4, ['#040107', '#0b0310', '#15051c', '#22082a', '#340a30', '#4c0e30', '#68122e']);
    const haze = g.createRadialGradient(W * .5, gy, 8, W * .5, gy, W * .55);
    haze.addColorStop(0, 'rgba(255,30,90,.38)'); haze.addColorStop(1, 'rgba(255,30,90,0)');
    g.fillStyle = haze; g.fillRect(0, 0, W, gy);
    stars(g, W, 70, 24, 31, ['#ff9ac0', '#a86ad8']);
    ridge(g, W, gy - 14, 26, .025, 41, '#1c0820', gy);
    /* lengkung gerbang runtuh */
    g.fillStyle = '#150718';
    for (let a = 0; a <= 40; a++) { const t = a / 40, ang = Math.PI + t * Math.PI * .82; pxDisc(g, 232 + Math.cos(ang) * 46, gy - 66 + Math.sin(ang) * 62, 5.5, '#150718'); }
    g.fillRect(182, gy - 68, 12, 66); g.fillRect(256, gy - 30, 12, 28);
    const pillar = (x, h, w, seed) => {
      g.fillStyle = '#12061a'; g.fillRect(x, gy - 4 - h, w, h);
      for (let i = 0; i < w; i += 2) { const j = (hash(i, seed, 42) * 9) | 0; g.fillRect(x + i, gy - 4 - h - j, 2, j); }
      g.fillStyle = '#3a1648'; g.fillRect(x, gy - 4 - h, 2, h);
      g.fillStyle = '#080209'; for (let i = 4; i < w - 2; i += 4) g.fillRect(x + i, gy - h + 2, 1, h - 10);
      g.fillStyle = '#12061a'; g.fillRect(x - 3, gy - 9, w + 6, 6);
    };
    pillar(14, 112, 18, 1); pillar(58, 54, 14, 2); pillar(124, 34, 12, 3); pillar(W - 40, 128, 20, 4); pillar(W - 82, 72, 14, 5);
    for (const [x, h, s] of [[86, 62, 51], [W - 110, 50, 52]]) bgDeadTree(g, x, gy - 3, h, '#0b030f', s);
    g.fillStyle = '#180d20'; g.fillRect(0, gy - 5, W, H - gy + 5);
    g.fillStyle = '#4a1e5c'; g.fillRect(0, gy - 6, W, 1);
    g.fillStyle = '#0a0510';
    for (let y = gy + 3, r = 0; y < H; y += 7 + r, r++) g.fillRect(0, y, W, 1);
    for (let i = -8; i <= 8; i++) pxLine(g, W / 2 + i * 26, gy - 4, W / 2 + i * 44, H, 1);
    speckle(g, 0, gy - 4, W, H - gy + 4, ['#2a1638', '#0c0612'], .1, 23);
    const cracks = [];
    for (let i = 0; i < 7; i++) {
      let x = 20 + i * 58 + hash(i, 1, 44) * 20, y = gy + 2 + hash(i, 2, 44) * 14;
      const pts = [[x, y]];
      for (let j = 1; j < 6; j++) { x += 5 + hash(i, j, 45) * 6; y += (hash(i, j, 46) - .5) * 6; pts.push([x, y]); }
      cracks.push(pts);
    }
    return (c, st) => {
      cracks.forEach((pts, i) => {
        const a = .35 + .3 * Math.sin(st.time * 1.7 + i * 1.9);
        c.fillStyle = `rgba(190,70,255,${a.toFixed(2)})`;
        for (let j = 0; j + 1 < pts.length; j++) pxLine(c, pts[j][0], pts[j][1], pts[j + 1][0], pts[j + 1][1], 1);
      });
    };
  },
  barat(g, W, H, gy) {
    bandSky(g, W, 0, gy - 4, ['#27143e', '#4e1f4e', '#842d4e', '#ba4640', '#e46e3a', '#f69a44', '#ffc565']);
    pxDisc(g, W * .53, gy - 34, 37, '#ffbd5c'); pxDisc(g, W * .53, gy - 34, 32, '#ffe29a');
    g.fillStyle = '#f69a44'; for (let i = 0; i < 6; i++) g.fillRect(W * .53 - 38, gy - 34 + i * 6, 76, 1 + (i >> 2));
    bgCloud(g, 30, 52, 80, '#8e3450', '#6c2a50'); bgCloud(g, 268, 36, 98, '#a23e4a', '#7c2e4e');
    const mesa = (x, w, h, col, seed) => {
      g.fillStyle = col;
      for (let i = 0; i < w; i++) {
        const edge = Math.min(i, w - 1 - i), top = gy - 8 - Math.min(h, edge * 3.2) - (edge * 3.2 > h ? (noise1(i * .18, seed) * 5) | 0 : 0);
        g.fillRect(x + i, Math.round(top), 1, gy - 4 - Math.round(top));
      }
    };
    mesa(-20, 130, 56, '#702c36', 1); mesa(236, 100, 70, '#6a2834', 2); mesa(318, 120, 40, '#702c36', 3);
    ridge(g, W, gy - 8, 9, .03, 61, '#4c1d28', gy);
    /* kedai koboi */
    g.fillStyle = '#2c101a';
    g.fillRect(14, gy - 54, 62, 50); g.fillRect(22, gy - 68, 46, 15); g.fillRect(10, gy - 34, 70, 4); g.fillRect(14, gy - 30, 3, 26); g.fillRect(73, gy - 30, 3, 26);
    for (const x of [22, 56]) { g.fillStyle = '#ffc565'; g.fillRect(x, gy - 48, 11, 10); g.fillStyle = '#2c101a'; g.fillRect(x + 5, gy - 48, 1, 10); g.fillRect(x, gy - 43, 11, 1); }
    g.fillStyle = '#ffd98a'; g.fillRect(38, gy - 22, 14, 18); g.fillStyle = '#2c101a'; g.fillRect(38, gy - 18, 14, 8);
    drawText(g, 'SALOON', 45, gy - 64, '#ffc565', 1, null, 'center');
    const cactus = (x, h, col) => {
      g.fillStyle = col; g.fillRect(x - 3, gy - 3 - h, 6, h);
      g.fillRect(x - 11, gy - h * .62, 8, 4); g.fillRect(x - 11, gy - h * .62 - h * .24, 4, h * .26);
      g.fillRect(x + 3, gy - h * .45, 8, 4); g.fillRect(x + 7, gy - h * .45 - h * .3, 4, h * .32);
      pxDisc(g, x, gy - 3 - h, 3, col);
    };
    cactus(110, 34, '#2a1018'); cactus(W - 26, 56, '#24101a'); cactus(W - 118, 22, '#3a1620');
    for (let x = 80; x < 140; x += 14) { g.fillStyle = '#3a1418'; g.fillRect(x, gy - 16, 3, 13); g.fillRect(x, gy - 13, 14, 2); }
    g.fillStyle = '#b46c34'; g.fillRect(0, gy - 5, W, H - gy + 5);
    g.fillStyle = '#d89048'; g.fillRect(0, gy - 5, W, 2);
    for (let y = gy + 4; y < H; y += 5) { g.fillStyle = '#92521f'; for (let x = (y * 7) % 23; x < W; x += 31) g.fillRect(x, y, 12 + (y % 7), 1); }
    speckle(g, 0, gy - 3, W, H - gy + 3, ['#cc8442', '#844818', '#e0a058'], .09, 24);
  },
  salju(g, W, H, gy) {
    bandSky(g, W, 0, gy - 4, ['#0e1732', '#182848', '#263c62', '#3c547e', '#5c7599', '#8098b6', '#a2b8cf']);
    stars(g, W, 60, 30, 71);
    const peak = (x, y, w, col, cap) => {
      for (let r = 0; r < gy - y; r++) {
        const half = Math.round(r * w / (gy - y));
        g.fillStyle = col; g.fillRect(x - half, y + r, half * 2 + 1, 1);
        g.fillStyle = 'rgba(0,0,30,.18)'; g.fillRect(x + 1, y + r, half, 1);
        if (r < (gy - y) * .3 + noise1(r * .5, x) * 6) { g.fillStyle = cap; g.fillRect(x - half, y + r, half + 1 + ((hash(r, x, 72) * 4) | 0), 1); }
      }
    };
    peak(70, 62, 120, '#42597c', '#cfdcee'); peak(206, 84, 110, '#3a5072', '#c2d2e8'); peak(330, 54, 130, '#455e82', '#d8e4f4');
    ridge(g, W, gy - 18, 14, .02, 73, '#7890b0', gy);
    for (let x = 4; x < W; x += 15) bgPine(g, x + ((hash(x, 1, 74) * 8) | 0), gy - 11, 22 + ((hash(x, 2, 74) * 18) | 0), '#2c4456', '#b8cce4');
    for (const [x, h] of [[18, 78], [48, 52], [W - 18, 88], [W - 52, 56]]) bgPine(g, x, gy - 2, h, '#162a38', '#e4eefa');
    ridge(g, W, gy - 4, 4, .05, 75, '#e2ecf8', gy);
    g.fillStyle = '#cfdcee'; g.fillRect(0, gy - 4, W, H - gy + 4);
    g.fillStyle = '#f4f9ff'; g.fillRect(0, gy - 5, W, 2);
    for (let i = 0; i < 26; i++) pxEllipse(g, hash(i, 1, 76) * W, gy + 4 + hash(i, 2, 76) * (H - gy - 4), 8 + hash(i, 3, 76) * 18, 1.5 + hash(i, 4, 76) * 2, i % 3 ? '#b4c6e0' : '#eef5ff');
    speckle(g, 0, gy - 3, W, H - gy + 3, ['#ffffff', '#a2b6d4'], .05, 25);
  },
  padang(g, W, H, gy) {
    bandSky(g, W, 0, gy - 4, ['#2c61a8', '#3f7ac0', '#5993d2', '#7eb1e2', '#a6ceee', '#cde6f5', '#e8f4f6']);
    pxDisc(g, 330, 38, 15, '#fff3c0'); pxDisc(g, 330, 38, 11, '#fffbe6');
    bgCloud(g, 34, 40, 86, '#ffffff', '#c6dcef'); bgCloud(g, 206, 64, 62, '#f4fbff', '#bcd4ea'); bgCloud(g, 108, 88, 48, '#e8f4fc', '#b6d0e8');
    ridge(g, W, gy - 30, 30, .013, 81, '#6c9a86', gy);
    ridge(g, W, gy - 16, 22, .019, 82, '#58904e', gy);
    for (let i = 0; i < 34; i++) { const x = hash(i, 1, 83) * W, y = gy - 18 - hash(i, 2, 83) * 8; pxDisc(g, x, y, 3 + hash(i, 3, 83) * 3, '#3c7236'); pxDisc(g, x - 1, y - 1, 2, '#4e8a40'); }
    ridge(g, W, gy - 7, 8, .028, 84, '#437c30', gy);
    for (let x = 2; x < W; x += 18) { g.fillStyle = '#6a4a28'; g.fillRect(x, gy - 22, 3, 18); g.fillStyle = '#8a6638'; g.fillRect(x, gy - 22, 1, 18); }
    for (const y of [gy - 19, gy - 12]) { g.fillStyle = '#7a5830'; g.fillRect(0, y, W, 2); g.fillStyle = '#a47c46'; g.fillRect(0, y, W, 1); }
    g.fillStyle = '#4a842e'; g.fillRect(0, gy - 5, W, H - gy + 5);
    for (let x = 0; x < W; x += 2) if (hash(x, 3, 85) < .66) { g.fillStyle = hash(x, 4, 85) < .5 ? '#6cab3c' : '#35641f'; g.fillRect(x, gy - 7 - ((hash(x, 5, 85) * 4) | 0), 1, 5); }
    for (let y = gy + 4; y < H; y += 6) for (let x = (y * 5) % 11; x < W; x += 9) if (hash(x, y, 86) < .5) { g.fillStyle = '#5c9a36'; g.fillRect(x, y - 2, 1, 3); }
    speckle(g, 0, gy - 2, W, H - gy + 2, ['#5e9c38', '#38681f'], .12, 26);
    speckle(g, 0, gy, W, H - gy, ['#ffe96a', '#ffffff', '#ff9ab8'], .006, 87);
  },
  gang(g, W, H, gy) {
    g.fillStyle = '#190d0e'; g.fillRect(0, 0, W, gy);
    for (let y = 0, r = 0; y < gy - 4; y += 7, r++) for (let x = -(r % 2) * 8; x < W; x += 16) {
      g.fillStyle = ['#46261f', '#522d24', '#3b201c', '#4c2a20'][(hash(x, y, 91) * 4) | 0]; g.fillRect(x, y, 15, 6);
      g.fillStyle = 'rgba(255,190,150,.07)'; g.fillRect(x, y, 15, 1);
    }
    const dark = g.createLinearGradient(0, 0, 0, gy);
    dark.addColorStop(0, 'rgba(4,3,12,.88)'); dark.addColorStop(.55, 'rgba(4,3,12,.38)'); dark.addColorStop(1, 'rgba(4,3,12,.2)');
    g.fillStyle = dark; g.fillRect(0, 0, W, gy);
    /* pintu gulung */
    g.fillStyle = '#0e0d14'; g.fillRect(176, gy - 104, 96, 101);
    for (let y = gy - 100; y < gy - 4; y += 5) { g.fillStyle = '#34343f'; g.fillRect(180, y, 88, 3); g.fillStyle = '#4a4a58'; g.fillRect(180, y, 88, 1); }
    g.fillStyle = '#16151c'; g.fillRect(218, gy - 14, 12, 4);
    /* pipa & kotak listrik */
    g.fillStyle = '#26242e'; g.fillRect(300, 0, 5, gy - 4); g.fillRect(300, 62, 40, 4); g.fillRect(336, 62, 4, gy - 66);
    g.fillStyle = '#3c3a48'; g.fillRect(301, 0, 1, gy - 4);
    g.fillStyle = '#2c3440'; g.fillRect(356, 78, 24, 30); g.fillStyle = '#e0b030'; g.fillRect(364, 88, 8, 8);
    /* tong sampah & peti */
    const bin = x => { g.fillStyle = '#1f3a30'; g.fillRect(x, gy - 30, 24, 27); g.fillStyle = '#2f5646'; g.fillRect(x - 2, gy - 34, 28, 5); g.fillStyle = '#142820'; for (let i = 5; i < 24; i += 7) g.fillRect(x + i, gy - 28, 2, 23); };
    bin(352); bin(120);
    for (const [x, y] of [[376, gy - 20], [96, gy - 18]]) { g.fillStyle = '#5a3c1c'; g.fillRect(x, y, 19, 16); g.fillStyle = '#7c5628'; g.fillRect(x, y, 19, 2); g.fillRect(x, y, 2, 16); pxLine(g, x + 2, y + 14, x + 17, y + 3, 1, '#7c5628'); }
    g.fillStyle = '#18171f'; g.fillRect(0, gy - 5, W, H - gy + 5);
    g.fillStyle = '#383643'; g.fillRect(0, gy - 6, W, 2);
    speckle(g, 0, gy - 3, W, H - gy + 3, ['#26242f', '#0e0d13', '#34323e'], .14, 27);
    for (let i = 0; i < 4; i++) pxEllipse(g, 40 + i * 108, gy + 9 + (i % 2) * 7, 26, 3, 'rgba(255,196,110,.16)');
    /* lampu jalan */
    g.fillStyle = '#0a090e'; g.fillRect(42, 44, 4, gy - 48); g.fillRect(42, 44, 24, 3); g.fillRect(56, 46, 14, 6);
    return (c, st) => {
      const flick = hash((st.time * 12) | 0, 3, 92) < .035 ? .35 : 1;
      const cone = c.createLinearGradient(0, 52, 0, gy);
      cone.addColorStop(0, `rgba(255,210,130,${.3 * flick})`); cone.addColorStop(1, 'rgba(255,210,130,.03)');
      c.fillStyle = cone; c.beginPath(); c.moveTo(57, 52); c.lineTo(69, 52); c.lineTo(132, gy); c.lineTo(4, gy); c.closePath(); c.fill();
      c.fillStyle = flick > .5 ? '#fff0c0' : '#8a7a50'; c.fillRect(57, 51, 12, 2);
      st.glow(63, 52, 15, '#ffd27a', .8 * flick);
    };
  },
  hutan(g, W, H, gy) {
    bandSky(g, W, 0, gy - 4, ['#01030a', '#030c16', '#061620', '#09212c', '#0d2c38', '#123844']);
    stars(g, W, 110, 55, 101, ['#cfe8ff', '#6c93b4', '#44607c']);
    ridge(g, W, gy - 34, 22, .018, 102, '#0b2029', gy);
    for (let x = 3; x < W; x += 19) bgDeadTree(g, x + ((hash(x, 1, 103) * 12) | 0), gy - 20, 28 + hash(x, 2, 103) * 26, '#0d252d', x);
    const mist = g.createLinearGradient(0, gy - 60, 0, gy - 6);
    mist.addColorStop(0, 'rgba(90,150,170,0)'); mist.addColorStop(1, 'rgba(90,150,170,.24)');
    g.fillStyle = mist; g.fillRect(0, gy - 60, W, 56);
    ridge(g, W, gy - 12, 10, .03, 104, '#08171c', gy);
    for (const [x, h, s] of [[22, 118, 111], [74, 66, 112], [W - 28, 134, 113], [W - 84, 74, 114], [206, 40, 115]]) bgDeadTree(g, x, gy - 2, h, '#030a0d', s);
    g.fillStyle = '#0a1411'; g.fillRect(0, gy - 5, W, H - gy + 5);
    for (let x = 0; x < W; x += 2) if (hash(x, 3, 105) < .5) { g.fillStyle = hash(x, 4, 105) < .5 ? '#1b3629' : '#12241c'; g.fillRect(x, gy - 6 - ((hash(x, 5, 105) * 5) | 0), 1, 5); }
    for (let i = 0; i < 9; i++) { const x = hash(i, 1, 106) * W, y = gy + 5 + hash(i, 2, 106) * 12; pxEllipse(g, x, y, 4 + hash(i, 3, 106) * 6, 2.4, '#1d2a2c'); pxEllipse(g, x - 1, y - 1, 3, 1, '#31464a'); }
    speckle(g, 0, gy - 3, W, H - gy + 3, ['#13241d', '#050b09'], .12, 28);
    return (c, st) => {
      for (let i = 0; i < 6; i++) {
        const x = ((hash(i, 1, 107) * (W + 160) + st.time * (4 + i * 1.7)) % (W + 160)) - 80;
        pxEllipse(c, x, gy - 8 + (i % 3) * 7, 40 + (i % 3) * 14, 3.5 + (i % 2) * 2, 'rgba(130,185,205,.09)');
      }
    };
  },
  /* gelanggang Ergo Arena: malam, tribun bersiluet, lampu sorot, lantai bergaris kuning */
  arena(g, W, H, gy) {
    bandSky(g, W, 0, gy - 4, ['#040820', '#071033', '#0b1848', '#102262', '#172f7e', '#213f98']);
    stars(g, W, 80, 36, 201);
    g.fillStyle = '#050a24'; g.fillRect(0, gy - 44, W, 40);
    for (let x = 0; x < W; x += 3) {
      const hh = 2 + ((hash(x, 1, 202) * 4) | 0);
      g.fillStyle = hash(x, 2, 202) < .5 ? '#0a1236' : '#0d173f'; g.fillRect(x, gy - 46 - hh + 2, 3, hh + 2);
      if (hash(x, 3, 202) < .09) { g.fillStyle = hash(x, 4, 202) < .5 ? '#ffe14a' : '#7ff4ff'; g.fillRect(x + 1, gy - 42 - ((hash(x, 5, 202) * 20) | 0), 1, 1); }
    }
    for (const x of [26, W - 26]) {
      g.fillStyle = '#0b1230'; g.fillRect(x - 1, gy - 92, 3, 90);
      g.fillStyle = '#e8f1ff'; for (let i = 0; i < 3; i++) g.fillRect(x - 6 + i * 5, gy - 98, 4, 3);
    }
    g.fillStyle = '#0a1230'; g.fillRect(0, gy - 5, W, H - gy + 5);
    g.fillStyle = '#ffe14a'; g.fillRect(0, gy - 5, W, 2);
    for (let i = -6; i <= 6; i++) pxLine(g, W / 2 + i * 14, gy - 3, W / 2 + i * 64, H, 1, 'rgba(255,225,74,.2)');
    g.fillStyle = 'rgba(255,225,74,.32)'; g.fillRect(W / 2 - 1, gy - 3, 2, H - gy + 3);
    speckle(g, 0, gy - 3, W, H - gy + 3, ['#16224f', '#080e26'], .1, 211);
    return (c, st) => {
      for (const [x, dir] of [[26, 1], [W - 26, -1]]) {
        const sway = Math.sin(st.time * .8 + x) * 12;
        c.fillStyle = 'rgba(190,220,255,.055)';
        c.beginPath(); c.moveTo(x, gy - 96); c.lineTo(x + dir * (60 + sway), gy); c.lineTo(x + dir * (128 + sway), gy); c.closePath(); c.fill();
      }
    };
  }
};
function paintBackground(W, H, gy, theme) {
  const c = mkCanvas(W, H), g = c.getContext('2d');
  const live = (BACKDROPS[theme] || BACKDROPS.padang)(g, W, H, gy);
  if (live) c.live = live;
  return c;
}

/* ===== 11-skills-rare.js ===== */
/* ============================================================
   Alat bantu skill + skill pahlawan RARE
   ============================================================ */
const SKILLS = {};
const easeBack = t => { const c = 1.7, u = t - 1; return 1 + (c + 1) * u * u * u + c * u * u; };
const quant = (v, n) => Math.round(clamp(v, 0, 1) * n) / n;

/* pohon sawit yang bisa tumbuh & berputar (titik putar di tengah) */
function drawTree(g, img, x, base, s, rot = 0, flip = false) {
  if (s <= .03) return;
  g.save(); g.translate(Math.round(x), Math.round(base - 32 * s)); if (rot) g.rotate(rot); g.scale(flip ? -s : s, s);
  g.drawImage(img, -39, -40); g.restore();
}
function leavesAt(st, x, y, n, spd = 120) {
  st.burst(x, y, { n, type: 'creature', name: 'daun', v0: 30, v1: spd, g: 150, drag: 2.4, l0: .6, l1: 1.25, vr: 9, floor: st.ground + 5, fadeAt: .7 });
}
function fruitBurst(st, x, y, n) {
  st.burst(x, y, { n, type: 'creature', name: 'buah', fr: 3, v0: 70, v1: 200, a0: Math.PI * 1.08, a1: Math.PI * 1.92, g: 520, drag: .6, l0: .8, l1: 1.4, floor: st.ground + 3, bounce: .45, vr: 11, fadeAt: .75 });
}
function knockUp(st, height, dur) {
  const e = st.enemy;
  return st.fork(async () => {
    await st.tween(dur, k => { e.dy = -Math.sin(k * Math.PI) * height; e.rot = Math.sin(k * Math.PI) * .22; }, linear);
    e.dy = 0; e.rot = 0;
    st.shake(2.6, .2); st.dust(e.x, st.ground + 1, 12);
  });
}
function drawStar(g, x, y, c) {
  x = Math.round(x); y = Math.round(y);
  g.fillStyle = '#4a2a00'; g.fillRect(x - 2, y - 4, 5, 9); g.fillRect(x - 4, y - 2, 9, 5);
  g.fillStyle = c; g.fillRect(x - 1, y - 3, 3, 7); g.fillRect(x - 3, y - 1, 7, 3);
  g.fillStyle = '#ffffff'; g.fillRect(x, y, 1, 1);
}
function dizzy(st, dur) {
  const e = st.enemy;
  const fx = st.addFx({ draw: g => { for (let i = 0; i < 3; i++) { const a = st.time * 7 + i * TAU / 3; drawStar(g, e.x + e.dx + Math.cos(a) * 21, e.y + e.dy - e.h - 7 + Math.sin(a) * 5, '#ffe14a'); } } });
  return st.fork(async () => { try { await st.wait(dur); } finally { st.removeFx(fx); } });
}

/* =============== PARORO =============== */
SKILLS.paroro = {
  async sawit(st, h) {
    const img = renderCreature('sawit');
    h.set('attack');
    const held = st.addFx({ draw: g => { const [x, y] = st.hand(h, 'r'); drawRot(g, img, x, y - 8); } });
    await st.wait(.25);
    st.removeFx(held); st.sfx('swish');
    const from = st.hand(h, 'r'), to = st.mid(.56);
    await st.projectile({
      from, to, dur: .46, arc: 42, spin: 18, draw: (g, p) => drawRot(g, img, p.x, p.y, p.rot, 1.15),
      trail: p => { if (Math.random() < .45) st.spawn({ type: 'creature', name: 'daun', x: p.x - 6, y: p.y, vx: rnd(-50, -8), vy: rnd(-10, 36), g: 70, vr: 7, life: .5, sc: .75 }); }
    });
    st.hit({ kb: 9, shake: 4, word: 'BUK!', sfx: 'thud', colors: ['#ffd76a', '#ff8a1e', '#ffffff'] });
    st.sfx('leaves');
    fruitBurst(st, to[0], to[1], 15); leavesAt(st, to[0], to[1], 6);
    await st.wait(.65);
  },
  async pusaran(st, h) {
    const img = renderCreature('sawit'), N = 8, t0 = st.time;
    h.set('cast'); st.sfx('whoosh'); st.sfx('leaves');
    const orbs = Array.from({ length: N }, (_, i) => ({ a: i / N * TAU, on: true }));
    const pos = o => {
      const age = st.time - t0, r = Math.min(52, 10 + age * 60), ang = o.a + age * 6.4;
      return [h.x + Math.cos(ang) * r, h.y - 60 + Math.sin(ang) * r * .36 - Math.min(12, age * 14), Math.sin(ang)];
    };
    const ring = front => ({ layer: front ? 'front' : 'back', draw: g => orbs.forEach(o => { if (!o.on) return; const [x, y, d] = pos(o); if ((d >= 0) === front) drawRot(g, img, x, y, st.time * 11 + o.a, .82 + (d + 1) * .13); }) });
    const f1 = st.addFx(ring(false)), f2 = st.addFx(ring(true));
    for (let i = 0; i < 12; i++) { leavesAt(st, h.x + rnd(-40, 40), h.y - rnd(30, 90), 1, 60); await st.wait(.085); }
    st.sfx('leaves');
    const flights = [];
    for (let i = 0; i < N; i++) {
      const o = orbs[i], [x, y] = pos(o);
      o.on = false; st.sfx('swish');
      const to = [st.enemy.x + rnd(-20, 6), st.enemy.y - st.enemy.h * rnd(.22, .86)];
      flights.push(st.fork(async () => {
        await st.projectile({ from: [x, y], to, dur: .3, arc: rnd(-14, 34), spin: 22, draw: (g, p) => drawRot(g, img, p.x, p.y, p.rot) });
        st.hit({ kb: 4, shake: 2.2, sparks: 5, star: i % 2 === 0, sfx: i % 2 ? 'thud' : 'punch', colors: ['#ffd76a', '#ff8a1e', '#ffffff'] });
        fruitBurst(st, to[0], to[1], 4);
      }));
      await st.wait(.09);
    }
    await Promise.all(flights);
    st.removeFx(f1); st.removeFx(f2);
    st.hit({ kb: 11, shake: 5.5, word: 'PLAK!', wordSize: 2, sfx: 'thud', starR: 17 });
    leavesAt(st, ...st.mid(), 14, 160); st.sfx('leaves');
    await st.wait(.55);
  },
  async pohon(st, h) {
    const img = renderCreature('pohon'), e = st.enemy;
    h.set('cast'); st.sfx('grow');
    const tree = { x: h.x + 50, base: st.ground + 1, s: .05, rot: 0 };
    const fx = st.addFx({ draw: g => drawTree(g, img, tree.x, tree.base, tree.s, tree.rot) });
    st.dust(tree.x, st.ground, 10, { colors: ['#6a4624', '#8a5c30', '#4a2e14'] });
    await st.tween(.6, k => { tree.s = .05 + .95 * k; }, easeBack);
    leavesAt(st, tree.x, st.ground - 54, 6, 70);
    await st.wait(.18);
    h.set('attack', .75); st.sfx('whoosh');
    const x0 = tree.x, b0 = tree.base;
    await st.tween(.26, k => { tree.x = lerp(x0, h.x + 14, k); tree.base = lerp(b0, st.ground - 66, k); tree.rot = -.7 * k; }, easeOut);
    st.removeFx(fx);
    const from = [h.x + 40, h.y - 98], to = st.mid(.6);
    st.sfx('swish');
    await st.projectile({
      from, to, dur: .56, arc: 36, spin: 13, rot0: -.7,
      draw: (g, p) => drawTree(g, img, p.x, p.y + 32 * 1.06, 1.06, p.rot),
      trail: p => { if (Math.random() < .6) leavesAt(st, p.x, p.y, 1, 70); }
    });
    st.sfx('boom'); st.sfx('leaves'); st.flash('#d8ff9a', .4);
    st.hit({ kb: 16, shake: 8, word: 'BRUAK!', wordSize: 2, sfx: null, starR: 22, colors: ['#c8f060', '#ffd76a', '#ffffff'] });
    leavesAt(st, to[0], to[1], 30, 230); fruitBurst(st, to[0], to[1], 20);
    st.ring(e.x, st.ground, { r1: 76, th: 5, sq: .24, color: '#c8f060' });
    st.dust(e.x, st.ground, 16);
    knockUp(st, 16, .35);
    await st.wait(.8);
  },
  async panen(st, h) {
    const img = renderCreature('pohon'), bunch = renderCreature('sawit'), e = st.enemy;
    h.set('win'); st.sfx('grow'); st.fade('dim', .22, .4);
    const trees = [[-66, .92], [56, 1.08], [-36, .64], [76, .76]].map(([dx, s], i) => ({ x: e.x + dx, s: 0, to: s, flip: i % 2 === 1 }));
    const fxT = trees.map(t => st.addFx({ layer: 'back', draw: g => drawTree(g, img, t.x, st.ground + 1, t.s, 0, t.flip) }));
    for (const t of trees) {
      st.fork(() => st.tween(.5, k => { t.s = t.to * k; }, easeBack));
      st.dust(t.x, st.ground, 7, { colors: ['#6a4624', '#8a5c30'] }); st.sfx('leaves');
      await st.wait(.15);
    }
    await st.wait(.35);
    h.set('point'); st.sfx('rumble', { dur: 1.9 }); st.shake(2, 1.6);
    const rain = [];
    for (let i = 0; i < 24; i++) {
      const tx = e.x + rnd(-44, 36), ty = e.y - rnd(8, e.h * .86), big = i % 5 === 0;
      rain.push(st.fork(async () => {
        await st.projectile({ from: [tx - rnd(8, 60), -18], to: [tx, ty], dur: rnd(.28, .42), spin: rnd(-18, 18), ease: easeIn, draw: (g, p) => drawRot(g, bunch, p.x, p.y, p.rot, big ? 1.35 : .9) });
        fruitBurst(st, tx, ty, 3);
        st.hit({ kb: 3, shake: 2.4, sparks: 3, star: big, sfx: i % 3 ? 'thud' : null, flash: .45, colors: ['#ffd76a', '#ff8a1e'] });
      }));
      if (i % 3 === 0) leavesAt(st, e.x + rnd(-80, 70), rnd(34, 96), 3, 70);
      await st.wait(.07);
    }
    await Promise.all(rain);
    await st.wait(.15);
    h.set('attack', .8); st.sfx('whoosh'); st.fade('dim', .45, .3);
    const to = st.mid(.62);
    await st.projectile({
      from: [e.x - 46, -52], to, dur: .62, spin: 7, ease: easeIn, em: true,
      draw: (g, p, s, isEm) => { if (!isEm) { drawRot(g, bunch, p.x, p.y, p.rot, 3.4); s.glow(p.x, p.y, 40, '#ff9a2a', .6); } },
      trail: p => { st.spawn({ type: 'flame', x: p.x + rnd(-14, 14), y: p.y + rnd(-18, 2), s: rnd(3, 6), color: '#ff8a14', inner: '#ffe27a', vy: -30, life: .3, em: true }); }
    });
    st.flash('#ffd27a', .92); st.shake(10, .6); st.sfx('boom'); st.sfx('leaves');
    fruitBurst(st, to[0], to[1], 44); leavesAt(st, to[0], to[1], 32, 260);
    st.ring(to[0], to[1], { r1: 96, th: 9, color: '#ffb03a', life: .55 });
    st.hit({ kb: 14, shake: 10, sfx: null, starR: 28 });
    await st.ko();
    await st.tween(.4, k => trees.forEach(t => { t.s = t.to * (1 - k); }));
    fxT.forEach(f => st.removeFx(f));
  }
};

/* =============== FUADGH =============== */
function gunShot(st, from, to, o = {}) {
  const [x, y] = from, dx = to[0] - x, dy = to[1] - y, L = Math.hypot(dx, dy) || 1;
  st.sfx('shot');
  st.impact(x + 3, y, '#ffd24a', o.big ? 15 : 9, { life: .1 });
  st.burst(x + 2, y, { n: 8, color: ['#fff6b0', '#ffb030', '#ff7a1a'], a0: -.55, a1: .55, v0: 100, v1: 240, l0: .06, l1: .16, em: true });
  st.smoke(x + 5, y - 3, 3, ['#d8d0c8', '#a8a098'], { jx: 2, jy: 2 });
  if (o.casing !== false) {
    st.sfx('shell');
    st.spawn({ type: 'px', x: x - 14, y: y - 2, s: 2, color: '#ecc04a', vx: rnd(-80, -24), vy: rnd(-160, -95), g: 540, floor: st.ground + 3, bounce: .42, life: 1.15, fadeAt: .8 });
  }
  return st.fork(async () => {
    await st.projectile({
      from, to, dur: o.dur || .12, em: true,
      draw: (g, p) => {
        const tail = Math.min(40, p.k * L);
        pxTaper(g, [[p.x - dx / L * tail, p.y - dy / L * tail], [p.x, p.y]], .6, 2.2, '#ffcf52');
        g.fillStyle = '#ffffff'; g.fillRect(Math.round(p.x) - 2, Math.round(p.y) - 1, 4, 2);
      }
    });
    st.hit(Object.assign({ kb: 4, shake: 2.2, sparks: 7, sfx: null, colors: ['#ffffff', '#ffd24a', '#ff8a2a'] }, o.hit));
    st.smoke(to[0], to[1], 2, ['#8a8078', '#c8bcae'], { jx: 3, jy: 3 });
  });
}
const muzzle = (st, h, side) => { const [x, y] = st.hand(h, side); return [x + 18, y - 4]; };
const foeSpot = (st, a = .28, b = .84) => [st.enemy.x - rnd(4, 24), st.enemy.y - st.enemy.h * rnd(a, b)];

SKILLS.fuadgh = {
  async tembak(st, h) {
    h.set('aim'); st.sfx('cock');
    await st.wait(.34);
    for (let i = 0; i < 2; i++) {
      h.set('shoot');
      const shot = gunShot(st, muzzle(st, h, 'r'), foeSpot(st, i ? .3 : .56, i ? .44 : .7), { hit: { word: 'DOR!', kb: 7, shake: 3.6 } });
      await st.wait(.14); h.set('aim');
      await shot; await st.wait(.2);
    }
    st.sfx('ricochet');
    await st.wait(.4);
  },
  async rentetan(st, h) {
    h.set('aim'); st.sfx('cock');
    await st.wait(.3);
    h.set('shoot', 1.2);
    const all = [];
    for (let i = 0; i < 6; i++) {
      all.push(gunShot(st, muzzle(st, h, 'r'), foeSpot(st), { hit: { word: i % 2 ? 'DOR!' : null } }));
      await st.wait(.125);
    }
    await Promise.all(all);
    h.set('aim'); st.sfx('ricochet');
    st.hit({ kb: 11, shake: 5, word: 'BANG!', wordSize: 2, sfx: 'thud', starR: 17 });
    await st.wait(.5);
  },
  async dua(st, h) {
    h.set('charge'); st.sfx('cock'); st.sfx('cock', { delay: .13 });
    await st.wait(.42);
    const all = [];
    for (let i = 0; i < 12; i++) {
      all.push(gunShot(st, muzzle(st, h, i % 2 ? 'l' : 'r'), foeSpot(st, .2, .9), { casing: i % 3 === 0, hit: { kb: 3, shake: 2.4, star: i % 3 === 0 } }));
      await st.wait(.085);
    }
    await Promise.all(all);
    st.sfx('ricochet');
    st.hit({ kb: 13, shake: 6, word: 'DOR DOR!', wordSize: 2, sfx: 'thud', starR: 19 });
    await st.wait(.5);
  },
  async senja(st, h) {
    const e = st.enemy;
    h.set('idle');
    st.fx.tintColor = '#c06a22'; st.fx.tintMode = 'color';
    st.fade('tint', .52, .6); st.fade('lb', 1, .35);
    st.sfx('wind', { dur: 3.3 });
    const weed = tumbleweedSprite();
    st.fork(() => st.projectile({
      from: [st.W + 24, st.ground - 11], to: [-34, st.ground - 11], dur: 2.8,
      draw: (g, p) => drawRot(g, weed, p.x, p.y - Math.abs(Math.sin(p.k * 17)) * 10, -p.k * 28),
      trail: p => { if (Math.random() < .14) st.dust(p.x, st.ground + 2, 1); }
    }));
    await st.wait(.35);
    st.fork(() => st.zoom(1.3, st.homeX + 62, st.ground - 66, 1.3));
    for (const n of ['3', '2', '1']) {
      st.say(st.homeX + 92, st.ground - 116, n, '#ffe9b0', 4, { life: .62, vy: -5 });
      st.sfx('heartbeat');
      await st.wait(.66);
    }
    await st.zoom(1, st.W / 2, st.H / 2, .13);
    h.set('aim'); st.sfx('cock');
    await st.wait(.26);
    const from = muzzle(st, h, 'r'), to = [e.x - 12, e.y - e.h * .58];
    h.set('shoot', .6);
    st.flash('#fff8e0', .92); st.sfx('shot'); st.sfx('boom', { delay: .04 }); st.shake(7, .3);
    st.impact(from[0] + 4, from[1], '#ffd24a', 24, { life: .22 });
    st.smoke(from[0] + 8, from[1] - 3, 9, ['#e8e0d4', '#b0a69a'], { jx: 5, jy: 4 });
    let last = 0;
    await st.projectile({
      from, to, dur: .62, em: true,
      draw: (g, p) => {
        pxTaper(g, [from, [p.x, p.y]], .6, 3.2, '#ff9a2a');
        pxDisc(g, p.x, p.y, 4, '#ffe27a'); pxDisc(g, p.x + 1, p.y, 2.2, '#ffffff');
      },
      trail: p => { if (p.k - last > .17) { last = p.k; st.ring(p.x, p.y, { r0: 2, r1: 15, th: 2, color: '#ffe9b0', life: .32 }); } }
    });
    h.set('aim');
    st.flash('#fff2c0', .95); st.shake(11, .55); st.sfx('ricochet');
    st.impact(to[0], to[1], '#ffe27a', 36, { life: .45 });
    st.ring(to[0], to[1], { r1: 96, th: 9, color: '#ffd24a', life: .55 });
    st.burst(to[0], to[1], { n: 34, color: ['#ffffff', '#ffd24a', '#ff8a2a'], v0: 80, v1: 320, l0: .25, l1: .7, s: [1, 3], em: true });
    st.say(to[0] - 84, to[1] - 42, 'DOOR!', '#ffe27a', 3, { life: .9 });
    st.hit({ kb: 16, shake: 11, sfx: 'boom', star: false, sparks: 0 });
    await st.wait(.22);
    await st.ko();
    h.set('win');
    await st.wait(.25);
  }
};

/* =============== PUANK =============== */
const SADDLE = [-5, -8];
function bullBob(b) {
  const f = b.frame();
  return b.anim === 'run' ? Math.round(-Math.abs(Math.sin(f / 6 * TAU)) * 3.4) : (b.anim === 'idle' && (f === 1 || f === 2) ? 1 : 0);
}
function spawnBull(st, x, o = {}) {
  const b = st.actor(Object.assign({ kind: 'creature', id: 'bull', x, z: 28, sw: 46 }, o));
  let acc = 0;
  b.onUpdate = (a, dt) => {
    if (a.anim !== 'run' || a.alpha < .5) return;
    acc += dt * 15 * st.q;
    while (acc >= 1) { acc -= 1; st.dust(a.x - (a.flip ? -30 : 30), a.y + 2, 1, { layer: 'back' }); }
  };
  return b;
}
/* pahlawan menempel di punggung banteng */
function mountBull(st, h, b) {
  h.set('ride'); h.shadow = 0;
  const stick = () => {
    h.x = b.x + SADDLE[0] * (b.flip ? -1 : 1); h.y = b.y;
    h.dx = b.dx; h.dy = b.dy + SADDLE[1] + bullBob(b); h.flip = b.flip; h.z = b.z + .5;
  };
  h.onUpdate = stick;
  stick();
}

SKILLS.puank = {
  async seruduk(st, h) {
    const e = st.enemy;
    h.set('point'); st.sfx('moo', { pitch: .95 });
    const b = spawnBull(st, -80, { z: 16 });
    b.set('run'); st.sfx('hoof', { n: 2 });
    await st.move(b, { x: 38 }, .55, easeOut);
    b.set('charge'); st.sfx('snort'); st.dust(62, st.ground + 1, 10);
    await st.wait(.6);
    st.sfx('moo', { pitch: 1.1 }); st.sfx('hoof', { n: 3 }); st.sfx('rumble', { dur: .85 });
    b.z = 28; b.set('run', 1.45);
    st.fork(() => st.move(b, { y: st.ground + 6 }, .2));
    await st.move(b, { x: e.x - 50 }, .44, easeIn);
    st.hit({ kb: 19, shake: 9, sfx: 'boom', word: 'BRAK!', wordSize: 2, starR: 22 });
    st.dust(e.x, st.ground, 22);
    knockUp(st, 38, .55);
    await st.move(b, { x: st.W + 120 }, .45, linear);
    st.remove(b);
    await st.wait(.5);
  },
  async naik(st, h) {
    const e = st.enemy;
    const b = spawnBull(st, -90, { z: 18 });
    b.set('run'); st.sfx('hoof', { n: 3 });
    await st.move(b, { x: st.homeX + 4 }, .66, easeOut);
    b.set('idle'); st.sfx('moo');
    await st.wait(.15);
    h.set('win'); st.sfx('swish'); h.z = 24;
    await st.hop(h, { x: b.x + SADDLE[0], dy: SADDLE[1] }, 34, .4);
    mountBull(st, h, b);
    st.dust(b.x, st.ground, 8); st.sfx('thud');
    await st.wait(.4);
    b.z = 28; b.set('charge'); st.sfx('snort');
    await st.wait(.42);
    b.set('run', 1.4); st.sfx('rumble', { dur: .9 }); st.sfx('hoof', { n: 3 }); st.sfx('moo', { pitch: 1.12, delay: .12 });
    await st.move(b, { x: e.x - 52 }, .5, easeIn);
    st.hit({ kb: 18, shake: 9, sfx: 'boom', word: 'BRAAK!', wordSize: 2, starR: 22 });
    st.dust(e.x, st.ground, 20); knockUp(st, 32, .52);
    await st.move(b, { x: e.x - 96 }, .24, easeOut);
    await st.wait(.12);
    b.flip = true; b.set('run'); st.sfx('hoof', { n: 3 });
    await st.move(b, { x: st.homeX + 2 }, .66);
    b.flip = false; b.set('idle');
    await st.wait(.28);
    h.onUpdate = null; h.flip = false; h.set('win'); h.shadow = 1; st.sfx('swish');
    await st.hop(h, { x: st.homeX, y: st.ground, dy: 0 }, 24, .36);
    h.z = 20; h.set('idle');
    b.z = 16; b.flip = true; b.set('run'); st.sfx('hoof', { n: 2 });
    await st.move(b, { x: -110 }, .6, easeIn);
    st.remove(b);
  },
  async hentak(st, h) {
    const e = st.enemy;
    h.set('point'); st.sfx('moo', { pitch: .8 });
    const b = spawnBull(st, st.homeX + 62, { z: 24, alpha: 0 });
    st.smoke(b.x, st.ground - 32, 20, ['#d8bc8c', '#9a7a54', '#bea078'], { jx: 44, jy: 24 }); st.sfx('pop');
    await st.tween(.26, k => { b.alpha = k; });
    b.set('rear'); st.sfx('snort');
    await st.wait(.62);
    b.set('charge');
    st.sfx('boom'); st.sfx('rumble', { dur: 1.1 }); st.shake(8, .5);
    st.ring(b.x + 26, st.ground + 2, { r1: 78, th: 5, sq: .22, color: '#ffe6ac', life: .5 });
    st.dust(b.x + 22, st.ground, 18);
    const x0 = b.x + 44;
    let lx = x0;
    await st.tween(.55, k => { const x = lerp(x0, e.x, k); while (lx < x) { lx += 9; rockSpike(st, lx); } }, linear);
    st.hit({ kb: 10, shake: 8, sfx: 'thud', word: 'DUAR!', wordSize: 2, starR: 20 });
    knockUp(st, 48, .65);
    st.burst(e.x, st.ground, { n: 22, type: 'px', color: ['#7a5a3a', '#a8845a', '#5a3e26', '#caa874'], a0: Math.PI * 1.12, a1: Math.PI * 1.88, v0: 90, v1: 240, g: 540, drag: .5, s: [2, 4], floor: st.ground + 3, bounce: .3, l0: .75, l1: 1.25, fadeAt: .75 });
    st.sfx('moo', { pitch: 1.05, delay: .15 });
    await st.wait(.85);
    await st.tween(.32, k => { b.alpha = 1 - k; });
    st.remove(b);
  },
  async amukan(st, h) {
    const e = st.enemy;
    st.fx.tintColor = '#8a320a'; st.fx.tintMode = 'source-over';
    st.fade('tint', .15, .4); st.fade('lb', 1, .35);
    const lead = spawnBull(st, -90, { z: 28 });
    lead.set('run', 1.2);
    mountBull(st, h, lead);
    st.sfx('moo'); st.sfx('hoof', { n: 3 });
    await st.move(lead, { x: 74 }, .55, easeOut);
    lead.set('rear'); st.sfx('moo', { pitch: .85 }); st.shake(4, .5);
    await st.wait(.65);
    st.sfx('rumble', { dur: 3.2 }); st.shake(3.4, 2.4);
    const stormDust = st.fork(async () => { for (let i = 0; i < 34; i++) { st.dust(rnd(0, st.W), st.ground + rnd(-4, 8), 2, { vx: 90, layer: i % 2 ? 'back' : 'front' }); await st.wait(.065); } });
    const herd = [[-12, 14], [10, 31], [-7, 15], [13, 32], [-15, 12]].map(([off, z], i) => st.fork(async () => {
      await st.wait(i * .2);
      const b = spawnBull(st, -90, { z, y: st.ground + off, shadow: .75 });
      b.set('run', 1.25 + (i % 3) * .12); b.t = i * .13;
      if (i % 2 === 0) st.sfx('moo', { pitch: .84 + i * .09 });
      st.sfx('hoof', { n: 2 });
      await st.move(b, { x: e.x - 44 }, .56, linear);
      st.hit({ kb: 9, shake: 5.5, sfx: 'thud', word: i % 2 ? 'BRAK!' : null, starR: 14 });
      knockUp(st, 16, .24);
      await st.move(b, { x: st.W + 130 }, .46, linear);
      st.remove(b);
    }));
    await st.wait(1.05);
    lead.set('run', 1.55); st.sfx('moo', { pitch: .92 }); st.sfx('hoof', { n: 3 });
    await st.move(lead, { x: e.x - 54 }, .52, easeIn);
    st.flash('#ffe0b0', .92); st.sfx('boom'); st.sfx('moo', { pitch: 1.18, delay: .08 }); st.shake(12, .65);
    st.hit({ kb: 18, shake: 12, sfx: null, starR: 30, word: 'BRUAAK!', wordSize: 2 });
    st.ring(e.x, st.ground + 2, { r1: 130, th: 9, sq: .26, color: '#ffd090', life: .65 });
    st.dust(e.x, st.ground, 30);
    await st.ko();
    await Promise.all(herd.concat(stormDust));
    lead.set('run', 1.2);
    await st.move(lead, { x: st.W + 120 }, .55, easeIn);
    h.onUpdate = null; st.remove(lead);
    Object.assign(h, { x: st.homeX, y: st.ground, dx: 0, dy: 0, flip: false, shadow: 1, z: 20 });
    st.smoke(h.x, h.y - 40, 16, ['#d8bc8c', '#9a7a54'], { jx: 20, jy: 34 }); st.sfx('pop');
    h.set('win');
    await st.wait(.35);
  }
};
function rockSpike(st, x) {
  const tall = rnd(15, 31);
  const fx = st.addFx({
    k: 0,
    draw(g) {
      const hh = Math.sin(Math.PI * this.k) * tall;
      pxPoly(g, [[x - 8, st.ground + 5], [x - 2, st.ground + 3 - hh], [x + 3, st.ground + 3 - hh * .72], [x + 9, st.ground + 5]], '#23160a');
      pxPoly(g, [[x - 4, st.ground + 3], [x - 1, st.ground + 5 - hh], [x + 1, st.ground + 3]], '#b88c58');
      pxPoly(g, [[x + 1, st.ground + 3], [x + 2, st.ground + 4 - hh * .66], [x + 5, st.ground + 3]], '#7a5632');
    }
  });
  st.fork(async () => { try { await st.tween(.44, k => { fx.k = k; }, linear); } finally { st.removeFx(fx); } });
  st.dust(x, st.ground + 3, 2);
}

/* ===== 12-skills-ultra.js ===== */
/* ============================================================
   Skill pahlawan ULTRA RARE
   ============================================================ */
const CYAN = ['#ffffff', '#a8f6ff', '#35d8ff'];
const FROST = ['#ffffff', '#d6efff', '#8fd0ff'];

/* =============== AMBASUPER =============== */
async function vanish(st, h, dur = .18) {
  st.sfx('teleport');
  await st.tween(dur, k => { h.glitch = k; h.alpha = 1 - k; h.shadow = 1 - k; h.glowK = 1 - k; });
  h.visible = false;
  st.burst(h.x, h.y + h.dy - 55, { n: 24, type: 'px', color: CYAN, v0: 20, v1: 100, s: [1, 3], jx: 14, jy: 40, l0: .2, l1: .5, em: true });
}
async function appear(st, h, x, o = {}) {
  Object.assign(h, { x, dy: o.dy || 0, flip: !!o.flip, visible: true, glitch: 1, alpha: 0 });
  st.sfx('teleport');
  st.burst(x, h.y + h.dy - 55, { n: 18, type: 'px', color: CYAN, v0: 20, v1: 90, s: [1, 3], jx: 14, jy: 40, l0: .16, l1: .4, em: true });
  await st.tween(.13, k => { h.glitch = 1 - k; h.alpha = k; h.shadow = k; h.glowK = k; });
  h.glitch = 0;
}
function drawBeam(st, g, isEm, from, to, len, w) {
  if (w < .5) return;
  const [x0, y0] = from, [x1, y1] = to, full = Math.max(1, Math.abs(x1 - x0)), n = Math.round(full * len), dir = Math.sign(x1 - x0) || 1, t = st.time;
  for (let i = 0; i <= n; i++) {
    const x = Math.round(x0 + dir * i), y = lerp(y0, y1, i / full) + Math.sin(i * .22 - t * 42) * .9;
    const hw = w / 2 * (1 + .2 * Math.sin(i * .36 - t * 58)) * Math.min(1, i / 12 + .4);
    g.fillStyle = '#1676cc'; g.fillRect(x, Math.round(y - hw), 1, Math.max(1, Math.round(hw * 2)));
    g.fillStyle = '#4fe8ff'; g.fillRect(x, Math.round(y - hw * .66), 1, Math.max(1, Math.round(hw * 1.32)));
    g.fillStyle = '#ffffff'; g.fillRect(x, Math.round(y - hw * .3), 1, Math.max(1, Math.round(hw * .6)));
    if (!isEm && i % 34 === 17) st.glow(x, y, w * 1.5, '#35d8ff', .45);
  }
  pxDisc(g, x0, y0, w * .55, '#a8f6ff'); pxDisc(g, x0, y0, w * .3, '#ffffff');
  if (len > .97) { pxDisc(g, x1, y1, w * .72 + Math.sin(t * 50) * 1.5, '#4fe8ff'); pxDisc(g, x1, y1, w * .4, '#ffffff'); }
}
async function laserBeam(st, from, to, o) {
  const b = { len: 0, w: o.w };
  const fx = st.addFx({ em: true, draw: (g, s, isEm) => drawBeam(st, g, isEm, from, to, b.len, b.w) });
  st.sfx('laser'); st.flash('#c8f8ff', .45); st.shake(4, .2);
  await st.tween(.09, k => { b.len = k; }, linear);
  const n = o.hits || 4;
  for (let i = 0; i < n; i++) {
    st.hit({ kb: 4 + i, shake: 3.2, at: [to[0] + rnd(-5, 5), to[1] + rnd(-9, 9)], colors: CYAN, starColor: '#bff8ff', sfx: i % 2 ? 'zap' : null, flash: .7 });
    st.ring(to[0], to[1], { r1: 24, th: 3, color: '#7ff4ff', life: .3 });
    st.burst(to[0], to[1], { n: 9, color: CYAN, a0: 2.1, a1: 4.2, v0: 90, v1: 260, em: true });
    st.bolt(to[0], to[1], to[0] + rnd(-26, 26), to[1] + rnd(-30, 30));
    await st.wait(o.dur / n);
  }
  await st.tween(.15, k => { b.w = o.w * (1 - k); }, linear);
  st.removeFx(fx);
}
function energyOrb(st, h, ox, oy, max) {
  return st.addFx({
    r: 1, em: true,
    draw(g, s, isEm) {
      const [x, y] = st.at(h, ox, oy), r = this.r * max + Math.sin(st.time * 38) * .8;
      pxDisc(g, x, y, r + 2, '#1676cc'); pxDisc(g, x, y, r, '#4fe8ff'); pxDisc(g, x, y, r * .55, '#ffffff');
      if (!isEm) st.glow(x, y, r * 2.6, '#4fe8ff');
    }
  });
}
async function chargeOrb(st, h, ox, oy, max, dur) {
  const orb = energyOrb(st, h, ox, oy, max);
  await st.tween(dur, k => {
    orb.r = .1 + .9 * k;
    if (Math.random() < .75 * st.q) {
      const a = rnd(0, TAU), R = rnd(24, 44), [x, y] = st.at(h, ox, oy);
      st.spawn({ type: 'spark', x: x + Math.cos(a) * R, y: y + Math.sin(a) * R, vx: -Math.cos(a) * R * 4.4, vy: -Math.sin(a) * R * 4.4, life: .22, len: .035, color: pick(CYAN), em: true });
    }
  }, linear);
  st.removeFx(orb);
}

SKILLS.ambasuper = {
  async kilat(st, h) {
    const e = st.enemy;
    h.set('run', 1.7); st.sfx('whoosh'); st.sfx('zap');
    await st.dash(h, e.x - 52, .26, { ghost: '#35d8ff' });
    const words = ['BUK!', 'DUK!', 'ZAP!'];
    for (let i = 0; i < 3; i++) {
      h.set('attack', 2.3);
      await st.wait(.12);
      const [x, y] = st.hand(h, 'r');
      st.bolt(x - 12, y + rnd(-18, 18), x + rnd(18, 36), y + rnd(-22, 22));
      st.hit({ kb: 5, shake: 3.2, at: [x + 9, y + (i - 1) * 8], colors: CYAN, starColor: '#bff8ff', word: words[i], wordColor: '#a8f6ff', sfx: 'punch' });
      st.sfx('zap');
      await st.wait(.15);
    }
    st.ghost(h); h.set('attack', 1.4);
    await st.wait(.2);
    const [mx, my] = st.mid(.55);
    st.flash('#c8f8ff', .55);
    for (let i = 0; i < 5; i++) st.bolt(mx - 12, my, mx + Math.cos(i * 1.3) * 42, my + Math.sin(i * 1.3) * 36, '#7ff4ff', .22);
    st.hit({ kb: 16, shake: 8, sfx: 'boom', starR: 22, colors: CYAN, starColor: '#bff8ff', word: 'DZIGH!', wordColor: '#a8f6ff', wordSize: 2 });
    await st.wait(.35);
    h.flip = true; h.set('run', 1.7); st.sfx('whoosh');
    await st.dash(h, st.homeX, .28, { ghost: '#35d8ff' });
    h.flip = false;
  },
  async hilang(st, h) {
    const e = st.enemy;
    await vanish(st, h);
    await st.wait(.22);
    const strikes = [[e.x + 54, true, -13], [e.x - 56, false, 13], [e.x + 50, true, -16]];
    for (let i = 0; i < strikes.length; i++) {
      const [x, flip, kb] = strikes[i];
      await appear(st, h, x, { flip });
      h.set('attack', 2.1);
      await st.wait(.13);
      const [px, py] = st.hand(h, 'r');
      st.slash(px + (flip ? 4 : -4), py, { r: 22, a0: flip ? -1.4 : -1.7, a1: flip ? -4.3 : 1.2, th: 5, color: '#35d8ff' });
      st.hit({ kb, shake: 4 + i * 1.5, at: [px + (flip ? -9 : 9), py], colors: CYAN, starColor: '#bff8ff', sfx: i === 2 ? 'boom' : 'punch', word: i === 2 ? 'DZIGH!' : null, wordColor: '#a8f6ff', wordSize: 2 });
      await st.wait(.2);
      await vanish(st, h, .11);
      await st.wait(.09);
    }
    await st.wait(.15);
    await appear(st, h, st.homeX);
    await st.wait(.25);
  },
  async laser(st, h) {
    const e = st.enemy;
    h.set('charge'); st.sfx('charge', { dur: .95 }); st.fade('dim', .3, .5);
    await chargeOrb(st, h, 36, -70, 8.5, .95);
    h.set('aim');
    await laserBeam(st, st.at(h, 48, -73), [e.x - 16, e.y - e.h * .56], { w: 13, dur: .8, hits: 5 });
    st.hit({ kb: 13, shake: 6, colors: CYAN, starColor: '#bff8ff', sfx: 'boom', starR: 20 });
    await st.fade('dim', 0, .3);
    await st.wait(.2);
  },
  async kombo(st, h) {
    const e = st.enemy;
    st.fade('dim', .42, .25); st.fade('lb', 1, .3);
    await vanish(st, h, .16);
    const spots = [[-50, 0, false], [54, -4, true], [-40, -34, false], [46, -30, true], [-60, 4, false], [50, 2, true], [-46, -16, false]];
    for (let i = 0; i < spots.length; i++) {
      const [dx, dy, flip] = spots[i], pose = renderSprite(h.id, 'attack', 6);
      st.spawn({ type: 'image', img: silhouette(pose, '#35d8ff'), x: e.x + dx * 1.18, y: st.ground + dy, flip, life: .34, fadeAt: 0, alpha: .75, layer: 'back', em: true });
      st.spawn({ type: 'image', img: pose, x: e.x + dx, y: st.ground + dy, flip, life: .27, fadeAt: .4, layer: 'front' });
      st.sfx('teleport');
      await st.wait(.07);
      const [mx, my] = st.mid(.52), ang = i * 2.4;
      st.slash(mx - Math.cos(ang) * 8, my + rnd(-16, 16), { r: 32, a0: ang - 1.4, a1: ang + 1.4, th: 5.5, color: '#35d8ff' });
      st.bolt(mx - 36, my + rnd(-30, 30), mx + 36, my + rnd(-30, 30));
      st.hit({ kb: flip ? -8 : 8, shake: 4.4, colors: CYAN, starColor: '#bff8ff', sfx: i % 2 ? 'slash' : 'punch' });
      await st.wait(.1);
    }
    await st.wait(.18);
    await appear(st, h, st.homeX + 8);
    h.set('charge'); st.sfx('charge', { dur: .62 });
    await chargeOrb(st, h, 36, -70, 13, .62);
    h.set('aim');
    await laserBeam(st, st.at(h, 48, -73), [e.x - 12, e.y - e.h * .55], { w: 26, dur: .75, hits: 6 });
    st.flash('#ffffff', .95); st.shake(11, .6); st.sfx('boom');
    st.ring(...st.mid(.55), { r1: 110, th: 9, color: '#7ff4ff', life: .55 });
    await st.ko();
    h.set('win');
    await st.fade('dim', 0, .3);
  }
};

/* =============== JAKAWY =============== */
function drawSnowball(g, x, y, r) {
  pxDisc(g, x, y, r + 1.2, '#5b7cab'); pxDisc(g, x, y, r, '#c4defa'); pxDisc(g, x - r * .16, y - r * .2, r * .76, '#eef8ff'); pxDisc(g, x - r * .34, y - r * .38, r * .34, '#ffffff');
}
function snowBurst(st, x, y, n) {
  st.burst(x, y, { n, type: 'px', color: ['#ffffff', '#e0f2ff', '#a8d8ff'], v0: 30, v1: 170, g: 190, drag: 1.5, s: [1, 3], l0: .5, l1: 1.15, floor: st.ground + 5, fadeAt: .7 });
  st.smoke(x, y, 7, ['#ffffff', '#cfe6ff'], { jx: 10, jy: 10 });
}
function shards(st, x, y, n) {
  st.burst(x, y, { n, color: ['#ffffff', '#a8e4ff', '#5ab8ff'], v0: 90, v1: 290, g: 320, drag: 1, s: 2, len: .035, l0: .3, l1: .85, em: true });
}
function snowGust(st, n) {
  for (let i = 0; i < Math.max(1, Math.round(n * st.q)); i++)
    st.spawn({ type: Math.random() < .22 ? 'spark' : 'snow', x: rnd(-110, st.W * .75), y: rnd(-30, st.ground - 8), vx: rnd(200, 380), vy: rnd(24, 96), life: rnd(.6, 1.25), s: rndI(1, 3), len: .022, color: pick(['#ffffff', '#e6f4ff', '#b8dcff']), fadeAt: .75 });
}
function iceCrystals(st) {
  const e = st.enemy, list = Array.from({ length: 11 }, (_, i) => ({ dx: (i - 5) * 9.4 + rnd(-3, 3), h: rnd(22, 46) * (1 - Math.abs(i - 5) / 10), lean: (i - 5) * 2.4 + rnd(-3, 3), w: rnd(8, 13) }));
  return st.addFx({
    k: 0,
    draw(g) {
      for (const c of list) {
        const x = e.x + e.dx + c.dx, base = st.ground + 4, hh = c.h * this.k, tip = [x + c.lean * this.k, base - hh];
        if (hh < 2) continue;
        pxPoly(g, [[x - c.w / 2 - 1, base + 1], [tip[0], tip[1] - 2], [x + c.w / 2 + 1, base + 1]], 'rgba(30,80,150,.9)');
        pxPoly(g, [[x - c.w / 2, base], tip, [x + c.w / 2, base]], 'rgba(150,214,255,.82)');
        pxPoly(g, [[x - c.w / 2 + 1, base], tip, [x - c.w * .08, base]], 'rgba(236,250,255,.85)');
      }
    }
  });
}
function drawChart(g, x, y, k, pts, t) {
  g.fillStyle = '#0b0c16'; g.fillRect(x, y, 96, 64);
  g.fillStyle = '#23273c';
  for (let i = 1; i < 6; i++) g.fillRect(x + i * 16, y + 2, 1, 60);
  for (let i = 1; i < 4; i++) g.fillRect(x + 2, y + i * 16, 92, 1);
  g.fillStyle = ((t * 6) | 0) % 2 ? '#ff3b3b' : '#a81c24';
  g.fillRect(x, y, 96, 2); g.fillRect(x, y + 62, 96, 2); g.fillRect(x, y, 2, 64); g.fillRect(x + 94, y, 2, 64);
  const n = pts.length - 1, upto = k * n;
  let last = pts[0];
  for (let i = 0; i < Math.min(n, upto); i++) {
    const f = Math.min(1, upto - i), a = pts[i], b = pts[i + 1];
    last = [lerp(a[0], b[0], f), lerp(a[1], b[1], f)];
    pxLine(g, x + a[0], y + a[1], x + last[0], y + last[1], 3, '#ff4646');
    pxLine(g, x + a[0], y + a[1] - 1, x + last[0], y + last[1] - 1, 1, '#ffb0a0');
  }
  pxPoly(g, [[x + last[0] - 6, y + last[1] + 2], [x + last[0] + 5, y + last[1] - 4], [x + last[0] + 4, y + last[1] + 7]], '#ffe0d8');
}
function coinDrain(st, e) {
  st.spawn({ type: 'coin', x: e.x + rnd(-20, 20), y: e.y - rnd(18, e.h * .82), vx: rnd(-140, 140), vy: rnd(-170, -40), g: 540, floor: st.ground + rnd(-2, 6), bounce: .36, life: rnd(.75, 1.2) });
}
function soundWave(st, from, to) {
  return st.fork(() => st.projectile({
    from: [from[0] + 18, from[1] - 6], to, dur: .42, em: true,
    draw: (g, p) => {
      const r = 5 + p.k * 17;
      for (let a = -.95; a <= .95; a += 1.1 / r) { g.fillStyle = Math.abs(a) < .5 ? '#fff6c0' : '#ffd24a'; g.fillRect(Math.round(p.x + Math.cos(a) * r - r * .65), Math.round(p.y + Math.sin(a) * r), 2, 2); }
    }
  }));
}
const TEAM = ['tim_a', 'tim_b', 'tim_c'];

SKILLS.jakawy = {
  async bola(st, h) {
    const e = st.enemy;
    h.set('cast'); st.sfx('ice');
    const ball = st.addFx({ r: 1, draw(g) { drawSnowball(g, h.x + 3, h.y - 126, this.r); } });
    await st.tween(.58, k => {
      ball.r = 1 + 9 * k;
      if (Math.random() < .6) st.spawn({ type: 'snow', x: h.x + rnd(-24, 30), y: h.y - 126 + rnd(-16, 16), vy: rnd(6, 24), life: .5, s: 1 });
    });
    await st.wait(.12);
    st.removeFx(ball);
    h.set('attack');
    const from = [h.x + 26, h.y - 104], to = st.mid(.6);
    st.sfx('swish');
    await st.projectile({
      from, to, dur: .44, arc: 24, spin: 8, draw: (g, p) => drawSnowball(g, p.x, p.y, 10),
      trail: p => st.spawn({ type: 'px', x: p.x + rnd(-5, 5), y: p.y + rnd(-5, 5), s: rndI(1, 3), color: pick(FROST), vy: rnd(0, 34), life: .38 })
    });
    snowBurst(st, to[0], to[1], 38); shards(st, to[0], to[1], 14); st.sfx('ice');
    st.hit({ kb: 11, shake: 5, sfx: 'thud', word: 'BYUR!', wordColor: '#d8f0ff', colors: FROST, starColor: '#e6f6ff', starR: 15 });
    e.tint = '#a8dcff';
    await st.tween(.2, k => { e.tintA = .58 * k; });
    await st.wait(.55);
    await st.tween(.35, k => { e.tintA = .58 * (1 - k); });
  },
  async badai(st, h) {
    const e = st.enemy;
    h.set('cast'); st.sfx('wind', { dur: 2.7 });
    st.fx.tintColor = '#3a6ab0'; st.fx.tintMode = 'source-over';
    st.fade('tint', .2, .4);
    const storm = st.fork(async () => { for (let i = 0; i < 46; i++) { snowGust(st, 8); await st.wait(.05); } });
    await st.wait(.7);
    h.set('point');
    const ice = iceCrystals(st);
    st.sfx('ice'); st.sfx('ice', { delay: .4 });
    e.tint = '#c4e8ff';
    let beat = 0;
    await st.tween(.95, k => {
      e.tintA = .74 * k; ice.k = k;
      if (k > beat) { beat += .24; st.hit({ kb: 2, shake: 1.6, sparks: 3, star: false, sfx: null, flash: 0, colors: FROST }); }
    });
    await st.wait(.4);
    st.removeFx(ice); e.tintA = 0;
    shards(st, ...st.mid(.5), 46); snowBurst(st, ...st.mid(.4), 24);
    st.sfx('shatter'); st.flash('#e2f6ff', .75);
    st.hit({ kb: 15, shake: 8.5, sfx: null, starColor: '#e6f6ff', starR: 22, colors: FROST, word: 'KRAK!', wordColor: '#d8f0ff', wordSize: 2 });
    await storm;
    await st.fade('tint', 0, .4);
  },
  async uang(st, h) {
    const e = st.enemy, G = 400;
    h.set('cast'); st.sfx('coin'); st.sfx('bill');
    await st.wait(.3);
    for (let i = 0; i < 36; i++) {
      const [x, y] = st.hand(h, i % 2 ? 'l' : 'r'), t = rnd(.55, .78);
      const tx = e.x + rnd(-40, 30), ty = e.y - rnd(8, e.h * .95), type = i % 3 === 0 ? 'coin' : 'bill';
      st.spawn({
        type, sc: 1.35, x, y, g: G, vx: (tx - x) / t, vy: (ty - y - .5 * G * t * t) / t, life: t, fadeAt: 1,
        onDie: p => {
          st.spawn({ type, sc: 1.45, x: p.x, y: p.y, vx: rnd(-60, 60), vy: rnd(-90, -10), g: type === 'coin' ? 420 : 120, drag: type === 'coin' ? .3 : 2.2, floor: st.ground + rnd(-2, 6), bounce: type === 'coin' ? .4 : 0, life: rnd(.9, 1.7), fadeAt: .75 });
          if (i % 4 === 0) st.hit({ kb: 3, shake: 2, sparks: 4, star: i % 8 === 0, starColor: '#ffe14a', colors: ['#ffe14a', '#9cff8a'], sfx: null, flash: .4 });
        }
      });
      if (i % 3 === 0) st.sfx(i % 2 ? 'bill' : 'coin');
      await st.wait(.042);
    }
    for (let i = 0; i < 40; i++) {
      st.spawn({ type: i % 4 ? 'bill' : 'coin', sc: i % 3 ? 1.3 : 1.65, x: rnd(10, st.W - 10), y: rnd(-90, -8), vx: rnd(-16, 16), vy: rnd(40, 90), g: 60, drag: .4, floor: st.ground + rnd(-1, 8), life: rnd(1.5, 2.3), fadeAt: .75, delay: i * .014 });
    }
    st.sfx('coin', { delay: .1 }); st.sfx('bill', { delay: .2 });
    await st.wait(.5);
    st.burst(...st.mid(.55), { n: 26, type: 'coin', v0: 60, v1: 200, g: 420, drag: .6, l0: .8, l1: 1.4, floor: st.ground + 4, bounce: .4 });
    st.flash('#fff2a8', .45); st.sfx('coin'); st.sfx('coin', { delay: .09 });
    st.hit({ kb: 13, shake: 6.5, word: 'CRING!', wordColor: '#ffe14a', wordSize: 2, sfx: 'thud', starColor: '#ffe14a', starR: 20, colors: ['#ffe14a', '#ffffff', '#9cff8a'] });
    h.set('win');
    await st.wait(.85);
  },
  async tim(st, h) {
    const e = st.enemy;
    st.sfx('whistle'); h.set('point');
    const stops = [st.homeX + 56, st.homeX + 28, st.homeX - 44];
    const team = TEAM.map((id, i) => st.actor({ kind: 'hero', id, x: -34 - i * 36, y: st.ground + [5, -3, 6][i], z: 22 + [1, -1, 2][i] }));
    team.forEach((a, i) => { a.set('run'); a.t = i * .12; });
    await Promise.all(team.map((a, i) => st.fork(async () => { await st.dash(a, stops[i], .58 + i * .08, { dust: true, ease: easeOut }); a.set('idle'); })));
    const [A, B, C] = team;
    A.set('attack');
    await st.wait(.22);
    st.sfx('swish');
    await st.projectile({ from: st.hand(A, 'r'), to: [e.x - 12, e.y - e.h * .72], dur: .36, arc: 26, spin: 9, draw: (g, p) => drawSnowball(g, p.x, p.y, 5.5) });
    snowBurst(st, e.x - 12, e.y - e.h * .72, 18);
    st.hit({ kb: 7, shake: 3.4, sfx: 'ice', colors: FROST, starColor: '#e6f6ff', word: 'PLUK!', wordColor: '#d8f0ff' });
    A.set('win');
    B.set('run', 1.3); B.z = 24;
    await st.dash(B, e.x - 56, .36, { dust: true });
    B.set('attack', 1.3);
    await st.wait(.2);
    st.slash(e.x - 22, e.y - e.h * .5, { r: 24, a0: -2.4, a1: .5, th: 6, color: '#ffd24a' });
    st.hit({ kb: 11, shake: 5.4, sfx: 'thud', word: 'GEDEBUK!', colors: ['#ffd24a', '#ffffff'] });
    await st.wait(.24);
    C.set('attack', .8);
    await st.wait(.24);
    st.sfx('megaphone');
    const waves = [];
    for (let i = 0; i < 4; i++) { waves.push(soundWave(st, st.hand(C, 'r'), [e.x - 10, e.y - e.h * .55])); await st.wait(.11); }
    await waves[0];
    st.hit({ kb: 9, shake: 4.6, sfx: null, starColor: '#fff3b0', word: 'WOOO!', wordColor: '#ffd24a' });
    await Promise.all(waves);
    st.hit({ kb: 12, shake: 6, sfx: 'boom', starR: 18 });
    team.forEach(a => a.set('win'));
    await st.wait(.45);
    team.forEach(a => { a.flip = true; a.set('run', 1.2); });
    st.sfx('whistle');
    await Promise.all(team.map((a, i) => st.fork(async () => { await st.dash(a, -60 - i * 20, .62 + i * .05, { dust: true, ease: easeIn }); st.remove(a); })));
  },
  async krisis(st, h) {
    const e = st.enemy;
    h.set('point'); st.sfx('alarm');
    st.fx.vigColor = '#c40c18';
    const pulse = st.fork(async () => { for (let i = 0; i < 6; i++) { await st.tween(.2, k => { st.fx.vig = .85 * Math.sin(k * Math.PI); }, linear); await st.wait(.18); } });
    st.fade('dim', .34, .25);
    const PTS = [[7, 12], [18, 22], [27, 16], [38, 32], [47, 27], [58, 43], [66, 38], [77, 52], [87, 56]];
    const chart = { x: Math.round(e.x - 50), y: Math.round(clamp(e.y - e.h - 68, 22, 90)) };
    const fx = st.addFx({ k: 0, y: chart.y, draw(g) { drawChart(g, chart.x, this.y, this.k, PTS, st.time); } });
    await st.wait(.3);
    st.say(st.W * .5, 62, 'KRISIS!', '#ff5252', 3, { life: 1.5, vy: -3 });
    st.sfx('crash', { delay: .3 });
    e.tint = '#4a060c';
    let drip = 0;
    await st.tween(1.3, k => {
      fx.k = k; e.tintA = .55 * k; e.sy = 1 - .13 * k; e.dx = Math.sin(k * 70) * 2.4 * k;
      if (k > drip) { drip += .035; coinDrain(st, e); if (Math.random() < .3) st.sfx('coin'); }
    }, linear);
    st.hit({ kb: 6, shake: 4.5, sfx: 'thud', colors: ['#ff4a4a', '#ffffff'], starColor: '#ff9a9a', flash: .4 });
    await st.wait(.15);
    await st.tween(.28, k => { fx.y = lerp(chart.y, e.y - e.h * .72, k); }, easeIn);
    st.removeFx(fx);
    st.burst(chart.x + 48, e.y - e.h * .5, { n: 40, type: 'px', color: ['#0b0c16', '#ff4646', '#23273c', '#ff9a90'], v0: 60, v1: 240, g: 480, drag: .6, s: [2, 5], floor: st.ground + 4, bounce: .3, l0: .7, l1: 1.4, fadeAt: .75 });
    st.sfx('boom'); st.sfx('shatter'); st.flash('#ff7a7a', .6);
    st.hit({ kb: 14, shake: 9, sfx: null, word: 'ANJLOK!', wordColor: '#ff7a7a', wordSize: 2, starR: 22, colors: ['#ff4a4a', '#ffffff'] });
    e.dx = 0;
    await st.wait(.3);
    await st.tween(.35, k => { e.sy = .87 + .13 * k; e.tintA = .55 * (1 - k); });
    await pulse;
    st.fx.vig = 0;
    await st.fade('dim', 0, .25);
  },
  async musim(st, h) {
    const e = st.enemy;
    st.fx.tintColor = '#2a5aa8'; st.fx.tintMode = 'source-over'; st.fx.vigColor = '#e4f4ff';
    st.fade('tint', .26, .6); st.fade('vig', .55, .9); st.fade('lb', 1, .35);
    st.sfx('wind', { dur: 4.8 });
    const storm = st.fork(async () => { for (let i = 0; i < 74; i++) { snowGust(st, 6); await st.wait(.062); } });
    h.set('point');
    await st.wait(.3);
    st.sfx('whistle');
    const spots = [st.homeX - 38, st.homeX - 66, st.homeX + 42];
    const team = TEAM.map((id, i) => st.actor({ kind: 'hero', id, x: -34 - i * 34, y: st.ground + [-6, -9, 5][i], z: [18, 17, 22][i] }));
    team.forEach((a, i) => { a.set('run', 1.2); a.t = i * .12; });
    await Promise.all(team.map((a, i) => st.fork(async () => { await st.dash(a, spots[i], .6 + i * .07, { ease: easeOut }); a.set('cast'); })));
    h.set('cast'); st.sfx('ice'); st.sfx('charge', { dur: 1.2 });
    const ball = st.addFx({ x: h.x + 6, y: h.y - 130, r: 2, draw(g, s, isEm) { drawSnowball(g, this.x, this.y, this.r); if (!isEm) st.glow(this.x, this.y, this.r * 1.6, '#bfe4ff', .6); } });
    await st.tween(1.25, k => {
      ball.r = 2 + 22 * k; ball.y = h.y - 130 - 4 * k;
      if (Math.random() < .8 * st.q) {
        const src = pick(team.concat(h)), x = src.x + rnd(-16, 16), y = src.y - rnd(90, 116), life = .36;
        st.spawn({ type: 'px', x, y, vx: (ball.x - x) / life, vy: (ball.y - y) / life, s: rndI(1, 3), color: pick(FROST), life, em: true });
      }
    }, linear);
    await st.wait(.18);
    h.set('point'); team.forEach(a => a.set('point'));
    st.sfx('whoosh'); st.say(h.x + 20, st.ground - 128, 'LEMPAR!', '#d8f0ff', 2, { life: .7 });
    const bx = ball.x, by = ball.y;
    await st.tween(.72, k => {
      ball.x = lerp(bx, e.x - 6, k); ball.y = lerp(by, e.y - e.h * .55, k) - Math.sin(k * Math.PI) * 26;
      st.spawn({ type: 'px', x: ball.x + rnd(-18, 4), y: ball.y + rnd(-20, 20), s: rndI(1, 3), color: pick(FROST), life: .4 });
    }, easeIn);
    st.removeFx(ball);
    st.flash('#ffffff', .96); st.sfx('boom'); st.sfx('ice'); st.shake(11, .6);
    snowBurst(st, e.x, e.y - e.h * .55, 80);
    st.ring(e.x, st.ground + 2, { r1: 130, th: 9, sq: .25, color: '#e2f4ff', life: .6 });
    e.tint = '#e2f4ff'; e.tintA = .84;
    const ice = iceCrystals(st);
    ice.k = 1;
    st.hit({ kb: 8, shake: 11, sfx: null, starColor: '#e6f6ff', starR: 28, colors: FROST });
    st.say(e.x, e.y - e.h - 30, 'BEKU!', '#d8f0ff', 2, { life: .9 });
    await st.wait(.95);
    st.sfx('shatter'); st.removeFx(ice); shards(st, ...st.mid(.5), 50);
    await st.ko({ tint: '#cfeaff' });
    team.forEach(a => a.set('win')); h.set('win');
    await storm;
    await Promise.all([st.fade('tint', 0, .5), st.fade('vig', 0, .5), st.tween(.5, k => team.forEach(a => { a.alpha = 1 - k; }))]);
  }
};

/* =============== GENG SOLLOW =============== */
const mate = (st, id, x, dy, o = {}) => st.actor(Object.assign({ kind: 'hero', id, x, y: st.ground + dy, z: 21 + dy * .2, sw: 20 }, o));
const hideStandby = (st, hide) => { for (const a of st.actors) if (a.persist) a.visible = !hide; };
function drawBrawl(st, g, k) {
  const e = st.enemy, cx = e.x - 4, cy = st.ground - 40, t = st.time;
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * TAU + t * 5 + (i % 3), r = 26 + Math.sin(t * 13 + i * 2.3) * 6;
    const x = cx + Math.cos(a) * r * 1.3, y = Math.min(st.ground - 8, cy + Math.sin(a) * r * .86), R = (14 + Math.sin(t * 17 + i) * 3) * k + 1;
    pxDisc(g, x, y, R + 1.4, '#6a5e52'); pxDisc(g, x, y, R, i % 2 ? '#d6cab8' : '#c0b2a0'); pxDisc(g, x - 2, y - 3, R * .55, '#e8dfd0');
  }
  pxDisc(g, cx, cy, 31 * k, '#e4dacb'); pxDisc(g, cx - 8, cy - 8, 14 * k, '#f2ece0');
  for (let i = 0; i < 6; i++) {
    const tick = Math.floor(t * 9) + i * 7, a = hash(i, tick, 3) * TAU, r = 40 + hash(i, tick, 4) * 13;
    const x = Math.round(cx + Math.cos(a) * r * 1.22), y = Math.round(cy + Math.sin(a) * r * .76), d = Math.cos(a) < 0 ? -1 : 1;
    if (y > st.ground - 3) continue;
    if (i % 3 === 0) { /* kepalan */
      pxTaper(g, [[x - d * 15, y - Math.sin(a) * 9], [x - d * 3, y]], 9, 7, '#141c36');
      g.fillStyle = '#34160e'; g.fillRect(x - 5, y - 5, 11, 11);
      g.fillStyle = '#b87050'; g.fillRect(x - 4, y - 4, 9, 9);
      g.fillStyle = '#e6ac86'; g.fillRect(x - 4, y - 4, 9, 2);
      g.fillStyle = '#6c3628'; for (let j = -2; j < 5; j += 3) g.fillRect(x + d * 2 - 1, y + j - 1, 4, 1);
    } else if (i % 3 === 1) { /* sepatu */
      pxTaper(g, [[x - d * 15, y - Math.sin(a) * 10], [x - d * 2, y]], 9, 7, '#1c1c26');
      pxPoly(g, [[x - d * 4, y - 6], [x + d * 4, y - 4], [x + d * 10, y + 2], [x + d * 10, y + 6], [x - d * 4, y + 6]], '#0a0a0e');
      g.fillStyle = '#6a6a78'; g.fillRect(Math.min(x - d * 4, x + d * 9), y + 5, 13, 2);
    } else drawStar(g, x, y, '#ffe14a');
  }
}

SKILLS.geng = {
  async ketua(st, h) {
    const e = st.enemy;
    h.set('run', 1.2); st.sfx('whoosh');
    await st.dash(h, e.x - 54, .4, { dust: true });
    const words = ['BUK!', 'DUK!', 'BAM!'];
    for (let i = 0; i < 3; i++) {
      h.set('attack', i === 2 ? 1.25 : 1.9);
      await st.wait(i === 2 ? .22 : .145);
      st.hit({ kb: i === 2 ? 17 : 6, shake: i === 2 ? 8 : 3.2, word: words[i], wordSize: i === 2 ? 2 : 1, sfx: i === 2 ? 'boom' : 'punch', starR: i === 2 ? 20 : 10, at: [e.x - 16 - rnd(0, 8), e.y - e.h * [.62, .46, .58][i]] });
      await st.wait(.17);
    }
    knockUp(st, 14, .3);
    await st.wait(.3);
    h.flip = true; h.set('run', 1.15);
    await st.dash(h, st.homeX, .45, { dust: true });
    h.flip = false;
  },
  async panggil(st, h) {
    const e = st.enemy;
    st.sfx('whistle'); h.set('point');
    st.say(h.x + 26, st.ground - 126, 'SINI SEMUA!', '#ffd24a', 2, { life: .9 });
    const ids = ['geng_a', 'geng_b', 'geng_c', 'geng_d', 'geng_a'];
    const spots = [[-68, -8], [-46, -3], [-84, 3], [-38, 8], [-62, 11]];
    await st.wait(.35);
    const crew = ids.map((id, i) => mate(st, id, -28 - i * 25, spots[i][1]));
    crew.forEach((a, i) => { a.set('run', 1.2); a.t = i * .09; });
    st.sfx('rumble', { dur: 1.1 });
    await Promise.all(crew.map((a, i) => st.fork(async () => { await st.dash(a, e.x + spots[i][0], .78, { dust: true, ease: easeOut }); a.set('idle'); })));
    await st.wait(.12);
    st.say(e.x - 62, 62, 'SERANG!', '#ffd24a', 2, { life: .75 });
    st.sfx('whistle');
    h.set('point');
    await st.wait(.45);
    /* pukulan serempak */
    for (let r = 0; r < 2; r++) {
      crew.forEach(a => a.set('attack', 1.3)); h.set('attack', 1.3);
      await st.wait(.21);
      st.flash('#ffffff', r ? .7 : .35); st.sfx('punch'); st.sfx('punch', { delay: .04 }); st.sfx('thud', { delay: .07 });
      for (let i = 0; i < 5; i++) st.impact(e.x + rnd(-34, 4), e.y - rnd(18, e.h * .9), '#fff3b0', rnd(8, 15));
      st.hit({ kb: r ? 19 : 8, shake: r ? 10 : 5, starR: r ? 26 : 14, sfx: r ? 'boom' : null, word: r ? 'BAMM!' : 'BUK!', wordSize: r ? 2 : 1 });
      await st.wait(.27);
    }
    knockUp(st, 24, .45);
    await st.wait(.6);
    crew.forEach(a => { a.flip = true; a.set('run', 1.2); }); h.set('idle');
    await Promise.all(crew.map((a, i) => st.fork(async () => { await st.dash(a, -60 - i * 12, .68, { dust: true, ease: easeIn }); st.remove(a); })));
  },
  async keroyok(st, h) {
    const e = st.enemy;
    st.sfx('whistle'); h.set('run', 1.35);
    const crew = ['geng_a', 'geng_b', 'geng_c', 'geng_d'].map((id, i) => mate(st, id, -28 - i * 27, [-5, 4, -2, 7][i]));
    crew.forEach((a, i) => { a.set('run', 1.35); a.t = i * .11; });
    const goal = [-52, -28, 30, 46];
    await Promise.all([st.dash(h, e.x - 40, .56, { dust: true })].concat(crew.map((a, i) => st.fork(() => st.dash(a, e.x + goal[i], .62, { dust: true })))));
    const all = [h].concat(crew);
    const cloud = st.addFx({ k: .2, draw(g) { drawBrawl(st, g, this.k); } });
    all.forEach(a => { a.visible = false; });
    st.smoke(e.x, st.ground - 40, 20, ['#d6cab8', '#a89a88'], { jx: 40, jy: 28 });
    for (let i = 0; i < 15; i++) {
      st.hit({ kb: rnd(-6, 6), shake: 3.4, sparks: 4, star: i % 3 === 0, sfx: i % 2 ? 'punch' : 'thud', flash: 0, at: [e.x + rnd(-34, 26), e.y - rnd(20, 70)] });
      st.say(e.x + rnd(-62, 52), e.y - rnd(46, 118), pick(['BUK!', 'PLAK!', 'DUK!', 'BAG!', 'GUBRAK!']), pick(['#ffffff', '#ffd24a', '#ff8a6a']), 1, { life: .42 });
      st.dust(e.x + rnd(-50, 50), st.ground, 3);
      await st.tween(.115, k => { cloud.k = Math.min(1, .2 + i * .22 + k * .22); });
    }
    st.removeFx(cloud);
    st.smoke(e.x, st.ground - 40, 28, ['#d6cab8', '#a89a88', '#efe8da'], { jx: 48, jy: 34 }); st.sfx('pop');
    all.forEach((a, i) => { a.visible = true; a.x = e.x + (i ? goal[i - 1] * 1.5 : -64); a.flip = a.x > e.x; a.set('idle'); });
    dizzy(st, 1.5);
    st.flash('#ffffff', .6);
    st.hit({ kb: 10, shake: 7, sfx: 'boom', starR: 22, word: 'KAPOK!', wordColor: '#ffd24a', wordSize: 2 });
    await st.wait(.55);
    h.flip = true; h.set('run', 1.2);
    crew.forEach(a => { a.flip = true; a.set('run', 1.2); });
    await Promise.all([st.dash(h, st.homeX, .6, { dust: true })].concat(crew.map((a, i) => st.fork(async () => { await st.dash(a, -60 - i * 14, .78, { ease: easeIn }); st.remove(a); }))));
    h.flip = false;
  },
  async satu(st, h) {
    const e = st.enemy;
    st.fade('lb', 1, .3); st.fade('dim', .3, .4);
    hideStandby(st, true);
    /* barisan muncul membelakangi: tulisan di jaket terlihat */
    const line = [[0, 0], [-34, -9], [36, -7], [-66, 2], [68, 4], [-30, 11], [34, 12]];
    const ids = ['geng_a', 'geng_b', 'geng_c', 'geng_d', 'geng_b', 'geng_a'];
    const row = line.map(([dx, dy], i) => mate(st, i % 2 ? 'geng_back2' : 'geng_back', st.homeX + 6 + dx, dy, { alpha: 0 }));
    h.visible = false;
    st.sfx('bell'); st.sfx('drone', { dur: 1.8 });
    await st.tween(.5, k => row.forEach(a => { a.alpha = k; a.dy = (1 - k) * 9; }));
    st.say(st.homeX + 8, 46, 'SATU GENG!', '#ff5a4a', 2, { life: 1.1, vy: -4 });
    await st.wait(1);
    st.sfx('whoosh');
    await st.tween(.13, k => row.forEach(a => { a.sx = 1 - .92 * k; }));
    st.remove(row[0]);
    h.visible = true; h.sx = .08; h.set('idle');
    const crew = row.slice(1);
    crew.forEach((a, i) => { a.id = ids[i]; a.set('idle'); });
    await st.tween(.15, k => { h.sx = .08 + .92 * k; crew.forEach(a => { a.sx = .08 + .92 * k; }); });
    st.flash('#ffffff', .35);
    await st.wait(.3);
    h.set('point'); st.sfx('whistle');
    st.say(h.x + 20, st.ground - 128, 'MAJU!', '#ffd24a', 3, { life: .8 });
    await st.wait(.55);
    st.sfx('rumble', { dur: 1.5 }); st.shake(3, 1);
    h.set('run', 1.3);
    crew.forEach((a, i) => { a.set('run', 1.3); a.t = i * .08; });
    const goal = [-76, -66, -94, -34, -108, -30];
    await Promise.all([st.dash(h, e.x - 50, .62, { dust: true, ease: easeIn })].concat(crew.map((a, i) => st.fork(() => st.dash(a, e.x + goal[i], .62 + i * .025, { dust: true, ease: easeIn })))));
    const words = ['BUK!', 'PLAK!', 'DUAR!', 'BAMM!'];
    for (let r = 0; r < 4; r++) {
      h.set('attack', 2); crew.forEach(a => a.set('attack', 2));
      await st.wait(.13);
      st.sfx('punch'); st.sfx('thud', { delay: .05 });
      for (let i = 0; i < 4 + r; i++) st.impact(e.x + rnd(-36, 14), e.y - rnd(14, e.h * .95), i % 2 ? '#fff3b0' : '#ff9a6a', rnd(8, 14 + r * 2));
      st.hit({ kb: 6 + r * 4, shake: 4 + r * 1.8, sfx: 'punch', starR: 12 + r * 4, word: words[r], wordSize: r > 1 ? 2 : 1 });
      await st.wait(.17);
    }
    st.flash('#ffffff', .94); st.shake(12, .65); st.sfx('boom');
    st.ring(e.x - 8, e.y - e.h * .5, { r1: 120, th: 10, color: '#ff5a4a', life: .55 });
    st.ring(e.x - 8, e.y - e.h * .5, { r1: 80, th: 6, color: '#ffe27a', life: .45, delay: .07 });
    await st.ko();
    h.set('win'); crew.forEach(a => a.set('win'));
    st.say(e.x - 40, 52, 'KOMPAK!', '#ffd24a', 3, { life: 1.1, vy: -6 });
    await st.wait(1.1);
    await st.tween(.35, k => { h.alpha = 1 - k; crew.forEach(a => { a.alpha = 1 - k; }); });
    crew.forEach(a => st.remove(a));
    h.x = st.homeX;
    await st.tween(.25, k => { h.alpha = k; });
  }
};

/* ===== 13-skills-legend.js ===== */
/* ============================================================
   Skill & ULTIMATE pahlawan LEGEND
   ============================================================ */
const SHADOW = ['#f0c4ff', '#b04af0', '#ff3a8a', '#6a1a9a'];
const VENOM = ['#eaffb4', '#9cff5a', '#46c82a'];
const GHOST = ['#ffffff', '#c4dcff', '#8a6bff'];
const RUSH_FIRE = ['#7a1fc0', '#4c0e7c', '#a0185a'];
const NIGHT_FIRE = ['#3a2a9a', '#1e1664', '#5a3ac0'];

/* api hitam menyala */
function darkBurst(st, x, y, n, o = {}) {
  for (let i = 0; i < Math.max(1, Math.round(n * st.q)); i++) {
    const colors = o.colors || RUSH_FIRE;
    st.spawn({ type: 'flame', x: x + rnd(-(o.jx ?? 16), o.jx ?? 16), y: y + rnd(-(o.jy ?? 10), o.jy ?? 10), vx: rnd(-30, 30), vy: rnd(-74, -22), drag: 1.2, s: rnd(2.6, 6), color: pick(colors), inner: '#06010b', life: rnd(.4, .9), layer: o.layer || 'front', em: i % 3 === 0, emColor: colors[0] });
  }
}
function feathers(st, x, y, n, o = {}) {
  st.burst(x, y, Object.assign({ n, type: 'image', img: featherSprites(), v0: 30, v1: 170, g: 74, drag: 2.2, vr: 6, l0: .8, l1: 1.8, fadeAt: .7 }, o));
}
function bloomOrb(st, x, y, color, o = {}) {
  st.spawn({ type: 'disc', x, y, s: o.s || rnd(.8, 1.8), color: '#ffffff', vx: rnd(-8, 8), vy: -rnd(10, 34), life: rnd(1, 2.1), fadeIn: .25, glow: o.glow || rnd(6, 11), glowColor: color, em: true, emColor: color, layer: o.layer || 'front' });
}
/* gagak terbang mengikuti lintasan */
function flyCrow(st, path, dur, o = {}) {
  const fx = st.addFx({
    k: 0, layer: o.layer || 'front',
    draw(g) {
      const [x, y] = path(this.k), nx = path(Math.min(1, this.k + .02))[0];
      drawRot(g, renderCreature('crow', 'fly', Math.floor(st.time * 15 + (o.seed || 0)) % 4), x, y, 0, o.sc || 1, nx < x);
    }
  });
  return st.fork(async () => { try { await st.tween(dur, k => { fx.k = k; }, linear); } finally { st.removeFx(fx); } });
}
async function wolfLeap(st, w, i) {
  const e = st.enemy;
  w.set('leap'); w.z = 28; st.sfx('growl');
  await st.hop(w, { x: e.x - 18, dy: -(e.h * .4) + (i % 2) * 10 }, 32, .27);
  st.claw(e.x - 8, e.y - e.h * .55, { r: 22, mirror: i % 2 === 0, color: '#9a7aff' });
  st.hit({ kb: 10, shake: 5.6, colors: GHOST, starColor: '#d4e4ff', sfx: 'slash', word: i === 2 ? 'GRRAUM!' : null, wordColor: '#c4dcff' });
  await st.hop(w, { x: e.x + 56, dy: 0 }, 22, .24);
  w.set('run', 1.2);
  await st.dash(w, st.W + 80, .3, { ease: linear });
  st.remove(w);
}
/* sulur bayangan dari tanah yang melilit musuh */
function makeVines(st, n) {
  const e = st.enemy;
  const list = Array.from({ length: n }, (_, i) => ({ x: e.x + (i - (n - 1) / 2) * (120 / n) + rnd(-4, 4), h: rnd(.5, 1.05), side: i % 2 ? 1 : -1, ph: rnd(0, 6) }));
  return st.addFx({
    k: 0, em: true,
    draw(g, s, isEm) {
      if (this.k <= .03) return;
      for (const v of list) {
        const top = st.ground - (e.h + 10) * v.h;
        const pts = curvePts([v.x, st.ground + 5], [v.x - v.side * 30, lerp(st.ground, top, .55)], [e.x + e.dx + v.side * 13, top + e.dy * .6], 18)
          .map(([x, y], i) => [x + Math.sin(i * .62 + st.time * 9 + v.ph) * 2.6 * (i / 18), y]);
        const part = pts.slice(0, Math.max(2, Math.round(pts.length * this.k)));
        if (isEm) pxTaper(g, part, 3, .8, '#3c22b0');
        else { pxTaper(g, part, 7, 1.8, '#5232d0'); pxTaper(g, part, 4.6, .9, '#07030f'); }
      }
    }
  });
}

/* =============== RUSH-D =============== */
function drawPortal(g, x, y, r, t) {
  if (r < 2) return;
  pxDisc(g, x, y, r + 3, '#3c0a60'); pxDisc(g, x, y, r, '#07010d');
  for (let i = 0; i < 3; i++) {
    const a0 = t * (3.2 + i) + i * 2.1;
    for (let a = 0; a < 2.5; a += 1.2 / r) {
      const rr = r * (1 - i * .24) - a * r * .08;
      pxDisc(g, x + Math.cos(a0 + a) * rr, y + Math.sin(a0 + a) * rr, 1.5, i === 1 ? '#ff3a8a' : '#a83cf4');
    }
  }
}
function drawGroundCrack(g, x, y, k, t) {
  if (k <= .03) return;
  pxEllipse(g, x, y, 52 * k, 5.4 * k, '#12021c');
  pxEllipse(g, x, y, 36 * k, 3 * k, '#3c0858');
  g.fillStyle = `rgba(206,86,255,${(.65 + .3 * Math.sin(t * 9)).toFixed(2)})`;
  for (let i = 0; i < 10; i++) {
    let px = x, py = y;
    const dir = i / 9 * 2 - 1;
    for (let j = 1; j <= 5; j++) {
      const nx = x + dir * j * 13.5 * k + (hash(i, j, 3) - .5) * 8, ny = y + (hash(i, j, 4) - .5) * 8 * (j / 3) * k;
      pxLine(g, px, py, nx, ny, j < 3 ? 2 : 1);
      px = nx; py = ny;
    }
  }
}
/* lidah ular bercabang yang menyambar seperti cambuk */
function drawTongue(g, root, target, ext, time) {
  if (ext <= .03) return;
  const dip = [(root[0] + target[0]) / 2 + 4, Math.max(root[1], target[1]) + 20];
  const full = curvePts(root, dip, target, 24);
  const n = Math.max(3, Math.round(full.length * ext));
  const pts = full.slice(0, n).map(([x, y], i) => [x, y + Math.sin(i * .72 - time * 34) * 1.5 * (i / n)]);
  const tip = pts[pts.length - 1], prev = pts[pts.length - 3];
  const ang = Math.atan2(tip[1] - prev[1], tip[0] - prev[0]);
  const prong = s => curvePts(tip, [tip[0] + Math.cos(ang + s * .18) * 9, tip[1] + Math.sin(ang + s * .18) * 9], [tip[0] + Math.cos(ang + s * .62) * 17, tip[1] + Math.sin(ang + s * .62) * 17], 6);
  pxTaper(g, pts, 7, 4.6, '#1c010a');
  for (const s of [-1, 1]) pxTaper(g, prong(s), 4.8, 1.8, '#1c010a');
  pxTaper(g, pts, 4.8, 2.8, '#9c0e34');
  for (const s of [-1, 1]) pxTaper(g, prong(s), 2.8, .8, '#c41a48');
  pxTaper(g, pts.map(([x, y]) => [x, y - 1]), 1.4, .8, '#ff5c84');
}
function venomSplash(st, x, y, n) {
  st.burst(x, y, { n, type: 'disc', color: VENOM, v0: 34, v1: 150, g: 280, drag: 1.4, s: [1, 2], l0: .3, l1: .85, em: true });
}
function venomDrip(st, x, y) {
  st.spawn({ type: 'px', x: x + rnd(-5, 5), y: y + rnd(-2, 5), s: 2, color: pick(VENOM), vy: rnd(8, 44), g: 230, floor: st.ground + 3, life: rnd(.55, 1.15), glow: 3.4, glowColor: '#6aff3a' });
}

/* serigala duduk melolong, menghadap kanan; titik acuan di tengah bawah batu */
let _howl = null;
function howlSilhouette() {
  if (_howl) return _howl;
  const c = mkCanvas(76, 70), g = c.getContext('2d'), ox = 38, oy = 66, C = '#05020c';
  const P = pts => pxPoly(g, pts.map(([x, y]) => [x + ox, y + oy]), C);
  /* batu karang */
  P([[-31, 3], [-24, -2], [-17, -3], [-12, -6], [6, -6], [11, -8], [17, -7], [20, -3], [27, -2], [31, 3], [16, 1], [4, 3], [-12, 2]]);
  /* ekor lebat */
  P([[-9, -6], [-17, -5], [-23, -8], [-26, -13], [-23, -12], [-22, -16], [-19, -12], [-16, -13], [-14, -11], [-10, -13]]);
  /* pinggul & paha belakang */
  P([[-12, -6], [-13, -13], [-11, -19], [-6, -22], [-1, -21], [3, -16], [2, -10], [6, -8], [6, -5], [-4, -5]]);
  /* badan, punggung, leher yang mendongak */
  P([[-9, -19], [-6, -26], [-1, -31], [1, -35], [0, -37], [3, -37], [3, -40], [6, -39], [7, -43], [13, -41], [14, -35], [12, -31], [14, -29], [11, -27], [12, -24], [9, -21], [8, -14], [0, -14]]);
  /* dua kaki depan */
  P([[4, -22], [8, -22], [8, -8], [10, -7], [10, -5], [5, -5], [4, -8]]);
  P([[9, -22], [12, -23], [12, -9], [14, -8], [14, -6], [10, -6], [9, -9]]);
  /* kepala mendongak: rahang atas, rahang bawah yang terbuka, telinga */
  P([[6, -41], [8, -47], [12, -49], [15, -52], [19, -59], [21, -59], [21, -57], [18, -50], [16, -47], [13, -45]]);
  P([[10, -43], [15, -46], [21, -50], [22, -49], [17, -43], [13, -40]]);
  P([[8, -46], [1, -48], [5, -43], [8, -41]]);
  c.ox = ox; c.oy = oy;
  return (_howl = c);
}

SKILLS.rushd = {
  async bulu(st, h) {
    const e = st.enemy, img = featherSprites(), N = 14, t0 = st.time;
    h.set('point'); st.sfx('dark'); st.sfx('crow', { n: 1 });
    darkBurst(st, h.x, h.y - 42, 16, { layer: 'back', jx: 24, jy: 38 });
    const ring = Array.from({ length: N }, (_, i) => ({ a: i / N * TAU, on: true }));
    const pos = o => { const age = st.time - t0, a = o.a + age * 5.4, r = Math.min(46, 12 + age * 78); return [h.x + 4 + Math.cos(a) * r, h.y - 68 + Math.sin(a) * r * .82, a]; };
    const fx = st.addFx({ draw: g => ring.forEach(o => { if (!o.on) return; const [x, y, a] = pos(o); drawRot(g, img[2], x, y, a + Math.PI / 2); }) });
    await st.wait(.66);
    const all = [];
    for (let i = 0; i < N; i++) {
      const o = ring[i], [x, y] = pos(o);
      o.on = false;
      const to = [e.x + rnd(-24, 8), e.y - e.h * rnd(.2, .86)], ang = Math.atan2(to[1] - y, to[0] - x);
      st.sfx('swish');
      all.push(st.fork(async () => {
        await st.projectile({
          from: [x, y], to, dur: .24, em: true,
          draw: (g, p, s, isEm) => {
            if (isEm) pxTaper(g, [[p.x - Math.cos(ang) * 26, p.y - Math.sin(ang) * 26], [p.x, p.y]], .5, 3.2, '#8a2be2');
            else drawRot(g, img[i % 3], p.x, p.y, ang, 1.1);
          },
          trail: p => { if (Math.random() < .55) st.spawn({ type: 'px', x: p.x, y: p.y, s: 2, color: pick(SHADOW), life: .26, em: true }); }
        });
        st.slash(to[0], to[1], { r: 12, a0: ang - 2.2, a1: ang + .5, th: 3.8, color: '#b84cff' });
        st.hit({ kb: 3, shake: 2.2, sparks: 4, star: false, colors: SHADOW, sfx: i % 3 === 0 ? 'slash' : null, flash: .55 });
        if (i % 3 === 0) feathers(st, to[0], to[1], 3);
      }));
      await st.wait(.058);
    }
    await Promise.all(all);
    st.removeFx(fx);
    const [mx, my] = st.mid(.52);
    st.slash(mx - 8, my, { r: 42, a0: -2.5, a1: .2, th: 9, color: '#c43cff', life: .36 });
    st.slash(mx + 8, my, { r: 42, a0: -.6, a1: -3.3, th: 9, color: '#ff2f7a', delay: .09, life: .36 });
    await st.wait(.12);
    st.sfx('slash'); st.flash('#c87aff', .45);
    st.hit({ kb: 15, shake: 7.5, colors: SHADOW, starColor: '#eab4ff', starR: 24, sfx: 'boom' });
    feathers(st, mx, my, 20, { v1: 220 });
    await st.wait(.65);
  },
  async aura(st, h) {
    const e = st.enemy;
    h.set('cast'); st.sfx('dark'); st.sfx('drone', { dur: 2.3 });
    st.fade('dim', .46, .3);
    const emit = st.fork(async () => { for (let i = 0; i < 26; i++) { darkBurst(st, h.x, h.y - 30, 4, { jx: 24, jy: 30, layer: i % 2 ? 'back' : 'front' }); if (i % 2) bloomOrb(st, h.x + rnd(-46, 46), h.y - rnd(0, 80), pick(['#a83cf4', '#ff3a8a'])); await st.wait(.042); } });
    await st.wait(.38);
    st.ring(h.x, h.y - 56, { r1: 96, th: 9, color: '#9a2cf0', life: .55 });
    st.ring(h.x, h.y - 56, { r1: 66, th: 4, color: '#ff3a8a', life: .45, delay: .1 });
    st.shake(4.5, .35); st.sfx('boom');
    await st.wait(.32);
    const x0 = h.x + 24;
    let lx = x0;
    st.sfx('whoosh');
    await st.tween(.42, k => {
      const x = lerp(x0, e.x, k);
      while (lx < x) { lx += 7; st.spawn({ type: 'flame', x: lx, y: st.ground + 2, s: rnd(3.2, 6), vy: -rnd(14, 44), color: pick(RUSH_FIRE), inner: '#06010b', life: .48, em: true, emColor: '#7a14b8' }); }
    }, linear);
    st.sfx('boom'); st.sfx('dark');
    e.tint = '#14001e';
    for (let i = 0; i < 20; i++) {
      for (let j = 0; j < Math.max(2, Math.round(6 * st.q)); j++)
        st.spawn({ type: 'flame', x: e.x + rnd(-30, 30), y: st.ground - rnd(0, 22), vx: rnd(-16, 16), vy: -rnd(90, 230), s: rnd(3, 8.5), color: pick(RUSH_FIRE), inner: '#06010b', life: rnd(.35, .72), em: j < 2, emColor: '#7a14b8', layer: j % 2 ? 'back' : 'front' });
      e.tintA = Math.min(.66, i * .09);
      if (i % 4 === 1) st.hit({ kb: 5, shake: 4.4, colors: SHADOW, starColor: '#eab4ff', sfx: 'thud', flash: .45 });
      await st.wait(.052);
    }
    st.flash('#8a24c8', .62);
    st.hit({ kb: 13, shake: 8, colors: SHADOW, starColor: '#eab4ff', starR: 22, sfx: 'boom' });
    feathers(st, ...st.mid(), 16);
    await emit;
    await st.tween(.4, k => { e.tintA = .66 * (1 - k); });
    await st.fade('dim', 0, .3);
  },
  async gagak(st, h) {
    const e = st.enemy;
    h.set('cast'); st.sfx('dark'); st.fade('dim', .42, .3);
    const portal = st.addFx({ r: 0, layer: 'back', draw(g, s, isEm) { drawPortal(g, h.x - 4, h.y - 78, this.r, st.time); if (!isEm && this.r > 6) s.glow(h.x - 4, h.y - 78, this.r * 1.2, '#8a2be2', .55); } });
    await st.tween(.34, k => { portal.r = 42 * k; }, easeOut);
    st.sfx('crow', { n: 3 });
    const flights = [];
    for (let i = 0; i < 18; i++) {
      const from = [h.x - 4 + rnd(-18, 18), h.y - 78 + rnd(-18, 18)], hitAt = [e.x + rnd(-24, 14), e.y - e.h * rnd(.18, .92)];
      const c1 = [from[0] + rnd(20, 100), from[1] - rnd(10, 96)], c2 = [hitAt[0] + rnd(16, 74), hitAt[1] - rnd(26, 90)], exit = [st.W + 40, rnd(-20, 100)];
      const path = k => k < .56 ? quad(from, c1, hitAt, ease(k / .56)) : quad(hitAt, c2, exit, (k - .56) / .44);
      const dur = rnd(1, 1.3);
      flights.push(flyCrow(st, path, dur, { seed: i * 1.7, sc: i % 5 === 0 ? 1.4 : 1 }));
      flights.push(st.fork(async () => {
        await st.wait(dur * .56);
        st.hit({ kb: 3, shake: 2.4, sparks: 4, star: i % 3 === 0, starColor: '#c88aff', colors: SHADOW, sfx: i % 3 === 0 ? 'slash' : null, flash: .55 });
        if (i % 2) feathers(st, hitAt[0], hitAt[1], 2);
      }));
      if (i % 5 === 4) st.sfx('crow', { n: 2 });
      await st.wait(.072);
    }
    await Promise.all(flights);
    st.flash('#8a24c8', .45);
    st.hit({ kb: 13, shake: 7, colors: SHADOW, starR: 22, starColor: '#eab4ff', sfx: 'boom' });
    feathers(st, ...st.mid(), 22, { v1: 220 });
    await st.tween(.28, k => { portal.r = 42 * (1 - k); });
    st.removeFx(portal);
    await st.fade('dim', 0, .3);
  },
  /* ULTIMATE: Lidah Kobra Raja */
  async kobra(st, h) {
    const e = st.enemy, K = clamp((st.ground - 24) / 153, .8, 1.18), base = h.x + 42;
    st.fade('lb', 1, .35); st.fade('dim', .72, .55);
    st.sfx('drone', { dur: 6 }); st.sfx('rumble', { dur: 1.7 });
    h.set('ult');
    const c = { open: false, spread: 0, sway: 0 };
    const cobra = st.actor({ kind: 'enemy', x: base, z: 15, shadow: 0, clipY: st.ground + 4, dy: 196 * K });
    cobra.img = () => { c.sway = Math.floor(st.time * 6.5) % 8; return renderCobra(c.open, c.sway, quant(c.spread, 4), K); };
    const crack = st.addFx({ k: 0, em: true, layer: 'back', draw(g) { drawGroundCrack(g, base, st.ground + 3, this.k, st.time); } });
    const orbs = st.fork(async () => { for (let i = 0; i < 70; i++) { bloomOrb(st, rnd(0, st.W), st.ground - rnd(-6, 60), pick(['#a83cf4', '#ff3a8a', '#7a2be2']), { layer: i % 2 ? 'back' : 'front' }); await st.wait(.095); } });
    await st.tween(.34, k => { crack.k = k; });
    const smoke = st.fork(async () => { for (let i = 0; i < 26; i++) { darkBurst(st, base, st.ground - 3, 5, { jx: 50, jy: 6, layer: i % 2 ? 'back' : 'mid' }); await st.wait(.062); } });
    st.shake(3.4, 1.2);
    await st.tween(1.2, k => { cobra.dy = 196 * K * (1 - k); c.spread = clamp((k - .34) / .62, 0, 1); }, easeOut);
    /* desis */
    const mouth = () => st.at(cobra, (31 + [0, 1, 2, 1, 0, -1, -2, -1][c.sway] * 2.1) * K, -127 * K);
    c.open = true;
    st.sfx('hiss', { dur: 1.2 }); st.shake(5, .7); st.flash('#ff1a50', .3);
    st.ring(...mouth(), { r0: 6, r1: 90, th: 4, color: '#ff2a72', life: .55 });
    st.ring(...mouth(), { r0: 4, r1: 60, th: 3, color: '#b04af0', life: .5, delay: .14 });
    st.say(st.W * .66, 42, 'SSSSHHH!', '#d8ff9a', 2, { life: .9, vy: -4 });
    await st.wait(.8);
    st.sfx('whoosh'); st.sfx('growl');
    await st.tween(.22, k => { cobra.dx = 46 * k; cobra.dy = 14 * k; }, easeIn);
    /* lidah menjilat/menyambar tiga kali */
    const tg = st.addFx({ ext: 0, tx: e.x, ty: e.y - 20, draw(g) { drawTongue(g, mouth(), [this.tx, this.ty], this.ext, st.time); } });
    e.tint = '#2f9a24';
    const words = ['SYAT!', 'SSAT!', 'SYAAT!'];
    for (let i = 0; i < 3; i++) {
      const lo = [e.x - 34 + i * 6, e.y - 18 - i * 9], hi = [e.x - 18 + i * 9, e.y - e.h - 2 + i * 7];
      tg.tx = lo[0]; tg.ty = lo[1];
      st.sfx('lash');
      await st.tween(.12, k => { tg.ext = k; }, easeOut);
      st.hit({ kb: 7, shake: 5, at: lo, colors: VENOM, starColor: '#dcff9a', sfx: 'thud' });
      venomSplash(st, lo[0], lo[1], 14);
      await st.tween(.27, k => {
        tg.tx = lerp(lo[0], hi[0], k) + Math.sin(k * Math.PI) * 9; tg.ty = lerp(lo[1], hi[1], k);
        if (Math.random() < .85) venomDrip(st, tg.tx, tg.ty);
      });
      st.hit({ kb: 9, shake: 4.4, at: hi, colors: VENOM, starColor: '#dcff9a', sfx: 'punch', word: words[i], wordColor: '#ccff80', wordSize: 2 });
      venomSplash(st, hi[0], hi[1], 10);
      e.tintA = .2 + i * .14;
      st.sfx('venom');
      await st.tween(.11, k => { tg.ext = 1 - k; });
      await st.wait(.12);
    }
    st.removeFx(tg);
    /* patukan penutup */
    await st.tween(.34, k => { cobra.dx = lerp(46, -16, k); cobra.dy = lerp(14, -4, k); });
    st.sfx('hiss', { dur: .7 }); st.flash('#ff1a50', .25);
    await st.wait(.2);
    st.sfx('whoosh');
    await st.tween(.15, k => { cobra.dx = lerp(-16, 70, k); cobra.dy = lerp(-4, 30, k); }, easeIn);
    const [mx, my] = st.mid(.55);
    st.flash('#e692ff', .96); st.shake(12, .65); st.sfx('boom'); st.sfx('slash'); st.sfx('lash');
    st.ring(mx, my, { r1: 134, th: 11, color: '#c250ff', life: .65 });
    st.ring(mx, my, { r1: 90, th: 6, color: '#8aff5a', life: .55, delay: .08 });
    st.ring(mx, my, { r1: 56, th: 4, color: '#ff3a8a', life: .5, delay: .16 });
    st.claw(mx, my, { r: 44, th: 8, color: '#ff2f6a', gap: 13, life: .45 });
    feathers(st, mx, my, 44, { v1: 290 });
    darkBurst(st, mx, my, 30, { jx: 34, jy: 42 });
    venomSplash(st, mx, my, 34);
    st.hit({ kb: 18, shake: 12, starR: 34, starColor: '#f4ccff', colors: SHADOW, sfx: null });
    await st.wait(.14);
    await st.ko({ tint: '#5a1690' });
    st.sfx('crow', { n: 3 });
    /* kobra kembali ke dalam tanah */
    c.open = false; h.set('win');
    const dx0 = cobra.dx, dy0 = cobra.dy;
    await st.tween(.4, k => { cobra.dx = lerp(dx0, 0, k); cobra.dy = lerp(dy0, 0, k); });
    st.sfx('hiss', { dur: .6 });
    await st.tween(.75, k => { cobra.dy = 196 * K * k; c.spread = 1 - k; crack.k = 1 - Math.max(0, k - .6) / .4; }, easeIn);
    st.removeFx(crack); st.remove(cobra);
    feathers(st, base, st.ground - 60, 14);
    await Promise.all([smoke, st.fade('dim', 0, .5), st.fade('lb', 0, .5)]);
  }
};

/* =============== AMBARUWO =============== */
async function shadowOut(st, h) {
  st.sfx('dark');
  darkBurst(st, h.x, h.y - 40, 22, { jx: 20, jy: 38, colors: NIGHT_FIRE });
  await st.tween(.24, k => { h.alpha = 1 - k; h.shadow = 1 - k; h.glowK = 1 - k; h.sy = 1 - .36 * k; });
  h.visible = false;
}
async function shadowIn(st, h, x) {
  Object.assign(h, { x, visible: true, alpha: 0, sy: .64 });
  darkBurst(st, x, h.y - 40, 24, { jx: 20, jy: 38, colors: NIGHT_FIRE });
  await st.tween(.2, k => { h.alpha = k; h.shadow = k; h.glowK = k; h.sy = .64 + .36 * k; });
}

SKILLS.ambaruwo = {
  async cakar(st, h) {
    const e = st.enemy;
    await shadowOut(st, h);
    await st.wait(.22);
    await shadowIn(st, h, e.x - 56);
    for (let i = 0; i < 3; i++) {
      h.set('attack', i === 2 ? 1.2 : 1.7);
      await st.wait(i === 2 ? .23 : .165);
      const mx = e.x - 10 + (i - 1) * 5, my = e.y - e.h * .55 + (i - 1) * 7;
      st.claw(mx, my, { r: i === 2 ? 42 : 30, mirror: i === 1, a0: i === 1 ? .7 : -2.5, a1: i === 1 ? -2.1 : .45, th: i === 2 ? 8 : 5, gap: i === 2 ? 13 : 9, color: i === 2 ? '#ff3a6a' : '#8a6bff', life: .38 });
      st.sfx('slash'); if (i === 2) st.sfx('growl');
      st.hit({ kb: i === 2 ? 16 : 6, shake: i === 2 ? 8 : 3.6, colors: GHOST, starColor: '#d4e4ff', sfx: i === 2 ? 'boom' : null, starR: i === 2 ? 20 : 10, word: i === 2 ? 'SRAAT!' : null, wordColor: '#ff9ab4', wordSize: 2 });
      await st.wait(.21);
    }
    await st.wait(.18);
    await shadowOut(st, h);
    await st.wait(.1);
    await shadowIn(st, h, st.homeX);
  },
  async serigala(st, h) {
    const e = st.enemy;
    h.set('cast'); st.fade('dim', .4, .4);
    const lead = st.actor({ kind: 'creature', id: 'wolf', x: st.homeX + 54, y: st.ground + 3, z: 21, alpha: 0, sw: 24 });
    lead.set('howl');
    darkBurst(st, lead.x, st.ground - 22, 20, { jx: 28, jy: 18, colors: NIGHT_FIRE });
    await st.tween(.3, k => { lead.alpha = k; });
    h.set('ult');
    st.sfx('howl', { pack: true });
    st.say(lead.x + 24, st.ground - 76, 'AUUUU!', '#c4dcff', 2, { life: 1.1, vy: -12 });
    for (let i = 0; i < 4; i++) { st.ring(lead.x + 26, lead.y - 52, { r0: 3, r1: 40, th: 2.6, color: '#9fd0ff', life: .6 }); await st.wait(.24); }
    await st.wait(.3);
    const pack = [0, 1].map(i => st.fork(async () => {
      await st.wait(i * .28);
      const w = st.actor({ kind: 'creature', id: 'wolf', x: -56, y: st.ground + (i ? 7 : -5), z: i ? 27 : 17, sw: 24 });
      w.set('run', 1.2); st.sfx('growl');
      await st.dash(w, e.x - 100, .52, { dust: true, ease: linear });
      await wolfLeap(st, w, i);
    }));
    await st.wait(.82);
    pack.push(st.fork(async () => { lead.set('run', 1.2); await st.dash(lead, e.x - 96, .26, { dust: true, ease: linear }); await wolfLeap(st, lead, 2); }));
    await Promise.all(pack);
    st.hit({ kb: 12, shake: 6.5, colors: GHOST, starColor: '#d4e4ff', starR: 20, sfx: 'boom' });
    await st.fade('dim', 0, .35);
    await st.wait(.15);
  },
  async gagak(st, h) {
    const e = st.enemy, N = 18, T = 2.1, t0 = st.time;
    h.set('cast'); st.sfx('dark'); st.sfx('crow', { n: 3 });
    st.fade('dim', .38, .3);
    const birds = Array.from({ length: N }, (_, i) => ({ a: i / N * TAU * 2, lane: i % 4, start: i * .048, side: i % 2 ? 1 : -1 }));
    const orbit = (c, age) => { const ang = c.a + age * 6.4, rx = 48 + Math.sin(age * 3 + c.a) * 7; return [e.x + Math.cos(ang) * rx, st.ground - 18 - ((c.lane * 28 + age * 36) % 112) + Math.sin(ang) * 9, Math.sin(ang)]; };
    const where = c => {
      const age = st.time - t0 - c.start;
      if (age < 0) return null;
      if (age < .4) { const k = ease(age / .4), [ox, oy] = orbit(c, .4); return [lerp(h.x, ox, k), lerp(h.y - 90, oy, k) - Math.sin(k * Math.PI) * 34, 1, false]; }
      if (age < T) { const [x, y, d] = orbit(c, age); return [x, y, d, d > 0]; }
      const k = (age - T) / .62;
      if (k > 1) return null;
      const [ox, oy] = orbit(c, T);
      return [ox + k * 150 * c.side, oy - k * 170, 1, c.side < 0];
    };
    const flock = front => ({ layer: front ? 'front' : 'back', draw: g => birds.forEach((c, i) => { const p = where(c); if (p && (p[2] >= 0) === front) drawRot(g, renderCreature('crow', 'fly', Math.floor(st.time * 16 + i) % 4), p[0], p[1], 0, front ? 1.1 : .85, p[3]); }) });
    const a = st.addFx(flock(false)), b = st.addFx(flock(true));
    await st.wait(.55);
    for (let i = 0; i < 12; i++) {
      st.hit({ kb: rnd(-5, 5), shake: 2.6, sparks: 4, star: i % 3 === 0, starColor: '#d4e4ff', colors: GHOST, sfx: i % 3 === 0 ? 'slash' : null, flash: .5 });
      if (i % 2 === 0) feathers(st, e.x + rnd(-34, 34), e.y - rnd(14, e.h), 3);
      if (i % 4 === 1) st.sfx('crow', { n: 2 });
      await st.wait(.145);
    }
    await st.wait(.35);
    st.flash('#7a5ae0', .45);
    st.hit({ kb: 13, shake: 7, colors: GHOST, starR: 22, starColor: '#d4e4ff', sfx: 'boom' });
    feathers(st, ...st.mid(), 24, { v1: 230 });
    st.sfx('crow', { n: 3 });
    await st.wait(.75);
    st.removeFx(a); st.removeFx(b);
    await st.fade('dim', 0, .3);
  },
  async aura(st, h) {
    const e = st.enemy;
    h.set('ult'); st.sfx('drone', { dur: 3 }); st.sfx('dark');
    st.fade('dim', .52, .35);
    st.ring(h.x, h.y - 56, { r1: 96, th: 10, color: '#5a3ae8', life: .6 });
    const emit = st.fork(async () => {
      for (let i = 0; i < 40; i++) {
        darkBurst(st, h.x, h.y - 24, 3, { jx: 28, jy: 28, layer: i % 2 ? 'back' : 'front', colors: NIGHT_FIRE });
        if (i % 3 === 0) st.spawn({ type: 'px', x: h.x + rnd(-58, 58), y: st.ground + rnd(-2, 8), s: rndI(2, 3), color: '#4a3a8a', vy: -rnd(22, 62), life: 1.25, layer: 'back' });
        if (i % 4 === 0) bloomOrb(st, h.x + rnd(-40, 40), h.y - rnd(10, 90), '#6a4aff');
        await st.wait(.062);
      }
    });
    await st.wait(.62);
    const vines = makeVines(st, 7);
    st.sfx('dark'); st.sfx('rumble', { dur: 1.3 });
    await st.tween(.58, k => { vines.k = k; }, easeOut);
    e.tint = '#0e0724';
    await st.tween(.36, k => { e.dy = -36 * k; e.tintA = .6 * k; });
    for (let i = 0; i < 3; i++) {
      st.sfx(i === 1 ? 'growl' : 'thud');
      await st.tween(.15, k => { e.sy = 1 - .13 * Math.sin(k * Math.PI); e.dx = Math.sin(k * 20) * 3; }, linear);
      st.hit({ kb: 0, shake: 4.4, colors: GHOST, starColor: '#cabaff', sfx: null });
      await st.wait(.12);
    }
    await st.tween(.14, k => { e.dy = -36 * (1 - k); e.dx = 0; e.sy = 1; }, easeIn);
    st.sfx('boom'); st.dust(e.x, st.ground, 26, { colors: ['#3a3060', '#241c40', '#5a4a98'] });
    st.ring(e.x, st.ground + 2, { r1: 90, th: 6, sq: .25, color: '#8a6aff', life: .55 });
    st.hit({ kb: 13, shake: 9, colors: GHOST, starR: 22, starColor: '#d4e4ff', sfx: 'punch' });
    await st.tween(.4, k => { vines.k = 1 - k; e.tintA = .6 * (1 - k); });
    st.removeFx(vines);
    await emit;
    await st.fade('dim', 0, .3);
  },
  /* ULTIMATE: Purnama Kegelapan */
  async purnama(st, h) {
    const howler = howlSilhouette();
    const e = st.enemy;
    st.fade('lb', 1, .35); st.fade('dim', .78, .7);
    st.sfx('drone', { dur: 8 }); st.sfx('dark');
    h.set('cast');
    const mx = Math.round(st.W * .52);
    const moon = st.addFx({
      layer: 'sky', y: st.ground + 40, kind: 'pale', power: 0, a: 1,
      draw(g, s, isEm) {
        g.globalAlpha = this.a;
        drawRot(g, renderCreature('moon', this.kind), mx, this.y);
        g.globalAlpha = 1;
        if (!isEm) { s.glow(mx, this.y, 62, this.kind === 'blood' ? '#ff2430' : '#9cc4ff', this.power * this.a); s.glow(mx, this.y, 38, this.kind === 'blood' ? '#ff5a3a' : '#e6f2ff', this.power * this.a * .6); }
      }
    });
    await st.tween(1.25, k => { moon.y = lerp(st.ground + 40, 60, k); moon.power = k; }, easeOut);
    /* siluet serigala melolong di depan bulan (lapisan 'ui' supaya tidak pudar kena cahaya) */
    const crag = st.addFx({
      layer: 'ui', k: 0,
      draw(g) {
        g.globalAlpha = this.k * moon.a;
        drawRot(g, howler, mx, moon.y + 31);
        g.globalAlpha = 1;
      }
    });
    await st.tween(.45, k => { crag.k = k; });
    st.sfx('howl', { pack: true });
    st.say(mx + 80, 40, 'AUUUUU!', '#d4e8ff', 2, { life: 1.3, vy: -3 });
    for (let i = 0; i < 3; i++) { st.ring(mx + 16, moon.y - 18, { r0: 4, r1: 58, th: 2.6, color: '#cfe4ff', life: .75 }); await st.wait(.36); }
    await st.wait(.25);
    /* bulan memerah */
    st.flash('#ff2030', .6); st.sfx('bell'); st.sfx('boom'); st.shake(5, .55);
    moon.kind = 'blood';
    st.fx.tintColor = '#6a000c'; st.fx.tintMode = 'source-over'; st.fade('tint', .18, .5);
    h.set('ult');
    st.fork(() => st.tween(.75, k => { h.dy = -20 * k; }, easeOut));
    const aura = st.fork(async () => {
      for (let i = 0; i < 52; i++) {
        darkBurst(st, h.x, h.y + h.dy - 30, 3, { jx: 24, jy: 30, layer: i % 2 ? 'back' : 'front', colors: i % 3 ? NIGHT_FIRE : ['#7a0e2a', '#4a0618'] });
        if (i % 3 === 0) bloomOrb(st, rnd(0, st.W), st.ground - rnd(-4, 50), pick(['#ff2a40', '#7a5aff']), { layer: 'back' });
        await st.wait(.07);
      }
    });
    await st.wait(.75);
    /* kawanan serigala menerkam */
    st.sfx('howl', { pack: true });
    const pack = [];
    for (let i = 0; i < 5; i++) {
      pack.push(st.fork(async () => {
        const w = st.actor({ kind: 'creature', id: 'wolf', x: -56, y: st.ground + [-6, 8, 0, -9, 6][i], z: [17, 27, 23, 14, 26][i], sw: 24 });
        w.set('run', 1.3); w.t = i * .11;
        await st.dash(w, e.x - 104, .46, { dust: true, ease: linear });
        await wolfLeap(st, w, i);
      }));
      await st.wait(.19);
    }
    /* gagak memenuhi langit */
    for (let i = 0; i < 24; i++) {
      const y0 = rnd(10, 150), y1 = rnd(0, 150), amp = rnd(10, 34), ph = rnd(0, 6), back = i % 3 === 0;
      pack.push(flyCrow(st, k => [lerp(-40 - (i % 6) * 22, st.W + 60, k), lerp(y0, y1, k) + Math.sin(k * 9 + ph) * amp], rnd(1.2, 1.9), { seed: i, sc: i % 6 === 0 ? 1.7 : 1, layer: back ? 'back' : 'front' }));
    }
    st.sfx('crow', { n: 3 }); st.sfx('crow', { n: 3, delay: .45 });
    await st.wait(1.05);
    /* sulur mencengkeram */
    const vines = makeVines(st, 9);
    st.sfx('dark');
    e.tint = '#14030c';
    await st.tween(.46, k => { vines.k = k; e.dy = -16 * k; e.tintA = .62 * k; }, easeOut);
    await Promise.all(pack);
    /* cakar raksasa */
    h.set('charge'); st.sfx('riser', { dur: .55 }); st.sfx('growl', { delay: .2 });
    await st.wait(.55);
    h.set('attack', .85);
    await st.wait(.22);
    const [cx, cy] = st.mid(.5);
    st.sfx('slash'); st.sfx('slash', { delay: .07 }); st.sfx('boom', { delay: .15 });
    for (let i = -1; i <= 1; i++) {
      st.slash(cx + 56 + i * 24, cy + 54 - i * 5, { r: 84, a0: -1.36, a1: -3.28, th: 19, color: '#3c1a9a', core: '#8a6bff', life: .62, delay: (i + 1) * .05 });
      st.slash(cx + 55 + i * 24, cy + 53 - i * 5, { r: 83, a0: -1.4, a1: -3.24, th: 10, color: '#ff2f5e', core: '#ffffff', life: .55, delay: (i + 1) * .05 + .02 });
    }
    await st.wait(.17);
    st.flash('#ffffff', .96); st.shake(13, .7);
    st.hit({ kb: 15, shake: 13, starR: 36, starColor: '#ffd4e0', colors: ['#ffffff', '#ff5a7a', '#8a6bff'], sfx: null });
    st.ring(cx, cy, { r1: 140, th: 11, color: '#ff2a4a', life: .65 });
    st.ring(cx, cy, { r1: 92, th: 6, color: '#8a6aff', life: .55, delay: .1 });
    feathers(st, cx, cy, 36, { v1: 280 });
    darkBurst(st, cx, cy, 28, { jx: 34, jy: 44, colors: NIGHT_FIRE });
    st.removeFx(vines);
    await st.wait(.12);
    await st.ko({ tint: '#2a0818' });
    st.sfx('howl', { delay: .1 });
    await st.tween(.5, k => { h.dy = -20 * (1 - k); });
    h.set('win');
    await aura;
    await Promise.all([st.tween(.9, k => { moon.a = 1 - k; moon.y = 60 - 12 * k; }), st.fade('tint', 0, .8)]);
    st.removeFx(moon); st.removeFx(crag);
    await Promise.all([st.fade('dim', 0, .45), st.fade('lb', 0, .45)]);
  }
};

/* ===== 14-api.js ===== */
/* ============================================================
   Data pahlawan + efek latar + API publik
   ============================================================ */
const TIERS = {
  R: { name: 'Rare', color: '#5ab8ff' },
  U: { name: 'Ultra Rare', color: '#c98bff' },
  L: { name: 'Legend', color: '#ffc43d' }
};
const sk = (key, name, desc, extra) => Object.assign({ key, name, desc }, extra);

const HEROES = {
  paroro: {
    name: 'Paroro', tier: 'R', title: 'Penjaga Kebun Sawit', theme: 'kebun', color: '#ffb03a', dark: '#2b1904', portraitPose: ['idle', 0],
    warm: w => { w.creature('sawit', 'idle'); w.creature('buah', 'idle', 3); w.creature('pohon', 'idle'); w.creature('daun', 'idle'); },
    skills: [
      sk('sawit', 'Lempar Sawit', 'Tandan sawit dilempar sambil berputar, lalu pecah jadi buah.'),
      sk('pusaran', 'Pusaran Sawit', 'Delapan tandan berputar mengelilingi badan, lalu ditembakkan.'),
      sk('pohon', 'Lempar Pohon Sawit', 'Pohon sawit tumbuh, dicabut, dan dilempar berputar.'),
      sk('panen', 'Panen Raya', 'Hujan sawit lalu satu tandan raksasa jatuh dari langit.', { final: true })
    ],
    ambient(st, dt) {
      if (st.every('daun', .8, dt)) st.spawn({ type: 'creature', name: 'daun', x: rnd(0, st.W), y: -8, vx: rnd(-18, 10), vy: rnd(18, 30), rot: rnd(0, 6), vr: rnd(-1.6, 1.6), life: rnd(4, 6), sc: .7, floor: st.ground + 8, layer: 'back' });
    }
  },
  fuadgh: {
    name: 'Fuadgh', tier: 'R', title: 'Koboi Senja', theme: 'barat', color: '#ffc24a', dark: '#30130a', portraitPose: ['aim', 0],
    warmAnims: ['aim', 'shoot', 'charge'],
    skills: [
      sk('tembak', 'Tembak', 'Dua tembakan jitu dengan kilatan dan selongsong.'),
      sk('rentetan', 'Rentetan Koboi', 'Enam peluru beruntun.'),
      sk('dua', 'Dua Pistol', 'Dua revolver menembak bergantian.'),
      sk('senja', 'Duel Senja', 'Hitungan 3-2-1, lalu satu peluru penentu.', { final: true })
    ],
    ambient(st, dt) {
      if (st.every('pasir', 4, dt)) st.spawn({ type: 'px', x: -4, y: st.ground + rnd(-26, 12), vx: rnd(36, 90), vy: rnd(-4, 4), life: rnd(3, 5), color: pick(['#ffd9a0', '#e0a064']), alpha: .6, layer: 'back' });
    }
  },
  puank: {
    name: 'Puank', tier: 'R', title: 'Penunggang Banteng', theme: 'padang', color: '#ff5a4a', dark: '#2c0708', portraitPose: ['win', 0],
    warmAnims: ['ride', 'point'], warm: w => { for (const a of ['run', 'idle', 'charge', 'rear']) w.creature('bull', a); },
    skills: [
      sk('seruduk', 'Seruduk Banteng', 'Banteng dipanggil, mendengus, lalu menyeruduk.'),
      sk('naik', 'Naik Banteng', 'Puank menunggangi banteng dan menabrak musuh.'),
      sk('hentak', 'Hentakan Banteng', 'Hentakan kaki banteng memecah tanah.'),
      sk('amukan', 'Amukan Banteng', 'Puank memimpin kawanan banteng.', { final: true })
    ],
    ambient(st, dt) {
      if (st.every('kupu', 1.4, dt)) st.spawn({ type: 'snow', x: rnd(0, st.W), y: st.ground - rnd(0, 50), vx: rnd(-14, 14), vy: rnd(-10, 4), life: rnd(2, 3.6), s: 2, color: pick(['#ffe96a', '#ffffff', '#ffb0cc']), fadeIn: .4, layer: 'back' });
    }
  },
  ambasuper: {
    name: 'Ambasuper', tier: 'U', title: 'Pahlawan Kilat', theme: 'kota', color: '#4fe8ff', dark: '#04182c', portraitPose: ['win', 0],
    warmAnims: ['run', 'aim', 'charge'],
    skills: [
      sk('kilat', 'Pukulan Kilat', 'Melesat dengan bayangan dan memukul beruntun.'),
      sk('hilang', 'Hilang & Serang', 'Menghilang, muncul dari arah lain, lalu menyerang.'),
      sk('laser', 'Laser Inti', 'Mengisi energi lalu menembakkan laser.'),
      sk('kombo', 'Kombo Penutup', 'Rentetan serangan menghilang ditutup laser besar.', { final: true })
    ],
    ambient(st, dt) {
      const h = st.hero;
      if (h.visible && h.alpha > .6 && st.every('listrik', 2.4, dt)) { const x = h.x + h.dx + rnd(-20, 20), y = h.y + h.dy - rnd(14, 100); st.bolt(x, y, x + rnd(-14, 14), y + rnd(-14, 14), '#7ff4ff', .12); }
      if (st.every('percik', 5, dt)) st.spawn({ type: 'px', x: rnd(0, st.W), y: st.ground + rnd(-2, 16), vy: -rnd(8, 26), life: rnd(.8, 1.8), color: pick(['#35e0ff', '#ff4fd8']), alpha: .8, layer: 'back' });
    }
  },
  jakawy: {
    name: 'Jakawy', tier: 'U', title: 'Penguasa Salju', theme: 'salju', color: '#a8dcff', dark: '#0b1a34', portraitPose: ['win', 0],
    warmAnims: ['point'], warm: w => { for (const id of ['tim_a', 'tim_b', 'tim_c']) w.sprite(id, 'run', 'idle', 'attack', 'win'); },
    skills: [
      sk('bola', 'Bola Salju', 'Bola salju besar yang membekukan sebentar.'),
      sk('badai', 'Badai Salju', 'Badai salju mengurung musuh dalam es.'),
      sk('uang', 'Hujan Uang', 'Uang dan koin menyembur lalu menghujani musuh.'),
      sk('tim', 'Panggil Tim', 'Tiga teman datang: bola salju, koper, dan toa.'),
      sk('krisis', 'Krisis Total', 'Alarm berbunyi, grafik musuh anjlok, koinnya terkuras.'),
      sk('musim', 'Musim Dingin Panjang', 'Seluruh tim membuat bola salju raksasa.', { final: true })
    ],
    ambient(st, dt) {
      if (st.every('salju', 16, dt)) st.spawn({ type: 'snow', x: rnd(-10, st.W + 10), y: -4, vx: rnd(-8, 14), vy: rnd(22, 44), life: rnd(4, 6.5), s: Math.random() < .2 ? 2 : 1, color: '#ffffff', floor: st.ground + rnd(0, 16), layer: Math.random() < .7 ? 'back' : 'front' });
    }
  },
  geng: {
    name: 'Geng Sollow', tier: 'U', title: 'Satu Komando', theme: 'gang', color: '#ff5a4a', dark: '#14102a', portraitPose: ['win', 0],
    warmAnims: ['run', 'point'], warm: w => { for (const id of ['geng_back', 'geng_c']) w.sprite(id, 'idle', 'win'); for (const id of ['geng_a', 'geng_b', 'geng_c', 'geng_d']) w.sprite(id, 'run', 'idle', 'attack'); },
    skills: [
      sk('ketua', 'Pukulan Ketua', 'Ketua maju sendiri dengan tiga pukulan.'),
      sk('panggil', 'Panggil Geng', 'Anggota datang dan memukul serempak.'),
      sk('keroyok', 'Keroyokan', 'Kepulan debu penuh tinju dan bintang.'),
      sk('satu', 'Satu Geng Maju', 'Seluruh geng berbaris lalu menyerbu bersama.', { final: true })
    ],
    extras(st) {
      for (const [id, dx, dy] of [['geng_back', -37, -7], ['geng_c', -64, -3]]) {
        const home = { x: st.homeX + dx, y: st.ground + dy, flip: false };
        const a = st.actor(Object.assign({ kind: 'hero', id, z: 14, persist: true, sw: 19, home }, home));
        a.t = Math.abs(dx) * .031;
      }
    },
    ambient(st, dt) {
      if (st.every('debu', 3, dt)) st.spawn({ type: 'px', x: rnd(36, 100), y: rnd(60, st.ground - 10), vx: rnd(-5, 5), vy: rnd(3, 10), life: rnd(2, 3.4), color: '#ffe0a0', alpha: .5, fadeIn: .6, layer: 'back' });
    }
  },
  rushd: {
    name: 'Rush-D', tier: 'L', title: 'Raja Kobra', theme: 'reruntuhan', color: '#d65cff', dark: '#16021f', portraitPose: ['ult', 2],
    aura: { core: '#06010c', glow: '#b043ff' }, warmAnims: ['ult', 'point'],
    warm(w, st) {
      w.creature('crow', 'fly', 4);
      const K = clamp((st.ground - 24) / 153, .8, 1.18);
      for (const [open, spread] of [[false, 0], [false, .25], [false, .5], [false, .75], [false, 1], [true, 1]])
        for (const s of [0, 1, 2, 5, 6]) w.job('kobra' + open + spread + s, () => renderCobra(open, s, spread, K));
    },
    skills: [
      sk('bulu', 'Bulu Gagak', 'Bulu gagak berputar lalu melesat seperti belati.'),
      sk('aura', 'Aura Hitam', 'Api hitam menyala merambat dan menelan musuh.'),
      sk('gagak', 'Badai Gagak', 'Gerbang bayangan memuntahkan kawanan gagak.'),
      sk('kobra', 'Lidah Kobra Raja', 'Kobra raksasa bangkit, mendesis, dan menjilat musuh dengan lidah berbisa.', { final: true, ultimate: true })
    ],
    ambient(st, dt) {
      const h = st.hero, shown = h.visible && h.alpha > .5;
      if (shown) {
        /* api hitam menyala di kedua sisi badan, di luar siluet supaya terlihat */
        for (let i = st.every('apiB', 16, dt); i > 0; i--) st.spawn({ type: 'flame', x: h.x + h.dx + pick([-1, 1]) * rnd(17, 36), y: st.ground + rnd(-26, 3), vy: -rnd(24, 62), s: rnd(2.6, 5.6), color: pick(['#8e2ade', '#a33af0', '#c0206a']), inner: '#04000a', life: rnd(.5, .95), layer: 'back', em: i % 2 === 0, emColor: '#7a1cc0' });
        for (let i = st.every('apiD', 4, dt); i > 0; i--) st.spawn({ type: 'flame', x: h.x + h.dx + rnd(-26, 26), y: st.ground + rnd(0, 4), vy: -rnd(12, 28), s: rnd(1.6, 3), color: '#7a20c0', inner: '#04000a', life: rnd(.35, .65) });
      }
      if (st.every('bulu', 1.4, dt)) st.spawn({ type: 'image', img: pick(featherSprites()), x: st.homeX + rnd(-76, 96), y: rnd(10, 90), vx: rnd(-8, 8), vy: rnd(16, 30), rot: rnd(0, 6), vr: rnd(-1.3, 1.3), life: rnd(2.2, 3.6), fadeIn: .3, layer: Math.random() < .6 ? 'back' : 'front' });
      if (st.every('bloom', 4, dt)) bloomOrb(st, shown && Math.random() < .65 ? h.x + rnd(-44, 44) : rnd(0, st.W), st.ground - rnd(0, 60), pick(['#a83cf4', '#ff3a8a', '#6a2be2']), { layer: 'back' });
    }
  },
  ambaruwo: {
    name: 'Ambaruwo', tier: 'L', title: 'Roh Purnama', theme: 'hutan', color: '#8fb4ff', dark: '#050a1e', portraitPose: ['ult', 2],
    aura: { core: '#02030c', glow: '#5f7cff' }, warmAnims: ['ult', 'run'],
    warm(w) {
      w.creature('crow', 'fly', 4);
      for (const a of ['run', 'howl', 'leap', 'idle']) w.creature('wolf', a);
      w.creature('moon', 'pale'); w.creature('moon', 'blood'); w.job('howl-sil', () => howlSilhouette());
    },
    skills: [
      sk('cakar', 'Cakar Bayangan', 'Menyelinap lewat bayangan lalu mencakar tiga kali.'),
      sk('serigala', 'Panggil Serigala', 'Lolongan memanggil kawanan serigala.'),
      sk('gagak', 'Kawanan Gagak', 'Gagak berpusar mengurung musuh.'),
      sk('aura', 'Aura Kegelapan', 'Sulur bayangan melilit, mengangkat, lalu membanting.'),
      sk('purnama', 'Purnama Kegelapan', 'Bulan terbit, memerah, lalu serigala, gagak, dan cakar raksasa menyerbu.', { final: true, ultimate: true })
    ],
    extras(st) {
      const crow = (g, front) => {
        const h = st.hero;
        if (!h.visible || h.alpha < .6 || st.busy) return;
        for (let i = 0; i < 2; i++) {
          const a = st.time * 1.9 + i * Math.PI, depth = Math.sin(a);
          if ((depth >= 0) !== front) continue;
          drawRot(g, renderCreature('crow', 'fly', Math.floor(st.time * 11 + i * 2) % 4), h.x + h.dx + Math.cos(a) * 48, h.y + h.dy - 92 + i * 22 + depth * 9, 0, front ? 1 : .8, depth > 0);
        }
      };
      st.addFx({ persist: true, layer: 'back', draw: g => crow(g, false) });
      st.addFx({ persist: true, layer: 'front', draw: g => crow(g, true) });
    },
    ambient(st, dt) {
      const h = st.hero, shown = h.visible && h.alpha > .5;
      if (shown) for (let i = st.every('arwah', 6, dt); i > 0; i--) st.spawn({ type: 'disc', x: h.x + h.dx + rnd(-30, 30), y: h.y + h.dy - rnd(0, 80), s: .8, color: pick(['#c4dcff', '#8a6bff']), vx: rnd(-9, 9), vy: -rnd(12, 30), life: rnd(.8, 1.7), fadeIn: .2, glow: 4.6, glowColor: '#5a6aff', layer: Math.random() < .6 ? 'back' : 'front' });
      for (let i = st.every('kabut', 4, dt); i > 0; i--) st.spawn({ type: 'smoke', x: shown && i % 2 ? h.x + rnd(-36, 36) : rnd(0, st.W), y: st.ground + rnd(-2, 9), vx: rnd(-15, 15), vy: -rnd(1, 5), s: rnd(3, 6), grow: rnd(5, 9), color: pick(['#1e1a44', '#2c2860', '#10222c']), life: rnd(1.4, 2.6), fadeIn: .5, alpha: .75, layer: 'back' });
    }
  }
};
const HERO_ORDER = ['paroro', 'fuadgh', 'puank', 'ambasuper', 'jakawy', 'geng', 'rushd', 'ambaruwo'];

function findSkill(hero, key) {
  const H = HEROES[hero];
  if (!H) return null;
  return (key === 'final' ? H.skills.find(s => s.final) : H.skills.find(s => s.key === key)) || null;
}

/* potret kepala & bahu */
function heroPortrait(id, size = 56) {
  const img = renderSprite(id, 'idle', 0), c = mkCanvas(size, size), g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  const view = 56; /* area yang dipotong, dalam pixel sprite */
  g.drawImage(img, img.ox - view / 2, img.oy - 116, view, view, 0, 0, size, size);
  return c;
}
/* lembar sprite: tiap baris satu animasi */
const SHEET_ANIMS = {
  base: ['idle', 'run', 'attack', 'cast', 'hurt', 'win', 'fall'],
  fuadgh: ['aim', 'shoot', 'charge'], puank: ['ride', 'point'], ambasuper: ['aim', 'charge'], jakawy: ['point'], geng: ['point'],
  rushd: ['point', 'ult'], ambaruwo: ['ult'], paroro: ['point']
};
function heroSpriteSheet(id) {
  const anims = SHEET_ANIMS.base.concat(SHEET_ANIMS[id] || []);
  let x0 = 0, x1 = 0, y0 = 0, y1 = 0, cols = 1;
  for (const a of anims) for (let f = 0; f < ANIM[a].frames; f++) {
    const s = renderSprite(id, a, f, true);
    cols = Math.max(cols, ANIM[a].frames);
    for (let j = 0; j < s.h; j++) for (let i = 0; i < s.w; i++) if (s.d[j * s.w + i]) {
      x0 = Math.min(x0, i - s.ox); x1 = Math.max(x1, i - s.ox); y0 = Math.min(y0, j - s.oy); y1 = Math.max(y1, j - s.oy);
    }
  }
  const half = Math.max(-x0, x1 + 1) + 2, cw = half * 2, ch = y1 - y0 + 5, ax = half, ay = -y0 + 2;
  const c = mkCanvas(cw * cols, ch * anims.length), g = c.getContext('2d');
  anims.forEach((a, row) => {
    for (let f = 0; f < ANIM[a].frames; f++) {
      const s = renderSprite(id, a, f);
      g.drawImage(s, f * cw + ax - s.ox, row * ch + ay - s.oy);
    }
  });
  return { canvas: c, frameWidth: cw, frameHeight: ch, anchorX: ax, anchorY: ay, rows: anims.map(a => ({ name: a, frames: ANIM[a].frames, fps: ANIM[a].fps })) };
}

const PixelHeroes = {
  version: '1.1',
  HEROES, TIERS, ORDER: HERO_ORDER, ANIM,
  createStage: (canvas, opts) => new Stage(canvas, opts),
  skill: findSkill,
  sprite: (id, anim = 'idle', frame = 0) => renderSprite(id, anim, frame),
  /* gambar satu pahlawan di kanvasmu sendiri; (x, y) = posisi telapak kaki */
  draw(ctx, id, anim, time, x, y, o = {}) {
    const A = ANIM[anim] || ANIM.idle, f = Math.floor(time * A.fps);
    const img = renderSprite(id, ANIM[anim] ? anim : 'idle', A.loop ? f % A.frames : Math.min(f, A.frames - 1)), s = o.scale || 1;
    ctx.save(); ctx.imageSmoothingEnabled = false; ctx.translate(x, y); ctx.scale(o.flip ? -s : s, s); ctx.drawImage(img, -img.ox, -img.oy); ctx.restore();
  },
  portrait: heroPortrait,
  spriteSheet: heroSpriteSheet,
  audio: SFX
};
if (typeof window !== 'undefined') window.PixelHeroes = PixelHeroes;
})();

