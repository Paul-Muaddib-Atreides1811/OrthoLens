/* OrthoLens schematic diagrams (inline SVG, no network).
 * OrthoLensDiagrams.render(cardId, hitRowKey) -> SVG string or "".
 * Drawings are simplified teaching schematics, not to scale.
 */
var OrthoLensDiagrams = (function () {
  var BONE = 'fill="#efe6d2" stroke="#8c7a55" stroke-width="1.2"';
  var CART = 'fill="#9fc3e8" stroke="#5b8fc4" stroke-width="0.8"';
  var FX = 'fill="none" stroke="#d1242f" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"';
  var GUIDE = 'fill="none" stroke="#6e7781" stroke-width="1" stroke-dasharray="3 2"';
  var DEP = 'fill="#d1242f" fill-opacity="0.35" stroke="#d1242f" stroke-width="1"';
  var LIG = 'stroke="#6e7781" stroke-width="1.6"';
  var LIGTORN = 'stroke="#d1242f" stroke-width="1.6" stroke-dasharray="2 2"';
  var TXT = 'fill="currentColor" font-family="system-ui,sans-serif"';

  // A row of panels, one per grade. draw(key) returns SVG content in a 70×80 box.
  function panels(keys, draw, hit, w, h) {
    w = w || 70; h = h || 80;
    var gap = 4, out = "";
    keys.forEach(function (k, i) {
      var on = hit === k;
      out += '<g data-k="' + k + '" transform="translate(' + (i * (w + gap)) + ',0)">' +
        '<rect x="0" y="0" width="' + w + '" height="' + (h + 16) + '" rx="6" fill="' + (on ? "#fff4d6" : "none") +
        '" stroke="' + (on ? "#e3b341" : "#d0d7de") + '" stroke-width="1"/>' + draw(k) +
        '<text x="' + (w / 2) + '" y="' + (h + 11) + '" text-anchor="middle" font-size="11" font-weight="700" ' +
        (on ? 'fill="#1f2328"' : TXT) + ">" + k + "</text></g>";
    });
    var W = keys.length * (w + gap) - gap;
    return svg(W, h + 16, out);
  }
  function svg(w, h, body) {
    return '<svg class="ol-dg" viewBox="0 0 ' + w + " " + h + '" width="100%" style="max-height:' + Math.round(h * 1.6) +
      'px" role="img" xmlns="http://www.w3.org/2000/svg">' + body + "</svg>";
  }

  /* ---------- Salter-Harris: epiphysis on top, physis (blue), metaphysis below ---------- */
  function salter(k) {
    var s = '<path d="M15 30 Q15 10 35 10 Q55 10 55 30 Z" ' + BONE + "/>" +
      '<rect x="15" y="30" width="40" height="4" ' + CART + "/>" +
      '<path d="M15 34 L55 34 L50 52 L47 76 L23 76 L20 52 Z" ' + BONE + "/>";
    var f = {
      I: "M15 32 L55 32",
      II: "M55 32 L32 32 L19 48",
      III: "M55 32 L35 32 L35 10",
      IV: "M36 10 L40 32 L51.6 46",
      V: "M15 32 l5 -2 l5 4 l5 -4 l5 4 l5 -4 l5 4 l5 -4 l5 2"
    }[k];
    return s + '<path d="' + f + '" ' + FX + "/>";
  }

  /* ---------- Weber: tibia (left), fibula (right), talus; dashed line = plafond ---------- */
  function weber(k) {
    var s = '<path d="M14 58 Q30 50 46 58 L46 76 L14 76 Z" ' + BONE + "/>" +
      '<path d="M8 4 H40 V54 H15 V66 H8 Z" ' + BONE + "/>" +
      '<path d="M45 4 H54 V66 Q50 76 45 68 Z" ' + BONE + "/>" +
      '<line x1="40" y1="44" x2="45" y2="44" ' + LIG + '/><line x1="40" y1="50" x2="45" y2="50" ' + LIG + "/>" +
      '<line x1="4" y1="54" x2="66" y2="54" ' + GUIDE + "/>";
    var f = { A: "M44 63 L55 60", B: "M44 58 L55 45", C: "M44 30 L55 20" }[k];
    return s + '<path d="' + f + '" ' + FX + "/>";
  }

  /* ---------- Schatzker: proximal tibia AP, lateral on the left ---------- */
  function schatzker(k) {
    var s = '<path d="M6 14 H64 V22 Q60 30 50 34 V78 H20 V34 Q10 30 6 22 Z" ' + BONE + "/>" +
      '<text x="7" y="10" font-size="8" ' + TXT + '>L</text><text x="58" y="10" font-size="8" ' + TXT + ">M</text>";
    var split = '<path d="M25 14 L15 31" ' + FX + "/>";
    var dep = '<ellipse cx="18" cy="17" rx="7" ry="3" ' + DEP + "/>";
    var f = {
      I: split,
      II: split + dep,
      III: '<ellipse cx="17" cy="17" rx="8" ry="3.5" ' + DEP + "/>",
      IV: '<path d="M44 14 L55 31" ' + FX + "/>",
      V: '<path d="M24 14 L35 30 L46 14" ' + FX + "/>",
      VI: '<path d="M24 14 L35 30 L46 14" ' + FX + '/><path d="M20 44 L50 38" ' + FX + "/>"
    }[k];
    return s + f;
  }

  /* ---------- Garden: femoral head + neck, blue line = compressive trabeculae ---------- */
  function garden(k) {
    var rot = { I: -14, II: 0, III: 20, IV: 0 }[k];
    var shift = k === "IV" ? "translate(-6,-5) " : "";
    var shaft = '<path d="M28 34 L52 26 L62 30 L62 78 L46 78 L46 50 Q40 44 30 46 Z" ' + BONE + "/>" +
      '<line x1="40" y1="44" x2="50" y2="72" stroke="#5b8fc4" stroke-width="1.4"/>';
    var head = '<g transform="' + shift + "rotate(" + rot + ' 28 40)"><circle cx="20" cy="32" r="13" ' + BONE + "/>" +
      '<line x1="20" y1="32" x2' + (k === "IV" ? '="27" y2="45"' : '="28" y2="42"') + ' stroke="#5b8fc4" stroke-width="1.4"/></g>';
    var line = k === "I" ? '<path d="M30 30 L29 37" ' + FX + "/>" : '<path d="M30 30 L28 46" ' + FX + "/>";
    return shaft + head + line;
  }

  /* ---------- Pauwels: angle of the fracture line from horizontal ---------- */
  function pauwels(k) {
    var ang = { I: 25, II: 40, III: 65 }[k], r = ang * Math.PI / 180;
    var cx = 35, cy = 44, L = 30;
    var x1 = cx - L * Math.cos(r), y1 = cy + L * Math.sin(r), x2 = cx + L * Math.cos(r), y2 = cy - L * Math.sin(r);
    var ax = cx + 16 * Math.cos(r), ay = cy - 16 * Math.sin(r);
    return '<rect x="14" y="26" width="42" height="36" rx="10" ' + BONE + "/>" +
      '<line x1="4" y1="44" x2="66" y2="44" ' + GUIDE + "/>" +
      '<path d="M' + x1.toFixed(1) + " " + y1.toFixed(1) + " L" + x2.toFixed(1) + " " + y2.toFixed(1) + '" ' + FX + "/>" +
      '<path d="M51 44 A16 16 0 0 0 ' + ax.toFixed(1) + " " + ay.toFixed(1) + '" fill="none" stroke="#1f6feb" stroke-width="1.2"/>' +
      '<text x="36" y="74" text-anchor="middle" font-size="9" ' + TXT + ">" + (k === "I" ? "<30°" : k === "II" ? "30–50°" : ">50°") + "</text>";
  }

  /* ---------- Gartland: lateral view, anterior on the left; dashed = anterior humeral line ---------- */
  function gartland(k) {
    var shaft = '<rect x="28" y="4" width="14" height="49" ' + BONE + "/>";
    var dist = '<rect x="28" y="55" width="14" height="10" ' + BONE + '/><circle cx="32" cy="70" r="8" ' + BONE + "/>";
    var t = { I: "", II: "rotate(-25 42 54)", III: "translate(12 -6) rotate(-15 42 54)", IV: "translate(12 -6) rotate(-15 42 54)" }[k];
    var s = shaft + '<g transform="' + t + '">' + dist + "</g>" + '<line x1="28" y1="4" x2="28" y2="86" ' + GUIDE + "/>";
    if (k === "I") s += '<path d="M28 54 L42 54" ' + FX + "/>";
    if (k === "II") s += '<path d="M28 54 L42 54" ' + FX + "/>";
    if (k === "IV") s += '<g transform="translate(-8 4) rotate(10 42 54)" opacity="0.35">' + dist + "</g>";
    return s;
  }

  /* ---------- Rockwood: acromion (left), clavicle (right), coracoid below ---------- */
  function rockwood(k) {
    var dy = { I: 0, II: -2, III: -8, IV: -3, V: -20, VI: 18 }[k];
    var gap = { I: 0, II: 3, III: 4, IV: 4, V: 4, VI: 4 }[k];
    var s = '<rect x="4" y="44" width="28" height="8" rx="2" ' + BONE + "/>" +
      '<rect x="40" y="64" width="10" height="8" rx="2" ' + BONE + "/>";
    var cx = 32 + gap, cy = 44 + dy;
    var cc = k === "I" || k === "II" ? LIG : LIGTORN;
    if (k !== "VI") s += '<line x1="45" y1="64" x2="45" y2="' + (cy + 8) + '" ' + cc + "/>";
    s += '<rect x="' + cx + '" y="' + cy + '" width="34" height="8" rx="3" ' + BONE + (k === "IV" ? ' stroke-dasharray="3 2"' : "") + "/>";
    s += '<line x1="32" y1="46" x2="' + cx + '" y2="' + (cy + 2) + '" ' + (k === "I" ? LIG : LIGTORN) + "/>";
    if (k === "IV") s += '<text x="49" y="' + (cy - 3) + '" font-size="7" text-anchor="middle" ' + TXT + ">posterior</text>";
    return s;
  }

  /* ---------- Herring: lateral pillar height (lateral = left) ---------- */
  function herring(k) {
    var lat = { A: 1, B: 0.65, "B/C": 0.5, C: 0.3 }[k];
    var base = 62, H = 34;
    function col(x, f, fill) { return '<rect x="' + x + '" y="' + (base - H * f) + '" width="15" height="' + (H * f) + '" ' + fill + "/>"; }
    return '<path d="M6 62 Q35 14 64 62 Z" fill="none" stroke="#8c7a55" stroke-dasharray="2 2"/>' +
      col(12, lat, 'fill="#f2b8b5" stroke="#d1242f"') + col(28, 0.4, BONE) + col(44, 0.85, BONE) +
      '<line x1="6" y1="62" x2="64" y2="62" stroke="#8c7a55" stroke-width="1.2"/>' +
      '<text x="19" y="72" font-size="7" text-anchor="middle" ' + TXT + ">lat</text>";
  }

  /* ---------- Single-image diagrams ---------- */
  function neer() {
    var b = '<rect x="58" y="70" width="30" height="66" ' + BONE + "/>" +
      '<circle cx="52" cy="48" r="26" fill="#cfe1f6" stroke="#5b8fc4" stroke-width="1.2"/>' +
      '<ellipse cx="88" cy="46" rx="13" ry="20" fill="#d4edda" stroke="#2f8a4b" stroke-width="1.2"/>' +
      '<ellipse cx="72" cy="74" rx="8" ry="7" fill="#fde2c8" stroke="#c46f1f" stroke-width="1.2"/>' +
      '<path d="M30 66 Q60 72 98 64" ' + GUIDE + "/>";
    var t = '<g font-size="9" ' + TXT + ">" +
      '<text x="112" y="24">① Head (articular)</text><text x="112" y="40">② Greater tuberosity</text>' +
      '<text x="112" y="56">③ Lesser tuberosity</text><text x="112" y="72">④ Shaft</text>' +
      '<text x="112" y="96" font-weight="700">Displaced part =</text><text x="112" y="108">&gt;1 cm or &gt;45°</text>' +
      '<text x="112" y="124">dashed = surgical neck</text></g>' +
      '<g font-size="9" font-weight="700" fill="#1f2328"><text x="46" y="44">1</text><text x="88" y="44">2</text><text x="69" y="78">3</text><text x="70" y="112">4</text></g>';
    return svg(230, 140, b + t);
  }

  function vancouver(hit) {
    var zone = function (y, h, c, k, label) {
      var on = hit && hit.charAt(0) === k;
      return '<rect x="54" y="' + y + '" width="40" height="' + h + '" fill="' + c + '" fill-opacity="' + (on ? 0.5 : 0.2) + '"/>' +
        '<text x="102" y="' + (y + h / 2 + 3) + '" font-size="9" font-weight="' + (on ? 700 : 400) + '" ' + TXT + ">" + label + "</text>";
    };
    var bone = '<path d="M40 18 L76 12 L88 26 L88 150 L62 150 L62 62 L56 52 L40 36 Z" ' + BONE + "/>" +
      '<circle cx="32" cy="26" r="13" ' + BONE + "/>" +
      '<path d="M30 23 L62 28 Q77 30 78 44 L77 104 Q74 112 71 104 L70 50 Q68 42 58 40 L30 31 Z" fill="#b8c2cc" stroke="#57606a" stroke-width="1"/>';
    return svg(250, 156, bone +
      zone(8, 40, "#2f8a4b", "A", "A: trochanteric (AG / AL)") +
      zone(48, 62, "#d29922", "B", "B: around the stem") +
      zone(110, 42, "#1f6feb", "C", "C: well below the stem tip") +
      '<g font-size="8" ' + TXT + '><text x="102" y="92">B1 fixed · B2 loose</text><text x="102" y="102">B3 loose + poor bone</text></g>');
  }

  function delbet(hit) {
    var lab = function (x, y, k) {
      var on = hit === k;
      return '<text x="' + x + '" y="' + y + '" font-size="10" font-weight="700" ' + (on ? 'fill="#d1242f"' : TXT) + ">" + k + "</text>";
    };
    var w = function (k) { return hit === k ? ' stroke-width="3.4"' : ""; };
    var b = '<path d="M38 40 L80 52 L96 36 L112 44 L110 150 L82 150 L82 92 Q70 74 46 66 Z" ' + BONE + "/>" +
      '<circle cx="30" cy="42" r="18" ' + BONE + "/>" +
      '<path d="M22 58 Q34 52 40 30" fill="none" stroke="#5b8fc4" stroke-width="3"/>';
    var f = '<path d="M22 58 Q34 52 40 30" ' + FX + w("I") + "/>" +
      '<path d="M52 42 L56 64" ' + FX + w("II") + "/>" +
      '<path d="M70 48 L74 76" ' + FX + w("III") + "/>" +
      '<path d="M98 40 L84 96" ' + FX + w("IV") + "/>";
    var t = lab(10, 74, "I") + lab(50, 36, "II") + lab(68, 44, "III") + lab(100, 34, "IV") +
      '<g font-size="9" ' + TXT + '><text x="124" y="50">I transphyseal</text><text x="124" y="64">II transcervical</text>' +
      '<text x="124" y="78">III cervicotrochanteric</text><text x="124" y="92">IV intertrochanteric</text>' +
      '<text x="124" y="112">AVN risk: I &gt; II &gt; III &gt; IV</text><text x="124" y="126">blue = physis</text></g>';
    return svg(240, 156, b + f + t);
  }

  var DEFS = {
    salterharris: function (hit) { return panels(["I", "II", "III", "IV", "V"], salter, hit); },
    weber: function (hit) { return panels(["A", "B", "C"], weber, hit); },
    schatzker: function (hit) { return panels(["I", "II", "III", "IV", "V", "VI"], schatzker, hit); },
    garden: function (hit) { return panels(["I", "II", "III", "IV"], garden, hit); },
    pauwels: function (hit) { return panels(["I", "II", "III"], pauwels, hit); },
    gartland: function (hit) { return panels(["I", "II", "III", "IV"], gartland, hit, 70, 90); },
    rockwood: function (hit) { return panels(["I", "II", "III", "IV", "V", "VI"], rockwood, hit); },
    herring: function (hit) { return panels(["A", "B", "B/C", "C"], herring, hit); },
    neer: function () { return neer(); },
    vancouver: vancouver,
    delbet: delbet
  };

  var NOTES = {
    weber: "Dashed line = tibial plafond. Grey bars = syndesmosis.",
    schatzker: "AP view, lateral (L) on the left. Red shading = depression.",
    garden: "Blue line = primary compressive trabeculae.",
    gartland: "Lateral view, anterior on the left. Dashed = anterior humeral line.",
    rockwood: "Grey = intact ligament, red dashed = torn (AC above, CC below).",
    herring: "Lateral pillar highlighted (left); dashed outline = normal head height."
  };

  return {
    has: function (id) { return !!DEFS[id]; },
    render: function (id, hit) { return DEFS[id] ? DEFS[id](hit || null) : ""; },
    note: function (id) { return NOTES[id] || ""; }
  };
})();
