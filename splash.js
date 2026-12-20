/* OrthoLens: logo intro. Plays every time the app opens (can be switched off in Settings → Display).
 * Tap anywhere to skip. If the video can't autoplay (e.g. iPhone Low Power Mode), the final logo frame shows briefly. */
(function () {
  var KEY_SEEN = "olIntroSeen", KEY_EVERY = "olIntroEvery", BG = "#212c37";
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* ignore */ } }

  function play(force) {
    if (document.getElementById("olIntro")) return;
    var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    var el = document.createElement("div");
    el.id = "olIntro"; el.setAttribute("role", "img"); el.setAttribute("aria-label", "OrthoLens");
    el.style.cssText = "position:fixed;inset:0;z-index:2147483000;background:" + BG + ";display:flex;align-items:center;justify-content:center;" +
      "transition:opacity .45s ease;opacity:1;cursor:pointer;-webkit-tap-highlight-color:transparent";
    // Soft edges so the video's frame blends into the background.
    var feather = "linear-gradient(to right,transparent,#000 14%,#000 86%,transparent),linear-gradient(to bottom,transparent,#000 10%,#000 92%,transparent)";
    var media = "max-width:min(88vw,520px);max-height:80vh;width:100%;height:auto;object-fit:contain;display:block;" +
      "-webkit-mask-image:" + feather + ";mask-image:" + feather + ";-webkit-mask-composite:source-in;mask-composite:intersect";
    var poster = document.createElement("img");
    poster.src = "icons/intro-end.jpg"; poster.alt = ""; poster.style.cssText = media;
    var skip = document.createElement("span");
    skip.textContent = "Tap to skip";
    skip.style.cssText = "position:absolute;bottom:calc(18px + env(safe-area-inset-bottom));left:0;right:0;text-align:center;color:rgba(255,255,255,.45);font:13px -apple-system,system-ui,sans-serif;letter-spacing:.02em";
    var done = false, timer = null;
    function close() {
      if (done) return; done = true; clearTimeout(timer);
      el.style.opacity = "0";
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 480);
    }
    el.addEventListener("click", close);
    document.addEventListener("keydown", function k(e) { if (e.key === "Escape" || e.key === "Enter" || e.key === " ") { document.removeEventListener("keydown", k); close(); } });
    if (reduce) { el.appendChild(poster); el.appendChild(skip); (document.body || document.documentElement).appendChild(el); timer = setTimeout(close, 1400); return; }
    var v = document.createElement("video");
    v.muted = true; v.defaultMuted = true; v.playsInline = true; v.autoplay = true; v.preload = "auto";
    v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); v.setAttribute("webkit-playsinline", "");
    v.poster = "icons/intro-end.jpg";
    v.src = "icons/intro.mp4"; v.style.cssText = media + ";background:" + BG;
    var fallback = function () { if (done || el.contains(poster)) return; if (v.parentNode) v.parentNode.removeChild(v); el.insertBefore(poster, skip); clearTimeout(timer); timer = setTimeout(close, 1500); };
    v.addEventListener("ended", function () { timer = setTimeout(close, 350); });
    v.addEventListener("error", fallback);
    el.appendChild(v); el.appendChild(skip);
    (document.body || document.documentElement).appendChild(el);
    var pr = v.play(); if (pr && pr.catch) pr.catch(fallback);
    // Not playing after a moment (autoplay blocked): show the logo frame instead. Hard stop after 8 s.
    setTimeout(function () { if (!done && (v.paused || v.currentTime === 0)) fallback(); }, 1500);
    setTimeout(close, 8000);
  }

  var every = get(KEY_EVERY) !== "0"; // on unless switched off
  if (every || !get(KEY_SEEN)) { set(KEY_SEEN, "1"); play(); }

  // Settings → Display: replay, and "every time" option.
  function wire() {
    var btn = document.getElementById("introPlay"), cb = document.getElementById("introEvery");
    if (btn) btn.addEventListener("click", function () { play(true); });
    if (cb) { cb.checked = get(KEY_EVERY) !== "0"; cb.addEventListener("change", function () { set(KEY_EVERY, cb.checked ? "1" : "0"); }); }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", wire); else wire();
  window.OrthoLensIntro = { play: play };
})();
