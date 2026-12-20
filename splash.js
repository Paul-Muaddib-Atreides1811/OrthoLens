/* OrthoLens: logo intro. Plays every time the app opens (can be switched off in Settings → Display).
 * Tap anywhere to skip. If the video can't autoplay (e.g. iPhone Low Power Mode), the final logo frame shows briefly.
 * Smoothness: navy covers the page at once (no white flash), the video is loaded in full before it starts
 * (and kept in Cache Storage on the phone, so later opens are instant and offline), it fades in on its first
 * real frame, and fades/zooms gently into the app at the end. */
(function () {
  var KEY_SEEN = "olIntroSeen", KEY_EVERY = "olIntroEvery", BG = "#212c37";
  var SRC = "icons/intro.mp4", CACHE = "ol-intro-v2", EASE = "cubic-bezier(.4,0,.2,1)";
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* ignore */ } }

  // Whole file as a blob URL: no mid-play buffering stalls. Phone (http/https): Cache Storage for instant, offline repeats.
  function load() {
    var web = /^https?:$/.test(location.protocol) && window.caches;
    var url = new URL(SRC, location.href).href;
    var asBlob = function (res) { if (!res || !res.ok) throw new Error("intro " + (res && res.status)); return res.blob(); };
    if (!web) return fetch(url).then(asBlob);
    return caches.open(CACHE).then(function (c) {
      return c.match(url).then(function (hit) {
        if (hit) return hit.blob();
        return fetch(url, { cache: "no-cache" }).then(function (res) {
          if (res && res.ok) { c.put(url, res.clone()).catch(function () {}); }
          return asBlob(res);
        });
      });
    }).then(function (b) {
      caches.keys().then(function (ks) { ks.forEach(function (k) { if (/^ol-intro-/.test(k) && k !== CACHE) caches.delete(k); }); }).catch(function () {});
      return b;
    });
  }

  function play() {
    if (document.getElementById("olIntro")) return;
    var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    var root = document.documentElement, oldBg = root.style.background;
    // Navy page + browser bar while the intro shows, so nothing white flashes around it.
    root.style.background = BG;
    var metas = [].slice.call(document.querySelectorAll('meta[name="theme-color"]')), oldTheme = metas.map(function (m) { return m.content; });
    metas.forEach(function (m) { m.content = BG; });

    var el = document.createElement("div");
    el.id = "olIntro"; el.setAttribute("role", "img"); el.setAttribute("aria-label", "OrthoLens");
    el.style.cssText = "position:fixed;inset:0;z-index:2147483000;background:" + BG + ";display:flex;align-items:center;justify-content:center;" +
      "transition:opacity .6s " + EASE + ";opacity:1;cursor:pointer;-webkit-tap-highlight-color:transparent;overflow:hidden";
    var media = "max-width:min(88vw,520px);max-height:80vh;width:100%;height:auto;object-fit:contain;display:block;" +
      "opacity:0;transform:scale(.97);transition:opacity .5s ease-out,transform .9s " + EASE + ";will-change:opacity,transform;background:" + BG;
    var show = function (n) { requestAnimationFrame(function () { n.style.opacity = "1"; n.style.transform = "scale(1)"; }); };
    var poster = document.createElement("img");
    poster.alt = ""; poster.style.cssText = media;
    poster.onload = function () { show(poster); };
    var skip = document.createElement("span");
    skip.textContent = "Tap to skip";
    skip.style.cssText = "position:absolute;bottom:calc(18px + env(safe-area-inset-bottom));left:0;right:0;text-align:center;color:#fff;opacity:0;" +
      "transition:opacity .8s ease;font:13px -apple-system,system-ui,sans-serif;letter-spacing:.02em;pointer-events:none";
    var done = false, timers = [], blobUrl = null, v = null;
    var later = function (fn, ms) { timers.push(setTimeout(fn, ms)); };
    function close() {
      if (done) return; done = true; timers.forEach(clearTimeout);
      el.style.opacity = "0";
      var m = v && v.parentNode ? v : poster;
      m.style.transition = "transform .6s " + EASE; m.style.transform = "scale(1.04)";
      setTimeout(function () {
        if (el.parentNode) el.parentNode.removeChild(el);
        if (v) { try { v.pause(); v.removeAttribute("src"); v.load(); } catch (e) { /* ignore */ } }
        if (blobUrl) URL.revokeObjectURL(blobUrl);
        root.style.background = oldBg;
        metas.forEach(function (mt, i) { mt.content = oldTheme[i]; });
      }, 640);
    }
    el.addEventListener("click", close);
    document.addEventListener("keydown", function k(e) { if (e.key === "Escape" || e.key === "Enter" || e.key === " ") { document.removeEventListener("keydown", k); close(); } });
    el.appendChild(skip);
    (document.body || root).appendChild(el);
    later(function () { skip.style.opacity = ".45"; }, 1200);

    function still(ms) { // logo frame instead of the animation
      if (done || el.contains(poster)) return;
      if (v && v.parentNode) v.parentNode.removeChild(v);
      el.insertBefore(poster, skip); poster.src = "icons/intro-end.jpg";
      timers.forEach(clearTimeout); timers = [];
      later(function () { skip.style.opacity = ".45"; }, 600);
      later(close, ms);
    }
    if (reduce) { still(1400); return; }

    v = document.createElement("video");
    v.muted = true; v.defaultMuted = true; v.playsInline = true; v.preload = "auto";
    v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); v.setAttribute("webkit-playsinline", "");
    v.style.cssText = media;
    var started = false;
    v.addEventListener("playing", function () { if (started) return; started = true; show(v); });
    v.addEventListener("ended", function () { later(close, 150); });
    v.addEventListener("error", function () { still(1500); });
    el.insertBefore(v, skip);

    var go = function (src) {
      if (done) return;
      v.src = src;
      var pr = v.play(); if (pr && pr.catch) pr.catch(function () { still(1500); });
      // Not playing after a moment (autoplay blocked): show the logo frame instead.
      later(function () { if (!started) still(1500); }, 1500);
    };
    // Load in full first; if that takes too long (first open on a slow network), show the logo frame.
    var waited = setTimeout(function () { if (!blobUrl && !started) { go = function () {}; still(1600); } }, 2500);
    timers.push(waited);
    load().then(function (b) { blobUrl = URL.createObjectURL(b); go(blobUrl); }, function () { go(SRC); });
    later(close, 9000); // hard stop
  }

  var every = get(KEY_EVERY) !== "0"; // on unless switched off
  if (every || !get(KEY_SEEN)) { set(KEY_SEEN, "1"); play(); }

  // Settings → Display: replay, and "every time" option.
  function wire() {
    var btn = document.getElementById("introPlay"), cb = document.getElementById("introEvery");
    if (btn) btn.addEventListener("click", function () { play(); });
    if (cb) { cb.checked = get(KEY_EVERY) !== "0"; cb.addEventListener("change", function () { set(KEY_EVERY, cb.checked ? "1" : "0"); }); }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", wire); else wire();
  window.OrthoLensIntro = { play: play };
})();
