/* OrthoLens — personal ebook library (side panel only).
 *
 * Add your own PDF once: its text is read locally with pdf.js and kept in this
 * browser's IndexedDB. Nothing is uploaded. Later, pick a chapter, a page range or
 * a search hit and the AI question writer (ai.js) gets just that section.
 *
 * IndexedDB "ortholens-ebooks":
 *   books { id, name, label, offset, pages, outline:[{title,depth,from,to}], chars, added, covered:[[from,to],...] }
 *   pages { book, i, t }  key [book, i]   (i = 0-based PDF page index)
 */
import * as pdfjs from "./vendor/pdfjs/pdf.min.mjs";

pdfjs.GlobalWorkerOptions.workerSrc = chrome.runtime.getURL("vendor/pdfjs/pdf.worker.min.mjs");

const DB_NAME = "ortholens-ebooks";
let dbp = null;
function db() {
  if (dbp) return dbp;
  dbp = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 2);
    req.onupgradeneeded = () => {
      const d = req.result;
      // v2: the PDF file itself, kept so figures can be cut out for image questions.
      if (!d.objectStoreNames.contains("files")) d.createObjectStore("files", { keyPath: "book" });
      if (!d.objectStoreNames.contains("books")) d.createObjectStore("books", { keyPath: "id" });
      if (!d.objectStoreNames.contains("pages")) d.createObjectStore("pages", { keyPath: ["book", "i"] });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbp;
}
function tx(stores, mode, fn) {
  return db().then((d) => new Promise((resolve, reject) => {
    const t = d.transaction(stores, mode);
    let out;
    t.oncomplete = () => resolve(out);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error || new Error("Storage aborted"));
    out = fn(t);
  }));
}
function reqP(r) { return new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }

/* ---------- book identity ---------- */
// Known books: label used in citations and the usual printed-page offset
// (printed page = PDF page + offset) for the editions the cards were checked against.
const KNOWN = [
  { re: /rockwood/i, label: "Rockwood & Green 10e", offset: null },
  { re: /apley/i, label: "Apley 9e", offset: -19 },
  { re: /salter/i, label: "Salter 3e", offset: -41 },
];
function guess(name) {
  for (const k of KNOWN) if (k.re.test(name)) return { label: k.label, offset: k.offset };
  return { label: name.replace(/\.pdf$/i, "").replace(/\s*\(.*?\)\s*/g, " ").trim().slice(0, 60), offset: null };
}

/* ---------- text clean-up ---------- */
function pageText(tc) {
  let s = "";
  for (const it of tc.items) {
    if (it.str === undefined) continue;
    s += it.str;
    s += it.hasEOL ? "\n" : (it.str && !/\s$/.test(it.str) ? " " : "");
  }
  return s
    .replace(/(\p{L})-\n(\p{Ll})/gu, "$1$2")   // re-join hyphenated line breaks
    .replace(/[ \t]+/g, " ")
    .replace(/ ?\n ?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

async function flattenOutline(doc, items, depth, out) {
  for (const it of items || []) {
    let page = null;
    try {
      let dest = it.dest;
      if (typeof dest === "string") dest = await doc.getDestination(dest);
      if (Array.isArray(dest) && dest[0]) page = typeof dest[0] === "number" ? dest[0] : await doc.getPageIndex(dest[0]);
    } catch (e) { /* unresolved destination */ }
    if (page !== null && depth <= 2) out.push({ title: String(it.title || "").replace(/\s+/g, " ").trim().slice(0, 140), depth, from: page });
    if (depth < 2) await flattenOutline(doc, it.items, depth + 1, out);
  }
  return out;
}
function closeOutline(list, numPages) {
  // Each entry ends where the next entry at the same or a higher level starts.
  list.sort((a, b) => a.from - b.from || a.depth - b.depth);
  list.forEach((e, k) => {
    let to = numPages - 1;
    for (let j = k + 1; j < list.length; j++) if (list[j].depth <= e.depth && list[j].from > e.from) { to = list[j].from - 1; break; }
    e.to = Math.max(e.from, to);
  });
  return list;
}

/* ---------- public API ---------- */
async function listBooks() {
  return tx(["books"], "readonly", (t) => reqP(t.objectStore("books").getAll())).then((x) => x.sort((a, b) => b.added - a.added));
}
async function getBook(id) { return tx(["books"], "readonly", (t) => reqP(t.objectStore("books").get(id))); }
async function updateBook(id, patch) {
  const b = await getBook(id);
  if (!b) return null;
  Object.assign(b, patch);
  await tx(["books"], "readwrite", (t) => { t.objectStore("books").put(b); });
  return b;
}
async function removeBook(id) {
  await tx(["books", "pages", "files"], "readwrite", (t) => {
    t.objectStore("books").delete(id);
    t.objectStore("files").delete(id);
    t.objectStore("pages").delete(IDBKeyRange.bound([id, 0], [id, Infinity]));
  });
}

// onProgress(done, total). Resolves to the saved book record.
async function addBook(file, onProgress, signal) {
  const id = "bk" + Date.now().toString(36);
  const data = new Uint8Array(await file.arrayBuffer());
  const task = pdfjs.getDocument({ data, isEvalSupported: false, disableFontFace: true, useSystemFonts: false, stopAtErrors: false, verbosity: pdfjs.VerbosityLevel.ERRORS });
  const doc = await task.promise;
  try {
    const n = doc.numPages;
    const g = guess(file.name);
    let outline = [];
    try { outline = closeOutline(await flattenOutline(doc, await doc.getOutline(), 0, []), n); } catch (e) { outline = []; }
    const book = { id, name: file.name, label: g.label, offset: g.offset, pages: n, outline, chars: 0, added: Date.now(), covered: [], complete: false };
    await tx(["books"], "readwrite", (t) => { t.objectStore("books").put(book); });
    let batch = [], chars = 0, emptyEarly = 0;
    for (let i = 0; i < n; i++) {
      if (signal && signal.aborted) throw new DOMException("Cancelled", "AbortError");
      let text = "";
      try {
        const p = await doc.getPage(i + 1);
        text = pageText(await p.getTextContent());
        p.cleanup();
      } catch (e) { text = ""; }
      chars += text.length;
      if (i < 40 && text.length < 40) emptyEarly++;
      batch.push({ book: id, i, t: text });
      if (batch.length >= 40 || i === n - 1) {
        const b = batch; batch = [];
        await tx(["pages"], "readwrite", (t) => { const s = t.objectStore("pages"); b.forEach((r) => s.put(r)); });
        onProgress && onProgress(i + 1, n);
      }
    }
    book.chars = chars;
    book.complete = true;
    book.scanned = chars / n < 200; // almost no text layer: probably a scanned book
    try {
      await tx(["files"], "readwrite", (t) => { t.objectStore("files").put({ book: id, blob: file }); });
      book.hasFile = true;
    } catch (e) { book.hasFile = false; }
    await tx(["books"], "readwrite", (t) => { t.objectStore("books").put(book); });
    return book;
  } catch (err) {
    await removeBook(id).catch(() => {});
    throw err;
  } finally {
    try { await task.destroy(); } catch (e) { /* already closed */ }
  }
}

/* ---------- figures (for image questions) ----------
 * The stored PDF is read in byte ranges (only the pages needed), each page's
 * drawing commands are scanned for embedded pictures, and every picture big
 * enough to be a radiograph/photo/diagram is cut out as a JPEG together with
 * its caption ("Figure 2.3 …") and the page text around it. */
async function getFile(id) { return tx(["files"], "readonly", (t) => reqP(t.objectStore("files").get(id))); }
async function attachFile(id, file) {
  const b = await getBook(id);
  if (!b) throw new Error("Book not found");
  const doc = await openBlob(file);
  const n = doc.doc.numPages;
  await doc.close();
  if (n !== b.pages) throw new Error("That PDF has " + n + " pages but " + b.label + " has " + b.pages + ". Choose the same file you added.");
  await tx(["files"], "readwrite", (t) => { t.objectStore("files").put({ book: id, blob: file }); });
  return updateBook(id, { hasFile: true });
}
async function openBlob(blob) {
  class Ranges extends pdfjs.PDFDataRangeTransport {
    requestDataRange(begin, end) {
      blob.slice(begin, end).arrayBuffer().then((buf) => this.onDataRange(begin, new Uint8Array(buf)));
    }
  }
  const first = new Uint8Array(await blob.slice(0, Math.min(blob.size, 65536)).arrayBuffer());
  const range = new Ranges(blob.size, first);
  const task = pdfjs.getDocument({ range, length: blob.size, rangeChunkSize: 262144, disableAutoFetch: true, disableStream: true,
    isEvalSupported: false, verbosity: pdfjs.VerbosityLevel.ERRORS });
  const doc = await task.promise;
  return { doc, close: async () => { try { await task.destroy(); } catch (e) { /* closed */ } } };
}
function vpPt(vp, x, y) { const t = vp.transform; return [t[0] * x + t[2] * y + t[4], t[1] * x + t[3] * y + t[5]]; }
function mul(m, n) {
  return [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
    m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
}
// Rectangles (PDF user space) where pictures are painted on a page.
async function imageBoxes(page) {
  const ops = await page.getOperatorList();
  const O = pdfjs.OPS, out = [];
  let ctm = [1, 0, 0, 1, 0, 0];
  const stack = [];
  const paint = new Set([O.paintImageXObject, O.paintInlineImageXObject, O.paintImageXObjectRepeat, O.paintJpegXObject].filter((x) => x !== undefined));
  for (let k = 0; k < ops.fnArray.length; k++) {
    const fn = ops.fnArray[k], a = ops.argsArray[k];
    if (fn === O.save) stack.push(ctm);
    else if (fn === O.restore) ctm = stack.pop() || [1, 0, 0, 1, 0, 0];
    else if (fn === O.transform) ctm = mul(ctm, a);
    else if (fn === O.paintFormXObjectBegin) { stack.push(ctm); if (a && a[0]) ctm = mul(ctm, a[0]); }
    else if (fn === O.paintFormXObjectEnd) ctm = stack.pop() || [1, 0, 0, 1, 0, 0];
    else if (paint.has(fn)) {
      const pts = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([x, y]) => [ctm[0] * x + ctm[2] * y + ctm[4], ctm[1] * x + ctm[3] * y + ctm[5]]);
      const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
      out.push([Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]);
    }
  }
  return out;
}
const CAPTION = /^\s*(fig(ure)?\.?\s*\d+[.\-–]?\d*|\d{1,2}\.\d{1,3}\s+[A-Z(])/i;
async function figures(id, pageList, opts = {}) {
  const f = await getFile(id);
  if (!f) throw new Error("NO_FILE");
  const max = opts.max || 8, out = [];
  const pdf = await openBlob(f.blob);
  try {
    for (const i of pageList) {
      if (out.length >= max) break;
      if (opts.signal && opts.signal.aborted) throw new DOMException("Cancelled", "AbortError");
      opts.onPage && opts.onPage(i);
      let page;
      try { page = await pdf.doc.getPage(i + 1); } catch (e) { continue; }
      const vp1 = page.getViewport({ scale: 1 });
      const W = vp1.width, H = vp1.height;
      let boxes = (await imageBoxes(page)).map((r) => {
        const p1 = vpPt(vp1, r[0], r[1]), p2 = vpPt(vp1, r[2], r[3]);
        return [Math.min(p1[0], p2[0]), Math.min(p1[1], p2[1]), Math.max(p1[0], p2[0]), Math.max(p1[1], p2[1])];
      }).filter((b) => {
        const w = b[2] - b[0], h = b[3] - b[1];
        return w > W * 0.22 && h > H * 0.1 && w * h < W * H * 0.85 && b[0] > -5 && b[1] > -5;
      });
      // Merge pictures that touch (multi-panel figures: a, b, c).
      boxes.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
      const merged = [];
      for (const b of boxes) {
        const m = merged.find((x) => b[0] < x[2] + 12 && b[2] > x[0] - 12 && b[1] < x[3] + 12 && b[3] > x[1] - 12);
        if (m) { m[0] = Math.min(m[0], b[0]); m[1] = Math.min(m[1], b[1]); m[2] = Math.max(m[2], b[2]); m[3] = Math.max(m[3], b[3]); }
        else merged.push(b.slice());
      }
      if (!merged.length) { page.cleanup(); continue; }
      // Captions and page text.
      const tc = await page.getTextContent();
      const items = tc.items.filter((it) => it.str !== undefined).map((it) => {
        const p = vpPt(vp1, it.transform[4], it.transform[5]);
        return { s: it.str, x: p[0], y: p[1], eol: it.hasEOL };
      });
      const pageTxt = pageText(tc);
      const scale = Math.min(2, 1400 / W);
      const vp = page.getViewport({ scale });
      const canvas = document.createElement("canvas");
      canvas.width = Math.ceil(vp.width); canvas.height = Math.ceil(vp.height);
      const ctx = canvas.getContext("2d");
      await page.render({ canvas, canvasContext: ctx, viewport: vp }).promise;
      for (const b of merged) {
        if (out.length >= max) break;
        // Caption: first "Figure …" line below the picture (or anywhere, if one picture).
        let cap = "";
        const start = items.findIndex((it) => CAPTION.test(it.s) && it.y > b[1] && it.y < b[3] + H * 0.3) !== -1
          ? items.findIndex((it) => CAPTION.test(it.s) && it.y > b[1] && it.y < b[3] + H * 0.3)
          : (merged.length === 1 ? items.findIndex((it) => CAPTION.test(it.s)) : -1);
        if (start !== -1) {
          for (let k = start; k < items.length && cap.length < 600; k++) {
            if (k > start && CAPTION.test(items[k].s)) break;
            cap += items[k].s + (items[k].eol ? " " : "");
          }
          cap = cap.replace(/\s+/g, " ").trim();
        }
        const pad = 4 * scale;
        const sx = Math.max(0, b[0] * scale - pad), sy = Math.max(0, b[1] * scale - pad);
        const sw = Math.min(canvas.width - sx, (b[2] - b[0]) * scale + 2 * pad), sh = Math.min(canvas.height - sy, (b[3] - b[1]) * scale + 2 * pad);
        const k = Math.min(1, 900 / Math.max(sw, sh));
        const c2 = document.createElement("canvas");
        c2.width = Math.round(sw * k); c2.height = Math.round(sh * k);
        const g = c2.getContext("2d");
        g.fillStyle = "#fff"; g.fillRect(0, 0, c2.width, c2.height);
        g.drawImage(canvas, sx, sy, sw, sh, 0, 0, c2.width, c2.height);
        out.push({ page: i, img: c2.toDataURL("image/jpeg", 0.82), w: c2.width, h: c2.height, caption: cap, context: pageTxt.slice(0, 3500) });
      }
      page.cleanup();
    }
  } finally { await pdf.close(); }
  return out;
}

/* ---------- web pages as sources ----------
 * A page saved from the browser (AO Surgery Reference, Orthobullets…) is kept
 * like a small book: its text split into ~3000-character parts. Saving the same
 * URL again replaces the old copy. */
const SITES = [[/aofoundation|surgeryreference/i, "AO Surgery Reference"], [/orthobullets/i, "Orthobullets"], [/wheeless/i, "Wheeless"],
  [/radiopaedia/i, "Radiopaedia"], [/ncbi|pubmed/i, "PubMed"], [/medscape/i, "Medscape"], [/aaos|orthoinfo/i, "AAOS"], [/wikipedia/i, "Wikipedia"]];
async function addWebPage(info) {
  const text = String(info.text || "").replace(/[ \t]+/g, " ").trim();
  if (text.length < 300) throw new Error("This page has almost no text to save.");
  const site = (SITES.find((x) => x[0].test(info.host || "")) || [null, (info.host || "Web").replace(/^www\./, "")])[1];
  let title = String(info.h1 || info.title || "").split(/\s+[|–—]\s+/)[0].replace(/\s+-\s+(orthobullets|ao surgery reference).*$/i, "").trim().slice(0, 70);
  const old = (await listBooks()).find((b) => b.web && b.url === info.url);
  if (old) await removeBook(old.id);
  const id = "web" + Date.now().toString(36);
  const parts = [];
  let cur = "";
  for (const para of text.split(/\n\s*\n|\n/)) {
    if (cur.length + para.length > 3000 && cur.length > 500) { parts.push(cur.trim()); cur = ""; }
    cur += para + "\n";
  }
  if (cur.trim()) parts.push(cur.trim());
  const book = { id, name: info.url, url: info.url, web: true, label: site + ": " + (title || "page"), offset: null, pages: parts.length,
    outline: [], chars: text.length, added: Date.now(), covered: [], complete: true, hasFile: false };
  await tx(["books", "pages"], "readwrite", (t) => {
    t.objectStore("books").put(book);
    const s = t.objectStore("pages");
    parts.forEach((p, i) => s.put({ book: id, i, t: p }));
  });
  return { book, replaced: !!old };
}

async function getPages(id, from, to) {
  return tx(["pages"], "readonly", (t) => reqP(t.objectStore("pages").getAll(IDBKeyRange.bound([id, from], [id, to]))));
}

function norm(s) { return String(s || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim(); }

// Rank pages by how many query words they contain (and how often).
async function search(id, query, limit) {
  const words = norm(query).split(" ").filter((w) => w.length > 1);
  if (!words.length) return [];
  const hits = [];
  await tx(["pages"], "readonly", (t) => new Promise((resolve) => {
    const cur = t.objectStore("pages").openCursor(IDBKeyRange.bound([id, 0], [id, Infinity]));
    cur.onsuccess = () => {
      const c = cur.result;
      if (!c) return resolve();
      const p = c.value, low = p.t.toLowerCase();
      let have = 0, count = 0, first = -1;
      for (const w of words) {
        let k = low.indexOf(w), n = 0;
        if (k !== -1) { have++; if (first === -1 || k < first) first = k; }
        while (k !== -1 && n < 50) { n++; k = low.indexOf(w, k + w.length); }
        count += n;
      }
      const phrase = words.length > 1 && norm(p.t).indexOf(words.join(" ")) !== -1;
      if (have === words.length) {
        const s = Math.max(0, first - 60);
        hits.push({ i: p.i, score: count + (phrase ? 25 : 0), snippet: (s ? "…" : "") + p.t.slice(s, s + 160).replace(/\s+/g, " ") + "…" });
      }
      c.continue();
    };
  }));
  hits.sort((a, b) => b.score - a.score || a.i - b.i);
  return hits.slice(0, limit || 12);
}

/* ---------- topic finder (for the AI bar) ----------
 * Finds the pages of a book that are most about a topic: scores every page by
 * topic-word frequency (plus a bonus when the chapter/section heading matches),
 * groups neighbouring good pages into clusters, and returns the best clusters,
 * preferring pages not already used for questions. */
const STOP = new Set("a an the of and or in on to for with about from by at is are be as into its it this that these those".split(" "));
function topicWords(topic) {
  return norm(topic).split(" ").filter((w) => w.length > 2 && !STOP.has(w))
    .map((w) => (w.length > 5 && /s$/.test(w) && !/(ss|is|us)$/.test(w)) ? w.replace(/(es|s)$/, "") : w);
}
async function findTopic(id, topic, maxChars) {
  const book = await getBook(id);
  const words = topicWords(topic);
  if (!book || !words.length) return { book, words, clusters: [], best: 0 };
  const need = Math.max(1, Math.ceil(words.length * 0.6));
  const scores = [];
  const lens = [];
  await tx(["pages"], "readonly", (t) => new Promise((resolve) => {
    const cur = t.objectStore("pages").openCursor(IDBKeyRange.bound([id, 0], [id, Infinity]));
    cur.onsuccess = () => {
      const c = cur.result;
      if (!c) return resolve();
      const p = c.value, low = p.t.toLowerCase();
      lens[p.i] = p.t.length;
      let have = 0, sc = 0;
      for (const w of words) {
        let k = low.indexOf(w), n = 0;
        while (k !== -1 && n < 40) { n++; k = low.indexOf(w, k + w.length); }
        if (n) { have++; sc += 1 + Math.log(1 + n) * 3; }
      }
      if (have >= need && p.t.length > 300) {
        if (words.length > 1 && norm(p.t).indexOf(words.join(" ")) !== -1) sc += 6;
        scores[p.i] = sc;
      }
      c.continue();
    };
  }));
  // Heading bonus: pages whose chapter/section title names the topic.
  for (const e of book.outline || []) {
    const tw = norm(e.title);
    const hit = words.filter((w) => tw.indexOf(w) !== -1).length;
    if (hit >= need) for (let i = e.from; i <= Math.min(e.to, e.from + 60); i++) if (scores[i]) scores[i] += 8 + 4 * hit - e.depth;
  }
  const idx = Object.keys(scores).map(Number).sort((a, b) => a - b);
  if (!idx.length) return { book, words, clusters: [], best: 0 };
  const max = Math.max.apply(null, idx.map((i) => scores[i]));
  const good = idx.filter((i) => scores[i] >= max * 0.35);
  // Cluster pages within 2 pages of each other.
  const clusters = [];
  for (const i of good) {
    const last = clusters[clusters.length - 1];
    if (last && i - last.to <= 2) { last.to = i; last.score += scores[i]; last.pages.push(i); }
    else clusters.push({ from: i, to: i, score: scores[i], pages: [i] });
  }
  clusters.forEach((c) => {
    const span = [];
    for (let i = c.from; i <= c.to; i++) span.push(i);
    c.chars = span.reduce((n, i) => n + (lens[i] || 0), 0);
    c.used = coveredFraction(book, c.from, c.to);
    c.rank = c.score * (1 - 0.6 * c.used);
    c.where = where(book, c.pages.reduce((a, b) => (scores[a] >= scores[b] ? a : b)));
  });
  clusters.sort((a, b) => b.rank - a.rank);
  // Keep the best clusters up to the character budget.
  const pick = [];
  let chars = 0;
  for (const c of clusters) {
    if (pick.length && chars + c.chars > maxChars) continue;
    pick.push(c); chars += c.chars;
    if (chars >= maxChars * 0.8) break;
  }
  return { book, words, clusters: pick, best: max, total: clusters.length };
}

// Page-aligned parts for a list of clusters (each ≤ maxChars).
async function partsFor(id, clusters, maxChars) {
  const out = [];
  for (const c of clusters.slice().sort((a, b) => a.from - b.from)) {
    const ps = await parts(id, c.from, c.to, maxChars);
    ps.forEach((p) => { p.where = c.where; out.push(p); });
  }
  return out;
}

// Split pages [from..to] into page-aligned parts of at most maxChars.
async function parts(id, from, to, maxChars) {
  const pages = await getPages(id, from, to);
  const out = [];
  let cur = null;
  for (const p of pages) {
    if (!p.t) continue;
    if (cur && cur.text.length + p.t.length > maxChars && cur.text.length > 0) { out.push(cur); cur = null; }
    if (!cur) cur = { from: p.i, to: p.i, text: "", pages: [] };
    const start = cur.text.length;
    cur.text += (cur.text ? "\n\n" : "") + p.t.slice(0, maxChars);
    cur.pages.push({ i: p.i, start, end: cur.text.length });
    cur.to = p.i;
  }
  if (cur) out.push(cur);
  return out;
}

// Which page of a part contains the evidence phrase (best word overlap if not verbatim).
function locate(part, evidence) {
  const e = norm(evidence);
  if (!e || !part.pages.length) return part.from;
  let best = part.pages[0].i, bestScore = -1;
  const words = e.split(" ").filter((w) => w.length > 3);
  for (const pg of part.pages) {
    const t = norm(part.text.slice(pg.start, pg.end));
    if (t.indexOf(e) !== -1) return pg.i;
    const sc = words.filter((w) => t.indexOf(w) !== -1).length;
    if (sc > bestScore) { bestScore = sc; best = pg.i; }
  }
  return best;
}

function coveredFraction(book, from, to) {
  let n = 0;
  for (let i = from; i <= to; i++) if ((book.covered || []).some((r) => i >= r[0] && i <= r[1])) n++;
  return n / (to - from + 1);
}
async function markCovered(id, from, to) {
  const b = await getBook(id);
  if (!b) return;
  const list = (b.covered || []).concat([[from, to]]).sort((x, y) => x[0] - y[0]);
  const merged = [];
  for (const r of list) {
    const last = merged[merged.length - 1];
    if (last && r[0] <= last[1] + 1) last[1] = Math.max(last[1], r[1]); else merged.push([r[0], r[1]]);
  }
  b.covered = merged;
  await tx(["books"], "readwrite", (t) => { t.objectStore("books").put(b); });
  return b;
}

// Printed page for a PDF page index (null offset → "PDF p.").
function pageLabel(book, i) {
  if (book.web) return book.pages > 1 ? "part " + (i + 1) + " of " + book.pages : "web page";
  if (book.offset === null || book.offset === undefined || book.offset === "") return "PDF p. " + (i + 1);
  const p = i + 1 + Number(book.offset);
  return p > 0 ? "p. " + p : "PDF p. " + (i + 1);
}
// The deepest outline entry that contains page i.
function chapterOf(book, i) {
  let best = null;
  for (const e of book.outline || []) if (i >= e.from && i <= e.to && (!best || e.depth >= best.depth)) best = e;
  return best;
}

// Outline level used as "chapters": top level, unless the PDF has very few top entries.
function chapterDepth(book) {
  const top = (book.outline || []).filter((e) => e.depth === 0).length;
  return top >= 8 ? 0 : 1;
}
function chapters(book) {
  const d = chapterDepth(book);
  const seen = {};
  return (book.outline || []).filter((e) => {
    if (e.depth !== d) return false;
    const k = e.title + "|" + e.from;
    if (seen[k]) return false;
    return (seen[k] = true);
  });
}
function sections(book, chap) {
  const d = chapterDepth(book);
  return (book.outline || []).filter((e) => e.depth > d && e.from >= chap.from && e.from <= chap.to);
}
// "Chapter › Section" for a page (section omitted when it is the chapter itself).
function where(book, i) {
  const d = chapterDepth(book);
  let chap = null, deep = null;
  for (const e of book.outline || []) {
    if (i < e.from || i > e.to) continue;
    if (e.depth === d && (!chap || e.from >= chap.from)) chap = e;
    if (!deep || e.depth > deep.depth || (e.depth === deep.depth && e.from >= deep.from)) deep = e;
  }
  if (!chap) return deep ? deep.title : "";
  return chap.title + (deep && deep !== chap && deep.depth > chap.depth ? " › " + deep.title : "");
}

window.OrthoLensEbook = {
  listBooks, getBook, updateBook, removeBook, addBook, getPages, search, parts, locate,
  coveredFraction, markCovered, pageLabel, chapterOf, chapters, sections, where, findTopic, partsFor, topicWords, figures, attachFile, addWebPage
};
window.dispatchEvent(new Event("ortholens-ebook-ready"));
