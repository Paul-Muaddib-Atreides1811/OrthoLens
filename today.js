/* OrthoLens: Today tab. First-run setup, streak, what's due, quick actions,
 * weak spots, a weekly progress chart and recent notes, all in one place. */
(function () {
  var root = document.getElementById("todayRoot");
  if (!root) return;
  var books = null;

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function day(t) { var d = new Date(t); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function go(tab) { window.OrthoLensShowTab && OrthoLensShowTab(tab); }
  function bar(text, run) {
    var i = document.getElementById("askInput");
    i.value = text; i.focus(); i.setSelectionRange(text.length, text.length);
    if (run && window.OrthoLensAsk) OrthoLensAsk(text);
  }

  function streak(days) {
    var n = 0, t = Date.now();
    if (!(days[day(t)] && days[day(t)].n)) t -= 86400000; // today not started yet: count up to yesterday
    while (days[day(t)] && days[day(t)].n) { n++; t -= 86400000; }
    return n;
  }
  // Weekly accuracy for the last 8 weeks (Monday-start), from daily counts or, for older data, sessions.
  function weeks(sum) {
    var out = [], now = new Date(); now.setHours(0, 0, 0, 0);
    var monday = new Date(now); monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
    for (var w = 7; w >= 0; w--) {
      var from = monday.getTime() - w * 7 * 86400000, to = from + 7 * 86400000, n = 0, c = 0;
      for (var t = from; t < to; t += 86400000) { var d = sum.days[day(t)]; if (d) { n += d.n; c += d.c; } }
      if (!n) sum.history.forEach(function (h) { if (h.t >= from && h.t < to) { n += h.n; c += h.c; } });
      var dt = new Date(from);
      out.push({ label: dt.getDate() + "/" + (dt.getMonth() + 1), n: n, p: n ? Math.round(100 * c / n) : null });
    }
    return out;
  }
  function chart(ws) {
    var W = 300, H = 110, bw = 26, gap = (W - 8 * bw) / 9;
    var bars = ws.map(function (w, i) {
      var x = gap + i * (bw + gap), h = w.p === null ? 0 : Math.max(3, (H - 30) * w.p / 100), y = H - 18 - h;
      var col = w.p === null ? "" : w.p >= 80 ? "#2da44e" : w.p >= 60 ? "#d4a72c" : "#cf222e";
      return (w.p === null ? '<rect x="' + x + '" y="' + (H - 20) + '" width="' + bw + '" height="2" fill="currentColor" opacity=".2"/>' :
        '<rect x="' + x + '" y="' + y + '" width="' + bw + '" height="' + h + '" rx="3" fill="' + col + '"><title>' + w.n + ' answered, ' + w.p + '% correct</title></rect>' +
        '<text x="' + (x + bw / 2) + '" y="' + (y - 3) + '" text-anchor="middle" font-size="9" fill="currentColor">' + w.p + '%</text>') +
        '<text x="' + (x + bw / 2) + '" y="' + (H - 5) + '" text-anchor="middle" font-size="8.5" fill="currentColor" opacity=".6">' + w.label + '</text>';
    }).join("");
    return '<svg class="tchart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Weekly accuracy">' + bars + '</svg>';
  }

  function render() {
    var M = window.OrthoLensMCQ, AI = window.OrthoLensAI;
    if (!M || !M.summary) { root.innerHTML = '<p class="muted">Loading…</p>'; return; }
    var s = M.summary();
    if (books === null && window.OrthoLensEbook) { OrthoLensEbook.listBooks().then(function (l) { books = l; render(); }); }
    var nb = (books || []).filter(function (b) { return !b.web; }).length, nw = (books || []).filter(function (b) { return b.web; }).length;
    var aiOk = !!(AI && AI.ready()), asked = !!ls("olAsked");
    var setupDone = ls("olSetupHidden") || (nb && aiOk && asked);
    var st = streak(s.days), td = s.days[day(Date.now())] || { n: 0, c: 0 };
    var h = new Date().getHours(), hello = h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
    var html = '<div class="thello"><b>' + hello + '</b><span class="muted">' + new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "short" }) + '</span></div>';

    if (!setupDone) {
      var step = function (done, n, title, sub, btn, act) {
        return '<li class="' + (done ? "done" : "") + '"><span class="tnum">' + (done ? "✓" : n) + '</span><div><b>' + title + '</b><small>' + sub + '</small></div>' +
          (done ? '' : '<button data-t="' + act + '">' + btn + '</button>') + '</li>';
      };
      html += '<div class="tcard tsetup"><div class="thead"><b>🚀 Get set up</b><button class="link" data-t="hideSetup">Hide</button></div><ol>' +
        step(nb, 1, "Add your textbooks", "Drop Rockwood, Apley, Salter PDFs once. They stay on this device.", "Add PDFs", "books") +
        step(aiOk, 2, "Connect an AI", "Paste a Gemini (free) or Claude key. It's used only for requests you make.", "AI settings", "ai") +
        step(asked, 3, "Try the ✨ bar", "e.g. “10 questions from Apley about osteomyelitis”", "Try it", "try") +
        '</ol></div>';
    }

    html += '<div class="tstats"><div><b>' + (st ? "🔥 " + st : "–") + '</b><small>day streak</small></div><div><b>' + td.n + '</b><small>answered today</small></div>' +
      '<div><b>' + (s.seen ? Math.round(100 * s.correct / s.seen) + "%" : "–") + '</b><small>overall</small></div></div>';

    html += '<div class="tgrid">' +
      '<button class="tbig' + (s.due ? " hot" : "") + '" data-t="due"' + (s.due ? "" : " disabled") + '>🔁 <b>' + s.due + '</b> mistakes due<small>' + (s.due ? "Review now" : s.deck ? s.deck + " in the deck, none due today" : "Wrong answers come back here") + '</small></button>' +
      '<button class="tbig" data-t="quiz">🎯 Quick 10<small>Mixed questions, new first</small></button>' +
      '<button class="tbig" data-t="exam">⏱ Exam block<small>20 questions, timed</small></button>' +
      '<button class="tbig" data-t="cards">🃏 Flashcards<small>Classifications</small></button></div>';

    html += '<div class="tcard"><div class="thead"><b>✨ Ask the bar</b><span class="muted">or press /</span></div><div class="tact">' +
      [["✨ Questions", "10 questions about "], ["💬 Ask", "what do my books say about "], ["📝 Summary", "summarize "], ["📋 Prep", "prep for "],
       ["🖼 X-ray Qs", "5 x-ray questions about "], ["🌐 Save page", "save this page"]].map(function (a) {
        return '<button data-bar="' + esc(a[1]) + '">' + a[0] + '</button>';
      }).join("") + '</div></div>';

    if (s.weak.length) html += '<div class="tcard"><div class="thead"><b>📊 Weak spots</b><span class="muted">tap to drill</span></div>' +
      s.weak.map(function (w) {
        return '<button class="tweak" data-drill="' + esc(w.k) + '"><span>' + esc(w.k) + '</span><i><em style="width:' + w.p + '%" class="' + (w.p >= 80 ? "good" : w.p >= 60 ? "mid" : "low") + '"></em></i><b>' + w.p + '%</b></button>';
      }).join("") + '</div>';

    var ws = weeks(s);
    if (ws.some(function (w) { return w.n; })) html += '<div class="tcard"><div class="thead"><b>📈 Weekly accuracy</b><span class="muted">' + ws.reduce(function (a, w) { return a + w.n; }, 0) + ' answers in 8 weeks</span></div>' + chart(ws) + '</div>';

    if (s.notes.length) html += '<div class="tcard"><div class="thead"><b>📝 Recent notes</b></div><ul class="tnotes">' + s.notes.map(function (n) {
      return '<li><button class="link" data-note="' + esc(n.id) + '">' + (n.kind === "prep" ? "📋 " : n.kind === "summary" ? "📝 " : "💬 ") + esc(n.title) + '</button></li>';
    }).join("") + '</ul></div>';

    html += '<div class="tcard tlib"><b>📚 Library</b> <span class="muted">' + (books === null ? "…" : nb + " book" + (nb === 1 ? "" : "s") + (nw ? " · " + nw + " web page" + (nw === 1 ? "" : "s") : "")) +
      ' · ' + s.total + ' questions (' + s.ai + ' AI-made)</span> <button class="link" data-t="books">Manage</button></div>';
    root.innerHTML = html;
  }

  root.addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (!b) return;
    var M = window.OrthoLensMCQ;
    if (b.dataset.bar !== undefined) return b.dataset.bar === "save this page" ? bar(b.dataset.bar, true) : bar(b.dataset.bar);
    if (b.dataset.drill) { go("mcq"); return M.quick("new", b.dataset.drill); }
    if (b.dataset.note) { go("mcq"); return M.openNote(b.dataset.note); }
    switch (b.dataset.t) {
      case "due": go("mcq"); return M.quick("due");
      case "quiz": go("mcq"); return M.quick("new");
      case "exam": go("mcq"); return M.quick("exam");
      case "cards": return go("quiz");
      case "books": go("set"); var lb = document.getElementById("libBox"); if (lb) lb.scrollIntoView({ block: "start" }); return;
      case "ai": go("mcq"); var a = document.getElementById("mcqAI"); if (a) a.click(); setTimeout(function () { var d = document.querySelector(".aiset"); if (d) { d.open = true; d.scrollIntoView({ block: "start" }); } }, 50); return;
      case "try": return bar("10 questions from Apley about osteomyelitis");
      case "hideSetup": ls("olSetupHidden", "1"); return render();
    }
  });

  function maybe() { var s = document.getElementById("today"); if (s && s.classList.contains("on")) render(); }
  window.addEventListener("ortholens-mcq-ready", maybe);
  window.addEventListener("ortholens-ebook-ready", function () { books = null; maybe(); });
  window.addEventListener("ortholens-books-changed", function () { books = null; maybe(); });
  window.OrthoLensToday = { render: render };
  maybe();
})();
