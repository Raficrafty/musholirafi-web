/* Halaman belajar-pencahayaan.html: pembuka kode akses dan uji coba gratis berbatas waktu.
   Materi tersimpan terenkripsi di assets/data/pencahayaan.enc.json dan hanya terbuka dengan kode.
   Batas uji coba memakai jam perangkat pengunjung, jadi hanya penutup lunak. Penutup keras: setelah
   uji coba selesai, ganti pencahayaan.enc.json dengan versi tanpa kunci uji coba (setelah-uji-coba.zip). */
(function () {
  "use strict";
  var TRIAL = { from: "2026-12-04T08:00:00+07:00", to: "2026-12-04T18:00:00+07:00", code: "UJICOBA2026", start: "08.00", end: "18.00" };
  var $ = function (s) { return document.querySelector(s); };
  var form = $("#pc-form"), input = $("#pc-code"), go = $("#pc-go"), msg = $("#pc-msg"), box = $("#pc-lockbox"),
      stage = $("#pc-stage"), banner = $("#pc-trial"), bText = $("#pc-trial-text"), bGo = $("#pc-trial-go"),
      blob = null, frame = null, viaTrial = false;
  if (!form) return;
  var t0 = Date.parse(TRIAL.from), t1 = Date.parse(TRIAL.to);
  var phase = function () { var n = Date.now(); return n < t0 ? "before" : n < t1 ? "live" : "over"; };
  var say = function (t, c) { msg.textContent = t; msg.className = "eng-msg" + (c ? " " + c : ""); };
  var b64 = function (s) { var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
  var norm = function (s) { return String(s || "").normalize("NFKC").toUpperCase().replace(/[^A-Z0-9]/g, ""); };

  var wn = window.SITE && window.SITE.contact && window.SITE.contact.whatsapp;
  if (wn) {
    var wa = document.createElement("a");
    wa.className = "btn soft small"; wa.target = "_blank"; wa.rel = "noopener"; wa.style.marginTop = "12px";
    wa.href = "https://wa.me/" + wn + "?text=" + encodeURIComponent("Halo Rafi, aku mau minta kode akses materi Belajar Perhitungan Pencahayaan.");
    wa.textContent = "Minta kode lewat WhatsApp";
    box.appendChild(wa);
  }

  /* Tema: materi di dalam iframe mengikuti tombol tema website. */
  var siteTheme = function () {
    var t = document.documentElement.getAttribute("data-theme");
    if (t === "dark" || t === "light") return t;
    return window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  };
  var pushTheme = function () { if (frame && frame.contentWindow) frame.contentWindow.postMessage({ mrTheme: siteTheme() }, "*"); };
  var withTheme = function (html) {
    var js = '<script>(function(){var r=document.documentElement;r.setAttribute("data-theme","' + siteTheme() + '");' +
      'addEventListener("message",function(e){var t=e.data&&e.data.mrTheme;if(e.source===parent&&(t==="dark"||t==="light"))r.setAttribute("data-theme",t);});})();<\/script>';
    var re = /<head(\s[^>]*)?>/i;
    return re.test(html) ? html.replace(re, function (m) { return m + js; }) : html;
  };
  if (window.MutationObserver) new MutationObserver(pushTheme).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  if (window.matchMedia) {
    var mq = matchMedia("(prefers-color-scheme: dark)");
    if (mq.addEventListener) mq.addEventListener("change", pushTheme); else if (mq.addListener) mq.addListener(pushTheme);
  }

  async function unlock(code) {
    if (!window.crypto || !window.crypto.subtle) throw new Error("nocrypto");
    if (!blob) {
      var r;
      try { r = await fetch("assets/data/pencahayaan.enc.json", { cache: "no-store" }); } catch (e) { throw new Error("fetch"); }
      if (!r.ok) throw new Error("fetch");
      blob = await r.json();
    }
    var km = await crypto.subtle.importKey("raw", new TextEncoder().encode(norm(code)), "PBKDF2", false, ["deriveKey"]);
    for (var j = 0; j < blob.w.length; j++) {
      var w = blob.w[j], raw;
      try {
        var key = await crypto.subtle.deriveKey({ name: "PBKDF2", salt: b64(w.s), iterations: blob.i, hash: "SHA-256" }, km, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
        raw = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64(w.n) }, key, b64(w.c));
      } catch (e) { continue; }
      var ck = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["decrypt"]);
      return new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64(blob.n) }, ck, b64(blob.c)));
    }
    throw new Error("code");
  }

  function refresh() {
    var p = phase(), live = p === "live", t;
    banner.hidden = !stage.hidden;
    if (live) {
      var ms = t1 - Date.now(), h = Math.floor(ms / 36e5), m = Math.ceil(ms % 36e5 / 6e4);
      if (m === 60) { h++; m = 0; }
      t = "Uji coba gratis sedang berjalan sampai pukul " + TRIAL.end + " WIB. Sisa waktu " + (h ? h + " jam " : "") + m + " menit.";
    } else {
      t = p === "before" ? "Uji coba gratis dibuka pukul " + TRIAL.start + " WIB." : "Uji coba gratis sudah selesai. Sekarang materi dibuka dengan kode akses.";
    }
    bText.textContent = t;
    bGo.style.display = live ? "" : "none";
  }

  function closeStage(note) {
    frame = null; viaTrial = false; stage.hidden = true; stage.innerHTML = "";
    box.hidden = false; input.value = ""; say(note || "", note ? "err" : ""); refresh();
    box.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function show(html, isTrial) {
    stage.innerHTML = '<div class="eng-stage-bar"><b>Materi belajar</b><button type="button" class="btn soft small" id="pc-close">Tutup materi</button></div>';
    var f = document.createElement("iframe");
    f.className = "eng-frame";
    f.title = "Materi belajar perhitungan pencahayaan";
    f.setAttribute("sandbox", "allow-scripts allow-popups allow-popups-to-escape-sandbox");
    f.srcdoc = withTheme(html);
    frame = f; viaTrial = !!isTrial;
    f.addEventListener("load", pushTheme);
    stage.appendChild(f);
    box.hidden = true; banner.hidden = true; stage.hidden = false;
    $("#pc-close").addEventListener("click", function () { closeStage(); });
    stage.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function openWith(code, isTrial) {
    go.disabled = true; bGo.disabled = true; go.textContent = "Membuka..."; say("");
    try { show(await unlock(code), isTrial); }
    catch (err) {
      var m = String(err && err.message);
      say(m === "nocrypto" ? "Browser ini belum mendukung pembuka kode. Coba Chrome atau Safari versi terbaru."
        : m === "fetch" ? "Materi belum bisa dimuat. Cek koneksi internetmu lalu coba lagi."
        : "Kode belum cocok. Cek lagi huruf dan angkanya, atau minta ke WhatsApp.", "err");
    }
    go.disabled = false; bGo.disabled = false; go.textContent = "Buka materi";
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var c = norm(input.value), isT = c === norm(TRIAL.code);
    if (!c) { say("Isi kodenya dulu.", "err"); input.focus(); return; }
    if (isT && phase() !== "live") { say("Kode uji coba hanya berlaku saat uji coba gratis berjalan.", "err"); return; }
    openWith(input.value, isT);
  });
  bGo.addEventListener("click", function () { if (phase() === "live") openWith(TRIAL.code, true); else refresh(); });
  refresh();
  setInterval(function () {
    refresh();
    if (viaTrial && phase() !== "live") closeStage("Waktu uji coba gratis sudah habis. Masukkan kode akses untuk lanjut.");
  }, 30000);
})();
