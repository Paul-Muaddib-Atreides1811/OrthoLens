/* OrthoLens: "My ebooks" in Settings. Drop several PDFs at once; they are
 * imported one after another. Dropping a book that is already in the library
 * just enables figures for it (if needed) instead of adding it twice. */
(function () {
  var box = document.getElementById("libBox");
  if (!box) return;
  var queue = [], running = false, books = [];

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function E() { return window.OrthoLensEbook; }
  function changed() { window.dispatchEvent(new Event("ortholens-books-changed")); }
  function mb(n) { return n > 1e9 ? (n / 1e9).toFixed(1) + " GB" : Math.round(n / 1e6) + " MB"; }

  // Save the page open beside the panel (AO Surgery Reference, Orthobullets…) as a source.
  function addCurrentPage() {
    return new Promise(function (resolve) {
      chrome.tabs.query({ active: true, lastFocusedWindow: true }, function (tabs) {
        var tab = tabs && tabs[0];
        if (!tab || !/^https?:/.test(tab.url || "https:")) return resolve({ err: "Open the web page you want to save first (it can't be a Chrome or PDF page)." });
        chrome.tabs.sendMessage(tab.id, { type: "pageText" }, function (info) {
          void chrome.runtime.lastError;
          if (!info) return resolve({ err: "Couldn't read that page. Reload the page (so OrthoLens can see it) and try again." });
          E().addWebPage(info).then(function (r) { changed(); refresh(); resolve(r); }, function (e) { resolve({ err: e.message }); });
        });
      });
    }).then(function (r) {
      var t = document.getElementById("toast");
      if (t) { t.textContent = r.err ? r.err : (r.replaced ? "Updated " : "Saved ") + r.book.label + " to your library"; t.classList.add("on"); setTimeout(function () { t.classList.remove("on"); }, 2600); }
      return r;
    });
  }

  function render() {
    var q = queue.filter(function (j) { return j.state !== "gone"; });
    box.innerHTML =
      '<label id="libDrop" class="libdrop" tabindex="0">' +
      '<input type="file" id="libFiles" accept=".pdf,application/pdf" multiple hidden>' +
      (window.OrthoLensPhone ? '<b>📥 Tap to add PDFs</b><span>From Files or iCloud Drive. You can pick several at once (Apley, Salter…)</span></label>'
        : '<b>📥 Drop PDFs here</b><span>or click to choose. You can pick several at once (Rockwood, Apley, Salter…)</span></label>') +
      '<button id="libPage" class="libpage ext-only">🌐 Save the web page I\'m viewing (AO Surgery Reference, Orthobullets…)</button>' +
      (q.length ? '<ul class="libq">' + q.map(function (j) {
        var pct = j.total ? Math.round(100 * j.done / j.total) : 0;
        return '<li class="' + j.state + '"><div class="libn">' + esc(j.file.name) + ' <small>' + mb(j.file.size) + '</small></div>' +
          '<div class="libs">' + (j.state === "wait" ? "Waiting…" : j.state === "run" ? (j.total ? "Reading page " + j.done + " of " + j.total : "Opening…") :
            j.state === "ok" ? "✓ " + esc(j.msg) : "✗ " + esc(j.msg)) + '</div>' +
          (j.state === "run" ? '<div class="libbar"><i style="width:' + pct + '%"></i></div>' : '') + '</li>';
      }).join("") + '</ul>' : '') +
      (books.length ? '<ul class="liblist">' + books.map(function (b) {
        return '<li><div><b>' + esc(b.label) + '</b> <small class="muted">' + (b.web ? '🌐 web page · saved ' + new Date(b.added).toLocaleDateString() :
          b.pages + ' pages' + (b.hasFile ? ' · 🖼 figures on' : ' · figures off (drop the same PDF again to turn on)') + (b.complete ? '' : ' · ⚠ incomplete')) + '</small></div>' +
          '<button class="link" data-librm="' + esc(b.id) + '">Remove</button></li>';
      }).join("") + '</ul>' : '<p class="muted">No ebooks yet.</p>') +
      (running ? '<button id="libCancel">Stop importing</button>' : '') +
      '<p class="muted">PDFs are read on this device and kept in this browser. Nothing is uploaded. The AI only receives the few pages a request needs. Rockwood (~340 MB) takes about a minute.</p>';
  }
  function refresh() {
    if (!E()) return;
    E().listBooks().then(function (l) { books = l; render(); });
  }

  function add(files) {
    [].slice.call(files || []).forEach(function (f) {
      if (!/\.pdf$/i.test(f.name) && f.type !== "application/pdf") { queue.push({ file: f, state: "err", msg: "not a PDF" }); return; }
      if (queue.some(function (j) { return j.file.name === f.name && j.file.size === f.size && (j.state === "wait" || j.state === "run"); })) return;
      queue.push({ file: f, state: "wait", done: 0, total: 0 });
    });
    render();
    run();
  }
  var ctrl = null;
  function run() {
    if (running || !E()) return;
    var j = queue.filter(function (x) { return x.state === "wait"; })[0];
    if (!j) { refresh(); return; }
    running = true; j.state = "run"; render();
    ctrl = new AbortController();
    E().listBooks().then(function (list) {
      var same = list.filter(function (b) { return b.name === j.file.name; })[0];
      if (same && same.complete && same.hasFile) { j.msg = "already in your library"; return; }
      if (same && same.complete && !same.hasFile) {
        return E().attachFile(same.id, j.file).then(function () { j.msg = "already added: figures turned on"; });
      }
      var p = same ? E().removeBook(same.id) : Promise.resolve();
      return p.then(function () {
        return E().addBook(j.file, function (d, t) {
          j.done = d; j.total = t;
          var row = box.querySelectorAll(".libq li.run")[0];
          if (row) { row.querySelector(".libs").textContent = "Reading page " + d + " of " + t; var bar = row.querySelector(".libbar i"); if (bar) bar.style.width = Math.round(100 * d / t) + "%"; }
        }, ctrl.signal);
      }).then(function (b) { j.msg = "added as " + b.label + " (" + b.pages + " pages)" + (b.scanned ? " ⚠ looks scanned (little text)" : ""); });
    }).then(function () { j.state = "ok"; }, function (err) {
      j.state = "err"; j.msg = err.name === "AbortError" ? "stopped" : (err.message || String(err));
    }).then(function () {
      running = false; ctrl = null;
      changed();
      E().listBooks().then(function (l) { books = l; render(); run(); });
    });
  }

  box.addEventListener("change", function (e) { if (e.target.id === "libFiles") { add(e.target.files); e.target.value = ""; } });
  box.addEventListener("click", function (e) {
    var t = e.target.closest("button");
    if (!t) return;
    if (t.id === "libPage") { t.disabled = true; addCurrentPage().then(function () { t.disabled = false; }); return; }
    if (t.id === "libCancel") {
      queue.forEach(function (j) { if (j.state === "wait") { j.state = "err"; j.msg = "stopped"; } });
      if (ctrl) ctrl.abort();
      render();
    } else if (t.dataset.librm) {
      var b = books.filter(function (x) { return x.id === t.dataset.librm; })[0];
      if (!b || !confirm("Remove " + b.label + " from OrthoLens? Your PDF file isn't touched, and questions already made are kept.")) return;
      E().removeBook(b.id).then(function () { changed(); refresh(); });
    }
  });
  box.addEventListener("keydown", function (e) { if (e.target.id === "libDrop" && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); box.querySelector("#libFiles").click(); } });
  ["dragenter", "dragover"].forEach(function (ev) {
    box.addEventListener(ev, function (e) { e.preventDefault(); var d = box.querySelector("#libDrop"); if (d) d.classList.add("over"); });
  });
  ["dragleave", "drop"].forEach(function (ev) {
    box.addEventListener(ev, function (e) { e.preventDefault(); var d = box.querySelector("#libDrop"); if (d) d.classList.remove("over"); });
  });
  box.addEventListener("drop", function (e) { add(e.dataTransfer && e.dataTransfer.files); });
  // Don't let a PDF dropped elsewhere on the panel open it in place of OrthoLens.
  window.addEventListener("dragover", function (e) { e.preventDefault(); });
  window.addEventListener("drop", function (e) { e.preventDefault(); });
  window.addEventListener("ortholens-books-changed", function () { if (!running) refresh(); });

  render();
  if (E()) refresh(); else window.addEventListener("ortholens-ebook-ready", refresh, { once: true });
  window.OrthoLensLibrary = { add: add, addCurrentPage: addCurrentPage };
})();
