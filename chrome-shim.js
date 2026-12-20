/* OrthoLens phone build: stands in for the Chrome extension APIs so the same
 * code runs as a home-screen web app in Safari (iPhone) or any browser.
 * chrome.storage.local and .sync are kept in IndexedDB (no 5 MB localStorage cap).
 * Loaded before every other script; does nothing inside the real extension. */
(function () {
  "use strict";
  if (window.chrome && window.chrome.storage && window.chrome.runtime && window.chrome.runtime.id) return;
  var C = window.chrome || (window.chrome = {});
  document.documentElement.classList.add("phone");
  window.OrthoLensPhone = true;

  var DB = "ortholens-app", cache = { local: {}, sync: {} }, listeners = [];
  function openDb() {
    return new Promise(function (res, rej) {
      var r = indexedDB.open(DB, 1);
      r.onupgradeneeded = function () { r.result.createObjectStore("local"); r.result.createObjectStore("sync"); };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { rej(r.error); };
    });
  }
  var dbp = openDb();
  function loadArea(db, area) {
    return new Promise(function (res) {
      var st = db.transaction(area).objectStore(area), out = {};
      var cur = st.openCursor();
      cur.onsuccess = function () { var c = cur.result; if (c) { out[c.key] = c.value; c.continue(); } else res(out); };
      cur.onerror = function () { res(out); };
    });
  }
  var ready = dbp.then(function (db) {
    return Promise.all([loadArea(db, "local"), loadArea(db, "sync")]).then(function (a) { cache.local = a[0]; cache.sync = a[1]; });
  }).catch(function (e) { console.warn("OrthoLens storage unavailable", e); });
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});

  function clone(v) { return v === undefined ? undefined : JSON.parse(JSON.stringify(v)); }
  function write(area, puts, dels) {
    return dbp.then(function (db) {
      return new Promise(function (res, rej) {
        var tx = db.transaction(area, "readwrite"), st = tx.objectStore(area);
        Object.keys(puts).forEach(function (k) { st.put(puts[k], k); });
        dels.forEach(function (k) { st.delete(k); });
        tx.oncomplete = function () { res(); };
        tx.onerror = function () { rej(tx.error); };
      });
    });
  }
  function fire(changes, area) {
    if (!Object.keys(changes).length) return;
    listeners.slice().forEach(function (fn) { try { fn(changes, area); } catch (e) { console.error(e); } });
  }
  function done(cb, val) {
    return Promise.resolve(val).then(function (v) { if (typeof cb === "function") cb(v); return v; });
  }
  function makeArea(area) {
    return {
      get: function (keys, cb) {
        if (typeof keys === "function") { cb = keys; keys = null; }
        return done(cb, ready.then(function () {
          var src = cache[area], out = {};
          if (keys == null) Object.keys(src).forEach(function (k) { out[k] = clone(src[k]); });
          else if (typeof keys === "string") { if (keys in src) out[keys] = clone(src[keys]); }
          else if (Array.isArray(keys)) keys.forEach(function (k) { if (k in src) out[k] = clone(src[k]); });
          else Object.keys(keys).forEach(function (k) { out[k] = k in src ? clone(src[k]) : keys[k]; });
          return out;
        }));
      },
      set: function (items, cb) {
        return done(cb, ready.then(function () {
          var changes = {}, puts = {};
          Object.keys(items || {}).forEach(function (k) {
            var v = clone(items[k]); if (v === undefined) return;
            changes[k] = { oldValue: cache[area][k], newValue: clone(v) };
            cache[area][k] = v; puts[k] = v;
          });
          var p = write(area, puts, []).catch(function (e) { C.runtime.lastError = { message: String(e && e.message || e) }; });
          fire(changes, area);
          return p.then(function () { setTimeout(function () { C.runtime.lastError = undefined; }, 0); });
        }).then(function () {}));
      },
      remove: function (keys, cb) {
        keys = typeof keys === "string" ? [keys] : keys || [];
        return done(cb, ready.then(function () {
          var changes = {};
          keys.forEach(function (k) { if (k in cache[area]) { changes[k] = { oldValue: cache[area][k] }; delete cache[area][k]; } });
          fire(changes, area);
          return write(area, {}, keys);
        }).then(function () {}));
      },
      clear: function (cb) { return this.remove(Object.keys(cache[area]), cb); }
    };
  }
  C.storage = { local: makeArea("local"), sync: makeArea("sync"), onChanged: { addListener: function (fn) { listeners.push(fn); }, removeListener: function (fn) { listeners = listeners.filter(function (x) { return x !== fn; }); } } };

  var version = "";
  C.runtime = C.runtime || {};
  C.runtime.lastError = undefined;
  C.runtime.getURL = function (p) { return new URL(p, location.href).href; };
  C.runtime.getManifest = function () { return { version: window.ORTHOLENS_VERSION || version, name: "OrthoLens" }; };
  C.runtime.sendMessage = function (m, cb) { if (typeof cb === "function") setTimeout(cb, 0); };
  C.runtime.onMessage = { addListener: function () {} };
  // There is no "current web page" in the phone app.
  C.tabs = {
    query: function (q, cb) { setTimeout(function () { cb([]); }, 0); },
    sendMessage: function (id, m, cb) { if (typeof cb === "function") setTimeout(cb, 0); },
    create: function (o) { window.open(o.url, "_blank"); }
  };
  // A web page needs no permission prompt to call an API that allows browsers (CORS).
  C.permissions = { request: function (o, cb) { if (cb) setTimeout(function () { cb(true); }, 0); return Promise.resolve(true); }, contains: function (o, cb) { if (cb) setTimeout(function () { cb(true); }, 0); return Promise.resolve(true); } };

  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    window.addEventListener("load", function () { navigator.serviceWorker.register("sw.js").catch(function () {}); });
  }
})();
