/* OrthoLens — AI question writer (optional, uses the user's own API key).
 *
 * Grounded generation: the model may only use the SOURCE text it is given:
 *   - an OrthoLens reference card (already cross-checked against Rockwood & Green,
 *     Apley, Salter, AO Surgery Reference and PubMed; see SOURCES.md), or
 *   - a passage the user selects or pastes from their own textbook or from
 *     AO Surgery Reference.
 * Every question must quote a short "evidence" phrase from that source, and
 * checkEvidence() confirms the phrase really appears in it.
 *
 * Providers (requests go straight from the browser to the provider; there is
 * no OrthoLens server):
 *   Claude  POST https://api.anthropic.com/v1/messages
 *   Gemini  POST https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent
 * Raw fetch is used because this extension has no build step to bundle an SDK.
 *
 * Storage: chrome.storage.local "aiConfig" = { provider, claudeKey, claudeModel, geminiKey, geminiModel }
 * Keys stay on this device: not synced and not included in backups.
 */
(function () {
  "use strict";

  var CLAUDE_MODELS = [
    ["claude-opus-5-5", "Claude Opus 5.5 (best quality)"],
    ["claude-sonnet-5-5", "Claude Sonnet 5.5 (cheaper)"],
    ["claude-haiku-5-5", "Claude Haiku 5.5 (cheapest)"]
  ];
  var GEMINI_DEFAULT = "gemini-3.5-flash-lite";
  // Models Google has retired for new users: saved settings are moved to the default.
  var GEMINI_RETIRED = /^(models\/)?gemini-(1\.|2\.0|2\.5-flash$)/;
  var HOSTS = {
    claude: "https://api.anthropic.com/*",
    gemini: "https://generativelanguage.googleapis.com/*"
  };
  // Backup provider (used automatically when the main one hits its limit or fails).
  // All of these speak the OpenAI-style /chat/completions API.
  var BACKUPS = {
    groq: { name: "Groq (free tier)", base: "https://api.groq.com/openai/v1", host: "https://api.groq.com/*", model: "llama-3.3-70b-versatile", keyUrl: "console.groq.com → API Keys" },
    openrouter: { name: "OpenRouter (free models)", base: "https://openrouter.ai/api/v1", host: "https://openrouter.ai/*", model: "meta-llama/llama-3.3-70b-instruct:free", keyUrl: "openrouter.ai → Keys" },
    mistral: { name: "Mistral (free Experiment plan)", base: "https://api.mistral.ai/v1", host: "https://api.mistral.ai/*", model: "mistral-small-latest", keyUrl: "console.mistral.ai → API keys" },
    cerebras: { name: "Cerebras (free tier)", base: "https://api.cerebras.ai/v1", host: "https://api.cerebras.ai/*", model: "llama-3.3-70b", keyUrl: "cloud.cerebras.ai → API keys" }
  };
  var MAX_SOURCE = 60000; // characters of source text per request

  var SYSTEM = [
    "You write single-best-answer multiple-choice questions for orthopaedic surgery residents preparing for in-training and board exams.",
    "Ground rules:",
    "1. Use ONLY facts stated in the SOURCE in the user's message. Do not add facts, numbers, thresholds, eponyms or treatment recommendations that the SOURCE does not state, even if you believe them to be true.",
    "2. If the SOURCE supports fewer good questions than requested, return fewer. Never pad with questions the SOURCE cannot answer.",
    "3. Prefer short clinical vignettes (age, mechanism, findings, imaging) that test application, not recall of a single word. Each question tests one fact from the SOURCE.",
    "4. Give exactly 5 options: one correct answer and four plausible distractors from the same domain (other grades, other nerves, other treatments). Options must be mutually exclusive, similar in length, and must not include 'all of the above' or 'none of the above'.",
    "5. 'answer' is the 0-based index of the correct option. Vary its position across questions.",
    "6. 'explanation': 1–3 sentences in your own words explaining why the answer is right and, briefly, why the closest distractor is wrong.",
    "7. 'evidence': copy, word for word, one short phrase (at most 25 words) from the SOURCE that supports the correct answer. It must appear verbatim in the SOURCE.",
    "8. Do not reproduce long passages of the SOURCE anywhere."
  ].join("\n");

  var SCHEMA = {
    type: "object",
    properties: {
      questions: {
        type: "array",
        items: {
          type: "object",
          properties: {
            q: { type: "string" },
            options: { type: "array", items: { type: "string" } },
            answer: { type: "integer" },
            explanation: { type: "string" },
            evidence: { type: "string" }
          },
          required: ["q", "options", "answer", "explanation", "evidence"],
          additionalProperties: false
        }
      }
    },
    required: ["questions"],
    additionalProperties: false
  };
  // Gemini's responseSchema uses an OpenAPI subset (no additionalProperties).
  var GEMINI_SCHEMA = {
    type: "OBJECT",
    properties: {
      questions: {
        type: "ARRAY",
        items: {
          type: "OBJECT",
          properties: {
            q: { type: "STRING" },
            options: { type: "ARRAY", items: { type: "STRING" } },
            answer: { type: "INTEGER" },
            explanation: { type: "STRING" },
            evidence: { type: "STRING" }
          },
          required: ["q", "options", "answer", "explanation", "evidence"]
        }
      }
    },
    required: ["questions"]
  };

  // Second pass: a strict reviewer checks every question against the same SOURCE.
  var VERIFY_SYSTEM = [
    "You are a strict examiner reviewing single-best-answer MCQs that were written from the SOURCE in the user's message, for orthopaedic residents.",
    "Judge each question ONLY against the SOURCE. For each one return:",
    "- verdict 'ok': exactly one option is correct according to the SOURCE, the keyed answer is that option, and the stem is clear.",
    "- verdict 'fix': the keyed answer is wrong but exactly one other option is clearly correct according to the SOURCE. Put that option's 0-based index in correct_answer.",
    "- verdict 'reject': more than one option could be defended, no option is correct, the stem is ambiguous or gives the answer away, or answering needs facts the SOURCE does not state.",
    "'problem': one short sentence saying what is wrong (empty for 'ok'). correct_answer: the 0-based index of the right option (the keyed one for 'ok').",
    "Be strict: when in doubt between ok and reject, reject."
  ].join("\n");
  var VERIFY_SCHEMA = {
    type: "object",
    properties: {
      reviews: {
        type: "array",
        items: {
          type: "object",
          properties: {
            index: { type: "integer" },
            verdict: { type: "string", enum: ["ok", "fix", "reject"] },
            correct_answer: { type: "integer" },
            problem: { type: "string" }
          },
          required: ["index", "verdict", "correct_answer", "problem"],
          additionalProperties: false
        }
      }
    },
    required: ["reviews"],
    additionalProperties: false
  };
  // JSON Schema → Gemini responseSchema (uppercase types, no additionalProperties).
  function toGemini(sc) {
    if (Array.isArray(sc)) return sc.map(toGemini);
    if (!sc || typeof sc !== "object") return sc;
    var o = {};
    Object.keys(sc).forEach(function (k) {
      if (k === "additionalProperties") return;
      if (k === "type") o.type = String(sc.type).toUpperCase();
      else if (k === "properties") { o.properties = {}; Object.keys(sc.properties).forEach(function (p) { o.properties[p] = toGemini(sc.properties[p]); }); }
      else o[k] = typeof sc[k] === "object" ? toGemini(sc[k]) : sc[k];
    });
    return o;
  }
  var GEN_SPEC = { system: SYSTEM, schema: SCHEMA, gschema: GEMINI_SCHEMA };
  var VERIFY_SPEC = { system: VERIFY_SYSTEM, schema: VERIFY_SCHEMA, gschema: toGemini(VERIFY_SCHEMA) };

  var LEVELS = {
    junior: "Difficulty: junior resident (core facts, common injuries).",
    board: "Difficulty: senior resident / board exam (application, management decisions, pitfalls).",
    mixed: "Difficulty: a mix of core-fact and board-level questions."
  };

  /* ---------- config ---------- */
  var cfg = { provider: "claude", claudeKey: "", claudeModel: CLAUDE_MODELS[0][0], geminiKey: "", geminiModel: GEMINI_DEFAULT, verify: "on", backup: "", backupKey: "", backupModel: "" };
  function load(cb) {
    chrome.storage.local.get({ aiConfig: null }, function (d) {
      if (d.aiConfig) Object.keys(cfg).forEach(function (k) { if (d.aiConfig[k] !== undefined) cfg[k] = d.aiConfig[k]; });
      if (!cfg.geminiModel || GEMINI_RETIRED.test(cfg.geminiModel)) {
        cfg.geminiModel = GEMINI_DEFAULT;
        if (d.aiConfig) chrome.storage.local.set({ aiConfig: cfg });
      }
      cb && cb(cfg);
    });
  }
  function save(next, cb) {
    Object.keys(cfg).forEach(function (k) { if (next[k] !== undefined) cfg[k] = String(next[k]).trim(); });
    chrome.storage.local.set({ aiConfig: cfg }, function () { cb && cb(cfg); });
  }
  function ready() { return (cfg.provider === "gemini" ? !!cfg.geminiKey : !!cfg.claudeKey) || !!(cfg.backup && cfg.backupKey); }
  // Host access is optional and asked for only when the user turns AI on.
  // Must be called from a click handler (user gesture).
  function requestAccess(provider, backup) {
    return new Promise(function (resolve) {
      if (!chrome.permissions || !chrome.permissions.request) return resolve(true);
      var origins = [HOSTS[provider]];
      if (backup && BACKUPS[backup]) origins.push(BACKUPS[backup].host);
      chrome.permissions.request({ origins: origins }, function (ok) { resolve(!!ok); });
    });
  }

  /* ---------- sources ---------- */
  function cardSource(card) {
    var books = window.ORTHOLENS_BOOKS || {};
    var lines = [card.title + (card.subtitle ? " — " + card.subtitle : "")];
    (card.rows || []).forEach(function (r) { lines.push(r.k + ": " + r.d); });
    if (card.mgmt) lines.push("Management: " + card.mgmt);
    if (card.pearl) lines.push("Pearl: " + card.pearl);
    if (card.ao) lines.push("AO: " + card.ao);
    if (card.bk) lines.push("Textbook note: " + card.bk);
    if (card.src) lines.push("Primary reference: " + card.src);
    // Short "where to read" pointers for the citation shown with each question.
    var refs = (card.read || []).map(function (x) {
      var page = String(x[1]).match(/\b(?:p\.|pp\.|ch(?:apter)?\.?)\s*[\d–-]+/i);
      return (books[x[0]] || x[0]) + (page ? " " + page[0] : "");
    });
    return { text: lines.join("\n"), label: "OrthoLens card: " + card.title, ref: refs.join(" · ") };
  }
  // Guess the book from a page title or URL (selection from a PDF or a web page).
  function guessBook(title, url) {
    var s = (title || "") + " " + (url || "");
    if (/aofoundation|surgeryreference/i.test(s)) return "AO Surgery Reference";
    if (/rockwood/i.test(s)) return "Rockwood & Green 10e";
    if (/apley/i.test(s)) return "Apley 9e";
    if (/salter/i.test(s)) return "Salter 3e";
    return "";
  }

  /* ---------- evidence check ---------- */
  function norm(s) {
    return String(s || "").toLowerCase()
      .replace(/[\u2018\u2019\u201c\u201d"'`´]/g, "")
      .replace(/[\u2010-\u2015-]/g, " ")
      .replace(/[^\p{L}\p{N}%<>≥≤=+./ ]+/gu, " ")
      .replace(/\s+/g, " ").trim();
  }
  // "found": phrase appears verbatim (ignoring case/punctuation)
  // "partial": ≥80% of its words appear in the source
  // "missing": not supported; the question is unchecked by default
  function checkEvidence(evidence, source) {
    var e = norm(evidence), s = norm(source);
    if (!e) return "missing";
    if (s.indexOf(e) !== -1) return "found";
    var words = e.split(" ").filter(function (w) { return w.length > 3; });
    if (!words.length) return "missing";
    var hit = words.filter(function (w) { return s.indexOf(w) !== -1; }).length;
    return hit / words.length >= 0.8 ? "partial" : "missing";
  }

  /* ---------- provider calls ---------- */
  function errorFrom(res, body) {
    var msg = (body && body.error && (body.error.message || body.error.type)) || res.statusText || "Request failed";
    if (res.status === 401 || res.status === 403) msg = "API key rejected (" + res.status + "). Check the key in AI settings. " + msg;
    if (res.status === 429) msg = "Rate limit or quota reached (429). Wait a minute and try again. " + msg;
    var e = new Error(msg); e.status = res.status;
    return e;
  }

  function callClaude(user, signal, spec) {
    spec = spec || GEN_SPEC;
    var model = cfg.claudeModel || CLAUDE_MODELS[0][0];
    var body = {
      model: model,
      max_tokens: 16000,
      system: spec.system,
      messages: [{ role: "user", content: spec.images ? spec.images.map(function (im) {
        return [{ type: "text", text: im.label }, { type: "image", source: { type: "base64", media_type: "image/jpeg", data: im.data } }];
      }).reduce(function (a, b) { return a.concat(b); }, []).concat([{ type: "text", text: user }]) : user }],
      output_config: { effort: "medium", format: { type: "json_schema", schema: spec.schema } }
    };
    var headers = {
      "content-type": "application/json",
      "x-api-key": cfg.claudeKey,
      "anthropic-version": "2026-10-21",
      "anthropic-dangerous-direct-browser-access": "true"
    };
    // Server-side fallback if a safety classifier declines on Opus/Sonnet 5.5.
    if (/^claude-(opus|sonnet)-5-5$/.test(model)) {
      body.fallbacks = "default";
      headers["anthropic-beta"] = "server-side-fallback-2026-07-01";
    }
    return fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers: headers, body: JSON.stringify(body), signal: signal })
      .then(function (res) {
        return res.json().catch(function () { return null; }).then(function (data) {
          if (!res.ok) throw errorFrom(res, data);
          if (data.stop_reason === "refusal") throw new Error("The model declined this request. Try a different passage or model.");
          if (data.stop_reason === "max_tokens") throw new Error("The answer was cut off. Ask for fewer questions.");
          var text = (data.content || []).filter(function (b) { return b.type === "text"; }).map(function (b) { return b.text; }).join("");
          return { json: text, model: data.model || model, usage: data.usage };
        });
      });
  }

  function callGemini(user, signal, spec, retried) {
    spec = spec || GEN_SPEC;
    var model = (cfg.geminiModel || GEMINI_DEFAULT).replace(/^models\//, "");
    var body = {
      systemInstruction: { parts: [{ text: spec.system }] },
      contents: [{ role: "user", parts: spec.images ? spec.images.map(function (im) {
        return [{ text: im.label }, { inlineData: { mimeType: "image/jpeg", data: im.data } }];
      }).reduce(function (a, b) { return a.concat(b); }, []).concat([{ text: user }]) : [{ text: user }] }],
      generationConfig: { responseMimeType: "application/json", responseSchema: spec.gschema, maxOutputTokens: 16000 }
    };
    var url = "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent";
    return fetch(url, { method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": cfg.geminiKey }, body: JSON.stringify(body), signal: signal })
      .then(function (res) {
        return res.json().catch(function () { return null; }).then(function (data) {
          if (!res.ok) {
            // "This model … is no longer available … use models/<new>": switch once and retry.
            var msg = (data && data.error && data.error.message) || "";
            var m = msg.match(/use (?:models\/)?(gemini-[\w.\-]+)/i);
            var gone = /no longer available|not found|deprecated|retired|is not supported/i.test(msg);
            if (!retried && gone) {
              var next = m ? m[1].replace(/[.\-]+$/, "") : (model !== GEMINI_DEFAULT ? GEMINI_DEFAULT : "");
              if (next && next !== model) {
                cfg.geminiModel = next;
                chrome.storage.local.set({ aiConfig: cfg });
                return callGemini(user, signal, spec, true);
              }
            }
            throw errorFrom(res, data);
          }
          var cand = data.candidates && data.candidates[0];
          if (!cand) throw new Error("No answer returned" + (data.promptFeedback && data.promptFeedback.blockReason ? " (blocked: " + data.promptFeedback.blockReason + ")" : ""));
          if (cand.finishReason === "MAX_TOKENS") throw new Error("The answer was cut off. Ask for fewer questions.");
          var text = ((cand.content && cand.content.parts) || []).map(function (p) { return p.text || ""; }).join("");
          return { json: text, model: model, usage: data.usageMetadata };
        });
      });
  }

  /* ---------- backup provider (OpenAI-style chat/completions) ---------- */
  function callBackup(user, signal, spec, plainJson) {
    spec = spec || GEN_SPEC;
    var B = BACKUPS[cfg.backup];
    var model = cfg.backupModel || B.model;
    var content = spec.images ? [{ type: "text", text: user }].concat(spec.images.map(function (im) {
      return { type: "image_url", image_url: { url: "data:image/jpeg;base64," + im.data } };
    })) : user;
    var body = {
      model: model, max_tokens: 8000, temperature: 0.4,
      messages: [{ role: "system", content: spec.system + (plainJson ? "\nReply with JSON only, matching this JSON Schema:\n" + JSON.stringify(spec.schema) : "") }, { role: "user", content: content }],
      response_format: plainJson ? { type: "json_object" } : { type: "json_schema", json_schema: { name: "result", schema: spec.schema, strict: false } }
    };
    return fetch(B.base + "/chat/completions", { method: "POST", signal: signal,
      headers: { "content-type": "application/json", "authorization": "Bearer " + cfg.backupKey }, body: JSON.stringify(body) })
      .then(function (res) {
        return res.json().catch(function () { return null; }).then(function (data) {
          if (!res.ok) {
            // Some models don't support JSON Schema output: retry asking for plain JSON.
            if (!plainJson && res.status === 400 && /response_format|json_schema|schema/i.test(JSON.stringify(data || ""))) return callBackup(user, signal, spec, true);
            throw errorFrom(res, data);
          }
          var ch = data.choices && data.choices[0];
          if (!ch) throw new Error("No answer returned by the backup provider.");
          if (ch.finish_reason === "length") throw new Error("The answer was cut off. Ask for fewer questions.");
          return { json: String((ch.message && ch.message.content) || ""), model: (data.model || model) + " (backup)", usage: data.usage };
        });
      });
  }
  function backupReady() { return !!(cfg.backup && BACKUPS[cfg.backup] && cfg.backupKey); }
  // Main provider first; on a limit, quota, server or network error, try the backup.
  function callAny(user, signal, spec) {
    var main = cfg.provider === "gemini" ? callGemini : callClaude;
    var mainKey = cfg.provider === "gemini" ? cfg.geminiKey : cfg.claudeKey;
    if (!mainKey && backupReady()) return callBackup(user, signal, spec);
    return main(user, signal, spec).catch(function (err) {
      if (err.name === "AbortError" || !backupReady()) throw err;
      var st = err.status || 0;
      var switchable = st ? (st === 429 || st >= 500) : /quota|rate limit|overloaded|unavailable|failed to fetch|network/i.test(err.message);
      if (!switchable) throw err;
      return callBackup(user, signal, spec).catch(function (e2) {
        if (e2.name === "AbortError") throw e2;
        throw new Error(err.message + " — and the backup provider failed too: " + e2.message);
      });
    });
  }

  function parseQuestions(text) {
    var data;
    try { data = JSON.parse(text); }
    catch (e) {
      var m = String(text).match(/\{[\s\S]*\}/);
      if (!m) throw new Error("The AI reply was not valid JSON.");
      data = JSON.parse(m[0]);
    }
    var list = Array.isArray(data) ? data : data.questions;
    if (!Array.isArray(list)) throw new Error("The AI reply had no questions.");
    return list;
  }

  /* ---------- main entry ---------- */
  // opts: { source: {text,label,ref}, n, level, focus, signal }
  // resolves to { questions: [{q,o,a,x,evidence,check,ref}], model }
  function generate(opts) {
    if (!ready()) return Promise.reject(new Error("Add an API key in AI settings first."));
    var src = opts.source;
    var text = String(src.text || "").trim();
    if (text.length < 80) return Promise.reject(new Error("The source text is too short. Select or paste at least a paragraph."));
    if (text.length > MAX_SOURCE) return Promise.reject(new Error("The source text is too long (" + text.length + " characters). Use one section of about 10 pages or less (" + MAX_SOURCE + " characters max)."));
    var n = Math.max(1, Math.min(20, Number(opts.n) || 10));
    var user = "SOURCE (" + src.label + (src.ref ? "; " + src.ref : "") + "):\n<<<\n" + text + "\n>>>\n\n" +
      "Write " + n + " multiple-choice questions from this SOURCE. " + (LEVELS[opts.level] || LEVELS.mixed) +
      (opts.focus ? " Focus on: " + String(opts.focus).slice(0, 200) + "." : "");
    return callAny(user, opts.signal).then(function (r) {
      var out = [];
      parseQuestions(r.json).forEach(function (q) {
        if (!q || typeof q.q !== "string" || !Array.isArray(q.options)) return;
        var o = q.options.map(function (x) { return String(x).trim(); }).filter(Boolean).slice(0, 5);
        var a = Number(q.answer);
        if (o.length < 3 || !(a >= 0 && a < o.length)) return;
        out.push({
          q: q.q.trim(), o: o, a: a, x: String(q.explanation || "").trim(),
          evidence: String(q.evidence || "").trim().slice(0, 300),
          check: checkEvidence(q.evidence, text),
          ref: src.label + (src.ref ? " — " + src.ref : "")
        });
      });
      if (!out.length) throw new Error("The AI returned no usable questions. Try a longer or more specific passage.");
      if (cfg.verify === "off" || opts.verify === false) return { questions: out, model: r.model };
      return verify(text, src, out, opts.signal).then(function () { return { questions: out, model: r.model, verified: true }; },
        function (err) {
          if (err.name === "AbortError") throw err;
          out.forEach(function (q) { q.vcheck = "error"; q.vnote = "Double-check failed: " + err.message; });
          return { questions: out, model: r.model };
        });
    });
  }

  // Sets q.vcheck = "ok" | "fixed" | "rejected" (+ q.vnote) on each question.
  function verify(text, src, qs, signal) {
    var list = qs.map(function (q, i) {
      return "Question " + i + ": " + q.q + "\n" + q.o.map(function (o, j) { return "  [" + j + "] " + o; }).join("\n") +
        "\n  Keyed answer: [" + q.a + "]";
    }).join("\n\n");
    var user = "SOURCE (" + src.label + "):\n<<<\n" + text + "\n>>>\n\nReview these " + qs.length + " questions:\n\n" + list;
    return callAny(user, signal, VERIFY_SPEC).then(function (r) {
      var data = JSON.parse(String(r.json).match(/\{[\s\S]*\}/)[0]);
      (data.reviews || []).forEach(function (v) {
        var q = qs[Number(v.index)];
        if (!q || q.vcheck) return;
        var ca = Number(v.correct_answer);
        if (v.verdict === "ok") { q.vcheck = "ok"; }
        else if (v.verdict === "fix" && ca >= 0 && ca < q.o.length && ca !== q.a) {
          q.vcheck = "fixed"; q.vnote = "Answer key corrected from " + "ABCDE"[q.a] + " to " + "ABCDE"[ca] + ". " + (v.problem || ""); q.a = ca;
        } else if (v.verdict === "ok" || (v.verdict === "fix" && ca === q.a)) { q.vcheck = "ok"; }
        else { q.vcheck = "rejected"; q.vnote = v.problem || "Flagged by the checker."; }
      });
      qs.forEach(function (q) { if (!q.vcheck) { q.vcheck = "unchecked"; } });
    });
  }

  window.OrthoLensAI = {
    CLAUDE_MODELS: CLAUDE_MODELS, GEMINI_DEFAULT: GEMINI_DEFAULT, BACKUPS: BACKUPS,
    load: load, save: save, ready: ready, config: function () { return cfg; },
    requestAccess: requestAccess, cardSource: cardSource, guessBook: guessBook,
    checkEvidence: checkEvidence, generate: generate,
    // For "ask the book" and summaries (see mcq.js): call(user, signal, {system, schema})
    // images: [{label, data(base64 jpeg)}] for image questions
    call: function (user, signal, spec, images) {
      var sp = { system: spec.system, schema: spec.schema, gschema: toGemini(spec.schema), images: images || null };
      return callAny(user, signal, sp);
    }
  };
})();
