/* OrthoLens side panel */
(function () {
  "use strict";
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var CARDS = OrthoLens.cards;
  var DAY = 86400000;

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function toast(msg) {
    var t = $("#toast"); t.textContent = msg; t.classList.add("on");
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove("on"); }, 1600);
  }
  function localDate(d) { d = d || new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }
  function copy(text) {
    return navigator.clipboard.writeText(text).then(function () { toast("Copied: " + text.slice(0, 60) + (text.length > 60 ? "…" : "")); },
      function () { toast("Copy failed"); });
  }

  /* ---------- State ---------- */
  var S = {
    notes: {}, verified: {}, favs: [], recent: [], quiz: {}, cases: [],
    settings: { popupMode: "all", allowSites: [], blockSites: [] }
  };
  function saveSync(obj) {
    chrome.storage.sync.set(obj, function () { if (chrome.runtime.lastError) toast("Not saved: " + chrome.runtime.lastError.message); });
  }

  /* ---------- Tabs ---------- */
  // Five tabs; Reference holds Cards + Calculators, Study holds MCQ + Flashcards.
  var GROUP = { ref: "ref", calc: "ref", mcq: "study", quiz: "study", today: "today", ward: "ward", log: "log", set: "set" };
  var SUBS = { ref: [["ref", "📖 Cards"], ["calc", "🧮 Calculators"]], study: [["mcq", "🎯 MCQ"], ["quiz", "🃏 Flashcards"]] };
  var lastSub = { ref: "ref", study: "mcq" };
  function showTab(name) {
    if (name === "study") name = lastSub.study;
    var g = GROUP[name] || name;
    if (SUBS[g]) lastSub[g] = name;
    $$("nav button").forEach(function (b) { b.classList.toggle("on", b.dataset.tab === g); });
    document.documentElement.dataset.tab = g;
    $$(".tab").forEach(function (s) { s.classList.toggle("on", s.id === name); });
    var sub = $("#subnav");
    if (SUBS[g]) {
      sub.hidden = false;
      sub.innerHTML = SUBS[g].map(function (x) { return '<button data-tab="' + x[0] + '"' + (x[0] === name ? ' class="on"' : '') + '>' + x[1] + '</button>'; }).join("");
    } else sub.hidden = true;
    try { localStorage.setItem("olTab", name); } catch (e) { /* ignore */ }
    if (name === "quiz") renderQuiz();
    if (name === "mcq" && window.OrthoLensMCQ) OrthoLensMCQ.show();
    if (name === "today" && window.OrthoLensToday) OrthoLensToday.render();
    if (name === "ward" && window.OrthoLensWard) OrthoLensWard.render();
    window.scrollTo(0, 0);
  }
  window.OrthoLensShowTab = showTab;
  $$("nav button").forEach(function (b) { b.addEventListener("click", function () { showTab(b.dataset.tab); }); });
  $("#subnav").addEventListener("click", function (e) { var b = e.target.closest("button[data-tab]"); if (b) showTab(b.dataset.tab); });

  /* ---------- text size + keyboard shortcuts ---------- */
  function setZoom(z) {
    document.body.style.zoom = z;
    $$("[data-zoom]").forEach(function (b) { b.classList.toggle("on", Number(b.dataset.zoom) === Number(z)); });
    try { localStorage.setItem("olZoom", z); } catch (e) { /* ignore */ }
  }
  $$("[data-zoom]").forEach(function (b) { b.addEventListener("click", function () { setZoom(b.dataset.zoom); }); });
  setZoom((function () { try { return localStorage.getItem("olZoom") || 1; } catch (e) { return 1; } })());
  var KEYS = [["/", "Jump to the ✨ AI bar"], ["↑ / ↓ (in the bar)", "Previous / next command"], ["Esc", "Clear the bar / close this"],
    ["1–5 or A–E", "Answer an MCQ"], ["Enter / →", "Next question"], ["← / →", "Previous / next (exam)"], ["?", "Show these shortcuts"],
    ["Alt+Shift+O", "Open OrthoLens (change at chrome://extensions/shortcuts)"]];
  function showKeys() {
    var o = document.getElementById("keysOverlay");
    if (o) { o.remove(); return; }
    o = document.createElement("div"); o.id = "keysOverlay"; o.className = "overlay";
    o.innerHTML = '<div class="ovbox"><b>⌨ Keyboard shortcuts</b><table>' + KEYS.map(function (k) { return '<tr><td><kbd>' + esc(k[0]) + '</kbd></td><td>' + esc(k[1]) + '</td></tr>'; }).join("") +
      '</table><button class="primary" id="keysClose">Close</button></div>';
    document.body.appendChild(o);
    o.addEventListener("click", function (e) { if (e.target === o || e.target.id === "keysClose") o.remove(); });
  }
  $("#showKeys").addEventListener("click", showKeys);
  document.addEventListener("keydown", function (e) {
    var typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable;
    if (e.key === "Escape") { var o = document.getElementById("keysOverlay"); if (o) o.remove(); }
    if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "/") { e.preventDefault(); $("#askInput").focus(); }
    else if (e.key === "?") { e.preventDefault(); showKeys(); }
  });

  /* =====================================================================
   * Reference
   * ===================================================================== */
  var FAV = "★ Favorites";
  var activeCat = "All";
  var highlight = { cardId: null, rowKey: null };
  var cats = ["All", FAV].concat(CARDS.map(function (c) { return c.category; })
    .filter(function (c, i, a) { return a.indexOf(c) === i; }));

  function renderChips() {
    $("#chips").innerHTML = cats.map(function (c) {
      return '<button class="chip' + (c === activeCat ? " on" : "") + '" data-cat="' + esc(c) + '">' + esc(c) + "</button>";
    }).join("");
  }
  $("#chips").addEventListener("click", function (e) {
    if (!e.target.dataset.cat) return;
    activeCat = e.target.dataset.cat; renderChips(); renderCards();
  });

  function renderRecent() {
    var show = !$("#q").value.trim() && activeCat === "All" && S.recent.length;
    $("#recent").innerHTML = show ? "Recent: " + S.recent.map(function (id) {
      var c = OrthoLens.byId(id); return c ? '<button data-goto="' + c.id + '">' + esc(c.title.replace(/\s*\(.*\)/, "")) + "</button>" : "";
    }).join("") : "";
  }
  $("#recent").addEventListener("click", function (e) { if (e.target.dataset.goto) openCard(e.target.dataset.goto); });

  function diagramHtml(c, hit) {
    if (!OrthoLensDiagrams.has(c.id)) return "";
    var note = OrthoLensDiagrams.note(c.id);
    return '<div class="dg">' + OrthoLensDiagrams.render(c.id, hit) + "</div>" + (note ? '<div class="dgnote">' + esc(note) + "</div>" : "");
  }

  function cardHtml(c, open) {
    var hit = highlight.cardId === c.id ? highlight.rowKey : null;
    var fav = S.favs.indexOf(c.id) !== -1;
    var hasDg = OrthoLensDiagrams.has(c.id);
    var h = '<details class="card" data-id="' + c.id + '"' + (open ? " open" : "") + "><summary>" +
      '<button class="star' + (fav ? " on" : "") + '" data-fav="' + c.id + '" title="' + (fav ? "Remove from" : "Add to") + ' favorites" aria-label="Favorite">★</button>' +
      '<span class="head"><span class="t">' + esc(c.title) + '</span><br><span class="s">' + esc(c.subtitle) + "</span></span>" +
      '<span class="cat">' + esc(c.category) + "</span></summary>";
    h += '<div class="dgwrap">' + diagramHtml(c, hit) + '</div><div class="rows">';
    c.rows.forEach(function (r) {
      h += '<div class="r' + (r.k === hit ? " hit" : "") + (hasDg ? " click" : "") + '" data-row="' + esc(r.k) + '"><b>' + esc(r.k) + "</b><span>" + esc(r.d) + "</span>" +
        (c.noun ? '<button class="copy" data-copy="' + esc(r.k) + '" title="Copy for notes" aria-label="Copy for notes">⧉</button>' : "") + "</div>";
    });
    h += "</div>";
    if (c.mgmt) h += '<div class="mg">' + esc(c.mgmt) + "</div>";
    if (c.pearl) h += '<div class="pl">💡 ' + esc(c.pearl) + "</div>";
    if (c.ao) h += '<div class="ao"><b>AO</b> ' + esc(c.ao) + "</div>";
    if (c.read || c.bk) {
      h += '<details class="rd"><summary>📚 Where to read' + (c.bk ? " · book notes" : "") + "</summary>";
      if (c.bk) h += '<div class="bk">' + esc(c.bk) + "</div>";
      if (c.read) h += "<ul>" + c.read.map(function (x) {
        return "<li><b>" + esc((window.ORTHOLENS_BOOKS || {})[x[0]] || x[0]) + "</b> — " + esc(x[1]) + "</li>";
      }).join("") + "</ul>";
      h += "</details>";
    }
    if (c.src) h += '<div class="src">Source: ' + esc(c.src) + "</div>";
    var v = S.verified[c.id];
    h += '<div class="ver">' + (v
      ? '<span class="okv">✓ Verified by you on ' + esc(v) + '</span><button class="link" data-unverify="' + c.id + '">undo</button>'
      : '<span class="no">Not yet verified by you</span><button class="link" data-verify="' + c.id + '">Mark as verified</button>') +
      '<button class="link mcqgo" data-mcq="' + c.id + '">Quiz me (MCQ)</button>' +
      '<button class="link" data-mcqai="' + c.id + '" title="Write new questions from this card with Claude or Gemini">✨ AI questions</button></div>';
    h += '<div class="note"><div class="lbl"><span>My pearls</span><span class="saved"></span></div>' +
      '<textarea data-note="' + c.id + '" placeholder="Attending preferences, exam pearls, tips…">' + esc(S.notes[c.id] || "") + "</textarea></div></details>";
    return h;
  }

  function renderCards() {
    var q = $("#q").value;
    var base = activeCat === FAV ? CARDS.filter(function (c) { return S.favs.indexOf(c.id) !== -1; })
      : activeCat === "All" ? CARDS : CARDS.filter(function (c) { return c.category === activeCat; });
    var list = OrthoLens.search(q, base);
    var m = q.trim() ? OrthoLens.match(q) : null;
    if (m && base.indexOf(m.card) !== -1) {
      highlight = { cardId: m.card.id, rowKey: m.rowKey };
      list = [m.card].concat(list.filter(function (c) { return c !== m.card; }));
    }
    if (!q.trim() && activeCat === "All") {
      // Favorites first.
      list = list.filter(function (c) { return S.favs.indexOf(c.id) !== -1; })
        .concat(list.filter(function (c) { return S.favs.indexOf(c.id) === -1; }));
    }
    var openIds = {};
    if (q.trim()) list.slice(0, list.length <= 3 ? 3 : 1).forEach(function (c) { openIds[c.id] = 1; });
    if (highlight.cardId) openIds[highlight.cardId] = 1;
    $("#cards").innerHTML = list.length ? list.map(function (c) { return cardHtml(c, !!openIds[c.id]); }).join("")
      : '<div class="empty">' + (activeCat === FAV ? "No favorites yet. Tap ★ on a card." : "No matches. Try another term.") + "</div>";
    renderRecent();
  }
  $("#q").addEventListener("input", function () { highlight = { cardId: null, rowKey: null }; renderCards(); });

  /* ---------- search all my books ---------- */
  var bookHits = { q: "", list: null, busy: false };
  function renderBookSearch() {
    var q = $("#q").value.trim(), el = $("#bookSearch");
    if (q.length < 3 || !window.OrthoLensEbook) { el.innerHTML = ""; return; }
    if (bookHits.q !== q) { bookHits = { q: q, list: null, busy: false }; }
    if (!bookHits.list) {
      el.innerHTML = '<button id="bookSearchGo" class="bsgo"' + (bookHits.busy ? " disabled" : "") + '>' + (bookHits.busy ? '<span class="spin"></span> Searching your books…' : '📚 Search all my books for “' + esc(q) + '”') + '</button>';
      return;
    }
    var L = bookHits.list;
    el.innerHTML = '<div class="bshead">📚 In your books: ' + (L.total ? L.total + ' page' + (L.total === 1 ? '' : 's') : 'no pages contain all of those words') + '</div>' +
      L.groups.map(function (g) {
        return '<div class="bsbook"><b>' + esc(g.b.label) + '</b> <span class="muted">' + g.hits.length + (g.more ? "+" : "") + ' pages</span><ul>' + g.hits.map(function (h) {
          var w = OrthoLensEbook.where(g.b, h.i);
          return '<li><button class="link" data-bsopen="' + esc(g.b.id) + ':' + h.i + '">' + esc(OrthoLensEbook.pageLabel(g.b, h.i)) + (w ? ' · ' + esc(w) : '') + '</button><div class="bssnip">' + esc(h.snippet) + '</div></li>';
        }).join("") + '</ul></div>';
      }).join("") +
      (L.total ? '<div class="bsact"><button class="link" data-bsask="answer">💬 Ask my books about “' + esc(q) + '”</button><button class="link" data-bsask="summary">📝 Summarize</button><button class="link" data-bsask="questions">✨ 10 questions</button></div>' : '');
  }
  function runBookSearch() {
    var q = $("#q").value.trim();
    bookHits.busy = true; renderBookSearch();
    OrthoLensEbook.listBooks().then(function (books) {
      return Promise.all(books.filter(function (b) { return b.complete; }).map(function (b) {
        return OrthoLensEbook.search(b.id, q, 9).then(function (hits) { return { b: b, hits: hits.slice(0, 8), more: hits.length > 8 }; });
      }));
    }).then(function (groups) {
      if ($("#q").value.trim() !== q) return;
      groups = groups.filter(function (g) { return g.hits.length; }).sort(function (a, b) { return b.hits[0].score - a.hits[0].score; });
      bookHits.list = { groups: groups, total: groups.reduce(function (n, g) { return n + g.hits.length; }, 0) };
      bookHits.busy = false; renderBookSearch();
    });
  }
  $("#q").addEventListener("input", renderBookSearch);
  $("#q").addEventListener("keydown", function (e) { if (e.key === "Enter" && $("#q").value.trim().length >= 3 && window.OrthoLensEbook) runBookSearch(); });
  $("#bookSearch").addEventListener("click", function (e) {
    var t = e.target.closest("button");
    if (!t) return;
    if (t.id === "bookSearchGo") return runBookSearch();
    if (t.dataset.bsopen) {
      var p = t.dataset.bsopen.split(":");
      showTab("mcq"); return OrthoLensMCQ.openPages(p[0], Number(p[1]));
    }
    if (t.dataset.bsask) {
      var q = $("#q").value.trim();
      var cmd = t.dataset.bsask === "answer" ? "what do my books say about " + q + "?" : t.dataset.bsask === "summary" ? "summarize " + q : "10 questions about " + q;
      $("#askInput").value = cmd; runAsk(cmd);
    }
  });

  function pushRecent(id) {
    S.recent = [id].concat(S.recent.filter(function (x) { return x !== id; })).slice(0, 8);
    chrome.storage.local.set({ recent: S.recent });
  }

  $("#cards").addEventListener("toggle", function (e) {
    if (e.target.matches && e.target.matches("details.card") && e.target.open) pushRecent(e.target.dataset.id);
  }, true);

  $("#cards").addEventListener("click", function (e) {
    var t = e.target, cardEl = t.closest(".card"), card = cardEl && OrthoLens.byId(cardEl.dataset.id);
    if (!card) return;
    if (t.dataset.fav) {
      e.preventDefault();
      var i = S.favs.indexOf(card.id);
      if (i === -1) S.favs.push(card.id); else S.favs.splice(i, 1);
      saveSync({ favs: S.favs });
      t.classList.toggle("on", i === -1);
      toast(i === -1 ? "Added to favorites" : "Removed from favorites");
      return;
    }
    if (t.dataset.copy) { copy(OrthoLens.copyText(card, t.dataset.copy)); return; }
    if (t.dataset.mcqai) { e.preventDefault(); showTab("mcq"); window.OrthoLensMCQ && OrthoLensMCQ.aiFromCard(card.id); return; }
    if (t.dataset.mcq) { e.preventDefault(); showTab("mcq"); window.OrthoLensMCQ && OrthoLensMCQ.quizCard(card.id); return; }
    if (t.dataset.verify || t.dataset.unverify) {
      var o = {};
      if (t.dataset.verify) { S.verified[card.id] = localDate(); o["ver:" + card.id] = S.verified[card.id]; saveSync(o); }
      else { delete S.verified[card.id]; chrome.storage.sync.remove("ver:" + card.id); }
      cardEl.outerHTML = cardHtml(card, true);
      return;
    }
    var row = t.closest(".r.click");
    if (row) {
      highlight = { cardId: card.id, rowKey: row.dataset.row };
      $(".dgwrap", cardEl).innerHTML = diagramHtml(card, row.dataset.row);
      $$(".r", cardEl).forEach(function (r) { r.classList.toggle("hit", r === row); });
    }
  });

  var saveTimers = {};
  $("#cards").addEventListener("input", function (e) {
    var id = e.target.dataset.note;
    if (!id) return;
    S.notes[id] = e.target.value;
    var lbl = e.target.parentNode.querySelector(".saved");
    clearTimeout(saveTimers[id]);
    saveTimers[id] = setTimeout(function () {
      var o = {}; o["note:" + id] = S.notes[id];
      chrome.storage.sync.set(o, function () {
        lbl.textContent = chrome.runtime.lastError ? "Not saved: " + chrome.runtime.lastError.message : "Saved";
        setTimeout(function () { lbl.textContent = ""; }, 1200);
      });
    }, 400);
  });

  function openCard(cardId, rowKey) {
    var c = OrthoLens.byId(cardId);
    if (!c) return;
    showTab("ref");
    activeCat = "All"; renderChips();
    $("#q").value = "";
    highlight = { cardId: cardId, rowKey: rowKey || null };
    renderCards();
    pushRecent(cardId);
    var el = $('.card[data-id="' + cardId + '"]');
    if (el) { el.open = true; el.scrollIntoView({ block: "start" }); }
  }

  window.OrthoLensOpenCard = openCard;

  /* ---------- AI bar ---------- */
  function lookup(text) {
    showTab("ref");
    activeCat = "All"; renderChips();
    $("#q").value = String(text).slice(0, 80);
    highlight = { cardId: null, rowKey: null };
    renderCards();
  }
  // Command history for ↑ / ↓ in the bar.
  var hist = (function () { try { return JSON.parse(localStorage.getItem("olAskHist") || "[]"); } catch (e) { return []; } })(), hpos = -1;
  function remember(text) {
    hist = [text].concat(hist.filter(function (h) { return h !== text; })).slice(0, 30); hpos = -1;
    try { localStorage.setItem("olAskHist", JSON.stringify(hist)); localStorage.setItem("olAsked", "1"); } catch (e) { /* ignore */ }
  }
  function runAsk(text) {
    text = String(text || "").trim();
    if (!text || !window.OrthoLensMCQ) return;
    remember(text);
    if (/^\s*(save|add|keep|store)\b.*\b(this|the|current) (page|article|site)\b/i.test(text) && window.OrthoLensLibrary) {
      $("#askHint").hidden = true; $("#askInput").value = "";
      return OrthoLensLibrary.addCurrentPage();
    }
    // "ward: who is ready for surgery?" → Ward tab AI
    if (/^\s*(ward|bangsal|pasien|inpatients?|rawat\s*inap)\b/i.test(text) && window.OrthoLensWard) {
      $("#askHint").hidden = true; $("#askInput").value = "";
      showTab("ward"); return OrthoLensWard.ask(text);
    }
    var p = OrthoLensMCQ.parseAsk(text);
    if (p.lookup) return lookup(p.topic || text);
    showTab("mcq");
    OrthoLensMCQ.ask(text);
    $("#askHint").hidden = true;
  }
  window.OrthoLensAsk = runAsk;
  $("#askForm").addEventListener("submit", function (e) { e.preventDefault(); runAsk($("#askInput").value); });
  // Suggest the topic of the page open next to the panel (e.g. an Orthobullets article).
  var TEMPLATES = [["✨ Questions", "10 questions about "], ["💬 Ask", "what do my books say about "], ["📝 Summary", "summarize "],
    ["📋 Prep", "prep for "], ["🖼 X-ray Qs", "5 x-ray questions about "], ["🛏 Ward", "ward: "]];
  function askHints() {
    if (!window.OrthoLensMCQ || $("#askInput").value.trim()) { $("#askHint").hidden = true; return; }
    var hint = $("#askHint");
    var base = '<div class="hrow">' + TEMPLATES.map(function (t) { return '<button type="button" data-tpl="' + esc(t[1]) + '">' + t[0] + '</button>'; }).join("") + '</div>' +
      (hist.length ? '<div class="hrow hist">' + hist.slice(0, 3).map(function (h) { return '<button type="button" data-ask="' + esc(h) + '" title="Run again">↺ ' + esc(h.length > 42 ? h.slice(0, 42) + "…" : h) + '</button>'; }).join("") + '</div>' : '');
    hint.innerHTML = base; hint.hidden = false;
    OrthoLensMCQ.pageTopic().then(function (t) {
      if (!t || $("#askInput").value.trim() || hint.hidden) return;
      hint.innerHTML = '<div class="hrow page"><span>On this page:</span><button type="button" data-ask="10 questions about ' + esc(t) + '">✨ 10 Qs on “' + esc(t) + '”</button>' +
        '<button type="button" data-ask="what do my books say about ' + esc(t) + '?">💬 Ask</button>' +
        '<button type="button" data-ask="save this page">🌐 Save page</button></div>' + base;
    });
  }
  $("#askInput").addEventListener("focus", askHints);
  $("#askInput").addEventListener("input", function () { if (this.value.trim()) $("#askHint").hidden = true; else askHints(); });
  $("#askInput").addEventListener("click", function () { if (!this.value.trim() && $("#askHint").hidden) askHints(); });
  $("#askInput").addEventListener("keydown", function (e) {
    if (e.key === "Escape") { this.value = ""; $("#askHint").hidden = true; this.blur(); }
    else if ((e.key === "ArrowUp" || e.key === "ArrowDown") && hist.length) {
      e.preventDefault();
      hpos = e.key === "ArrowUp" ? Math.min(hist.length - 1, hpos + 1) : Math.max(-1, hpos - 1);
      this.value = hpos === -1 ? "" : hist[hpos];
      $("#askHint").hidden = true;
    }
  });
  // Rotate example prompts in the placeholder.
  var EXAMPLES = ["10 questions from Apley about osteomyelitis", "prep for ORIF ankle fracture", "what is the Gartland classification?",
    "summarize tibial plateau fractures", "5 x-ray questions about SCFE", "look up schatzker"];
  var exI = 0;
  setInterval(function () { var i = $("#askInput"); if (document.activeElement !== i && !i.value) { exI = (exI + 1) % EXAMPLES.length; i.placeholder = "Ask: " + EXAMPLES[exI]; } }, 4000);
  $("#askHint").addEventListener("mousedown", function (e) {
    var tp = e.target.closest("[data-tpl]");
    if (tp) { e.preventDefault(); var inp = $("#askInput"); inp.value = tp.dataset.tpl; inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); $("#askHint").hidden = true; return; }
    var b = e.target.closest("[data-ask]");
    if (!b) return;
    e.preventDefault();
    $("#askInput").value = b.dataset.ask;
    runAsk(b.dataset.ask);
  });
  $("#askInput").addEventListener("blur", function () { setTimeout(function () { $("#askHint").hidden = true; }, 150); });

  function handlePending(p) {
    if (!p || Date.now() - p.ts > 60000) return;
    chrome.storage.local.remove("pending");
    if (p.cardId) return openCard(p.cardId, p.rowKey);
    if (p.ask) { $("#askInput").value = p.ask; return runAsk(p.ask); }
    if (p.mcqText && window.OrthoLensMCQ) { showTab("mcq"); return OrthoLensMCQ.aiFromSelection(p); }
    if (p.query) {
      showTab("ref");
      activeCat = "All"; renderChips();
      $("#q").value = p.query.slice(0, 80);
      highlight = { cardId: null, rowKey: null };
      renderCards();
    }
  }

  /* =====================================================================
   * Calculators
   * ===================================================================== */
  var CALCS = ORTHOLENS_CALCS;
  function renderCalcPicker() {
    var groups = {};
    CALCS.forEach(function (c) { (groups[c.group] = groups[c.group] || []).push(c); });
    $("#calcPick").innerHTML = Object.keys(groups).map(function (g) {
      return '<optgroup label="' + esc(g) + '">' + groups[g].map(function (c) {
        return '<option value="' + c.id + '">' + esc(c.name) + "</option>";
      }).join("") + "</optgroup>";
    }).join("");
    $("#calcPick").addEventListener("change", renderCalc);
    renderCalc();
  }

  function renderCalc() {
    var c = CALCS.filter(function (x) { return x.id === $("#calcPick").value; })[0];
    var h = '<p class="calc-desc">' + esc(c.desc) + "</p>";
    c.fields.forEach(function (f, i) {
      if (f.t === "head") h += '<div class="calc-head">' + esc(f.label) + "</div>";
      else if (f.t === "radio") {
        h += '<div class="calc-field"><div class="lbl">' + esc(f.label) + "</div>";
        f.opts.forEach(function (o, j) {
          h += '<label class="opt"><input type="radio" name="f' + i + '" value="' + o[1] + '"' + (j === 0 ? " checked" : "") +
            "> <span>" + esc(o[0]) + '</span><span class="pts">' + o[1] + "</span></label>";
        });
        h += "</div>";
      } else if (f.t === "check") {
        h += '<label class="opt"><input type="checkbox" data-f="' + i + '"> <span>' + esc(f.label) + "</span>" +
          (f.pts ? '<span class="pts">+' + f.pts + "</span>" : "") + "</label>";
      } else if (f.t === "num") {
        h += '<div class="calc-field"><div class="lbl">' + esc(f.label) + '</div><div class="num"><input type="number" data-f="' + i +
          '" min="' + (f.min || 0) + '" max="' + (f.max || 999) + '" step="any"> <span class="muted">' + esc(f.unit || "") + "</span></div></div>";
      }
    });
    h += '<div id="calcResult" class="result"></div><p class="muted">Source: ' + esc(c.src) + "</p>";
    $("#calcBody").innerHTML = h;
    $("#calcBody").oninput = function () { computeCalc(c); };
    computeCalc(c);
  }

  function computeCalc(c) {
    var v = { f: c.fields.map(function (f, i) {
      if (f.t === "radio") { var r = $('input[name="f' + i + '"]:checked'); return r ? +r.value : 0; }
      var el = $('[data-f="' + i + '"]');
      if (f.t === "check") return !!(el && el.checked);
      if (f.t === "num") return el && el.value !== "" ? +el.value : NaN;
      return null;
    }) };
    var res;
    if (c.evaluate) res = c.evaluate(v);
    else {
      var s = 0;
      c.fields.forEach(function (f, i) {
        if (f.t === "radio") s += v.f[i];
        if (f.t === "check" && v.f[i]) s += f.pts || 0;
      });
      var r = c.interpret(s);
      res = { score: c.hideScore ? undefined : s, level: r[0], lines: [r[1]] };
    }
    var el = $("#calcResult");
    el.className = "result " + res.level;
    el.innerHTML = (res.score !== undefined ? '<div class="score">' + esc(res.score) + "</div>" : "") +
      (res.lines.length > 1 ? "<ul>" + res.lines.map(function (l) { return "<li>" + esc(l) + "</li>"; }).join("") + "</ul>"
        : "<div>" + esc(res.lines[0]) + "</div>");
  }

  /* =====================================================================
   * Quiz (Leitner-style spaced repetition)
   * ===================================================================== */
  var INTERVALS = [10 * 60000, DAY, 3 * DAY, 7 * DAY, 16 * DAY, 35 * DAY];
  var quizCur = null;

  function renderDeckPicker() {
    $("#quizDeck").innerHTML = cats.map(function (c) { return '<option value="' + esc(c) + '">' + esc(c === "All" ? "All cards" : c) + "</option>"; }).join("");
    $("#quizDeck").addEventListener("change", function () { quizCur = null; renderQuiz(); });
    $("#quizMode").addEventListener("change", function () { quizCur = null; renderQuiz(); });
  }

  function deckItems() {
    var deck = $("#quizDeck").value || "All";
    var cards = deck === FAV ? CARDS.filter(function (c) { return S.favs.indexOf(c.id) !== -1; })
      : deck === "All" ? CARDS : CARDS.filter(function (c) { return c.category === deck; });
    var items = [];
    cards.forEach(function (c) { c.rows.forEach(function (r) { items.push({ id: c.id + "|" + r.k, card: c, row: r }); }); });
    return items;
  }

  function pickNext(items) {
    var now = Date.now();
    var due = items.filter(function (it) { var s = S.quiz[it.id]; return s && s.due <= now; })
      .sort(function (a, b) { return S.quiz[a.id].due - S.quiz[b.id].due; });
    if (due.length) return due[0];
    var fresh = items.filter(function (it) { return !S.quiz[it.id]; });
    if (fresh.length) return fresh[Math.floor(Math.random() * fresh.length)];
    return null;
  }

  function renderQuiz() {
    var items = deckItems(), now = Date.now();
    var due = 0, fresh = 0, learned = 0, nextDue = Infinity;
    items.forEach(function (it) {
      var s = S.quiz[it.id];
      if (!s) fresh++;
      else { if (s.due <= now) due++; else nextDue = Math.min(nextDue, s.due); if (s.b >= 3) learned++; }
    });
    $("#quizStats").textContent = due + " due · " + fresh + " new · " + learned + "/" + items.length + " learned";
    if (!quizCur || items.indexOf(quizCur.item) === -1) {
      var it = items.filter(function (x) { return quizCur && x.id === quizCur.item.id; })[0] || pickNext(items);
      if (!it) {
        var mins = Math.round((nextDue - now) / 60000);
        $("#quizCard").innerHTML = '<div class="q">All caught up 🎉</div><div class="muted">' +
          (isFinite(nextDue) ? "Next card due in " + (mins < 60 ? mins + " min" : mins < 1440 ? Math.round(mins / 60) + " h" : Math.round(mins / 1440) + " days") + "." : "No cards in this deck.") + "</div>";
        $("#quizBtns").innerHTML = "";
        return;
      }
      var mode = $("#quizMode").value;
      var dir = mode === "mixed" ? (Math.random() < 0.5 ? "fwd" : "rev") : mode;
      if (!it.card.noun) dir = "fwd"; // "which one?" only makes sense for classifications
      quizCur = { item: it, dir: dir, shown: false };
    }
    drawQuizCard();
  }

  function drawQuizCard() {
    var it = quizCur.item, c = it.card, r = it.row;
    var name = c.title.replace(/\s*\(.*\)/, "");
    var q = quizCur.dir === "fwd"
      ? '<div class="q">' + esc(name) + ": " + esc(r.k) + '?</div><div class="muted">' + esc(c.subtitle) + "</div>"
      : '<div class="muted">' + esc(name) + " · " + esc(c.subtitle) + '</div><div class="q">Which one?</div><div>' + esc(r.d) + "</div>";
    var a = "";
    if (quizCur.shown) {
      a = '<div class="a">' + (quizCur.dir === "fwd" ? "<div>" + esc(r.d) + "</div>" : '<div class="big">' + esc(r.k) + "</div>") +
        (OrthoLensDiagrams.has(c.id) ? '<div class="dg">' + OrthoLensDiagrams.render(c.id, r.k) + "</div>" : "") + "</div>";
    }
    $("#quizCard").innerHTML = q + a;
    $("#quizBtns").innerHTML = quizCur.shown
      ? '<button class="again" data-g="0">Again</button><button data-g="1">Hard</button><button data-g="2">Good</button><button class="easy" data-g="3">Easy</button>'
      : '<button class="primary" data-show="1">Show answer</button>';
  }

  $("#quizBtns").addEventListener("click", function (e) {
    var t = e.target;
    if (t.dataset.show) { quizCur.shown = true; drawQuizCard(); return; }
    if (t.dataset.g === undefined) return;
    var g = +t.dataset.g, id = quizCur.item.id, s = S.quiz[id] || { b: 0 };
    if (g === 0) { s.b = 0; s.due = Date.now() + 60000; }
    else {
      s.b = Math.min(5, g === 1 ? s.b : s.b + (g === 3 ? 2 : 1));
      s.due = Date.now() + (g === 1 ? INTERVALS[s.b] / 2 : INTERVALS[s.b]);
    }
    s.t = Date.now();
    S.quiz[id] = s;
    chrome.storage.local.set({ quiz: S.quiz });
    quizCur = null;
    renderQuiz();
  });

  /* =====================================================================
   * Case log
   * ===================================================================== */
  var FIELDS = ["date", "role", "procedure", "cpt", "category", "attending", "site", "rotation", "notes"];
  var form = $("#logForm");
  var cptByCode = {};
  ORTHOLENS_CPT.forEach(function (x) { cptByCode[x[0]] = x; });

  function setupCaseForm() {
    form.elements.category.innerHTML = ORTHOLENS_CASE_CATS.map(function (c) { return "<option>" + esc(c) + "</option>"; }).join("");
    form.elements.date.value = localDate();
  }

  /* Suggestion dropdown under a field (Safari only shows <datalist> in the keyboard bar).
   * Words match in any order; tap or ↑/↓ + Enter to pick. */
  function suggest(input, find, pick) {
    var wrap = document.createElement("div"); wrap.className = "sugg"; wrap.hidden = true; wrap.setAttribute("role", "listbox");
    input.parentNode.insertBefore(wrap, input.nextSibling);
    var items = [], at = -1;
    function close() { wrap.hidden = true; items = []; at = -1; input.setAttribute("aria-expanded", "false"); }
    function draw() {
      wrap.innerHTML = items.map(function (it, i) {
        return '<button type="button" role="option" data-i="' + i + '"' + (i === at ? ' class="on"' : '') + '><span>' + esc(it.label) + '</span>' +
          (it.sub ? '<small>' + esc(it.sub) + '</small>' : '') + '</button>';
      }).join("");
      wrap.hidden = !items.length; input.setAttribute("aria-expanded", items.length ? "true" : "false");
    }
    function update() { items = find(input.value.trim()); at = -1; draw(); }
    input.addEventListener("input", update);
    input.addEventListener("focus", function () {
      if (input.value.trim()) update();
      // iPhone: lift the field under the ✨ bar so the list isn't hidden by the keyboard.
      if (window.OrthoLensPhone) setTimeout(function () {
        var head = document.querySelector("header"), y = input.getBoundingClientRect().top + window.scrollY - (head ? head.offsetHeight : 0) - 28;
        if (y > window.scrollY + 4) window.scrollTo({ top: y, behavior: "smooth" });
      }, 250);
    });
    input.addEventListener("blur", function () { setTimeout(close, 150); });
    input.addEventListener("keydown", function (e) {
      if (wrap.hidden) return;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); at = (at + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length; draw(); }
      else if (e.key === "Enter" && at >= 0) { e.preventDefault(); pick(items[at]); close(); }
      else if (e.key === "Escape") close();
    });
    // pointerdown keeps the field focused so the tap isn't lost when the keyboard closes.
    wrap.addEventListener("pointerdown", function (e) { e.preventDefault(); });
    wrap.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-i]"); if (!b) return;
      pick(items[+b.dataset.i]); close();
    });
  }
  function words(q) { return q.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean); }
  function matches(text, ws) { text = " " + text.toLowerCase().replace(/[^a-z0-9]+/g, " "); return ws.every(function (w) { return text.indexOf(" " + w) !== -1; }); }
  function fillFromCpt(code) {
    var x = cptByCode[code]; if (!x) return;
    form.elements.cpt.value = code;
    form.elements.category.value = x[2];
  }
  /* Custom entry (e.g. Indonesian style "diagnosis pro tindakan", no CPT). */
  var COMMON_TX = ["ORIF plate and screws", "ORIF K-wire", "ORIF wire", "CRIF K-wire", "ORIF tension band wiring", "ORIF lag screw", "Intramedullary nailing",
    "External fixation", "Debridement", "Debridement + irrigation", "Release contracture", "Tendon repair", "Tenolysis", "Tendon transfer", "Nerve repair",
    "Amputation", "Disarticulation", "Skin graft (STSG)", "Local flap", "Sequestrectomy", "Curettage + bone graft", "Wide excision", "Excision biopsy",
    "Removal of implant", "Closed reduction + cast", "Open reduction", "Arthrodesis", "Osteotomy", "Arthroscopy", "Hemiarthroplasty", "Total hip arthroplasty",
    "Total knee arthroplasty", "Fasciotomy", "Carpal tunnel release", "Trigger finger release", "Ponseti casting", "Percutaneous tenotomy", "Laminectomy", "Posterior stabilization + fusion"];
  var CAT_GUESS = [
    [/\b(manus|digiti|dig|dip|pip|mcp|cmc|metacarp\w*|phalan\w*|pollicis|thumb|finger|wrist|carp\w*|scaphoid|trigger|tendon flexor|distal radius|antebrachii distal)\b/i, "Hand & wrist"],
    [/\b(pedis|pedal|ankle|talus|calcane\w*|metatars\w*|hallux|achilles|malleol\w*|cruris distal|pilon)\b/i, "Foot & ankle"],
    [/\b(vertebra\w*|spine|spinal|lumbal\w*|lumbar|thorac\w*|cervical|servikal|spondyl\w*|laminectom\w*|hnp|scoliosis|skoliosis)\b/i, "Spine"],
    [/\b(arthroplasty|artroplasti|tha|tka|thr|tkr|hemiarthroplasty|bipolar)\b/i, "Arthroplasty"],
    [/\b(acl|pcl|menisc\w*|arthroscop\w*|artroskop\w*|rotator cuff|bankart|labrum|slap)\b/i, "Sports"],
    [/\b(tumou?r|gct|osteosarcoma|sarcoma|chondro\w*|metasta\w*|wide excision|enchondroma|osteochondroma)\b/i, "Oncology"],
    [/\b(ctev|ddh|ponseti|perthes|scfe|blount|anak|pediatric|paediatric)\b/i, "Pediatrics"],
    [/\b(fracture|fraktur|dislocation|dislokasi|orif|crif|oref|nail\w*|open fracture|gustilo)\b/i, "Trauma"]];
  var catTouched = false;
  form.elements.category.addEventListener("change", function () { catTouched = true; });
  function guessCat() {
    if (catTouched) return;
    var t = form.elements.dx.value + " " + form.elements.tx.value;
    for (var i = 0; i < CAT_GUESS.length; i++) if (CAT_GUESS[i][0].test(t)) { form.elements.category.value = CAT_GUESS[i][1]; return; }
  }
  form.elements.dx.addEventListener("input", guessCat);
  form.elements.tx.addEventListener("input", guessCat);
  var caseMode = "cpt";
  try { caseMode = localStorage.getItem("olCaseMode") || "cpt"; } catch (e) { /* ignore */ }
  function setCaseMode(m) {
    caseMode = m === "custom" ? "custom" : "cpt";
    try { localStorage.setItem("olCaseMode", caseMode); } catch (e) { /* ignore */ }
    form.classList.toggle("custom", caseMode === "custom");
    $("#log").classList.toggle("customlog", caseMode === "custom");
    form.elements.procedure.required = caseMode === "cpt";
    form.elements.tx.required = caseMode === "custom";
    $$("[data-cmode]").forEach(function (b) { b.classList.toggle("on", b.dataset.cmode === caseMode); b.setAttribute("aria-pressed", b.dataset.cmode === caseMode); });
  }
  $$("[data-cmode]").forEach(function (b) { b.addEventListener("click", function () { setCaseMode(b.dataset.cmode); (caseMode === "custom" ? form.elements.dx : form.elements.procedure).focus(); }); });
  setCaseMode(caseMode);
  // Ward → "Log as case": fill the custom form (no patient identifiers are copied).
  // Ward → "Sudah op" sheet: add custom cases directly (diagnosis + tindakan only).
  window.OrthoLensCaseAdd = function (list) {
    var n = 0;
    list.forEach(function (o, i) {
      var txt = (o.dx || "") + " " + (o.tx || ""), cat = "";
      for (var k = 0; k < CAT_GUESS.length; k++) if (CAT_GUESS[k][0].test(txt)) { cat = CAT_GUESS[k][1]; break; }
      var last = S.cases[S.cases.length - 1] || {};
      var ex = o.id && S.cases.filter(function (c) { return c.id === o.id; })[0];
      if (ex) { // same patient logged before (op mark cancelled and set again): update, don't duplicate
        ex.date = o.date || ex.date; ex.role = o.role || ex.role; ex.dx = o.dx || ""; ex.tx = o.tx || "";
        ex.procedure = o.dx && o.tx ? o.dx + " pro " + o.tx : o.dx || o.tx; if (cat) ex.category = cat; ex.t = Date.now();
        n++; return;
      }
      o.id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6) + i;
      S.cases.push({ id: o.id, date: o.date || localDate(), role: o.role || last.role || "Surgeon",
        procedure: o.dx && o.tx ? o.dx + " pro " + o.tx : o.dx || o.tx, cpt: "", category: cat || "Other", attending: "", site: last.site || "", rotation: last.rotation || "", notes: "",
        custom: true, dx: o.dx || "", tx: o.tx || "", src: "ward" });
      n++;
    });
    if (n) { saveCases(); renderCases(); }
    return n;
  };
  window.OrthoLensCaseGet = function (id) { return id ? S.cases.filter(function (c) { return c.id === id; })[0] : null; };
  window.OrthoLensCaseRoles = function () { return Array.prototype.map.call(form.elements.role.options, function (o) { return o.value; }); };
  window.OrthoLensCaseLastRole = function () { var c = S.cases[S.cases.length - 1]; return c && c.role; };
  window.OrthoLensCaseFill = function (o) {
    showTab("log"); setCaseMode("custom");
    form.elements.dx.value = o.dx || ""; form.elements.tx.value = o.tx || ""; catTouched = false; guessCat();
    form.elements.date.value = localDate();
    form.elements.dx.focus();
    toast("Filled from the ward: check it, then Add case");
  };
  function pastValues(get) {
    var seen = {}, out = [];
    S.cases.slice().reverse().forEach(function (c) { (get(c) || []).forEach(function (v) { v = String(v || "").trim(); var k = v.toLowerCase(); if (v && !seen[k]) { seen[k] = 1; out.push(v); } }); });
    return out;
  }
  suggest(form.elements.dx, function (q) {
    var ws = words(q); if (!ws.length) return [];
    return pastValues(function (c) { return [c.dx]; }).filter(function (v) { return matches(v, ws); }).slice(0, 6)
      .map(function (v) { return { label: v, sub: "🕘 used before", v: v }; });
  }, function (it) { form.elements.dx.value = it.v; guessCat(); });
  // Tindakan: suggests for the part after the last "+", so "Release contracture + ORIF w…" works.
  suggest(form.elements.tx, function (q) {
    var parts = q.split("+"), last = parts[parts.length - 1].trim(), ws = words(last);
    if (!ws.length) return [];
    var mine = pastValues(function (c) { return String(c.tx || "").split("+"); });
    var seen = {}, out = [];
    mine.concat(COMMON_TX).forEach(function (v, i) {
      var k = v.toLowerCase(); if (seen[k] || out.length >= 7 || !matches(v, ws)) return;
      seen[k] = 1; out.push({ label: v, sub: i < mine.length ? "🕘 used before" : "", v: v });
    });
    return out;
  }, function (it) {
    var parts = form.elements.tx.value.split("+"); parts[parts.length - 1] = parts.length > 1 ? " " + it.v : it.v;
    form.elements.tx.value = parts.join("+"); guessCat();
  });

  suggest(form.elements.procedure, function (q) {
    var ws = words(q); if (!ws.length) return [];
    var out = [], seen = {};
    // Your own past procedures first (newest first).
    S.cases.slice().reverse().forEach(function (c) {
      var p = String(c.procedure || "").trim(), k = p.toLowerCase();
      if (!p || seen[k] || out.length >= 3 || !matches(p + " " + (c.cpt || ""), ws)) return;
      seen[k] = 1; out.push({ label: p, sub: "🕘 logged before" + (c.cpt ? " · " + c.cpt : ""), proc: p, cpt: c.cpt, cat: c.category });
    });
    ORTHOLENS_CPT.forEach(function (x) {
      if (out.length >= 8 || seen[x[1].toLowerCase()] || !matches(x[1] + " " + x[0], ws)) return;
      out.push({ label: x[1], sub: x[0] + " · " + x[2], proc: x[1], cpt: x[0] });
    });
    return out;
  }, function (it) {
    form.elements.procedure.value = it.proc;
    if (it.cpt && cptByCode[it.cpt]) fillFromCpt(it.cpt);
    else { if (it.cpt) form.elements.cpt.value = it.cpt; if (it.cat) form.elements.category.value = it.cat; }
  });
  suggest(form.elements.cpt, function (q) {
    if (!q) return [];
    var ws = words(q);
    return ORTHOLENS_CPT.filter(function (x) { return x[0].indexOf(q) === 0 || (!/^\d+$/.test(q) && matches(x[1], ws)); }).slice(0, 8)
      .map(function (x) { return { label: x[0] + " — " + x[1], sub: x[2], code: x[0], proc: x[1] }; });
  }, function (it) {
    fillFromCpt(it.code);
    if (!form.elements.procedure.value.trim()) form.elements.procedure.value = it.proc;
  });
  form.elements.cpt.addEventListener("input", function (e) {
    var x = cptByCode[e.target.value.trim()];
    if (!x) return;
    if (!form.elements.procedure.value.trim()) form.elements.procedure.value = x[1];
    form.elements.category.value = x[2];
  });

  function saveCases() { chrome.storage.local.set({ caseLog: S.cases }); }

  function academicYearStart() {
    var d = new Date(), y = d.getMonth() >= 6 ? d.getFullYear() : d.getFullYear() - 1;
    return y + "-07-01";
  }

  function renderSummary() {
    var ay = academicYearStart(), month = localDate().slice(0, 7);
    var inAy = S.cases.filter(function (c) { return c.date >= ay; });
    function table(key, list, limit) {
      var counts = {};
      list.forEach(function (c) { var k = (key === "procedure" && c.custom && c.tx ? c.tx : c[key]) || "Other"; counts[k] = (counts[k] || 0) + 1; });
      var keys = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; }).slice(0, limit || 99);
      var max = Math.max.apply(null, keys.map(function (k) { return counts[k]; }).concat([1]));
      return keys.length ? '<table class="stat">' + keys.map(function (k) {
        return "<tr><td>" + esc(k) + '</td><td style="width:40%"><div class="bar" style="width:' + (counts[k] / max * 100) + '%"></div></td><td>' + counts[k] + "</td></tr>";
      }).join("") + "</table>" : '<div class="muted">No cases.</div>';
    }
    $("#summaryBody").innerHTML =
      '<div class="muted">This academic year (since ' + ay + "): <b>" + inAy.length + "</b> · this month: <b>" +
      S.cases.filter(function (c) { return (c.date || "").slice(0, 7) === month; }).length + "</b> · all time: <b>" + S.cases.length + "</b></div>" +
      "<h3>By category (this year)</h3>" + table("category", inAy) +
      "<h3>By role (this year)</h3>" + table("role", inAy) +
      "<h3>Top procedures (all time)</h3>" + table("procedure", S.cases, 10);
  }

  // "Tibial shaft fracture, intramedullary nail — 27759" → "tibial shaft fracture, intramedullary nail"
  function caseTopic(c) {
    if (c.custom) return [c.dx, c.tx].filter(Boolean).join(", ").replace(/\s+/g, " ").trim();
    return String(c.procedure || "").replace(/\s*[—–-]\s*\d{4,5}\s*$/, "").replace(/\b\d{5}\b/g, "").replace(/\(.*?\)/g, " ").replace(/\s+/g, " ").trim();
  }
  $("#logList").addEventListener("click", function (e) {
    var b = e.target.closest("[data-caseq], [data-caseprep]");
    if (!b || !window.OrthoLensAsk) return;
    var c = S.cases.filter(function (x) { return x.id === (b.dataset.caseq || b.dataset.caseprep); })[0];
    if (!c || !caseTopic(c)) return;
    var q = b.dataset.caseq ? "5 questions about " + caseTopic(c) : "prep for " + caseTopic(c);
    $("#askInput").value = q;
    window.OrthoLensAsk(q);
  });

  function renderCases() {
    var f = $("#logFilter").value.trim().toLowerCase();
    $("#logCount").textContent = S.cases.length + (S.cases.length === 1 ? " case" : " cases");
    var list = S.cases.slice().reverse().filter(function (c) {
      return !f || FIELDS.some(function (k) { return String(c[k] || "").toLowerCase().indexOf(f) !== -1; });
    });
    var ROLE_ID = { "Surgeon": "operator", "Assistant": "asisten", "Teaching assistant": "teaching asst" };
    var months = [], byM = {};
    list.forEach(function (c) { var m = String(c.date || "").slice(0, 7) || "—"; if (!byM[m]) { byM[m] = []; months.push(m); } byM[m].push(c); });
    months.sort(function (a, b) { return a < b ? 1 : a > b ? -1 : 0; });
    var mName = function (m) { var d = new Date(m + "-01T00:00:00"); return isNaN(d) ? "Tanpa tanggal" : d.toLocaleDateString("id-ID", { month: "long", year: "numeric" }); };
    var one = function (c) {
      var title = c.custom && c.dx && c.tx ? esc(c.dx) + ' <i class="pro">pro</i> <strong>' + esc(c.tx) + "</strong>" : "<strong>" + esc(c.procedure) + "</strong>";
      return '<div class="case' + (c.id === editId ? ' editing' : '') + '"><div>' + title + (c.cpt ? " · " + esc(c.cpt) : "") + (c.custom ? ' <span class="ctag">custom</span>' : "") +
        '<div class="m">' + esc(c.date) + " · " + esc(c.role) + (c.category ? " · " + esc(c.category) : "") +
        (c.attending ? " · " + esc(c.attending) : "") + (c.rotation ? " · " + esc(c.rotation) : "") + "</div>" +
        (c.notes ? '<div class="m">' + esc(c.notes) + "</div>" : "") +
        '<div class="caseai"><button class="link" data-caseq="' + c.id + '">✨ 5 questions on this</button><button class="link" data-caseprep="' + c.id + '">📋 Prep sheet</button></div>' +
        '</div><span class="casebtns"><button title="Edit / hapus" aria-label="Edit case" data-edit="' + c.id + '">✏️</button></span></div>';
    };
    $("#logList").innerHTML = list.length ? months.map(function (m, i) {
      var cs = byM[m].slice().sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; }), roles = {};
      cs.forEach(function (c) { roles[c.role] = (roles[c.role] || 0) + 1; });
      var rl = Object.keys(roles).sort(function (a, b) { return roles[b] - roles[a]; }).map(function (r) { return roles[r] + " " + (ROLE_ID[r] || r); }).join(" · ");
      return '<details class="cmonth"' + (i < 2 || f ? " open" : "") + '><summary><b>' + esc(mName(m)) + '</b> <span class="cmn">' + cs.length + ' kasus' + (rl ? ' · ' + esc(rl) : '') + '</span></summary>' + cs.map(one).join("") + '</details>';
    }).join("") : '<div class="empty">' + (S.cases.length ? "No cases match." : "No cases yet.") + "</div>";
    if ($("#logSummary").open) renderSummary();
  }
  $("#logSummary").addEventListener("toggle", function () { if ($("#logSummary").open) renderSummary(); });
  $("#logFilter").addEventListener("input", renderCases);

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var fd = new FormData(form);
    var c = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6) };
    FIELDS.forEach(function (f) { c[f] = String(fd.get(f) || "").trim(); });
    if (editId) c.id = editId;
    if (caseMode === "custom") {
      c.custom = true; c.dx = String(fd.get("dx") || "").trim(); c.tx = String(fd.get("tx") || "").trim(); c.cpt = "";
      if (!c.dx && !c.tx) { form.elements.tx.focus(); return toast("Enter the diagnosis and tindakan"); }
      c.procedure = c.dx && c.tx ? c.dx + " pro " + c.tx : c.dx || c.tx;
    }
    if (editId) {
      var at = S.cases.findIndex(function (x) { return x.id === editId; });
      if (at !== -1) {
        var old = S.cases[at], upd = Object.assign({}, old, c, { t: Date.now() });
        if (!c.custom) { delete upd.custom; delete upd.dx; delete upd.tx; }
        S.cases[at] = upd;
      }
      endEdit(); saveCases(); renderCases(); toast("Kasus diperbarui");
      return;
    }
    S.cases.push(c); saveCases(); renderCases();
    catTouched = false;
    var keep = { date: c.date, role: c.role, attending: c.attending, site: c.site, rotation: c.rotation };
    form.reset();
    Object.keys(keep).forEach(function (k) { form.elements[k].value = keep[k]; });
    (caseMode === "custom" ? form.elements.dx : form.elements.procedure).focus();
    toast("Case added");
  });

  $("#logRepeat").addEventListener("click", function () {
    var last = S.cases[S.cases.length - 1];
    if (!last) return toast("No previous case");
    setCaseMode(last.custom ? "custom" : "cpt");
    FIELDS.forEach(function (f) { if (f !== "date" && f !== "notes" && form.elements[f]) form.elements[f].value = last[f] || ""; });
    if (last.custom) { form.elements.dx.value = last.dx || ""; form.elements.tx.value = last.tx || ""; catTouched = true; }
    toast("Filled from last case: check the date");
  });

  $("#logList").addEventListener("click", function (e) {
    var eb = e.target.closest("[data-edit]");
    if (eb) return startEdit(eb.dataset.edit);
    var id = e.target.dataset.del;
    if (!id || !confirm("Delete this case?")) return;
    if (id === editId) endEdit();
    S.cases = S.cases.filter(function (c) { return c.id !== id; }); saveCases(); renderCases();
  });

  /* Edit a saved case: load it into the form; the submit button saves it in place. */
  var editId = null, addBtn = form.querySelector('button[type=submit]');
  var cancelBtn = document.createElement("button"); cancelBtn.type = "button"; cancelBtn.id = "logCancelEdit"; cancelBtn.textContent = "Batal edit"; cancelBtn.hidden = true;
  addBtn.parentNode.insertBefore(cancelBtn, $("#logRepeat"));
  var delBtn = document.createElement("button"); delBtn.type = "button"; delBtn.id = "logDelEdit"; delBtn.className = "danger full"; delBtn.textContent = "🗑 Hapus kasus ini"; delBtn.hidden = true;
  addBtn.parentNode.insertBefore(delBtn, $("#logRepeat").nextSibling);
  delBtn.addEventListener("click", function () {
    if (!editId || !confirm("Hapus kasus ini dari log?")) return;
    var id = editId; endEdit();
    S.cases = S.cases.filter(function (c) { return c.id !== id; }); saveCases(); renderCases(); toast("Kasus dihapus");
  });
  var editNote = document.createElement("div"); editNote.className = "full editnote"; editNote.hidden = true;
  form.insertBefore(editNote, form.firstChild);
  function startEdit(id) {
    var c = S.cases.filter(function (x) { return x.id === id; })[0]; if (!c) return;
    editId = id;
    setCaseMode(c.custom ? "custom" : "cpt");
    FIELDS.forEach(function (f) { if (form.elements[f]) form.elements[f].value = c[f] || ""; });
    if (c.custom) { form.elements.dx.value = c.dx || ""; form.elements.tx.value = c.tx || ""; }
    if (c.category) form.elements.category.value = c.category;
    catTouched = true;
    addBtn.textContent = "💾 Simpan perubahan"; cancelBtn.hidden = false; delBtn.hidden = false; $("#logRepeat").hidden = true;
    editNote.hidden = false; editNote.textContent = "✏️ Mengedit kasus " + (c.date || "") + " — ubah lalu tekan Simpan perubahan.";
    form.classList.add("editing"); renderCases();
    var head = document.querySelector("header"), y = editNote.getBoundingClientRect().top + window.scrollY - (head ? head.getBoundingClientRect().bottom : 0) - 12;
    window.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
  }
  function endEdit() {
    editId = null; form.reset(); form.elements.date.value = localDate(); catTouched = false;
    addBtn.textContent = "Add case"; cancelBtn.hidden = true; delBtn.hidden = true; $("#logRepeat").hidden = false;
    editNote.hidden = true; form.classList.remove("editing");
  }
  cancelBtn.addEventListener("click", function () { endEdit(); renderCases(); });

  function download(name, text, type) {
    // In the iPhone app, open the share sheet (AirDrop, Files, iCloud Drive, WhatsApp...).
    if (window.OrthoLensPhone && navigator.canShare) {
      try {
        var file = new File([text], name, { type: type });
        if (navigator.canShare({ files: [file] })) { navigator.share({ files: [file], title: name }).catch(function () {}); return; }
      } catch (e) { /* fall back to a normal download */ }
    }
    var url = URL.createObjectURL(new Blob([text], { type: type }));
    var a = document.createElement("a"); a.href = url; a.download = name; a.click();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }
  function csvCell(v) {
    v = String(v == null ? "" : v);
    if (/^[=+\-@]/.test(v)) v = "'" + v; // avoid spreadsheet formula injection
    return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
  }
  $("#logExport").addEventListener("click", function () {
    if (!S.cases.length) return toast("Nothing to export");
    var head = ["Date", "Role", "Procedure", "CPT", "Category", "Attending", "Site", "Rotation", "Notes", "Diagnosis", "Tindakan"];
    var lines = [head.join(",")].concat(S.cases.map(function (c) { return FIELDS.map(function (f) { return csvCell(c[f]); }).concat([csvCell(c.dx), csvCell(c.tx)]).join(","); }));
    download("ortholens-caselog-" + localDate() + ".csv", lines.join("\n"), "text/csv");
  });
  $("#logClear").addEventListener("click", function () {
    if (!S.cases.length || !confirm("Delete all " + S.cases.length + " cases? Export first if you need them.")) return;
    S.cases = []; saveCases(); renderCases();
  });

  /* =====================================================================
   * Settings
   * ===================================================================== */
  function lines(v) { return v.split(/\n/).map(function (s) { return s.trim(); }).filter(Boolean); }
  function renderSettings() {
    $$('input[name="popupMode"]').forEach(function (r) { r.checked = r.value === S.settings.popupMode; });
    $("#allowSites").value = S.settings.allowSites.join("\n");
    $("#blockSites").value = S.settings.blockSites.join("\n");
    $("#version").textContent = "Version " + chrome.runtime.getManifest().version;
  }
  $$('input[name="popupMode"]').forEach(function (r) {
    r.addEventListener("change", function () { S.settings.popupMode = r.value; saveSync({ popupMode: r.value }); toast("Saved"); });
  });
  $("#allowSites").addEventListener("change", function (e) { S.settings.allowSites = lines(e.target.value); saveSync({ allowSites: S.settings.allowSites }); toast("Saved"); });
  $("#blockSites").addEventListener("change", function (e) { S.settings.blockSites = lines(e.target.value); saveSync({ blockSites: S.settings.blockSites }); toast("Saved"); });

  $("#backupExport").addEventListener("click", function () {
    download("ortholens-backup-" + localDate() + ".json", JSON.stringify({
      app: "OrthoLens", version: 3, notes: S.notes, favs: S.favs, verified: S.verified, quiz: S.quiz, caseLog: S.cases, settings: S.settings,
      mcq: window.OrthoLensMCQ ? OrthoLensMCQ.exportData() : undefined
    }, null, 2), "application/json");
  });
  $("#backupImport").addEventListener("change", function (e) {
    var f = e.target.files[0]; if (!f) return;
    f.text().then(function (txt) {
      var d = JSON.parse(txt);
      if (d.app !== "OrthoLens") throw new Error("Not an OrthoLens backup");
      var o = {};
      Object.keys(d.notes || {}).forEach(function (k) { if (OrthoLens.byId(k)) { S.notes[k] = String(d.notes[k]); o["note:" + k] = S.notes[k]; } });
      Object.keys(d.verified || {}).forEach(function (k) { if (OrthoLens.byId(k)) { S.verified[k] = String(d.verified[k]); o["ver:" + k] = S.verified[k]; } });
      (d.favs || []).forEach(function (id) { if (OrthoLens.byId(id) && S.favs.indexOf(id) === -1) S.favs.push(id); });
      o.favs = S.favs;
      if (d.quiz && typeof d.quiz === "object") Object.keys(d.quiz).forEach(function (k) { if (!S.quiz[k]) S.quiz[k] = d.quiz[k]; });
      var ids = {}; S.cases.forEach(function (c) { ids[c.id] = 1; });
      (d.caseLog || []).forEach(function (c) { if (c && c.id && !ids[c.id]) S.cases.push(c); });
      saveSync(o); chrome.storage.local.set({ quiz: S.quiz }); saveCases();
      if (d.mcq && window.OrthoLensMCQ) OrthoLensMCQ.importData(d.mcq);
      renderCases(); renderCards();
      toast("Backup restored");
    }).catch(function (err) { toast("Import failed: " + err.message); });
    e.target.value = "";
  });

  /* =====================================================================
   * Init
   * ===================================================================== */
  setupCaseForm();
  renderDeckPicker();
  if (window.OrthoLensMCQ) OrthoLensMCQ.init($("#mcqRoot"));
  renderCalcPicker();
  // Open on Today the first time, then wherever you were last (or #tab in the URL).
  showTab((location.hash || "").slice(1) || (function () { try { return localStorage.getItem("olTab"); } catch (e) { return ""; } })() || "today");
  chrome.storage.sync.get(null, function (sync) {
    Object.keys(sync).forEach(function (k) {
      if (k.indexOf("note:") === 0) S.notes[k.slice(5)] = sync[k];
      if (k.indexOf("ver:") === 0) S.verified[k.slice(4)] = sync[k];
    });
    S.favs = sync.favs || [];
    S.settings.popupMode = sync.popupMode || (sync.autoPopup === false ? "off" : "all");
    S.settings.allowSites = sync.allowSites || [];
    S.settings.blockSites = sync.blockSites || [];
    renderSettings();
    chrome.storage.local.get({ caseLog: [], pending: null, recent: [], quiz: {} }, function (loc) {
      S.cases = loc.caseLog; S.recent = loc.recent; S.quiz = loc.quiz;
      renderChips(); renderCards(); renderCases();
      handlePending(loc.pending);
    });
  });
  // Cloud sync brought in changes from another device: reload and redraw.
  window.OrthoLensReloadData = function () {
    chrome.storage.sync.get(null, function (sync) {
      S.notes = {}; S.verified = {};
      Object.keys(sync).forEach(function (k) {
        if (k.indexOf("note:") === 0) S.notes[k.slice(5)] = sync[k];
        if (k.indexOf("ver:") === 0) S.verified[k.slice(4)] = sync[k];
      });
      S.favs = sync.favs || [];
      chrome.storage.local.get({ caseLog: [], quiz: {} }, function (loc) {
        S.cases = loc.caseLog; S.quiz = loc.quiz;
        var open = document.querySelector("#cards details[open]");
        if (!open) renderCards();
        renderCases();
        if (window.OrthoLensToday && document.querySelector("#today.on")) OrthoLensToday.render();
      });
    });
  };
  chrome.storage.onChanged.addListener(function (ch, area) {
    if (area === "local" && ch.pending && ch.pending.newValue) handlePending(ch.pending.newValue);
    if (area === "local" && ch.recent) { S.recent = ch.recent.newValue || []; renderRecent(); }
    if (area === "sync" && ch.blockSites) { S.settings.blockSites = ch.blockSites.newValue || []; renderSettings(); }
  });
})();
