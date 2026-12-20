/* OrthoLens — Multiple-choice question engine (side panel "MCQ" tab).
 *
 * Question sources:
 *   bank      hand-written clinical vignettes (mcq-bank.js, mcq-bank2.js)
 *   generated built at load time from every reference card, so new or edited
 *             cards automatically produce new questions
 *   packs     JSON question packs imported by the user (see QUESTIONS.md)
 *   mine      questions the user writes in the Manage panel
 *
 * Storage (chrome.storage.local):
 *   mcqStats   { id: { s: seen, c: correct, r: lastResult 0|1, t: lastTime } }
 *   mcqHistory [ { t, n, c, src, topic } ]  (last 50 sessions)
 *   mcqPacks   { packName: [question, ...] }
 *   mcqMine    [ question, ... ]
 */
(function () {
  "use strict";

  var CARDS = (typeof ORTHOLENS_CARDS !== "undefined") ? ORTHOLENS_CARDS : [];
  var byId = {};
  CARDS.forEach(function (c) { byId[c.id] = c; });
  var LETTERS = "ABCDE";

  /* ---------- helpers ---------- */
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function sample(arr, n) { return shuffle(arr.slice()).slice(0, n); }
  function short(d, keys) {
    // First sentence (or clause) of a row description, kept readable.
    var s = String(d || "").trim();
    // Drop a leading label that repeats the grade ("Type 2: …", "Weiss 1: …").
    var pre = s.match(/^([^:]{1,25}):\s+/);
    if (pre && keys && keys.some(function (k) { return pre[1].indexOf(k) !== -1; })) s = s.slice(pre[0].length);
    // Cut at the first sentence end that isn't an abbreviation or inside brackets.
    var depth = 0;
    for (var i = 0; i < s.length - 1; i++) {
      var ch = s[i];
      if (ch === "(") depth++; else if (ch === ")") depth = Math.max(0, depth - 1);
      else if (depth === 0 && (ch === "." || ch === ";") && s[i + 1] === " " && i >= 25 &&
        !/(e\.g|i\.e|vs|approx|cf|etc|no)$/i.test(s.slice(Math.max(0, i - 6), i))) { s = s.slice(0, i); break; }
    }
    if (s.length > 170) s = s.slice(0, 167).replace(/\s+\S*$/, "") + "…";
    return s.replace(/[.;]$/, "");
  }
  function plainTitle(c) { return c.title.replace(/\s*\([^)]*\)\s*/g, " ").trim(); }
  function topicOf(cardId, fallback) { var c = byId[cardId]; return (c && c.category) || fallback || "General"; }
  function uniq(list) { var seen = {}; return list.filter(function (x) { var k = String(x).toLowerCase(); if (seen[k]) return false; seen[k] = 1; return true; }); }

  /* ---------- validation (shared by bank, packs and user questions) ---------- */
  function normalize(q, src) {
    if (!q || typeof q !== "object") return null;
    var o = Array.isArray(q.o) ? q.o : q.options;
    var a = (q.a !== undefined) ? q.a : q.answer;
    var text = q.q || q.question;
    if (typeof text !== "string" || !text.trim() || !Array.isArray(o)) return null;
    o = o.map(function (x) { return String(x == null ? "" : x).trim(); }).filter(Boolean).slice(0, 5);
    if (o.length < 2) return null;
    if (typeof a === "string" && !/^\d+$/.test(a)) {
      var li = LETTERS.indexOf(a.trim().toUpperCase());
      a = (a.trim().length === 1 && li !== -1) ? li : o.indexOf(a.trim());
    }
    a = Number(a);
    if (!(a >= 0 && a < o.length) || Math.floor(a) !== a) return null;
    var card = (q.card && byId[q.card]) ? q.card : null;
    return {
      id: String(q.id || (src + ":" + hash(text + o.join("|")))).slice(0, 80),
      topic: String(q.topic || topicOf(card, "General")).slice(0, 40),
      card: card,
      q: text.trim().slice(0, 1200),
      o: o.map(function (x) { return x.slice(0, 400); }),
      a: a,
      x: String(q.x || q.explanation || "").slice(0, 1500),
      ref: q.ref ? String(q.ref).slice(0, 600) : undefined,
      ev: q.ev ? String(q.ev).slice(0, 300) : undefined,
      check: q.check || undefined,
      img: typeof q.img === "string" && /^data:image\/(jpeg|png);base64,/.test(q.img) ? q.img : undefined,
      cap: q.cap ? String(q.cap).slice(0, 600) : undefined,
      src: src
    };
  }
  function hash(s) {
    var h = 5381;
    for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36);
  }

  /* ---------- source 1: hand-written bank ---------- */
  var BANK = ((typeof ORTHOLENS_MCQ_RAW !== "undefined") ? ORTHOLENS_MCQ_RAW : []).map(function (r) {
    var q = normalize({ id: "b:" + r[0], card: r[2], q: r[3], o: r[4], a: r[5], x: r[6] }, "bank");
    if (q) q.topic = topicOf(r[2], r[1]);
    return q;
  }).filter(Boolean);

  /* ---------- source 2: generated from reference cards ---------- */
  // Cards whose title is merely the injury name (would give the answer away).
  var G3_SKIP = { scaphoid: 1, clavicle: 1, intertroch: 1, lisfranc: 1, fifthmt: 1, hipdisloc: 1, coronoid: 1, ligament: 1, flexorzones: 1, latcondyle: 1 };
  // Systems that classify overlapping injuries: never distractors for each other.
  var G3_GROUP = { garden: "fn", pauwels: "fn", delbet: "fn", weber: "ankle", laugehansen: "ankle", pilon: "ankle",
    tlics: "tl", aospinetl: "tl", asia: "tl", slic: "tl", neer: "prox", rockwood: "prox", gustilo: "soft", tscherne: "soft",
    pipkin: "hip", acetabulum: "hip", ficat: "head", herring: "head", scfe: "head", vancouver: "pp", periprostknee: "pp",
    salterharris: "phys", gartland: "phys", tibialspine: "phys" };

  function generate() {
    var out = [];
    var classCards = CARDS.filter(function (c) { return c.noun; });

    CARDS.forEach(function (c) {
      var rows = (c.rows || []).filter(function (r) { return r.k && r.d; });
      var title = plainTitle(c);
      var name = (c.copyName && c.copyName.length > 5) ? c.copyName : title;
      var expl = function (r) { return name + " " + r.k + ": " + r.d; };
      var rk = rows.map(function (r) { return r.k; });

      // G1: grade/item → description (needs ≥4 rows so there are 3 distractors)
      if (rows.length >= 4) {
        rows.forEach(function (r) {
          var right = short(r.d, rk);
          var wrong = uniq(rows.filter(function (x) { return x !== r; }).map(function (x) { return short(x.d, rk); }))
            .filter(function (t) { return t.toLowerCase() !== right.toLowerCase(); });
          if (wrong.length < 3) return;
          var label = (c.noun && r.k.length <= 8) ? (name + " " + r.k) : (title + " — " + r.k);
          out.push({
            id: "g1:" + c.id + ":" + r.k, topic: c.category || "General", card: c.id, src: "gen", row: r.k,
            q: "Which best describes " + label + "?",
            pool: { right: right, wrong: wrong }, x: expl(r)
          });
        });
      }

      // G2: description → grade (classification cards only)
      if (c.noun && rows.length >= 3) {
        var keys = uniq(rows.map(function (r) { return r.k; }));
        rows.forEach(function (r) {
          // Skip rows whose description gives the key away (e.g. "Weiss 1: …").
          var kRe = new RegExp("(^|[^A-Za-z0-9])" + r.k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "([^A-Za-z0-9]|$)");
          if (r.k.length > 1 && kRe.test(r.d)) return;
          var wrong = keys.filter(function (k) { return k !== r.k; });
          if (wrong.length < 2) return;
          out.push({
            id: "g2:" + c.id + ":" + r.k, topic: c.category || "General", card: c.id, src: "gen", row: r.k,
            q: title + " — which grade or type matches this description?\n“" + short(r.d, rk) + "”",
            pool: { right: r.k, wrong: wrong }, x: expl(r)
          });
        });
      }

      // G3: which classification is used for this injury/condition?
      // Skips cards whose title is just the injury name, and never offers a
      // distractor that is also a valid answer (same noun or overlapping group).
      if (c.noun && !G3_SKIP[c.id] && c.noun !== "fracture") {
        var grp = G3_GROUP[c.id];
        var wrongT = uniq(classCards.filter(function (o) {
          return o.id !== c.id && !G3_SKIP[o.id] && o.noun !== c.noun && !(grp && G3_GROUP[o.id] === grp);
        }).map(plainTitle)).filter(function (t) { return t !== title; });
        out.push({
          id: "g3:" + c.id, topic: c.category || "General", card: c.id, src: "gen",
          q: "Which classification or scoring system is used for " + (/^[aeiou]/i.test(c.noun) ? "an " : "a ") + c.noun + "?",
          pool: { right: title, wrong: wrongT, preferSameCat: c.category }, x: title + " — " + c.subtitle + "."
        });
      }
    });
    return out;
  }
  var GEN = generate();

  // Materialize a generated question with fresh distractors each time it is asked,
  // so repeated sessions show new option sets.
  function materialize(q) {
    if (!q.pool) return q;
    var wrong = q.pool.wrong;
    if (q.pool.preferSameCat) {
      var same = wrong.filter(function (t) { var c = CARDS.find(function (x) { return plainTitle(x) === t; }); return c && c.category === q.pool.preferSameCat; });
      var other = wrong.filter(function (t) { return same.indexOf(t) === -1; });
      wrong = sample(same, 2).concat(sample(other, 4));
    }
    var opts = uniq([q.pool.right].concat(sample(wrong, 4))).slice(0, wrong.length >= 4 ? 5 : 4);
    if (opts.length < 3) opts = uniq([q.pool.right].concat(wrong)).slice(0, 5);
    return { id: q.id, topic: q.topic, card: q.card, row: q.row, src: q.src, q: q.q, o: opts, a: 0, x: q.x };
  }

  /* ---------- state ---------- */
  var M = { stats: {}, history: [], packs: {}, mine: [], ai: [], notes: [], hidden: {}, days: {}, loaded: false };
  var sess = null;   // { list, i, picked, correct, results:[{id,topic,ok}], opts }
  var root = null;

  function allQuestions() {
    var packs = [];
    Object.keys(M.packs).forEach(function (n) { (M.packs[n] || []).forEach(function (q) { packs.push(q); }); });
    return BANK.concat(GEN, packs, M.mine, M.ai).filter(function (q) { return !M.hidden[q.id]; });
  }
  function filterPool(src, topic) {
    return allQuestions().filter(function (q) {
      if (src === "bank" && q.src !== "bank") return false;
      if (src === "gen" && q.src !== "gen") return false;
      if (src === "user" && q.src !== "pack" && q.src !== "mine") return false;
      if (src === "ai" && q.src !== "ai") return false;
      if (topic && topic !== "All" && q.topic !== topic) return false;
      return true;
    });
  }
  function save(keys) {
    var o = {};
    if (keys.indexOf("stats") !== -1) o.mcqStats = M.stats;
    if (keys.indexOf("history") !== -1) o.mcqHistory = M.history;
    if (keys.indexOf("packs") !== -1) o.mcqPacks = M.packs;
    if (keys.indexOf("mine") !== -1) o.mcqMine = M.mine;
    if (keys.indexOf("ai") !== -1) o.mcqAI = M.ai;
    chrome.storage.local.set(o, function () { if (chrome.runtime.lastError) toast("Not saved: " + chrome.runtime.lastError.message); });
  }
  function toast(msg) {
    var t = document.getElementById("toast");
    if (!t) return;
    t.textContent = msg; t.classList.add("on");
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove("on"); }, 1600);
  }

  /* ---------- session building ---------- */
  // Order: unseen first, then last-answered-wrong, then least recently seen.
  // At most 3 generated questions per card per session, to keep variety.
  function buildSession(src, topic, n, mode) {
    var pool = filterPool(src, topic);
    if (mode === "missed") pool = pool.filter(function (q) { var s = M.stats[q.id]; return s && s.r === 0; });
    if (mode === "due") pool = pool.filter(isDue);
    var scored = pool.map(function (q) {
      var s = M.stats[q.id];
      var bucket = !s ? 0 : (s.r === 0 ? 1 : 2);
      return { q: q, b: bucket, t: s ? s.t : 0, rnd: Math.random() };
    });
    scored.sort(function (x, y) { return x.b - y.b || (x.b === 2 ? x.t - y.t : 0) || x.rnd - y.rnd; });
    var perCard = {}, picked = [], rest = [];
    scored.forEach(function (e) {
      var k = e.q.card || e.q.id;
      if (picked.length < n && (e.q.src !== "gen" || (perCard[k] || 0) < 3)) { picked.push(e.q); perCard[k] = (perCard[k] || 0) + 1; }
      else rest.push(e.q);
    });
    while (picked.length < n && rest.length) picked.push(rest.shift());
    return shuffle(picked).map(materialize).map(function (q) {
      // Shuffle option order for display; remember where the answer went.
      var order = shuffle(q.o.map(function (_, i) { return i; }));
      return { q: q, order: order, answer: order.indexOf(q.a) };
    });
  }

  /* ---------- mistakes deck (spaced review) ----------
   * A wrong answer puts the question in the deck (box 0, due tomorrow). Each
   * correct answer when it comes back moves it up a box: due again in 1, 3,
   * 7, 14, then 30 days; after that it leaves the deck. Wrong again → box 0. */
  var DAY = 86400000, BOX_DAYS = [1, 3, 7, 14, 30];
  function dayKey(t) { var d = new Date(t); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function record(q, ok) {
    var s = M.stats[q.id] = M.stats[q.id] || { s: 0, c: 0 };
    var now = Date.now();
    var dk = dayKey(now), dd = M.days[dk] = M.days[dk] || { n: 0, c: 0 };
    dd.n++; if (ok) dd.c++;
    chrome.storage.local.set({ olDays: M.days });
    s.s++; if (ok) s.c++; s.r = ok ? 1 : 0; s.t = now;
    if (!ok) { s.box = 0; s.due = now + DAY; }
    else if (s.box !== undefined) {
      s.box++;
      if (s.box >= BOX_DAYS.length) { delete s.box; delete s.due; }
      else s.due = now + BOX_DAYS[s.box] * DAY;
    }
  }
  function inDeck(q) { var s = M.stats[q.id]; return !!(s && s.box !== undefined); }
  function isDue(q) { var s = M.stats[q.id]; return !!(s && s.box !== undefined && s.due <= Date.now()); }

  // Accuracy by topic and (for AI questions) by book, from all answers so far.
  function dashboard() {
    var byT = {}, byB = {};
    allQuestions().forEach(function (q) {
      var s = M.stats[q.id];
      if (!s || !s.s) return;
      var t = byT[q.topic] = byT[q.topic] || { n: 0, c: 0, deck: 0 };
      t.n += s.s; t.c += s.c; if (s.box !== undefined) t.deck++;
      if (q.ref) {
        var bk = String(q.ref).split(" — ")[0].split(/ p\. | · /)[0].slice(0, 40);
        var b = byB[bk] = byB[bk] || { n: 0, c: 0 };
        b.n += s.s; b.c += s.c;
      }
    });
    var rows = function (o) {
      return Object.keys(o).filter(function (k) { return o[k].n >= 3; })
        .map(function (k) { return { k: k, n: o[k].n, c: o[k].c, deck: o[k].deck || 0, p: Math.round(100 * o[k].c / o[k].n) }; })
        .sort(function (a, b) { return a.p - b.p || b.n - a.n; });
    };
    return { topics: rows(byT), books: rows(byB) };
  }
  function dashHtml() {
    var d = dashboard();
    if (!d.topics.length) return '';
    var bar = function (r, attr) {
      var col = r.p >= 80 ? "good" : r.p >= 60 ? "mid" : "low";
      return '<tr><td>' + (attr ? '<button class="link" ' + attr + '="' + esc(r.k) + '" title="Quiz this topic">' + esc(r.k) + '</button>' : esc(r.k)) + '</td>' +
        '<td class="dbar"><i class="' + col + '" style="width:' + r.p + '%"></i></td><td>' + r.p + '%</td><td class="muted">' + r.c + '/' + r.n + '</td></tr>';
    };
    return '<details class="mcqdash" open><summary><b>📊 Your weak spots</b> <span class="muted">(weakest first · tap a topic to drill it)</span></summary>' +
      '<table class="dash">' + d.topics.map(function (r) { return bar(r, "data-drill"); }).join("") + '</table>' +
      (d.books.length ? '<div class="muted dashsub">By book (AI questions)</div><table class="dash">' + d.books.map(function (r) { return bar(r); }).join("") + '</table>' : '') +
      '</details>';
  }

  /* ---------- rendering ---------- */
  function topics() {
    var t = {};
    allQuestions().forEach(function (q) { t[q.topic] = (t[q.topic] || 0) + 1; });
    return Object.keys(t).sort();
  }
  function counts() {
    var c = { bank: BANK.length, gen: GEN.length, user: 0, seen: 0, correct: 0, missed: 0 };
    Object.keys(M.packs).forEach(function (n) { c.user += (M.packs[n] || []).length; });
    c.user += M.mine.length;
    c.ai = M.ai.length;
    Object.keys(M.stats).forEach(function (k) { var s = M.stats[k]; c.seen += s.s; c.correct += s.c; if (s.r === 0) c.missed++; });
    c.deck = 0; c.due = 0;
    allQuestions().forEach(function (q) { if (inDeck(q)) { c.deck++; if (isDue(q)) c.due++; } });
    return c;
  }

  function renderHome() {
    aiState.open = false;
    var c = counts(), total = c.bank + c.gen + c.user + c.ai;
    var tps = topics();
    var pct = c.seen ? Math.round(100 * c.correct / c.seen) : 0;
    var last = M.history.slice(-5).reverse();
    root.innerHTML =
      '<div class="mcqhead"><b>' + total + '</b> questions · ' + c.bank + ' clinical vignettes · ' + c.gen + ' generated from cards' +
      (c.user ? ' · ' + c.user + ' yours/imported' : '') + (c.ai ? ' · ' + c.ai + ' AI from your sources' : '') + '</div>' +
      '<div class="aitip">✨ <b>Make questions:</b> type in the bar above, e.g. <i>“10 questions from Apley about osteomyelitis”</i>.' +
      ' <button class="link" id="mcqAI">Advanced maker (pick exact pages, paste text, a card) →</button></div>' +
      '<div class="mcqopts">' +
      '<label>Source<select id="mcqSrc"><option value="all">All sources</option><option value="bank">Clinical vignettes</option><option value="gen">Generated from cards</option><option value="user">My questions &amp; packs</option><option value="ai">AI-generated (from your sources)</option></select></label>' +
      '<label>Topic<select id="mcqTopic"><option>All</option>' + tps.map(function (t) { return "<option>" + esc(t) + "</option>"; }).join("") + '</select></label>' +
      '<label>Length<select id="mcqLen"><option>10</option><option selected>20</option><option>50</option></select></label>' +
      '<label>Mode<select id="mcqMode"><option value="new">New &amp; mixed (practice)</option><option value="exam">⏱ Exam: timed, answers at the end</option><option value="due">Mistakes due today (' + c.due + ')</option><option value="missed">All missed (' + c.missed + ')</option></select></label>' +
      '</div>' +
      (c.deck ? '<button id="mcqDue" class="deckbtn"' + (c.due ? '' : ' disabled') + '>🔁 Mistakes deck: <b>' + c.due + '</b> due today<small>' + c.deck + ' in the deck · each comes back after 1, 3, 7, 14, 30 days until you get it right every time</small></button>' : '') +
      '<div class="row"><button id="mcqStart" class="primary">Start</button><button id="mcqGen" title="Rebuild generated questions from the current cards and start a fresh set">↻ Generate new set</button></div>' +
      '<div class="muted mcqstat">' + (c.seen ? ('Answered ' + c.seen + ' · ' + pct + '% correct overall · ' + Object.keys(M.stats).length + ' different questions seen') : 'No questions answered yet.') + '</div>' +
      dashHtml() + notesHtml() +
      (last.length ? '<div class="mcqhist"><b>Recent sessions</b><ul>' + last.map(function (h) {
        return '<li>' + new Date(h.t).toLocaleDateString() + ' — ' + (h.exam ? '⏱ exam ' : '') + h.c + '/' + h.n + ' (' + Math.round(100 * h.c / h.n) + '%) · ' + esc(h.topic) + '</li>';
      }).join("") + '</ul></div>' : '') +
      manageHtml();
    var pref = M.pref || {};
    if (pref.src) root.querySelector("#mcqSrc").value = pref.src;
    if (pref.topic && tps.indexOf(pref.topic) !== -1) root.querySelector("#mcqTopic").value = pref.topic;
    if (pref.len) root.querySelector("#mcqLen").value = pref.len;
    if (pref.mode && pref.mode !== "due" && pref.mode !== "missed") root.querySelector("#mcqMode").value = pref.mode;
  }

  function manageHtml() {
    var packNames = Object.keys(M.packs);
    var cardOpts = CARDS.slice().sort(function (a, b) { return a.title.localeCompare(b.title); })
      .map(function (c) { return '<option value="' + esc(c.id) + '">' + esc(c.title) + '</option>'; }).join("");
    return '<details class="mcqmanage"><summary>Manage questions — import packs, write your own</summary>' +
      '<p class="muted">Import a JSON question pack (from a colleague, your program, or one you wrote). Format: see QUESTIONS.md in the extension folder.</p>' +
      '<label class="file">Import pack (.json)<input type="file" id="mcqImport" accept=".json,application/json"></label>' +
      (packNames.length ? '<ul class="mcqpacks">' + packNames.map(function (n) {
        return '<li><b>' + esc(n) + '</b> — ' + M.packs[n].length + ' questions <button class="link" data-delpack="' + esc(n) + '">Remove</button></li>';
      }).join("") + '</ul>' : '<p class="muted">No packs imported.</p>') +
      '<h4>Write your own question</h4>' +
      '<form id="mcqForm" class="mcqform">' +
      '<textarea name="q" rows="3" placeholder="Question stem" required maxlength="1200"></textarea>' +
      [0, 1, 2, 3, 4].map(function (i) {
        return '<label class="opt"><input type="radio" name="a" value="' + i + '"' + (i === 0 ? " checked" : "") + ' title="Correct answer"> ' + LETTERS[i] +
          ' <input name="o' + i + '" placeholder="Option ' + LETTERS[i] + (i < 2 ? ' (required)' : ' (optional)') + '"' + (i < 2 ? " required" : "") + ' maxlength="400"></label>';
      }).join("") +
      '<textarea name="x" rows="2" placeholder="Explanation (optional)" maxlength="1500"></textarea>' +
      '<label>Link to card <select name="card"><option value="">(none)</option>' + cardOpts + '</select></label>' +
      '<button class="primary">Add question</button> <span class="muted">Select the radio button next to the correct option.</span>' +
      '</form>' +
      '<p class="muted">You have ' + M.mine.length + ' question' + (M.mine.length === 1 ? '' : 's') + ' of your own.</p>' +
      '<div class="row"><button id="mcqExport"' + (M.mine.length + M.ai.length ? "" : " disabled") + '>Export my + AI questions as a pack</button>' +
      (M.ai.length ? '<button id="mcqClearAI">Delete AI questions (' + M.ai.length + ')</button>' : '') +
      (M.mine.length ? '<button id="mcqClearMine">Delete my questions</button>' : '') + '</div>' +
      '<div class="row"><button id="mcqReset">Reset MCQ statistics</button></div>' +
      '</details>';
  }

  /* ---------- explain more / bad question ---------- */
  var EXPLAIN_SPEC = {
    system: [
      "You are a senior orthopaedic surgeon teaching a resident who just answered an MCQ. Use ONLY the SOURCE (pages of the resident's textbook or an OrthoLens reference card).",
      "'explanation': 3-6 sentences: why the correct answer is right, the underlying principle, and a memory hook if the SOURCE supports one.",
      "'distractors': for each wrong option, one short line on why it is wrong (or 'not covered by the source').",
      "'quote': a verbatim phrase (at most 25 words) from the SOURCE supporting the answer. If the SOURCE does not cover it, say so in 'explanation' and leave quote empty. Do not add facts not in the SOURCE."
    ].join("\n"),
    schema: { type: "object", additionalProperties: false, required: ["explanation", "distractors", "quote"], properties: {
      explanation: { type: "string" }, quote: { type: "string" },
      distractors: { type: "array", items: { type: "object", additionalProperties: false, required: ["option", "why"], properties: { option: { type: "string" }, why: { type: "string" } } } } } }
  };
  // Book + PDF page index from a citation such as "Apley 9e — Infection, p. 33".
  function refPages(ref, books) {
    ref = String(ref || "");
    var b = (books || []).filter(function (x) { return ref.indexOf(x.label) === 0; })[0];
    if (!b) return null;
    var m = ref.match(/(PDF )?p\. (\d+)(?!.*p\. \d)/);
    if (!m) return null;
    var n = Number(m[2]), off = b.offset === null || b.offset === undefined || b.offset === "" ? 0 : Number(b.offset);
    var i = m[1] ? n - 1 : n - 1 - off;
    return { b: b, i: Math.max(0, Math.min(b.pages - 1, i)) };
  }
  function explainHtml(q) {
    var e = sess.explain && sess.explain[q.id];
    if (!e) return "";
    if (e.busy) return '<div class="qexp"><span class="spin"></span> Reading the source…</div>';
    if (e.err) return '<div class="qexp aierr">' + esc(e.err) + '</div>';
    return '<div class="qexp"><b>💬 Explanation</b><p>' + esc(e.explanation) + '</p>' +
      (e.distractors && e.distractors.length ? '<ul>' + e.distractors.map(function (d) { return '<li><b>' + esc(d.option) + '</b>: ' + esc(d.why) + '</li>'; }).join("") + '</ul>' : '') +
      (e.quote ? '<div class="mcqev">' + badge(e.check) + ' “' + esc(e.quote) + '”</div>' : '') +
      '<div class="muted">From ' + esc(e.from) + '</div></div>';
  }
  function explainMore() {
    var AI = window.OrthoLensAI, E = window.OrthoLensEbook, it = sess.list[sess.i], q = it.q;
    if (!AI || !AI.ready()) { toast("Set up an AI key first (MCQ → Make new questions with AI → AI settings)"); return; }
    sess.explain = sess.explain || {};
    var st = sess.explain[q.id] = { busy: true };
    renderQuestion();
    var keep = sess.i;
    var srcP = (E ? E.listBooks() : Promise.resolve([])).then(function (books) {
      var rp = refPages(q.ref, books);
      if (rp) return E.getPages(rp.b.id, Math.max(0, rp.i - 1), Math.min(rp.b.pages - 1, rp.i + 1)).then(function (pg) {
        return { text: pg.map(function (p) { return p.t; }).join("\n\n"), from: rp.b.label + " — " + E.pageLabel(rp.b, rp.i) };
      });
      var card = q.card && byId[q.card];
      if (card) { var cs = AI.cardSource(card); return { text: cs.text, from: "OrthoLens card: " + card.title + (cs.ref ? " (" + cs.ref + ")" : "") }; }
      // No page or card: find the topic in the books from the stem and correct answer.
      var words = (q.o[q.a] + " " + (q.topic || "")).replace(/[^\w\s-]/g, " ");
      if (books.length) return E.findTopic(books[0].id, words, 20000).then(function (r) {
        if (!r.clusters.length) return null;
        return E.partsFor(books[0].id, r.clusters.slice(0, 1), 20000).then(function (ps) { return ps[0] ? { text: ps[0].text, from: books[0].label + " — " + E.pageLabel(books[0], ps[0].from) } : null; });
      });
      return null;
    });
    srcP.then(function (src) {
      if (!src || src.text.length < 80) throw new Error("No source page found for this question, so OrthoLens can't explain it from your books.");
      var user = "SOURCE (" + src.from + "):\n<<<\n" + src.text.slice(0, 40000) + "\n>>>\n\nQuestion: " + q.q + "\n" +
        q.o.map(function (o, j) { return "  " + LETTERS[j] + ". " + o; }).join("\n") + "\nCorrect answer: " + LETTERS[q.a] + ". " + q.o[q.a] +
        (q.x ? "\nShort explanation already given: " + q.x : "");
      return AI.call(user, null, EXPLAIN_SPEC).then(function (r) {
        var d = JSON.parse(String(r.json).match(/\{[\s\S]*\}/)[0]);
        st.busy = false; st.explanation = d.explanation || ""; st.distractors = d.distractors || []; st.quote = d.quote || "";
        st.check = st.quote ? AI.checkEvidence(st.quote, src.text) : ""; st.from = src.from + " · " + r.model;
      });
    }).catch(function (err) { st.busy = false; st.err = err.message; })
      .then(function () { if (sess && sess.i === keep && sess.picked !== null) renderQuestion(); });
  }
  function badQuestion() {
    var q = sess.list[sess.i].q;
    if (!confirm("Remove this question? It won't come up again." + (q.src === "ai" ? " (It is deleted from your AI questions.)" : ""))) return;
    if (q.src === "ai") { M.ai = M.ai.filter(function (x) { return x.id !== q.id; }); save(["ai"]); }
    else if (q.src === "mine") { M.mine = M.mine.filter(function (x) { return x.id !== q.id; }); save(["mine"]); }
    M.hidden[q.id] = 1; chrome.storage.local.set({ mcqHidden: M.hidden });
    var s0 = M.stats[q.id]; if (s0) { delete s0.box; delete s0.due; save(["stats"]); }
    toast("Removed. Thanks, it won't come back.");
    var b = root.querySelector("#mcqBad"); if (b) { b.disabled = true; b.textContent = "👎 Removed"; }
  }

  function renderQuestion() {
    var it = sess.list[sess.i], q = it.q, done = sess.picked !== null;
    var card = q.card && byId[q.card];
    var html = '<div class="mcqprog"><span>Question ' + (sess.i + 1) + ' of ' + sess.list.length + '</span><span>Score ' + sess.correct + '/' + (sess.i + (done ? 1 : 0)) + '</span>' +
      '<button class="link" id="mcqQuit">End</button></div>' +
      '<div class="mcqbarfill"><i style="width:' + Math.round(100 * sess.i / sess.list.length) + '%"></i></div>' +
      '<div class="qcard mcq"><div class="mcqtag">' + esc(q.topic) + (q.src === "gen" ? ' · generated' : q.src === "bank" ? ' · vignette' : q.src === "pack" ? ' · pack' : q.src === "ai" ? ' · AI' : ' · yours') + '</div>' +
      (q.img ? '<img class="qimg" src="' + q.img + '" alt="Figure">' : '') +
      '<div class="q">' + esc(q.q).replace(/\n/g, "<br>") + '</div><ol class="mcqo">' +
      it.order.map(function (oi, pos) {
        var cls = "";
        if (done) { if (pos === it.answer) cls = "right"; else if (pos === sess.picked) cls = "wrong"; else cls = "dim"; }
        return '<li><button class="' + cls + '" data-pick="' + pos + '"' + (done ? " disabled" : "") + '><b>' + LETTERS[pos] + '</b><span>' + esc(q.o[oi]) + '</span></button></li>';
      }).join("") + '</ol>';
    if (done) {
      var ok = sess.picked === it.answer;
      html += '<div class="mcqx ' + (ok ? "ok" : "no") + '"><div class="big">' + (ok ? "✓ Correct" : "✗ Answer: " + LETTERS[it.answer]) + '</div>' +
        (q.x ? '<div>' + esc(q.x) + '</div>' : '') +
        (q.cap ? '<div class="qcap">🖼 Figure caption: ' + esc(q.cap) + '</div>' : '') +
        (q.ev ? '<div class="mcqev">' + badge(q.check) + ' “' + esc(q.ev) + '”</div>' : '') +
        (q.ref ? '<div class="mcqref">📚 ' + esc(q.ref) + '</div>' : '') +
        (card ? '<button class="link" data-open="' + esc(card.id) + '"' + (q.row ? ' data-row="' + esc(q.row) + '"' : '') + '>Open card: ' + esc(card.title) + ' →</button>' : '') +
        explainHtml(q) +
        '<div class="qtools"><button class="link" id="mcqExplain"' + (sess.explain && sess.explain[q.id] ? " hidden" : "") + '>💬 Explain more</button>' +
        '<button class="link" id="mcqBad" title="Remove this question: wrong, unclear or not useful">👎 Bad question</button></div></div>';
    }
    html += '</div><div class="qbtns">' + (done ? '<button class="primary" id="mcqNext">' + (sess.i + 1 < sess.list.length ? "Next (Enter)" : "See results") + '</button>' : '<span class="muted">Click an option or press 1–5 / A–E</span>') + '</div>';
    root.innerHTML = html;
  }

  function renderResults() {
    var n = sess.list.length, c = sess.correct, by = {};
    sess.results.forEach(function (r) { var b = by[r.topic] = by[r.topic] || { n: 0, c: 0 }; b.n++; if (r.ok) b.c++; });
    var wrong = sess.results.filter(function (r) { return !r.ok; });
    root.innerHTML = '<div class="qcard mcq"><div class="q">Session complete: ' + c + '/' + n + ' (' + (n ? Math.round(100 * c / n) : 0) + '%)</div>' +
      '<table class="mcqtbl"><tr><th>Topic</th><th>Score</th></tr>' + Object.keys(by).sort().map(function (t) {
        return '<tr><td>' + esc(t) + '</td><td>' + by[t].c + '/' + by[t].n + '</td></tr>';
      }).join("") + '</table>' +
      (wrong.length ? '<p class="muted">' + wrong.length + ' missed question' + (wrong.length === 1 ? '' : 's') + ' went into your mistakes deck (due again tomorrow) and are prioritized in new sessions.</p>' : '<p>Perfect score.</p>') +
      '</div><div class="qbtns"><button class="primary" id="mcqAgain">New session</button>' + (wrong.length ? '<button id="mcqRetry">Retry missed now</button>' : '') + '<button id="mcqHome">Back</button></div>';
  }

  /* ---------- actions ---------- */
  function start(mode, regenerate) {
    var src = root.querySelector("#mcqSrc"), topic = root.querySelector("#mcqTopic"), len = root.querySelector("#mcqLen"), md = root.querySelector("#mcqMode");
    var o = M.pref = {
      src: src ? src.value : (M.pref && M.pref.src) || "all",
      topic: topic ? topic.value : (M.pref && M.pref.topic) || "All",
      len: len ? len.value : (M.pref && M.pref.len) || "20"
    };
    if (regenerate) GEN = generate();
    mode = mode || (md ? md.value : "new");
    o.mode = mode;
    var exam = mode === "exam";
    var list = buildSession(o.src, o.topic, mode === "due" ? 200 : (Number(o.len) || 20), exam ? "new" : mode);
    if (!list.length) { toast(mode === "missed" || mode === "due" ? "No mistakes due for this filter" : "No questions for this filter"); return; }
    sess = { list: list, i: 0, picked: null, correct: 0, results: [], src: o.src, topic: o.topic + (mode === "due" ? " · mistakes deck" : "") };
    if (exam) startExam();
    else renderQuestion();
  }
  function startWith(ids) {
    var set = {}; ids.forEach(function (id) { set[id] = 1; });
    var list = allQuestions().filter(function (q) { return set[q.id]; });
    sess = { list: shuffle(list).map(materialize).map(function (q) { var order = shuffle(q.o.map(function (_, i) { return i; })); return { q: q, order: order, answer: order.indexOf(q.a) }; }),
      i: 0, picked: null, correct: 0, results: [], src: "retry", topic: "Retry" };
    renderQuestion();
  }
  function pick(pos) {
    if (sess && sess.exam) return examPick(pos);
    if (!sess || sess.picked !== null) return;
    var it = sess.list[sess.i];
    if (pos < 0 || pos >= it.order.length) return;
    sess.picked = pos;
    var ok = pos === it.answer;
    if (ok) sess.correct++;
    sess.results.push({ id: it.q.id, topic: it.q.topic, ok: ok });
    record(it.q, ok);
    save(["stats"]);
    renderQuestion();
  }
  function next() {
    if (!sess || sess.picked === null) return;
    sess.i++; sess.picked = null;
    if (sess.i < sess.list.length) return renderQuestion();
    M.history.push({ t: Date.now(), n: sess.list.length, c: sess.correct, src: sess.src, topic: sess.topic });
    if (M.history.length > 50) M.history = M.history.slice(-50);
    save(["history"]);
    renderResults();
  }
  function home() { stopTimer(); sess = null; renderHome(); }

  /* ---------- exam mode ----------
   * Timed (72 s per question, like OITE), no feedback until the end; you can
   * go back and change answers. Results: score, time, by topic and by book,
   * then every question with your answer, the key, explanation and source. */
  var EXAM_SEC = 72, timer = null;
  function stopTimer() { if (timer) { clearInterval(timer); timer = null; } }
  function startExam() {
    sess.exam = { start: Date.now(), limit: sess.list.length * EXAM_SEC * 1000, mine: sess.list.map(function () { return null; }), flag: {} };
    stopTimer();
    timer = setInterval(tick, 1000);
    renderExam();
  }
  function left() { return Math.max(0, sess.exam.start + sess.exam.limit - Date.now()); }
  function mmss(ms) { var t = Math.round(ms / 1000); return Math.floor(t / 60) + ":" + ("0" + (t % 60)).slice(-2); }
  function tick() {
    if (!sess || !sess.exam || sess.exam.done) return stopTimer();
    var el = document.getElementById("mcqTimer");
    var l = left();
    if (el) { el.textContent = "⏱ " + mmss(l); el.classList.toggle("low", l < 5 * 60000); }
    if (l <= 0) { toast("Time is up"); finishExam(); }
  }
  function renderExam() {
    var ex = sess.exam, it = sess.list[sess.i], q = it.q;
    var answered = ex.mine.filter(function (x) { return x !== null; }).length;
    root.innerHTML = '<div class="mcqprog"><span>⏱ Exam · Q ' + (sess.i + 1) + ' / ' + sess.list.length + '</span><span id="mcqTimer" class="timer">⏱ ' + mmss(left()) + '</span>' +
      '<button class="link" id="exFinish">Finish</button></div>' +
      '<div class="exgrid">' + sess.list.map(function (_, i) {
        return '<button data-exgo="' + i + '" class="' + (i === sess.i ? "cur " : "") + (ex.mine[i] !== null ? "done " : "") + (ex.flag[i] ? "flag" : "") + '">' + (i + 1) + '</button>';
      }).join("") + '</div>' +
      '<div class="qcard mcq">' + (q.img ? '<img class="qimg" src="' + q.img + '" alt="Figure">' : '') + '<div class="q">' + esc(q.q).replace(/\n/g, "<br>") + '</div><ol class="mcqo">' +
      it.order.map(function (oi, pos) {
        return '<li><button class="' + (ex.mine[sess.i] === pos ? "sel" : "") + '" data-pick="' + pos + '"><b>' + LETTERS[pos] + '</b><span>' + esc(q.o[oi]) + '</span></button></li>';
      }).join("") + '</ol></div>' +
      '<div class="qbtns"><button id="exPrev"' + (sess.i ? "" : " disabled") + '>← Prev</button>' +
      '<button id="exFlag">' + (ex.flag[sess.i] ? "⚑ Unflag" : "⚐ Flag") + '</button>' +
      (sess.i + 1 < sess.list.length ? '<button class="primary" id="exNext">Next →</button>' : '<button class="primary" id="exFinish2">Finish exam</button>') +
      '<span class="muted">' + answered + '/' + sess.list.length + ' answered</span></div>';
  }
  function examPick(pos) {
    var it = sess.list[sess.i];
    if (sess.exam.done || pos < 0 || pos >= it.order.length) return;
    sess.exam.mine[sess.i] = pos;
    renderExam();
  }
  function examGo(i) { if (i >= 0 && i < sess.list.length) { sess.i = i; renderExam(); } }
  function finishExam() {
    var ex = sess.exam;
    if (ex.done) return;
    var blank = ex.mine.filter(function (x) { return x === null; }).length;
    if (left() > 0 && blank && !confirm(blank + " question" + (blank === 1 ? " is" : "s are") + " unanswered. Finish anyway?")) return;
    ex.done = true; ex.used = Math.min(Date.now() - ex.start, ex.limit);
    stopTimer();
    sess.correct = 0; sess.results = [];
    sess.list.forEach(function (it, i) {
      var ok = ex.mine[i] === it.answer;
      if (ok) sess.correct++;
      sess.results.push({ id: it.q.id, topic: it.q.topic, ok: ok });
      record(it.q, ok);
    });
    save(["stats"]);
    M.history.push({ t: Date.now(), n: sess.list.length, c: sess.correct, src: sess.src, topic: sess.topic, exam: 1, sec: Math.round(ex.used / 1000) });
    if (M.history.length > 50) M.history = M.history.slice(-50);
    save(["history"]);
    renderExamResults();
  }
  function renderExamResults() {
    var ex = sess.exam, n = sess.list.length, c = sess.correct, byT = {}, byB = {};
    sess.list.forEach(function (it, i) {
      var ok = ex.mine[i] === it.answer, q = it.q;
      var t = byT[q.topic] = byT[q.topic] || { n: 0, c: 0 }; t.n++; if (ok) t.c++;
      var bk = q.ref ? String(q.ref).split(" — ")[0].split(/ p\. | · /)[0].slice(0, 40) : (q.src === "bank" ? "Vignette bank" : q.src === "gen" ? "OrthoLens cards" : "Your questions");
      var b = byB[bk] = byB[bk] || { n: 0, c: 0 }; b.n++; if (ok) b.c++;
    });
    var tbl = function (o, h) {
      return '<table class="mcqtbl"><tr><th>' + h + '</th><th>Score</th></tr>' + Object.keys(o).sort(function (a, b) { return o[a].c / o[a].n - o[b].c / o[b].n; }).map(function (k) {
        return '<tr><td>' + esc(k) + '</td><td>' + o[k].c + '/' + o[k].n + ' (' + Math.round(100 * o[k].c / o[k].n) + '%)</td></tr>';
      }).join("") + '</table>';
    };
    var wrong = sess.results.filter(function (r) { return !r.ok; }).length;
    root.innerHTML = '<div class="qcard mcq"><div class="q">⏱ Exam result: ' + c + '/' + n + ' (' + Math.round(100 * c / n) + '%)</div>' +
      '<div class="muted">Time used ' + mmss(ex.used) + ' of ' + mmss(ex.limit) + ' · ' + Math.round(ex.used / 1000 / n) + ' s per question (OITE pace ≈ 72 s)</div>' +
      tbl(byT, "Topic") + tbl(byB, "Source") +
      (wrong ? '<p class="muted">' + wrong + ' missed question' + (wrong === 1 ? '' : 's') + ' went into your mistakes deck.</p>' : '') + '</div>' +
      '<h4>Review every question</h4>' +
      sess.list.map(function (it, i) {
        var q = it.q, me = ex.mine[i], ok = me === it.answer;
        return '<details class="exrev ' + (ok ? "ok" : "no") + '"' + (ok ? "" : " open") + '><summary>' + (ok ? "✓" : "✗") + ' ' + (i + 1) + '. ' + esc(q.q.length > 90 ? q.q.slice(0, 90) + "…" : q.q) + '</summary>' +
          (q.img ? '<img class="qimg" src="' + q.img + '" alt="Figure">' : '') +
          '<div class="q">' + esc(q.q).replace(/\n/g, "<br>") + '</div><ol class="mcqo">' + it.order.map(function (oi, pos) {
            var cls = pos === it.answer ? "right" : pos === me ? "wrong" : "dim";
            return '<li><button class="' + cls + '" disabled><b>' + LETTERS[pos] + '</b><span>' + esc(q.o[oi]) + '</span></button></li>';
          }).join("") + '</ol>' +
          (me === null ? '<div class="muted">Not answered</div>' : '') +
          (q.x ? '<div class="airvx">' + esc(q.x) + '</div>' : '') +
          (q.ev ? '<div class="mcqev">' + badge(q.check) + ' “' + esc(q.ev) + '”</div>' : '') +
          (q.ref ? '<div class="mcqref">📚 ' + esc(q.ref) + '</div>' : '') + '</details>';
      }).join("") +
      '<div class="qbtns"><button class="primary" id="mcqAgain">New session</button>' + (wrong ? '<button id="mcqRetry">Retry missed now</button>' : '') + '<button id="mcqHome">Back</button></div>';
  }

  function importPack(file) {
    file.text().then(function (txt) {
      var d = JSON.parse(txt);
      var list = Array.isArray(d) ? d : d.questions;
      if (!Array.isArray(list)) throw new Error("Expected a JSON array or {\"name\", \"questions\": [...]}");
      var name = String((d && d.name) || file.name.replace(/\.json$/i, "")).slice(0, 60) || "Pack";
      var good = [], bad = 0;
      list.slice(0, 5000).forEach(function (q, i) {
        var n = normalize(q, "pack");
        if (!n) { bad++; return; }
        n.id = "p:" + hash(name) + ":" + (q.id ? String(q.id).slice(0, 40) : hash(n.q + n.o.join("|")));
        n.src = "pack";
        good.push(n);
      });
      if (!good.length) throw new Error("No valid questions found");
      M.packs[name] = good;
      save(["packs"]);
      toast("Imported " + good.length + " questions" + (bad ? " (" + bad + " skipped)" : ""));
      renderHome();
    }).catch(function (err) { toast("Import failed: " + err.message); });
  }
  function addMine(form) {
    var f = form.elements, o = [], map = {};
    for (var i = 0; i < 5; i++) { var v = f["o" + i].value.trim(); if (v) { map[i] = o.length; o.push(v); } }
    var a = Number(form.querySelector('input[name="a"]:checked').value);
    if (map[a] === undefined) { toast("The option marked correct is empty"); return; }
    var q = normalize({ q: f.q.value, o: o, a: map[a], x: f.x.value, card: f.card.value || null }, "mine");
    if (!q) { toast("Need a question and at least 2 options"); return; }
    q.id = "m:" + Date.now().toString(36);
    q.src = "mine";
    M.mine.push(q);
    save(["mine"]);
    toast("Question added");
    renderHome();
    var det = root.querySelector(".mcqmanage"); if (det) det.open = true;
  }
  function exportMine() {
    var pack = { name: "My OrthoLens questions", questions: M.mine.concat(M.ai).map(function (q) { return { id: q.id, topic: q.topic, card: q.card || undefined, q: q.q, o: q.o, a: q.a, x: q.x, ref: q.ref }; }) };
    var blob = new Blob([JSON.stringify(pack, null, 2)], { type: "application/json" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "ortholens-my-questions.json";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }

  function onClick(e) {
    var t = e.target.closest("button, [data-open]");
    if (!t || !root.contains(t)) return;
    if (t.dataset.pick !== undefined) return pick(Number(t.dataset.pick));
    if (t.dataset.open) { if (window.OrthoLensOpenCard) window.OrthoLensOpenCard(t.dataset.open, t.dataset.row || null); return; }
    if (t.dataset.delpack) {
      if (!confirm("Remove the pack \"" + t.dataset.delpack + "\"?")) return;
      delete M.packs[t.dataset.delpack]; save(["packs"]); renderHome(); return;
    }
    if (t.dataset.aiAct) return aiAction(t.dataset.aiAct, t);
    if (t.dataset.exgo !== undefined) return examGo(Number(t.dataset.exgo));
    if (t.dataset.note) { var sn = M.notes.filter(function (x) { return x.id === t.dataset.note; })[0]; if (sn) { askState = null; aiState.open = true; renderNote(sn, true); } return; }
    if (t.dataset.drill) {
      M.pref = Object.assign({}, M.pref || {}, { topic: t.dataset.drill, src: "all" });
      var tp = root.querySelector("#mcqTopic"), sr = root.querySelector("#mcqSrc"), md0 = root.querySelector("#mcqMode");
      if (tp) tp.value = t.dataset.drill; if (sr) sr.value = "all"; if (md0) md0.value = "new";
      return start("new");
    }
    if (t.dataset.ebHit !== undefined) {
      readAIForm();
      var bh = ebBook(), hi = Number(t.dataset.ebHit);
      aiState.eb.from = String(Math.max(1, hi)); aiState.eb.to = String(Math.min(bh.pages, hi + 5)); aiState.eb.chap = "";
      return renderAI();
    }
    switch (t.id) {
      case "mcqAI": return renderAI();
      case "mcqClearAI":
        if (confirm("Delete all " + M.ai.length + " AI-generated questions?")) { M.ai = []; save(["ai"]); renderHome(); }
        return;
      case "mcqStart": return start();
      case "mcqExplain": return explainMore();
      case "mcqBad": return badQuestion();
      case "mcqDue": var sr2 = root.querySelector("#mcqSrc"), tp2 = root.querySelector("#mcqTopic"); if (sr2) sr2.value = "all"; if (tp2) tp2.value = "All"; return start("due");
      case "exPrev": return examGo(sess.i - 1);
      case "exNext": return examGo(sess.i + 1);
      case "exFlag": sess.exam.flag[sess.i] = !sess.exam.flag[sess.i]; return renderExam();
      case "exFinish": case "exFinish2": return finishExam();
      case "mcqGen": toast("Generated " + generate().length + " questions from " + CARDS.length + " cards"); return start("new", true);
      case "mcqNext": return next();
      case "mcqQuit": if (sess && sess.exam) return finishExam(); if (sess && sess.results.length) { sess.list = sess.list.slice(0, sess.results.length); sess.i = sess.list.length - 1; sess.picked = 0; return next(); } return home();
      case "mcqAgain": return start("new");
      case "mcqRetry": return startWith(sess.results.filter(function (r) { return !r.ok; }).map(function (r) { return r.id; }));
      case "mcqHome": return home();
      case "mcqExport": return exportMine();
      case "mcqClearMine":
        if (confirm("Delete all " + M.mine.length + " of your own questions?")) { M.mine = []; save(["mine"]); renderHome(); }
        return;
      case "mcqReset":
        if (confirm("Reset all MCQ statistics and history?")) { M.stats = {}; M.history = []; save(["stats", "history"]); renderHome(); }
        return;
    }
  }

  function onKey(e) {
    if (!root || !sess) return;
    var sec = document.getElementById("mcq");
    if (!sec || !sec.classList.contains("on")) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    var k = e.key.toUpperCase();
    if (sess.exam) {
      if (sess.exam.done) return;
      var ep = /^[1-5]$/.test(k) ? Number(k) - 1 : LETTERS.indexOf(k);
      if (k.length === 1 && ep !== -1) { e.preventDefault(); return examPick(ep); }
      if (e.key === "ArrowRight" || e.key === "Enter") { e.preventDefault(); return examGo(sess.i + 1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); return examGo(sess.i - 1); }
      return;
    }
    if (sess.picked === null) {
      var pos = /^[1-5]$/.test(k) ? Number(k) - 1 : LETTERS.indexOf(k);
      if (k.length === 1 && pos !== -1) { e.preventDefault(); pick(pos); }
    } else if (e.key === "Enter" || e.key === " " || e.key === "ArrowRight") {
      if (sess.i < sess.list.length) { e.preventDefault(); next(); }
    }
  }


  /* =====================================================================
   * AI question writer UI (see ai.js)
   * ===================================================================== */
  var BOOKS = ["Rockwood & Green 10e", "Apley 9e", "Salter 3e", "AO Surgery Reference", "Other source"];
  var aiState = { open: false, mode: "ebook", progress: "",
    eb: { books: null, id: "", from: "", to: "", query: "", hits: null, chap: "", sec: "", adding: null, addCtrl: null, addErr: "" }, card: "", text: "", book: BOOKS[0], where: "", topic: "", n: "10", level: "mixed", focus: "", busy: false, review: null, error: "", ctrl: null };

  function badge(check) {
    if (check === "found") return '<span class="ev ok" title="This phrase was found word-for-word in the source">✓ in source</span>';
    if (check === "partial") return '<span class="ev part" title="Most words of this phrase are in the source; check it">≈ partly matched</span>';
    if (check === "missing") return '<span class="ev bad" title="This phrase was not found in the source; check before trusting">⚠ not found in source</span>';
    return "";
  }
  function vbadge(q) {
    if (q.vcheck === "ok") return '<div class="vchk ok">✔ Double-checked: one clear answer</div>';
    if (q.vcheck === "fixed") return '<div class="vchk fix">🛠 ' + esc(q.vnote) + '</div>';
    if (q.vcheck === "rejected") return '<div class="vchk bad">✗ Checker: ' + esc(q.vnote) + '</div>';
    if (q.vcheck === "error") return '<div class="vchk fix">' + esc(q.vnote) + '</div>';
    return "";
  }
  function cardOptionsGrouped(sel) {
    var g = {};
    CARDS.forEach(function (c) { (g[c.category || "Other"] = g[c.category || "Other"] || []).push(c); });
    return Object.keys(g).sort().map(function (cat) {
      return '<optgroup label="' + esc(cat) + '">' + g[cat].sort(function (a, b) { return a.title.localeCompare(b.title); }).map(function (c) {
        return '<option value="' + esc(c.id) + '"' + (c.id === sel ? " selected" : "") + '>' + esc(c.title) + '</option>';
      }).join("") + '</optgroup>';
    }).join("");
  }
  function settingsHtml(open) {
    var AI = window.OrthoLensAI, c = AI.config();
    return '<details class="aiset"' + (open ? " open" : "") + '><summary>⚙ AI settings' + (AI.ready() ? ' — ' + (c.provider === "gemini" ? "Gemini" : "Claude") + ' ✓' : ' — not set up') + '</summary>' +
      '<div class="aiprov"><label><input type="radio" name="aiProv" value="claude"' + (c.provider !== "gemini" ? " checked" : "") + '> Claude (Anthropic)</label>' +
      '<label><input type="radio" name="aiProv" value="gemini"' + (c.provider === "gemini" ? " checked" : "") + '> Gemini (Google)</label></div>' +
      '<div class="aiclaude"' + (c.provider === "gemini" ? ' hidden' : '') + '>' +
      '<label>Claude API key<input type="password" id="aiClaudeKey" autocomplete="off" placeholder="sk-ant-…" value="' + esc(c.claudeKey) + '"></label>' +
      '<label>Model<select id="aiClaudeModel">' + AI.CLAUDE_MODELS.map(function (m) { return '<option value="' + m[0] + '"' + (m[0] === c.claudeModel ? " selected" : "") + '>' + esc(m[1]) + '</option>'; }).join("") + '</select></label>' +
      '<p class="muted">Get a key at console.anthropic.com → API keys.</p></div>' +
      '<div class="aigemini"' + (c.provider === "gemini" ? '' : ' hidden') + '>' +
      '<label>Gemini API key<input type="password" id="aiGeminiKey" autocomplete="off" placeholder="AIza…" value="' + esc(c.geminiKey) + '"></label>' +
      '<label>Model<input id="aiGeminiModel" value="' + esc(c.geminiModel) + '" placeholder="' + esc(AI.GEMINI_DEFAULT) + '"></label>' +
      '<p class="muted">Get a key at aistudio.google.com → Get API key. Type any Gemini model your key can use.</p></div>' +
      '<details class="aibackup"' + (c.backup ? " open" : "") + '><summary>Backup provider (optional, used automatically when the main one hits its limit)</summary>' +
      '<label>Provider<select id="aiBackup"><option value="">None</option>' + Object.keys(AI.BACKUPS).map(function (k) {
        return '<option value="' + k + '"' + (c.backup === k ? " selected" : "") + '>' + esc(AI.BACKUPS[k].name) + '</option>';
      }).join("") + '</select></label>' +
      '<label>API key<input type="password" id="aiBackupKey" autocomplete="off" value="' + esc(c.backupKey || "") + '"></label>' +
      '<label>Model<input id="aiBackupModel" value="' + esc(c.backupModel || "") + '" placeholder="' + esc(c.backup ? AI.BACKUPS[c.backup].model : "default for the provider") + '"></label>' +
      '<p class="muted">' + (c.backup ? "Get a key at " + esc(AI.BACKUPS[c.backup].keyUrl) + ". " : "") + 'Free tiers have daily limits, may use what you send for training, and their open models write weaker questions than Claude or Gemini, so keep the double-check on. Most can\'t do image questions.</p></details>' +
      '<label class="aichk"><input type="checkbox" id="aiVerify"' + (c.verify !== "off" ? " checked" : "") + '> Double-check every set with a second AI pass (catches two-right-answer and wrong-key questions; costs about 1.5–2× per set)</label>' +
      '<button data-ai-act="saveKey" class="primary">Save settings</button>' +
      '<p class="muted">Your key is stored only on this device (not synced, not in backups). Text you send goes straight from your browser to Anthropic or Google and is billed to your account. OrthoLens has no server.</p>' +
      '</details>';
  }

  // Guess a topic (card category) from a chapter title or search words.
  var TOPIC_WORDS = [
    ["Pediatrics", /child|paediatric|pediatric|physis|physeal|infant|juvenile|adolescent|perthes|clubfoot|dysplasia of the hip|slipped/i],
    ["Spine", /spine|spinal|cervical|thoracolumbar|vertebra|sacr|cord/i],
    ["Hip & pelvis", /pelvi|acetab|hip|femoral neck|intertroch|subtroch|femoral head/i],
    ["Foot & ankle", /ankle|foot|talus|talar|calcan|lisfranc|metatars|pilon|plafond/i],
    ["Hand & wrist", /hand|wrist|carpal|scaphoid|metacarp|phalan|finger|thumb|distal radius/i],
    ["Upper limb", /shoulder|humer|elbow|forearm|clavic|scapul|radial head|olecranon|ulna|radius/i],
    ["Lower limb", /knee|tibia|femur|femoral shaft|patell|fibula|distal femur/i],
    ["Sports", /ligament|menisc|sport|arthroscop|instability/i],
    ["General", /infection|osteomyel|tumou?r|sarcoma|healing|nonunion|bone graft|polytrauma|shock|embol/i]
  ];
  function guessTopic(text) {
    for (var i = 0; i < TOPIC_WORDS.length; i++) if (TOPIC_WORDS[i][1].test(text || "")) return TOPIC_WORDS[i][0];
    return "";
  }

  function ebBook() {
    var eb = aiState.eb;
    return (eb.books || []).filter(function (b) { return b.id === eb.id; })[0] || null;
  }
  function loadBooks(then) {
    var go = function () {
      window.OrthoLensEbook.listBooks().then(function (list) {
        var eb = aiState.eb;
        eb.books = list.filter(function (b) { return b.complete; });
        if (!ebBook() && eb.books.length) { eb.id = eb.books[0].id; eb.from = ""; eb.to = ""; eb.hits = null; eb.chap = ""; }
        if (then) then(); else if (aiState.open && !aiState.review) renderAI();
      }).catch(function (err) { aiState.eb.books = []; aiState.eb.addErr = "Ebook storage error: " + err.message; renderAI(); });
    };
    if (window.OrthoLensEbook) go(); else window.addEventListener("ortholens-ebook-ready", go, { once: true });
  }

  function ebookHtml() {
    var E = window.OrthoLensEbook, eb = aiState.eb;
    if (!E || eb.books === null) { loadBooks(); return '<div class="muted">Loading your ebooks…</div>'; }
    var b = ebBook(), h = "";
    if (eb.adding) {
      var pct = eb.adding.total ? Math.round(100 * eb.adding.done / eb.adding.total) : 0;
      return '<div class="ebadd"><b>Reading ' + esc(eb.adding.name) + '</b><div class="mcqbarfill"><i id="ebBar" style="width:' + pct + '%"></i></div>' +
        '<div class="muted" id="ebProg">' + (eb.adding.total ? 'Page ' + eb.adding.done + ' of ' + eb.adding.total : 'Opening the PDF…') + '</div>' +
        '<p class="muted">This happens once per book. A 3,600-page book takes a few minutes. The text stays on this device.</p>' +
        '<button data-ai-act="ebAddCancel">Cancel</button></div>';
    }
    h += '<div class="row ebrow">' + (eb.books.length ? '<select id="ebBook">' + eb.books.map(function (x) {
      return '<option value="' + esc(x.id) + '"' + (x.id === eb.id ? " selected" : "") + '>' + esc(x.label) + ' (' + x.pages + ' pages)</option>';
    }).join("") + '</select>' : '') +
      '<label class="filebtn">+ Add PDF<input type="file" id="ebFile" accept=".pdf,application/pdf"></label></div>';
    if (eb.addErr) h += '<div class="aierr">' + esc(eb.addErr) + '</div>';
    if (!b) return h + '<p class="muted">Add your Rockwood, Apley or Salter PDF (or any orthopaedic PDF you own). OrthoLens reads its text once and keeps it on this device, so you can pick a chapter or search it here.</p>';
    if (b.scanned) h += '<div class="aierr">This PDF has almost no text layer (it looks scanned). Run OCR on it first (e.g. in Adobe Acrobat or a free OCR tool), then add it again.</div>';
    var mark = function (e) { var d = E.coveredFraction(b, e.from, e.to); return d >= 0.99 ? "  ✓" : d > 0 ? "  ◐" : ""; };
    var chaps = E.chapters(b);
    if (chaps.length) {
      var cur = chaps.filter(function (e) { return e.from + "-" + e.to === eb.chap; })[0] || null;
      h += '<label class="ebl">Chapter<select id="ebChap"><option value="">— choose a chapter —</option>' + chaps.map(function (e) {
        var v = e.from + "-" + e.to;
        return '<option value="' + v + '"' + (cur === e ? " selected" : "") + '>' + esc(e.title) + mark(e) + '</option>';
      }).join("") + '</select></label>';
      var secs = cur ? E.sections(b, cur) : [];
      if (secs.length) {
        var d0 = secs.reduce(function (m, e) { return Math.min(m, e.depth); }, 9);
        h += '<label class="ebl">Section (optional)<select id="ebSec"><option value="">Whole chapter</option>' + secs.map(function (e) {
          var v = e.from + "-" + e.to;
          return '<option value="' + v + '"' + (v === eb.sec ? " selected" : "") + '>' + new Array(e.depth - d0 + 1).join("\u00a0\u00a0\u00a0") + esc(e.title) + mark(e) + '</option>';
        }).join("") + '</select></label>';
      }
    }
    h += '<div class="ebsearch"><input id="ebQ" placeholder="Search this book, e.g. tibial plateau" value="' + esc(eb.query) + '"><button data-ai-act="ebSearch">Search</button></div>';
    if (eb.hits) {
      h += eb.hits.length ? '<ul class="ebhits">' + eb.hits.map(function (x) {
        var wh = E.where(b, x.i);
        return '<li><button class="link" data-eb-hit="' + x.i + '"><b>' + esc(E.pageLabel(b, x.i)) + '</b>' + (wh ? ' · ' + esc(wh.slice(0, 90)) : '') + '</button><div class="muted">' + esc(x.snippet) + '</div></li>';
      }).join("") + '</ul>' : '<p class="muted">No pages contain all of those words.</p>';
    }
    h += '<div class="ebpages">PDF pages <input id="ebFrom" type="number" min="1" max="' + b.pages + '" value="' + esc(eb.from) + '"> to <input id="ebTo" type="number" min="1" max="' + b.pages + '" value="' + esc(eb.to) + '"></div>';
    var f = Number(eb.from) - 1, t = Number(eb.to) - 1;
    if (eb.from && eb.to && t >= f) {
      var wh0 = E.where(b, f), used = E.coveredFraction(b, f, t);
      h += '<div class="muted ebinfo">' + (t - f + 1) + ' pages · cited as ' + esc(b.label + " — " + (wh0 ? wh0 + ", " : "") + E.pageLabel(b, f)) +
        (used ? ' · ' + Math.round(100 * used) + '% already used for questions (new sets prefer unused pages)' : '') + '</div>';
    }
    if (!b.hasFile) h += '<label class="filebtn">🖼 Enable figures (for image questions): choose the same PDF<input type="file" id="ebAttach" accept=".pdf,application/pdf" hidden></label>';
    h += '<details class="ebset"><summary>Book settings</summary>' +
      '<label>Name used in citations<input id="ebLabel" value="' + esc(b.label) + '"></label>' +
      '<label>Printed page = PDF page + <input id="ebOffset" type="number" value="' + (b.offset === null || b.offset === undefined ? "" : esc(b.offset)) + '" placeholder="blank = cite PDF page"></label>' +
      '<p class="muted">Open the PDF on any page: if the PDF viewer shows page 777 and the book says 758, enter -19.</p>' +
      '<div class="row"><button data-ai-act="ebSave">Save</button><button data-ai-act="ebRemove">Remove this book</button></div></details>';
    return h;
  }

  function renderAI() {
    var AI = window.OrthoLensAI;
    if (!AI) { toast("AI module not loaded"); return; }
    aiState.open = true;
    if (aiState.review) return renderReview();
    var st = aiState, card = byId[st.card] || CARDS[0];
    if (!st.card) st.card = card.id;
    var cats = Object.keys(CARDS.reduce(function (o, c) { o[c.category || "General"] = 1; return o; }, {})).sort();
    root.innerHTML =
      '<div class="mcqprog"><b>✨ Make questions with AI</b><button class="link" data-ai-act="close">← Back</button></div>' +
      '<p class="muted">The AI may only use the source you give it. Each question quotes the line it came from, and OrthoLens checks that line is really in your source.</p>' +
      settingsHtml(!AI.ready()) +
      '<div class="aisrc">' +
      '<label class="aimode"><input type="radio" name="aiMode" value="ebook"' + (st.mode === "ebook" ? " checked" : "") + '> <b>From my ebook (PDF)</b><small>Add Rockwood, Apley or Salter once, then pick a chapter or search it. Citations get page numbers automatically.</small></label>' +
      '<div class="aibox" data-mode="ebook"' + (st.mode === "ebook" ? "" : " hidden") + '>' + (st.mode === "ebook" ? ebookHtml() : "") + '</div>' +
      '<label class="aimode"><input type="radio" name="aiMode" value="card"' + (st.mode === "card" ? " checked" : "") + '> <b>From an OrthoLens card</b><small>Content already checked against Rockwood, Apley, Salter, AO and PubMed</small></label>' +
      '<div class="aibox" data-mode="card"' + (st.mode === "card" ? "" : " hidden") + '><select id="aiCard">' + cardOptionsGrouped(st.card) + '</select>' +
      '<div class="muted aiwhere">' + esc((card.read || []).map(function (x) { return ((window.ORTHOLENS_BOOKS || {})[x[0]] || x[0]) + ": " + x[1]; }).join(" · ")) + '</div></div>' +
      '<label class="aimode"><input type="radio" name="aiMode" value="text"' + (st.mode === "text" ? " checked" : "") + '> <b>From my textbook or AO Surgery Reference</b><small>Paste a section, or highlight it in your PDF / on the AO page and right-click → "Make MCQs from selection"</small></label>' +
      '<div class="aibox" data-mode="text"' + (st.mode === "text" ? "" : " hidden") + '>' +
      '<textarea id="aiText" rows="7" placeholder="Paste one section (a few paragraphs to ~10 pages) from Rockwood & Green, Apley, Salter, or an AO Surgery Reference page…">' + esc(st.text) + '</textarea>' +
      '<div class="muted" id="aiLen">' + (st.text.length ? st.text.length + " characters" : "") + '</div>' +
      '<div class="aigrid"><label>Book<select id="aiBook">' + BOOKS.map(function (b) { return "<option" + (b === st.book ? " selected" : "") + ">" + esc(b) + "</option>"; }).join("") + '</select></label>' +
      '<label>Chapter / page / URL<input id="aiWhere" value="' + esc(st.where) + '" placeholder="e.g. Ch 53, p. 2650"></label></div>' +
      '</div></div>' +
      '<div class="aigrid"><label>How many<select id="aiN">' + ["5", "10", "20"].map(function (n) { return "<option" + (n === st.n ? " selected" : "") + ">" + n + "</option>"; }).join("") + '</select></label>' +
      '<label>Level<select id="aiLevel"><option value="mixed">Mixed</option><option value="junior">Junior resident</option><option value="board">Board / OITE</option></select></label>' +
      '<label' + (st.mode === "card" ? ' hidden' : '') + '>Topic<select id="aiTopic">' + cats.map(function (t) { return "<option" + (t === st.topic ? " selected" : "") + ">" + esc(t) + "</option>"; }).join("") + '</select></label></div>' +
      '<label class="aifocus">Focus (optional)<input id="aiFocus" value="' + esc(st.focus) + '" placeholder="e.g. management, complications, classification"></label>' +
      (st.error ? '<div class="aierr">' + esc(st.error) + '</div>' : '') +
      '<div class="row"><button class="primary" data-ai-act="go"' + (st.busy ? " disabled" : "") + '>' + (st.busy ? '<span class="spin"></span> ' + esc(st.progress || "Writing questions…") : '✨ Generate questions') + '</button>' +
      (st.busy ? '<button data-ai-act="cancel">Cancel</button>' : '') + '</div>';
    root.querySelector("#aiLevel").value = st.level;
  }

  function readAIForm() {
    var f = function (id) { var el = root.querySelector("#" + id); return el ? el.value : ""; };
    var m = root.querySelector('input[name="aiMode"]:checked');
    aiState.mode = m ? m.value : aiState.mode;
    aiState.card = f("aiCard") || aiState.card;
    aiState.text = root.querySelector("#aiText") ? f("aiText") : aiState.text;
    aiState.book = f("aiBook") || aiState.book;
    aiState.where = f("aiWhere");
    aiState.topic = f("aiTopic") || aiState.topic;
    aiState.n = f("aiN") || aiState.n;
    aiState.level = f("aiLevel") || aiState.level;
    aiState.focus = f("aiFocus");
    if (root.querySelector("#ebFrom")) { aiState.eb.from = f("ebFrom"); aiState.eb.to = f("ebTo"); aiState.eb.query = f("ebQ"); }
  }

  function aiGo() {
    var AI = window.OrthoLensAI;
    readAIForm();
    aiState.error = "";
    if (!AI.ready()) { aiState.error = "Add your API key in AI settings first (then press Save settings)."; return renderAI(); }
    if (aiState.mode === "ebook") return aiGoEbook();
    var source, card = null, topic;
    if (aiState.mode === "card") {
      card = byId[aiState.card];
      source = AI.cardSource(card);
      topic = card.category || "General";
    } else {
      source = { text: aiState.text, label: aiState.book === "Other source" ? "Your source" : aiState.book, ref: aiState.where };
      topic = aiState.topic || "General";
    }
    aiState.busy = true;
    aiState.ctrl = new AbortController();
    renderAI();
    AI.generate({ source: source, n: aiState.n, level: aiState.level, focus: aiState.focus, signal: aiState.ctrl.signal })
      .then(function (r) {
        aiState.review = {
          model: r.model, topic: topic, card: card ? card.id : null,
          items: r.questions.map(function (q) { q.keep = q.check !== "missing" && q.vcheck !== "rejected"; return q; })
        };
      })
      .catch(function (err) { aiState.error = err.name === "AbortError" ? "Cancelled." : err.message; })
      .then(function () { aiState.busy = false; aiState.ctrl = null; renderAI(); });
  }

  // Ebook: split the chosen pages into parts of ≤40k characters, prefer parts not
  // used before, ask for ~5–6 questions per part, cite the page each quote is on.
  function aiGoEbook() {
    var E = window.OrthoLensEbook, eb = aiState.eb, b = ebBook();
    if (!b) { aiState.error = "Add a PDF and choose it first."; return renderAI(); }
    var from = Number(eb.from) - 1, to = Number(eb.to) - 1;
    if (!(from >= 0 && to >= from && to < b.pages)) { aiState.error = "Choose a chapter, a search result, or enter PDF pages (from–to)."; return renderAI(); }
    var n = Math.max(1, Math.min(20, Number(aiState.n) || 10));
    aiState.busy = true; aiState.progress = "Reading pages…";
    aiState.ctrl = new AbortController();
    renderAI();
    E.parts(b.id, from, to, 40000).then(function (parts) {
      if (!parts.length) throw new Error("No text found on those pages.");
      var k = Math.min(parts.length, Math.max(1, Math.ceil(n / 6)));
      var chosen = parts.map(function (p) { return { p: p, c: E.coveredFraction(b, p.from, p.to), r: Math.random() }; })
        .sort(function (x, y) { return x.c - y.c || x.r - y.r; }).slice(0, k)
        .map(function (x) { return x.p; }).sort(function (x, y) { return x.from - y.from; });
      return runJobs(chosen.map(function (p) { return { b: b, part: p }; }), n, { level: aiState.level, focus: aiState.focus, topic: aiState.topic || "General" }, renderAI);
    }).catch(function (err) {
      aiState.error = err.name === "AbortError" ? "Cancelled." : err.message;
      aiState.busy = false; aiState.ctrl = null; aiState.progress = "";
      renderAI();
    });
  }

  // Shared generator: one AI call per {b: book, part} job, n questions split
  // across the jobs; each question is cited to the page its quote is on.
  function runJobs(jobs, n, opt, rerender) {
    var AI = window.OrthoLensAI, E = window.OrthoLensEbook;
    var signal = aiState.ctrl.signal, got = [], model = "", partErr = "", k = jobs.length;
    var chain = Promise.resolve();
    jobs.forEach(function (job, idx) {
      var b = job.b, part = job.part;
      var ni = Math.floor(n / k) + (idx < n % k ? 1 : 0);
      if (!ni) return;
      chain = chain.then(function () {
        if (signal.aborted) return;
        var span = E.pageLabel(b, part.from) + "–" + E.pageLabel(b, part.to).replace(/^(PDF )?p\. /, "");
        aiState.progress = "Writing part " + (idx + 1) + " of " + k + " (" + b.label + ", " + span + ")…";
        rerender();
        var wh1 = part.where || E.where(b, part.from);
        if (AI.config().verify !== "off") { aiState.progress = aiState.progress.replace(/…$/, " + double-check…"); rerender(); }
        return AI.generate({ source: { text: part.text, label: b.label, ref: (wh1 ? wh1 + ", " : "") + span },
          n: ni, level: opt.level, focus: opt.focus, signal: signal })
          .then(function (r) {
            model = r.model;
            r.questions.forEach(function (q) {
              var pg = E.locate(part, q.evidence), wq = E.where(b, pg);
              q.ref = b.label + " — " + (wq ? wq + ", " : "") + E.pageLabel(b, pg);
              got.push(q);
            });
            return E.markCovered(b.id, part.from, part.to).then(function (nb) {
              if (nb && aiState.eb.books) aiState.eb.books = aiState.eb.books.map(function (x) { return x.id === nb.id ? nb : x; });
            });
          })
          .catch(function (err) { if (err.name === "AbortError") throw err; partErr = err.message; });
      });
    });
    function finish() {
      if (got.length) {
        aiState.review = { model: model, topic: opt.topic, card: null, items: got.map(function (q) { q.keep = q.check !== "missing" && q.vcheck !== "rejected"; return q; }) };
        if (partErr) toast("One part failed: " + partErr);
      } else if (!signal.aborted) {
        aiState.error = partErr || "No questions were returned.";
      }
    }
    return chain.then(finish).catch(function (err) {
      if (err.name === "AbortError") { aiState.error = "Cancelled."; if (got.length) finish(); }
      else aiState.error = err.message;
    }).then(function () {
      aiState.busy = false; aiState.ctrl = null; aiState.progress = "";
      rerender();
    });
  }

  /* =====================================================================
   * AI bar: "make 10 questions from Apley about osteomyelitis"
   * Parsed locally (no AI call): count, book, level, focus, topic. Then the
   * pages about the topic are found in the stored PDFs and only those pages
   * go to the AI, which writes questions quoting them.
   * ===================================================================== */
  var ASK_FILLER = ("make made create generate give write ask set sets question questions qs q mcq mcqs quiz quizzes test me us " +
    "some few please from about on of the a an for with in into regarding covering using use my book books ebook ebooks pdf " +
    "textbook chapter chapters section level style type types that this page topic to and or by based only all both every " +
    "multiple choice single best answer sba vignette vignettes case cases say says tell").split(" ");
  var ASK_LEVEL = [["board", /\b(board|boards|oite|frcs|abos|exam|hard|difficult|advanced)\b/i], ["junior", /\b(junior|easy|basic|simple|intern|beginner|med(ical)? student)\b/i]];
  var ASK_FOCUS = /\b(management|treatment|classification|classifications|complications?|diagnosis|imaging|radiology|anatomy|pathology|pathophysiology|epidemiology|investigations?|surgical approach(es)?|approach(es)?|clinical features?|presentation|prognosis|rehab(ilitation)?|indications?)\b/gi;
  var BOOK_NAMES = [["apley", /\bapley'?s?\b/i], ["rockwood", /\b(rockwood'?s?|r\s?&\s?g|rockwood (and|&) green'?s?)\b/i], ["salter", /\bsalter'?s?\b/i]];
  var NUM_WORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, fifteen: 15, twenty: 20, thirty: 30 };

  function parseAsk(text, books) {
    var t = " " + String(text || "").replace(/[“”"]/g, " ").replace(/\s+/g, " ").trim() + " ";
    var out = { raw: text.trim(), n: 10, books: [], bookNames: [], level: "mixed", focus: "", topic: "", lookup: false, thisPage: false };
    // Lookup, not questions: "look up schatzker", "show garden", "what is gustilo"
    if (/^\s*(look ?up|lookup|find|show|open|define)\b/i.test(t) && !/\b(question|mcq|quiz|qs)\b/i.test(t)) {
      out.lookup = true;
      out.topic = t.replace(/^\s*(look ?up|lookup|find|show|open|define)\b/i, "").replace(/\b(card|in ortholens)\b/gi, "").trim();
      return out;
    }
    // Mode: questions (default), summary ("summarize…", "notes on…") or answer (a question to the book).
    var wantsQs = /\b(questions?|mcqs?|quiz|qs|test me|vignettes?)\b/i.test(t);
    if (!wantsQs && /\b(prep|pre-?op|preop|prepare|preparation|tomorrow'?s?|getting ready for|before (my|the) case)\b/i.test(t)) {
      out.mode = "prep";
      t = t.replace(/\b(prep|pre-?op|preop|prepare|preparation|sheet|tomorrow'?s?|today'?s?|getting ready for|before|my|the|case|cases|surgery|operation|op|for|me|a|an|of|on|about|give|make)\b/gi, " ");
    } else if (!wantsQs && /\b(summar(y|ise|ize)|notes? (on|about|for)|high[- ]?yield|overview|revision notes?|cheat ?sheet|key points)\b/i.test(t)) {
      out.mode = "summary";
      t = t.replace(/\b(summar(y|ise|ize)|notes?|high[- ]?yield|overview|revision|cheat ?sheet|key points|give|me|a|an|of|on|about|for)\b/gi, " ");
    } else if (!wantsQs && (/\?\s*$/.test(t) || /^\s*(what|how|why|when|which|who|where|is|are|does|do|can|should|explain|describe|tell me|according)\b/i.test(t))) {
      out.mode = "answer";
      out.question = out.raw;
      t = t.replace(/\b(what|how|why|when|which|who|where|is|are|does|do|can|should|explain|describe|tell me|according to|according|per|the|best|used|done|would|you|i|we)\b/gi, " ");
    } else out.mode = "questions";
    var m = (out.mode === "questions" ? (t.match(/\b(\d{1,2})\b/) || t.match(/\b(one|two|three|four|five|six|seven|eight|nine|ten|fifteen|twenty|thirty)\b/i)) : null);
    if (m) { out.n = Number(m[1]) || NUM_WORDS[m[1].toLowerCase()]; t = t.replace(m[0], " "); }
    out.n = Math.max(1, Math.min(30, out.n));
    // Books: known names, then each stored book's label/first word.
    var all = /\b(all|every|any|my) (of )?(my )?(books|ebooks|textbooks)\b/i.test(t);
    (books || []).forEach(function (b) {
      var hay = (b.label + " " + b.name).toLowerCase(), hit = false;
      BOOK_NAMES.forEach(function (bn) { if (hay.indexOf(bn[0]) !== -1 && bn[1].test(t)) { hit = true; t = t.replace(bn[1], " "); } });
      var first = (b.label.split(/[\s&]/)[0] || "").toLowerCase().replace(/[^a-z]/g, "");
      if (!hit && first.length > 3 && first !== "other") {
        var re = new RegExp("\\b" + first + "'?s?\\b", "i");
        if (re.test(t)) { hit = true; t = t.replace(re, " "); }
      }
      if (hit) { out.books.push(b.id); out.bookNames.push(b.label); }
    });
    BOOK_NAMES.forEach(function (bn) { if (bn[1].test(t)) { out.missingBook = bn[0]; t = t.replace(bn[1], " "); } });
    if (all) out.books = [];
    ASK_LEVEL.forEach(function (lv) { if (out.level === "mixed" && lv[1].test(t)) { out.level = lv[0]; } t = t.replace(lv[1], " "); });
    t = t.replace(/\b(oite|board|exam|resident) (level|style|type)\b/gi, " ");
    var foc = [];
    if (out.mode === "questions") t = t.replace(ASK_FOCUS, function (w) { foc.push(w.toLowerCase()); return " "; });
    out.focus = foc.join(", ");
    var IMG_RE = /\b(image|images|image-based|picture|pictures|figures?|x-?rays?|radiographs?|radiographic|spotters?|visual)\b/gi;
    if (out.mode === "questions" && IMG_RE.test(t)) { out.images = true; t = t.replace(IMG_RE, " "); }
    if (/\b(this|current) (page|topic|article)\b|\bthis\s*$/i.test(t)) out.thisPage = true;
    var words = t.toLowerCase().replace(/[^\p{L}\p{N}'\- ]+/gu, " ").split(/\s+/).filter(function (w) {
      w = w.replace(/^'+|'+$/g, "");
      return w && ASK_FILLER.indexOf(w) === -1 && !/^\d+$/.test(w);
    });
    out.topic = words.join(" ").replace(/'s\b/g, "").trim();
    return out;
  }

  // Topic of the page open beside the panel (e.g. an Orthobullets article).
  function pageTopic() {
    return new Promise(function (resolve) {
      if (!chrome.tabs || !chrome.tabs.query) return resolve("");
      chrome.tabs.query({ active: true, lastFocusedWindow: true }, function (tabs) {
        var tab = tabs && tabs[0];
        if (!tab || !tab.id || (tab.url && !/^https?:/.test(tab.url))) return resolve("");
        var done = false, fallback = cleanTitle(tab.title || "");
        setTimeout(function () { if (!done) { done = true; resolve(fallback); } }, 800);
        try {
          chrome.tabs.sendMessage(tab.id, { type: "pageInfo" }, function (info) {
            void chrome.runtime.lastError;
            if (done) return; done = true;
            if (!info) return resolve(fallback);
            var h = cleanTitle(info.h1 || "");
            resolve(h && h.length < 70 ? h : cleanTitle(info.title || "") || fallback);
          });
        } catch (e) { if (!done) { done = true; resolve(fallback); } }
      });
    });
  }
  function cleanTitle(s) {
    var parts = String(s).split(/\s+[-|–—:]\s+/).map(function (x) { return x.trim(); })
      .filter(function (x) { return x && !/orthobullets|wikipedia|pubmed|medscape|radiopaedia|ao surgery|aofoundation|google|youtube|ncbi|\.com|\.org/i.test(x); });
    return (parts[0] || "").replace(/\s+/g, " ").slice(0, 80);
  }

  var askState = null; // { parsed, status, results:[{label,found,where}], error }

  // Rough time/calls estimate shown before the AI runs.
  function estimate(p) {
    var AI = window.OrthoLensAI, c = AI ? AI.config() : {}, ver = c.verify !== "off";
    var calls = p.mode === "questions" ? (p.images ? Math.ceil(Math.min(12, p.n) / 4) : Math.min(4, Math.ceil(p.n / 6)) * (ver ? 2 : 1)) : 1;
    var sec = calls * (c.provider === "gemini" ? 12 : 25);
    var cost = c.provider === "gemini" ? "Gemini" : "Claude";
    return "~" + (sec < 60 ? sec + " s" : Math.round(sec / 60) + " min") + " · " + calls + " AI call" + (calls === 1 ? "" : "s") + " (" + cost + ")";
  }
  function renderAsk() {
    var a = askState, p = a.parsed;
    var chips = '<span class="askchip">📚 ' + esc(p.bookNames.length ? p.bookNames.join(" + ") : "All my books") + '</span>' +
      '<span class="askchip">🔎 ' + esc(p.topic || "—") + '</span>' +
      (p.images ? '<span class="askchip">🖼 Image questions from the book\'s figures</span>' : '') +
      '<span class="askchip">⏱ ' + estimate(p) + '</span>' +
      (p.mode === "prep" ? '<span class="askchip">📋 Pre-op prep sheet</span>' : p.mode === "summary" ? '<span class="askchip">📝 High-yield summary</span>' : p.mode === "answer" ? '<span class="askchip">💬 Answer with page citations</span>' : '<span class="askchip">#️⃣ ' + p.n + ' questions</span>') +
      (p.level !== "mixed" ? '<span class="askchip">🎯 ' + (p.level === "board" ? "Board / OITE" : "Junior") + '</span>' : '') +
      (p.focus ? '<span class="askchip">✏️ ' + esc(p.focus) + '</span>' : '');
    root.innerHTML =
      '<div class="mcqprog"><b>✨ ' + esc(p.raw) + '</b><button class="link" data-ai-act="askClose">← Back</button></div>' +
      '<div class="askchips">' + chips + '</div>' +
      (a.results.length ? '<ul class="askfound">' + a.results.map(function (r) {
        return '<li class="' + (r.found ? "ok" : "no") + '">' + (r.found ? "✓ " : "✗ ") + '<b>' + esc(r.label) + '</b> — ' + esc(r.found ? r.where : "nothing on this topic") + '</li>';
      }).join("") + '</ul>' : '') +
      (a.error ? '<div class="aierr">' + esc(a.error) + '</div>' +
        '<div class="row"><button class="primary" data-ai-act="askEdit">Try different words</button>' + (a.setup ? '<button data-ai-act="askSetup">' + esc(a.setup) + '</button>' : '') + '</div>'
        : '<div class="row"><span class="spin"></span> <span class="muted">' + esc(aiState.progress || a.status || "Working…") + '</span>' +
          (aiState.busy ? ' <button data-ai-act="cancel">Cancel</button>' : '') + '</div>');
  }

  function askRerender() {
    if (aiState.review) { askState && (askState.done = true); return renderReview(); }
    if (aiState.error && askState) { askState.error = aiState.error; aiState.error = ""; }
    renderAsk();
  }

  function ask(text, opts) {
    var AI = window.OrthoLensAI, E = window.OrthoLensEbook;
    text = String(text || "").trim();
    if (!text) return;
    sess = null;
    if (aiState.busy) { toast("Still writing the last set — cancel it first"); return; }
    if (E && !aiState.eb.books && !(opts && opts.loaded)) {
      return E.listBooks().then(function (b) { aiState.eb.books = b; ask(text, Object.assign({}, opts, { loaded: true })); },
        function () { aiState.eb.books = []; ask(text, Object.assign({}, opts, { loaded: true })); });
    }
    aiState.review = null; aiState.error = ""; aiState.open = true;
    var books0 = (aiState.eb.books || []);
    var parsed = (opts && opts.parsed) || parseAsk(text, books0);
    askState = { parsed: parsed, status: "Understanding…", results: [], error: "" };
    var fail = function (msg, setup) { askState.error = msg; askState.setup = setup || ""; aiState.busy = false; renderAsk(); };
    renderAsk();
    if (!AI || !AI.ready()) return fail("Set up your Claude or Gemini API key first (AI settings).", "Open AI settings");
    if (parsed.mode === "answer" || parsed.mode === "summary" || parsed.mode === "prep") return askBook(parsed, fail);
    if (parsed.images) return askImages(parsed, fail);
    if (!E) return fail("The ebook reader is still loading — try again in a second.");
    aiState.busy = true;
    aiState.ctrl = new AbortController();
    var signal = aiState.ctrl.signal;
    var topicP = (!parsed.topic || parsed.thisPage) && !parsed.topicFromPage
      ? pageTopic().then(function (pt) { if (pt) { parsed.topic = pt; parsed.topicFromPage = true; } })
      : Promise.resolve();
    topicP.then(function () { return E.listBooks(); }).then(function (books) {
      aiState.eb.books = books;
      if (!books.length) throw Object.assign(new Error("No ebooks added yet. Go to Settings → 📚 My ebooks and drop in your Apley / Rockwood / Salter PDFs, then ask again."), { setup: "Add a PDF" });
      if (parsed.missingBook && !parsed.books.length) throw Object.assign(new Error("You asked for " + parsed.missingBook[0].toUpperCase() + parsed.missingBook.slice(1) + ", but that PDF isn't added yet."), { setup: "Add a PDF" });
      if (!parsed.topic) throw new Error("What topic? Try: “10 questions from Apley about osteomyelitis”.");
      var use = parsed.books.length ? books.filter(function (b) { return parsed.books.indexOf(b.id) !== -1; }) : books;
      var n = parsed.n, k = Math.min(4, Math.max(1, Math.ceil(n / 6)));
      askState.status = "Finding “" + parsed.topic + "” in " + (use.length === 1 ? use[0].label : use.length + " books") + "…";
      renderAsk();
      return Promise.all(use.map(function (b) { return E.findTopic(b.id, parsed.topic, 40000 * k * 3).then(function (r) { r.b = b; return r; }); }))
        .then(function (found) {
          if (signal.aborted) throw Object.assign(new Error("Cancelled."), { name: "AbortError" });
          found.sort(function (x, y) { return y.best - x.best; });
          askState.results = found.map(function (r) {
            var c = r.clusters;
            return { label: r.b.label, found: c.length > 0, where: c.length ? c.slice(0, 3).map(function (x) {
              return (x.where ? x.where + ", " : "") + E.pageLabel(r.b, x.from) + (x.to > x.from ? "–" + E.pageLabel(r.b, x.to).replace(/^(PDF )?p\. /, "") : "");
            }).join(" · ") + (c.length > 3 ? " …" : "") : "" };
          });
          var hits = found.filter(function (r) { return r.clusters.length; });
          if (!hits.length) throw new Error("Couldn't find “" + parsed.topic + "” in " + use.map(function (b) { return b.label; }).join(", ") + ". Check the spelling or try another word (e.g. “bone infection”).");
          // Split the part budget across books, strongest match first.
          var per = hits.map(function (r, i) { return Math.max(1, Math.floor(k / hits.length) + (i < k % hits.length ? 1 : 0)); });
          return Promise.all(hits.map(function (r, i) {
            return E.partsFor(r.b.id, r.clusters, 40000).then(function (parts) {
              // Prefer the parts with the strongest, least-used clusters.
              // (clusters come ranked best-first; already-used pages go last)
              var order = r.clusters.map(function (c) { return c.from; });
              var used = function (x) { return E.coveredFraction(r.b, x.from, x.to) > 0.5 ? 1 : 0; };
              parts.sort(function (x, y) { return used(x) - used(y) || order.indexOf(clusterOf(r, x)) - order.indexOf(clusterOf(r, y)); });
              return parts.slice(0, per[i]).sort(function (x, y) { return x.from - y.from; }).map(function (p) { return { b: r.b, part: p }; });
            });
          }));
        }).then(function (lists) {
          var jobs = [].concat.apply([], lists);
          askState.status = "";
          var cat = guessTopic(parsed.topic + " " + jobs.map(function (j) { return j.part.where || ""; }).join(" ")) || "General";
          return runJobs(jobs, parsed.n, { level: parsed.level, focus: parsed.focus, topic: cat }, askRerender);
        });
    }).catch(function (err) {
      aiState.busy = false; aiState.ctrl = null; aiState.progress = "";
      fail(err.name === "AbortError" ? "Cancelled." : err.message, err.setup);
    });
  }
  /* ---------- ask the book (answer) and summaries ---------- */
  var ANSWER_SPEC = {
    system: [
      "You answer an orthopaedic resident's question using ONLY the SOURCE excerpts from their own textbooks.",
      "Lead with the direct answer in 1-3 sentences ('answer'), then up to 8 key points that a resident would need on rounds or in theatre.",
      "Each point: your own words (at most 30 words) plus 'quote': a verbatim phrase (at most 25 words) copied from the SOURCE that supports it.",
      "Do not add facts, numbers or recommendations that the SOURCE does not state. If the SOURCE does not answer the question, set found=false, say so in 'answer', and return no points."
    ].join("\n"),
    schema: { type: "object", additionalProperties: false, required: ["found", "answer", "points"], properties: {
      found: { type: "boolean" }, answer: { type: "string" },
      points: { type: "array", items: { type: "object", additionalProperties: false, required: ["text", "quote"], properties: { text: { type: "string" }, quote: { type: "string" } } } } } }
  };
  var SUMMARY_SPEC = {
    system: [
      "Write a high-yield revision summary for an orthopaedic resident from ONLY the SOURCE excerpts of their own textbooks.",
      "Use short sections such as Key facts, Pathology, Classification, Clinical features, Imaging, Management, Complications - only those the SOURCE covers, in that order.",
      "12-30 points in total. Each point: your own words (at most 30 words) plus 'quote': a verbatim phrase (at most 20 words) copied from the SOURCE that supports it.",
      "Do not add facts, numbers or recommendations that the SOURCE does not state. Do not copy long passages."
    ].join("\n"),
    schema: { type: "object", additionalProperties: false, required: ["title", "sections"], properties: {
      title: { type: "string" },
      sections: { type: "array", items: { type: "object", additionalProperties: false, required: ["heading", "points"], properties: {
        heading: { type: "string" },
        points: { type: "array", items: { type: "object", additionalProperties: false, required: ["text", "quote"], properties: { text: { type: "string" }, quote: { type: "string" } } } } } } } } }
  };

  var PREP_SPEC = {
    system: [
      "Write a one-page pre-operative preparation sheet for an orthopaedic resident who is assisting or operating on this procedure tomorrow. Use ONLY the SOURCE excerpts from their own textbooks.",
      "Sections, in this order, only those the SOURCE covers: Indications & decision-making, Classification that guides treatment, Positioning & set-up, Surgical approach, Anatomy at risk, Key steps, Reduction & fixation pearls, Pitfalls & complications, Post-op & rehab.",
      "Each point: practical, your own words (at most 30 words), plus 'quote': a verbatim phrase (at most 20 words) from the SOURCE that supports it.",
      "Do not add facts, implants, numbers or steps that the SOURCE does not state. If the SOURCE does not cover a section, leave it out."
    ].join("\n"),
    schema: SUMMARY_SPEC.schema
  };

  // Find the best pages across the chosen books, up to `budget` characters in total.
  function gatherPages(parsed, books, budget) {
    var E = window.OrthoLensEbook;
    var use = parsed.books.length ? books.filter(function (b) { return parsed.books.indexOf(b.id) !== -1; }) : books;
    return Promise.all(use.map(function (b) { return E.findTopic(b.id, parsed.topic, budget).then(function (r) { r.b = b; return r; }); }))
      .then(function (found) {
        found.sort(function (x, y) { return y.best - x.best; });
        askState.results = found.map(function (r) {
          var c = r.clusters;
          return { label: r.b.label, found: c.length > 0, where: c.slice(0, 3).map(function (x) {
            return (x.where ? x.where + ", " : "") + E.pageLabel(r.b, x.from) + (x.to > x.from ? "–" + E.pageLabel(r.b, x.to).replace(/^(PDF )?p\. /, "") : "");
          }).join(" · ") };
        });
        var hits = found.filter(function (r) { return r.clusters.length; });
        if (!hits.length) throw new Error("Couldn't find “" + parsed.topic + "” in " + use.map(function (b) { return b.label; }).join(", ") + ". Try other words.");
        // Best book gets most of the budget; others share the rest.
        var share = hits.map(function (r, i) { return i === 0 ? (hits.length === 1 ? 1 : 0.6) : 0.4 / (hits.length - 1); });
        return Promise.all(hits.map(function (r, i) {
          var cap = Math.max(8000, Math.floor(budget * share[i])), got = 0, keep = [];
          r.clusters.forEach(function (c) { if (got < cap) { keep.push(c); got += c.chars; } });
          return E.partsFor(r.b.id, keep, cap).then(function (parts) {
            var tot = 0;
            return parts.filter(function (p) { tot += p.text.length; return tot <= cap * 1.15 || p === parts[0]; }).map(function (p) { return { b: r.b, part: p }; });
          });
        })).then(function (l) { return [].concat.apply([], l); });
      });
  }
  // Cite each point to the page its quote is on.
  function citePoints(points, jobs) {
    var AI = window.OrthoLensAI, E = window.OrthoLensEbook;
    return (points || []).map(function (pt) {
      var best = null;
      jobs.forEach(function (j) {
        if (best && best.check === "found") return;
        var c = AI.checkEvidence(pt.quote, j.part.text);
        if (c !== "missing" && (!best || c === "found")) best = { j: j, check: c };
      });
      var ref = "";
      if (best) { var b = best.j.b, pg = E.locate(best.j.part, pt.quote), w = E.where(b, pg); ref = b.label + " — " + (w ? w + ", " : "") + E.pageLabel(b, pg); }
      return { text: String(pt.text || ""), quote: String(pt.quote || ""), check: best ? best.check : "missing", ref: ref };
    });
  }
  function askBook(parsed, fail) {
    var AI = window.OrthoLensAI, E = window.OrthoLensEbook, prep = parsed.mode === "prep", summary = parsed.mode === "summary" || prep;
    aiState.busy = true; aiState.ctrl = new AbortController();
    var signal = aiState.ctrl.signal;
    var topicP = (!parsed.topic || parsed.thisPage) && !parsed.topicFromPage
      ? pageTopic().then(function (pt) { if (pt) { parsed.topic = pt; parsed.topicFromPage = true; } }) : Promise.resolve();
    var jobs;
    topicP.then(function () { return E.listBooks(); }).then(function (books) {
      aiState.eb.books = books;
      if (!books.length) throw Object.assign(new Error("No ebooks added yet. Go to Settings → 📚 My ebooks and drop in your PDFs."), { setup: "Add a PDF" });
      if (parsed.missingBook && !parsed.books.length) throw Object.assign(new Error("That book isn't added yet."), { setup: "Add a PDF" });
      if (!parsed.topic && prep) throw new Error("Prep for which procedure? e.g. “prep for ORIF ankle fracture”.");
      if (!parsed.topic) throw new Error(summary ? "Summarize what? e.g. “summarize tibial plateau fractures from Rockwood”." : "Ask a question, e.g. “Gartland type III management per Rockwood?”");
      askState.status = "Finding “" + parsed.topic + "” in your books…"; renderAsk();
      return gatherPages(parsed, books, summary ? 60000 : 30000);
    }).then(function (j) {
      jobs = j;
      if (signal.aborted) throw Object.assign(new Error("Cancelled."), { name: "AbortError" });
      aiState.progress = prep ? "Writing your prep sheet…" : summary ? "Writing the summary…" : "Reading the pages and answering…"; renderAsk();
      var src = jobs.map(function (x) {
        return "=== " + x.b.label + ", " + E.pageLabel(x.b, x.part.from) + "–" + E.pageLabel(x.b, x.part.to).replace(/^(PDF )?p\. /, "") + " ===\n" + x.part.text;
      }).join("\n\n");
      var user = "SOURCE:\n<<<\n" + src + "\n>>>\n\n" + (prep ? "Write the pre-op prep sheet for: " + parsed.topic + "." : summary
        ? "Write a high-yield summary of: " + parsed.topic + (parsed.level === "board" ? " (board / OITE level)" : "") + "."
        : "Question: " + parsed.question);
      return AI.call(user, signal, prep ? PREP_SPEC : summary ? SUMMARY_SPEC : ANSWER_SPEC);
    }).then(function (r) {
      var d = JSON.parse(String(r.json).match(/\{[\s\S]*\}/)[0]);
      var note = summary
        ? { kind: prep ? "prep" : "summary", title: prep ? "Prep: " + (d.title || parsed.topic) : d.title || parsed.topic, sections: (d.sections || []).map(function (sec) { return { heading: sec.heading, points: citePoints(sec.points, jobs) }; }) }
        : { kind: "answer", title: parsed.question, found: d.found !== false, answer: d.answer || "", sections: [{ heading: "", points: citePoints(d.points, jobs) }] };
      note.model = r.model; note.t = Date.now(); note.ask = parsed.raw;
      note.books = jobs.map(function (j) { return j.b.label; }).filter(function (x, i, a) { return a.indexOf(x) === i; });
      aiState.busy = false; aiState.ctrl = null; aiState.progress = "";
      askState.note = note; askState.done = true;
      renderNote(note, false);
    }).catch(function (err) {
      aiState.busy = false; aiState.ctrl = null; aiState.progress = "";
      fail(err.name === "AbortError" ? "Cancelled." : err.message, err.setup);
    });
  }

  function noteHtml(n) {
    var pts = function (list) {
      return '<ul class="notepts">' + list.map(function (p) {
        return '<li>' + esc(p.text) + '<div class="noteq">' + badge(p.check) + ' “' + esc(p.quote) + '”' + (p.ref ? ' <span class="mcqref">📚 ' + esc(p.ref) + '</span>' : '') + '</div></li>';
      }).join("") + '</ul>';
    };
    return '<div class="bknote"><h3>' + (n.kind === "prep" ? "📋 " : n.kind === "summary" ? "📝 " : "💬 ") + esc(n.title) + '</h3>' +
      (n.kind === "answer" ? '<p class="noteans' + (n.found ? "" : " nf") + '">' + esc(n.answer) + '</p>' : '') +
      n.sections.map(function (sec) { return (sec.heading ? '<h4>' + esc(sec.heading) + '</h4>' : '') + pts(sec.points); }).join("") +
      '<div class="muted notemeta">From ' + esc((n.books || []).join(", ")) + ' · written by ' + esc(n.model || "AI") + ' · ' + new Date(n.t).toLocaleDateString() +
      ' · ✓ = quote found word-for-word on that page; ⚠ = not found, check the book.</div></div>';
  }
  function renderNote(n, saved) {
    root.innerHTML = '<div class="mcqprog"><b>' + (n.kind === "prep" ? "Pre-op prep sheet" : n.kind === "summary" ? "High-yield summary" : "Answer from your books") + '</b><button class="link" data-ai-act="askClose">← Back</button></div>' +
      noteHtml(n) +
      '<div class="qbtns">' + (saved ? '' : '<button class="primary" data-ai-act="noteSave">Save to My notes</button>') +
      '<button data-ai-act="notePrint">🖨 Print / PDF</button>' +
      '<button data-ai-act="noteTab">↗ Full tab</button>' +
      (n.kind === "answer" ? '<button data-ai-act="noteQs">✨ Make questions on this</button>' : '<button data-ai-act="noteQs">✨ Questions on this topic</button>') +
      (saved ? '<button data-ai-act="noteDel" data-id="' + esc(n.id) + '">Delete</button>' : '') + '</div>';
    root.dataset.noteId = n.id || "";
  }
  function printNote(n) {
    var area = document.getElementById("printArea");
    if (!area) { area = document.createElement("div"); area.id = "printArea"; document.body.appendChild(area); }
    area.innerHTML = noteHtml(n);
    document.body.classList.add("printing");
    setTimeout(function () { window.print(); document.body.classList.remove("printing"); }, 50);
  }
  function notesHtml() {
    if (!M.notes.length) return '';
    return '<details class="mcqnotes"><summary><b>📝 My notes</b> (' + M.notes.length + ')</summary><ul>' + M.notes.slice().reverse().map(function (n) {
      return '<li><button class="link" data-note="' + esc(n.id) + '">' + (n.kind === "prep" ? "📋 " : n.kind === "summary" ? "📝 " : "💬 ") + esc(n.title) + '</button> <span class="muted">' + new Date(n.t).toLocaleDateString() + '</span></li>';
    }).join("") + '</ul></details>';
  }

  /* ---------- image questions from the book's figures ---------- */
  var IMAGE_SPEC = {
    system: [
      "You write image-based single-best-answer MCQs for orthopaedic surgery residents.",
      "Each FIGURE is a picture cut from the resident's own textbook, followed by its printed caption and the text of that page.",
      "For each figure that shows something examinable (radiograph, CT/MRI, clinical photo, histology, intra-operative view, classification drawing), write ONE question whose stem refers to 'the image shown' and needs the image to answer, e.g. 'A 7-year-old has a 3-day history of fever and a painful knee. Radiographs taken 2 weeks later are shown. What is the most likely diagnosis?'",
      "Use ONLY facts stated in the caption or page text. Never state the answer in the stem. If the figure is not useful (chart, table, equipment, unclear) skip it.",
      "Exactly 5 options, one correct. 'answer' is the 0-based index. 'figure' is the figure number you used.",
      "'explanation': 1-3 sentences on what the image shows and why. 'evidence': a verbatim phrase (at most 25 words) copied from that figure's caption or page text."
    ].join("\n"),
    schema: { type: "object", additionalProperties: false, required: ["questions"], properties: { questions: { type: "array", items: {
      type: "object", additionalProperties: false, required: ["figure", "q", "options", "answer", "explanation", "evidence"],
      properties: { figure: { type: "integer" }, q: { type: "string" }, options: { type: "array", items: { type: "string" } }, answer: { type: "integer" }, explanation: { type: "string" }, evidence: { type: "string" } } } } } }
  };
  function askImages(parsed, fail) {
    var AI = window.OrthoLensAI, E = window.OrthoLensEbook;
    aiState.busy = true; aiState.ctrl = new AbortController();
    var signal = aiState.ctrl.signal, n = Math.min(12, parsed.n), got = [], model = "", partErr = "";
    var topicP = (!parsed.topic || parsed.thisPage) && !parsed.topicFromPage
      ? pageTopic().then(function (pt) { if (pt) { parsed.topic = pt; parsed.topicFromPage = true; } }) : Promise.resolve();
    topicP.then(function () { return E.listBooks(); }).then(function (books) {
      aiState.eb.books = books;
      if (!books.length) throw Object.assign(new Error("No ebooks added yet."), { setup: "Add a PDF" });
      if (!parsed.topic) throw new Error("Image questions about what? e.g. “5 x-ray questions about osteomyelitis from Apley”.");
      var use = parsed.books.length ? books.filter(function (b) { return parsed.books.indexOf(b.id) !== -1; }) : books;
      var withFile = use.filter(function (b) { return b.hasFile; });
      if (!withFile.length) throw Object.assign(new Error("Image questions need the PDF file itself, not just its text. Books added before v1.8 only kept the text: go to Settings → 📚 My ebooks and drop the same PDF in again once. That turns figures on without adding the book twice."), { setup: "Enable figures" });
      askState.status = "Finding “" + parsed.topic + "” pages with figures…"; renderAsk();
      return Promise.all(withFile.map(function (b) { return E.findTopic(b.id, parsed.topic, 500000).then(function (r) { r.b = b; return r; }); }));
    }).then(function (found) {
      found.sort(function (x, y) { return y.best - x.best; });
      var hits = found.filter(function (r) { return r.clusters.length; });
      if (!hits.length) throw new Error("Couldn't find “" + parsed.topic + "” in those books.");
      var figs = [], chain = Promise.resolve();
      hits.forEach(function (r) {
        chain = chain.then(function () {
          if (figs.length >= n + 2) return;
          var pages = [];
          r.clusters.forEach(function (c) { for (var i = c.from; i <= c.to; i++) pages.push(i); });
          return E.figures(r.b.id, pages.slice(0, 60), { max: n + 2 - figs.length, signal: signal, onPage: function (i) {
            aiState.progress = "Looking for figures: " + r.b.label + " " + E.pageLabel(r.b, i) + "…"; renderAsk();
          } }).then(function (fs) { fs.forEach(function (f) { f.b = r.b; figs.push(f); }); });
        });
      });
      return chain.then(function () { return figs; });
    }).then(function (figs) {
      if (!figs.length) throw new Error("No figures found on the pages about “" + parsed.topic + "”. Try a broader topic or another book.");
      askState.results = [{ label: figs.length + " figure" + (figs.length === 1 ? "" : "s") + " found", found: true, where: figs.slice(0, 6).map(function (f) { return f.b.label.split(" ")[0] + " " + E.pageLabel(f.b, f.page); }).join(" · ") }];
      var batches = [];
      for (var i = 0; i < figs.length; i += 4) batches.push(figs.slice(i, i + 4));
      var chain = Promise.resolve(), want = n;
      batches.forEach(function (batch, bi) {
        chain = chain.then(function () {
          if (signal.aborted || got.length >= want) return;
          aiState.progress = "Writing image questions (" + (bi + 1) + " of " + batches.length + ")…"; renderAsk();
          var text = batch.map(function (f, k) {
            return "FIGURE " + (k + 1) + " (" + f.b.label + ", " + E.pageLabel(f.b, f.page) + ")\nCaption: " + (f.caption || "(none found)") + "\nPage text: " + f.context.slice(0, 2500);
          }).join("\n\n");
          var user = text + "\n\nWrite one question per useful figure (at most " + Math.min(batch.length, want - got.length) + "). " +
            (parsed.level === "board" ? "Board / OITE level." : parsed.level === "junior" ? "Junior resident level." : "") + (parsed.focus ? " Focus on " + parsed.focus + "." : "");
          var imgs = batch.map(function (f, k) { return { label: "FIGURE " + (k + 1) + ":", data: f.img.split(",")[1] }; });
          return AI.call(user, signal, IMAGE_SPEC, imgs).then(function (r) {
            model = r.model;
            var d = JSON.parse(String(r.json).match(/\{[\s\S]*\}/)[0]);
            (d.questions || []).forEach(function (q) {
              var f = batch[Number(q.figure) - 1] || batch[0];
              var o = (q.options || []).map(String).filter(Boolean).slice(0, 5), a = Number(q.answer);
              if (o.length < 3 || !(a >= 0 && a < o.length) || got.length >= want) return;
              var w = E.where(f.b, f.page);
              got.push({ q: String(q.q), o: o, a: a, x: String(q.explanation || ""), evidence: String(q.evidence || ""),
                check: AI.checkEvidence(q.evidence, f.caption + " " + f.context), img: f.img, cap: f.caption,
                ref: f.b.label + " — " + (w ? w + ", " : "") + E.pageLabel(f.b, f.page) + (f.caption ? " (Fig. " + (f.caption.match(/^\s*(fig(ure)?\.?\s*)?([\d.]+)/i) || [])[3] + ")" : "") });
            });
          }).catch(function (err) { if (err.name === "AbortError") throw err; partErr = err.message; });
        });
      });
      return chain;
    }).then(function () {
      aiState.busy = false; aiState.ctrl = null; aiState.progress = "";
      if (!got.length) return fail(partErr || "The AI found no figures worth a question here.");
      aiState.review = { model: model, topic: guessTopic(parsed.topic) || "General", card: null, items: got.map(function (q) { q.keep = q.check !== "missing"; return q; }) };
      askState.done = true;
      renderReview();
    }).catch(function (err) {
      aiState.busy = false; aiState.ctrl = null; aiState.progress = "";
      if (got.length && err.name === "AbortError") { aiState.review = { model: model, topic: "General", card: null, items: got.map(function (q) { q.keep = q.check !== "missing"; return q; }) }; askState.done = true; return renderReview(); }
      fail(err.name === "AbortError" ? "Cancelled." : err.message, err.setup);
    });
  }

  function clusterOf(r, part) {
    for (var i = 0; i < r.clusters.length; i++) if (part.from >= r.clusters[i].from && part.from <= r.clusters[i].to) return r.clusters[i].from;
    return -1;
  }

  function ebAdd(file) {
    var E = window.OrthoLensEbook, eb = aiState.eb;
    if (!E) return toast("Ebook reader still loading");
    if (!/\.pdf$/i.test(file.name) && file.type !== "application/pdf") { eb.addErr = "Choose a PDF file."; return renderAI(); }
    eb.addErr = "";
    eb.adding = { name: file.name, done: 0, total: 0 };
    eb.addCtrl = new AbortController();
    renderAI();
    E.addBook(file, function (done, total) {
      eb.adding.done = done; eb.adding.total = total;
      var bar = root.querySelector("#ebBar"), pr = root.querySelector("#ebProg");
      if (bar) bar.style.width = Math.round(100 * done / total) + "%";
      if (pr) pr.textContent = "Page " + done + " of " + total;
    }, eb.addCtrl.signal).then(function (book) {
      eb.adding = null; eb.id = book.id; eb.from = ""; eb.to = ""; eb.hits = null; eb.chap = "";
      toast("Added " + book.label + " (" + book.pages + " pages)");
      loadBooks();
    }).catch(function (err) {
      eb.adding = null;
      eb.addErr = err.name === "AbortError" ? "Cancelled." : "Could not read this PDF: " + (err.message || err);
      loadBooks();
    });
  }

  function renderReview() {
    var rv = aiState.review, kept = rv.items.filter(function (q) { return q.keep; }).length;
    var nFound = rv.items.filter(function (q) { return q.check === "found"; }).length;
    var nRej = rv.items.filter(function (q) { return q.vcheck === "rejected"; }).length, nFix = rv.items.filter(function (q) { return q.vcheck === "fixed"; }).length;
    var vline = rv.items.some(function (q) { return q.vcheck; }) ? ' Double-check: ' + nRej + ' rejected, ' + nFix + ' answer key' + (nFix === 1 ? '' : 's') + ' corrected.' : '';
    root.innerHTML =
      '<div class="mcqprog"><b>Review ' + rv.items.length + ' new questions</b><button class="link" data-ai-act="discard">Discard</button></div>' +
      '<p class="muted">' + nFound + ' of ' + rv.items.length + ' quote a line found word-for-word in your source. Questions whose quote was not found are unticked. Check them before you keep them.' + vline + ' Written by ' + esc(rv.model) + '.</p>' +
      rv.items.map(function (q, i) {
        return '<div class="airv' + (q.keep ? "" : " off") + '"><label class="airvk"><input type="checkbox" data-ai-keep="' + i + '"' + (q.keep ? " checked" : "") + '> Keep</label>' +
          (q.img ? '<img class="qimg" src="' + q.img + '" alt="Figure">' : '') +
          '<div class="q">' + (i + 1) + '. ' + esc(q.q) + '</div><ol class="airvo">' + q.o.map(function (o, j) {
            return '<li' + (j === q.a ? ' class="right"' : '') + '><b>' + LETTERS[j] + '</b> ' + esc(o) + (j === q.a ? ' ✓' : '') + '</li>';
          }).join("") + '</ol>' +
          (q.x ? '<div class="airvx">' + esc(q.x) + '</div>' : '') +
          '<div class="mcqev">' + badge(q.check) + ' “' + esc(q.evidence) + '”</div>' + vbadge(q) +
          '<div class="mcqref">📚 ' + esc(q.ref) + '</div></div>';
      }).join("") +
      '<div class="qbtns"><button class="primary" data-ai-act="saveQuiz"' + (kept ? "" : " disabled") + '>Save ' + kept + ' &amp; quiz now</button>' +
      '<button data-ai-act="save"' + (kept ? "" : " disabled") + '>Save only</button><button data-ai-act="more">Generate more</button></div>';
  }

  function saveReview() {
    var rv = aiState.review, ids = [];
    rv.items.filter(function (q) { return q.keep; }).forEach(function (q) {
      var n = normalize({ q: q.q, o: q.o, a: q.a, x: q.x, card: rv.card, topic: rv.topic, ref: q.ref, ev: q.evidence, check: q.check, img: q.img, cap: q.cap }, "ai");
      if (!n) return;
      n.id = "ai:" + hash(n.q + n.o.join("|") + (n.img ? n.img.slice(-64) : ""));
      n.src = "ai";
      if (M.ai.some(function (x) { return x.id === n.id; })) return;
      M.ai.push(n); ids.push(n.id);
    });
    save(["ai"]);
    aiState.review = null;
    toast("Saved " + ids.length + " question" + (ids.length === 1 ? "" : "s"));
    return ids;
  }

  function aiAction(act, el) {
    var AI = window.OrthoLensAI;
    switch (act) {
      case "close": readAIForm(); aiState.open = false; aiState.error = ""; return renderHome();
      case "go": return aiGo();
      case "cancel": if (aiState.ctrl) aiState.ctrl.abort(); return;
      case "ebAddCancel": if (aiState.eb.addCtrl) aiState.eb.addCtrl.abort(); return;
      case "ebSearch":
        readAIForm();
        var bk = ebBook();
        if (!bk || !aiState.eb.query.trim()) return;
        el.disabled = true; el.textContent = "Searching…";
        window.OrthoLensEbook.search(bk.id, aiState.eb.query, 12).then(function (hits) {
          aiState.eb.hits = hits;
          var g = guessTopic(aiState.eb.query); if (g) aiState.topic = g;
          renderAI();
        });
        return;
      case "ebSave":
        var b1 = ebBook(), lab = root.querySelector("#ebLabel").value.trim(), off = root.querySelector("#ebOffset").value.trim();
        readAIForm();
        window.OrthoLensEbook.updateBook(b1.id, { label: lab || b1.label, offset: off === "" ? null : Number(off) }).then(function () { toast("Book settings saved"); loadBooks(); });
        return;
      case "ebRemove":
        var b2 = ebBook();
        if (!confirm("Remove " + b2.label + " from OrthoLens? (Your PDF file is not touched. Questions already made are kept.)")) return;
        window.OrthoLensEbook.removeBook(b2.id).then(function () { aiState.eb.id = ""; aiState.eb.from = ""; aiState.eb.to = ""; aiState.eb.hits = null; loadBooks(); });
        return;
      case "discard": aiState.review = null; if (askState && askState.done) { askState = null; aiState.open = false; return renderHome(); } return renderAI();
      case "more": aiState.review = null; if (askState && askState.done) return ask(askState.parsed.raw, { parsed: askState.parsed }); return aiGo();
      case "noteSave":
        var nn = askState && askState.note;
        if (nn) { nn.id = "n" + Date.now().toString(36); M.notes.push(nn); chrome.storage.local.set({ olNotes: M.notes }); toast("Saved to My notes (MCQ tab)"); renderNote(nn, true); }
        return;
      case "noteTab":
        var nt = (askState && askState.note) || M.notes.filter(function (x) { return x.id === root.dataset.noteId; })[0];
        if (!nt) return;
        chrome.storage.local.set({ olNoteView: nt }, function () { chrome.tabs.create({ url: chrome.runtime.getURL("note.html") }); });
        return;
      case "notePrint": var np = (askState && askState.note) || M.notes.filter(function (x) { return x.id === root.dataset.noteId; })[0]; if (np) printNote(np); return;
      case "noteQs":
        var nq = (askState && askState.note) || M.notes.filter(function (x) { return x.id === root.dataset.noteId; })[0];
        if (!nq) return;
        var topicQ = nq.kind !== "answer" ? nq.title.replace(/^Prep:\s*/, "") : (nq.ask || nq.title).replace(/\?+\s*$/, "");
        askState = null; aiState.open = false;
        return ask("10 questions about " + topicQ.replace(/^(summar(y|ise|ize)( of)?|what|how|why|when|which)\s+/i, "") + (nq.books && nq.books.length === 1 ? " from " + nq.books[0].split(" ")[0] : ""));
      case "noteDel":
        if (!confirm("Delete this note?")) return;
        M.notes = M.notes.filter(function (x) { return x.id !== el.dataset.id; }); chrome.storage.local.set({ olNotes: M.notes });
        askState = null; aiState.open = false; return renderHome();
      case "askClose": if (aiState.ctrl) aiState.ctrl.abort(); askState = null; aiState.open = false; aiState.error = ""; return renderHome();
      case "askEdit": askState = null; aiState.open = false; renderHome(); var bar = document.getElementById("askInput"); if (bar) { bar.focus(); bar.select(); } return;
      case "askSetup": askState = null; aiState.mode = "ebook"; return renderAI();
      case "save": saveReview(); if (askState && askState.done) { askState = null; aiState.open = false; return renderHome(); } return renderAI();
      case "saveQuiz": var ids = saveReview(); aiState.open = false; askState = null; return ids.length ? startWith(ids) : renderHome();
      case "saveKey":
        readAIForm();
        var prov = (root.querySelector('input[name="aiProv"]:checked') || {}).value || "claude";
        var next = { provider: prov };
        var ck = root.querySelector("#aiClaudeKey"), cm = root.querySelector("#aiClaudeModel"), gk = root.querySelector("#aiGeminiKey"), gm = root.querySelector("#aiGeminiModel");
        if (ck) next.claudeKey = ck.value; if (cm) next.claudeModel = cm.value;
        if (gk) next.geminiKey = gk.value; if (gm) next.geminiModel = gm.value || AI.GEMINI_DEFAULT;
        var vf = root.querySelector("#aiVerify"); if (vf) next.verify = vf.checked ? "on" : "off";
        var bp = root.querySelector("#aiBackup"), bk = root.querySelector("#aiBackupKey"), bm = root.querySelector("#aiBackupModel");
        if (bp) { next.backup = bp.value; next.backupKey = bk.value; next.backupModel = bm.value; }
        // Ask for access to the provider's API host (optional permission).
        AI.requestAccess(prov, next.backup).then(function (ok) {
          if (!ok) { aiState.error = "Chrome permission to contact the AI provider was not granted."; return renderAI(); }
          AI.save(next, function () { aiState.error = ""; toast(AI.ready() ? "AI settings saved" : "Saved, but no API key entered"); renderAI(); });
        });
        return;
    }
  }

  function onAIChange(e) {
    var t = e.target;
    if (t.name === "aiMode") {
      readAIForm();
      renderAI();
    } else if (t.name === "aiProv") {
      root.querySelector(".aiclaude").hidden = t.value !== "claude";
      root.querySelector(".aigemini").hidden = t.value !== "gemini";
    } else if (t.id === "aiCard") {
      readAIForm(); renderAI();
    } else if (t.id === "ebAttach" && t.files[0]) {
      var bb = ebBook(), ff = t.files[0]; t.value = "";
      toast("Checking the PDF…");
      window.OrthoLensEbook.attachFile(bb.id, ff).then(function () { toast("Figures enabled for " + bb.label); loadBooks(); }, function (err) { aiState.error = err.message; renderAI(); });
    } else if (t.id === "ebFile" && t.files[0]) {
      ebAdd(t.files[0]); t.value = "";
    } else if (t.id === "ebBook") {
      readAIForm(); var e0 = aiState.eb; e0.id = t.value; e0.from = ""; e0.to = ""; e0.hits = null; e0.chap = ""; renderAI();
    } else if (t.id === "ebChap") {
      readAIForm();
      var e1 = aiState.eb; e1.chap = t.value; e1.sec = "";
      if (t.value) {
        var r = t.value.split("-"); e1.from = String(Number(r[0]) + 1); e1.to = String(Number(r[1]) + 1);
        var g1 = guessTopic(t.options[t.selectedIndex].text); if (g1) aiState.topic = g1;
      }
      renderAI();
    } else if (t.id === "ebSec") {
      readAIForm();
      var e2 = aiState.eb; e2.sec = t.value;
      var rr = (t.value || e2.chap).split("-"); e2.from = String(Number(rr[0]) + 1); e2.to = String(Number(rr[1]) + 1);
      var g2 = guessTopic(t.value ? t.options[t.selectedIndex].text : ""); if (g2) aiState.topic = g2;
      renderAI();
    } else if (t.id === "ebFrom" || t.id === "ebTo") {
      readAIForm(); aiState.eb.chap = ""; aiState.eb.sec = ""; renderAI();
    } else if (t.dataset && t.dataset.aiKeep !== undefined) {
      aiState.review.items[Number(t.dataset.aiKeep)].keep = t.checked;
      t.closest(".airv").classList.toggle("off", !t.checked);
      var kept = aiState.review.items.filter(function (q) { return q.keep; }).length;
      var bq = root.querySelector('[data-ai-act="saveQuiz"]'), bs = root.querySelector('[data-ai-act="save"]');
      bq.textContent = "Save " + kept + " & quiz now"; bq.disabled = !kept; bs.disabled = !kept;
    }
  }

  /* ---------- public API ---------- */
  window.OrthoLensMCQ = {
    init: function (el) {
      root = el;
      root.addEventListener("click", onClick);
      root.addEventListener("change", function (e) {
        if (e.target.id === "mcqImport" && e.target.files[0]) { importPack(e.target.files[0]); e.target.value = ""; return; }
        onAIChange(e);
      });
      root.addEventListener("keydown", function (e) {
        if (e.key === "Enter" && e.target.id === "ebQ") { e.preventDefault(); var sb = root.querySelector('[data-ai-act="ebSearch"]'); if (sb) sb.click(); }
      });
      root.addEventListener("input", function (e) {
        if (e.target.id === "aiText") { var l = root.querySelector("#aiLen"); if (l) l.textContent = e.target.value.length + " characters"; }
      });
      root.addEventListener("submit", function (e) { if (e.target.id === "mcqForm") { e.preventDefault(); addMine(e.target); } });
      document.addEventListener("keydown", onKey);
      // Books added or removed in Settings → My ebooks.
      window.addEventListener("ortholens-books-changed", function () { aiState.eb.books = null; if (aiState.open && !aiState.busy && !aiState.review && !askState) renderAI(); });
      if (window.OrthoLensAI) OrthoLensAI.load();
      chrome.storage.local.get({ mcqStats: {}, mcqHistory: [], mcqPacks: {}, mcqMine: [], mcqAI: [], olNotes: [], mcqHidden: {}, olDays: {} }, function (d) {
        M.stats = d.mcqStats || {}; M.history = d.mcqHistory || []; M.packs = d.mcqPacks || {}; M.mine = d.mcqMine || []; M.ai = d.mcqAI || []; M.notes = d.olNotes || []; M.hidden = d.mcqHidden || {}; M.days = d.olDays || {};
        window.dispatchEvent(new Event("ortholens-mcq-ready"));
        M.loaded = true;
        if (!sess && !aiState.open) renderHome();
      });
      renderHome();
    },
    // Cloud sync brought in changes from another device.
    reload: function () {
      chrome.storage.local.get({ mcqStats: {}, mcqHistory: [], mcqPacks: {}, mcqMine: [], mcqAI: [], olNotes: [], mcqHidden: {}, olDays: {} }, function (d) {
        M.stats = d.mcqStats || {}; M.history = d.mcqHistory || []; M.packs = d.mcqPacks || {}; M.mine = d.mcqMine || []; M.ai = d.mcqAI || []; M.notes = d.olNotes || []; M.hidden = d.mcqHidden || {}; M.days = d.olDays || {};
        if (root && !sess && !aiState.busy && !aiState.review && !aiState.open && !aiState.eb.adding) renderHome();
      });
    },
    show: function () { if (root && !sess && !aiState.busy && !aiState.review && !aiState.open && !aiState.eb.adding) renderHome(); },
    // Context menu: "Make MCQs from selection" hands the selected text here.
    aiFromSelection: function (p) {
      sess = null;
      aiState.mode = "text";
      aiState.text = String(p.mcqText || "");
      aiState.book = OrthoLensAI.guessBook(p.title, p.url) || aiState.book;
      aiState.where = (/^https?:/.test(p.url || "") ? p.url : (p.title || "")).slice(0, 200);
      renderAI();
    },
    // From "Search all my books": open the ebook screen on that page.
    openPages: function (id, i) {
      sess = null; askState = null; aiState.review = null; aiState.mode = "ebook";
      loadBooks(function () {
        var eb = aiState.eb, b = (eb.books || []).filter(function (x) { return x.id === id; })[0];
        if (!b) return renderAI();
        eb.id = id; eb.chap = ""; eb.sec = ""; eb.hits = null;
        eb.from = String(Math.max(1, i + 1 - 1)); eb.to = String(Math.min(b.pages, i + 1 + 3));
        var g = guessTopic(window.OrthoLensEbook.where(b, i)); if (g) aiState.topic = g;
        renderAI();
      });
    },
    // For the Today tab.
    summary: function () {
      var c = counts(), d = dashboard();
      return { loaded: M.loaded, due: c.due, deck: c.deck, seen: c.seen, correct: c.correct, total: allQuestions().length, ai: M.ai.length,
        weak: d.topics.slice(0, 3), history: M.history.slice(), days: M.days, notes: M.notes.slice(-3).reverse() };
    },
    quick: function (what, topic) {
      sess = null; askState = null; aiState.open = false; aiState.review = null;
      M.pref = Object.assign({}, M.pref || {}, { src: "all", topic: topic || "All", len: what === "exam" ? "20" : "10" });
      renderHome();
      root.querySelector("#mcqSrc").value = "all";
      var tp = root.querySelector("#mcqTopic"); if (tp) tp.value = topic && [].some.call(tp.options, function (o) { return o.value === topic; }) ? topic : "All";
      root.querySelector("#mcqLen").value = what === "exam" ? "20" : "10";
      start(what === "due" ? "due" : what === "exam" ? "exam" : "new");
    },
    openNote: function (id) { var n = M.notes.filter(function (x) { return x.id === id; })[0]; if (n) { sess = null; askState = null; aiState.open = true; renderNote(n, true); } },
    // AI bar in the panel header.
    ask: ask,
    parseAsk: function (t) { return parseAsk(t, aiState.eb.books || []); },
    pageTopic: pageTopic,
    // From a reference card: open the AI panel with that card selected.
    aiFromCard: function (cardId) { sess = null; aiState.mode = "card"; aiState.card = cardId; renderAI(); },
    // Start a session limited to one card's questions (from the Reference tab).
    quizCard: function (cardId) {
      var ids = allQuestions().filter(function (q) { return q.card === cardId; }).map(function (q) { return q.id; });
      if (!ids.length) { toast("No questions for this card yet"); return false; }
      startWith(shuffle(ids).slice(0, 15));
      return true;
    },
    // Backup helpers
    exportData: function () { return { mcqStats: M.stats, mcqHistory: M.history, mcqPacks: M.packs, mcqMine: M.mine, mcqAI: M.ai, olNotes: M.notes, mcqHidden: M.hidden, olDays: M.days }; },
    importData: function (d) {
      if (!d) return;
      Object.keys(d.mcqStats || {}).forEach(function (k) { if (!M.stats[k]) M.stats[k] = d.mcqStats[k]; });
      (d.olNotes || []).forEach(function (n) { if (n && n.id && !M.notes.some(function (x) { return x.id === n.id; })) M.notes.push(n); });
      chrome.storage.local.set({ olNotes: M.notes });
      Object.keys(d.mcqPacks || {}).forEach(function (n) {
        if (M.packs[n] || !Array.isArray(d.mcqPacks[n])) return;
        M.packs[n] = d.mcqPacks[n].map(function (q) { var x = normalize(q, "pack"); if (x) { x.id = q.id || x.id; x.src = "pack"; } return x; }).filter(Boolean);
      });
      var have = {}; M.mine.forEach(function (q) { have[q.id] = 1; });
      (d.mcqMine || []).forEach(function (q) { var x = normalize(q, "mine"); if (x && !have[x.id]) { x.id = q.id || x.id; x.src = "mine"; M.mine.push(x); } });
      var haveAI = {}; M.ai.forEach(function (q) { haveAI[q.id] = 1; });
      (d.mcqAI || []).forEach(function (q) { var x = normalize(q, "ai"); if (x && !haveAI[x.id]) { x.id = q.id || x.id; x.src = "ai"; M.ai.push(x); } });
      if (Array.isArray(d.mcqHistory) && !M.history.length) M.history = d.mcqHistory.slice(-50);
      save(["stats", "history", "packs", "mine", "ai"]);
      if (!sess) renderHome();
    },
    // For tests and diagnostics.
    _counts: function () { return { bank: BANK.length, gen: GEN.length, total: allQuestions().length }; },
    _all: allQuestions,
    _normalize: normalize
  };
})();
