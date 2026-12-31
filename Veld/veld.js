/* =====================================================================
   The Veld in Motion: drawing, panel and controls.
   The Veld runs in Surtalogi (veld-surtalogi.js), which knows nothing of
   this page. Everything here reads the Veld and moves nothing in it, except
   a Schrift the viewer writes and the strength of the sun.
   Gold leans towards Naar, white towards Van, black is Stilte.
   ===================================================================== */
(function () {
  "use strict";
  var Sim = window.VeldSim;
  if (!Sim) return;
  var Field = Sim.Field, valueAt = Sim.valueAt, held = Sim.held;

  var GOLD = "212,175,55", GOLDB = "241,210,124", WHITE = "255,255,255";
  var SERIF = '"Iowan Old Style", "Palatino Linotype", Palatino, Georgia, "Times New Roman", serif';
  var TRAJ_NAMES = { "'": "Zweven", "!": "Dood", "?": "Leven" };

  function rgba(c, a) { return "rgba(" + c + "," + (a < 0 ? 0 : a > 1 ? 1 : a).toFixed(3) + ")"; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function fmt(v, d) { return (v < 0 ? "−" : "") + Math.abs(v).toFixed(d === undefined ? 2 : d); }
  // a Trouw worn towards nothing never reaches it: show the small number it is
  function fmtT(v, d) {
    if (v === 0 || Math.abs(v) >= 0.001) return fmt(v, d);
    var e = Math.floor(Math.log10(Math.abs(v))), m = Math.abs(v) / Math.pow(10, e), sup = "⁰¹²³⁴⁵⁶⁷⁸⁹";
    if (m >= 9.95) { m = 1; e++; }
    return (v < 0 ? "−" : "") + m.toFixed(1) + "·10⁻" + String(-e).replace(/\d/g, function (c) { return sup.charAt(+c); });
  }
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  // canvas text with a dark halo, so lines and dots never strike it through; one
  // that fades takes its halo with it
  function halo(g, text, x, y, a) {
    g.lineJoin = "round";
    g.lineWidth = 3;
    g.strokeStyle = rgba("0,0,0", 0.85 * (a === undefined ? 1 : a));
    g.strokeText(text, x, y);
    g.fillText(text, x, y);
  }

  // the names of the counts (Composition, The Names of the Counts)
  var UNITS = ["Vide", "Solo", "Duo", "Trio", "Quatro", "Cinquo", "Sexo", "Septo", "Otto", "Novo"];
  var TENS = ["", "Deco", "Duanto", "Trianto", "Quatranto", "Cinquanto", "Sexanto", "Septanto", "Ottanto", "Novanto"];
  function countName(n) {
    if (n < 10) return UNITS[n];
    if (n >= 100) return String(n);
    var t = TENS[Math.floor(n / 10)], u = n % 10;
    if (!u) return t;
    var tail = u === 1 ? "uno" : UNITS[u].toLowerCase();
    var head = t.slice(0, -1) + ("aeiou".indexOf(tail.charAt(0)) >= 0 ? "" : "a");
    return head + tail;
  }

  var canvas = $("veld");
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext("2d");
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ?embed=1 shows the field alone and round, as the crystal ball on the homepage
  // runs it: no names, and no marks of the panel; ?speed=4 opens it at that speed
  var opening = new URLSearchParams(location.search), embedded = opening.get("embed") === "1";
  if (embedded) document.body.classList.add("embed");

  var state = {
    running: !reduce || embedded, speed: +opening.get("speed") || 1, sel: null, selNode: null, follow: true, endedAt: 0,
    seed: 1, carry: 0, turn: null, genus: null,
    gevoel: opening.get("gevoel") === "1"   // ?gevoel=1 opens it with a Gevoel in each
  };
  var TURN = 5, GENUS = 3;   // the pause of a turning, and how long its Genus is named, in seconds of the page
  // after so many seconds of the page in which nothing crosses, forms or ends, it
  // passes on at this speed, doubled with every second more, up to this one
  var QUIET = 5, PASS = 64, PASS_MOST = 16384, RESTS = 40, WARM_BUDGET = 6;
  var field = null, cssW = 0, cssH = 0, dpr = 1, L = 400;
  var parts = [], rings = [], labels = [], ghosts = [], threads = [], tags = [], logLines = [];

  /* ------------------------------ sizing ------------------------------ */
  function resize() {
    var w = Math.max(240, canvas.clientWidth), h = Math.max(240, canvas.clientHeight);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    if (field && (w !== cssW || h !== cssH)) field.setSize(w, h);
    cssW = w; cssH = h; L = Math.min(w, h);
  }

  // the values a new field opens with; a living Veld takes only Schriften,
  // and the sun
  function sliderParams() {
    var D = Sim.opening(state.gevoel), f = +$("s-ups").value;
    function lid(o) { return o && Object.assign({}, o, { ups: o.ups * f }); }
    return {
      gevoel: state.gevoel, body: lid(D.body), feels: lid(D.feels),
      ups: [D.ups[0] * f, D.ups[1] * f], duoUps: [D.duoUps[0] * f, D.duoUps[1] * f],
      sun: +$("s-sun").value, nInit: +$("s-init").value,
      rho: +$("s-rho").value, y0: +$("s-y0").value, W: +$("s-w").value,
      reach: +$("s-reach").value, I0: +$("s-inertia").value,
      thetaLambda: +$("s-theta-lambda").value
    };
  }

  var query = new URLSearchParams(location.search), urlSeed = +query.get("field") || 0;
  // a field opened from the settings; after a turning, a new Veld that
  // begins with the old one's Rouw as its Trouw. Each field is laid out by
  // its number: nothing in an opening is drawn by chance
  function newField(keepSeed, turning) {
    if (!keepSeed) { state.seed = urlSeed || (field ? state.seed + 1 : 1); urlSeed = 0; }
    if (!keepSeed && !turning) state.carry = 0;
    resize();
    field = new Field({ seed: state.seed, width: cssW, height: cssH, params: sliderParams(), carry: state.carry, round: embedded });
    parts.length = 0; rings.length = 0; labels.length = 0; ghosts.length = 0; threads.length = 0;
    if (!turning) logLines.length = 0;
    state.sel = null; state.selNode = null; state.follow = true; drag = null;
    state.turn = null; state.genus = turning ? { t: 0 } : null; quiet = 0;
    $("seed").textContent = "field " + state.seed;
    pending.textContent = "";
    // ?warm=60 starts the field 60 seconds in; with reduced motion it starts 30 s in
    warming = turning ? 0 : Math.min(+(query.get("warm") || (reduce ? 30 : 0)), 1800);
    warmPaint = warming > 0;
    var opened = field.nodes.length;
    if (turning) addLog("The Genus of a new Veld: its " + field.nodes.length + " " + ones() + " begin with the old one's Rouw as their Trouw, " +
      fmt(field.carried, 3) + " shared among them, on top of what each opens with.");
    else addLog("A new field: " + opened + (state.gevoel ? " holders, each the Duo of a body and its Gevoel, none bound to another yet."
      : " Solos, each held by its Zelf, none bound yet."));
    renderLog();
    updatePanel(true);
  }

  /* ------------------------------ effects ----------------------------- */
  function ring(x, y, r0, r1, life, color, kind) {
    rings.push({ x: x, y: y, r0: r0, r1: r1, life: life, max: life, color: color, kind: kind || "ring" });
    if (rings.length > 80) rings.shift();
  }

  function label(text, x, y, color) {
    if (embedded) {   // within the round glass
      var dx = x - cssW / 2, dy = y - cssH / 2, far = Math.sqrt(dx * dx + dy * dy) / (0.34 * L);
      if (far > 1) { x = cssW / 2 + dx / far; y = cssH / 2 + dy / far; }
    }
    for (var i = 0; i < labels.length; i++) {
      var l = labels[i];
      if (Math.abs(l.x - x) < 70 && Math.abs(l.y - y) < 16) y = l.y - 16;
    }
    labels.push({ text: text, x: x, y: y, life: 2.4, max: 2.4, color: color });
    // a small picture holds few words, as the crystal ball's does
    while (labels.length > Math.max(2, Math.min(7, Math.round(L / 110)))) labels.shift();
  }

  // a Winst leaves gold sparks where it binds; a Verlies gives its Energie
  // to the Medium as Warmte, white motes that drift off and spread: along the
  // line of a Duo, round a Solo, and on the outline of a larger Relatie
  function spark(o, gain) {
    var x, y, nx, ny;
    if (o.kind === "many" && !o.hull) return;
    if (o.kind === "duo") {
      var u = 0.2 + 0.6 * Math.random(), dx = o.b.x - o.a.x, dy = o.b.y - o.a.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
      x = o.a.x + dx * u; y = o.a.y + dy * u;
      var side = Math.random() < 0.5 ? -1 : 1;
      nx = -dy / d * side; ny = dx / d * side;
    } else if (o.kind === "many") {
      var k = Math.floor(Math.random() * o.hull.length), p = o.hull[k], q = o.hull[(k + 1) % o.hull.length], f = Math.random();
      x = p[0] + (q[0] - p[0]) * f; y = p[1] + (q[1] - p[1]) * f;
      var ox = x - o.x, oy = y - o.y, od = Math.sqrt(ox * ox + oy * oy) || 1;
      nx = ox / od; ny = oy / od;
    } else {
      var a = Math.random() * 6.283;
      nx = Math.cos(a); ny = Math.sin(a);
      x = o.x + nx * o.r; y = o.y + ny * o.r;
    }
    if (gain) parts.push({ x: x, y: y, vx: nx * 22, vy: ny * 22, life: 0.6, max: 0.6, gain: true });
    else {
      var sp = L * (0.04 + 0.06 * Math.random());
      parts.push({ x: x, y: y, vx: nx * sp, vy: ny * sp, life: 2.6, max: 2.6, gain: false });
    }
    if (parts.length > 600) parts.shift();
  }
  var SPARK_Q = 0.002;
  function drainSparks(o, burst) {
    var cap = burst ? 40 : 2, c = 0;
    while (o.sparkW >= SPARK_Q && c < cap) { spark(o, true); o.sparkW -= SPARK_Q; c++; }
    c = 0;
    while (o.sparkV >= SPARK_Q && c < cap) { spark(o, false); o.sparkV -= SPARK_Q; c++; }
    if (o.sparkW > 20 * SPARK_Q) o.sparkW = 20 * SPARK_Q;
    if (o.sparkV > 20 * SPARK_Q) o.sparkV = 20 * SPARK_Q;
  }

  /* ------------------------------- log -------------------------------- */
  var logDirty = true;
  function addLog(text) {
    logLines.unshift(text);
    if (logLines.length > 8) logLines.pop();
    logDirty = true;
  }
  function renderLog() {
    if (!logDirty) return;
    logDirty = false;
    $("log").innerHTML = logLines.map(function (l) { return "<li>" + l + "</li>"; }).join("");
  }
  // a Relatie by its Leden, as the Veld names it: A–B, A–B–C, (A–B)–C
  function named(name) { return esc(name).replace(/·\d+/g, "").replace(/[^–()]+/g, "<b>$&</b>"); }
  function nm(o) { return named(o.name); }
  function ones() { return field.P.gevoel ? "holders" : "Solos"; }
  // what a crossing or a feeling is laid to; a Relatie of many by two of its Solos
  function cause(o, name) {
    if (field.viewOf(name) === o) return "its own Zelf";
    var of = name.replace(/·\d+/g, "").split(/[–()]+/).filter(Boolean);
    return of.length > 4 ? "the Relatie of " + named(of[0]) + ", " + named(of[1]) + " and " + (of.length - 2) + " more" : named(name);
  }
  function feeling(p) {
    return p.silent ? "Verlies" : p.ahead ? (p.felt > 0 ? "Liefde" : "Angst") : p.felt > 0 ? "Realisatie" : "Schok";
  }
  function list(all) { return all.map(nm).join(", "); }
  // what ends with the one that ended: every Relatie it was a Lid of
  function withIt(also) {
    return also.length ? " With it " + (also.length > 1 ? "end " : "ends ") + list(also) + ", whose Leden keep Rouw." : "";
  }

  function consume() {
    var evs = field.events, i, ev, d;
    field.events = [];
    for (i = 0; i < evs.length; i++) {
      ev = evs[i]; d = ev.rel;
      switch (ev.kind) {
        case "vonk":
          var o = ev.owner;
          if (o.state === "gone") break;
          if (ev.which === "zs") break;            // a Zelf's crossing shows as its ring
          if (o.kind === "solo") {
            ring(o.x, o.y, o.r, o.r + L * 0.05, 1.0, ev.up ? GOLDB : WHITE, ev.up ? "rays" : "jag");
            // a holder that holds nothing across moves no Trouw by its Vonk
            var none = ev.cause && Math.abs(ev.T) < 5e-4;
            label(none ? (ev.up ? "Naar" : "Van") : ev.up ? "Winst" : "Verlies", o.x, o.y - o.R - 8, ev.up ? GOLDB : WHITE);
            addLog(nm(o) + (ev.up ? " crosses its Drempel towards Naar" : " falls back across its Drempel towards Van") +
              (ev.cause ? ", carried by " + cause(o, ev.cause) : "") +
              (none ? ", holding nothing there." : (ev.up ? ": a Winst of " : ": a Verlies of ") + fmt(Math.abs(ev.T), 3) + "."));
          } else {
            if (o.kind === "duo") ring(o.x, o.y, 3, L * 0.035, 0.8, ev.up ? GOLDB : WHITE, ev.up ? "rays" : "jag");
            if (o === state.sel) addLog(nm(o) + (ev.up ? ", read as one, crosses towards Naar." : ", read as one, crosses back towards Van."));
          }
          break;
        case "felt":
          ev.parts.forEach(function (p) {
            var size = 1 - Math.exp(-Math.abs(p.felt) / 0.2);
            if (size < 0.05) return;
            if (p.from && p.from !== ev.node) {
              threads.push({ from: p.from, to: ev.node, up: p.felt > 0, dashed: !!(p.ahead || p.silent), size: size, life: 1.2, max: 1.2 });
              if (threads.length > 60) threads.shift();
            }
            // told in words of the one being read
            if (ev.node !== state.selNode || size < 0.15) return;
            label(p.silent ? "an aim let go" : feeling(p), ev.node.x, ev.node.y - ev.node.R - 14, p.felt > 0 ? GOLDB : WHITE);
            addLog(nm(ev.node) + (p.silent ? " feels an aim let go, a silent Verlies of " : p.ahead ? " feels " + feeling(p) + " ahead, " : " feels a " + feeling(p) + " of ") +
              fmt(Math.abs(p.felt)) + ", laid to " + cause(ev.node, p.cause) + ".");
          });
          break;
        case "parted":
          ev.also.forEach(ghost);
          ring(ev.node.x, ev.node.y, ev.node.R + L * 0.04, ev.node.r, 1.2, WHITE, "ring");
          label("Einde", ev.node.x, ev.node.y - ev.node.R - 8, WHITE);
          addLog(named(ev.name) + " ends, and its Gevoel with it. Its body goes on alone, a Solo that feels nothing." + withIt(ev.also));
          if (ev.also.indexOf(state.sel) >= 0) state.endedAt = field.t;
          break;
        case "hunger":
          // its dotted ring shows it; only the one being read is told
          if (ev.owner === state.selNode && ev.which === "e") label("hunger", ev.owner.x, ev.owner.y - ev.owner.R - 8, WHITE);
          break;
        case "rest":
          if (ev.owner.kind === "solo" && ev.which === "e" && ev.owner.state === "live") {
            label("rests", ev.owner.x, ev.owner.y - ev.owner.R - 8, WHITE);
            if (ev.owner === state.selNode || ev.owner.lastSchrift > field.t - 2)
              addLog(nm(ev.owner) + " rests at its Drempel: its Vonk taken, its Binding would not hold it " + (ev.up ? "across." : "back."));
          }
          break;
        case "bound":
          label("bound", d.x, d.y - 12, WHITE);
          addLog(nm(d) + (ev.cause === "scheiding" ? " withdraw their Zin at once" : ": all that holds it could no longer carry it back across") +
            ", but the Relaties that meet it from outside cannot give the " + fmt(ev.lack, 3) +
            " it bore away past its Vol. Nothing parts, and it stays bound.");
          break;
        case "relatie":
          if (d.kind === "duo") {
            ring(d.a.x, d.a.y, d.a.r, d.a.r + L * 0.03, 0.8, WHITE, "ring");
            ring(d.b.x, d.b.y, d.b.r, d.b.r + L * 0.03, 0.8, WHITE, "ring");
            addLog(nm(d.a) + " and " + nm(d.b) + ": each reads the other's Zin on it, and a Relatie forms, its first Trouw not yet joined.");
          } else {
            d.flash = 1;
            addLog("And of all their Leden, read as one, a " + countName(d.leden.length) + ": " + nm(d) + ".");
          }
          // one that formed and ended within the frame is told, not followed
          if (state.follow && d.state === "live" && (!state.sel || state.sel.state !== "live")) { state.sel = d; if (!state.selNode) updatePanel(true); }
          break;
        case "end":
          drainSparks(d, true);
          [d].concat(ev.also).forEach(ghost);
          var back = ev.paid > 0 ? " The Relaties that meet it from outside give back the " + fmt(ev.paid, 3) + " it bore away past its Vol." : "";
          if (ev.cause === "scheiding") {
            label("Scheiding", d.x, d.y - 12, WHITE);
            addLog(nm(d) + " withdraw their Zin at once: a Scheiding, and both keep the other as Rouw." + back + withIt(ev.also));
          } else {
            label("Einde", d.x, d.y - 12, WHITE);
            addLog(nm(d) + ": nothing that holds it could carry it back across any more. An Einde, and its Leden keep Rouw." + back + withIt(ev.also));
          }
          if (d === state.sel || ev.also.indexOf(state.sel) >= 0) state.endedAt = field.t;
          break;
        case "start":
          ev.nodes.forEach(function (c) {
            ring(c.x, c.y, 2, L * 0.09, 1.4, GOLDB, "rays");
            label("Start", c.x, c.y - 16, GOLDB);
          });
          var born = ev.newborns.map(named).join(", "), many = ev.newborns.length > 1, of = ev.parentName.indexOf("–") >= 0;
          addLog("Start: " + named(ev.parentName) + (of ? " hold more than their Vol pole, and " : " holds more than its Vol pole, and ") + born +
            (many ? " are born, each bound " : " is born, bound ") + (of ? "to each of them and to all of them as one." : "to it alone."));
          break;
        case "perfectus":
          ev.also.forEach(ghost);
          ring(ev.node.x, ev.node.y, L * 0.07, 2, 2.2, WHITE, "ring");
          label("Perfectus", ev.node.x, ev.node.y - 16, WHITE);
          addLog(nm(ev.node) + ": nothing that holds it could carry it across any more. Its Zelf leaves its Zelf-Rouw, resting in Stilte." + (ev.node.gevoel ? " Its Gevoel ends with it." : "") + withIt(ev.also));
          if (ev.also.indexOf(state.sel) >= 0) state.endedAt = field.t;
          break;
        case "switch":
          // its sign where it happens; its name on the one being read
          label((d === state.sel || d === state.selNode) && !embedded ? ev.name + " " + ev.symbol : ev.symbol, d.x, d.y - 12, ev.up ? GOLDB : WHITE);
          ring(d.x, d.y, 3, L * 0.04, 0.8, ev.up ? GOLDB : WHITE, ev.up ? "rays" : "jag");
          if (d === state.sel) {
            addLog(nm(d) + ": " + ev.name + ", " + ev.from + " to " + ev.to +
              (ev.T ? ", a " + (ev.T > 0 ? "Winst" : "Verlies") + " of " + fmt(Math.abs(ev.T), 3) : "."));
          }
          break;
        case "moved":
          ring(ev.node.x, ev.node.y, ev.node.r, ev.node.r + L * 0.05, 0.9, GOLDB, "ring");
          addLog("A hand from outside moves " + nm(ev.node) + " to another place on the Medium. Its Vertraging and its reach to every other are read from there.");
          break;
        case "schrift":
          ev.node.lastSchrift = field.t;
          ring(ev.node.x, ev.node.y, ev.node.r, ev.node.r + L * 0.05, 0.9, GOLDB, "ring");
          addLog("A Schrift writes " + fmt(ev.v) + " into " + nm(ev.node) + (ev.node.gevoel ? "'s body" : "'s Eigen") + ". Its self-Echo stays where it stood.");
          break;
      }
    }
  }

  // convex hull of the members, pushed outward past their rooms
  function outline(members, pad) {
    var pts = [], i;
    for (i = 0; i < members.length; i++) {
      var n = members[i], R = n.R + pad;
      for (var a = 0; a < 8; a++) pts.push([n.x + Math.cos(a * 0.785398) * R, n.y + Math.sin(a * 0.785398) * R]);
    }
    pts.sort(function (p, q) { return p[0] - q[0] || p[1] - q[1]; });
    function cross(o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); }
    var lower = [], upper = [];
    for (i = 0; i < pts.length; i++) {
      while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], pts[i]) <= 0) lower.pop();
      lower.push(pts[i]);
    }
    for (i = pts.length - 1; i >= 0; i--) {
      while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], pts[i]) <= 0) upper.pop();
      upper.push(pts[i]);
    }
    upper.pop(); lower.pop();
    return lower.concat(upper);
  }

  // a word across the field, its letters spaced, and a line beneath it
  function banner(word, line, color, a) {
    if (!(a > 0)) return;
    var size = Math.round(clamp(cssW * 0.11, 28, 56)), gap = size * 0.3, y = cssH * 0.44, w = -gap, x, i;
    ctx.globalAlpha = Math.min(1, a);
    ctx.font = size + "px " + SERIF;
    ctx.textAlign = "left";
    for (i = 0; i < word.length; i++) w += ctx.measureText(word.charAt(i)).width + gap;
    x = (cssW - w) / 2;
    ctx.fillStyle = rgba(color, 0.92);
    for (i = 0; i < word.length; i++) { halo(ctx, word.charAt(i), x, y); x += ctx.measureText(word.charAt(i)).width + gap; }
    ctx.font = "italic 15px " + SERIF;
    ctx.textAlign = "center";
    ctx.fillStyle = rgba(WHITE, 0.84);
    var lines = wrap(line, cssW - 40);
    for (i = 0; i < lines.length; i++) halo(ctx, lines[i], cssW / 2, y + 30 + i * 21);
    ctx.globalAlpha = 1;
  }
  // its sentences on lines of their own where the whole does not fit, and
  // each still too wide wrapped into lines of even length
  function wrap(text, maxW) {
    if (ctx.measureText(text).width <= maxW) return [text];
    function fill(s, w) {
      var out = [], cur = "";
      s.split(" ").forEach(function (word) {
        var next = cur ? cur + " " + word : word;
        if (cur && ctx.measureText(next).width > w) { out.push(cur); cur = word; } else cur = next;
      });
      if (cur) out.push(cur);
      return out;
    }
    var lines = [], sentences = text.split(". ");
    sentences.forEach(function (s, k) {
      if (k < sentences.length - 1) s += ".";
      var n = fill(s, maxW).length, lo = 0, hi = maxW;
      for (var i = 0; i < 12 && n > 1; i++) { var mid = (lo + hi) / 2; if (fill(s, mid).length > n) lo = mid; else hi = mid; }
      lines.push.apply(lines, fill(s, hi));
    });
    return lines;
  }

  /* ------------------------------ drawing ----------------------------- */
  function draw() {
    var t = field.t, i, k, n;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, cssW, cssH);
    drawMedium();

    // the larger Relaties lie beneath the lines, the widest lowest
    for (k = 0; k < field.many.length; k++) {
      n = field.many[k];
      n.hull = outline(n.solos, L * (0.006 + 0.007 * n.solos.length + 0.006 * (n.level - 1)));
    }
    tags.length = 0;
    for (k = field.many.length - 1; k >= 0; k--) drawMany(field.many[k], t);
    drawGhosts();
    for (k = 0; k < field.duos.length; k++) drawDuo(field.duos[k], t);

    // looks at a Vreemdeling: a Vermenigvuldiging at a Kruispunt, gone as it closes
    for (i = field.looks.length - 1; i >= 0; i--) {
      var lk = field.looks[i], age = t - lk.t;
      if (age > 0.35) break;
      if (lk.from.state !== "live" || lk.to.state !== "live" || field.duoOf(lk.from, lk.to)) continue;
      ctx.setLineDash([1, 5]);
      ctx.strokeStyle = rgba(WHITE, 0.22 * (1 - age / 0.35));
      ctx.lineWidth = 1;
      var seen = span(lk.from, lk.to);
      ctx.beginPath(); ctx.moveTo(seen[0], seen[1]); ctx.lineTo(seen[2], seen[3]); ctx.stroke();
      ctx.setLineDash([]);
    }

    // Zin: Trek aimed at one other, a Relatie's own from its middle
    var aims = field.nodes.concat(field.wholes);
    for (i = 0; i < aims.length; i++) {
      n = aims[i];
      if (!n.aim || n.state !== "live" || n.aim.state !== "live") continue;
      var T = n.aim, way = span(n, T, 3), dx = way[2] - way[0], dy = way[3] - way[1], d = Math.sqrt(dx * dx + dy * dy) || 1;
      var ux = dx / d, uy = dy / d, x1 = way[2], y1 = way[3];
      if (d < 6) continue;
      if (!field.duoOf(n, T)) {
        ctx.setLineDash([1.5, 4]);
        ctx.strokeStyle = rgba(GOLD, n.kind === "solo" ? 0.55 : 0.4);
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(way[0], way[1]); ctx.lineTo(x1, y1); ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.fillStyle = rgba(GOLD, 0.8);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x1 - ux * 6 - uy * 3.5, y1 - uy * 6 + ux * 3.5);
      ctx.lineTo(x1 - ux * 6 + uy * 3.5, y1 - uy * 6 - ux * 3.5);
      ctx.closePath(); ctx.fill();
    }

    drawThreads();
    for (i = 0; i < field.nodes.length; i++) drawNode(field.nodes[i], t);

    // sparks and motes
    for (i = 0; i < parts.length; i++) {
      var q = parts[i], f = q.life / q.max;
      if (q.gain) {
        var sp = Math.sqrt(q.vx * q.vx + q.vy * q.vy) || 1;
        ctx.strokeStyle = rgba(GOLDB, 0.9 * f);
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(q.x - q.vx / sp * 4, q.y - q.vy / sp * 4); ctx.stroke();
      } else {
        ctx.fillStyle = rgba(WHITE, 0.55 * f * f);
        ctx.fillRect(q.x - 0.8, q.y - 0.8, 1.6, 1.6);
      }
    }

    for (i = 0; i < rings.length; i++) {
      var r = rings[i], u = 1 - r.life / r.max, rr = r.r0 + (r.r1 - r.r0) * (1 - Math.pow(1 - u, 2)), al = (1 - u) * 0.9;
      ctx.strokeStyle = rgba(r.color, al);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      if (r.kind === "jag") {
        for (var a = 0; a <= 24; a++) {
          var ang = a / 24 * 6.283, rj = rr * (a % 2 ? 0.78 : 1.08);
          if (a === 0) ctx.moveTo(r.x + Math.cos(ang) * rj, r.y + Math.sin(ang) * rj);
          else ctx.lineTo(r.x + Math.cos(ang) * rj, r.y + Math.sin(ang) * rj);
        }
      } else ctx.arc(r.x, r.y, Math.max(0.5, rr), 0, 6.283);
      ctx.stroke();
      if (r.kind === "rays") {
        ctx.beginPath();
        for (a = 0; a < 12; a++) {
          ang = a / 12 * 6.283 + 0.26;
          ctx.moveTo(r.x + Math.cos(ang) * rr * 0.55, r.y + Math.sin(ang) * rr * 0.55);
          ctx.lineTo(r.x + Math.cos(ang) * rr * 0.85, r.y + Math.sin(ang) * rr * 0.85);
        }
        ctx.stroke();
      }
    }

    ctx.font = "italic 13px " + SERIF;
    ctx.textAlign = "center";
    for (i = 0; i < labels.length; i++) {
      var lb = labels[i], lf = lb.life / lb.max;
      ctx.fillStyle = rgba(lb.color, Math.min(1, lf * 2.2) * 0.95);
      halo(ctx, lb.text, clamp(lb.x, 40, cssW - 40), clamp(lb.y - (1 - lf) * 14, 14, cssH - 6), Math.min(1, lf * 2.2));
    }

    // the Veld's turning: Stilte, a pause, and the Genus of a new Veld
    var tn = state.turn, gn = state.genus;
    if (tn) banner("STILTE", "Every Solo has ended. What they learned rests in Stilte.", WHITE,
      Math.min(tn.shown / 1.2, 1, (TURN - tn.t) / 0.6));
    else if (gn) banner("GENUS", "A new Veld begins with the old one’s Rouw as its Trouw.", GOLDB,
      Math.min(gn.t / 0.4, 1, (GENUS - gn.t) / 1.5));

    if (!state.running) {
      ctx.font = "12px " + SERIF;
      ctx.textAlign = "left";
      ctx.fillStyle = rgba(WHITE, 0.55);
      halo(ctx, "paused", 12, cssH - 12);
    }
  }

  // the Medium: each stretch glows with the Warmte it holds, and the sun that
  // fills them passes above the field by day, as bright as what it gives
  function drawMedium() {
    var all = field.stretches(), f = field.frame(), k, g, x, y, r;
    for (k = 0; k < all.length; k++) {
      x = f.ox + f.s * all[k].x; y = f.oy + f.s * all[k].y; r = f.s * all[k].size * 1.05;
      g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, rgba(GOLD, 0.15 * (1 - Math.exp(-all[k].warmte / 2.5))));
      g.addColorStop(1, rgba(GOLD, 0));
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    var sun = field.sunlight();
    if (!(sun.light > 0)) return;
    var high = Math.sin(Math.PI * sun.at), size = L * (0.006 + 0.045 * Math.sqrt(field.P.sun));
    x = cssW * (0.03 + 0.94 * sun.at); y = cssH * (0.16 - 0.12 * high); r = Math.max(cssW, cssH) * 0.62;
    // in the round glass it follows the rim
    if (embedded) { x = cssW * (0.5 - 0.39 * Math.cos(Math.PI * sun.at)); y = cssH * (0.5 - 0.39 * Math.sin(Math.PI * sun.at)); }
    g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgba(GOLDB, 0.2 * sun.light));
    g.addColorStop(0.25, rgba(GOLD, 0.07 * sun.light));
    g.addColorStop(1, rgba(GOLD, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, cssW, cssH);
    g = ctx.createRadialGradient(x, y, 0, x, y, size * 2.4);
    g.addColorStop(0, rgba("255,244,205", 0.95 * Math.min(1, 0.25 + sun.light)));
    g.addColorStop(0.4, rgba(GOLDB, 0.75 * Math.min(1, 0.2 + sun.light)));
    g.addColorStop(1, rgba(GOLD, 0));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, size * 2.4, 0, 6.283); ctx.fill();
  }

  // a soft line round an outline, through the middles of its sides, drawn as
  // much wider than it stands as asked
  function trace(h, x, y, wider) {
    var n = h.length, k, p, q;
    function at(v) { return [x + (v[0] - x) * wider, y + (v[1] - y) * wider]; }
    ctx.beginPath();
    for (k = 0; k < n; k++) {
      p = at(h[k]); q = at(h[(k + 1) % n]);
      if (k === 0) { var z = at(h[n - 1]); ctx.moveTo((z[0] + p[0]) / 2, (z[1] + p[1]) / 2); }
      ctx.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
    }
    ctx.closePath();
  }

  // where a line from elsewhere meets one: a Solo at its rim, a Duo at the
  // middle of its line, a larger Relatie at its outline
  function rim(o, fx, fy, room) {
    var dx = fx - o.x, dy = fy - o.y, d = Math.sqrt(dx * dx + dy * dy) || 1, k;
    if (o.kind === "solo") return [o.x + dx / d * (room ? o.R + room : o.r), o.y + dy / d * (room ? o.R + room : o.r)];
    if (o.kind === "many" && o.hull) {
      var far = null, h = o.hull;
      for (k = 0; k < h.length; k++) {
        var p = h[k], q = h[(k + 1) % h.length], ex = q[0] - p[0], ey = q[1] - p[1], den = dx * ey - dy * ex;
        if (Math.abs(den) < 1e-9) continue;
        var u = ((p[0] - o.x) * ey - (p[1] - o.y) * ex) / den, v = ((p[0] - o.x) * dy - (p[1] - o.y) * dx) / den;
        if (u > 0 && u < 1 && v >= 0 && v <= 1 && (far === null || u > far)) far = u;
      }
      if (far !== null) return [o.x + dx * far + dx / d * (room || 0), o.y + dy * far + dy / d * (room || 0)];
    }
    return [o.x + dx / d * (room || 0), o.y + dy / d * (room || 0)];
  }
  // the stretch between two, from rim to rim; from middle to middle where
  // their outlines run through each other
  function span(a, c, room) {
    var p = rim(a, c.x, c.y, 0), q = rim(c, a.x, a.y, room);
    if ((q[0] - p[0]) * (c.x - a.x) + (q[1] - p[1]) * (c.y - a.y) > 0) return [p[0], p[1], q[0], q[1]];
    if (a.kind === "many") p = [a.x, a.y];
    if (c.kind === "many") q = [c.x, c.y];
    return [p[0], p[1], q[0], q[1]];
  }

  // A Relatie of three Leden and more, read as one: an outline round every Solo
  // within it, gold in Naar and as strong as its Trouw, white at Van, whole
  // where its Zelf holds it and dotted where it does not. It lights at each look
  // its Zelf takes at itself, and a Vonk of its own runs out from it. Within it
  // lies a glow, so that one within another shows brighter
  function drawMany(d, t) {
    var naar = d.e.n === 1, sel = d === state.sel && !embedded, w = clamp(Math.abs(d.trouw) / 0.5, 0, 1);
    var here = clamp((t - d.born) / 0.8, 0, 1), come = 1 - Math.pow(1 - here, 3), beat = d.zPulse || 0;
    trace(d.hull, d.x, d.y, 0.7 + 0.3 * come);
    ctx.fillStyle = naar ? rgba(GOLD, (0.045 + 0.05 * d.flash + 0.018 * beat) * come) : rgba(WHITE, 0.014 * come);
    ctx.fill();
    if (!d.zs.n) ctx.setLineDash([2, 5]);
    ctx.strokeStyle = sel ? rgba(GOLDB, 0.95 * come)
      : rgba(naar ? GOLD : WHITE, ((naar ? 0.3 + 0.35 * w : 0.14 + 0.2 * w) + 0.3 * d.flash + 0.14 * beat) * come);
    ctx.lineWidth = sel ? 1.8 : 1 + 0.5 * beat;
    ctx.stroke();
    ctx.setLineDash([]);
    if (d.flash > 0 && here === 1) {
      trace(d.hull, d.x, d.y, 1 + 0.1 * (1 - d.flash));
      ctx.strokeStyle = rgba(naar ? GOLDB : WHITE, 0.6 * d.flash);
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    name(d, naar, sel, come);
  }

  // the count of a larger Relatie, at the side of its outline where no other
  // name stands; a small picture names the outermost alone
  function name(d, naar, sel, come) {
    var h = d.hull, k, i, at, free = null, text = countName(d.leden.length);
    if (embedded || L < 340 && !sel && d.within.some(function (o) { return o.kind === "many"; })) return;
    var top = h[0], low = h[0], left = h[0], right = h[0];
    for (k = 1; k < h.length; k++) {
      if (h[k][1] < top[1]) top = h[k];
      if (h[k][1] > low[1]) low = h[k];
      if (h[k][0] < left[0]) left = h[k];
      if (h[k][0] > right[0]) right = h[k];
    }
    var sides = [[top[0], top[1] - 6, "center"], [low[0], low[1] + 15, "center"], [right[0] + 7, right[1] + 4, "left"], [left[0] - 7, left[1] + 4, "right"]];
    for (k = 0; k < 4 && !free; k++) {
      at = sides[k];
      if (at[0] < 34 || at[0] > cssW - 34 || at[1] < 12 || at[1] > cssH - 6) continue;
      for (i = 0; i < tags.length && at; i++) if (Math.abs(tags[i][0] - at[0]) < 54 && Math.abs(tags[i][1] - at[1]) < 15) at = null;
      free = at;
    }
    if (!free) return;
    tags.push(free);
    ctx.font = "italic 12px " + SERIF;
    ctx.textAlign = free[2];
    ctx.fillStyle = rgba(naar ? GOLD : WHITE, (sel ? 0.95 : naar ? 0.7 : 0.4) * come);
    halo(ctx, text, free[0], free[1], come);
  }

  // what has ended leaves the field: a line lets go in its middle and draws
  // back to both its ends, an outline opens outwards and is gone
  function ghost(d) {
    if (d.kind === "duo" ? !d.ends : !d.hull) return;
    ghosts.push({ duo: d.kind === "duo", ends: d.ends, hull: d.hull, x: d.x, y: d.y, naar: d.e.n === 1, life: 1, max: 1 });
    if (ghosts.length > 40) ghosts.shift();
  }
  function drawGhosts() {
    for (var i = 0; i < ghosts.length; i++) {
      var g = ghosts[i], f = g.life / g.max;
      ctx.strokeStyle = rgba(g.naar ? GOLD : WHITE, 0.55 * f * f);
      ctx.lineWidth = 1.2;
      if (g.duo) {
        var e = g.ends, half = 0.5 * f;
        ctx.beginPath();
        ctx.moveTo(e[0], e[1]); ctx.lineTo(e[0] + (e[2] - e[0]) * half, e[1] + (e[3] - e[1]) * half);
        ctx.moveTo(e[2], e[3]); ctx.lineTo(e[2] + (e[0] - e[2]) * half, e[3] + (e[1] - e[3]) * half);
        ctx.stroke();
      } else {
        trace(g.hull, g.x, g.y, 1 + 0.14 * (1 - f));
        ctx.setLineDash([2, 3 + 9 * (1 - f)]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
  }

  function drawDuo(d, t) {
    var a = d.a, c = d.b, ends = d.ends = span(a, c), x0 = ends[0], y0 = ends[1], x1 = ends[2], y1 = ends[3];
    var dx = x1 - x0, dy = y1 - y0, dist = Math.sqrt(dx * dx + dy * dy) || 1, ux = dx / dist, uy = dy / dist, nx = -uy, ny = ux;
    var come = clamp((t - d.born) / 0.6, 0, 1);
    var naar = d.e.n === 1, sel = d === state.sel && !embedded, w = clamp(Math.abs(d.trouw) / 0.5, 0, 1), neg = d.trouw < 0;
    if (sel) {
      ctx.strokeStyle = rgba(GOLDB, 0.95);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (var e = 0; e < 2; e++) {
        var sg = e ? -1 : 1, ex = (e ? x1 : x0) + ux * sg * 5, ey = (e ? y1 : y0) + uy * sg * 5;
        ctx.moveTo(ex + nx * 7 + ux * sg * 4, ey + ny * 7 + uy * sg * 4);
        ctx.lineTo(ex + nx * 7, ey + ny * 7);
        ctx.lineTo(ex - nx * 7, ey - ny * 7);
        ctx.lineTo(ex - nx * 7 + ux * sg * 4, ey - ny * 7 + uy * sg * 4);
      }
      ctx.stroke();
    }
    // held bound, its Leden unable to give back what it bore away past its
    // Vol: white and solid, clasped at its middle; read as one in Naar: gold,
    // as wide as its Trouw; its two Leden both across, holding its Trouw
    // between them: a thin gold line; otherwise white and dashed, as faint as
    // its Trouw is worn
    var both = d.a.e.n && d.b.e.n;
    if (d.bound) {
      ctx.strokeStyle = rgba(WHITE, 0.5 + 0.3 * d.flash);
      ctx.lineWidth = 1;
      var mx = 0.5 * (x0 + x1), my = 0.5 * (y0 + y1);
      ctx.beginPath();
      ctx.moveTo(mx - ux * 2 + nx * 5, my - uy * 2 + ny * 5); ctx.lineTo(mx - ux * 2 - nx * 5, my - uy * 2 - ny * 5);
      ctx.moveTo(mx + ux * 2 + nx * 5, my + uy * 2 + ny * 5); ctx.lineTo(mx + ux * 2 - nx * 5, my + uy * 2 - ny * 5);
      ctx.stroke();
    } else if (naar) {
      ctx.strokeStyle = rgba(neg ? WHITE : GOLD, 0.4 + 0.5 * w + 0.3 * d.flash);
      ctx.lineWidth = 1 + 3.2 * w;
    } else if (both && !neg) {
      ctx.strokeStyle = rgba(GOLD, 0.25 + 0.4 * w + 0.3 * d.flash);
      ctx.lineWidth = 1;
    } else {
      ctx.setLineDash([3, 5]);
      ctx.strokeStyle = rgba(WHITE, 0.08 + 0.45 * w + 0.3 * d.flash);
      ctx.lineWidth = 1;
    }
    ctx.beginPath();
    if (come < 1) {
      // it forms from both sides, and meets in its middle
      ctx.moveTo(x0, y0); ctx.lineTo(x0 + dx * come / 2, y0 + dy * come / 2);
      ctx.moveTo(x1, y1); ctx.lineTo(x1 - dx * come / 2, y1 - dy * come / 2);
    } else { ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); }
    ctx.stroke();
    ctx.setLineDash([]);
    // a Lid that is a Duo itself is held at the middle of its line, and a larger
    // one at its middle where the line begins within its outline
    ctx.fillStyle = rgba(naar || both ? GOLD : WHITE, 0.75);
    [[a, x0, y0], [c, x1, y1]].forEach(function (end) {
      if (end[0].kind === "solo" || Math.abs(end[0].x - end[1]) + Math.abs(end[0].y - end[2]) > 1) return;
      ctx.beginPath(); ctx.arc(end[1], end[2], 2.4, 0, 6.283); ctx.fill();
    });

    // signals on their way through the Medium, one lane each way, a Vertraging late: gold
    // where the sender stood past its Drempel when it left, white where it did not
    var every = 0.25, lanes = [[a, c, 1], [c, a, -1]];
    for (var l = 0; l < 2; l++) {
      var from = lanes[l][0], to = lanes[l][1], side = lanes[l][2] * 2.2, del = field.delta(to, from);
      var fx0 = l ? x1 : x0, fy0 = l ? y1 : y0, fx1 = l ? x0 : x1, fy1 = l ? y0 : y1;
      var base = Math.floor(t / every) * every;
      for (var s = 0; s * every <= del + every; s++) {
        var age = t - (base - s * every);
        if (age < 0 || age > del) continue;
        var u = age / del, past = field.past(from, t - age), on = past > from.th;
        var px = fx0 + (fx1 - fx0) * u + nx * side, py = fy0 + (fy1 - fy0) * u + ny * side;
        ctx.fillStyle = rgba(on ? GOLDB : WHITE, (0.15 + 0.5 * Math.max(w, 0.25)) * (naar ? 1 : 0.7));
        ctx.beginPath(); ctx.arc(px, py, on ? 1.7 : 1.2, 0, 6.283); ctx.fill();
      }
    }
    // a look that takes the signal in: a brief mark at the reader's end
    for (var i = field.looks.length - 1; i >= 0; i--) {
      var lk = field.looks[i], lage = t - lk.t;
      if (lage > 0.3) break;
      if (!((lk.from === a && lk.to === c) || (lk.from === c && lk.to === a))) continue;
      var rd = lk.from, ox = rd === a ? x0 + ux * 6 : x1 - ux * 6, oy = rd === a ? y0 + uy * 6 : y1 - uy * 6;
      ctx.strokeStyle = rgba(WHITE, 0.7 * (1 - lage / 0.3));
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(ox, oy, 2.4, 0, 6.283); ctx.stroke();
    }

    // trajectory glyph, its Zelf's hold, and a wait at its Drempel
    var mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    if (w > 0.12 || sel) {
      ctx.font = "italic 14px " + SERIF;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = rgba(naar ? GOLDB : WHITE, naar ? 0.9 : 0.6);
      halo(ctx, d.traj, mx + nx * 11, my + ny * 11);
      ctx.textBaseline = "alphabetic";
    }
    if (d.zs.n || d.zflash > 0) {
      ctx.strokeStyle = rgba(naar ? GOLDB : WHITE, d.zs.n ? 0.75 : 0.4 * d.zflash);
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(mx, my, 3 + 6 * (d.zflash || 0), 0, 6.283); ctx.stroke();
    }
    if (d.e.wait) {
      ctx.strokeStyle = rgba(WHITE, 0.8);
      ctx.setLineDash([1, 2]);
      ctx.beginPath(); ctx.arc(mx, my, 7, 0, 6.283); ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  // What a Gevoel registers, running to its holder from what it is laid to, the
  // Partner, a bond or a larger Relatie: the one curved line of the field. Gold is
  // a Realisatie and white a Schok, dashed where no Vonk was booked: felt ahead,
  // Liefde or Angst, or an aim let go
  function drawThreads() {
    for (var i = 0; i < threads.length; i++) {
      var h = threads[i], u = 1 - h.life / h.max, run = Math.min(1, u / 0.35), fade = Math.min(1, 1.5 * (1 - u));
      if (h.from.state === "gone" || h.to.state === "gone") continue;
      var e = span(h.from, h.to), dx = e[2] - e[0], dy = e[3] - e[1];
      var cx = (e[0] + e[2]) / 2 - 0.22 * dy, cy = (e[1] + e[3]) / 2 + 0.22 * dx;
      // the part of the curve it has run
      var mx = e[0] + (cx - e[0]) * run, my = e[1] + (cy - e[1]) * run, nx = cx + (e[2] - cx) * run, ny = cy + (e[3] - cy) * run;
      var x = mx + (nx - mx) * run, y = my + (ny - my) * run;
      ctx.strokeStyle = ctx.fillStyle = rgba(h.up ? GOLDB : WHITE, (0.45 + 0.5 * h.size) * fade);
      ctx.lineWidth = 1.2 + 2 * h.size;
      if (h.dashed) ctx.setLineDash([2, 4]);
      ctx.beginPath(); ctx.moveTo(e[0], e[1]); ctx.quadraticCurveTo(mx, my, x, y); ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath(); ctx.arc(x, y, 1.8 + 2 * h.size, 0, 6.283); ctx.fill();
    }
  }

  // Its Gevoel: a dot at its heart, the larger the further it stands past its own
  // Drempel; and what it felt and has not worn off, a Realisatie over it and a
  // Schok beneath it, further out and dotted what no Vonk booked
  function drawGevoel(n, r, dark, fade) {
    var g = n.gevoel, mood = field.mood(n);
    ctx.fillStyle = rgba(dark ? "0,0,0" : GOLDB, 0.9 * fade);
    ctx.beginPath(); ctx.arc(n.x, n.y, r * (0.1 + 0.15 * clamp((g.x - g.th) / 1.5, 0, 1)), 0, 6.283); ctx.fill();
    [mood.felt, mood.unbooked].forEach(function (sums, out) {
      sums.forEach(function (sum, down) {
        var half = 1.3 * (1 - Math.exp(-sum / 0.15)), mid = down ? 1.5708 : -1.5708;
        if (half < 0.06) return;
        if (out) ctx.setLineDash([1.5, 3]);
        ctx.strokeStyle = rgba(down ? WHITE : GOLDB, 0.95 * fade);
        ctx.lineWidth = out ? 1.4 : 2.2;
        ctx.beginPath(); ctx.arc(n.x, n.y, n.R + 2 + 4 * out, mid - half, mid + half); ctx.stroke();
        ctx.setLineDash([]);
      });
    });
  }

  function drawNode(n, t) {
    var fade = n.state === "live" ? 1 : clamp(1 - n.fade / field.P.fadeTime, 0, 1);
    var r = Math.max(1, n.r), sel = n === state.selNode, x = valueAt(n.e, t);
    var past = n.e.n === 1, gap = clamp(Math.abs(x - n.th) / 0.8, 0, 1);

    // its Eigen against its Drempel: a gold glow past it, a faint white one short of it
    var gr = r * (1.6 + 1.8 * gap);
    var gg = ctx.createRadialGradient(n.x, n.y, r * 0.6, n.x, n.y, gr);
    gg.addColorStop(0, rgba(past ? GOLD : WHITE, (past ? 0.12 + 0.4 * gap : 0.05 + 0.08 * (1 - gap)) * fade));
    gg.addColorStop(1, rgba(past ? GOLD : WHITE, 0));
    ctx.fillStyle = gg;
    ctx.beginPath(); ctx.arc(n.x, n.y, gr, 0, 6.283); ctx.fill();

    // Rouw: every ended Relatie it keeps, for good
    var shown = Math.min(n.rouw.length, 36);
    for (var k = n.rouw.length - shown; k < n.rouw.length; k++) {
      var ro = n.rouw[k], ix = k - (n.rouw.length - shown), ringIx = Math.floor(ix / 12);
      var orb = r + L * 0.012 + ringIx * L * 0.008, ang = ro.ang + t * 0.05 * (ringIx % 2 ? -1 : 1);
      ctx.strokeStyle = rgba(WHITE, (0.3 + 0.5 * clamp(Math.abs(ro.y) / 0.4, 0, 1)) * fade);
      ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.arc(n.x + Math.cos(ang) * orb, n.y + Math.sin(ang) * orb, 1.7, 0, 6.283); ctx.stroke();
    }

    // body: filled towards Vol, hollow towards Leeg
    ctx.fillStyle = "#000";
    ctx.beginPath(); ctx.arc(n.x, n.y, r, 0, 6.283); ctx.fill();
    ctx.fillStyle = rgba(GOLD, (0.06 + 0.8 * clamp(n.vol / 0.3, 0, 1)) * fade);
    ctx.fill();
    ctx.strokeStyle = rgba(sel ? GOLDB : GOLD, (sel ? 1 : 0.85) * fade);
    ctx.lineWidth = sel ? 2 : 1.2;
    ctx.stroke();

    // its Zelf: an inner ring, whole where it holds the Solo across, broken
    // where it does not, off centre by the self-gap
    var off = clamp((n.eS - x) * r * 0.8, -r * 0.45, r * 0.45), dark = n.vol > 0.18;
    var strong = 0.12 + 0.88 * clamp(Math.abs(n.trouw) / 0.3, 0, 1);   // fainter as its Trouw wears
    ctx.strokeStyle = rgba(dark ? "0,0,0" : WHITE, (n.zs.n ? 0.75 : 0.4) * strong * fade);
    ctx.lineWidth = 1;
    if (!n.zs.n) ctx.setLineDash([1.5, 2]);
    ctx.beginPath(); ctx.arc(n.x, n.y - off, r * 0.42, 0, 6.283); ctx.stroke();
    ctx.setLineDash([]);
    if (n.gevoel) drawGevoel(n, r, dark, fade);
    if (n.zflash > 0) {
      ctx.strokeStyle = rgba(n.zs.n ? GOLDB : WHITE, 0.7 * n.zflash * fade);
      ctx.beginPath(); ctx.arc(n.x, n.y, r * (0.45 + 0.7 * (1 - n.zflash)), 0, 6.283); ctx.stroke();
    }
    if (n.flash > 0) {
      ctx.strokeStyle = rgba(past ? GOLDB : WHITE, n.flash * 0.9);
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(n.x, n.y, r + 2 + (1 - n.flash) * 8, 0, 6.283); ctx.stroke();
    }
    // waiting at its Drempel: for Warmte (dotted), or in Balans (a diamond)
    if (n.e.wait === "hunger") {
      ctx.strokeStyle = rgba(WHITE, 0.8);
      ctx.lineWidth = 1;
      ctx.setLineDash([1, 2.5]);
      ctx.beginPath(); ctx.arc(n.x, n.y, r + 4, 0, 6.283); ctx.stroke();
      ctx.setLineDash([]);
    } else if (n.e.wait === "balans") {
      var by = n.y - r - 7;
      ctx.strokeStyle = rgba(WHITE, 0.8);
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(n.x, by - 3.5); ctx.lineTo(n.x + 3.5, by); ctx.lineTo(n.x, by + 3.5); ctx.lineTo(n.x - 3.5, by); ctx.closePath(); ctx.stroke();
    }
    if (sel) {
      ctx.strokeStyle = rgba(GOLDB, 0.5);
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(n.x, n.y, n.R + 4, 0, 6.283); ctx.stroke();
    }
    if (embedded) return;
    ctx.font = "11px " + SERIF;
    ctx.textAlign = "center";
    ctx.fillStyle = rgba(WHITE, (sel ? 0.95 : 0.6) * fade);
    var ly = n.y + n.R + (n.gevoel ? 18 : 12);
    if (ly > cssH - 4) ly = n.y - n.R - 5;
    halo(ctx, n.name + (n.rouw.length > 36 ? " · " + n.rouw.length : ""), n.x, ly, fade);
  }

  function stepEffects(dt) {
    var i, q;
    for (i = parts.length - 1; i >= 0; i--) {
      q = parts[i];
      q.life -= dt;
      if (q.life <= 0) { parts.splice(i, 1); continue; }
      q.x += q.vx * dt; q.y += q.vy * dt;
      var drag = q.gain ? 3 : 0.7;
      q.vx *= Math.exp(-drag * dt); q.vy *= Math.exp(-drag * dt);
    }
    for (i = rings.length - 1; i >= 0; i--) { rings[i].life -= dt; if (rings[i].life <= 0) rings.splice(i, 1); }
    for (i = labels.length - 1; i >= 0; i--) { labels[i].life -= dt; if (labels[i].life <= 0) labels.splice(i, 1); }
    for (i = ghosts.length - 1; i >= 0; i--) { ghosts[i].life -= dt; if (ghosts[i].life <= 0) ghosts.splice(i, 1); }
    for (i = threads.length - 1; i >= 0; i--) { threads[i].life -= dt; if (threads[i].life <= 0) threads.splice(i, 1); }
  }

  /* ------------------------------ panel ------------------------------- */
  var mini = {};
  function miniCanvas(id) {
    var c = $(id);
    if (!c) return null;
    var m = mini[id] || (mini[id] = { c: c, ctx: c.getContext("2d"), w: 0, h: 0 });
    var r = c.getBoundingClientRect(), w = Math.max(100, Math.round(r.width)), h = Math.max(60, Math.round(r.height));
    if (m.w !== w || m.h !== h || c.width !== Math.round(w * dpr)) {
      c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); m.w = w; m.h = h;
    }
    m.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    m.ctx.clearRect(0, 0, w, h);
    return m;
  }

  // each Lid's Eigen against its Drempel, and the Relatie's own against its
  // own; of a Duo, where the Partner reads each, of a larger one, where its
  // Leden read the whole
  function drawSpectrum(d) {
    var rows = d.leden.length + 1, two = rows === 3, c = $("c-spectrum");
    if (c) c.style.height = (two ? 96 : 34 + 24 * (rows - 1)) + "px";
    var m = miniCanvas("c-spectrum");
    if (!m) return;
    var g = m.ctx, w = m.w, h = m.h, t = field.t, padR = 10, i, all = d.leden.concat([d]);
    var at = all.map(function (o) { return valueAt(o.e, t); });
    var echo = d.sides.map(function (side) { return side.echo; });
    var hi = Math.max.apply(null, at.concat(echo, all.map(function (o) { return o.th; }), 1.6)) * 1.08;
    var lo = Math.min.apply(null, at.concat(echo, 0));
    g.font = "11px " + SERIF;
    function short(o) { return o === d ? countName(d.leden.length) : o.kind === "solo" ? o.name : countName(o.leden.length) + " " + o.solos[0].name + "…"; }
    var names = all.map(short), padL = 8 + Math.max(22, Math.max.apply(null, names.map(function (n) { return g.measureText(n).width; })));
    var X = function (v) { return padL + (clamp(v, lo, hi) - lo) / (hi - lo) * (w - padL - padR); };
    g.strokeStyle = rgba(WHITE, 0.25);
    g.lineWidth = 1;
    g.beginPath(); g.moveTo(padL, h - 14); g.lineTo(w - padR, h - 14); g.stroke();
    g.fillStyle = rgba(WHITE, 0.55);
    g.textAlign = "left"; g.fillText("Van <", padL - 2, h - 2);
    g.textAlign = "right"; g.fillText("> Naar", w - padR, h - 2);
    for (i = 0; i < rows; i++) {
      var o = all[i], y = 12 + i * (h - 34) / (rows - 1), x = at[i];
      // where it is read: by its Partner, or, the whole, by each of its Leden
      var read = two ? (i < 2 ? [echo[1 - i]] : []) : i === rows - 1 ? echo : [];
      g.textAlign = "left";
      g.fillStyle = rgba(WHITE, 0.8);
      g.fillText(names[i], 2, y + 4);
      // its Drempel
      g.strokeStyle = rgba(WHITE, 0.6);
      g.beginPath(); g.moveTo(X(o.th), y - 7); g.lineTo(X(o.th), y + 7); g.stroke();
      // the Binding it reads, where its Eigen is heading
      g.fillStyle = rgba(GOLD, 0.55);
      g.beginPath(); g.moveTo(X(o.e.target), y - 9); g.lineTo(X(o.e.target) - 3.5, y - 14); g.lineTo(X(o.e.target) + 3.5, y - 14); g.closePath(); g.fill();
      if (two && read.length) {
        g.strokeStyle = rgba(WHITE, 0.35);
        g.setLineDash([2, 3]);
        g.beginPath(); g.moveTo(X(x), y); g.lineTo(X(read[0]), y); g.stroke();
        g.setLineDash([]);
      }
      g.fillStyle = rgba(x > o.th ? GOLD : WHITE, 1);
      g.beginPath(); g.arc(X(x), y, 4.5, 0, 6.283); g.fill();
      g.strokeStyle = rgba(WHITE, two ? 0.95 : 0.6);
      g.lineWidth = two ? 1.4 : 1;
      read.forEach(function (v) { g.beginPath(); g.arc(X(v), y, two ? 4.5 : 3, 0, 6.283); g.stroke(); });
      g.lineWidth = 1;
    }
  }

  // the landscape of its two Leden (Drempel and the Vonk): each pattern's
  // height V̄, everything else held as it stands. Lower runs deeper.
  function landscape(d) {
    function h(n) {
      return n.within.reduce(function (v, o) {
        return o === d || o.kind !== "duo" ? v : v + o.trouw * field.partner(o, n).e.n;
      }, n.S + 0.5 * n.trouw - n.th);
    }
    var ha = h(d.a), hb = h(d.b);
    return { "00": 0, "10": -ha, "01": -hb, "11": -ha - hb - d.trouw };
  }
  // Its Kamers: a pattern that runs deeper than each one crossing from it is where
  // its Leden come to rest, and every pattern that falls back to it belongs to it;
  // and those the pattern they stand in now can fall back to
  var ONE_AWAY = { "00": ["10", "01"], "10": ["00", "11"], "01": ["00", "11"], "11": ["10", "01"] };
  function kamers(d, V) {
    function falls(k) {
      var lower = ONE_AWAY[k].filter(function (o) { return V[o] < V[k]; });
      return lower.length ? lower.reduce(function (all, o) { return all.concat(falls(o).filter(function (f) { return all.indexOf(f) < 0; })); }, []) : [k];
    }
    return { floors: Object.keys(V).filter(function (k) { return falls(k)[0] === k; }), here: falls(String(d.a.e.n) + String(d.b.e.n)) };
  }
  function patternName(d, k) { return k === "00" ? "both Van" : k === "11" ? "both across" : (k === "10" ? d.a : d.b).name + " across"; }
  function drawLandscape(d) {
    var m = miniCanvas("c-land");
    if (!m) return;
    var g = m.ctx, w = m.w, h = m.h, V = landscape(d), keys = ["00", "10", "01", "11"], floors = kamers(d, V).floors;
    var vs = keys.map(function (k) { return V[k]; }), lo = Math.min.apply(null, vs), hi = Math.max.apply(null, vs);
    if (hi - lo < 0.2) { var c0 = (hi + lo) / 2; lo = c0 - 0.1; hi = c0 + 0.1; }
    // deeper patterns are drawn lower
    var X = { "00": w * 0.13, "10": w * 0.38, "01": w * 0.62, "11": w * 0.87 };
    var Y = function (v) { return 10 + (hi - v) / (hi - lo) * (h - 34); };
    var pos = function (k) { return [X[k], Y(V[k])]; };
    g.strokeStyle = rgba(WHITE, 0.25);
    g.lineWidth = 1;
    [["00", "10"], ["00", "01"], ["10", "11"], ["01", "11"]].forEach(function (p) {
      var A = pos(p[0]), B = pos(p[1]);
      g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.stroke();
    });
    var cur = String(d.a.e.n) + String(d.b.e.n);
    g.font = "11px " + SERIF;
    g.textAlign = "center";
    keys.forEach(function (k) {
      var p = pos(k);
      g.strokeStyle = rgba(k === "11" ? GOLD : WHITE, 0.9);
      g.lineWidth = 2;
      g.beginPath();
      // the floor of a Kamer, between its walls
      if (floors.indexOf(k) >= 0) { g.moveTo(p[0] - 16, p[1] - 9); g.lineTo(p[0] - 16, p[1]); g.lineTo(p[0] + 16, p[1]); g.lineTo(p[0] + 16, p[1] - 9); }
      else { g.moveTo(p[0] - 16, p[1]); g.lineTo(p[0] + 16, p[1]); }
      g.stroke();
      g.lineWidth = 1;
      g.fillStyle = rgba(WHITE, 0.6);
      g.fillText(patternName(d, k), p[0], Math.min(h - 3, p[1] + 14));
    });
    var pc = pos(cur);
    g.fillStyle = rgba(GOLDB, 1);
    g.beginPath(); g.arc(pc[0], pc[1] - 5, 4.5, 0, 6.283); g.fill();
  }

  // the last 30 seconds: its Eigen against its Drempel, and of a Duo the gap
  // between its two Echoes against parity
  function drawTrace(d) {
    var two = d.kind === "duo", c = $("c-trace");
    if (c) c.style.height = (two ? 120 : 64) + "px";
    var m = miniCanvas("c-trace");
    if (!m) return;
    var g = m.ctx, w = m.w, h = m.h, N = 300, cnt = d.xh.length, i;
    var top = { y0: 16, y1: two ? h / 2 - 4 : h - 4 }, bot = { y0: h / 2 + 16, y1: h - 4 };
    var hi = d.th * 1.6, lo = 0;
    for (i = 0; i < cnt; i++) { hi = Math.max(hi, d.xh[i], d.uh[i]); lo = Math.min(lo, d.xh[i], d.uh[i]); }
    var gmax = 0.3;
    for (i = 0; i < d.gap.length; i++) gmax = Math.max(gmax, Math.abs(d.gap[i]));
    var Yx = function (v) { return top.y1 - (v - lo) / (hi - lo || 1) * (top.y1 - top.y0); };
    var Yg = function (v) { return (bot.y0 + bot.y1) / 2 - v / gmax * (bot.y1 - bot.y0) / 2; };
    var X = function (k) { return w - 4 - (cnt - 1 - k) / (N - 1) * (w - 8); };
    g.strokeStyle = rgba(WHITE, 0.35);
    g.setLineDash([3, 4]);
    g.beginPath(); g.moveTo(4, Yx(d.th)); g.lineTo(w - 4, Yx(d.th)); g.stroke();
    if (two) { g.beginPath(); g.moveTo(4, Yg(0)); g.lineTo(w - 4, Yg(0)); g.stroke(); }
    g.setLineDash([]);
    function line(arr, Y, color, dash) {
      g.strokeStyle = color;
      g.lineWidth = 1.4;
      if (dash) g.setLineDash([2, 3]);
      g.beginPath();
      for (var k = 0; k < arr.length; k++) { if (k === 0) g.moveTo(X(k), Y(arr[k])); else g.lineTo(X(k), Y(arr[k])); }
      g.stroke();
      g.setLineDash([]);
      g.lineWidth = 1;
    }
    line(d.uh, Yx, rgba(GOLD, 0.5), true);
    line(d.xh, Yx, rgba(GOLD, 1));
    if (two) line(d.gap, Yg, rgba(WHITE, 0.85));
    g.font = "11px " + SERIF;
    g.textAlign = "left";
    g.fillStyle = rgba(WHITE, 0.6);
    g.fillText("its Eigen, and the Binding it reads, against θ", 6, 11);
    if (two) g.fillText("ΔE, the gap between its Echoes, against parity", 6, h / 2 + 11);
  }

  var SLIGHT = 0.005;   // felt less than this, a part is neither told nor marked
  // the last 30 seconds of a Gevoel: where it stands, against its own Drempel and
  // the Binding it is drawn back to, and a mark for each part it registered,
  // hollow where no Vonk was booked
  function drawMood(n) {
    var m = miniCanvas("c-mood");
    if (!m) return;
    var g = m.ctx, w = m.w, h = m.h, all = n.fh, cnt = all.length, hi = n.gevoel.th, lo = hi, i;
    for (i = 0; i < cnt; i++) { hi = Math.max(hi, all[i][0], all[i][1]); lo = Math.min(lo, all[i][0], all[i][1]); }
    var X = function (ago) { return w - 6 - ago / 30 * (w - 12); };
    var Y = function (v) { return h - 16 - (v - lo) / (hi - lo || 1) * (h - 32); };
    g.lineWidth = 1;
    g.strokeStyle = rgba(WHITE, 0.4);
    g.setLineDash([3, 4]);
    g.beginPath(); g.moveTo(4, Y(n.gevoel.th)); g.lineTo(w - 4, Y(n.gevoel.th)); g.stroke();
    [1, 0].forEach(function (which) {
      g.setLineDash(which ? [2, 3] : []);
      g.strokeStyle = rgba(GOLD, which ? 0.5 : 1);
      g.lineWidth = which ? 1 : 1.6;
      g.beginPath();
      for (i = 0; i < cnt; i++) g[i ? "lineTo" : "moveTo"](X((cnt - 1 - i) / 10), Y(all[i][which]));
      g.stroke();
    });
    g.setLineDash([]);
    g.lineWidth = 1;
    n.feelings.forEach(function (p) {
      var x = X(field.t - p.t), up = p.felt > 0, s = 2 + 5 * (1 - Math.exp(-Math.abs(p.felt) / 0.2)), y = up ? 12 : h - 12, tip = up ? y - s : y + s;
      if (x < 4 || Math.abs(p.felt) < SLIGHT) return;
      g.strokeStyle = g.fillStyle = rgba(up ? GOLDB : WHITE, 0.95);
      g.beginPath(); g.moveTo(x, tip); g.lineTo(x - s * 0.7, y); g.lineTo(x + s * 0.7, y); g.closePath();
      if (p.ahead || p.silent) g.stroke(); else g.fill();
    });
  }

  function row(k, v, cls) { return "<tr" + (cls ? ' class="' + cls + '"' : "") + "><th>" + k + "</th><td>" + v + "</td></tr>"; }

  var panelT = 0, cache = { nodeRs: null, nodeId: null };

  // one button per Relatie, Solo or not: add new ones, drop ended ones, update text in place
  function syncChips(box, items, empty) {
    var have = {}, i, el, keep = {}, id;
    Array.prototype.forEach.call(box.querySelectorAll("[data-view]"), function (b) { have[b.getAttribute("data-view")] = b; });
    for (i = 0; i < items.length; i++) {
      id = String(items[i].id);
      keep[id] = 1;
      el = have[id];
      if (!el) {
        el = document.createElement("button");
        el.className = "chip";
        el.setAttribute("data-view", id);
        box.appendChild(el);
      }
      if (el.textContent !== items[i].text) el.textContent = items[i].text;
    }
    for (id in have) if (!keep[id]) box.removeChild(have[id]);
    var none = box.querySelector(".muted");
    if (!none) { none = document.createElement("span"); none.className = "muted"; box.appendChild(none); }
    none.textContent = empty;
    none.hidden = items.length > 0;
  }

  function updatePanel(force) {
    var now = performance.now();
    if (!force && now - panelT < 150) return;
    panelT = now;
    var P = field.P, i;
    // follow the field: when the watched Relatie is gone, pick a living one
    if (state.follow && (!state.sel || (state.sel.state !== "live" && field.t - state.endedAt > 5))) {
      var best = null, bs = -Infinity;
      for (i = 0; i < field.wholes.length; i++) {
        var dd = field.wholes[i], sc = 2 * dd.e.n + dd.trouw - (field.t - dd.born) / 600;
        if (sc > bs) { bs = sc; best = dd; }
      }
      state.sel = best;
    }
    var n = state.selNode;
    if (n && n.state !== "live" && (n.fade >= P.fadeTime || field.nodes.indexOf(n) < 0)) state.selNode = n = null;
    $("node-card").hidden = !n;
    $("duo-card").hidden = !!n;
    if (n) renderNode(n); else renderRelatie(state.sel);
    var ae = document.activeElement;
    if (ae && ae !== document.body && ae.closest && ae.closest("[hidden]")) $(n ? "n-title" : "k-title").focus();

    // the Telraam
    var Lg = field.ledger, inSolo = 0, inRel = 0;
    for (i = 0; i < field.nodes.length; i++) { var s = field.nodes[i]; if (s.state === "live") inSolo += s.energie || 0; }
    for (i = 0; i < field.wholes.length; i++) inRel += held(field.wholes[i]);
    var cl = field.closure(), ok = Math.abs(cl) < 1e-9 * Math.max(1, field.base);
    $("telraam").innerHTML =
      row(P.gevoel ? "Held within the holders" : "Held by the Zelfs of Solos", inSolo.toFixed(4)) +
      row("Held by the Relaties between them", inRel.toFixed(4)) +
      row("Warmte, as each stretch and Relatie last booked it", field.warmte.toFixed(4)) +
      row("Given by the God · taken up by the Godin", "+" + field.given().toFixed(3) + " · −" + field.takenUp().toFixed(3)) +
      row("ε + T◌ · as it opened, with what was given and taken up", (inSolo + inRel + field.warmte).toFixed(4) + " · " +
        (field.base + field.given() - field.takenUp()).toFixed(4)) +
      row("Winst (+) · Verlies (−), all told", "+" + Lg.winst.toFixed(3) + " · −" + Lg.verlies.toFixed(3)) +
      row("Account", ok ? "closes at every Vonk" : "off by " + cl.toExponential(2), ok ? "ok" : "bad");

    // the field
    var live = 0, alone = 0, rouw = 0, naar = 0, hungry = 0, bound = 0, worn = 0, deepest = 0, counts = {};
    for (i = 0; i < field.nodes.length; i++) {
      var q = field.nodes[i];
      if (q.state !== "live") continue;
      live++; rouw += q.rouw.length;
      if (!q.gevoel) alone++;
      if (Math.abs(q.trouw) < 0.001) worn++;
      if (q.hungers) hungry++;
    }
    for (i = 0; i < field.wholes.length; i++) {
      var wh = field.wholes[i], key = countName(wh.leden.length);
      counts[key] = (counts[key] || 0) + 1;
      deepest = Math.max(deepest, wh.level);
      if (wh.e.n) naar++;
      if (wh.hungers) hungry++;
      if (wh.bound) bound++;
    }
    var gtxt = Object.keys(counts).map(function (k) { return k + (counts[k] > 1 ? " ×" + counts[k] : ""); }).join(", ") || "none now";
    var st = field.stats;
    $("fieldstats").innerHTML =
      (P.gevoel ? row("Holders of a Gevoel", live - alone + (alone ? ", and " + alone + (alone > 1 ? " bodies" : " body") + " alone" : "")) +
        row("Felt: Realisaties · Schokken", st.realisaties + " · " + st.schokken) +
        row("Felt ahead: Liefde · Angst", st.liefde + " · " + st.angst) +
        row("Aims let go, and felt", st.unwatched) : row("Solos", live)) +
      row("The sun: what the God gives", fmt(field.gift, 3) + " Warmte a second to each stretch, " + fmt(P.sun, 3) + " at its highest") +
      row("Warmte the Medium holds", fmt(field.medium(), 2) + " (" + fmt(field.temperature(), 2) + " where the " + ones() + " stand)") +
      row("Their Zelf's Trouw worn below 0.001", worn + " now") +
      row("Relaties between them", field.wholes.length + " (" + naar + " in Naar)") +
      row("By their count of Leden", gtxt) +
      row("Nested", deepest > 1 ? deepest + " deep" : deepest ? "none within another now" : "none now") +
      row("Rouw kept", rouw) +
      row("Vonken", st.vonken + " (Winst " + st.winsten + ", Verlies " + st.verliezen + ")") +
      row("Trajectory switches", st.switches) +
      row("Waiting on Warmte now", hungry) +
      row("Held bound by what a parting lacks", bound + " now") +
      row("Relaties ended", (st.eindes + st.scheidingen + st.partners) + " (Einde " + st.eindes + ", Scheiding " + st.scheidingen + ")") +
      row("Born at a Start", st.born) +
      row("Run for", Math.floor(field.t) + " s") +
      (field.carry ? row("Begun with the old Veld's Rouw", fmt(field.carried, 3) + " Trouw") : "") +
      (field.halted ? row("Halted", esc(field.halted), "bad") : "");
    syncChips($("field-duos"), field.wholes.map(function (d) {
      return { id: d.id, text: plain(d) + " · " + (d.e.n ? "Naar" : "Van") };
    }), "none yet");
    renderLog();
  }

  function setBtn(id, enabled, text) {
    var el = $(id);
    el.disabled = !enabled;
    if (el.textContent !== text) el.textContent = text;
  }

  // its name without the count of its return, for a button
  function plain(o) { return o.name.replace(/·\d+/g, ""); }

  function renderRelatie(d) {
    var card = $("duo-card");
    if (!d) {
      $("k-title").innerHTML = "No Relatie yet";
      $("k-state").textContent = "Each Solo's Trek reaches those it perceives. Watch for a dotted Zin, and for two that answer.";
      card.classList.add("empty");
      return;
    }
    card.classList.remove("empty");
    // two Solos show the landscape between them; a Relatie among them is
    // moved by its own Leden, and more than two have no gap to read
    var t = field.t, ended = d.state !== "live", P = field.P, two = d.kind === "duo";
    function sideOf(lid) { return d.sides[d.leden.indexOf(lid)]; }
    var solos = two && d.a.kind === "solo" && d.b.kind === "solo";
    // a holder is moved by its own two Leden, so it has no landscape with another
    var bare = solos && !d.a.gevoel && !d.b.gevoel;
    card.classList.toggle("larger", !two);
    card.classList.toggle("nested", !bare);
    $("k-title").innerHTML = countName(d.leden.length) + " " + nm(d);
    var across = d.leden.filter(function (lid) { return lid.e.n; }).length;
    var txt = ended ? (d.ended === "lid" ? "Ended with a Lid of it. Those that stay keep it as Rouw."
      : "Ended in " + (d.ended === "scheiding" ? "a Scheiding. " : "an Einde. ") +
      (two ? "Each keeps the other as Rouw." : "Its Leden keep Rouw of it."))
      : "Read as one, " + (d.e.n ? "in Naar" : "at Van") + (d.zs.n ? ", its Zelf holding it" : ", its Zelf not holding it") +
      (across === d.leden.length ? "; " + (two ? "both" : "all") + " its Leden across" : "; " + across + " of its " + d.leden.length + " Leden across") +
      (d.bound ? "; held bound: what meets it from outside cannot give back what it bore away past its Vol"
        : d.e.wait === "hunger" ? "; waiting at its Drempel for Warmte" : d.zs.wait === "hunger" ? "; its Zelf waiting for Warmte"
          : d.e.wait === "balans" ? "; resting at its Drempel" : "") +
      (two ? " · " + TRAJ_NAMES[d.traj] + " (" + d.traj + ")" : "");
    $("k-state").textContent = txt;
    drawSpectrum(d);
    if (bare) drawLandscape(d);
    drawTrace(d);
    var rooms = bare ? kamers(d, landscape(d)) : null, called = function (k) { return patternName(d, k); };
    $("k-numbers").innerHTML =
      (rooms ? row(rooms.floors.length > 1 ? "Its Kamers" : "Its Kamer", rooms.floors.map(called).join(" · ")) +
        (rooms.floors.length > 1 ? row("The one its Leden are in", rooms.here.length > 1 ? "between them" : called(rooms.here[0])) : "") : "") +
      row("Trouw y, one for all it holds", fmtT(d.trouw, 3)) +
      (P.gevoel && !ended && d.read.held ? row("Held: whom it holds most", d.read.held.map(function (set) { return set.map(named).join(" and "); }).join(", or ")) : "") +
      row("What it holds ε, and its Vol pole W", fmt(held(d), 3) + " · " + fmt(P.W)) +
      (d.bore > 0 ? row("Borne away past its Vol: what a parting lacks", fmt(d.bore, 3)) : "") +
      row("Its Eigen · its Drempel", fmt(valueAt(d.e, t)) + " · " + fmt(d.th)) +
      row("Its Leeg · all that holds it", fmt(d.S) + " · " + fmt(field.holdAll(d))) +
      row("Its Tijd", d.tijd.toFixed(2)) +
      row("Traagheid I⁰ · Zelf Echo rate", fmt(d.traagheid) + " · " + fmt(d.eSR)) +
      (d.trajectory ? row("Trajectory · gap · Helling λ",
        TRAJ_NAMES[d.trajectory.symbol] + " " + d.trajectory.symbol + " · " +
        fmt(d.trajectory.gap) + " · " + (d.trajectory.helling === null ? "none yet" : fmt(d.trajectory.helling))) +
        row("Helling Drempel θλ", fmt(d.trajectory.thetaLambda)) : "") +
      row("Wijk its Zelf last read · its Marge", d.Lhat.toFixed(4) + " · " + fmt(d.eta)) +
      (solos ? row("Vertraging " + esc(d.a.name) + "→" + esc(d.b.name) + " · back", field.delta(d.b, d.a).toFixed(2) + " · " + field.delta(d.a, d.b).toFixed(2) + " s") : "") +
      (d.within.length ? row("Itself a Lid of", d.within.length + (d.within.length > 1 ? " Relaties" : " Relatie")) : "") +
      row("Age", Math.floor(t - d.born) + " s");
    var hd;
    if (two) {
      hd = "<tr><th></th>" + d.leden.map(function (lid) { return "<th>" + esc(plain(lid)) + "</th>"; }).join("") + "</tr>";
      [
        ["Vol/Leeg · Leeg S", function (n) { return fmt(n.vol) + " · " + fmt(n.S); }],
        ["Eigen x · Drempel θ", function (n) { return fmt(valueAt(n.e, t)) + " · " + fmt(n.th); }],
        ["Binding read · as it stands", function (n) { return fmt(field.bindingRead(n)) + " · " + fmt(field.standing(n)); }],
        ["Its Echo · rate of the other", function (n) { var side = sideOf(n); return fmt(side.echo) + " · " + fmt(side.rate); }],
        // a Relatie of Leden keeps these two in its Leden
        ["Gewenning · Diepte of it", function (n) { var side = sideOf(n); return n.kind === "solo" ? fmt(side.Z) + " · " + fmt(side.z) : "in its Leden"; }],
        ["Its Zelf holds it", function (n) { return n.zs.n ? "yes" : "no"; }],
        ["Greep J · Tijd", function (n) { return fmt(field.greep(n)) + " · " + n.tijd.toFixed(2); }],
        ["Rouw kept", function (n) { return n.rouw.length; }]
      ].forEach(function (rd) {
        hd += "<tr><th>" + rd[0] + "</th>" + d.leden.map(function (lid) { return "<td>" + rd[1](lid) + "</td>"; }).join("") + "</tr>";
      });
    } else {
      // read as one, its Leden weigh by their Greep
      var whole = d.leden.reduce(function (sum, lid) { return sum + field.greep(lid); }, 0);
      hd = "<tr><th>Lid</th><th>Eigen · θ</th><th>its share</th><th>its Echo of it</th></tr>" + d.leden.map(function (lid) {
        return "<tr><th>" + nm(lid) + "</th><td>" + fmt(valueAt(lid.e, t)) + " · " + fmt(lid.th) + "</td><td>" +
          Math.round(100 * (whole > 0 ? field.greep(lid) / whole : 1 / d.leden.length)) + "%</td><td>" + fmt(sideOf(lid).echo) + "</td></tr>";
      }).join("");
    }
    $("k-members").innerHTML = hd;
    $("k-schrift-a").hidden = $("k-schrift-b").hidden = !solos;
    if (solos) {
      setBtn("k-schrift-a", d.a.state === "live", "Schrift on " + d.a.name);
      setBtn("k-schrift-b", d.b.state === "live", "Schrift on " + d.b.name);
    }
    syncChips($("k-leden"), d.leden.filter(function (lid) { return lid.state === "live"; }).map(function (lid) {
      return { id: lid.id, text: "Read " + plain(lid) };
    }), "");
    $("k-follow").hidden = state.follow;
  }

  function renderNode(n) {
    var live = n.state === "live", t = field.t, x = valueAt(n.e, t);
    $("n-title").innerHTML = nm(n) + (live ? "" : " · Perfectus");
    var aim = !live ? "none" : n.aim ? "Zin, aimed at " + nm(n.aim) + (field.duoOf(n, n.aim) ? ", a Partner" : ", a Vreemdeling") : "Trek, unaimed";
    var wait = n.e.wait === "hunger" ? "at its Drempel, waiting for Warmte" : n.e.wait === "balans" ? "at its Drempel: its Vonk would carry it back" : "";
    $("n-numbers").innerHTML =
      row("Vol/Leeg", fmt(n.vol) + " (Leeg S " + fmt(n.S) + ", its Zelf's Trouw " + fmtT(n.trouw, 3) + ")") +
      row("Eigen x · Drempel θ", fmt(x) + " · " + fmt(n.th) + (n.e.n ? " (Naar)" : " (Van)")) +
      row("Binding read · as it stands", fmt(field.bindingRead(n)) + " · " + fmt(field.standing(n))) +
      row("self-Echo · self-gap", fmt(n.eS) + " · " + fmt(x - n.eS)) +
      row("Traagheid I⁰ · self-Echo rate", fmt(n.traagheid) + " · " + fmt(n.eSR)) +
      row("Its Zelf", (n.zs.n ? (n.trouw < 0 ? "holds it back" : "holds it across") : "does not hold it" + (n.zs.wait === "hunger" ? ": it waits for Warmte to cross" : "")) +
        (Math.abs(n.trouw) < 0.001 ? ", its Trouw worn almost to nothing; " +
          (n.within.some(function (d) { return d.trouw > 0; }) ? "its Leeg and its Relaties hold it" : "its Leeg alone holds it") : "")) +
      row("Marge, read from outside", fmt(field.marge(n))) +
      row("Wijk its Zelf last read", n.Lhat.toFixed(4)) +
      row("Greep J · Tijd", fmt(field.greep(n)) + " · " + n.tijd.toFixed(2)) +
      row("Diepte z", fmt(n.z)) +
      row("Pull", aim) +
      (wait ? row("Now", wait) : "");
    $("n-feels").hidden = !n.gevoel;
    if (n.gevoel) renderGevoel(n);
    if (cache.nodeId !== n.id) { cache.nodeId = n.id; cache.nodeRs = null; $("n-duos").textContent = ""; }
    syncChips($("n-duos"), n.within.map(function (d) {
      return { id: d.id, text: countName(d.leden.length) + " " + plain(d) + " · " + (d.e.n ? "Naar" : "Van") + (d.kind === "duo" ? " · " + TRAJ_NAMES[d.traj] + " (" + d.traj + ")" : "") };
    }), "none");
    var rs = n.rouw.slice(-10).reverse().map(function (r) {
      var of = esc(r.name.replace(/·\d+/g, "")).split(" + ");
      return of.length > 3 ? of.slice(0, 2).join(" + ") + " + " + (of.length - 2) + " more" : of.join(" + ");
    });
    if (n.rouw.length > 10) rs.push('<span class="muted">and ' + (n.rouw.length - 10) + " more</span>");
    var rj = rs.join(", ");
    if (rj !== cache.nodeRs) { cache.nodeRs = rj; $("n-rouw").innerHTML = rj || '<span class="muted">none yet</span>'; }
    setBtn("n-schrift", live, n.e.n ? "Schrift: write it back towards Van" : "Schrift: write it across, towards Naar");
  }

  // What it felt last, what it feels ahead, and what it grew used to
  function renderGevoel(n) {
    var g = n.gevoel, last = null, next = null, used = null, most = 0;
    drawMood(n);
    n.feelings.forEach(function (p) { if (Math.abs(p.felt) < SLIGHT) return; if (p.ahead) next = p; else last = p; });
    function told(p) {
      return p ? (p.silent ? "an aim let go" : feeling(p)) + " " + fmt(p.felt) + ", laid to " + cause(n, p.cause) + ", " + Math.floor(field.t - p.t) + " s ago" : "nothing lately";
    }
    g.knows.forEach(function (k) {
      var s = k.spectra[Object.keys(k.spectra)[0]], of = Math.abs(s.Z) + Math.abs(s.z);
      if (of > most) { most = of; used = k; }
    });
    $("n-gevoel").innerHTML =
      row("Gevoel F · its Drempel", fmt(g.x) + " · " + fmt(g.th)) +
      row("Felt last", told(last)) +
      row("Felt ahead", told(next)) +
      row("On its way to it", g.coming || "nothing now") +
      row("Causes it knows", g.knows.length + (used ? ", most used to the " + (used.way === "+" ? "Winsten" : "Verliezen") + " of " + cause(n, used.of) : "")) +
      row("Aandacht on it 𝒜 · g", fmt(g.aandacht.attention) + " · " + fmt(g.aandacht.gain));
  }

  /* ---------------------------- interaction --------------------------- */
  // a Schrift from outside: a value that carries the Eigen a little past
  // its Drempel the other way; what follows is the Veld's own
  function schrift(n) {
    if (!n || n.state !== "live") return;
    var x = valueAt(n.e, field.t), v = n.e.n ? (n.th - x) - 0.3 : (n.th - x) + 0.3;
    field.schrift(n, v);
  }
  function select(o) {
    if (o.kind === "solo") state.selNode = o;
    else { state.sel = o; state.selNode = null; state.follow = false; }
    updatePanel(true);
  }
  // the Relatie whose line, or else whose outline, passes nearest
  function relatieAt(x, y) {
    var best = field.duoAt(x, y), near = 8, k, i;
    if (best) return best;
    for (k = 0; k < field.many.length; k++) {
      var h = field.many[k].hull || [];
      for (i = 0; i < h.length; i++) {
        var p = h[i], q = h[(i + 1) % h.length], dx = q[0] - p[0], dy = q[1] - p[1];
        var u = clamp(((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1);
        var d = Math.sqrt(Math.pow(p[0] + u * dx - x, 2) + Math.pow(p[1] + u * dy - y, 2));
        if (d < near) { near = d; best = field.many[k]; }
      }
    }
    if (best) return best;
    // within outlines, the innermost there; where that one is read, the next round it
    var round = field.many.filter(function (o) { return o.hull && inside(o.hull, x, y); });
    return round[(round.indexOf(state.selNode ? null : state.sel) + 1) % round.length] || null;
  }
  function inside(h, x, y) {
    var within = false;
    for (var i = 0, j = h.length - 1; i < h.length; j = i++) {
      if ((h[i][1] > y) !== (h[j][1] > y) && x < (h[j][0] - h[i][0]) * (y - h[i][1]) / (h[j][1] - h[i][1]) + h[i][0]) within = !within;
    }
    return within;
  }
  function at(ev) {
    var r = canvas.getBoundingClientRect();
    return [ev.clientX - r.left - canvas.clientLeft, ev.clientY - r.top - canvas.clientTop];
  }
  // a Solo can be moved by hand: dragging it writes its place on the
  // Medium; a press that does not move reads it, as a click does
  var drag = null, handled = null;
  canvas.addEventListener("touchstart", function (ev) {
    if (ev.touches.length !== 1 || !field) return;
    var t = ev.touches[0], r = canvas.getBoundingClientRect();
    // a touch that starts on a Solo moves it, and does not scroll the page
    if (field.nodeAt(t.clientX - r.left - canvas.clientLeft, t.clientY - r.top - canvas.clientTop)) ev.preventDefault();
  }, { passive: false });
  canvas.addEventListener("pointerdown", function (ev) {
    if (ev.button !== 0 || !field || drag) return;
    var p = at(ev), n = field.nodeAt(p[0], p[1]);
    if (!n) return;
    drag = { n: n, id: ev.pointerId, x: p[0], y: p[1], moved: false };
    try { canvas.setPointerCapture(ev.pointerId); } catch (e) { /* the press ended first */ }
  });
  canvas.addEventListener("pointermove", function (ev) {
    var p = at(ev);
    if (!drag) {
      if (ev.pointerType === "mouse")
        canvas.style.cursor = !field ? "default" : field.nodeAt(p[0], p[1]) ? "grab" : relatieAt(p[0], p[1]) ? "pointer" : "default";
      return;
    }
    if (ev.pointerId !== drag.id) return;
    if (!drag.moved && Math.abs(p[0] - drag.x) + Math.abs(p[1] - drag.y) < 6) return;
    var n = drag.n;
    if (n.state !== "live") { drag = null; return; }
    drag.moved = true;
    canvas.style.cursor = "grabbing";
    var f = field.frame();
    field.movePlace(n, (p[0] - f.ox) / f.s - n.dx, (p[1] - f.oy) / f.s - n.dy);
    n.x = f.ox + f.s * (n.hx + n.dx); n.y = f.oy + f.s * (n.hy + n.dy);   // drawn where it now stands, paused or not
  });
  function release(ev) {
    if (!drag || ev.pointerId !== drag.id) return;
    var d = drag;
    drag = null;
    handled = { t: performance.now(), p: at(ev) };
    canvas.style.cursor = "grab";
    if (ev.type === "pointercancel") return;
    if (d.moved) field.movePlace(d.n, d.n.hx, d.n.hy, true);
    if (d.n.state === "live") { state.selNode = d.n; updatePanel(true); }
  }
  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointercancel", release);
  canvas.addEventListener("click", function (ev) {
    var p = at(ev), n;
    // the click that ends a press on a Solo: read or moved above
    if (handled && performance.now() - handled.t < 400 && Math.abs(p[0] - handled.p[0]) + Math.abs(p[1] - handled.p[1]) < 12) return;
    n = field.nodeAt(p[0], p[1]);
    n = n || relatieAt(p[0], p[1]);
    if (n) { select(n); return; }
    state.selNode = null;
    updatePanel(true);
  });

  // a pointer click leaves no focus behind, so Space keeps meaning pause
  function on(id, fn) {
    var el = $(id);
    if (el) el.addEventListener("click", function (ev) { fn(ev); if (ev.detail) el.blur(); });
  }
  on("k-schrift-a", function () { if (state.sel) schrift(state.sel.a); });
  on("k-schrift-b", function () { if (state.sel) schrift(state.sel.b); });
  on("k-follow", function () { state.follow = true; state.sel = null; updatePanel(true); });
  on("n-schrift", function () { schrift(state.selNode); });
  on("n-back", function () { state.selNode = null; updatePanel(true); });
  function chipClick(ev) {
    var el = ev.target && ev.target.closest ? ev.target.closest("[data-view]") : null;
    if (!el) return;
    var id = el.getAttribute("data-view");
    field.nodes.concat(field.wholes).forEach(function (o) { if (String(o.id) === id) select(o); });
  }
  $("k-leden").addEventListener("click", chipClick);
  $("n-duos").addEventListener("click", chipClick);
  $("field-duos").addEventListener("click", chipClick);

  function setRunning(r) {
    state.running = r;
    $("play").textContent = r ? "Pause" : "Play";
    if (!r) { paceShown = ""; $("pace").textContent = ""; }
    if (r) $("reduced").hidden = true;
  }
  on("play", function () { setRunning(!state.running); });
  on("replay", function () {
    newField(true);
    addLog("The same field again, with new Vervorming at every look, and it parts from the last run at its first look.");
  });
  on("newfield", function () { newField(false); });
  Array.prototype.forEach.call(document.querySelectorAll("[data-speed]"), function (btn) {
    btn.setAttribute("aria-pressed", +btn.getAttribute("data-speed") === state.speed ? "true" : "false");
    btn.addEventListener("click", function (ev) {
      if (ev.detail) btn.blur();
      state.speed = +btn.getAttribute("data-speed");
      Array.prototype.forEach.call(document.querySelectorAll("[data-speed]"), function (o) { o.setAttribute("aria-pressed", o === btn ? "true" : "false"); });
    });
  });
  var pending = $("pending");
  function bindSlider(id, digits) {
    var el = $(id), out = $(id + "-v");
    function upd(ev) {
      out.textContent = (+el.value).toFixed(digits);
      if (!ev || !field) return;
      // the viewer is the sun: its strength reaches the living Veld at once
      if (id === "s-sun") { sunChanged = true; return; }
      pending.textContent = "These values open the next field: press Replay or New field.";
    }
    el.addEventListener("input", upd);
    upd();
  }
  // the sliders open at the values this Instantie chose
  var SLIDERS = {
    "s-ups": [1, 2], "s-sun": ["sun", 3], "s-init": ["nInit", 0],
    "s-rho": ["rho", 2], "s-y0": ["y0", 2], "s-w": ["W", 2], "s-reach": ["reach", 2],
    "s-inertia": ["I0", 2], "s-theta-lambda": ["thetaLambda", 2]
  };
  var sunChanged = false;
  // the sun set on release, and while the hand moves it at most a few times a second
  function shine() {
    if (!sunChanged || !field) return;
    sunChanged = false;
    var v = +$("s-sun").value;
    if (v === field.P.sun) return;
    var up = v > field.P.sun;
    field.setSun(v);
    addLog("The sun " + (up ? "shines stronger" : "weakens") + ": at its highest the Veld's God gives each stretch " + fmt(v, 3) + " Warmte a second.");
  }
  setInterval(shine, 250);
  $("s-sun").addEventListener("change", shine);
  function setDefaults() {
    Object.keys(SLIDERS).forEach(function (id) {
      var k = SLIDERS[id][0];
      $(id).value = typeof k === "number" ? k : Sim.opening(state.gevoel)[k];
    });
  }
  function showValues() {
    Object.keys(SLIDERS).forEach(function (id) { $(id + "-v").textContent = (+$(id).value).toFixed(SLIDERS[id][1]); });
  }
  setDefaults();
  Object.keys(SLIDERS).forEach(function (id) { bindSlider(id, SLIDERS[id][1]); });

  // presets: the same field again under other values, with Gevoel in it where it is
  // on, those of `felt` then. Characters, not Octaven
  var PRESETS = {
    instantie: { v: {}, note: "The values this page opens with." },
    deep: {
      v: { "s-rho": 0.45, "s-y0": 1.2, "s-w": 0.4 },
      felt: { "s-rho": 0.36, "s-y0": 0.8, "s-w": 0.3 },
      note: "Every Relatie opens deep, and each Vonk moves its Trouw far: bonds are quick to grow, quick to bear and quick to go."
    },
    crowd: {
      v: { "s-init": 24, "s-reach": 0.25 },
      note: "Many Solos, each reaching only those near it."
    }
  };
  Array.prototype.forEach.call(document.querySelectorAll("[data-preset]"), function (btn) {
    btn.addEventListener("click", function (ev) {
      if (ev.detail) btn.blur();
      var p = PRESETS[btn.getAttribute("data-preset")], v = state.gevoel && p.felt || p.v;
      setDefaults();
      Object.keys(v).forEach(function (id) { $(id).value = v[id]; });
      showValues();
      $("preset-note").textContent = btn.textContent + ". " + p.note;
      newField(true);
      addLog("The same field again, as " + btn.textContent + ".");
    });
  });

  // The Gevoel switch: the same field again, everyone in the same place, and of
  // the viewer's settings only those moved that a field that feels opens with
  // otherwise. What a Relatie holds within it is set at its birth, so no living
  // Veld takes a Gevoel in
  function showGevoel() { $("gevoel").setAttribute("aria-pressed", state.gevoel ? "true" : "false"); }
  on("gevoel", function () {
    var was = Sim.opening(state.gevoel), now = Sim.opening(!state.gevoel);
    state.gevoel = !state.gevoel;
    showGevoel();
    Object.keys(SLIDERS).forEach(function (id) { var k = SLIDERS[id][0]; if (was[k] !== now[k]) $(id).value = now[k]; });
    showValues();
    $("preset-note").textContent = "";
    newField(true);
    if (state.gevoel) state.selNode = field.nodes[0];
    addLog(state.gevoel ? "The same field again, each Solo now the Duo of a body and its Gevoel. Tap one to read what it feels, and what moved it."
      : "The same field again, its Vonken felt by no one.");
    updatePanel(true);
  });
  showGevoel();

  document.addEventListener("keydown", function (ev) {
    if (ev.key !== " " || ev.repeat || ev.altKey || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
    if (ev.target !== document.body && ev.target !== canvas) return;
    var r = canvas.getBoundingClientRect();
    if (r.bottom < 0 || r.top > window.innerHeight) return;
    ev.preventDefault();
    setRunning(!state.running);
  });

  if (window.ResizeObserver) new ResizeObserver(function () { resize(); }).observe(canvas);
  window.addEventListener("resize", resize);

  /* ------------------------------- loop ------------------------------- */
  // each frame runs every event that falls within it, at its own moment;
  // the length of a frame changes no event of the Veld
  var last = performance.now(), pace = 1, paceShown = "", quiet = 0, warming = 0, warmPaint = false;
  function frame(now) {
    var dt = Math.min(0.1, Math.max(0, (now - last) / 1000)), simDt = 0;
    last = now;
    if (warming > 0) {
      // paint the controls and an answer to input before asking the device to warm the field
      if (warmPaint) {
        warmPaint = false;
      } else {
        // the seconds it starts in, passed as fast as this device runs them without holding a frame
        var began = performance.now();
        while (warming > 0 && field.nodes.length && performance.now() - began < WARM_BUDGET) {
          field.advance(Math.min(0.1, warming));
          warming = warming > 0.1 ? warming - 0.1 : 0;
        }
        field.settle();
        if (!field.nodes.length) warming = 0;
        field.events = [];
      }
    } else if (state.running && dt > 0) {
      // in steps of a tenth of a second, so every Lezing is read as often as at
      // 1x; when a frame's budget is spent, the Veld runs slower than asked
      var fast = quiet > QUIET ? Math.min(PASS_MOST, PASS * Math.pow(2, Math.floor(quiet - QUIET))) : 0;
      var passing = fast > state.speed, from = field.stirredAt;
      var want = dt * (passing ? fast : state.speed), t0 = performance.now();
      while (simDt < want - 1e-9) {
        var step = Math.min(0.1, want - simDt);
        field.advance(step);
        simDt += step;
        // it passes on only to the next thing that happens, and shows that at its own pace
        if (passing && field.stirredAt !== from) break;
        if (performance.now() - t0 > 12) break;
      }
      field.settle();
      quiet = field.stirredAt === from && field.nodes.length ? quiet + dt : 0;
      if (passing) pace = state.speed;
      else pace = 0.9 * pace + 0.1 * simDt / dt;
      // one that stays quiet at the greatest speed of all waits for the sun where it
      // hungers; and where it rests so long that no misreading moves it, for a hand
      var shown = passing && quiet ? "a quiet stretch, passed at " + String(fast).replace(/\B(?=(\d{3})+$)/g, ",") + "×" +
        (fast < PASS_MOST ? "" : field.hungeredAt > field.stirredAt ? ". What is left hungers: raise the sun"
          : quiet > RESTS ? ". What is left rests: a Schrift moves it" : "") :
        state.speed > 1 && pace < 0.85 * state.speed ? "running at " + Math.round(pace) + "×" : "";
      if (shown !== paceShown) { paceShown = shown; $("pace").textContent = shown; }
    }
    // the Veld's turning: once every Solo has ended it rests in Stilte, and
    // after a pause a new Veld begins with the old one's Rouw as its Trouw
    if (!field.nodes.length && !warming) {
      if (!state.turn) {
        state.turn = { t: 0, shown: 0 };
        addLog("Every Solo has ended. What they learned rests in Stilte, keeping " + fmt(field.turning(), 3) + " Trouw.");
      }
      state.turn.shown += dt;
      if (state.running) state.turn.t += dt;
      if (state.turn.t >= TURN) { state.carry = field.turning(); newField(false, true); }
    }
    if (state.genus && state.running && (state.genus.t += dt) >= GENUS) state.genus = null;
    consume();
    for (var k = 0; k < field.wholes.length; k++) drainSparks(field.wholes[k], false);
    for (k = 0; k < field.nodes.length; k++) drainSparks(field.nodes[k], false);
    stepEffects(Math.min(simDt, dt * 4));      // marks fade at a pace the eye can follow
    draw();
    updatePanel(false);
    if (state.selNode && state.selNode.gevoel && !embedded) drawMood(state.selNode);
    if (state.selNode === null && state.sel && !embedded) {
      drawSpectrum(state.sel); drawTrace(state.sel);
      if (!$("duo-card").classList.contains("nested")) drawLandscape(state.sel);
    }
    requestAnimationFrame(frame);
  }

  setRunning(state.running);
  if (reduce) $("reduced").hidden = false;
  newField(false);
  updatePanel(true);
  requestAnimationFrame(frame);

  // for tests: the running field
  window.VeldPage = { field: function () { return field; }, state: state, countName: countName };
})();
