/* OrthoLens Ward: inpatient list built from the morning ward report (e.g. the WhatsApp
 * "kajian pagi" a junior sends), split by ward (📍) and patient, tracked day to day by MRN.
 * Shows the Sp.OT diagnosis and plan as a checklist, surgery dates, abnormal labs/vitals and
 * pending items, with an AI helper. Patient data stays on this device (not in backups; cloud
 * sync only if switched on), and names/MRNs are replaced by P1, P2… before anything goes to the AI. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var root = null, W = { patients: {} }, meta = { retention: 30, lang: "", filter: "all", sort: "ward", wardOrder: [], compact: true }, ui = { paste: false, open: {}, mid: {}, aiOpen: false, ai: null, busy: false, select: false, sel: {}, undo: null };
  var DAY = 86400000;

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function toast(m) { var t = document.getElementById("toast"); if (!t) return; t.textContent = m; t.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(function () { t.classList.remove("on"); }, 2600); }
  function today() { var d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function fmtDate(iso) { if (!iso) return ""; var d = new Date(iso + "T00:00:00"); return isNaN(d) ? iso : d.toLocaleDateString(undefined, { day: "numeric", month: "short" }); }
  function daysBetween(a, b) { return Math.round((new Date(b + "T00:00:00") - new Date(a + "T00:00:00")) / DAY); }
  // 15/12/2026, 15-12-26, 8/12/26 → 2026-12-15
  function isoFrom(s) {
    var m = /(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/.exec(s || ""); if (!m) return "";
    var y = +m[3]; if (y < 100) y += 2000;
    return y + "-" + String(+m[2]).padStart(2, "0") + "-" + String(+m[1]).padStart(2, "0");
  }
  function norm(s) { return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(); }

  /* ================= Parser ================= */
  var TITLE_RX = /^(?:\d+\s*[.)]\s*)?((?:Tn|Ny|Nn|Nona|An|By|Sdr|Sdri|Mr|Mrs|Ms)\.?)\s+(.+)$/i;
  var HEAD = [
    ["S", /^S\s*[\/:]\s*(.*)$/],
    ["RPS", /^RPS\s*[\/:]?\s*(.*)$/i],
    ["RPD", /^RPD\s*[\/:]?\s*(.*)$/i],
    ["RPO", /^RPO\s*[\/:]?\s*(.*)$/i],
    ["allergy", /^(?:R(?:iw(?:ayat)?)?\.?\s*alergi(?:\s*obat)?)\s*[\/:]?\s*(.*)$/i],
    ["surgHx", /^Riw(?:ayat)?\.?\s*operasi\s*[\/:]?\s*(.*)$/i],
    ["O", /^O\s*[\/:]\s*(.*)$/],
    ["general", /^Status\s+generalis\s*:?\s*(.*)$/i],
    ["local", /^Status\s+lokalis\s*(.*)$/i],
    ["moi", /^MOI\b[^:]*:?\s*(.*)$/i],
    ["support", /^Pemeriksaan\s+penunjang\s*:?\s*(.*)$/i],
    ["lab", /^Lab(?:oratorium)?\b\s*(.*)$/i],
    ["img", /^(?:Foto|Rontgen|X-?ray|CT|MRI|USG|Echo(?:cardiography)?)\b(.*)$/i],
    ["A", /^A\s*\/\s*(.*)$/],
    ["P", /^P\s*\/\s*(.*)$/]
  ];
  // WhatsApp copies formatting as marks: *bold*, _italic_, ~strike~, ```mono```. Remove them
  // (but keep a lone " * " like "Jumlah Lekosit * 18.18" and "____" separators).
  function stripWa(line) {
    return line.replace(/```/g, "")
      .replace(/(^|[\s(])[*_~]+(?=[^\s*_~])/g, "$1")
      .replace(/([^\s*_~])[*_~]+(?=[\s).,:;!?]|$)/g, "$1");
  }
  function cleanText(t) {
    return String(t || "").replace(/\r\n?|[\u2028\u2029\u0085\u000b\u000c]/g, "\n")
      .replace(/[\u00ad\u180e\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/g, "").replace(/[\u00a0\u2000-\u200a\u202f\u205f\u3000]/g, " ")
      .replace(/＊/g, "*")
      .split("\n").map(function (l) { return /^\s*[_\-=]{3,}\s*$/.test(l) ? l : stripWa(l); }).join("\n");
  }
  function stripBullet(l) { return l.replace(/^\s*(?:[•●▪◦*·-]|\d+\s*[.)](?=\s))\s*/, "").trim(); }
  function isBullet(l) { return /^\s*(?:[•●▪◦*·-]|\d+\s*[.)]\s)/.test(l); }

  function parseHeader(line) {
    var l = line.replace(/^\s*\d+\s*[.)]\s*/, "").trim();
    var m = TITLE_RX.exec(l), src;
    if (m) src = m[1] + " " + m[2];
    else if (/^[A-Z][^\/]{1,60}\/\s*[LP]\s*\/\s*\d/.test(l)) src = l; // no Tn./Ny./An. title
    else return null;
    var parts = src.split("/").map(function (x) { return x.trim(); });
    if (parts.length < 3) return null;
    var sex = "", age = "", mrn = "", rest = [];
    parts.slice(1).forEach(function (p) {
      if (!sex && /^[LP]$/i.test(p)) sex = p.toUpperCase();
      else if (!age && /^\d+\s*(tahun|thn|th|tahun\.|bulan|bln|hari|hr|y|yo|mo)?\.?$/i.test(p)) age = p.replace(/\s+/g, " ");
      else if (!mrn && /^\d{5,10}$/.test(p.replace(/[\s.-]/g, ""))) mrn = p.replace(/[\s.-]/g, "");
      else if (p) rest.push(p);
    });
    if (!sex && !age) return null;
    var full = parts[0], tm = /^((?:Tn|Ny|Nn|Nona|An|By|Sdr|Sdri|Mr|Mrs|Ms)\.?)\s+(.+)$/i.exec(full);
    return { title: tm ? tm[1].replace(/\.?$/, ".") : "", name: tm ? tm[2].trim() : full, sex: sex, age: age, mrn: mrn, room: rest.join(" / ") };
  }

  function parseLabs(lines, date) {
    var items = [];
    lines.forEach(function (l) {
      l = stripBullet(l); if (!l) return;
      var m = /^(.*?[A-Za-z][^:]*?)\s*:?\s*\*?\s*(-?\d+(?:[.,]\d+)?)\s*(.*)$/.exec(l);
      if (m && !/^\d/.test(m[1])) items.push({ k: m[1].replace(/\s*\*\s*$/, "").replace(/\s+/g, " ").trim(), v: parseFloat(m[2].replace(",", ".")), u: m[3].trim() });
      else items.push({ k: l, v: null, u: "" });
    });
    return { date: date, items: items };
  }

  function parsePatientBlock(h, lines) {
    var d = { S: "", RPS: "", RPD: "", RPO: "", allergy: "", surgHx: "", O: "", general: [], local: [], moi: "", labs: [], imaging: [], A: [], P: [], other: [] };
    var cur = null, sub = null;
    function push(text) {
      if (!cur) { if (text) d.other.push(text); return; }
      if (cur === "lab") { sub.lines.push(text); return; }
      if (cur === "img") { sub.lines.push(stripBullet(text)); return; }
      if (cur === "local") { sub.lines.push(text); return; }
      if (cur === "A" || cur === "P") { var t = stripBullet(text); if (t) sub.items.push(t); return; }
      if (cur === "general") { d.general.push(stripBullet(text)); return; }
      if (cur === "support") { d.other.push(text); return; }
      d[cur] = (d[cur] ? d[cur] + "\n" : "") + text;
    }
    lines.forEach(function (raw) {
      var line = raw.trim(); if (!line) return;
      for (var i = 0; i < HEAD.length; i++) {
        var m = HEAD[i][1].exec(line); if (!m) continue;
        var k = HEAD[i][0], rest = (m[1] || "").trim();
        if (k === "S" && /^S\s*:\s*\d/.test(line)) break; // "S : 37,1 °C" is a temperature, not Subjective
        cur = k;
        if (k === "lab") { sub = { date: isoFrom(rest), lines: [] }; d.labs.push(sub); return; }
        if (k === "img") { sub = { title: line.replace(/\s*\(?\s*\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4}\s*\)?\s*:?\s*$/, "").replace(/:\s*$/, ""), date: isoFrom(line), lines: [] }; d.imaging.push(sub); return; }
        if (k === "local") { sub = { title: rest.replace(/:\s*$/, ""), lines: [] }; d.local.push(sub); return; }
        if (k === "A" || k === "P") {
          var by = (/^(Sp\.?\s*[A-Z][A-Za-z.]*|IGD|DPJP|PPDS|Bedah|Anestesi)\b\.?/i.exec(rest) || [""])[0];
          var after = rest.slice(by.length).replace(/^[\s:.\-]+/, "");
          sub = { by: by.replace(/\s+/g, "") || "", items: [] }; d[k].push(sub);
          if (after) sub.items.push(stripBullet(after));
          return;
        }
        if (rest) push(rest);
        return;
      }
      push(line);
    });
    d.labs = d.labs.map(function (s) { return parseLabs(s.lines, s.date); }).filter(function (s) { return s.items.length; });
    d.vitals = parseVitals(d.O + "\n" + d.other.join("\n"));
    return d;
  }
  function parseVitals(t) {
    var v = {}, m;
    if ((m = /\bTD\s*:?\s*(\d{2,3})\s*\/\s*(\d{2,3})/i.exec(t))) { v.sys = +m[1]; v.dia = +m[2]; }
    if ((m = /\b(?:Nadi|N|HR)\s*:?\s*(\d{2,4})\s*x/i.exec(t))) v.hr = +m[1];
    if ((m = /\bRR\s*:?\s*(\d{1,3})/i.exec(t))) v.rr = +m[1];
    if ((m = /\b(?:Suhu|S|T)\s*:?\s*(\d{2}(?:[.,]\d)?)\s*(?:°|C\b|$|\n)/im.exec(t))) v.temp = parseFloat(m[1].replace(",", "."));
    if ((m = /SpO\s*[2₂]\s*:?\s*(\d{2,3})\s*%/i.exec(t))) v.spo2 = +m[1];
    if ((m = /GCS\s*:?\s*(E\s*\d\s*V\s*[\dTx]\s*M\s*\d)/i.exec(t))) v.gcs = m[1].replace(/\s+/g, "");
    if ((m = /Keadaan\s*umum\s*:?\s*([^\n]+)/i.exec(t))) v.ku = m[1].trim();
    return v;
  }

  // Whole report → [{ward, header, day}]
  function parseReport(text) {
    var lines = cleanText(text).split("\n"), ward = "", out = [], cur = null;
    function close() { if (cur) { cur.day = parsePatientBlock(cur.h, cur.lines); out.push(cur); cur = null; } }
    lines.forEach(function (raw) {
      var line = raw.trim();
      if (/^📍/.test(line)) { close(); ward = line.replace(/^📍\s*/, "").replace(/\s*:\s*\d+\s*pasien.*$/i, "").replace(/\s*:\s*$/, "").trim(); return; }
      if (/^_{3,}|^-{5,}|^={5,}/.test(line)) { close(); return; }
      if (/^terima\s*kasih/i.test(line)) { close(); return; }
      var h = parseHeader(line);
      if (h) { close(); cur = { ward: ward || (h.room.split(/\s+kamar|\s*\/\s*/i)[0] || "").trim(), h: h, lines: [] }; return; }
      if (cur) cur.lines.push(raw);
    });
    close();
    return out;
  }

  /* ================= Clinical rules ================= */
  var LABS = [
    [/^(hb|hgb|hemoglobin|haemoglobin)\b/i, "Hb", 12, 17.5],
    [/(\bwbc\b|leuko|lekosit|leukosit)/i, "WBC", 4, 11],
    [/(\bplt\b|trombosit|platelet)/i, "PLT", 150, 450],
    [/(\bhct\b|hematokrit|haematocrit)/i, "Hct", 36, 52],
    [/^(na|natrium)\b/i, "Na", 135, 145],
    [/^(k|kalium)\b/i, "K", 3.5, 5.1],
    [/^(cl|klorida|chloride)\b/i, "Cl", 98, 107],
    [/(ca\s*ion|calcium\s*ion|kalsium\s*ion|ion(?:ized)?\s*ca)/i, "Ca ion", 1.12, 1.32],
    [/(\bgds\b|glukosa\s*sewaktu|gula\s*darah\s*sewaktu|\bgd\s*sewaktu|\bgdp\b|glukosa)/i, "GDS", 70, 200],
    [/(kreatinin|creatinin|creatinine|^cr\b)/i, "Creat", 0.5, 1.3],
    [/\binr\b/i, "INR", 0.8, 1.4],
    [/\baptt\b/i, "APTT", 22, 40],
    [/^pt\b/i, "PT", 9, 14],
    [/albumin/i, "Albumin", 3.5, 5.2],
    [/(\besr\b|\bled\b|laju\s*endap)/i, "ESR", 0, 30],
    [/\bcrp\b/i, "CRP", 0, 10]
  ];
  function labKey(k) { for (var i = 0; i < LABS.length; i++) if (LABS[i][0].test(k)) return LABS[i]; return null; }
  function latest(p) { return p.days[p.days.length - 1]; }
  function lastLab(p) {
    var best = null;
    p.days.forEach(function (d) { d.day.labs.forEach(function (l) { if (!best || (l.date || d.date) >= (best.date || "")) best = { date: l.date || d.date, items: l.items }; }); });
    return best;
  }
  function flagsFor(p) {
    var f = [], d = latest(p).day, v = d.vitals || {};
    if (v.hr > 250) f.push({ s: "typo", t: "N " + v.hr + " x/m: typo?" });
    else if (v.hr > 110 || (v.hr && v.hr < 50)) f.push({ s: "bad", t: "N " + v.hr });
    if (v.sys >= 160 || v.dia >= 100) f.push({ s: "bad", t: "TD " + v.sys + "/" + v.dia });
    if (v.sys && v.sys < 90) f.push({ s: "bad", t: "TD " + v.sys + "/" + v.dia + " (low)" });
    if (v.temp >= 38) f.push({ s: "bad", t: "Febris " + v.temp + "°" });
    if (v.rr > 24) f.push({ s: "bad", t: "RR " + v.rr });
    if (v.spo2 && v.spo2 < 95) f.push({ s: "bad", t: "SpO₂ " + v.spo2 + "%" });
    if (v.gcs && v.gcs !== "E4V5M6") f.push({ s: "bad", t: "GCS " + v.gcs });
    var L = lastLab(p);
    if (L) {
      L.items.forEach(function (it) {
        var r = labKey(it.k); if (!r || it.v == null) return;
        if (it.v < r[2]) f.push({ s: "lab", t: r[1] + " " + it.v + " ↓" });
        else if (it.v > r[3]) f.push({ s: "lab", t: r[1] + " " + it.v + " ↑" });
      });
      var age = L.date ? daysBetween(L.date, latest(p).date) : 0;
      if (age >= 5) f.push({ s: "old", t: "Labs " + age + " d old" });
    }
    d.imaging.forEach(function (im) { if (im.lines.some(function (l) { return /belum\s*ada\s*bacaan|menunggu\s*bacaan/i.test(l); })) f.push({ s: "pend", t: im.title.replace(/^Foto\s*/i, "") + ": no reading yet" }); });
    return f;
  }
  // Surgical status from A/P of the orthopaedic team.
  function otOf(d, which) {
    var g = d[which].filter(function (x) { return /OT|ORT|IGD|^$/i.test(x.by); });
    return (g.length ? g : d[which].slice(0, 1)).reduce(function (a, x) { return a.concat(x.items); }, []);
  }
  function surgical(p) {
    var d = latest(p).day, plan = otOf(d, "P").join(" \n "), dx = otOf(d, "A").join(" \n "), all = plan + "\n" + dx;
    var pro = /\bpro\s+([^\n(]+?)(?:\s*\(|\n|$)/i.exec(plan) || /\bpro\s+([^\n(]+?)(?:\s*\(|\n|$)/i.exec(dx);
    var post = /\b(post|pasca|s\/p)\s*(op|operasi|[a-z]+)/i.exec(dx) || /\bPOD\s*\d+/i.exec(all);
    var date = (/(?:tanggal|tgl|jadwal|op(?:erasi)?)\s*(?:tanggal|tgl)?\s*(\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4})/i.exec(all) || [])[1];
    var planTxt = pro ? "pro " + pro[1].trim() : "";
    if (p.opDone && (!planTxt || planTxt === p.opWhat || latest(p).date <= p.opDone))
      return { plan: "", post: true, opDate: "", done: p.opDone, what: p.opWhat || "" };
    var mp = p.opPlan || null;
    if (mp && (mp.what || mp.newOp || !planTxt)) planTxt = mp.what ? "pro " + mp.what.replace(/^\s*pro\s+/i, "") : "rencana operasi";
    return { plan: planTxt, post: !!post && !pro && !mp, opDate: mp && mp.date ? mp.date : date ? isoFrom(date) : "", mine: !!(mp && mp.date) };
  }
  // Quick actions (one patient or several), each with an undo.
  // Post-operative day: operated on the 19th → POD 0 on the 19th, POD 1 on the 20th.
  function pod(d) { return Math.max(0, daysBetween(d, today())); }
  function snap(p) { return { id: p.id, status: p.status, dischargedAt: p.dischargedAt, missing: p.missing, opDone: p.opDone, opWhat: p.opWhat, logged: p.logged, opPlan: p.opPlan, done: p.todos.map(function (t) { return t.done; }) }; }
  function markOp(list) {
    var undo = list.map(snap), d = today();
    list.forEach(function (p) {
      var s = surgical(p); p.opWhat = s.plan || p.opWhat || ""; p.opDone = d; delete p.opPlan;
      ui.keep = ui.keep || {}; ui.stay = ui.stay || {}; ui.stay[p.id] = 1;
      p.todos.forEach(function (t) { if (/^\s*pro\b/i.test(t.text)) { t.done = true; ui.keep[p.id + ":" + t.k] = 1; } });
      p.t = Date.now();
    });
    save(); setUndo("✅ " + (list.length === 1 ? shortName(list[0]) : list.length + " pasien") + " sudah op → masuk Post-op. Tetap di daftar sampai ditekan 🏠 Pulang. Operasi bukan hari ini? Ketuk tanda POD untuk ganti tanggal.", undo);
    var toLog = list.filter(function (p) { return !p.logged; });
    if (toLog.length && window.OrthoLensCaseAdd) ui.logSheet = { ids: toLog.map(function (p) { return p.id; }), date: d };
  }
  // Diagnosis + tindakan for the case log (never the patient's name or RM).
  function caseOf(p) {
    var d = latest(p).day, s = surgical(p), prev = window.OrthoLensCaseGet && OrthoLensCaseGet(p.logCase);
    if (prev) return { dx: prev.dx || "", tx: prev.tx || "", prev: true };
    return { dx: otOf(d, "A").join(", "), tx: String(s.what || s.plan || p.opWhat || "").replace(/^\s*pro\s+/i, "") };
  }
  function logSheet() {
    var L = ui.logSheet; if (!L) return "";
    var roles = (window.OrthoLensCaseRoles && OrthoLensCaseRoles()) || ["Surgeon", "Assistant"], last = (window.OrthoLensCaseLastRole && OrthoLensCaseLastRole()) || roles[0];
    var rows = L.ids.map(function (id, i) {
      var p = W.patients[id]; if (!p) return ""; var c = caseOf(p);
      return '<div class="wlrow"><label class="wlinc"><input type="checkbox" data-wlinc="' + i + '" checked> <b>' + esc(shortName(p)) + '</b> <small>(nama tidak ikut ke log' + (c.prev ? '; sudah ada di log, akan diperbarui, tidak dobel' : '') + ')</small></label>' +
        '<label class="stack">Diagnosis<input data-wldx="' + i + '" value="' + esc(c.dx) + '"></label>' +
        '<label class="stack">Tindakan<input data-wltx="' + i + '" value="' + esc(c.tx) + '"></label></div>';
    }).join("");
    return '<div class="overlay wlsheet" data-wlclose="1"><div class="wlbox" role="dialog" aria-label="Catat ke log kasus">' +
      '<h3>📝 Catat ke log kasus?</h3>' + rows +
      '<div class="wlmeta"><label class="stack">Peran<select id="wlRole">' + roles.map(function (r) { return '<option' + (r === last ? " selected" : "") + '>' + esc(r) + '</option>'; }).join("") + '</select></label>' +
      '<label class="stack">Tanggal operasi<input type="date" id="wlDate" max="' + today() + '" value="' + esc(L.date) + '"></label></div>' +
      '<div class="row"><button class="primary" data-wlsave="1">Simpan ke log</button><button data-wlclose="1">Nanti saja</button></div></div></div>';
  }
  /* Date sheet: pick the planned or the done operation date; nothing is saved until "Simpan". */
  function addDays(n) { var d = new Date(today() + "T00:00:00"); d.setDate(d.getDate() + n); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }
  function dateSheet() {
    var D = ui.dateSheet; if (!D) return "";
    var p = W.patients[D.pid]; if (!p) { ui.dateSheet = null; return ""; }
    var s = surgical(p), plan = D.kind === "plan";
    var val = plan ? (s.post ? "" : s.opDate || "") : (s.done || today());
    var chips = plan ? [["Hari ini", 0], ["Besok", 1], ["Lusa", 2], ["+3 hari", 3], ["+7 hari", 7]] : [["Hari ini", 0], ["Kemarin", -1], ["2 hari lalu", -2], ["3 hari lalu", -3]];
    var what = plan ? (p.opPlan && p.opPlan.what) || (!s.post ? String(s.plan || "").replace(/^\s*pro\s+/i, "").replace(/^rencana operasi$/, "") : "") : "";
    return '<div class="overlay wdsheet"><div class="wlbox wdsbox" role="dialog" aria-label="' + (plan ? "Jadwal operasi" : "Tanggal operasi") + '">' +
      '<h3>' + (plan ? "🗓 Jadwal operasi" : "📅 Tanggal operasi (POD)") + '</h3><p class="muted">' + esc(shortName(p)) + (plan && s.post ? ' · sudah post-op: ini operasi baru' : '') + '</p>' +
      '<label class="stack">Tanggal<input type="date" id="wdsDate" value="' + esc(val) + '"' + (plan ? '' : ' max="' + today() + '"') + '></label>' +
      '<div class="chips wdschips">' + chips.map(function (c) { var v = addDays(c[1]); return '<button class="chip' + (v === val ? " on" : "") + '" data-wds="pick" data-v="' + v + '">' + c[0] + ' <small>' + esc(fmtDate(v)) + '</small></button>'; }).join("") + '</div>' +
      (plan ? '<label class="stack">Rencana tindakan <small class="muted">(boleh kosong)</small><input id="wdsWhat" value="' + esc(what) + '" placeholder="mis. ORIF plate" autocapitalize="off"></label>' : '') +
      '<div class="row"><button class="primary" data-wds="save">Simpan</button>' + (plan && p.opPlan ? '<button class="danger" data-wds="clear">Hapus jadwal</button>' : '') + '<button data-wds="cancel">Batal</button></div></div></div>';
  }
  function dateSheetAct(act, el) {
    var D = ui.dateSheet, box = root.querySelector(".wdsbox"); if (!D || !box) return;
    var p = W.patients[D.pid]; if (!p) { ui.dateSheet = null; return render(); }
    var inp = $("#wdsDate", box);
    if (act === "pick") { inp.value = el.dataset.v; Array.prototype.forEach.call(box.querySelectorAll("[data-wds=pick]"), function (b) { b.classList.toggle("on", b === el); }); return; }
    if (act === "cancel") { ui.dateSheet = null; return render(); }
    if (act === "clear") { setUndo(shortName(p) + ": jadwal operasi dihapus", [snap(p)]); delete p.opPlan; p.t = Date.now(); save(); ui.dateSheet = null; return render(); }
    var v = inp.value;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) { inp.focus(); return toast("Pilih tanggal dulu"); }
    var u0 = [snap(p)], s0 = surgical(p);
    if (D.kind === "done") {
      if (v > today()) v = today();
      p.opDone = v; p.t = Date.now(); save(); ui.dateSheet = null;
      setUndo(shortName(p) + ": tanggal operasi " + fmtDate(v) + " (POD " + pod(v) + ")", u0);
      return render();
    }
    var newOp = !!(p.opPlan && p.opPlan.newOp);
    if (s0.post && p.opDone) {
      if (!confirm(shortName(p) + " sudah ditandai post-op. Jadwalkan operasi baru?")) return;
      newOp = true; delete p.opDone; delete p.opWhat; delete p.logged;
    }
    var what = ($("#wdsWhat", box).value || "").trim().replace(/^pro\s+/i, "");
    p.opPlan = { date: v, what: what }; if (newOp) p.opPlan.newOp = true;
    p.t = Date.now(); save(); ui.dateSheet = null;
    var din = daysBetween(today(), v);
    setUndo(shortName(p) + ": rencana operasi " + fmtDate(v) + (din > 1 ? " (" + din + " hari lagi)" : din === 1 ? " (besok)" : din === 0 ? " (hari ini)" : ""), u0);
    render();
  }
  function saveLogSheet() {
    var L = ui.logSheet, box = root.querySelector(".wlbox"); if (!L || !box) return;
    var role = $("#wlRole", box).value, date = $("#wlDate", box).value || today(), out = [], done = [];
    if (date > today()) date = today();
    L.ids.forEach(function (id) { var q = W.patients[id]; if (q && q.opDone && q.opDone !== date) { q.opDone = date; q.t = Date.now(); } });
    L.ids.forEach(function (id, i) {
      var p = W.patients[id], inc = box.querySelector('[data-wlinc="' + i + '"]'); if (!p || !inc || !inc.checked) return;
      var dx = box.querySelector('[data-wldx="' + i + '"]').value.trim(), tx = box.querySelector('[data-wltx="' + i + '"]').value.trim();
      if (!dx && !tx) return;
      out.push({ dx: dx, tx: tx, role: role, date: date, id: p.logCase }); done.push(p);
    });
    if (!out.length) { ui.logSheet = null; return render(); }
    var n = window.OrthoLensCaseAdd(out);
    done.forEach(function (p, i) { p.logged = date; if (out[i].id) p.logCase = out[i].id; p.t = Date.now(); }); save();
    ui.logSheet = null; render(); toast(n + " kasus dicatat ke log");
  }
  function discharge(list) {
    var undo = list.map(snap);
    list.forEach(function (p) { p.status = "discharged"; p.dischargedAt = Date.now(); p.missing = false; p.t = Date.now(); });
    save(); setUndo((list.length === 1 ? shortName(list[0]) : list.length + " pasien") + " dipulangkan", undo);
  }
  function setUndo(msg, items) {
    ui.undo = { msg: msg, items: items }; clearTimeout(setUndo.t);
    setUndo.t = setTimeout(function () { ui.undo = null; render(); }, 10000);
  }
  function doUndo() {
    if (!ui.undo) return;
    ui.undo.items.forEach(function (u) {
      var p = W.patients[u.id]; if (!p) return;
      ["status", "dischargedAt", "missing", "opDone", "opWhat", "logged", "opPlan"].forEach(function (k) { if (u[k] === undefined) delete p[k]; else p[k] = u[k]; });
      p.todos.forEach(function (t, i) { if (i < u.done.length) t.done = u.done[i]; });
      p.t = Date.now();
    });
    ui.undo = null; save();
  }

  /* ================= Storage ================= */
  function save() { chrome.storage.local.set({ olWard: W.patients }); }
  function saveMeta() { chrome.storage.local.set({ olWardMeta: meta }); }
  /* ---- X-ray / photos: IndexedDB on this device only (not in backup, sync or AI) ---- */
  var IMGS = {}, IMGDB = null;
  function idb() {
    return IMGDB || (IMGDB = new Promise(function (res, rej) {
      var r = indexedDB.open("ortholens-ward-img", 1);
      r.onupgradeneeded = function () { var st = r.result.createObjectStore("img", { keyPath: "id" }); st.createIndex("pid", "pid"); };
      r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); };
    }));
  }
  function itx(mode, fn) {
    return idb().then(function (db) { return new Promise(function (res, rej) {
      var t = db.transaction("img", mode), out = fn(t.objectStore("img"));
      t.oncomplete = function () { res(out && "result" in out ? out.result : out); }; t.onerror = t.onabort = function () { rej(t.error || new Error("IndexedDB")); };
    }); });
  }
  function imgsOf(id) { return IMGS[id] || []; }
  function loadImgs() {
    return itx("readonly", function (st) { return st.getAll(); }).then(function (all) {
      IMGS = {};
      (all || []).forEach(function (x) { (IMGS[x.pid] = IMGS[x.pid] || []).push({ id: x.id, pid: x.pid, date: x.date, label: x.label, thumb: x.thumb, t: x.t }); });
      Object.keys(IMGS).forEach(function (k) { IMGS[k].sort(function (a, b) { return a.t - b.t; }); });
    }).catch(function () {});
  }
  function delImgsOf(ids) {
    var drop = []; ids.forEach(function (id) { imgsOf(id).forEach(function (x) { drop.push(x.id); }); delete IMGS[id]; });
    if (drop.length) itx("readwrite", function (st) { drop.forEach(function (k) { st.delete(k); }); }).catch(function () {});
  }
  // Shrink to max 2000 px (re-encoding also drops EXIF, e.g. GPS) + a small thumbnail.
  function shrink(file) {
    return new Promise(function (res, rej) {
      var url = URL.createObjectURL(file), im = new Image();
      im.onload = function () {
        var draw = function (max, q, asURL) {
          var k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement("canvas");
          c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
          var g = c.getContext("2d"); g.fillStyle = "#000"; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
          return asURL ? c.toDataURL("image/jpeg", q) : new Promise(function (r2) { c.toBlob(r2, "image/jpeg", q); });
        };
        var thumb = draw(260, 0.7, true);
        draw(2000, 0.85).then(function (blob) { URL.revokeObjectURL(url); res({ blob: blob, thumb: thumb }); });
      };
      im.onerror = function () { URL.revokeObjectURL(url); rej(new Error("Not an image")); };
      im.src = url;
    });
  }
  function addImages(id, files) {
    var p = W.patients[id]; if (!p || !files.length) return;
    toast("Menyimpan " + files.length + " foto…");
    var n = 0;
    return Array.prototype.reduce.call(files, function (pr, f) {
      return pr.then(function () { return shrink(f); }).then(function (r) {
        var x = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), pid: id, date: today(), label: "Rontgen", thumb: r.thumb, blob: r.blob, t: Date.now() + n };
        return itx("readwrite", function (st) { st.put(x); }).then(function () { delete x.blob; (IMGS[id] = IMGS[id] || []).push(x); n++; });
      }).catch(function () {});
    }, Promise.resolve()).then(function () {
      ui.open[id] = true; render(); toast(n ? n + " foto disimpan di perangkat ini" : "Foto tidak bisa dibaca");
    });
  }
  function imgSection(p) {
    var xs = imgsOf(p.id);
    return '<div class="wsec"><h4>📷 Foto / rontgen' + (xs.length ? ' (' + xs.length + ')' : '') + '</h4><div class="wthumbs">' +
      xs.map(function (x) { return '<button class="wthumb" data-wpid="' + esc(p.id) + '" data-wthumb="' + esc(x.id) + '"><img src="' + x.thumb + '" alt=""><span>' + esc(x.label) + ' · ' + esc(fmtDate(x.date)) + '</span></button>'; }).join("") +
      '<button class="wthumb wadd2" data-wimg="1">＋<span>Tambah foto</span></button></div></div>';
  }
  // Full-screen viewer: pinch/double-tap to zoom, ‹ › to move, label editable.
  function openViewer(id, imgId) { ui.view = { pid: id, img: imgId, zoom: false }; renderViewer(); }
  function renderViewer() {
    var V = ui.view, old = document.getElementById("wdView"); if (old) { var u = old.dataset.url; if (u) URL.revokeObjectURL(u); old.remove(); }
    if (!V) return;
    var xs = imgsOf(V.pid), i = xs.findIndex(function (x) { return x.id === V.img; }), x = xs[i], p = W.patients[V.pid];
    if (!x) { ui.view = null; return; }
    var el = document.createElement("div"); el.id = "wdView"; el.className = "wview" + (V.zoom ? " zoom" : "");
    el.innerHTML = '<div class="wvbar"><button data-wv="close" aria-label="Tutup">✕</button><input id="wvLabel" value="' + esc(x.label) + '" aria-label="Label"><span>' + esc(fmtDate(x.date)) + ' · ' + (i + 1) + '/' + xs.length + '</span><button data-wv="del" aria-label="Hapus foto">🗑</button></div>' +
      '<div class="wvimg"><img alt=""></div>' +
      (xs.length > 1 ? '<button class="wvnav prev" data-wv="prev" aria-label="Sebelumnya">‹</button><button class="wvnav next" data-wv="next" aria-label="Berikutnya">›</button>' : '') +
      '<div class="wvcap">' + esc(p ? shortName(p) : "") + ' · ketuk 2× untuk zoom</div>';
    el.addEventListener("click", onViewer);
    el.addEventListener("dblclick", function (e) { if (e.target.tagName === "IMG") { V.zoom = !V.zoom; el.classList.toggle("zoom", V.zoom); } });
    el.addEventListener("change", function (e) {
      if (e.target.id !== "wvLabel") return;
      var lbl = e.target.value.trim() || "Rontgen"; x.label = lbl;
      itx("readwrite", function (st) { var g = st.get(x.id); g.onsuccess = function () { if (g.result) { g.result.label = lbl; st.put(g.result); } }; });
      render();
    });
    document.body.appendChild(el);
    itx("readonly", function (st) { return st.get(x.id); }).then(function (r) {
      if (!r || !r.blob || !document.body.contains(el)) return;
      var u = URL.createObjectURL(r.blob); el.dataset.url = u; el.querySelector(".wvimg img").src = u;
    });
  }
  function onViewer(e) {
    var b = e.target.closest && e.target.closest("[data-wv]"); if (!b) return;
    var V = ui.view, xs = imgsOf(V.pid), i = xs.findIndex(function (x) { return x.id === V.img; });
    if (b.dataset.wv === "close") { ui.view = null; return renderViewer(); }
    if (b.dataset.wv === "prev" || b.dataset.wv === "next") { V.img = xs[(i + (b.dataset.wv === "next" ? 1 : xs.length - 1)) % xs.length].id; V.zoom = false; return renderViewer(); }
    if (b.dataset.wv === "del") {
      if (!confirm("Hapus foto ini dari perangkat?")) return;
      var gone = xs[i]; IMGS[V.pid] = xs.filter(function (x) { return x !== gone; });
      itx("readwrite", function (st) { st.delete(gone.id); });
      V.img = IMGS[V.pid].length ? IMGS[V.pid][Math.min(i, IMGS[V.pid].length - 1)].id : null;
      if (!V.img) ui.view = null;
      renderViewer(); render();
    }
  }
  document.addEventListener("keydown", function (e) { if (ui.view && e.key === "Escape") { ui.view = null; renderViewer(); } });

  function load(cb) {
    chrome.storage.local.get({ olWard: {}, olWardMeta: null }, function (d) {
      W.patients = d.olWard || {};
      if (d.olWardMeta) meta = Object.assign(meta, d.olWardMeta);
      // Discharged patients are deleted after the retention period.
      var cut = Date.now() - (meta.retention || 30) * DAY, n = 0;
      var purged = [];
      Object.keys(W.patients).forEach(function (id) { var p = W.patients[id]; if (p.status === "discharged" && (p.dischargedAt || 0) < cut) { delete W.patients[id]; purged.push(id); n++; } });
      if (n) save();
      loadImgs().then(function () { if (purged.length) delImgsOf(purged); if (root) render(); });
      if (cb) cb();
    });
  }
  function pid(h) { return h.mrn ? "mrn:" + h.mrn : "name:" + norm(h.title + " " + h.name); }
  function todoKey(t) { return norm(t).slice(0, 80); }

  function importReport(text, date) { return importParsed(parseReport(text), date); }
  function importParsed(parsed, date) {
    if (!parsed.length) return { n: 0 };
    var seen = {}, added = 0, updated = 0, order = [];
    parsed.forEach(function (x) {
      var id = pid(x.h), p = W.patients[id];
      if (order.indexOf(x.ward) === -1 && x.ward) order.push(x.ward);
      if (!p) { p = W.patients[id] = { id: id, first: date, days: [], todos: [], note: "", status: "active" }; added++; } else updated++;
      seen[id] = 1;
      p.title = x.h.title; p.name = x.h.name; p.sex = x.h.sex; p.age = x.h.age; p.mrn = x.h.mrn; p.room = x.h.room; p.ward = x.ward;
      if (p.status === "discharged") { p.status = "active"; delete p.dischargedAt; }
      p.days = p.days.filter(function (d) { return d.date !== date; });
      p.days.push({ date: date, day: x.day });
      p.days.sort(function (a, b) { return a.date < b.date ? -1 : 1; });
      if (p.days.length > 21) p.days = p.days.slice(-21);
      p.last = p.days[p.days.length - 1].date;
      // Plans become a checklist; ticks are kept when the same item appears again.
      var d = latest(p).day, keep = {};
      p.todos.forEach(function (t) { keep[t.k] = t; });
      var todos = [];
      d.P.forEach(function (g) { g.items.forEach(function (it) { var k = todoKey(it), old = keep[k]; todos.push({ k: k, text: it, by: g.by, done: old ? old.done : false, mine: old && old.mine ? true : undefined }); delete keep[k]; }); });
      Object.keys(keep).forEach(function (k) { if (keep[k].mine) todos.push(keep[k]); }); // your own to-dos stay
      p.todos = todos;
      p.missing = false;
      p.t = Date.now();
    });
    // Active patients missing from the newest report: probably discharged.
    var newest = Object.keys(W.patients).reduce(function (m, id) { return W.patients[id].last > m ? W.patients[id].last : m; }, "");
    if (date >= newest) Object.keys(W.patients).forEach(function (id) { var p = W.patients[id]; if (!seen[id] && p.status === "active") { p.missing = true; p.t = Date.now(); } });
    meta.wardOrder = order.concat(meta.wardOrder.filter(function (w) { return order.indexOf(w) === -1; }));
    meta.lastImport = date; saveMeta(); save();
    return { n: parsed.length, added: added, updated: updated };
  }

  /* ================= AI reader: any report format ================= */
  // Identifiers are masked on the device before the text goes to the AI and put back after.
  var TITLE_WORDS = "Tn|Ny|Nn|Nona|An|By|Sdr|Sdri|Mr|Mrs|Ms|Bpk|Bapak|Ibu|Anak";
  function mask(text) {
    var map = {}, byName = {}, n = 0, r = 0, byNum = {};
    var rx = new RegExp("\\b(" + TITLE_WORDS + ")\\.?[ \\t]+([A-Z][A-Za-z'’.\\- ]{0,60}?)(?=[ \\t]*(?:\\/|,|\\(|\\||;|:|\\s-\\s|\\d|\\n|$))", "gm");
    text = text.replace(rx, function (m, t, name) {
      name = name.trim(); if (!name) return m;
      var k = byName[name.toLowerCase()];
      if (!k) { k = "PASIEN_" + (++n); byName[name.toLowerCase()] = k; map[k] = name; }
      return t + ". " + k;
    });
    // "Nama: Budi Santoso" / "Pasien: …" (same line only; words must look like names)
    text = text.replace(/\b(Nama(?:[ \t]+pasien)?|Name|Atas[ \t]+nama)([ \t]*[:\-][ \t]*|[ \t]+)([A-Z][A-Za-z'’.\-]*(?:[ \t]+[A-Z][A-Za-z'’.\-]*){0,4})|\b(Pasien|Patient)([ \t]*:[ \t]*)([A-Z][A-Za-z'’.\-]*(?:[ \t]+[A-Z][A-Za-z'’.\-]*){0,4})/g, function (m, l1, s1, n1, l2, s2, n2) {
      var lbl = l1 || l2, sep = s1 || s2, name = (n1 || n2).trim();
      if (/PASIEN|^(?:Tn|Ny|An|Nn|By|Sdr)\b/.test(name) || !/[a-z]/.test(name)) return m;
      var k = byName[name.toLowerCase()];
      if (!k) { k = "PASIEN_" + (++n); byName[name.toLowerCase()] = k; map[k] = name; }
      return lbl + sep + k;
    });
    // The same names written elsewhere without a title
    Object.keys(map).forEach(function (k) {
      var full = map[k].replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      text = text.replace(new RegExp("\\b" + full + "\\b", "g"), k);
    });
    // Single name words on their own ("Budi minta pulang"): capitalised, 4+ letters
    Object.keys(map).forEach(function (k) {
      map[k].split(/[\s.]+/).filter(function (w) { return /^[A-Z][A-Za-z'’\-]{3,}$/.test(w) && !/^(?:Bapak|Ibu|Anak|Nona)$/.test(w); }).forEach(function (w) {
        text = text.replace(new RegExp("\\b" + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b", "g"), k);
      });
    });
    // RM, phone and other long numbers (not dates, not lab values)
    // (lab values like PLT 227000 are left alone: only numbers on a patient line, after RM/MR/HP/telp, or starting with 0)
    var code = function (num) { var k = byNum[num]; if (!k) { k = "RM_" + (++r); byNum[num] = k; map[k] = num; } return k; };
    var NUM = /(?<![\d.,])\d{5,13}(?![\d]|[.,]\d)/g;
    text = text.split("\n").map(function (line) {
      if (/\/\s*[LP]\s*\/|\b(?:Tn|Ny|An|Nn|By|Sdr)\.?\s+PASIEN_/.test(line)) line = line.replace(NUM, code);
      line = line.replace(/(\b(?:No\.?\s*)?(?:RM|MR|MRN|CM|NoRM|hp|HP|telp|tlp|WA)\b\s*[:.#]?\s*)(\d[\d\s.-]{3,16}\d)/gi, function (m, pre, n) { return pre + code(n.replace(/\D/g, "")); });
      return line.replace(/(?<![\d.,])0\d{6,12}(?![\d]|[.,]\d)/g, code);
    }).join("\n");
    return { text: text, map: map };
  }
  function unmaskDeep(o, map) {
    if (typeof o === "string") return o.replace(/\b(PASIEN|RM)_\d+\b/g, function (k) { return map[k] != null ? map[k] : k; });
    if (Array.isArray(o)) return o.map(function (x) { return unmaskDeep(x, map); });
    if (o && typeof o === "object") { var r = {}; Object.keys(o).forEach(function (k) { r[k] = unmaskDeep(o[k], map); }); return r; }
    return o;
  }
  function chunks(text, max) {
    var lines = text.split("\n"), out = [], cur = [], len = 0, ward = "";
    lines.forEach(function (l) {
      var boundary = /^\s*(📍|_{3,}|-{5,}|\d+\s*[.)]\s|(?:Tn|Ny|An|Nn|By|Sdr)\.?\s)/.test(l) || !l.trim();
      if (len > max && boundary) { out.push(cur.join("\n")); cur = ward && !/^\s*📍/.test(l) ? ["(continuing) 📍" + ward] : []; len = 0; }
      if (/^\s*📍/.test(l)) ward = l.replace(/^\s*📍\s*/, "");
      cur.push(l); len += l.length + 1;
    });
    if (cur.join("").trim()) out.push(cur.join("\n"));
    return out;
  }
  var S_ = { type: "string" };
  var LIST_ = { type: "array", items: S_ };
  var GROUP_ = { type: "array", items: { type: "object", additionalProperties: false, required: ["by", "items"], properties: { by: S_, items: LIST_ } } };
  var READ_SPEC = {
    system: "You turn an Indonesian orthopaedic ward report (any format: WhatsApp messages, SOAP notes, lists, tables, Indonesian/English mix) into structured data. " +
      "Extract EVERY patient. Names and record numbers were replaced with codes like PASIEN_1 and RM_1 on purpose: copy those codes exactly into 'name' and 'rm' and never guess real names. " +
      "Use only what is written; use an empty string or empty list when something is missing. Keep the original wording (do not translate) for complaints, findings, assessments and plans. " +
      "Group assessment and plan by the team or specialist if stated (Sp.OT, Sp.PD, Sp.B, Sp.JP, Sp.An, IGD…; empty 'by' if not stated); each plan line becomes its own item. " +
      "'ward' is the ward/room group name (e.g. after 📍), 'room' the bed or room if given. title is Tn/Ny/An/Nn/By/Sdr if given. sex is L or P. " +
      "Dates as YYYY-MM-DD. Lab items: one per test, value exactly as written (number only when numeric).",
    schema: { type: "object", additionalProperties: false, required: ["patients"], properties: { patients: { type: "array", items: {
      type: "object", additionalProperties: false,
      required: ["name", "title", "sex", "age", "rm", "ward", "room", "S", "history", "pmh", "meds", "allergy", "surgery_history", "moi", "vitals", "local", "imaging", "labs", "assessment", "plan"],
      properties: {
        name: S_, title: S_, sex: S_, age: S_, rm: S_, ward: S_, room: S_, S: S_, history: S_, pmh: S_, meds: S_, allergy: S_, surgery_history: S_, moi: S_,
        vitals: { type: "object", additionalProperties: false, required: ["ku", "gcs", "td", "hr", "rr", "temp", "spo2"], properties: { ku: S_, gcs: S_, td: S_, hr: S_, rr: S_, temp: S_, spo2: S_ } },
        local: { type: "array", items: { type: "object", additionalProperties: false, required: ["title", "text"], properties: { title: S_, text: S_ } } },
        imaging: { type: "array", items: { type: "object", additionalProperties: false, required: ["title", "date", "findings"], properties: { title: S_, date: S_, findings: LIST_ } } },
        labs: { type: "array", items: { type: "object", additionalProperties: false, required: ["date", "items"], properties: { date: S_, items: { type: "array", items: { type: "object", additionalProperties: false, required: ["name", "value", "unit"], properties: { name: S_, value: S_, unit: S_ } } } } } },
        assessment: GROUP_, plan: GROUP_
      } } } } }
  };
  function num(s) { var v = parseFloat(String(s || "").replace(",", ".")); return isFinite(v) ? v : undefined; }
  function fromAI(x) {
    var v = x.vitals || {}, td = /(\d{2,3})\s*\/\s*(\d{2,3})/.exec(v.td || ""), title = String(x.title || "").replace(/\.?$/, "");
    var vit = { sys: td ? +td[1] : undefined, dia: td ? +td[2] : undefined, hr: num(v.hr), rr: num(v.rr), temp: num(v.temp), spo2: num(v.spo2), gcs: String(v.gcs || "").replace(/\s+/g, "") || undefined, ku: v.ku || undefined };
    Object.keys(vit).forEach(function (k) { if (vit[k] === undefined) delete vit[k]; });
    var group = function (g) { return (g || []).map(function (a) { return { by: String(a.by || "").replace(/\s+/g, ""), items: (a.items || []).map(String).filter(Boolean) }; }).filter(function (a) { return a.items.length; }); };
    return {
      ward: String(x.ward || "").trim() || String(x.room || "").split(/\s+kamar|\s*\//i)[0].trim(),
      h: { title: title ? title + "." : "", name: String(x.name || "").trim(), sex: String(x.sex || "").toUpperCase().slice(0, 1), age: String(x.age || ""), mrn: String(x.rm || "").replace(/\D/g, ""), room: String(x.room || "") },
      day: {
        S: x.S || "", RPS: x.history || "", RPD: x.pmh || "", RPO: x.meds || "", allergy: x.allergy || "", surgHx: x.surgery_history || "", O: "", general: [], other: [], moi: x.moi || "",
        local: (x.local || []).map(function (l) { return { title: l.title || "", lines: String(l.text || "").split(/\n|;\s*/).filter(Boolean) }; }),
        imaging: (x.imaging || []).map(function (i) { return { title: i.title || "Imaging", date: /^\d{4}-\d\d-\d\d$/.test(i.date) ? i.date : isoFrom(i.date), lines: (i.findings || []).map(String) }; }),
        labs: (x.labs || []).map(function (l) { return { date: /^\d{4}-\d\d-\d\d$/.test(l.date) ? l.date : isoFrom(l.date), items: (l.items || []).map(function (i) { var val = num(i.value); return { k: i.name, v: val === undefined ? null : val, u: i.unit || (val === undefined ? String(i.value || "") : "") }; }) }; }).filter(function (l) { return l.items.length; }),
        A: group(x.assessment), P: group(x.plan), vitals: vit
      }
    };
  }
  function aiRead(text, date, progress) {
    var m = mask(cleanText(text)), parts = chunks(m.text, 7000), out = [];
    var year = (date || today()).slice(0, 4);
    return parts.reduce(function (p, part, i) {
      return p.then(function () {
        if (progress) progress(i + 1, parts.length);
        var user = "Report date: " + date + " (year " + year + " if a date has no year).\n\nWard report" + (parts.length > 1 ? " (part " + (i + 1) + " of " + parts.length + ")" : "") + ":\n<<<\n" + part + "\n>>>";
        return OrthoLensAI.call(user, null, READ_SPEC).then(function (r) {
          var d = JSON.parse(String(r.json).match(/\{[\s\S]*\}/)[0]);
          (d.patients || []).forEach(function (x) { out.push(fromAI(unmaskDeep(x, m.map))); });
        });
      });
    }, Promise.resolve()).then(function () {
      return out.filter(function (x) { return x.h.name || x.h.mrn; });
    });
  }
  function looksLikeReport(t) {
    var lines = t.split(/\n|\u2028/).filter(function (l) { return l.trim(); }).length;
    return /📍/.test(t) || (lines >= 4 && t.length > 200) || t.length > 600 || (/\/\s*[LP]\s*\//.test(t) && lines >= 2);
  }
  // Built-in reader first (instant, nothing leaves the phone); the AI reads anything it can't.
  function smartImport(text, date, forceAI) {
    date = date || today();
    var local = forceAI ? [] : parseReport(text);
    if (local.length) { var r = importParsed(local, date); r.how = "built-in reader"; return Promise.resolve(r); }
    if (!window.OrthoLensAI || !OrthoLensAI.ready()) return Promise.resolve({ n: 0, noAI: true });
    ui.reading = "✨ Reading the report with AI…"; render();
    return aiRead(text, date, function (i, n) { ui.reading = "✨ Reading the report with AI" + (n > 1 ? " (part " + i + " of " + n + ")" : "") + "…"; render(); })
      .then(function (parsed) { var r2 = importParsed(parsed, date); r2.how = "AI"; return r2; })
      .catch(function (e) { return { n: 0, err: e.message }; })
      .then(function (r3) { ui.reading = ""; return r3; });
  }
  function diag(text) {
    var t = String(text || ""), lines = t.split("\n");
    var show = function (l) { return esc(l.slice(0, 70)).replace(/[^\x20-\x7e\u00a0-\u024f📍•]/g, function (c) { return "⟨U+" + c.codePointAt(0).toString(16).toUpperCase() + "⟩"; }); };
    return '<details class="wdiag" open><summary>What OrthoLens received (screenshot this if it keeps failing)</summary>' +
      '<div>Version ' + esc(chrome.runtime.getManifest().version) + ' · ' + t.length + ' characters · ' + lines.length + ' lines · AI ' + (window.OrthoLensAI && OrthoLensAI.ready() ? "ready" : "not set up") + '</div>' +
      '<pre>' + lines.filter(function (l) { return l.trim(); }).slice(0, 5).map(show).join("\n") + '</pre></details>';
  }
  function afterImport(r, text) {
    if (r.n) {
      ui.paste = false; ui.diag = ""; render();
      return toast("Imported " + r.n + " patient" + (r.n === 1 ? "" : "s") + " (" + r.how + "): " + r.added + " new, " + r.updated + " updated");
    }
    ui.paste = true; ui.pasteText = text; ui.diag = diag(text); render();
    toast(r.noAI ? "Couldn't read this format. Set up an AI key (⚙ Settings) so the AI can read any format." : r.err ? "AI couldn't read it: " + r.err : "No patients found in this text.");
  }

  /* ================= De-identified context for the AI ================= */
  function deidentify(list) {
    var map = {}, scrub = [];
    list.forEach(function (p, i) {
      var tok = "P" + (i + 1); map[tok] = p;
      (p.name || "").split(/\s+/).filter(function (w) { return w.replace(/[^A-Za-z]/g, "").length >= 3; }).forEach(function (w) { scrub.push([new RegExp("\\b" + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b", "gi"), tok]); });
      if (p.mrn) scrub.push([new RegExp(p.mrn, "g"), "[MRN]"]);
    });
    function clean(s) { s = String(s || ""); scrub.forEach(function (r) { s = s.replace(r[0], r[1]); }); return s; }
    var text = list.map(function (p, i) {
      var tok = "P" + (i + 1), D = latest(p), d = D.day, s = surgical(p), L = lastLab(p), v = d.vitals || {};
      var lines = [tok + " | " + (p.sex || "?") + " " + (p.age || "") + " | ward " + (p.ward || "?") + (p.room ? " (" + p.room.replace(/\d{5,}/g, "") + ")" : "") + " | in list since " + p.first + " | latest report " + D.date + (p.missing ? " | NOT in latest report" : "") + (p.opDone ? " | operated " + p.opDone + (p.opWhat ? " (" + p.opWhat + ")" : "") + ", today is POD " + pod(p.opDone) : "")];
      if (d.S) lines.push("S: " + d.S.replace(/\s+/g, " "));
      if (d.RPS) lines.push("History: " + d.RPS.replace(/\s+/g, " ").slice(0, 600));
      if (d.RPD) lines.push("PMH: " + d.RPD.replace(/\s+/g, " "));
      if (d.surgHx) lines.push("Previous surgery: " + d.surgHx.replace(/\s+/g, " "));
      lines.push("Vitals: " + ["TD " + (v.sys ? v.sys + "/" + v.dia : "?"), "N " + (v.hr || "?"), "RR " + (v.rr || "?"), "T " + (v.temp || "?"), "SpO2 " + (v.spo2 || "?"), v.gcs ? "GCS " + v.gcs : ""].join(", "));
      d.local.forEach(function (l) { lines.push("Local " + l.title + ": " + l.lines.map(stripBullet).join("; ")); });
      d.imaging.forEach(function (im) { lines.push(im.title + (im.date ? " (" + im.date + ")" : "") + ": " + im.lines.join("; ")); });
      if (L) lines.push("Labs (" + (L.date || "?") + "): " + L.items.map(function (it) { return it.k + " " + (it.v == null ? "" : it.v) + " " + it.u; }).join(", "));
      d.A.forEach(function (g) { lines.push("A/" + (g.by || "") + ": " + g.items.join("; ")); });
      d.P.forEach(function (g) { lines.push("P/" + (g.by || "") + ": " + g.items.join("; ")); });
      var open = openTasks(p).map(function (t) { return t.text; });
      if (open.length) lines.push("Open to-dos: " + open.join("; "));
      if (s.opDate) lines.push("Surgery date: " + s.opDate);
      if (s.done) lines.push("ALREADY OPERATED on " + s.done + (s.what ? " (" + s.what + ")" : "") + ": post-op follow-up only");
      if (p.note) lines.push("Resident note: " + p.note.replace(/\s+/g, " "));
      return lines.join("\n");
    }).join("\n\n");
    return { clean: clean,  text: clean(text), map: map };
  }
  var AI_SPEC = {
    system: "You help an orthopaedic surgery resident in Indonesia manage inpatients from the morning ward report. " +
      "Patients are identified only by codes like P1, P2 (names and record numbers were removed on purpose; never guess them). " +
      "Be concise and clinically practical: what to do today, what is pending, what is abnormal, what blocks surgery. " +
      "Use only the data given; when something needed is missing (e.g. no coagulation, no consult answer, no imaging reading), say it is missing. " +
      "Do not invent results. Flag implausible values as possible typos. Answer in the language the resident asks in, or in Indonesian if asked. " +
      "Refer to patients by their code. Put the overall answer in 'answer' (short paragraphs or numbered lines, plain text) and one entry per relevant patient in 'patients'.",
    schema: {
      type: "object", additionalProperties: false, required: ["answer", "patients"],
      properties: {
        answer: { type: "string" },
        patients: { type: "array", items: { type: "object", additionalProperties: false, required: ["ref", "note"], properties: { ref: { type: "string" }, note: { type: "string" } } } }
      }
    }
  };
  var CHIPS = [
    ["⚡ Prioritize today", "Prioritize today's work for my ward: what must be done first, by whom, and why. Group by urgency."],
    ["🩺 Pre-op readiness", "For each patient waiting for surgery: are they ready? List what is still missing (labs, consults, imaging, consent, schedule)."],
    ["🚩 Red flags", "Any red flags, abnormal or implausible values, or patients at risk (compartment syndrome, infection, bleeding, DVT)? Be specific."],
    ["📝 Consultant summary", "Write a short summary of the ward for my consultant, one or two lines per patient, surgical plan first."],
    ["💬 Reply to junior", "Draft a short WhatsApp reply to my junior in Indonesian with today's instructions per patient (use the patient codes)."],
    ["🗓 OK list", "Make the operating list: patients planned for surgery with procedure, date if known, and readiness."]
  ];

  function askAI(q, onlyId) {
    if (!window.OrthoLensAI || !OrthoLensAI.ready()) { ui.ai = { err: "Set up an AI key first (⚙ Settings → AI)." }; return render(); }
    var list = active().filter(function (p) { return !onlyId || p.id === onlyId; });
    if (!list.length) { ui.ai = { err: "No patients yet. Paste a ward report first." }; return render(); }
    var ctx = deidentify(list);
    // The request itself may contain names or RM numbers too: mask it the same way.
    var mq = mask(cleanText(q)), qSafe = ctx.clean(mq.text);
    var user = "Ward data (" + list.length + " patients, de-identified):\n<<<\n" + ctx.text + "\n>>>\n\nResident's request: " + qSafe +
      (meta.lang === "id" ? "\n\nJawab dalam Bahasa Indonesia." : "");
    ui.busy = true; ui.ai = { q: q, map: ctx.map }; render();
    OrthoLensAI.call(user, null, AI_SPEC).then(function (r) {
      var d = JSON.parse(String(r.json).match(/\{[\s\S]*\}/)[0]);
      ui.ai.answer = unmaskDeep(d.answer || "", mq.map); ui.ai.patients = unmaskDeep(d.patients || [], mq.map);
    }).catch(function (e) { ui.ai.err = "AI request failed: " + e.message; })
      .then(function () { ui.busy = false; render(); var el = $("#wdAns"); if (el) el.scrollIntoView({ block: "nearest" }); });
  }
  // P1 → "P1 · Tn. Name" (names are put back only on this device)
  function relink(s, map) {
    return esc(s).replace(/\bP(\d+)\b/g, function (m) { var p = map[m]; return p ? '<b class="wtok">' + m + " · " + esc(shortName(p)) + "</b>" : m; });
  }
  function shortName(p) { return (p.title ? p.title + " " : "") + (p.name || "").split(/\s+/).slice(0, 2).join(" "); }

  /* ================= UI ================= */
  function active() {
    return Object.keys(W.patients).map(function (id) { return W.patients[id]; }).filter(function (p) { return p.status !== "discharged" && p.days && p.days.length; });
  }
  function visible() {
    var list = meta.filter === "discharged" ? Object.keys(W.patients).map(function (k) { return W.patients[k]; }).filter(function (p) { return p.status === "discharged"; }) : active();
    list = list.filter(function (p) {
      var s = surgical(p);
      if (ui.stay && ui.stay[p.id] && p.status === "active") return true;
      if (meta.filter === "preop") return !!s.plan;
      if (meta.filter === "postop") return s.post;
      if (meta.filter === "flags") return flagsFor(p).length > 0;
      if (meta.filter === "todo") return openTasks(p).length > 0;
      return true;
    });
    var wi = function (w) { var i = meta.wardOrder.indexOf(w); return i === -1 ? 99 : i; };
    var sorts = {
      ward: function (a, b) { return wi(a.ward) - wi(b.ward) || String(a.room).localeCompare(String(b.room)); },
      op: function (a, b) { var x = surgical(a).opDate || "9999", y = surgical(b).opDate || "9999"; return x < y ? -1 : x > y ? 1 : 0; },
      flags: function (a, b) { return flagsFor(b).length - flagsFor(a).length; },
      name: function (a, b) { return String(a.name).localeCompare(String(b.name)); }
    };
    return list.sort(sorts[meta.sort] || sorts.ward);
  }
  function flagHtml(f) { return '<span class="wflag ' + f.s + '">' + esc(f.t) + '</span>'; }
  // Plan lines that are standing orders (IV, drugs, diet, "sesuai DPJP") vs real tasks to tick off.
  var ORDER_RX = /(\bivfd\b|\binfus|\binj\b|\binj\.|injeksi|\bdrip\b|\btpm\b|\bdiet\b|\d\s*(mg|mcg|gr|g|ml|cc|iu)\b|\b(tab|caps|syr|supp)\b|\bp\.?o\.?\b|bila nyeri|\d\s*[x×]\s*\d|sesuai|lain-?lain|terapi lain|lanjut(kan)? terapi|\bo2\b|oksigen|nasal kanul)/i;
  var TASK_RX = /(\bpro\b|\bcek\b|periksa|konsul|jawab|foto|x-?ray|\bct\b|\bmri\b|\busg\b|echo|\bekg\b|\blab|kabari|informed|consent|puasa|transfusi|edukasi|observasi|pasang|lepas|ganti|rawat luka|\baff\b|jadwal|\bacc\b|kirim|follow|\bfu\b)/i;
  function isOrder(t) { return !t.mine && ORDER_RX.test(t.text) && !TASK_RX.test(t.text); }
  // Plans written by other teams (Sp.PD, Sp.JP…) are shown for reference, not as to-dos, unless you add them with ＋.
  function isConsult(t) { return !t.mine && !!t.by && !/OT/i.test(t.by); }
  function openTasks(p) { return p.todos.filter(function (t) { return !t.done && !isOrder(t) && !isConsult(t); }); }
  function triage(p) {
    var f = flagsFor(p), s = surgical(p), opIn = s.opDate ? daysBetween(today(), s.opDate) : null;
    if (f.some(function (x) { return x.s === "bad" || x.s === "lab"; })) return "tri-bad";
    if (f.length) return "tri-warn";
    if (opIn != null && opIn >= 0 && opIn <= 2) return "tri-op";
    return "";
  }
  function byLabel(by) { return by && !/OT/i.test(by) ? '<em class="wby">' + esc(by) + '</em>' : ""; }

  function card(p) {
    var D = latest(p), d = D.day, s = surgical(p), f = flagsFor(p), open = ui.open[p.id], v = d.vitals || {};
    var dx = otOf(d, "A"), tasks = [], orders = [], done = 0;
    var cons = {};
    p.todos.forEach(function (t, i) { if (isConsult(t)) (cons[t.by] = cons[t.by] || []).push([t, i]); else if (isOrder(t)) orders.push([t, i]); else if (t.done && !(ui.keep && ui.keep[p.id + ":" + t.k])) done++; else tasks.push([t, i]); });
    tasks.sort(function (a, b) { return (b[0].mine ? 1 : 0) - (a[0].mine ? 1 : 0); }); // your own to-dos first
    var opIn = s.opDate ? daysBetween(today(), s.opDate) : null, nTask = tasks.filter(function (x) { return !x[0].done; }).length;
    var sel = ui.select ? '<input type="checkbox" class="wsel" data-wsel="' + esc(p.id) + '"' + (ui.sel[p.id] ? " checked" : "") + ' aria-label="Pilih">' : "";
    var compact = !!meta.compact, mid = !compact || ui.mid[p.id] || open;
    var lim = mid ? 3 : 2;
    var h = '<div class="wcard ' + triage(p) + (compact ? " compact" : "") + (compact && !mid ? " shut" : "") + (ui.select && ui.sel[p.id] ? " picked" : "") + (p.missing ? " missing" : "") + (open ? " open" : "") + '" data-pid="' + esc(p.id) + '">' +
      '<div class="whead"' + (ui.select ? '' : compact ? ' data-wexp="' + esc(p.id) + '" aria-expanded="' + !!mid + '"' : ' data-wtoggle="' + esc(p.id) + '"') + '>' + sel + '<div class="wname"><b>' + esc(shortName(p)) + '</b> <small>' + esc([p.sex, String(p.age || "").replace(/\s*tahun|\s*th\.?$/i, " th")].filter(Boolean).join(" · ")) + '</small>' +
      '<div class="wsub">' + esc(p.room || p.ward || "") + (p.mrn ? ' · RM ' + esc(p.mrn) : '') + ' · day ' + (daysBetween(p.first, today()) + 1) + '</div></div>' +
      '<span class="wcount' + (nTask ? "" : " ok") + '">' + (nTask ? nTask + '<small> to do</small>' : '✓') + '</span>' + (compact && !ui.select ? '<span class="wchev" aria-hidden="true">' + (mid ? "▴" : "▾") + '</span>' : '') + '</div>';
    var tags = (s.plan ? '<span class="wtag plan">🔪 ' + esc(s.plan) + '</span>' : '') + (p.logged ? '<span class="wtag logged">📝 di log</span>' : '') + (imgsOf(p.id).length ? '<button class="wtag wimgtag" data-wtoggle="' + esc(p.id) + '">📷 ' + imgsOf(p.id).length + '</button>' : '') + (s.post ? (s.done ? '<button class="wtag post wpod" data-wdate="done" title="Ketuk untuk ganti tanggal operasi">✅ POD ' + pod(s.done) + (s.what ? ' · ' + esc(s.what.replace(/^pro\s+/i, "")) : '') + ' <small>📅 ' + esc(fmtDate(s.done)) + '</small></button>' : '<span class="wtag post">post-op</span>') : '') +
      (s.opDate ? '<button class="wtag date' + (opIn < 0 ? ' late' : opIn === 0 ? ' now' : '') + '" data-wdate="plan" title="Ketuk untuk ganti / hapus jadwal operasi">🗓 OK ' + esc(fmtDate(s.opDate)) + (opIn > 1 ? " · " + opIn + " hari lagi" : opIn === 1 ? " · besok" : opIn === 0 ? " · hari ini" : " · lewat " + (-opIn) + " hari, sudah op?") +
        '</button>' : '') +
      (p.missing ? '<span class="wtag miss">not in latest report</span>' : '') +
      f.map(function (x, k) { return k < lim || open ? flagHtml(x) : flagHtml(x).replace('class="wflag', 'class="wflag wx'); }).join("") +
      (f.length > lim && !open ? '<button class="wtag wplus" ' + (mid ? 'data-wtoggle' : 'data-wexp') + '="' + esc(p.id) + '">+' + (f.length - lim) + '</button>' : '');
    if (tags) h += '<div class="wtags">' + tags + '</div>';
    if (!mid) { // compact: name, tags, diagnosis on one line; tap the card for the rest
      if (dx.length) h += '<div class="wdx one" data-wexp="' + esc(p.id) + '">' + dx.map(esc).join(" · ") + '</div>';
      return h + '</div>';
    }
    if (dx.length) h += '<div class="wdx">' + dx.map(esc).join("<br>") + '</div>';
    // tasks to tick off
    var li = function (x) { var t = x[0]; return '<li class="' + (t.done ? "done" : "") + '"><label><input type="checkbox" data-wtodo="' + x[1] + '"' + (t.done ? " checked" : "") + '> <span>' + esc(t.text) + '</span>' + byLabel(t.by) + '</label></li>'; };
    var shown = open ? tasks : tasks.slice(0, 4);
    h += '<ul class="wtodo">' + shown.map(li).join("") +
      (tasks.length > shown.length ? '<li class="wmoretodo"><button class="link" data-wtoggle="' + esc(p.id) + '">+ ' + (tasks.length - shown.length) + ' more</button></li>' : '') +
      (open ? p.todos.map(function (t, i) { return [t, i]; }).filter(function (x) { return x[0].done && !isOrder(x[0]) && !isConsult(x[0]) && !(ui.keep && ui.keep[p.id + ":" + x[0].k]); }).map(li).join("") : (done ? '<li class="wdone muted">✓ ' + done + ' done</li>' : '')) +
      '<li class="wadd"><input type="text" placeholder="+ add to-do" data-wnew="1" enterkeyhint="done"></li></ul>';
    var cb = Object.keys(cons);
    if (cb.length && !open) h += '<div class="worders" data-wtoggle="' + esc(p.id) + '"><b>📋 Plan konsulen</b> ' + cb.map(function (by) { return esc(by) + ': ' + cons[by].map(function (x) { return esc(x[0].text); }).join("; "); }).join(" · ") + '</div>';
    if (cb.length && open) h += '<div class="wcons"><div class="wconsh">📋 Plan konsulen <small>(tap ＋ to add to your to-do)</small></div>' + cb.map(function (by) {
      return '<div class="wcg"><em class="wby">' + esc(by) + '</em><ul>' + cons[by].map(function (x) { return '<li><span>' + esc(x[0].text) + '</span><button class="wpro" data-wpromote="' + x[1] + '" title="Add to my to-do list" aria-label="Add to to-do">＋</button></li>'; }).join('') + '</ul></div>';
    }).join('') + '</div>';
    if (orders.length) h += '<div class="worders' + (open ? " full" : "") + '" data-wtoggle="' + esc(p.id) + '"><b>💊 ' + orders.length + ' order' + (orders.length === 1 ? '' : 's') + '</b> ' +
      orders.map(function (x) { return esc(x[0].text) + (open ? byLabel(x[0].by) : ""); }).join(open ? "<br>" : " · ") + '</div>';
    if (open) {
      h += '<div class="wdetail">';
      if (d.S) h += '<div class="wsec"><h4>Subjective</h4><p>' + esc(d.S) + '</p></div>';
      var vit = [v.ku, v.gcs ? "GCS " + v.gcs : "", v.sys ? "TD " + v.sys + "/" + v.dia : "", v.hr ? "N " + v.hr : "", v.rr ? "RR " + v.rr : "", v.temp ? "T " + v.temp : "", v.spo2 ? "SpO₂ " + v.spo2 + "%" : ""].filter(Boolean);
      if (vit.length) h += '<div class="wsec"><h4>Vitals</h4><p class="wvit">' + vit.map(function (x) { return '<span>' + esc(x) + '</span>'; }).join("") + '</p></div>';
      d.local.forEach(function (l) { h += '<div class="wsec"><h4>' + esc(l.title || "Status lokalis") + '</h4><p>' + l.lines.map(function (x) { return esc(stripBullet(x)); }).join("<br>") + '</p></div>'; });
      d.imaging.forEach(function (im) { h += '<div class="wsec"><h4>📷 ' + esc(im.title) + (im.date ? ' · ' + esc(fmtDate(im.date)) : '') + '</h4><p>' + im.lines.map(esc).join("<br>") + '</p></div>'; });
      var lt = labTable(p); if (lt) h += '<div class="wsec"><h4>Labs</h4>' + lt + '</div>';
      d.A.forEach(function (g) { if (!/OT/i.test(g.by)) h += '<div class="wsec"><h4>Assessment ' + esc(g.by) + '</h4><p>' + g.items.map(esc).join("<br>") + '</p></div>'; });
      if (d.RPS) h += '<details><summary>History (RPS, RPD, MOI)</summary><p>' + esc(d.RPS) + '</p>' + (d.RPD ? '<p><b>RPD</b> ' + esc(d.RPD) + '</p>' : '') + (d.RPO ? '<p><b>RPO</b> ' + esc(d.RPO) + '</p>' : '') + (d.surgHx ? '<p><b>Riw. operasi</b> ' + esc(d.surgHx) + '</p>' : '') + (d.moi ? '<p><b>MOI</b> ' + esc(d.moi) + '</p>' : '') + '</details>';
      if (p.days.length > 1) h += '<details><summary>Earlier days (' + (p.days.length - 1) + ')</summary>' + p.days.slice(0, -1).reverse().map(function (x) { return '<p><b>' + esc(fmtDate(x.date)) + '</b> S: ' + esc(x.day.S || "–") + '<br>P: ' + x.day.P.map(function (g) { return g.items.join("; "); }).map(esc).join(" | ") + '</p>'; }).join("") + '</details>';
      h += imgSection(p);
      h += '<label class="stack wnote">My notes<textarea rows="2" data-wnote="1" placeholder="Only on this device">' + esc(p.note || "") + '</textarea></label>';
      h += '<div class="wbtns"><button data-wask="1">✨ Ask AI</button><button data-wlog="1">➕ Log case</button>' +
        '<button class="danger" data-wdel="1">🗑 Delete</button></div>';
      h += '</div>';
    }
    var quick = p.status === "discharged" ? '<button data-wreadmit="1">↩ Aktif lagi</button>' :
      (s.post && s.done ? '<button class="wq2 wqundo" data-wopundo="1" title="Hapus tanda sudah op (kembali ke Pre-op)">↩ Batal tanda op</button>' : !s.post ? '<button class="wq1" data-wopdone="1">✅ Sudah op/tindakan</button>' : '') + '<button class="wq3" data-wdc="1">🏠 Pulang</button>';
    var planBtn = p.status !== "discharged" && !s.opDate ? '<button class="wq4 wqplan" data-wdate="plan" title="Jadwalkan operasi" aria-label="Jadwalkan operasi">🗓</button>' : '';
    if (!ui.select) h += '<div class="wquick">' + quick + planBtn + '<button class="wq4" data-wimg="1" aria-label="Tambah foto rontgen" title="Tambah foto rontgen">📷</button></div>';
    h += '<button class="link wmore" data-wtoggle="' + esc(p.id) + '">' + (open ? "▲ Less" : "▼ Details, labs, imaging") + '</button></div>';
    return h;
  }
  function labTable(p) {
    // Trend of the main labs over all reports.
    var cols = [], rows = {};
    p.days.forEach(function (x) { x.day.labs.forEach(function (l) { var dt = l.date || x.date; if (cols.indexOf(dt) === -1) cols.push(dt); l.items.forEach(function (it) { var r = labKey(it.k), k = r ? r[1] : it.k; rows[k] = rows[k] || { r: r, v: {} }; rows[k].v[dt] = it.v == null ? it.k : it.v; }); }); });
    if (!cols.length) return "";
    cols.sort(); cols = cols.slice(-4);
    var keys = Object.keys(rows).filter(function (k) { return cols.some(function (c) { return rows[k].v[c] != null; }); });
    return '<div class="wlabs"><table><tr><th>Lab</th>' + cols.map(function (c) { return '<th>' + esc(fmtDate(c)) + '</th>'; }).join("") + '</tr>' + keys.map(function (k) {
      var r = rows[k].r;
      return '<tr><td>' + esc(k) + '</td>' + cols.map(function (c) {
        var v = rows[k].v[c]; if (v == null) return '<td></td>';
        var cls = r && typeof v === "number" ? (v < r[2] ? "lo" : v > r[3] ? "hi" : "") : "";
        return '<td class="' + cls + '">' + esc(typeof v === "number" ? v : "✓") + '</td>';
      }).join("") + '</tr>';
    }).join("") + '</table></div>';
  }

  // The AI box stays folded into the ✨ button until opened (always open with no patients yet).
  function aiShown(all) { return !all.length || ui.aiOpen || ui.busy || !!ui.ai || (!!ui.reading && !ui.paste); }
  function render() {
    if (!root) return;
    var all = active(), vis = visible();
    var wards = {}; all.forEach(function (p) { wards[p.ward || "?"] = 1; });
    var missing = all.filter(function (p) { return p.missing; });
    var postop = all.filter(function (p) { return surgical(p).post; }).length;
    var preop = all.filter(function (p) { return surgical(p).plan; }).length, flagged = all.filter(function (p) { return flagsFor(p).length; }).length;
    var tasksOpen = all.reduce(function (n, p) { return n + openTasks(p).length; }, 0);
    var nDis = Object.keys(W.patients).filter(function (k) { return W.patients[k].status === "discharged"; }).length;
    var h = '<div class="wtop"><div><b class="wtitle">🛏 Ward</b><div class="muted tiny">' + (meta.lastImport ? 'Report ' + esc(fmtDate(meta.lastImport)) : 'No report yet') +
      (all.length ? ' · ' + Object.keys(wards).length + ' ward' + (Object.keys(wards).length === 1 ? '' : 's') : '') + '</div></div>' +
      '<div class="wtopbtns">' + (all.length ? '<button class="' + (aiShown(all) ? "on" : "") + '" data-waiopen="1" aria-expanded="' + aiShown(all) + '" title="Ask the AI about these patients">✨ AI</button>' : '') +
      '<button class="primary" data-wpaste="1" title="Paste today\'s ward report">📋 Paste report</button></div></div>';
    if (ui.paste || ui.reading || !all.length && !Object.keys(W.patients).length) {
      h += '<div class="wpaste"><p class="muted">Copy the morning report from WhatsApp (long-press → Copy) and paste it here. Patients are split by 📍 ward and matched by RM number, so each day updates the same patients.</p>' +
        (ui.reading ? '<div class="wans muted">' + esc(ui.reading) + '</div>' : '') +
        '<textarea id="wdText" rows="7" placeholder="Izin mengirimkan kajian pagi ini dokter&#10;📍Ward A : 1 Pasien&#10;1. Tn. Name/L/45 Tahun/RM/Ward A&#10;S/ …">' + esc(ui.pasteText || "") + '</textarea>' +
        '<div class="row"><button data-wclip="1">📥 Paste from clipboard</button><label class="wdate">Report date <input type="date" id="wdDate" value="' + today() + '"></label></div>' +
        '<div class="row"><button class="primary" data-wimport="1"' + (ui.reading ? " disabled" : "") + '>Import</button><button data-wimportai="1"' + (ui.reading ? " disabled" : "") + '>✨ Read with AI</button>' + (all.length ? '<button data-wcancel="1">Cancel</button>' : '') + '</div>' +
        (ui.diag || '') +
        '<p class="muted tiny">Any format works: if the built-in reader finds no patients, the AI reads it. Before that, names after Tn./Ny./An. and RM/phone numbers are replaced with codes on this device.</p>' +
        '<p class="muted tiny">🔒 Patient data stays on this device. It is not in backups or cloud sync unless you switch sync on below.</p></div>';
    }
    if (ui.undo) h += '<div class="wundo"><span>' + esc(ui.undo.msg) + '</span><button data-wundo="1">Batalkan</button></div>';
    if (missing.length) h += '<div class="wmissing">Not in the latest report: ' + missing.map(function (p) { return '<b>' + esc(shortName(p)) + '</b> <button data-wdcid="' + esc(p.id) + '">Discharged</button> <button data-wkeep="' + esc(p.id) + '">Keep</button>'; }).join(" · ") + '</div>';
    if (aiShown(all)) {
    h += '<div class="wai">' + (all.length ? '<button class="wclose" data-waiclose="1" aria-label="Tutup AI">✕</button>' : '') + '<form id="wdAsk" class="wask"><textarea id="wdQ" rows="1" placeholder="Paste a report or ask the AI…" autocorrect="off"></textarea><button class="primary" type="submit">Go</button></form>' +
        (all.length ? '<div class="chips wchips">' + CHIPS.map(function (c, i) { return '<button class="chip" data-wchip="' + i + '">' + c[0] + '</button>'; }).join("") + '</div>' : '') +
        '<div class="wfoot muted tiny"><label class="wlang"><input type="checkbox" id="wdLang"' + (meta.lang === "id" ? " checked" : "") + '> 🇮🇩 Jawab B. Indonesia</label><span title="Names and RM numbers are replaced with codes on this device before anything goes to the AI">🔒 Names &amp; RM hidden from AI</span></div>';
      if (ui.reading && !ui.paste) h += '<div class="wans muted">' + esc(ui.reading) + '</div>';
      if (ui.busy) h += '<div class="wans muted">✨ Thinking about ' + all.length + ' patients…</div>';
      else if (ui.ai && ui.ai.err) h += '<div class="wans bad">' + esc(ui.ai.err) + '</div>';
      else if (ui.ai && ui.ai.answer != null) {
        h += '<div class="wans" id="wdAns"><div class="wq">' + esc(ui.ai.q) + '</div><div class="wa">' + relink(ui.ai.answer, ui.ai.map).replace(/\n/g, "<br>") + '</div>' +
          (ui.ai.patients.length ? '<ul>' + ui.ai.patients.map(function (x) { return '<li>' + relink(x.ref, ui.ai.map) + ': ' + relink(x.note, ui.ai.map) + '</li>'; }).join("") + '</ul>' : '') +
          '<div class="row"><button data-wcopy="1">📋 Copy (with codes)</button><button data-wcopyn="1">📋 Copy with names</button><button data-wclear="1">✕</button></div></div>';
      }
      h += '</div>';
    }
    if (all.length) {
      var tile = function (k, n, lbl, cls) { return '<button class="wstat' + (cls || "") + (meta.filter === k ? " on" : "") + '" data-wfilter="' + (meta.filter === k && k !== "all" ? "all" : k) + '"><b>' + n + '</b><span>' + lbl + '</span></button>'; };
      h += '<div class="wstats">' + tile("all", all.length, "Patients") + tile("preop", preop, "Pre-op") + tile("postop", postop, "Post-op", " ok") + tile("flags", flagged, "Flagged", flagged ? " bad" : "") + tile("todo", tasksOpen, "To do") + '</div>';
      h += '<div class="chips wfilters">' + [["discharged", "🏠 Discharged" + (nDis ? " " + nDis : "")]].map(function (x) {
        return '<button class="chip' + (meta.filter === x[0] ? " on" : "") + '" data-wfilter="' + (meta.filter === x[0] ? "all" : x[0]) + '">' + x[1] + '</button>';
      }).join("") + (meta.filter !== "all" ? '<button class="chip" data-wfilter="all">✕ Clear</button>' : '') + (meta.filter !== "discharged" ? '<button class="chip' + (ui.select ? " on" : "") + '" data-wselmode="1">☑ Pilih beberapa</button>' : '') + '<button class="chip' + (meta.compact ? " on" : "") + '" data-wcompact="1" title="Kartu ringkas: ketuk pasien untuk detail">▤ Ringkas</button>' + '<select id="wdSort" aria-label="Sort"><option value="ward">By ward</option><option value="op">By surgery date</option><option value="flags">Most flags first</option><option value="name">By name</option></select></div>';
      var lastWard = null;
      h += vis.map(function (p) {
        var head = meta.sort === "ward" && p.ward !== lastWard ? '<h3 class="wward">📍 ' + esc(p.ward || "No ward") + ' <small>' + vis.filter(function (x) { return x.ward === p.ward; }).length + '</small></h3>' : "";
        lastWard = p.ward; return head + card(p);
      }).join("") || '<div class="empty">No patients match.</div>';
    }
    if (ui.select) {
      var nSel = Object.keys(ui.sel).filter(function (k) { return ui.sel[k] && W.patients[k]; }).length;
      h += '<div class="wselbar"><div class="wselrow"><span>' + nSel + ' dipilih</span><button data-wselall="1">Pilih semua</button><button data-wselmode="1" aria-label="Tutup">✕</button></div>' +
        '<div class="wselrow"><button data-wbulkop="1"' + (nSel ? "" : " disabled") + '>✅ Sudah op/tindakan</button><button class="primary" data-wbulkdc="1"' + (nSel ? "" : " disabled") + '>🏠 Pulangkan</button></div></div>';
    }
    h += '<details class="wset"><summary>Ward settings & privacy</summary>' +
      '<label class="opt">Delete discharged patients after <select id="wdRet">' + [7, 14, 30, 90].map(function (n) { return '<option' + (meta.retention === n ? " selected" : "") + '>' + n + '</option>'; }).join("") + '</select> days</label>' +
      '<label class="opt"><input type="checkbox" id="wdSync"' + (meta.sync ? " checked" : "") + '> Include ward patients in cloud sync (sends names and RM numbers to your private GitHub repository; earlier versions stay in its history)</label>' +
      '<p class="muted tiny">The ward list is never in Export backup. Photos (📷) stay on this device only: never in backup, cloud sync or AI. On iPhone, keep a passcode/Face ID on the phone.</p>' +
      '<button class="danger" data-wwipe="1">Delete all ward data on this device</button></details>';
    h += '<input type="file" id="wdImgIn" accept="image/*" multiple hidden>';
    h += logSheet() + dateSheet();
    root.innerHTML = h;
    var so = $("#wdSort", root); if (so) so.value = meta.sort;
    var hd = document.querySelector("header"); if (hd) root.style.setProperty("--whead", hd.offsetHeight + "px");
  }

  function onClick(e) {
    var t = e.target, el;
    var card = t.closest(".wcard"), p = card ? W.patients[card.dataset.pid] : null;
    if (ui.select && card && !t.closest("input[type=text],textarea")) {
      if (t.dataset.wsel == null) e.preventDefault();
      ui.sel[card.dataset.pid] = !ui.sel[card.dataset.pid]; return render();
    }
    if ((el = t.closest("[data-wexp]"))) { var xid = el.dataset.wexp; if (ui.mid[xid] || ui.open[xid]) { delete ui.mid[xid]; delete ui.open[xid]; } else ui.mid[xid] = 1; return render(); }
    if (t.dataset.wcompact) { meta.compact = !meta.compact; ui.mid = {}; saveMeta(); return render(); }
    if (t.dataset.waiopen) { ui.aiOpen = !aiShown(active()); if (!ui.aiOpen) { ui.ai = null; } render(); var qa = $("#wdQ", root); if (qa && ui.aiOpen) qa.focus(); return; }
    if (t.dataset.waiclose) { ui.aiOpen = false; ui.ai = null; return render(); }
    if ((el = t.closest("[data-wtoggle]"))) { ui.open[el.dataset.wtoggle] = !ui.open[el.dataset.wtoggle]; return render(); }
    if (t.dataset.wpaste) { ui.paste = !ui.paste; render(); var ta = $("#wdText", root); if (ta) ta.focus(); return; }
    if (t.dataset.wcancel) { ui.paste = false; return render(); }
    if (t.dataset.wclip) {
      if (!navigator.clipboard || !navigator.clipboard.readText) return toast("Long-press the box and choose Paste");
      navigator.clipboard.readText().then(function (txt) { $("#wdText", root).value = txt; }, function () { toast("Long-press the box and choose Paste"); });
      return;
    }
    if (t.dataset.wimport || t.dataset.wimportai) {
      var txt = $("#wdText", root).value, date = $("#wdDate", root).value || today();
      if (!txt.trim()) return toast("Paste the report first");
      ui.pasteText = txt;
      smartImport(txt, date, !!t.dataset.wimportai).then(function (r) { afterImport(r, txt); });
      return;
    }
    if (t.dataset.wundo) { doUndo(); return render(); }
    if (t.dataset.wlsave) return saveLogSheet();
    if ((el = t.closest("[data-wds]"))) return dateSheetAct(el.dataset.wds, el);
    if (t.classList.contains("wdsheet") && e.target === t) { ui.dateSheet = null; return render(); }
    if (t.dataset.wlclose && (t.classList.contains("overlay") ? e.target === t : true)) { ui.logSheet = null; return render(); }
    if ((el = t.closest("[data-wthumb]"))) return openViewer(el.dataset.wpid, el.dataset.wthumb);
    if (t.closest(".wview")) return onViewer(e);
    if (t.dataset.wselmode) { ui.select = !ui.select; ui.sel = {}; return render(); }
    if (t.dataset.wselall) { visible().forEach(function (q) { ui.sel[q.id] = true; }); return render(); }
    if (t.dataset.wbulkop || t.dataset.wbulkdc) {
      var picked = Object.keys(ui.sel).filter(function (k) { return ui.sel[k] && W.patients[k]; }).map(function (k) { return W.patients[k]; });
      if (!picked.length) return;
      if (t.dataset.wbulkop) markOp(picked); else discharge(picked);
      ui.select = false; ui.sel = {}; return render();
    }
    if ((el = t.closest("[data-wfilter]"))) { meta.filter = el.dataset.wfilter; ui.stay = {}; saveMeta(); return render(); }
    if (t.dataset.wchip) { var c = CHIPS[+t.dataset.wchip]; ui.aiOpen = true; return askAI(c[1]); }
    if (t.dataset.wclear) { ui.ai = null; return render(); }
    if (t.dataset.wcopy || t.dataset.wcopyn) {
      var a = ui.ai, txt2 = a.answer + (a.patients.length ? "\n\n" + a.patients.map(function (x) { return x.ref + ": " + x.note; }).join("\n") : "");
      if (t.dataset.wcopyn) txt2 = txt2.replace(/\bP(\d+)\b/g, function (m) { return a.map[m] ? shortName(a.map[m]) : m; });
      (navigator.clipboard ? navigator.clipboard.writeText(txt2) : Promise.reject()).then(function () { toast("Copied"); }, function () { toast("Couldn't copy"); });
      return;
    }
    if ((el = t.closest("[data-wdcid]"))) { discharge([W.patients[el.dataset.wdcid]]); return render(); }
    if ((el = t.closest("[data-wkeep]"))) { var k = W.patients[el.dataset.wkeep]; k.missing = false; k.t = Date.now(); save(); return render(); }
    if (t.dataset.wwipe) { if (!confirm("Delete every ward patient (and their photos) on this device?")) return; W.patients = {}; save(); IMGS = {}; itx("readwrite", function (st) { st.clear(); }).catch(function () {}); return render(); }
    if (!p) return;
    if ((el = t.closest("[data-wpromote]"))) { var pt = p.todos[+el.dataset.wpromote]; pt.mine = true; pt.done = false; p.t = Date.now(); save(); toast("Added to to-do"); return render(); }
    if (t.dataset.wdc) { discharge([p]); return render(); }
    if (t.dataset.wopdone) { markOp([p]); return render(); }
    if (t.dataset.wopundo) { setUndo(shortName(p) + ": tanda sudah op dibatalkan (kembali ke Pre-op)", [snap(p)]); ui.stay = ui.stay || {}; ui.stay[p.id] = 1; delete p.opDone; delete p.opWhat; delete p.logged; p.t = Date.now(); save(); return render(); }
    if ((el = t.closest("[data-wdate]"))) { ui.dateSheet = { pid: p.id, kind: el.dataset.wdate }; render(); return; }
    if (t.dataset.wimg) { ui.imgFor = p.id; var fi = $("#wdImgIn", root); fi.value = ""; fi.click(); return; }
    if (t.dataset.wreadmit) { p.status = "active"; delete p.dischargedAt; p.t = Date.now(); save(); return render(); }
    if (t.dataset.wdel) { if (!confirm("Delete " + shortName(p) + " (and their photos) from the ward list?")) return; delImgsOf([p.id]); delete W.patients[p.id]; save(); return render(); }
    if (t.dataset.wask) { var qq = prompt("Ask about " + shortName(p) + ":", "What should I do today for this patient, and is anything missing before surgery?"); if (qq) askAI(qq, p.id); return; }
    if (t.dataset.wlog) {
      var s = surgical(p), d = latest(p).day;
      if (window.OrthoLensCaseFill) window.OrthoLensCaseFill({ dx: otOf(d, "A").join(", "), tx: s.plan.replace(/^pro\s+/i, "") });
      return;
    }
  }
  function onChange(e) {
    if (e.target.id === "wdImgIn") { var fl = Array.prototype.slice.call(e.target.files || []); if (ui.imgFor && fl.length) addImages(ui.imgFor, fl); return; }
    var t = e.target, card = t.closest(".wcard"), p = card ? W.patients[card.dataset.pid] : null;
    if (t.id === "wdSort") { meta.sort = t.value; saveMeta(); return render(); }
    if (t.id === "wdLang") { meta.lang = t.checked ? "id" : ""; return saveMeta(); }
    if (t.id === "wdRet") { meta.retention = +t.value; return saveMeta(); }
    if (t.id === "wdSync") {
      if (t.checked && !confirm("Sync ward patients (names, RM numbers, clinical notes) to your private GitHub repository? Only do this if your hospital allows it.")) { t.checked = false; return; }
      meta.sync = t.checked; saveMeta();
      if (window.OrthoLensSync && OrthoLensSync.setWard) OrthoLensSync.setWard(meta.sync);
      return;
    }
    if (!p) return;
    if (t.dataset.wtodo != null) { ui.keep = ui.keep || {}; ui.keep[p.id + ":" + p.todos[+t.dataset.wtodo].k] = 1; p.todos[+t.dataset.wtodo].done = t.checked; p.t = Date.now(); save(); return render(); }
    if (t.dataset.wnote) { p.note = t.value; p.t = Date.now(); save(); }
  }
  function onKey(e) {
    var t = e.target;
    if (e.key === "Enter" && t.dataset && t.dataset.wnew) {
      e.preventDefault();
      var card = t.closest(".wcard"), p = W.patients[card.dataset.pid], v = t.value.trim(); if (!v) return;
      p.todos.push({ k: todoKey(v), text: v, by: "", done: false, mine: true }); p.t = Date.now(); save(); render();
      var nx = root.querySelector('.wcard[data-pid="' + CSS.escape(p.id) + '"] [data-wnew]'); if (nx) nx.focus();
    }
  }

  function init() {
    root = document.getElementById("wardRoot"); if (!root) return;
    root.addEventListener("click", onClick);
    root.addEventListener("change", onChange);
    root.addEventListener("keydown", onKey);
    root.addEventListener("submit", function (e) {
      if (e.target.id !== "wdAsk") return;
      e.preventDefault();
      var q = $("#wdQ", root).value.trim(); if (!q) return;
      if (looksLikeReport(q)) { ui.pasteText = q; smartImport(q, today()).then(function (r) { afterImport(r, q); }); }
      else { ui.aiOpen = true; askAI(q); }
    });
    // The box grows as you paste or type; Enter sends a short question, Shift+Enter adds a line.
    root.addEventListener("input", function (e) { if (e.target.id === "wdQ") { e.target.style.height = "auto"; e.target.style.height = Math.min(e.target.scrollHeight, 220) + "px"; } });
    root.addEventListener("keydown", function (e) {
      if (e.target.id === "wdQ" && e.key === "Enter" && !e.shiftKey && !looksLikeReport(e.target.value)) { e.preventDefault(); $("#wdAsk", root).requestSubmit(); }
    });
    load(render);
    // Ticked items stay visible (struck through) until you leave the Ward tab.
    document.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest("nav [data-tab]"); if (b && b.dataset.tab !== "ward") { ui.keep = {}; ui.stay = {}; } });
    window.addEventListener("ortholens-synced", function () { load(render); });
  }

  window.OrthoLensWard = {
    render: function () { if (root) render(); },
    // From the ✨ bar: "ward: who is ready for surgery?"
    ask: function (q) { q = String(q || "").replace(/^\s*(ward|bangsal|pasien|inpatients?|rawat\s*inap)\s*[:\-–]?\s*/i, "").trim(); if (q) askAI(q); else render(); },
    importText: function (txt, date) { var r = importReport(txt, date || today()); render(); return r; },
    smartImport: function (txt, date, ai) { return smartImport(txt, date, ai).then(function (r) { afterImport(r, txt); return r; }); },
    _mask: mask,
    setCompact: function (on) { meta.compact = !!on; ui.mid = {}; saveMeta(); render(); },
    summary: function () { var a = active(); return { n: a.length, preop: a.filter(function (p) { return surgical(p).plan; }).length, flags: a.filter(function (p) { return flagsFor(p).length; }).length, last: meta.lastImport }; },
    _parse: parseReport, _deid: function () { return deidentify(active()); }, _flags: function (id) { return flagsFor(W.patients[id]); }, _surg: function (id) { return surgical(W.patients[id]); }, _all: function () { return W.patients; }
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
