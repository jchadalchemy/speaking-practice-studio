/* Speaking Practice Studio. See DESIGN NOTES at the top of index.html. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  function h(tag, a, kids) {
    var e = document.createElement(tag);
    if (a) for (var k in a) {
      if (a[k] == null) continue;
      if (k === "text") e.textContent = a[k];
      else if (k === "class") e.className = a[k];
      else if (k.slice(0, 2) === "on") e.addEventListener(k.slice(2), a[k]);
      else e.setAttribute(k, a[k]);
    }
    (kids || []).forEach(function (c) { if (c != null) e.append(c); });
    return e;
  }
  function fmt(s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); }
  function sgn(s) { s = Math.round(s); return (s > 0 ? "+" : s < 0 ? "−" : "±") + fmt(Math.abs(s)); }
  function band(r) { return r < 0.9 ? "x-g" : r <= 1.1 ? "x-a" : "x-r"; }
  function uid(p) { return p + "-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  var MODES = { full: "Full script", kw: "Keywords only", first: "First word per beat", blank: "Blank" };

  /* ---------- Seed script (verbatim) ---------- */
  var SEED = {
    id: "leadr-pitch-day", title: "Leadr Pitch Day (final, Dec 16 2026)", target: 180,
    paragraphs: [
      "\"You have no value to offer.\"",
      "Some of you have heard those words. The rest of you will. From a boss... from a spouse... or from your own head at three in the morning.",
      "For an extraordinary number of people, that's the worst day of their life.",
      "I know that day. From both sides of the table.",
      "For thirty-five years, I've led people. Which means I've been the one in the room delivering that news. And I've been the one sitting across from it.",
      "I heard it at home too... from the person who'd promised me forever. Twice.",
      "So I don't talk about this from a stage, looking down. I talk about it from the chair.",
      "Right now, with AI rewriting work... that chair is getting crowded. I help businesses adopt AI... so I see exactly who it's coming for.",
      "It's the fifty-two-year-old who gave them twenty-five years... and got a fifteen-minute call. \"You're no longer needed.\"",
      "It's the one so good at their job that every new opportunity goes to someone else... because nobody can picture them doing anything different.",
      "It's the new grad, back in their old bedroom. A hundred and forty applications. Rejected in seconds... by a machine. And a quiet thought that starts to sound like the truth... if they decided that fast, maybe they're right.",
      "And it follows them home. The spouse who stops seeing them. The friends who stop calling.",
      "Everyone in that chair faces the same choice.",
      "Stay down... shame, distance, a house that goes quiet, and a person who starts to believe they really don't have value.",
      "Or stand up... stop waiting for permission, build something new from what was always there... and find out the worst day was the start of something... maybe even the start of their best days ever.",
      "What decides it? It isn't luck, and it isn't the market. It's a choice... and it's a lot easier to make with someone beside you.",
      "I've watched people walk out of that chair and into new careers, new businesses... and lives they like better than the one they lost.",
      "That's my work now. Being that someone... for them, and for the people around them, at work and at home.",
      "Give me a stage, a page, or a microphone... and I'll still be talking from the chair... to someone who's been told they have no value.",
      "By the time I'm done, they'll know they don't just have value... they have value no one else in the world can offer.",
      "And they'll get up out of that chair.",
      "I'm Jay Cappis."
    ],
    beats: [
      { name: "Hook", start: 0, target: 21 },
      { name: "Both sides of the table", start: 3, target: 28 },
      { name: "The crowded chair", start: 7, target: 49 },
      { name: "The choice", start: 12, target: 38 },
      { name: "The close", start: 16, target: 44 }
    ]
  };

  /* ---------- Text ---------- */
  var STOPW = "a an the and or but so of to in on at by for from with as is are was were be been being it its it's this that these those i i'm i've i'll me my you your you're we our they they'll they're them their he she his her who who's who'd what which there here do does did just than then too very can will would could should have has had if into out up about all also".split(" ");
  var STOP = new Set(STOPW), STOPSUB = new Set(STOPW.map(function (w) { return w.replace(/'/g, ""); }));
  var ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" ");
  var TENS = "  twenty thirty forty fifty sixty seventy eighty ninety".split(" ");
  function nw(n) {
    if (n < 20) return [ONES[n]];
    if (n < 100) return [TENS[Math.floor(n / 10)]].concat(n % 10 ? [ONES[n % 10]] : []);
    if (n < 1000) return (n < 200 ? [] : [ONES[Math.floor(n / 100)]]).concat(["hundred"], n % 100 ? ["and"].concat(nw(n % 100)) : []);
    if (n < 1e6) return nw(Math.floor(n / 1000)).concat(["thousand"], n % 1000 ? nw(n % 1000) : []);
    return [String(n)];
  }
  function simple(w) { return w.toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9'\- ]/g, ""); }
  // Words Chrome reliably mishears for this speaker; mapped to the script's spelling.
  var ALIAS = { kappas: "cappis", kappa: "cappis", kappes: "cappis", capus: "cappis", cappus: "cappis", capis: "cappis", j: "jay" };
  function norm(w) {
    var out = [], tm = String(w).match(/^(\d{1,2}):(\d{2})(?:\s*[ap]\.?m\.?)?[.,!?]?$/i);
    if (tm) { out = nw(parseInt(tm[1], 10)); if (+tm[2]) out = out.concat(nw(parseInt(tm[2], 10))); return out; } // "3:00" -> three
    simple(w).replace(/'/g, "").split(/[-\s]+/).forEach(function (p) {
      if (!p) return;
      if (ALIAS[p]) { out.push(ALIAS[p]); return; }
      if (/^\d+$/.test(p)) out = out.concat(nw(parseInt(p, 10)));
      else out.push(p);
    });
    return out;
  }
  function lev(a, b) {
    var d = [], i, j;
    for (i = 0; i <= b.length; i++) d[i] = i;
    for (i = 1; i <= a.length; i++) {
      var prev = d[0]; d[0] = i;
      for (j = 1; j <= b.length; j++) { var t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = t; }
    }
    return d[b.length];
  }
  function sim(a, b) {
    if (a === b) return true;
    var m = Math.min(a.length, b.length), M = Math.max(a.length, b.length);
    if (m === 3 && M === 3) return a.slice(0, 2) === b.slice(0, 2) && lev(a, b) <= 1; // led/let
    if (m < 4 || M - m > 2) return false;
    return lev(a, b) <= (M >= 7 ? 2 : 1);
  }
  function beatOf(script, pi) { var b = 0; script.beats.forEach(function (bt, i) { if (pi >= bt.start) b = i; }); return b; }
  function build(script) {
    var toks = [], E = [], sent = 0, lastBeat = -1;
    script.paragraphs.forEach(function (text, pi) {
      var b = beatOf(script, pi);
      text.split(/\s+/).filter(Boolean).forEach(function (chunk) {
        chunk.split(/(\.\.\.|…)/).forEach(function (part) {
          if (!part) return;
          var prev = toks[toks.length - 1];
          if (part === "..." || part === "…") { if (prev && prev.para === pi) prev.pause = true; return; }
          if (!/[a-z0-9]/i.test(part)) { if (prev && prev.para === pi) prev.w += part; return; }
          var t = { i: toks.length, w: part, para: pi, beat: b, subs: norm(part), sw: STOP.has(simple(part)), pause: false, sent: sent, s0: E.length, f: b !== lastBeat };
          lastBeat = b;
          t.subs.forEach(function (s) { E.push({ s: s, t: t.i }); });
          toks.push(t);
          if (/[.?!]["'”]?$/.test(part)) sent++;
        });
      });
      if (toks.length && toks[toks.length - 1].sent === sent) sent++;
    });
    return { toks: toks, E: E };
  }
  function wordCount(text) { return text.replace(/\.\.\.|…/g, " ").split(/\s+/).filter(function (w) { return /[a-z0-9]/i.test(w); }).length; }

  /* ---------- Store ---------- */
  var Store = { mode: "local", scripts: [], takes: [], audio: {} };
  function note(msg) { $("store-note").textContent = msg || ""; }
  function errMsg(e) {
    var c = e && e.code;
    return c === "not_viewer" ? "You can look at this page but not save to it." :
      c === "sign_in" ? "Sign in to Hark to save." :
      c === "rate_limited" ? "Too many saves in the last minute; try again in a moment." :
      c === "daily_limit" ? "This page has reached its limit for today." :
      c === "timeout" ? "Saving timed out; try again." : "Saving failed; try again.";
  }
  function lsGet(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } }
  function lsSave() {
    if (Store.mode !== "local") return;
    try { localStorage.setItem("sps-scripts", JSON.stringify(Store.scripts)); localStorage.setItem("sps-takes", JSON.stringify(Store.takes)); }
    catch (e) { note("This browser could not store more takes. Delete some old ones in History."); }
  }
  function applyData(d) { if (d && d.scripts) { Store.scripts = d.scripts; Store.takes = d.takes || []; ensureSeed(); } }
  function ensureSeed() { if (!Store.scripts.some(function (s) { return s.id === SEED.id; })) Store.scripts.unshift(clone(SEED)); }
  async function storeInit() {
    var app = window.Hark && window.Hark.app;
    if (app) {
      try {
        var r = await app.load();
        if (r.outcome === "saved" && r.data && r.data.isOwner) {
          Store.mode = "app"; applyData(r.data);
          if (!r.data.scripts.some(function (s) { return s.id === SEED.id; })) persist("save_script", { id: SEED.id, data: scriptData(SEED) });
        }
      } catch (e) { note(errMsg(e)); }
    }
    if (Store.mode === "local") {
      Store.scripts = lsGet("sps-scripts") || []; Store.takes = lsGet("sps-takes") || [];
      note(app ? "Only the page's owner saves to the studio; your takes stay in this browser." : "Takes are saved in this browser. Open this page in Hark to keep them with the page.");
    } else note("Scripts and takes are saved with this page. Recorded audio plays back this session only.");
    ensureSeed();
  }
  function scriptData(s) { return { title: s.title, target: s.target, paragraphs: s.paragraphs, beats: s.beats }; }
  async function persist(action, input) {
    if (Store.mode !== "app") { lsSave(); return true; }
    try {
      var r = await window.Hark.app.run(action, input);
      if (r.outcome === "refused") { note(r.refusal); return false; }
      if (r.outcome === "saved") applyData(r.data);
      return true;
    } catch (e) {
      note(errMsg(e));
      try { var l = await window.Hark.app.load(); if (l.outcome === "saved") applyData(l.data); } catch (x) { /* keep what we have */ }
      return false;
    }
  }
  function getScript(id) { return Store.scripts.find(function (s) { return s.id === id; }) || Store.scripts[0]; }

  /* ---------- Tabs ---------- */
  var tab = "rehearse";
  function show(name) {
    tab = name;
    document.querySelectorAll(".x-tab").forEach(function (b) { b.setAttribute("aria-selected", b.dataset.tab === name ? "true" : "false"); });
    ["rehearse", "report", "history", "library", "roadmap"].forEach(function (n) { $(n).hidden = n !== name; });
    if (name === "history") renderHistory();
    if (name === "library") renderLibrary();
    window.scrollTo(0, 0);
  }
  document.querySelectorAll(".x-tab").forEach(function (b) { b.addEventListener("click", function () { show(b.dataset.tab); b.blur(); }); });

  /* ---------- Banner ---------- */
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  function banner(why) { $("banner").hidden = false; $("banner-why").textContent = why || ""; }
  function checkMic() {
    if (!SR) return banner("This browser has no speech recognition here.");
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) return banner("The microphone is not available in this view.");
    if (document.featurePolicy && document.featurePolicy.allowsFeature && !document.featurePolicy.allowsFeature("microphone")) return banner("This embedded preview does not allow the microphone.");
    if (navigator.permissions && navigator.permissions.query) navigator.permissions.query({ name: "microphone" }).then(function (p) { if (p.state === "denied") banner("Microphone permission is blocked for this view."); }).catch(function () {});
  }

  /* ---------- Rehearse ---------- */
  var cfg = lsGet("sps-cfg") || {};
  var R = { scriptId: cfg.scriptId || SEED.id, mode: cfg.mode || "full", fs: cfg.fs || 40 };
  // Speech engine settings (kept in this browser only; the passphrase never goes in the repo).
  var ENG = Object.assign({ engine: "scribe", tokenUrl: "https://sps-token.jay-cappis.workers.dev/", pass: "" }, lsGet("sps-engine") || {});
  function saveEng() { try { localStorage.setItem("sps-engine", JSON.stringify(ENG)); } catch (e) { /* ignore */ } engChip(); }
  function engChip() { var c = $("eng-chip"); if (c) c.textContent = ENG.engine === "scribe" ? "Engine: ElevenLabs live" : "Engine: Chrome"; }
  function saveCfg() { try { localStorage.setItem("sps-cfg", JSON.stringify({ scriptId: R.scriptId, mode: R.mode, fs: R.fs })); } catch (e) { /* ignore */ } }
  var L = null; // live take state
  var P = null; // prompter build for the selected script

  function fillScriptSelect() {
    var sel = $("script-sel"); sel.innerHTML = "";
    Store.scripts.forEach(function (s) { sel.append(h("option", { value: s.id, text: s.title })); });
    if (!Store.scripts.some(function (s) { return s.id === R.scriptId; })) R.scriptId = Store.scripts[0].id;
    sel.value = R.scriptId;
  }
  function renderPrompter() {
    var S = getScript(R.scriptId), pr = $("prompter");
    P = build(S); P.S = S; P.beatEls = [];
    pr.innerHTML = ""; pr.className = "x-prompter x-mode-" + R.mode;
    var ti = 0;
    S.paragraphs.forEach(function (text, pi) {
      S.beats.forEach(function (b, bi) { if (b.start === pi) { var e = h("p", { class: "x-bn", text: b.name }); P.beatEls[bi] = e; pr.append(e); } });
      var p = h("p");
      while (ti < P.toks.length && P.toks[ti].para === pi) {
        var t = P.toks[ti];
        t.el = h("span", { class: "x-w" + (t.sw ? " sw" : "") + (t.f ? " f" : ""), text: t.w });
        p.append(t.el, " ");
        if (t.pause) p.append(h("span", { class: "x-pz", "aria-label": "pause", text: "⋯" }), " ");
        ti++;
      }
      pr.append(p);
    });
    var strip = $("strip"); strip.innerHTML = "";
    S.beats.forEach(function (b) { var s = h("span", null, [h("i")]); s.style.flex = String(Math.max(1, b.target)); strip.append(s); });
    $("stage").style.setProperty("--x-fs", R.fs + "px");
    $("blankname").hidden = R.mode !== "blank";
    setClocks(0, 0, 0);
    pr.scrollTop = 0;
    if (P.toks[0]) { P.toks[0].el.classList.add("c"); }
  }
  function setClock(id, s, target) {
    var c = $(id); c.firstChild.nodeValue = fmt(s) + " "; c.lastChild.textContent = "/ " + fmt(target);
    c.classList.remove("x-g", "x-a", "x-r"); if (s > 0) c.classList.add(band(s / Math.max(1, target)));
  }
  function setClocks(total, beat, bs) {
    var S = P.S, b = S.beats[beat] || S.beats[0];
    setClock("clk-total", total, S.target);
    setClock("clk-beat", bs, b.target);
    $("beat-name").textContent = (beat + 1) + " of " + S.beats.length + " · " + b.name;
    $("blankname").textContent = b.name;
  }

  /* ---------- Follow / alignment (v1.1) ----------
     Why: v1 jumped forward on ANY single content word up to 25 slots ahead and marked
     everything in between as skipped. One misheard or repeated word ("chair", "value")
     struck out whole sections and moved the beat clock. v1.1 rules:
       - local match (next 3-4 slots) commits immediately;
       - a farther jump (forward or back, up to 80 slots) is only a CANDIDATE until the
         next heard word(s) also match in sequence (1 confirmation, 2 if > 30 ahead);
       - an unconfirmed candidate is dropped and treated as an added word;
       - a confirmed backward jump is a restart: it un-strikes words after it.
     alignStep() is pure on {p, pend}, so live follow, interim preview and re-scoring of
     saved takes all share it. */
  function alignStep(st, w, E) {
    var sw = STOPSUB.has(w), j, lim;
    if (st.pend.length) {
      var last = st.pend[st.pend.length - 1].j;
      for (j = last + 1; j < Math.min(E.length, last + 4); j++) if (sim(E[j].s, w)) {
        st.pend.push({ j: j });
        if (st.pend.length >= (st.far ? 3 : 2)) { var c = st.pend; st.pend = []; return { commit: c, back: st.back }; }
        return { hold: true };
      }
      var dropped = st.pend; st.pend = [];
      var r2 = alignStep(st, w, E); r2.dropped = dropped; return r2;
    }
    lim = Math.min(E.length, st.p + (sw ? 3 : 4));
    for (j = st.p; j < lim; j++) if (sim(E[j].s, w)) return { commit: [{ j: j }], back: false };
    if (sw || w.length < 3) return { add: true };
    for (j = lim; j < Math.min(E.length, st.p + 80); j++) if (sim(E[j].s, w)) { st.pend = [{ j: j }]; st.back = false; st.far = j - st.p > 30; return { hold: true }; }
    for (j = st.p - 1; j >= Math.max(0, st.p - 80); j--) if (sim(E[j].s, w)) { st.pend = [{ j: j }]; st.back = true; st.far = false; return { hold: true }; }
    return { add: true };
  }
  function newLive(S, toks, E) {
    return { S: S, toks: toks, E: E, p: 0, pend: [], pendRefs: [], back: false, far: false, m: new Uint8Array(E.length), mt: [], spoken: [], enter: [0], restarts: 0 };
  }
  function insAt(live) { return live.p < live.E.length ? live.E[live.p].t : live.toks.length; }
  function heard(raw, t, live) {
    live = live || L;
    if (live.lastT != null && t < live.lastT) t = live.lastT; live.lastT = t; // Chrome revisions can reorder word times
    var subs = norm(raw), entry = [raw, Math.round(t), -1, insAt(live)];
    live.spoken.push(entry);
    subs.forEach(function (w) {
      var r = alignStep(live, w, live.E);
      if (r.dropped) live.pendRefs = [];
      if (r.hold) { live.pendRefs.push(entry); return; }
      if (r.add) return;
      var refs = live.pendRefs.concat([entry]); live.pendRefs = [];
      r.commit.forEach(function (c, i) {
        if (i === 0 && r.back) {
          live.restarts++;
          for (var k = c.j; k < live.E.length; k++) if (live.m[k] === 2) live.m[k] = 0;
          var nb = live.toks[live.E[c.j].t].beat;
          for (var q = nb + 1; q < live.enter.length; q++) live.enter[q] = null;
        } else {
          for (var j = live.p; j < c.j; j++) if (live.m[j] !== 1) live.m[j] = 2;
        }
        live.m[c.j] = 1; if (live.mt[c.j] == null) live.mt[c.j] = t;
        live.p = c.j + 1;
        var ti = live.E[c.j].t, ref = refs[Math.min(i, refs.length - 1)];
        if (ref && ref[2] < 0) { ref[2] = ti; ref[3] = -1; }
        var b = live.toks[ti].beat; if (live.enter[b] == null) live.enter[b] = t;
      });
    });
  }
  function tentative(items) {
    var st = { p: L.p, pend: L.pend.slice(), back: L.back, far: L.far }, set = {};
    items.forEach(function (it) { norm(it[0]).forEach(function (w) {
      var r = alignStep(st, w, L.E);
      if (r.commit) r.commit.forEach(function (c) { set[L.E[c.j].t] = 1; st.p = c.j + 1; });
    }); });
    return { p: st.p, set: set };
  }
  function tokState(t, m) {
    var n = 0, k = 0;
    for (var j = t.s0; j < t.s0 + t.subs.length; j++) { if (m[j] === 1) n++; else if (m[j] === 2) k++; }
    return n > 0 && n * 2 >= t.subs.length ? 1 : (k > 0 || n > 0) ? 2 : 0;
  }
  function curBeat() { if (!L.p) return 0; var b = L.toks[L.E[L.p - 1].t].beat; if (L.enter[b] == null) L.enter[b] = performance.now() - L.t0; return b; }
  // Real-time lead (ElevenLabs engine): transcripts arrive about once a second, so between
  // updates the cursor walks ahead at your recent pace while the mic hears voice (max 3 words),
  // then snaps to the transcript when it lands.
  function leadWords() {
    if (!L || L.engine !== "scribe" || !L.lastUpd) return 0;
    var now = performance.now() - L.t0;
    if (now - (L.lastVoice || 0) > 350) return 0;
    var sp = L.spoken, n = Math.min(12, sp.length); if (n < 4) return 0;
    var span = (sp[sp.length - 1][1] - sp[sp.length - n][1]) / 1000; if (span <= 0) return 0;
    return Math.max(0, Math.min(3, Math.floor((now - L.lastUpd) / 1000 * (n - 1) / span)));
  }
  function paint() {
    var tv = tentative(L.interim), lp = tv.p + leadWords(), cur = lp < L.E.length ? L.E[lp].t : (tv.p < L.E.length ? L.E[L.E.length - 1].t : -1);
    L.toks.forEach(function (t) {
      var st = tokState(t, L.m), c = "x-w" + (t.sw ? " sw" : "") + (t.f ? " f" : "");
      if (st === 1) c += " s"; else if (tv.set[t.i]) c += " t"; else if (st === 2) c += " k";
      if (t.i === cur) c += " c";
      if (t.el.className !== c) t.el.className = c;
    });
    if (cur !== L.lastCur) { L.lastCur = cur; center(cur); }
    var last = L.spoken.slice(-10).map(function (s) { return s[0]; }).concat(L.interim.map(function (i) { return i[0]; }));
    $("heard").textContent = last.length ? "Heard: " + last.slice(-16).join(" ") : "Listening…";
  }
  function center(ti) {
    var pr = $("prompter"), t = L ? L.toks[ti] : P.toks[ti];
    if (!t) return;
    var target = t.el.offsetParent ? t.el : P.beatEls[t.beat];
    if (!target) return;
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var top = target.offsetTop - pr.clientHeight / 2 + target.offsetHeight / 2;
    if (P.lastTop != null && Math.abs(P.lastTop - top) < 4) return; // same line: don't restart the scroll
    P.lastTop = top;
    pr.scrollTo({ top: top, behavior: reduce ? "auto" : "smooth" });
  }
  function tick() {
    if (!L) return;
    var now = performance.now() - L.t0, cb = curBeat(), S = L.S;
    if (L.engine === "scribe" && L.running) paint();
    // Auto-end: last script word heard and 4 s of quiet since the last word.
    var lastW = L.spoken.length ? L.spoken[L.spoken.length - 1][1] : 0;
    if (L.p >= L.E.length - 2 && L.spoken.length && now - lastW > 4000 && !L.interim.length) { stop(); return; }
    var bs = (now - L.enter[cb]) / 1000;
    setClocks(now / 1000, cb, bs);
    var segs = $("strip").children;
    S.beats.forEach(function (b, i) {
      var a = 0;
      if (i < cb && L.enter[i] != null) { var nx = L.enter.findIndex(function (v, k) { return k > i && v != null; }); a = ((nx >= 0 ? L.enter[nx] : now) - L.enter[i]) / 1000; }
      else if (i === cb) a = bs;
      var bar = segs[i] && segs[i].firstChild; if (!bar) return;
      bar.style.width = Math.min(100, (a / Math.max(1, b.target)) * 100) + "%";
      bar.className = a > 0 ? band(a / Math.max(1, b.target)) : "";
    });
  }
  function setStartBtn(running) { $("start").textContent = running ? "Stop (Esc)" : "Start"; }

  async function start() {
    if (L && (L.running || L.counting)) return;
    if ((!SR && ENG.engine !== "scribe") || !navigator.mediaDevices || !window.MediaRecorder) { banner("Speech recognition or the microphone is unavailable here."); return; }
    var stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch (e) { banner(e && e.name === "NotAllowedError" ? "Microphone permission was blocked." : "No microphone could be opened."); return; }
    renderPrompter();
    var S = P.S;
    L = Object.assign(newLive(S, P.toks, P.E), { interim: [], seen: {}, done: {}, sess: 0, counting: true, running: false, stream: stream, chunks: [], mode: R.mode, lastCur: 0, engine: ENG.engine });
    setStartBtn(true);
    var cd = $("countdown"), n = 3; cd.hidden = false; cd.textContent = "3";
    L.cdTimer = setInterval(function () {
      n--;
      if (n > 0) { cd.textContent = String(n); return; }
      clearInterval(L.cdTimer); cd.hidden = true; begin();
    }, 800);
  }
  function begin() {
    L.counting = false; L.running = true; L.t0 = performance.now();
    try { L.rec = new MediaRecorder(L.stream); L.rec.ondataavailable = function (e) { if (e.data && e.data.size) L.chunks.push(e.data); }; L.rec.start(1000); } catch (e) { L.rec = null; }
    if (L.engine === "scribe") startScribe(L); else listen();
    L.timer = setInterval(tick, 200);
    paint();
  }
  function listen() {
    var live = L, sr = new SR();
    sr.continuous = true; sr.interimResults = true; sr.lang = "en-US";
    var sess = ++live.sess;
    sr.onresult = function (ev) {
      if (live.closed) return;
      var now = performance.now() - live.t0, interim = [];
      for (var i = 0; i < ev.results.length; i++) {
        var r = ev.results[i], key = sess + ":" + i, words = r[0].transcript.trim().split(/\s+/).filter(Boolean);
        var seen = live.seen[key] || (live.seen[key] = []);
        for (var k = 0; k < words.length; k++) if (seen[k] == null) seen[k] = now;
        if (r.isFinal) { if (!live.done[key]) { live.done[key] = 1; words.forEach(function (w, k) { heard(w, seen[k] != null ? seen[k] : now, live); }); } }
        else words.forEach(function (w, k) { interim.push([w, seen[k]]); });
      }
      live.interim = interim; paint();
    };
    sr.onerror = function (e) {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") { live.fatal = true; banner("Speech recognition was blocked in this view."); }
    };
    sr.onend = function () {
      if (live.running && !live.fatal) { try { listen(); } catch (x) { /* give up quietly */ } }
      else if (live.onEnd) live.onEnd();
    };
    live.sr = sr;
    try { sr.start(); } catch (e) { live.fatal = true; banner("Speech recognition could not start here."); }
  }

  /* ---------- Engine: ElevenLabs Scribe realtime ----------
     Flow: POST tokenUrl (Cloudflare Worker, header x-studio-pass) -> single-use token ->
     WebSocket to Scribe with 16 kHz PCM chunks every ~128 ms. partial_transcript drives the
     live preview; committed_transcript feeds heard() like Chrome's final results. VAD commits
     on short pauses, so words land within a fraction of a second. */
  function b64pcm(f32) {
    var buf = new Int16Array(f32.length);
    for (var i = 0; i < f32.length; i++) { var v = Math.max(-1, Math.min(1, f32[i])); buf[i] = v < 0 ? v * 0x8000 : v * 0x7fff; }
    var bytes = new Uint8Array(buf.buffer), bin = "";
    for (var j = 0; j < bytes.length; j += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(j, j + 0x8000));
    return btoa(bin);
  }
  async function startScribe(live) {
    $("heard").textContent = "Connecting to ElevenLabs…";
    var tok;
    try {
      if (!ENG.tokenUrl) throw new Error("Set the token service URL in Library > Speech engine.");
      var r = await fetch(ENG.tokenUrl, { method: "POST", headers: { "x-studio-pass": ENG.pass || "" } });
      if (r.status === 401) throw new Error("Wrong passphrase (Library > Speech engine).");
      if (!r.ok) throw new Error("Token service answered " + r.status + ".");
      tok = (await r.json()).token; if (!tok) throw new Error("No token came back.");
    } catch (e) {
      banner("ElevenLabs couldn't start: " + e.message + " Using Chrome for this take.");
      live.engine = "chrome"; if (SR) listen(); return;
    }
    var qs = "model_id=scribe_v2_realtime&audio_format=pcm_16000&commit_strategy=vad&vad_silence_threshold_secs=0.5&language_code=en&include_timestamps=true&token=" + encodeURIComponent(tok);
    var ws = new WebSocket("wss://api.elevenlabs.io/v1/speech-to-text/realtime?" + qs);
    live.ws = ws; live.seg = 0; live.segSeen = []; live.tsWords = [];
    ws.onmessage = function (ev) {
      if (live.closed) return;
      var msg; try { msg = JSON.parse(ev.data); } catch (e) { return; }
      var now = performance.now() - live.t0, type = msg.message_type;
      if (type === "committed_transcript_with_timestamps") {
        (msg.words || []).forEach(function (w) { if (w.type === "word" && w.text) live.tsWords.push([w.text, (live.audioT0 || 0) + w.start * 1000]); });
        return;
      }
      if (type === "partial_transcript" || type === "committed_transcript") live.lastUpd = now;
      if (type === "partial_transcript" || type === "committed_transcript") {
        var words = String(msg.text || "").trim().split(/\s+/).filter(Boolean), seen = live.segSeen;
        for (var k = 0; k < words.length; k++) if (seen[k] == null) seen[k] = now;
        if (type === "committed_transcript") {
          words.forEach(function (w, i) { heard(w, seen[i] != null ? seen[i] : now, live); });
          live.segSeen = []; live.seg++; live.interim = [];
          if (live.stopping && live.onEnd) { clearTimeout(live.endT); live.endT = setTimeout(live.onEnd, 700); }
        } else live.interim = words.map(function (w, i) { return [w, seen[i]]; });
        paint();
      } else if (/error|quota|limit|auth/i.test(type || "")) {
        banner("ElevenLabs: " + (msg.error || msg.message || type));
      }
    };
    ws.onclose = function () { if (live.stopping && live.onEnd) live.onEnd(); };
    ws.onopen = function () {
      try {
        var ctx = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 16000 });
        var src = ctx.createMediaStreamSource(live.stream), proc = ctx.createScriptProcessor(2048, 1, 1);
        proc.onaudioprocess = function (e) {
          if (ws.readyState !== 1 || live.stopping) return;
          var d = e.inputBuffer.getChannelData(0), sum = 0, nowA = performance.now() - live.t0;
          for (var q = 0; q < d.length; q += 4) sum += d[q] * d[q];
          if (Math.sqrt(sum / (d.length / 4)) > 0.015) live.lastVoice = nowA;
          if (live.audioT0 == null) live.audioT0 = nowA - d.length / 16;
          ws.send(JSON.stringify({ message_type: "input_audio_chunk", audio_base_64: b64pcm(e.inputBuffer.getChannelData(0)), sample_rate: 16000 }));
        };
        src.connect(proc); proc.connect(ctx.destination);
        live.actx = ctx; live.proc = proc;
        $("heard").textContent = "Listening (ElevenLabs live)…";
      } catch (e) { banner("Audio capture for ElevenLabs failed: " + e.message); }
    };
  }
  function stopScribe(live) {
    live.stopping = true;
    $("heard").textContent = "Finishing transcript…";
    try { if (live.ws && live.ws.readyState === 1) live.ws.send(JSON.stringify({ message_type: "input_audio_chunk", audio_base_64: "", commit: true, sample_rate: 16000 })); } catch (e) { /* ignore */ }
    setTimeout(function () { try { live.ws && live.ws.close(); } catch (e) { /* ignore */ } try { live.proc && live.proc.disconnect(); live.actx && live.actx.close(); } catch (e) { /* ignore */ } }, 3000);
  }
  function stop() {
    if (!L) return;
    if (L.counting) { clearInterval(L.cdTimer); $("countdown").hidden = true; L.stream.getTracks().forEach(function (t) { t.stop(); }); L = null; setStartBtn(false); renderPrompter(); return; }
    if (!L.running) return;
    var live = L, endT = performance.now() - live.t0, finished = false;
    live.running = false; clearInterval(live.timer); setStartBtn(false);
    function fin() {
      if (finished) return; finished = true; live.closed = true;
      live.interim.forEach(function (it) { heard(it[0], it[1] != null ? it[1] : endT, live); }); live.interim = [];
      finalize(live, endT);
    }
    live.onEnd = fin;
    if (live.engine === "scribe") stopScribe(live); else { try { live.sr.stop(); } catch (e) { /* already stopped */ } }
    // Chrome can take several seconds to finalize the last phrase after stop(); wait for its
    // onend (up to 8 s) so the closing lines aren't lost.
    $("heard").textContent = "Finishing transcript…";
    setTimeout(fin, 8000);
    if (live.rec && live.rec.state !== "inactive") {
      live.rec.onstop = function () {
        var url = URL.createObjectURL(new Blob(live.chunks, { type: live.rec.mimeType || "audio/webm" }));
        live.audioUrl = url; if (live.takeId) { Store.audio[live.takeId] = url; var a = $("rp-audio"); if (a && a.dataset.take === live.takeId) a.src = url; }
      };
      live.rec.stop();
    }
    live.stream.getTracks().forEach(function (t) { t.stop(); });
  }
  function nudge(key) {
    if (!L || !L.running) return;
    var cur = L.p < L.E.length ? L.E[L.p].t : L.toks.length - 1, t = cur, toks = L.toks;
    if (key === "ArrowRight") t = Math.min(toks.length - 1, cur + 1);
    else if (key === "ArrowLeft") t = Math.max(0, cur - 1);
    else if (key === "ArrowDown") { var pa = toks[cur].para; t = toks.findIndex(function (x) { return x.para > pa; }); if (t < 0) t = toks.length - 1; }
    else if (key === "ArrowUp") { var pb = toks[cur].para, first = toks.findIndex(function (x) { return x.para === pb; }); t = first < cur ? first : Math.max(0, toks.findIndex(function (x) { return x.para === toks[Math.max(0, first - 1)].para; })); }
    L.p = toks[t].s0; L.pend = []; L.pendRefs = [];
    var b = toks[t].beat; if (L.enter[b] == null) L.enter[b] = performance.now() - L.t0;
    paint();
  }

  /* ---------- Finalize a take ---------- */
  var FILL1 = { um: "um", umm: "um", uh: "uh", uhh: "uh", er: "er", erm: "er", ah: "ah", like: "like", basically: "basically", actually: "actually" };
  function countFillers(spoken) {
    var f = {}, total = 0;
    function add(k) { f[k] = (f[k] || 0) + 1; total++; }
    for (var i = 0; i < spoken.length; i++) {
      if (spoken[i][2] >= 0) continue;
      var w = simple(spoken[i][0]).replace(/'/g, ""), nx = spoken[i + 1] && spoken[i + 1][2] < 0 ? simple(spoken[i + 1][0]) : "";
      if (w === "you" && nx === "know") { add("you know"); i++; }
      else if (w === "i" && nx === "mean") { add("I mean"); i++; }
      else if (FILL1[w]) add(FILL1[w]);
    }
    return { f: f, total: total };
  }
  // score(): turns an aligned live state into report fields. Shared by finalize and rescore.
  // Trailing silence: the take ends at the last heard word (+0.8 s), not when Esc was pressed.
  var TAIL_MS = 800;
  function speechEnd(live, endT) {
    var last = live.spoken.length ? live.spoken[live.spoken.length - 1][1] : null;
    return last != null && endT - last > 2000 ? last + TAIL_MS : endT;
  }
  function score(live, pressedT) {
    var endT = speechEnd(live, pressedT);
    var toks = live.toks, S = live.S, total = endT / 1000;
    var marks = toks.map(function (t) { var s = tokState(t, live.m); return s === 1 ? "s" : s === 2 ? "k" : "-"; }).join("");
    var times = toks.map(function (t) { var best = null; for (var j = t.s0; j < t.s0 + t.subs.length; j++) if (live.m[j] === 1 && live.mt[j] != null && (best == null || live.mt[j] < best)) best = live.mt[j]; return best == null ? null : Math.round(best); });
    // Beat start = first spoken word of the beat that is followed by another spoken word of
    // the same beat, and not earlier than the previous beat's start (keeps beats in order).
    var starts = [], prev = 0;
    S.beats.forEach(function (b, bi) {
      if (bi === 0) { starts.push(0); return; }
      var m = null;
      toks.forEach(function (t, i) {
        if (t.beat !== bi || marks[i] !== "s" || times[i] == null || times[i] < prev) return;
        var n = toks[i + 1]; if (!n || n.beat !== bi || marks[i + 1] !== "s") return;
        if (m == null || times[i] < m) m = times[i];
      });
      starts.push(m); if (m != null) prev = m;
    });
    var beats = S.beats.map(function (b, bi) {
      var st = starts[bi]; if (st == null) return { name: b.name, target: b.target, actual: 0, words: 0 };
      var en = endT; for (var k = bi + 1; k < starts.length; k++) if (starts[k] != null) { en = starts[k]; break; }
      var words = live.spoken.filter(function (s) { return s[1] >= st && s[1] < en; }).length;
      return { name: b.name, target: b.target, actual: Math.round((en - st) / 100) / 10, words: words };
    });
    var pz = { honored: 0, total: 0 };
    toks.forEach(function (t, i) { if (t.pause && toks[i + 1]) { pz.total++; if (times[i] != null && times[i + 1] != null && times[i + 1] - times[i] >= 500) pz.honored++; } });
    var fl = countFillers(live.spoken), spokenN = marks.split("").filter(function (c) { return c === "s"; }).length;
    return {
      total: Math.round(total * 10) / 10, wpm: total > 0 ? Math.round(live.spoken.length / (total / 60)) : 0,
      accuracy: toks.length ? Math.round((spokenN / toks.length) * 100) : 0, fillers: fl.f, fillerTotal: fl.total,
      restarts: live.restarts, pauses: pz, beats: beats, marks: marks, times: times, spoken: live.spoken,
      pressed: Math.round(pressedT / 100) / 10, trimmed: Math.round((pressedT - endT) / 100) / 10
    };
  }
  function finalize(live, endT) {
    var S = live.S, orig = live;
    // ElevenLabs gives exact word times from the audio; re-align on those for the report.
    if (live.engine === "scribe" && live.tsWords && live.tsWords.length >= 0.7 * live.spoken.length && live.tsWords.length > 5) {
      var exact = newLive(S, live.toks, live.E); exact.engine = "scribe";
      live.tsWords.forEach(function (w) { heard(w[0], w[1], exact); });
      exact.restarts = Math.max(exact.restarts, live.restarts);
      live = exact;
    }
    var take = Object.assign({ id: uid("t"), scriptId: S.id, scriptTitle: S.title, date: new Date().toISOString(), mode: orig.mode, target: S.target, tracker: "1.1", engine: orig.engine || "chrome" },
      score(live, endT), { snap: { id: S.id, title: S.title, paragraphs: S.paragraphs, beats: S.beats } });
    orig.takeId = take.id; if (orig.audioUrl) Store.audio[take.id] = orig.audioUrl;
    L = null;
    Store.takes.unshift(take);
    renderReport(take); show("report"); renderPrompter();
    persist("save_take", { id: take.id, script_id: S.id, data: takeData(take) });
  }
  // rescore(): replays a saved take's heard words (with their times) through the current
  // tracker, so older takes get the fixed alignment without re-recording.
  function rescore(take) {
    if (!take.v1 && take.tracker !== "1.1") take.v1 = { marks: take.marks, beats: take.beats, accuracy: take.accuracy, restarts: take.restarts };
    var snap = Object.assign({ id: take.scriptId, title: take.scriptTitle }, take.snap), B = build(snap), live = newLive(snap, B.toks, B.E);
    (take.spoken || []).forEach(function (s) { heard(s[0], s[1], live); });
    Object.assign(take, score(live, (take.pressed || take.total) * 1000), { tracker: "1.1", rescored: new Date().toISOString() });
    persist("save_take", { id: take.id, script_id: take.scriptId, data: takeData(take) });
    return take;
  }
  function takeData(t) { var d = Object.assign({}, t); delete d.id; delete d.scriptId; delete d.created; return d; }

  /* ---------- Report ---------- */
  function stat(fig, label) { return h("div", { class: "stat" }, [h("span", { class: "stat__fig", text: fig }), h("span", { class: "stat__label", text: label })]); }
  function lamp(r) { return h("span", { class: "x-lamp " + band(r), "aria-hidden": "true" }); }
  function copyText(text, btn) {
    var done = function () { btn.textContent = "Copied"; setTimeout(function () { btn.textContent = "Copy my phrasing"; }, 1600); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text); done(); });
    else { fallbackCopy(text); done(); }
  }
  function fallbackCopy(text) { var t = h("textarea"); t.value = text; document.body.append(t); t.select(); try { document.execCommand("copy"); } catch (e) { /* ignore */ } t.remove(); }
  function renderReport(take) {
    var B = build(take.snap), toks = B.toks, marks = take.marks || "", body = $("rp-body");
    var d = new Date(take.date);
    $("rp-eyebrow").textContent = take.scriptTitle + " · " + d.toLocaleString() + " · " + (MODES[take.mode] || take.mode);
    var over = take.total - take.target;
    $("rp-title").textContent = fmt(take.total) + " against " + fmt(take.target) + " (" + sgn(over) + "), " + take.accuracy + "% of the words.";
    body.hidden = false; body.innerHTML = "";

    var rsb = h("button", { class: "btn", type: "button", text: take.tracker === "1.1" ? "Re-score" : "Re-score with fixed tracker" });
    rsb.addEventListener("click", function () { rescore(take); renderReport(take); });
    if (take.trimmed > 0) body.append(h("p", { class: "fineprint", text: "Timed to your last word: trimmed " + take.trimmed + " s of silence before you pressed stop." }));
    body.append(h("div", { class: "x-row" }, [rsb, h("span", { class: "fineprint", text: take.v1 ? "Re-scored with tracker 1.1. Before: " + take.v1.accuracy + "% of words, " + take.v1.restarts + " restarts." : (take.tracker === "1.1" ? "Tracker 1.1" : "Scored with tracker 1.0, which could strike out whole sections.") })]));
    body.append(h("section", { class: "stats" }, [
      stat(fmt(take.total), "Total vs " + fmt(take.target)), stat(String(take.wpm), "Words per minute"),
      stat(take.accuracy + "%", "Script words spoken"), stat(String(take.fillerTotal), "Fillers")
    ]));

    var audio = h("audio", { id: "rp-audio", controls: "", "data-take": take.id });
    if (Store.audio[take.id]) audio.src = Store.audio[take.id];
    body.append(h("div", { class: "x-row" }, [audio]),
      h("p", { class: "fineprint", text: Store.audio[take.id] ? "Audio is kept for this session only; transcript and timings are saved." : "No audio for this take: recordings play back only in the session they were made." }));

    // per-beat table
    var rows = take.beats.map(function (b) {
      var r = b.actual / Math.max(1, b.target), wpm = b.actual > 0 ? Math.round(b.words / (b.actual / 60)) : 0;
      return h("tr", null, [h("th", { scope: "row", text: b.name }), h("td", { class: "num", text: fmt(b.target) }),
        h("td", { class: "num" }, b.actual > 0 ? [lamp(r), fmt(b.actual)] : ["–"]),
        h("td", { class: b.actual > 0 ? "num" : "muted", text: b.actual > 0 ? sgn(b.actual - b.target) : "not reached" }),
        h("td", { class: "num", text: b.actual > 0 ? String(wpm) : "–" })]);
    });
    rows.push(h("tr", { class: "is-highlight" }, [h("th", { scope: "row", text: "Total" }), h("td", { class: "num", text: fmt(take.target) }),
      h("td", { class: "num" }, [lamp(take.total / Math.max(1, take.target)), fmt(take.total)]), h("td", { class: "num", text: sgn(over) }), h("td", { class: "num", text: String(take.wpm) })]));
    body.append(h("h3", { text: "Beat by beat" }), h("div", { class: "table-wrap" }, [h("table", null, [
      h("thead", null, [h("tr", null, ["Beat", "Target", "Actual", "Delta", "WPM"].map(function (c) { return h("th", { scope: "col", text: c }); }))]),
      h("tbody", null, rows)])]),
      h("p", { class: "fineprint", text: "Green is under 90% of the beat's target, amber 90 to 110%, red over 110%." }));

    // fillers, restarts, pauses
    var fr = Object.keys(take.fillers || {}).map(function (k) { return h("div", { class: "row" }, [h("dt", { text: "“" + k + "”" }), h("dd", { text: String(take.fillers[k]) })]); });
    if (!fr.length) fr.push(h("div", { class: "row" }, [h("dt", { text: "No fillers heard" }), h("dd", { text: "0" })]));
    fr.push(h("div", { class: "row" }, [h("dt", null, ["Restarts ", h("small", { text: "Jumped back to re-say a phrase" })]), h("dd", { text: String(take.restarts) })]));
    fr.push(h("div", { class: "row" }, [h("dt", null, ["Ellipsis pauses honored ", h("small", { text: "A gap of 0.5 s or more at each ⋯" })]), h("dd", { text: take.pauses.honored + " of " + take.pauses.total })]));
    fr.push(h("div", { class: "row row--total" }, [h("dt", { text: "Fillers" }), h("dd", { text: String(take.fillerTotal) })]));
    body.append(h("h3", { text: "Fillers, restarts and pauses" }), h("div", { class: "breakdown" }, [h("dl", null, fr),
      h("p", { class: "fineprint", text: "Counted: um, uh, er, ah, like, you know, basically, actually, I mean, only where they are not script words. Chrome often drops um and uh from its transcript, so those may undercount." })]));

    // comfort rewrite candidates
    var sents = {};
    toks.forEach(function (t) { (sents[t.sent] = sents[t.sent] || []).push(t); });
    var cands = [];
    Object.keys(sents).forEach(function (k) {
      var ts = sents[k], a = ts[0].i, z = ts[ts.length - 1].i, skipped = 0, said = 0;
      ts.forEach(function (t) { if (marks[t.i] === "k") skipped++; if (marks[t.i] === "s") said++; });
      var mine = take.spoken.filter(function (s) { return (s[2] >= a && s[2] <= z) || (s[2] < 0 && s[3] > a && s[3] <= z + 1); });
      var added = mine.filter(function (s) { return s[2] < 0; }).length;
      if (skipped >= 2 && added >= 2 && said >= 1) cands.push({ script: ts.map(function (t) { return t.w + (t.pause ? "…" : ""); }).join(" "), mine: mine.map(function (s) { return s[0]; }).join(" ") });
    });
    body.append(h("h3", { text: "Comfort rewrite candidates" }));
    if (!cands.length) body.append(h("p", { class: "x-empty", text: "No paraphrased sentences in this take." }));
    else {
      body.append(h("p", { class: "fineprint", text: "Sentences you said in your own words. Suggestions only: the script never changes by itself." }));
      body.append(h("div", { class: "table-wrap" }, [h("table", null, [
        h("thead", null, [h("tr", null, [h("th", { scope: "col", text: "Script line" }), h("th", { scope: "col", text: "Your phrasing" }), h("th", { scope: "col", text: "" })])]),
        h("tbody", null, cands.map(function (c) {
          var btn = h("button", { class: "btn", type: "button", text: "Copy my phrasing" });
          btn.addEventListener("click", function () { copyText(c.mine, btn); });
          return h("tr", null, [h("th", { scope: "row", text: c.script }), h("td", { text: c.mine }), h("td", null, [btn])]);
        }))])]));
    }

    // diff
    var diff = h("div", { class: "x-diff" }), ins = {};
    take.spoken.forEach(function (s) { if (s[2] < 0) (ins[s[3]] = ins[s[3]] || []).push(s[0]); });
    var ti = 0;
    take.snap.paragraphs.forEach(function (text, pi) {
      take.snap.beats.forEach(function (b) { if (b.start === pi) diff.append(h("h3", { text: b.name })); });
      var p = h("p");
      while (ti < toks.length && toks[ti].para === pi) {
        var t = toks[ti];
        if (ins[t.i]) p.append(h("ins", { title: "Added", text: ins[t.i].join(" ") }), " ");
        p.append(marks[t.i] === "s" ? t.w : h("del", { title: marks[t.i] === "k" ? "Skipped" : "Not reached", text: t.w }), " ");
        if (t.pause) p.append(h("span", { class: "x-pz", text: "⋯" }), " ");
        ti++;
      }
      if (ti === toks.length && ins[toks.length]) p.append(h("ins", { title: "Added", text: ins[toks.length].join(" ") }));
      diff.append(p);
    });
    body.append(h("h3", { text: "Script against what you said" }),
      h("p", { class: "fineprint", text: "Struck words were skipped or not reached; tinted words were added." }), diff);
  }

  /* ---------- History ---------- */
  /* Export / import: takes live in this browser on the GitHub Pages copy, so export is how a
     take gets to Skull (Hark) or another browser. */
  function histTools() {
    var box = $("hist-tools"); if (!box || box.dataset.ready) return; box.dataset.ready = "1";
    var ex = h("button", { class: "btn", type: "button", text: "Export takes (.json)" }),
      imp = h("input", { type: "file", accept: ".json,application/json", "aria-label": "Import takes" }),
      msg = h("span", { class: "fineprint" });
    ex.addEventListener("click", function () {
      var blob = new Blob([JSON.stringify({ app: "speaking-practice-studio", exported: new Date().toISOString(), takes: Store.takes, scripts: Store.scripts }, null, 1)], { type: "application/json" });
      var a = h("a", { href: URL.createObjectURL(blob), download: "sps-takes-" + new Date().toISOString().slice(0, 10) + ".json" }); document.body.append(a); a.click(); a.remove();
      msg.textContent = "Saved " + Store.takes.length + " takes.";
    });
    imp.addEventListener("change", function () {
      var f = imp.files && imp.files[0]; if (!f) return;
      f.text().then(function (txt) {
        var d = JSON.parse(txt), n = 0;
        (d.takes || []).forEach(function (t) { if (!Store.takes.some(function (x) { return x.id === t.id; })) { Store.takes.push(t); n++; } });
        Store.takes.sort(function (a, b) { return a.date < b.date ? 1 : -1; });
        lsSave(); msg.textContent = "Imported " + n + " takes."; renderHistory();
      }).catch(function () { msg.textContent = "That file couldn't be read."; });
    });
    box.append(ex, h("label", { text: "Import" }), imp, msg);
  }

  var chart = null;
  function renderHistory() {
    var tb = $("hist-rows"), takes = Store.takes;
    tb.innerHTML = "";
    $("hist-sub").textContent = takes.length ? takes.length + " take" + (takes.length > 1 ? "s" : "") : "";
    histTools();
    if (!takes.length) tb.append(h("tr", null, [h("td", { colspan: "8", class: "muted", text: "No takes yet. Record one in Rehearse." })]));
    takes.forEach(function (t) {
      var open = h("button", { class: "btn", type: "button", text: "Open" }), del = h("button", { class: "btn", type: "button", text: "Delete" });
      var rs = h("button", { class: "btn", type: "button", text: t.tracker === "1.1" ? "Re-score" : "Re-score (fixed tracker)" });
      rs.addEventListener("click", function () { rescore(t); renderHistory(); renderReport(t); show("report"); });
      open.addEventListener("click", function () { renderReport(t); show("report"); });
      del.addEventListener("click", function () {
        if (del.dataset.armed !== "1") { del.dataset.armed = "1"; del.textContent = "Sure? Delete"; setTimeout(function () { del.dataset.armed = ""; del.textContent = "Delete"; }, 3000); return; }
        Store.takes = Store.takes.filter(function (x) { return x.id !== t.id; });
        renderHistory();
        persist("delete_take", { id: t.id }).then(function () { if (tab === "history") renderHistory(); });
      });
      var r = t.total / Math.max(1, t.target);
      tb.append(h("tr", null, [
        h("th", { scope: "row" }, [new Date(t.date).toLocaleDateString(undefined, { month: "short", day: "numeric" }), h("small", { text: new Date(t.date).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) })]),
        h("td", { text: t.scriptTitle }), h("td", { text: MODES[t.mode] || t.mode }),
        h("td", { class: "num" }, [lamp(r), fmt(t.total)]), h("td", { class: "num", text: String(t.wpm) }),
        h("td", { class: "num", text: t.accuracy + "%" }), h("td", { class: "num", text: String(t.fillerTotal) }),
        h("td", null, [h("span", { class: "x-row" }, [open, rs, del])])]));
    });
    var fig = $("hist-chart-fig"); fig.hidden = takes.length < 1;
    if (!window.Chart || !takes.length) return;
    var asc = takes.slice().reverse();
    var labels = asc.map(function (t, i) { return "#" + (i + 1); });
    if (chart) chart.destroy();
    chart = new Chart($("hist-chart"), {
      type: "line",
      data: { labels: labels, datasets: [
        { label: "Total time", data: asc.map(function (t) { return t.total; }), pointRadius: 3, yAxisID: "y" },
        { label: "Accuracy", data: asc.map(function (t) { return t.accuracy; }), pointRadius: 3, yAxisID: "y1" },
        { label: "Target 3:00", data: asc.map(function () { return 180; }), borderColor: "var(--chart-reference)", borderDash: [3, 4], borderWidth: 1, pointRadius: 0, yAxisID: "y" }
      ] },
      options: {
        scales: {
          y: { ticks: { callback: function (v) { return fmt(v); } } },
          y1: { position: "right", min: 0, max: 100, grid: { display: false }, ticks: { callback: function (v) { return v + "%"; } } }
        },
        plugins: { tooltip: { callbacks: {
          title: function (items) { var t = asc[items[0].dataIndex]; return new Date(t.date).toLocaleString(); },
          label: function (ctx) { return ctx.dataset.yAxisID === "y1" ? "Accuracy " + ctx.raw + "%" : ctx.dataset.label + " " + fmt(ctx.raw); } } } }
      }
    });
  }

  /* ---------- Library ---------- */
  var Lib = { id: null, draft: null, dirty: false, msg: "" };
  function parseSecs(v) { v = String(v).trim(); var m = v.match(/^(\d+):(\d{1,2})$/); return m ? +m[1] * 60 + +m[2] : Math.round(parseFloat(v) || 0); }
  function beatWords(s) {
    return s.beats.map(function (b, i) { var end = s.beats[i + 1] ? s.beats[i + 1].start : s.paragraphs.length, n = 0; for (var p = b.start; p < end; p++) n += wordCount(s.paragraphs[p]); return n; });
  }
  function distribute(s) {
    var w = beatWords(s), W = w.reduce(function (a, b) { return a + b; }, 0) || 1, sum = 0;
    s.beats.forEach(function (b, i) { b.target = Math.round((s.target * w[i]) / W); sum += b.target; });
    var big = w.indexOf(Math.max.apply(null, w)); if (s.beats[big]) s.beats[big].target += s.target - sum;
  }
  function autoBeats(paras, target) {
    var n = Math.min(5, paras.length), wc = paras.map(wordCount), W = wc.reduce(function (a, b) { return a + b; }, 0) || 1, beats = [{ name: "Beat 1", start: 0, target: 0 }], acc = 0;
    for (var p = 0; p < paras.length && beats.length < n; p++) {
      if (p > 0 && acc >= (beats.length * W) / n) beats.push({ name: "Beat " + (beats.length + 1), start: p, target: 0 });
      acc += wc[p];
    }
    var s = { paragraphs: paras, beats: beats, target: target }; distribute(s); return beats;
  }
  function input(attrs, onchange) { var e = h("input", Object.assign({ class: "x-in" }, attrs)); e.addEventListener("input", onchange); return e; }
  function libSelect(id) { var s = getScript(id); Lib.id = s.id; Lib.draft = clone(s); Lib.dirty = false; Lib.msg = ""; }
  function renderLibrary() {
    var body = $("lib-body"); body.innerHTML = "";
    // Speech engine settings
    var engSel = h("select", { class: "x-in", "aria-label": "Speech engine" }, [h("option", { value: "chrome", text: "Chrome (free, can lag)" }), h("option", { value: "scribe", text: "ElevenLabs live (fast, about $0.22 per hour)" })]);
    engSel.value = ENG.engine;
    var urlIn = h("input", { class: "x-in", value: ENG.tokenUrl, placeholder: "https://sps-token.<you>.workers.dev", style: "width:26em", "aria-label": "Token service URL" });
    var passIn = h("input", { class: "x-in", type: "password", value: ENG.pass, placeholder: "Passphrase", style: "width:14em", "aria-label": "Passphrase" });
    var engMsg = h("span", { class: "fineprint" }), engSave = h("button", { class: "btn x-go", type: "button", text: "Save engine" }), engTest = h("button", { class: "btn", type: "button", text: "Test" });
    engSave.addEventListener("click", function () { ENG.engine = engSel.value; ENG.tokenUrl = urlIn.value.trim(); ENG.pass = passIn.value; saveEng(); engMsg.textContent = "Saved in this browser."; });
    engTest.addEventListener("click", async function () {
      engMsg.textContent = "Testing…";
      try { var r = await fetch(urlIn.value.trim(), { method: "POST", headers: { "x-studio-pass": passIn.value } }); var j = r.ok ? await r.json() : null; engMsg.textContent = j && j.token ? "Works: ElevenLabs token received." : "Token service answered " + r.status + "."; }
      catch (e) { engMsg.textContent = "Couldn't reach the token service."; }
    });
    body.append(h("h3", { text: "Speech engine" }),
      h("div", { class: "x-row" }, [engSel, urlIn, passIn, engSave, engTest, engMsg]),
      h("p", { class: "fineprint", text: "ElevenLabs live sends audio to ElevenLabs for transcription during a take. The URL and passphrase stay in this browser." }));
    if (!Lib.draft || !Store.scripts.some(function (s) { return s.id === Lib.id; })) libSelect(R.scriptId);
    var D = Lib.draft;
    // list
    body.append(h("div", { class: "table-wrap" }, [h("table", null, [
      h("thead", null, [h("tr", null, ["Script", "Target", "Beats", "Words", ""].map(function (c) { return h("th", { scope: "col", text: c }); }))]),
      h("tbody", null, Store.scripts.map(function (s) {
        var ed = h("button", { class: "btn" + (s.id === Lib.id ? " x-on" : ""), type: "button", text: s.id === Lib.id ? "Editing" : "Edit" }),
          go = h("button", { class: "btn", type: "button", text: "Rehearse" });
        ed.addEventListener("click", function () { libSelect(s.id); renderLibrary(); });
        go.addEventListener("click", function () { R.scriptId = s.id; saveCfg(); fillScriptSelect(); renderPrompter(); show("rehearse"); });
        return h("tr", { class: s.id === Lib.id ? "is-highlight" : null }, [h("th", { scope: "row", text: s.title }), h("td", { class: "num", text: fmt(s.target) }),
          h("td", { text: String(s.beats.length) }), h("td", { text: String(s.paragraphs.reduce(function (a, p) { return a + wordCount(p); }, 0)) }),
          h("td", null, [h("span", { class: "x-row" }, [ed, go])])]);
      }))])]));

    // editor
    function dirty() { Lib.dirty = true; sumLine(); saveBtn.disabled = false; }
    var saveBtn = h("button", { class: "btn x-go", type: "button", text: "Save changes" }); saveBtn.disabled = !Lib.dirty;
    saveBtn.addEventListener("click", async function () {
      var sum = D.beats.reduce(function (a, b) { return a + b.target; }, 0);
      var i = Store.scripts.findIndex(function (s) { return s.id === D.id; });
      Store.scripts[i] = clone(D); Lib.dirty = false; saveBtn.disabled = true;
      Lib.msg = sum === D.target ? "Saved." : "Saved. Beat targets add to " + fmt(sum) + ", not " + fmt(D.target) + ".";
      await persist("save_script", { id: D.id, data: scriptData(D) });
      fillScriptSelect(); if (R.scriptId === D.id && !L) renderPrompter(); renderLibrary();
    });
    var delBtn = h("button", { class: "btn", type: "button", text: "Delete script" });
    delBtn.addEventListener("click", async function () {
      if (delBtn.dataset.armed !== "1") { delBtn.dataset.armed = "1"; delBtn.textContent = "Sure? Delete"; return; }
      Store.scripts = Store.scripts.filter(function (s) { return s.id !== D.id; }); ensureSeed(); Lib.draft = null;
      await persist("delete_script", { id: D.id }); fillScriptSelect(); if (!L) renderPrompter(); renderLibrary();
    });
    var sumEl = h("p", { class: "fineprint" });
    function sumLine() {
      var sum = D.beats.reduce(function (a, b) { return a + (b.target || 0); }, 0);
      sumEl.textContent = "";
      sumEl.append(h("span", { class: "chip" + (sum === D.target ? "" : " chip--solid"), text: sum === D.target ? "Sum matches" : "Off by " + sgn(sum - D.target) }), " Beat targets add to " + fmt(sum) + " of " + fmt(D.target) + ".");
    }
    var bw = beatWords(D);
    var beatRows = D.beats.map(function (b, i) {
      var end = D.beats[i + 1] ? D.beats[i + 1].start : D.paragraphs.length;
      return h("tr", null, [
        h("th", { scope: "row" }, [input({ value: b.name, "aria-label": "Beat " + (i + 1) + " name" }, function () { b.name = this.value; dirty(); })]),
        h("td", null, [input({ type: "number", min: "0", value: String(b.target), style: "width:6em", "aria-label": "Target seconds" }, function () { b.target = Math.max(0, parseInt(this.value, 10) || 0); dirty(); })]),
        h("td", { class: "num", text: String(bw[i]) }), h("td", { class: "muted", text: "¶ " + (b.start + 1) + (end - 1 > b.start ? "–" + end : "") })]);
    });
    var distBtn = h("button", { class: "btn", type: "button", text: "Distribute by word count" });
    distBtn.addEventListener("click", function () { distribute(D); Lib.dirty = true; renderLibrary(); });
    var paras = h("div", { class: "x-paras" });
    D.paragraphs.forEach(function (text, pi) {
      var bi = D.beats.findIndex(function (b) { return b.start === pi; });
      var p = h("p", { class: bi >= 0 ? "x-start" : null, tabindex: "0", role: "button", title: pi === 0 ? "The first beat always starts here" : bi >= 0 ? "Click to merge this beat into the one before" : "Click to start a beat here" },
        [bi >= 0 ? h("b", { text: "Beat " + (bi + 1) + " · " + D.beats[bi].name }) : null, text]);
      function toggle() {
        if (pi === 0) return;
        if (bi >= 0) D.beats.splice(bi, 1);
        else { D.beats.push({ name: "New beat", start: pi, target: 0 }); D.beats.sort(function (a, b) { return a.start - b.start; }); }
        Lib.dirty = true; renderLibrary();
      }
      p.addEventListener("click", toggle);
      p.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); } });
      paras.append(p);
    });
    body.append(h("h3", { text: "Edit: " + D.title }),
      h("div", { class: "x-row" }, [h("label", { text: "Title" }), input({ value: D.title, style: "width:22em", "aria-label": "Title" }, function () { D.title = this.value; dirty(); }),
        h("label", { text: "Target" }), input({ value: fmt(D.target), style: "width:5em", "aria-label": "Target, m:ss" }, function () { D.target = parseSecs(this.value); dirty(); })]),
      h("div", { class: "table-wrap" }, [h("table", null, [
        h("thead", null, [h("tr", null, ["Beat", "Target (s)", "Words", "Paragraphs"].map(function (c) { return h("th", { scope: "col", text: c }); }))]),
        h("tbody", null, beatRows)])]),
      sumEl, h("div", { class: "x-row" }, [distBtn, saveBtn, delBtn]),
      Lib.msg ? h("p", { class: "fineprint", text: Lib.msg }) : null,
      h("p", { class: "fineprint", text: "Click a paragraph to start a beat there; click a beat's first paragraph to merge it into the one before. Words are never changed." }),
      paras);
    sumLine();

    // import
    var tIn = h("input", { class: "x-in", placeholder: "Title", style: "width:22em", "aria-label": "New script title" }),
      tgIn = h("input", { class: "x-in", value: "3:00", style: "width:5em", "aria-label": "New script target, m:ss" }),
      ta = h("textarea", { class: "x-in", placeholder: "Paste the script here. Leave a blank line between paragraphs.", "aria-label": "Script text" }),
      file = h("input", { type: "file", accept: ".txt,text/plain", "aria-label": "Import a .txt file" }),
      add = h("button", { class: "btn x-go", type: "button", text: "Add script" }), msg = h("p", { class: "fineprint" });
    file.addEventListener("change", function () {
      var f = file.files && file.files[0]; if (!f) return;
      f.text().then(function (txt) { ta.value = txt; if (!tIn.value) tIn.value = f.name.replace(/\.txt$/i, ""); });
    });
    add.addEventListener("click", async function () {
      var paras = ta.value.replace(/\r/g, "").split(/\n\s*\n/).map(function (p) { return p.replace(/\s*\n\s*/g, " ").trim(); }).filter(Boolean);
      var title = tIn.value.trim(), target = parseSecs(tgIn.value);
      if (!title) { msg.textContent = "Give the script a title."; return; }
      if (!paras.length) { msg.textContent = "Paste or import some text first."; return; }
      if (target <= 0) { msg.textContent = "Set a target such as 3:00."; return; }
      var s = { id: uid("s"), title: title, target: target, paragraphs: paras, beats: autoBeats(paras, target) };
      Store.scripts.push(s); libSelect(s.id); Lib.msg = "Added and split into " + s.beats.length + " beats.";
      await persist("save_script", { id: s.id, data: scriptData(s) });
      fillScriptSelect(); renderLibrary();
    });
    body.append(h("h3", { text: "Add a script" }),
      h("div", { class: "x-row" }, [h("label", { text: "Title" }), tIn, h("label", { text: "Target" }), tgIn, file]), ta, h("div", { class: "x-row" }, [add]), msg);
  }

  /* ---------- Controls ---------- */
  engChip();
  $("start").addEventListener("click", function () { this.blur(); if (L && (L.running || L.counting)) stop(); else start(); });
  $("script-sel").addEventListener("change", function () { if (L) return; R.scriptId = this.value; saveCfg(); renderPrompter(); });
  document.querySelectorAll("#modes .btn").forEach(function (b) {
    b.addEventListener("click", function () {
      R.mode = b.dataset.mode; saveCfg(); b.blur();
      document.querySelectorAll("#modes .btn").forEach(function (x) { x.classList.toggle("x-on", x === b); });
      $("prompter").className = "x-prompter x-mode-" + R.mode; $("blankname").hidden = R.mode !== "blank";
      if (L) { L.mode = R.mode; L.lastCur = -2; paint(); }
    });
  });
  function setFs(d) { R.fs = Math.max(24, Math.min(88, R.fs + d)); $("stage").style.setProperty("--x-fs", R.fs + "px"); saveCfg(); if (L) { L.lastCur = -2; paint(); } }
  $("fs-down").addEventListener("click", function () { setFs(-4); });
  $("fs-up").addEventListener("click", function () { setFs(4); });
  document.addEventListener("keydown", function (e) {
    if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName || "")) return;
    if (e.code === "Space") {
      if (tab !== "rehearse" && !(L && L.running)) return;
      e.preventDefault();
      if (!L) start();
    } else if (e.key === "Escape" && L) { e.preventDefault(); stop(); }
    else if (/^Arrow/.test(e.key) && L && L.running) { e.preventDefault(); nudge(e.key); }
  });

  document.querySelectorAll("#ref-speed .btn").forEach(function (b) {
    b.addEventListener("click", function () {
      var a = $("ref-audio"); a.playbackRate = parseFloat(b.dataset.rate); a.preservesPitch = true;
      document.querySelectorAll("#ref-speed .btn").forEach(function (x) { x.classList.toggle("x-on", x === b); });
    });
  });
  $("ref-audio").addEventListener("play", function () { var on = document.querySelector("#ref-speed .x-on"); if (on) this.playbackRate = parseFloat(on.dataset.rate); });

  /* ---------- Init ---------- */
  (async function init() {
    checkMic();
    document.querySelectorAll("#modes .btn").forEach(function (x) { x.classList.toggle("x-on", x.dataset.mode === R.mode); });
    Store.scripts = [clone(SEED)];
    fillScriptSelect(); renderPrompter();
    await storeInit();
    fillScriptSelect(); renderPrompter();
    if (Store.takes[0]) renderReport(Store.takes[0]);
  })();
})();
