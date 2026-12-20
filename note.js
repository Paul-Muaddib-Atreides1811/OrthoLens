/* Full-tab view of an OrthoLens note (summary, prep sheet or answer). */
(function () {
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function badge(c) {
    if (c === "found") return '<span class="ev ok">✓ in source</span>';
    if (c === "partial") return '<span class="ev part">≈ partly matched</span>';
    if (c === "missing") return '<span class="ev bad">⚠ not found in source</span>';
    return "";
  }
  document.getElementById("print").addEventListener("click", function () { window.print(); });
  chrome.storage.local.get({ olNoteView: null }, function (d) {
    var n = d.olNoteView, el = document.getElementById("note");
    if (!n) { el.innerHTML = "<p>No note to show. Open one from OrthoLens → My notes → ↗ Full tab.</p>"; return; }
    document.title = n.title + " · OrthoLens";
    el.innerHTML = '<div class="bknote"><h3>' + (n.kind === "prep" ? "📋 " : n.kind === "summary" ? "📝 " : "💬 ") + esc(n.title) + '</h3>' +
      (n.kind === "answer" ? '<p class="noteans' + (n.found ? "" : " nf") + '">' + esc(n.answer) + '</p>' : '') +
      (n.sections || []).map(function (sec) {
        return (sec.heading ? '<h4>' + esc(sec.heading) + '</h4>' : '') + '<ul class="notepts">' + (sec.points || []).map(function (p) {
          return '<li>' + esc(p.text) + '<div class="noteq">' + badge(p.check) + ' “' + esc(p.quote) + '”' + (p.ref ? ' <span class="mcqref">📚 ' + esc(p.ref) + '</span>' : '') + '</div></li>';
        }).join("") + '</ul>';
      }).join("") +
      '<div class="muted notemeta">From ' + esc((n.books || []).join(", ")) + ' · written by ' + esc(n.model || "AI") + ' · ' + new Date(n.t).toLocaleDateString() +
      '. ✓ = quote found word-for-word on that page; ⚠ = not found, check the book.</div></div>';
  });
})();
