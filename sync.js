/* OrthoLens cloud sync: keeps study progress, case log, notes and favorites the same on
 * every device (Chrome extension and iPhone app) through a PRIVATE GitHub repository you own.
 * One JSON file (ortholens-sync.json) holds the data. Each sync is a three-way merge against
 * the last synced copy, so additions and deletions on either device are both kept.
 * Not synced: AI keys, the GitHub token, ebooks/PDFs (too large; add them on each device). */
(function () {
  "use strict";
  var FILE = "ortholens-sync.json";
  var LOCAL_KEYS = ["caseLog", "quiz", "mcqStats", "mcqHistory", "mcqPacks", "mcqMine", "mcqAI", "olNotes", "mcqHidden", "olDays"];
  var SYNC_RX = /^(favs|popupMode|allowSites|blockSites|note:.+|ver:.+)$/;
  // Ward patients (names, RM numbers) sync only if switched on in Ward settings.
  var wardOn = false;
  function keys() { return wardOn ? LOCAL_KEYS.concat(["olWard"]) : LOCAL_KEYS; }
  var cfg = { repo: "", token: "", auto: true, last: 0, lastErr: "" }, base = null, busy = null, timer = null, box = null;

  function J(x) { return JSON.stringify(x); }
  function same(a, b) { return J(a) === J(b); }
  function clone(x) { return x === undefined ? undefined : JSON.parse(J(x)); }

  /* ---------- snapshot of the data that syncs ---------- */
  function snapshot() {
    return new Promise(function (res) {
      chrome.storage.local.get(keys(), function (loc) {
        chrome.storage.sync.get(null, function (sy) {
          var s = { local: {}, sync: {} };
          keys().forEach(function (k) { if (loc[k] !== undefined) s.local[k] = loc[k]; });
          Object.keys(sy || {}).forEach(function (k) { if (SYNC_RX.test(k)) s.sync[k] = sy[k]; });
          res(s);
        });
      });
    });
  }

  /* ---------- three-way merge ---------- */
  // Pick between two versions both changed since the last sync: the newer one wins.
  function newer(l, r) {
    var tl = l && typeof l === "object" ? (l.t || 0) : 0, tr = r && typeof r === "object" ? (r.t || 0) : 0;
    return tr > tl ? r : l;
  }
  function mergeVal(b, l, r, pick) {
    if (same(l, r)) return l;
    if (same(l, b)) return r;
    if (same(r, b)) return l;
    return (pick || newer)(l, r, b);
  }
  // Maps: { key: value }. A key deleted on one side and untouched on the other is deleted.
  function mergeMap(b, l, r, pick) {
    b = b || {}; l = l || {}; r = r || {};
    var out = {}, keys = {};
    Object.keys(l).concat(Object.keys(r)).forEach(function (k) { keys[k] = 1; });
    Object.keys(keys).forEach(function (k) {
      var inL = k in l, inR = k in r, inB = k in b;
      if (inL && inR) out[k] = mergeVal(b[k], l[k], r[k], pick);
      else if (inL) { if (!inB || !same(l[k], b[k])) out[k] = l[k]; }
      else if (inR) { if (!inB || !same(r[k], b[k])) out[k] = r[k]; }
    });
    return out;
  }
  // Lists: items keyed by keyFn; local order first, then items only the other device has.
  function mergeList(b, l, r, keyFn) {
    var toMap = function (a) { var m = {}; (a || []).forEach(function (x) { m[keyFn(x)] = x; }); return m; };
    var m = mergeMap(toMap(b), toMap(l), toMap(r)), out = [], seen = {};
    (l || []).concat(r || []).forEach(function (x) { var k = keyFn(x); if (k in m && !seen[k]) { seen[k] = 1; out.push(m[k]); } });
    return out;
  }
  // Day counts: answers made on both devices on the same day are added together.
  function mergeDays(b, l, r) {
    return mergeMap(b, l, r, function (lv, rv, bv) {
      bv = bv || { n: 0, c: 0 };
      return { n: lv.n + rv.n - bv.n, c: lv.c + rv.c - bv.c };
    });
  }
  var byId = function (x) { return x && x.id != null ? String(x.id) : J(x); };
  var byT = function (x) { return x && x.t ? String(x.t) : J(x); };
  var bySelf = function (x) { return String(x); };
  function merge(B, L, R) {
    B = B || { local: {}, sync: {} }; R = R || { local: {}, sync: {} };
    var bl = B.local || {}, ll = L.local || {}, rl = R.local || {}, out = { local: {}, sync: {} };
    var lists = { caseLog: byId, olNotes: byId, mcqMine: byId, mcqAI: byId, mcqHistory: byT };
    var maps = { mcqStats: 1, quiz: 1, mcqHidden: 1, mcqPacks: 1, olWard: 1 };
    keys().forEach(function (k) {
      var v;
      if (lists[k]) v = mergeList(bl[k], ll[k], rl[k], lists[k]);
      else if (k === "olDays") v = mergeDays(bl[k], ll[k], rl[k]);
      else if (maps[k]) v = mergeMap(bl[k], ll[k], rl[k]);
      if (k === "mcqHistory" && v) v = v.sort(function (a, b) { return (a.t || 0) - (b.t || 0); }).slice(-50);
      if (v !== undefined && (Array.isArray(v) ? v.length || ll[k] || rl[k] : Object.keys(v).length || ll[k] || rl[k])) out.local[k] = v;
    });
    var bs = B.sync || {}, ls = L.sync || {}, rs = R.sync || {};
    var s = mergeMap(bs, ls, rs);
    if ("favs" in ls || "favs" in rs) s.favs = mergeList(bs.favs, ls.favs, rs.favs, bySelf);
    out.sync = s;
    return out;
  }

  /* ---------- GitHub contents API ---------- */
  function api(path, opt) {
    opt = opt || {};
    var h = { Authorization: "Bearer " + cfg.token, "X-GitHub-Api-Version": "2022-11-28", Accept: opt.accept || "application/vnd.github+json" };
    if (opt.body) h["Content-Type"] = "application/json";
    return fetch("https://api.github.com/repos/" + cfg.repo + path, { method: opt.method || "GET", headers: h, body: opt.body, cache: "no-store" });
  }
  function errFor(r, what) {
    return r.text().then(function (t) {
      var m = ""; try { m = JSON.parse(t).message || ""; } catch (e) { m = t.slice(0, 120); }
      var hint = r.status === 401 ? "the token is wrong or expired" :
        r.status === 403 ? "the token can't write to this repository (give it Contents: Read and write)" :
        r.status === 404 ? "repository not found, or the token can't see it" : m;
      var e = new Error(what + ": " + hint); e.status = r.status; throw e;
    });
  }
  function b64encode(str) {
    var bytes = new TextEncoder().encode(str), bin = "";
    for (var i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  }
  function b64decode(b64) {
    var bin = atob(b64.replace(/\s/g, "")), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }
  function pull() {
    return api("/contents/" + FILE).then(function (r) {
      if (r.status === 404) return api("").then(function (r2) {
        if (!r2.ok) return errFor(r2, "Can't open the repository");
        return r2.json().then(function (info) {
          if (!info.private) throw new Error("This repository is public. Use a private repository so your case log stays private.");
          return { sha: null, data: null };
        });
      });
      if (!r.ok) return errFor(r, "Can't read the sync file");
      return r.json().then(function (meta) {
        if (meta.content && meta.encoding === "base64") return { sha: meta.sha, data: JSON.parse(b64decode(meta.content)) };
        return api("/contents/" + FILE, { accept: "application/vnd.github.raw+json" }).then(function (raw) {
          if (!raw.ok) return errFor(raw, "Can't read the sync file");
          return raw.json().then(function (d) { return { sha: meta.sha, data: d }; });
        });
      });
    });
  }
  function push(data, sha) {
    var body = { message: "OrthoLens sync " + new Date().toISOString(), content: b64encode(J(data)) };
    if (sha) body.sha = sha;
    return api("/contents/" + FILE, { method: "PUT", body: J(body) }).then(function (r) {
      if (r.status === 409 || r.status === 422) { var e = new Error("conflict"); e.conflict = true; throw e; }
      if (!r.ok) return errFor(r, "Can't save the sync file");
    });
  }

  /* ---------- apply merged data on this device ---------- */
  function apply(merged, local) {
    var setL = {}, delL = [], setS = {}, delS = [];
    keys().forEach(function (k) {
      if (k in merged.local) { if (!same(merged.local[k], local.local[k])) setL[k] = merged.local[k]; }
      else if (k in local.local) delL.push(k);
    });
    Object.keys(merged.sync).forEach(function (k) { if (!same(merged.sync[k], local.sync[k])) setS[k] = merged.sync[k]; });
    Object.keys(local.sync).forEach(function (k) { if (!(k in merged.sync)) delS.push(k); });
    var changed = Object.keys(setL).length + delL.length + Object.keys(setS).length + delS.length;
    if (!changed) return Promise.resolve(0);
    var p = function (fn, arg) { return new Promise(function (res) { fn(arg, function () { res(); }); }); };
    return Promise.all([
      Object.keys(setL).length ? p(chrome.storage.local.set.bind(chrome.storage.local), setL) : 0,
      delL.length ? p(chrome.storage.local.remove.bind(chrome.storage.local), delL) : 0,
      Object.keys(setS).length ? p(chrome.storage.sync.set.bind(chrome.storage.sync), setS) : 0,
      delS.length ? p(chrome.storage.sync.remove.bind(chrome.storage.sync), delS) : 0
    ]).then(function () {
      if (window.OrthoLensMCQ && OrthoLensMCQ.reload) OrthoLensMCQ.reload();
      if (window.OrthoLensReloadData) window.OrthoLensReloadData();
      window.dispatchEvent(new Event("ortholens-synced"));
      return changed;
    });
  }

  /* ---------- sync ---------- */
  function syncNow(why) {
    if (!cfg.repo || !cfg.token) return Promise.reject(new Error("Cloud sync isn't set up"));
    if (busy) return busy;
    setStatus("Syncing…");
    var tries = 0;
    var once = function () {
      return Promise.all([pull(), snapshot()]).then(function (a) {
        var remote = a[0], local = a[1];
        var merged = merge(base, local, remote.data);
        var needPush = !remote.data || !same(merged, remote.data);
        return (needPush ? push(merged, remote.sha) : Promise.resolve()).then(function () {
          return apply(merged, local).then(function (changed) {
            base = merged;
            cfg.last = Date.now(); cfg.lastErr = "";
            chrome.storage.local.set({ olCloudBase: merged, olCloud: cfg });
            return { changed: changed, pushed: needPush };
          });
        });
      }).catch(function (e) {
        if (e.conflict && ++tries < 4) return once();
        throw e;
      });
    };
    busy = once().then(function (r) {
      busy = null; setStatus(); return r;
    }, function (e) {
      busy = null; cfg.lastErr = e.message; chrome.storage.local.set({ olCloud: cfg }); setStatus(); throw e;
    });
    return busy;
  }
  // force: also fetch the other device's changes (on open / return to the app).
  // Otherwise only sync when this device has something new.
  function schedule(ms, force) {
    if (!cfg.auto || !cfg.repo || !cfg.token) return;
    clearTimeout(timer);
    var f = force || schedule.force; schedule.force = f;
    timer = setTimeout(function () {
      schedule.force = false;
      snapshot().then(function (s) { if (f || !base || !same(s, base)) syncNow("auto").catch(function () {}); });
    }, ms);
  }

  /* ---------- Settings UI ---------- */
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function ago(t) {
    if (!t) return "never";
    var s = Math.round((Date.now() - t) / 1000);
    return s < 60 ? "just now" : s < 3600 ? Math.round(s / 60) + " min ago" : s < 86400 ? Math.round(s / 3600) + " h ago" : new Date(t).toLocaleDateString();
  }
  function setStatus(msg) {
    var el = box && box.querySelector("#cloudStatus");
    if (!el) return;
    if (msg) { el.textContent = msg; el.className = "muted"; return; }
    el.textContent = cfg.lastErr ? "⚠ " + cfg.lastErr : (cfg.repo && cfg.token ? "✓ Last synced " + ago(cfg.last) : "Not set up");
    el.className = cfg.lastErr ? "cloudbad" : "muted";
  }
  function render() {
    if (!box) return;
    var on = !!(cfg.repo && cfg.token);
    box.innerHTML =
      '<p class="muted">Keeps your answers, mistakes deck, flashcards, case log, notes and favorites the same on your laptop and iPhone, through a <b>private</b> GitHub repository that only you can see. Ebooks and AI keys stay on each device.</p>' +
      '<label class="stack">Private repository (owner/name)<input id="cloudRepo" type="text" placeholder="yourname/ortholens-data" value="' + esc(cfg.repo) + '" spellcheck="false" autocapitalize="off"></label>' +
      '<label class="stack">GitHub token<input id="cloudToken" type="password" placeholder="github_pat_…" value="' + esc(cfg.token) + '" spellcheck="false" autocapitalize="off"></label>' +
      '<details class="tiny"><summary>How to get a token (2 minutes)</summary><ol>' +
      '<li>On GitHub, create a <b>private</b> repository, e.g. <code>ortholens-data</code>.</li>' +
      '<li>Go to Settings → Developer settings → Personal access tokens → <b>Fine-grained tokens</b> → Generate new token.</li>' +
      '<li>Repository access: <b>Only select repositories</b> → pick <code>ortholens-data</code>.</li>' +
      '<li>Permissions → Repository permissions → <b>Contents: Read and write</b>. Set the expiry you like (e.g. 1 year).</li>' +
      '<li>Copy the token, paste it here on each device. It stays on the device and is never synced or put in backups.</li></ol></details>' +
      '<label class="opt"><input type="checkbox" id="cloudAuto"' + (cfg.auto ? " checked" : "") + '> Sync automatically (when OrthoLens opens and shortly after changes)</label>' +
      '<div class="row"><button id="cloudSave" class="primary">' + (on ? "Save" : "Connect") + '</button>' +
      (on ? '<button id="cloudNow">☁️ Sync now</button><button id="cloudOff" class="danger">Disconnect</button>' : '') + '</div>' +
      '<p id="cloudStatus" class="muted"></p>';
    setStatus();
  }
  function toast(m) { var t = document.getElementById("toast"); if (!t) return; t.textContent = m; t.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(function () { t.classList.remove("on"); }, 2600); }
  function report(r) {
    toast(r.changed ? "Synced: updated from your other device" : r.pushed ? "Synced: uploaded" : "Synced: already up to date");
  }
  function onClick(e) {
    var t = e.target;
    if (t.id === "cloudSave") {
      var repo = box.querySelector("#cloudRepo").value.trim().replace(/^https?:\/\/github\.com\//, "").replace(/\.git$/, "").replace(/\/+$/, "");
      var token = box.querySelector("#cloudToken").value.trim();
      if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) return setStatusErr("Enter the repository as owner/name");
      if (!token) return setStatusErr("Paste your GitHub token");
      // GitHub's API allows requests from browsers and extensions (CORS), so no permission prompt is needed.
      Promise.resolve().then(function () {
        cfg.repo = repo; cfg.token = token; cfg.auto = box.querySelector("#cloudAuto").checked; cfg.lastErr = "";
        if (cfg.repo !== repo) { base = null; chrome.storage.local.remove("olCloudBase"); }
        chrome.storage.local.set({ olCloud: cfg }, function () {
          render();
          syncNow("connect").then(report, function (err) { toast("Sync failed: " + err.message); });
        });
      });
    }
    if (t.id === "cloudNow") { t.disabled = true; syncNow("button").then(report, function (err) { toast("Sync failed: " + err.message); }).then(function () { t.disabled = false; }); }
    if (t.id === "cloudOff") {
      if (!confirm("Stop syncing on this device? Your data stays here and in the repository.")) return;
      cfg = { repo: "", token: "", auto: true, last: 0, lastErr: "" }; base = null;
      chrome.storage.local.remove(["olCloud", "olCloudBase"]); render();
    }
  }
  function setStatusErr(m) { var el = box.querySelector("#cloudStatus"); el.textContent = "⚠ " + m; el.className = "cloudbad"; }

  function init() {
    box = document.getElementById("cloudBox");
    if (box) {
      box.addEventListener("click", onClick);
      box.addEventListener("change", function (e) { if (e.target.id === "cloudAuto" && cfg.repo) { cfg.auto = e.target.checked; chrome.storage.local.set({ olCloud: cfg }); } });
    }
    chrome.storage.local.get({ olCloud: null, olCloudBase: null, olWardMeta: null }, function (d) {
      wardOn = !!(d.olWardMeta && d.olWardMeta.sync);
      if (d.olCloud) cfg = Object.assign(cfg, d.olCloud);
      base = d.olCloudBase;
      render();
      schedule(1500, true);
      setInterval(function () { if (box) setStatus(); }, 60000);
    });
    chrome.storage.onChanged.addListener(function (ch, area) {
      var keys = Object.keys(ch);
      if (ch.olWardMeta) wardOn = !!(ch.olWardMeta.newValue && ch.olWardMeta.newValue.sync);
      if (keys.some(function (k) { return area === "local" ? keysNow().indexOf(k) !== -1 : SYNC_RX.test(k); })) schedule(15000);
    });
    // Phone: sync when the app goes to the background; laptop: when the panel is hidden.
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "hidden") schedule(0);
      else schedule(1000, true);
    });
  }

  function keysNow() { return keys(); }
  window.OrthoLensSync = { setWard: function (on) { wardOn = !!on; schedule(500, true); }, syncNow: syncNow, merge: merge, _cfg: function () { return cfg; } };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
