/* OrthoLens matching engine (shared by the content script and the side panel). */
var OrthoLens = (function () {
  var ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];
  var CARDS = ORTHOLENS_CARDS;

  function norm(s) { return String(s).toUpperCase().replace(/[^A-Z0-9]/g, ""); }
  function escapeRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }

  // Candidate row keys for a grade token: "3b" -> 3B, IIIB, alias+token...
  function candidates(token, alias) {
    var t = norm(token);
    var out = [t];
    var m = t.match(/^(\d{1,2})([A-Z]?)$/);
    if (m && +m[1] <= 10) out.push(ROMAN[+m[1]] + m[2]);
    if (alias) out.slice().forEach(function (c) { out.push(norm(alias) + c); });
    return out;
  }

  function findRow(card, cands) {
    for (var i = 0; i < card.rows.length; i++) {
      var r = card.rows[i];
      var keys = [norm(r.k)].concat((r.m || []).map(norm));
      for (var j = 0; j < cands.length; j++) if (keys.indexOf(cands[j]) !== -1) return r.k;
    }
    return null;
  }

  // Normalize shorthand: "3 b" / "3-b" -> "3b", "III-b" -> "IIIb"
  function prep(text) {
    return (" " + String(text).toLowerCase().replace(/\s+/g, " ") + " ")
      .replace(/\b(\d{1,2}|[ivx]{1,4})[\s\-]([abc])\b(?![a-z])/g, "$1$2")
      .replace(/\bb\/c\b/g, "bc");
  }

  var AFTER_RE = /^[\s:,\-–]*(?:type|grade|stage|class|classification|zone)?\s*([a-z0-9]{1,5})\b/i;
  var BEFORE_RE = /(?:type|grade|stage|zone)\s+([a-z0-9]{1,5})[\s,\-]*$/i;

  // Damerau-free Levenshtein, bounded.
  function lev(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    var prev = [], cur, i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      cur = [i];
      var best = i;
      for (j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (cur[j] < best) best = cur[j];
      }
      if (best > max) return max + 1;
      prev = cur;
    }
    return prev[b.length];
  }

  function gradeAround(t, index, len, card, alias) {
    var g = AFTER_RE.exec(t.slice(index + len));
    var row = g ? findRow(card, candidates(g[1], alias)) : null;
    if (!row) {
      var b = BEFORE_RE.exec(t.slice(0, index));
      if (b) row = findRow(card, candidates(b[1], alias));
    }
    return row;
  }

  // Returns { card, rowKey, alias, fuzzy } or null.
  function match(text) {
    var t = prep(text);
    var best = null;
    function consider(card, alias, idx, len, weak, fuzzy) {
      var rowKey = gradeAround(t, idx, len, card, alias);
      if (weak && !rowKey) return;
      var score = alias.length + (rowKey ? 100 : 0) - (fuzzy ? 50 : 0);
      if (!best || score > best.score) best = { card: card, rowKey: rowKey, alias: alias, fuzzy: !!fuzzy, score: score };
    }
    CARDS.forEach(function (card) {
      [[card.aliases || [], false], [card.weakAliases || [], true]].forEach(function (pair) {
        pair[0].forEach(function (alias) {
          var re = new RegExp("(?:^|[^a-z])(" + escapeRe(alias) + ")(?=$|[^a-z])", "i");
          var m = re.exec(t);
          if (m) consider(card, alias, m.index + m[0].length - alias.length, alias.length, pair[1], false);
        });
      });
    });
    if (best) return best;
    // Typo tolerance on single-word strong aliases of 6+ letters (e.g. "shatzker", "gustillo").
    var words = t.match(/[a-z][a-z'\-]{4,}/g) || [];
    CARDS.forEach(function (card) {
      (card.aliases || []).forEach(function (alias) {
        if (alias.length < 6 || /\s/.test(alias)) return;
        var max = alias.length >= 8 ? 2 : 1;
        words.forEach(function (w) {
          if (lev(w, alias, max) <= max) consider(card, alias, t.indexOf(w), w.length, false, true);
        });
      });
    });
    return best;
  }

  function search(query, list) {
    var q = String(query || "").trim().toLowerCase();
    list = list || CARDS;
    if (!q) return list.slice();
    var words = q.split(/\s+/);
    return list.filter(function (c) {
      var hay = [c.title, c.subtitle, c.category, c.mgmt, c.pearl, c.ao || ""]
        .concat(c.aliases || [], c.weakAliases || [])
        .concat(c.rows.map(function (r) { return r.k + " " + r.d; }))
        .join(" ").toLowerCase();
      return words.every(function (w) { return hay.indexOf(w) !== -1; });
    });
  }

  function byId(id) {
    for (var i = 0; i < CARDS.length; i++) if (CARDS[i].id === id) return CARDS[i];
    return null;
  }

  // "Schatzker VI tibial plateau fracture (metaphyseal–diaphyseal dissociation)"
  function copyText(card, rowKey) {
    if (!card.noun) return null;
    var row = card.rows.filter(function (r) { return r.k === rowKey; })[0];
    if (!row) return null;
    var name = card.copyName || card.title.replace(/\s*\(.*\)\s*/, "");
    var first = row.c;
    if (!first) {
      first = row.d.replace(/\s*\([^)]*\)/g, "").split(/\.\s|;|:\s/)[0].replace(/\.$/, "");
      if (!/^[A-Z]{2}/.test(first)) first = first.charAt(0).toLowerCase() + first.slice(1);
    }
    return name + " " + row.k + " " + card.noun + " (" + first + ")";
  }

  function hostAllowed(host, settings) {
    host = String(host || "").toLowerCase();
    function inList(list) {
      return (list || []).some(function (s) {
        s = String(s).trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
        return s && (host === s || host.slice(-(s.length + 1)) === "." + s);
      });
    }
    if (settings.popupMode === "off") return false;
    if (inList(settings.blockSites)) return false;
    if (settings.popupMode === "allow") return inList(settings.allowSites);
    return true;
  }

  return { match: match, search: search, byId: byId, norm: norm, copyText: copyText, hostAllowed: hostAllowed, cards: CARDS };
})();
