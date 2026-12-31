/* =====================================================================
   The Veld in Motion, run by Surtalogi.

   Everything that happens in the Veld happens in a Surtalogi Veld, run as
   Formal Structure writes it: looks, crossings and Schriften, each at its
   own moment; forming, Einde, Scheiding, Start, Rouw and the Veld's turning;
   its Medium keeping Warmte stretch by stretch under a sun whose strength
   the viewer sets, a covenant on what the Veld's God gives.

   This module is the page's window onto it. It opens the Veld from the
   page's settings, reads it after every advance, and hands the page what it
   draws: a view of every Relatie, a Solo, a Duo or one of three Leden and
   more, each of whose Leden may be a Relatie in turn, and the events the
   Veld recorded. It moves nothing in the Veld but by a Schrift or a
   covenant. Where it places a node on the canvas and how it frames them are
   the page's own drawing, read by nothing in the Veld.
   ===================================================================== */
import { open } from "../Surtalogi/src/index.js";
import { SpeelgoedWet } from "../Surtalogi/src/wetten/speelgoed.js";

const SPECTRUM = "Band";
const Y0 = 2.2;
const S0 = 0.42;
// Its Quantum, y_q: the least Trouw a Vonk of this Veld moves. Small against
// every Trouw it holds, so a bond holds many and wears by a share.
const YQ = 0.001;
const whole = (trouw) => Math.max(1, Math.round(trouw / YQ)) * YQ;

// The values this Instantie opens with (Formal Structure, Open quantities).
// No Octaaf document gives these numbers; they are characters of the page.
// Its Warmte stands in a few wide stretches, and its sun passes over them by day.
// What the sun gives bounds how many Solos the Veld holds: where many draw on
// it their Winsten wait, and where few are left it warms again. A Solo that its
// Relaties carry across while its own Zelf stands apart gains Trouw at each
// crossing and bears none of it away, so a last one can stand deep, and its Zelf
// joins only once the Medium pays 1 + rho times that Trouw. An emptied stretch
// warms towards sun / (pi * capacity * takeUp), 26 here, and so pays for one 19
// deep; the deepest of sixteen hours of Veld time stood at 1.9. A gap that
// passes through Leven leaves its Trouw weaker by rho squared of it, so a Veld
// that misreads much wears out, and so does one whose newborns open at little.
// With these values 4 of 28 fields died out within half an hour. So the Veld can
// die out and turn, and a last Solo, which nothing else reads, crosses again at
// a misread of its own Zelf. A weaker sun lowers that ceiling.
export const DEFAULTS = {
  rho: 0.35, y0: 0.8, W: 0.5, reach: 0.5, sun: 0.025, ups: [0.12, 0.152],
  nInit: 12, thetaNew: 0.42, kMed: 0.05, stretch: 0.5, even: 3, capacity: 1, g: 0.6, takeUp: 0.0003,
  theta: [0.44, 0.56], vol: [0.15, 0.45], volNew: 0.43, D: [1.2, 1.8], t0: [0.8, 1.0],
  lam0: [3.0, 4.0], I0: 0.32, upsR: [0.02, 0.04], lean: [0.2, 0.6], gR: [0.3, 0.7],
  thetaA: [0.15, 0.22], etaA: [0.06, 0.1], thetaPi: [0.08, 0.12], thetaLambda: 0.12,
  Tt: 3.5, ageMed: 120, tauM: 0.7, beta: 0.05, alpha: 0.3,
  duoTheta: 0.35, duoLeeg: 0.025, duoUps: [0.064, 0.096], duoPi: [0.34, 0.34], duoA: [0.15, 0.22],
  day: 120, dawn: 0, speed: 1, fadeTime: 2.5
};

// The same field with a Gevoel in each: every one that opened a Solo is then the
// Duo of a body and its Gevoel, met, reading and read as one, by the same rules
// (Formal Structure, Gevoel and Aandacht). These values stand in for those above.
// What a holder holds of itself lifts its two Leden to about its Drempel: there a
// Realisatie carries it across, and a Schok back. A Gevoel stands well past its own
// Drempel, since close past it each look at itself wears much of it away. A body
// stands as near its own as a Solo does and misreads as one, so one that its Gevoel has
// left crosses again or ends: with its Leeg further short it stood at Van for hours. It
// holds itself by little, so that what is felt can carry its holder: one as deep as a
// newborn Solo kept its field alive, and crossed and felt a quarter as often.
export const FELT = {
  gevoel: true, rho: 0.29, y0: 0.6, W: 0.25, ups: [0.065, 0.065], thetaNew: 0.39, kMed: 0.09,
  theta: [0.48, 0.58], vol: [0.12, 0.2], volNew: 0.36, duoUps: [0.3, 0.3],
  delta0: 0.5, pi0: 0.6, gWithin: 0.25, aandacht: { theta: 3, gain: 0.06 },
  within: { D: 0.75, t0: 0.8, upsR: 0.03, lean: 0.4, gR: 0.5, thetaA: 0.02, etaA: 0.08, thetaPi: 0.05 },
  body: { drempel: 0.4, leeg: 0.25, trouw: 0.25, lam0: 3, ups: 0.152 },
  feels: { drempel: -0.71, leeg: -0.28, trouw: 0.18, lam0: 6, ups: 0.26 }
};
export const opening = (gevoel) => (gevoel ? { ...DEFAULTS, ...FELT } : DEFAULTS);

// What the sun gives through its day, from rising over its highest to setting,
// and nothing at night. It moves in steps, each a covenant on what the Veld's
// God gives; a day of 0 seconds holds it at its highest.
export const HOURS = 24;
export function giftAt(P, t) {
  if (!(P.day > 0)) return P.sun;
  const hour = Math.floor(HOURS * t / P.day) + 0.5;
  return P.sun * Math.max(0, Math.sin(2 * Math.PI * (hour / HOURS + P.dawn)));
}

const RECORD_KINDS = ["look", "zelf look", "vonk", "switch", "wait", "forming", "einde", "scheiding", "start"];

// What a viewer sees happen, beside an Eigen's crossing: the moment of the last
// one is a Lezing the page keeps its pace by.
const STIRS = new Set(["switch", "forming", "einde", "scheiding", "start"]);

const pick = (range, unit) => range[0] + (range[1] - range[0]) * unit;
const pos = (v) => (v > 0 ? v : 0);

// Fixed by its place in the room and the field's number: nothing in an
// opening is drawn by chance (Formal Structure, Running a Veld).
function unit(index, k, layout) {
  const v = Math.sin((index + 1) * 12.9898 + k * 78.233 + layout * 37.719) * 43758.5453;
  return v - Math.floor(v);
}
function halton(i, base) {
  let f = 1;
  let r = 0;
  while (i > 0) {
    f /= base;
    r += f * (i % base);
    i = Math.floor(i / base);
  }
  return r;
}

export function valueAt(s, t) {
  if (s.wait) return s.th;
  return s.target + (s.x0 - s.target) * Math.exp(-(t - s.t0) / s.T);
}
// What a Relatie holds, ε: read from the Veld, each Trouw once.
export function held(d) {
  return d.energie ?? 0;
}

// A place in the field's square, moved into a circle of the same room.
function inRound(x, y, w, h, m) {
  const u = (2 * x - w) / (w - 2 * m);
  const v = (2 * y - h) / (h - 2 * m);
  const r = (Math.min(w, h) - 2 * m) / Math.sqrt(Math.PI);
  return [w / 2 + r * u * Math.sqrt(1 - v * v / 2), h / 2 + r * v * Math.sqrt(1 - u * u / 2)];
}

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
// What stands within a holder is named after it, by the page as by the engine.
const WITHIN = /·(body|Gevoel)$/;

export class Field {
  constructor(opts = {}) {
    this.P = { ...opening(opts.params?.gevoel), ...(opts.params ?? {}) };
    this.W = opts.width || 900;
    this.H = opts.height || 600;
    this.carry = +opts.carry || 0;
    this.layout = opts.seed || 1;
    this.round = !!opts.round;   // seen through a round glass
    this.reset();
  }

  declaration() {
    const P = this.P;
    const asp = this.W / this.H;
    this.bw = asp >= 1 ? Math.min(asp, 2) : 1;
    this.bh = asp >= 1 ? 1 : Math.min(1 / asp, 2);
    const relaties = [];
    for (let i = 0; i < P.nInit; i += 1) {
      const u = (k) => unit(i, k, this.layout);
      const m = 0.1;
      const offset = this.layout * 7;
      let x = m + halton(i + 1 + offset, 2) * (this.bw - 2 * m);
      let y = m + halton(i + 1 + offset, 3) * (this.bh - 2 * m);
      if (this.round) [x, y] = inRound(x, y, this.bw, this.bh, m);
      const v = pick(P.vol, u(1));
      const leeg = S0 * (1 - v);
      relaties.push({
        naam: LETTERS.charAt(i % 26) + (i >= 26 ? String(Math.floor(i / 26) + 1) : ""),
        kind: "Solo",
        octaaf: "Veld",
        leden: [],
        plaats: { x, y },
        waarden: {
          D: pick(P.D, u(2)), t0: pick(P.t0, u(3)), lam0: pick(P.lam0, u(4)), I0: P.I0,
          ups: pick(P.ups, u(5)), upsR: pick(P.upsR, u(6)), lean: pick(P.lean, u(7)),
          gR: pick(P.gR, u(8)), thetaA: pick(P.thetaA, u(9)), etaA: pick(P.etaA, u(10)),
          thetaPi: pick(P.thetaPi, u(11)), thetaLambda: P.thetaLambda
        },
        spectra: {
          [SPECTRUM]: {
            // its Eigen at rest where its Leeg puts it; its Zelf in Trek, at Van
            eigen: leeg, drempel: pick(P.theta, u(12)), leeg, trouw: whole(Y0 * v),
            zelfEigen: 0, zelfEcho: leeg, joined: false
          }
        }
      });
    }
    const lids = P.gevoel ? [this.lid(P.body), this.lid(P.feels)] : null;
    const mid = (range) => (range[0] + range[1]) / 2;
    const duoValues = {
      t0: mid(P.t0), lam0: mid(P.lam0), I0: P.I0, ups: mid(P.ups), upsR: mid(P.upsR), lean: mid(P.lean),
      gR: mid(P.gR), thetaA: mid(P.thetaA), etaA: mid(P.etaA), thetaPi: mid(P.thetaPi),
      thetaLambda: P.thetaLambda
    };
    const within = { delta0: P.delta0, pi0: P.pi0, g: P.gWithin };
    return {
      octaven: [{
        naam: "Veld",
        wet: SpeelgoedWet,
        spectra: [SPECTRUM],
        vervorming: { shape: "normal" },
        waarden: {
          rho: P.rho, gZ: 0.08, gz: 0.08, kZ: 0.02, kz: 0.03, zeta: 1, alpha: P.alpha,
          Tt: P.Tt, beta: P.beta, kMed: P.kMed, ageMed: P.ageMed, S0, Y0, yq: YQ
        },
        vorming: { y0: whole(P.y0), drempel: P.duoTheta * P.y0, leeg: P.duoLeeg, waarden: { ...duoValues, ups: mid(P.duoUps), thetaPi: mid(P.duoPi), thetaA: mid(P.duoA) } },
        start: {
          W: whole(P.W), thetaNew: P.thetaNew, step: 0.05,
          nieuw: {
            drempel: mid(P.theta), leeg: S0 * (1 - P.volNew), trouw: whole(Y0 * P.volNew), zelfEigen: 0,
            ...(lids
              ? { waarden: { ...duoValues, ...within }, body: lids[0], gevoel: lids[1] }
              : { waarden: { D: mid(P.D), ...duoValues } })
          }
        },
        ...(lids ? { aandacht: P.aandacht } : {}),
        ...(this.carry ? { stilte: { [SPECTRUM]: this.carry } } : {}),
        god: { gift: giftAt(P, 0) },
        godin: { takeUp: P.takeUp },
        medium: {
          naam: "Medium", axes: ["x", "y"], tauM: P.tauM, speed: P.speed, reach: P.reach, warmte: 1,
          field: {
            // at most three stretches along its longer side, whatever its shape,
            // so a wide field holds no more Warmte: the last reaches its edge
            size: P.stretch,
            extent: { x: [0, Math.min(this.bw, 3 * P.stretch)], y: [0, Math.min(this.bh, 3 * P.stretch)] },
            even: P.even, capacity: P.capacity, g: P.g
          }
        }
      }],
      relaties: lids ? relaties.flatMap((solo) => this.holder(solo, lids, within)) : relaties
    };
  }

  // One of the two Leden of a holder, as every holder of this field has it.
  lid({ drempel, leeg, trouw, lam0, ups }) {
    const { within, I0, thetaLambda } = this.P;
    return { drempel, leeg, trouw, zelfEigen: trouw, waarden: { ...within, lam0, ups, I0, thetaLambda } };
  }

  // A Solo of the opening as a holder: the Duo of a body, which stands where that
  // Solo stood, and its Gevoel, each at rest with the other across.
  holder({ naam, octaaf, plaats, waarden: { D, ...waarden }, spectra }, lids, within) {
    const { eigen, ...own } = spectra[SPECTRUM];
    const [body, gevoel] = lids.map(({ waarden: values, ...band }, k) => {
      const rests = band.leeg + band.trouw + own.trouw;
      return {
        naam: `${naam}·${k ? "Gevoel" : "body"}`, kind: k ? "Gevoel" : "Solo", octaaf, leden: [], waarden: values,
        ...(k ? {} : { plaats }), spectra: { [SPECTRUM]: { ...band, eigen: rests, zelfEcho: rests, joined: true } }
      };
    });
    const reads = (lid) => ({ echo: lid.spectra[SPECTRUM].eigen, Z: 0, z: 0 });
    return [body, gevoel, {
      naam, kind: "Duo", octaaf, leden: [body.naam, gevoel.naam], waarden: { ...waarden, ...within },
      spectra: { [SPECTRUM]: { ...own, zijden: { [body.naam]: reads(gevoel), [gevoel.naam]: reads(body) } } }
    }];
  }

  reset() {
    this.veld = open(this.declaration());
    this.gift = giftAt(this.P, 0);
    this.records = [];
    // only the kinds this page reads: the Veld builds no record nobody takes
    for (const kind of RECORD_KINDS) this.veld.onRecord((record) => this.take(record), kind);
    this.t = 0;
    this.views = new Map();
    this.nodes = [];   // every Solo
    this.wholes = [];  // every Relatie of Leden, inner before outer
    this.duos = [];    // those of two, drawn as a line
    this.many = [];    // those of three and more, drawn as an outline
    this.events = [];
    this.looks = [];
    this.nextId = 1;
    this.ledger = { winst: 0, verlies: 0 };
    this.stats = {
      looks: 0, zlooks: 0, vonken: 0, winsten: 0, verliezen: 0, switches: 0,
      hunger: 0, balans: 0, bound: 0, paid: 0,
      relaties: 0, eindes: 0, scheidingen: 0, partners: 0, starts: 0, born: 0,
      perfectus: 0, schriften: 0,
      realisaties: 0, schokken: 0, liefde: 0, angst: 0, unwatched: 0, parted: 0
    };
    this.carried = this.carry;
    this.left = 0;
    this.stirredAt = 0;
    this.hungeredAt = 0;
    this.sync(0);
    this.records = [];
    this.place(0);
  }

  // --- reading the Veld --------------------------------------------------------

  sync(dt) {
    const read = this.veld.read();
    this.snapshot = read.octaven.Veld.snapshot;
    this.base = this.snapshot.telraam;
    const relaties = read.relaties;
    // inner first: a Lid holds fewer Solos than what it is a Lid of
    const inner = Object.entries(relaties).sort(([, a], [, b]) => a.solos.length - b.solos.length);
    for (const [name, r] of inner) {
      // what stands within a holder is read with that holder
      if (r.kind === "Gevoel" || (r.within && r.state === "live")) continue;
      if (r.leden.length === 0 || r.gevoel) this.syncNode(name, r, dt, relaties[r.gevoel], relaties[r.body]);
      else this.syncWhole(name, r, dt);
    }
    for (const view of this.views.values()) {
      if (relaties[view.name] || view.state !== "live") continue;
      if (view.kind === "solo") view.state = "departing";
      else this.over(view, "einde", this.t);
    }
    for (const [name, view] of this.views) {
      if (view.state === "gone" || (view.state === "ended" && this.t - view.endedAt > 60)) this.views.delete(name);
      view.within = (view.lidVan ?? []).map((n) => this.views.get(n)).filter((d) => d && d.state === "live");
      view.aim = this.viewOf(view.aimName);
    }
    this.list();
  }

  // The view of one by its name. A holder's body and its Gevoel are drawn as that
  // holder, and a body its Gevoel has left goes on in the view its holder had.
  viewOf(name) {
    return name ? this.views.get(name) ?? this.views.get(name.replace(WITHIN, "")) ?? null : null;
  }

  // What stands, by how it is drawn.
  list() {
    this.nodes = [...this.views.values()].filter((v) => v.kind === "solo" && v.state !== "gone");
    this.wholes = [...this.views.values()].filter((v) => v.kind !== "solo" && v.state === "live")
      .sort((a, b) => a.solos.length - b.solos.length);
    this.duos = this.wholes.filter((v) => v.kind === "duo");
    this.many = this.wholes.filter((v) => v.kind === "many");
  }

  // What every view reads alike, whatever its count.
  syncAny(v, r) {
    const b = r.spectra[SPECTRUM];
    v.read = r;
    v.th = b.drempel;
    v.e = { x0: b.eigen, t0: this.t, target: b.bindingRead, T: 1, th: b.drempel, n: b.pole, wait: b.wait };
    v.zs = { x0: b.zelfEigen, t0: this.t, target: b.zelfEigen, T: 1, th: 0.5 * b.trouw, n: b.zelfPole, wait: b.zelfWait };
    v.hungers = b.hungers;
    v.trouw = b.trouw;
    v.S = b.leeg;
    v.vol = b.trouw / Y0;
    v.eS = b.zelfEcho;
    v.eSR = b.zelfEchoRate;
    v.traagheid = r.traagheid;
    v.energie = b.energie;
    v.z = r.diepte;
    v.rouw = r.rouw.map((ro) => ({ name: ro.of, y: ro.spectra[SPECTRUM].trouw, ang: 6.283 * unit(ro.endedAt * 7.1, 3, ro.of.length) }));
    v.tijd = r.tijd;
    v.Lhat = b.wijk;
    v.eta = b.eta;
    v.traj = b.trajectory?.symbol ?? "'";
    v.trajectory = b.trajectory;
    v.aimName = b.zin;
    v.lidVan = r.lidVan;
    v.temperature = r.temperature;
    v.hist.push({ t: this.t, x: b.eigen });
    while (v.hist.length > 2 && v.hist[1].t < this.t - 6) v.hist.shift();
  }

  syncNode(name, r, dt, gevoel, body) {
    let n = this.viewOf(name);
    // one that came and went between two readings is never drawn
    if (!n && r.state !== "live") return;
    if (!n) {
      const id = this.nextId++;
      const u = (k) => unit(id, k + 40, 0);
      n = {
        kind: "solo", id, name, hx: r.plaats.x, hy: r.plaats.y, x: 0, y: 0, dx: 0, dy: 0,
        born: this.t, state: "live", fade: 0, r: 0, R: 0, flash: 0, zPulse: 0, lookPulse: 0, zflash: 0,
        sparkW: 0, sparkV: 0, hist: [], feelings: [], fh: [], fT: 0,
        w1: 0.13 + 0.12 * u(1), w2: 0.11 + 0.12 * u(2), p1: 6.283 * u(3), p2: 6.283 * u(4), spin: 6.283 * u(5)
      };
      this.views.set(name, n);
    }
    if (r.state !== "live") {
      // of a holder that ended, its body may go on under its own name
      if (n.name === name && n.state === "live") n.state = "departing";
      return;
    }
    n.name = name;
    if (!n.dragging) {
      n.hx = r.plaats.x;
      n.hy = r.plaats.y;
    }
    n.carriedBy = r.carriedBy;
    this.syncAny(n, r);
    n.gevoel = gevoel ? this.syncGevoel(n, r, dt, gevoel, body) : null;
  }

  // Its Gevoel: where that stands, against its own Drempel and against the
  // Binding it is drawn back to; how fast, by its Tijd against its holder's; and
  // how much of its holder's Eigen its body gives. Its last half minute is kept,
  // with all it registered in it.
  syncGevoel(n, r, dt, gevoel, body) {
    const b = gevoel.spectra[SPECTRUM];
    n.fT += dt;
    while (n.fT >= 0.1) {
      n.fT -= 0.1;
      n.fh.push([b.eigen, b.bindingRead]);
      if (n.fh.length > 300) n.fh.shift();
    }
    while (n.feelings.length && n.feelings[0].t < this.t - 30) n.feelings.shift();
    // what it holds is held within it too, each Trouw once
    n.energie += b.energie + body.spectra[SPECTRUM].energie;
    const both = body.greep + gevoel.greep;
    return {
      x: b.eigen, th: b.drempel, rests: b.bindingRead, wears: gevoel.tijd / r.tijd,
      knows: gevoel.knows, coming: r.onItsWay.length, aandacht: r.aandacht[SPECTRUM],
      share: both > 0 ? body.greep / both : 0.5
    };
  }

  // What it felt and has not worn off, above and beneath: its Gevoel stands that
  // much over and under where it would stand had it felt nothing. Apart from what
  // a Vonk moved stands what none did, felt ahead of it or as an aim let go.
  mood(n) {
    const sums = { felt: [0, 0], unbooked: [0, 0] };
    for (const { t, felt, ahead, silent } of n.feelings) {
      const left = felt * Math.exp(-(this.t - t) / n.gevoel.wears);
      sums[ahead || silent ? "unbooked" : "felt"][left > 0 ? 0 : 1] += Math.abs(left);
    }
    return sums;
  }

  // A Relatie of Leden, read as one: of two, a line between them; of three and
  // more, an outline round every Solo within it. A Lid may be a Relatie in
  // turn, standing at the middle of its own Leden.
  syncWhole(name, r, dt) {
    let d = this.views.get(name);
    const b = r.spectra[SPECTRUM];
    if (!d && r.state !== "live") return;
    if (!d) {
      d = {
        kind: r.leden.length === 2 ? "duo" : "many", id: this.nextId++, name, born: this.t, state: "live",
        x: 0, y: 0, hx: 0, hy: 0, r: 2, R: 4, hist: [],
        gap: [], xh: [], uh: [], gapT: 0, traj: "'",
        sparkW: 0, sparkV: 0, flash: 0, zflash: 0, bound: false
      };
      // its Leden never change, and each stands while it stands
      d.leden = r.leden.map((lid) => this.viewOf(lid));
      d.solos = [...new Set(r.solos.map((lid) => this.viewOf(lid)))];
      [d.a, d.b] = d.leden;
      d.level = 1 + Math.max(...d.leden.map((lid) => lid.level ?? 0));
      this.views.set(name, d);
    }
    if (r.state !== "live") {
      if (d.state === "live") this.over(d, "einde", this.t);
      return;
    }
    d.state = "live";
    this.syncAny(d, r);
    // each Lid's side in the order of its Leden: a name can pass from a holder to
    // its body
    d.sides = r.leden.map((lid) => b.sides[lid]);
    d.bore = r.bore;
    d.joined = b.joined;
    if (d.bound && this.t - d.boundAt > 3) d.bound = false;
    const two = d.kind === "duo";
    d.gapT += dt;
    while (d.gapT >= 0.1) {
      d.gapT -= 0.1;
      d.xh.push(b.eigen);
      d.uh.push(b.bindingRead);
      if (two) d.gap.push(b.trajectory.gap);
      for (const past of [d.gap, d.xh, d.uh]) if (past.length > 300) past.shift();
    }
  }

  // A record as it comes, kept until the page reads it; what a viewer would see
  // happen is noted at once, so a quiet stretch can be passed up to that moment.
  take(record) {
    this.records.push(record);
    const crossing = record.kind === "vonk" && !record.what.wear && record.what.which !== "zelf";
    if (crossing || STIRS.has(record.kind)) this.stirredAt = record.moment;
    if (record.kind === "wait" && record.what.cause === "hunger") this.hungeredAt = record.moment;
  }

  // What the Veld recorded, as the page reads it.
  translate() {
    const records = this.records;
    this.records = [];
    for (const r of records) {
      const owner = this.viewOf(r.relatie);
      const what = r.what ?? {};
      // what a holder's own Leden do is its inside: booked, and told of no Solo
      const inside = owner !== null && owner.name !== r.relatie && WITHIN.test(r.relatie);
      switch (r.kind) {
        case "look": {
          this.stats.looks += 1;
          const to = this.viewOf(what.at);
          if (owner && what.felt) this.register(owner, what.felt, r.moment);
          if (owner && to && to !== owner) {
            this.looks.push({ from: owner, to, t: r.moment });
            owner.lookPulse = 1;
          }
          break;
        }
        case "zelf look":
          this.stats.zlooks += 1;
          if (owner && !inside) owner.zPulse = 1;
          break;
        case "vonk": {
          if (!owner) break;
          const parts = what.parts ?? [];
          let net = 0;
          for (const part of parts) {
            net += part.energie;
            const bound = this.viewOf(part.binding);
            if (part.energie > 0) {
              this.ledger.winst += part.energie;
              if (bound) bound.sparkW = (bound.sparkW ?? 0) + part.energie;
            } else {
              this.ledger.verlies -= part.energie;
              if (bound) bound.sparkV = (bound.sparkV ?? 0) - part.energie;
            }
          }
          this.stats.vonken += 1;
          if (net > 0) this.stats.winsten += 1;
          else if (net < 0) this.stats.verliezen += 1;
          if (what.wear || what.switch || inside) break;
          const which = what.which === "zelf" ? "zs" : "e";
          if (which === "e") owner.flash = 1;
          else owner.zflash = 1;
          this.events.push({ kind: "vonk", owner, which, up: what.direction > 0, T: net, cause: what.cause });
          break;
        }
        case "switch": {
          this.stats.switches += 1;
          if (owner && !inside) {
            const T = (what.parts ?? []).reduce((sum, part) => sum + part.energie, 0);
            this.events.push({
              kind: "switch",
              rel: owner,
              name: what.switch,
              from: what.from,
              to: what.to,
              symbol: what.symbol,
              up: T > 0,
              T
            });
          }
          break;
        }
        case "wait": {
          if (!owner || inside) break;
          const which = what.which === "zelf" ? "zs" : "e";
          if (what.cause === "hunger") {
            this.stats.hunger += 1;
            this.events.push({ kind: "hunger", owner, which });
          } else if (what.cause === "balans") {
            this.stats.balans += 1;
            this.events.push({ kind: "rest", owner, which, up: what.direction > 0 });
          } else if (what.cause === "lack") {
            // it asks again at every look while it stays bound: told once
            if (!owner.bound) {
              this.stats.bound += 1;
              this.events.push({ kind: "bound", rel: owner, cause: what.ending, lack: what.lack });
            }
            owner.bound = true;
            owner.boundAt = r.moment;
          }
          break;
        }
        case "forming":
          if (what.birth || !owner) break;
          this.stats.relaties += 1;
          this.events.push({ kind: "relatie", rel: owner });
          break;
        case "einde":
        case "scheiding": {
          // what ended with it: every Relatie it stood in, at every level, and
          // the one a Lid leaves as it and the rest of it part
          const ended = what.ended ?? [];
          const also = ended.filter((name) => name !== r.relatie)
            .map((name) => this.views.get(name)).filter((view) => view && view.kind !== "solo");
          for (const each of also) {
            this.over(each, each.leden.some((lid) => ended.includes(lid.name)) ? "lid" : r.kind, r.moment);
          }
          this.stats.partners += also.length;
          if (!owner) break;
          const holder = r.relatie.replace(WITHIN, "");
          if (ended.includes(`${holder}·Gevoel`) && !ended.includes(`${holder}·body`)) {
            // a Gevoel ends with its holder, and its body goes on alone
            this.stats.parted += 1;
            this.events.push({ kind: "parted", node: owner, name: holder, also });
          } else if (owner.kind === "solo") {
            this.stats.perfectus += 1;
            if (owner.state === "live") owner.state = "departing";
            this.events.push({ kind: "perfectus", node: owner, also });
          } else {
            this.stats[r.kind === "einde" ? "eindes" : "scheidingen"] += 1;
            this.over(owner, r.kind, r.moment);
            this.events.push({ kind: "end", rel: owner, cause: r.kind, paid: what.paid ?? 0, also });
          }
          break;
        }
        case "start": {
          const born = (what.newborns ?? []).map((name) => this.viewOf(name)).filter(Boolean);
          this.stats.starts += 1;
          this.stats.born += born.length;
          // a parent, or a newborn, may have formed and ended within one
          // frame and so have no view: it is still told, by name
          this.events.push({
            kind: "start",
            parent: owner ?? null,
            parentName: r.relatie,
            newborns: what.newborns ?? [],
            nodes: born
          });
          break;
        }
        default:
          break;
      }
    }
    this.looks = this.looks.filter((look) => look.t > this.t - 2);
    this.list();
  }

  // What a Gevoel registered at a look, part by part, each with its cause.
  register(node, felt, t) {
    const parts = felt.map((part) => ({ t, ...part, from: this.viewOf(part.cause) }));
    for (const { felt: by, ahead, silent } of parts) {
      this.stats[silent ? "unwatched" : ahead ? (by > 0 ? "liefde" : "angst") : by > 0 ? "realisaties" : "schokken"] += 1;
    }
    node.feelings.push(...parts);
    this.events.push({ kind: "felt", node, parts });
  }

  over(view, how, moment) {
    view.state = "ended";
    view.ended = how;
    view.endedAt = moment;
  }

  // --- advancing --------------------------------------------------------------

  // The Veld runs every event up to the moment asked; the page's view of it
  // is read once a frame, at settle().
  advance(dt) {
    try {
      this.shine();
      this.veld.advanceTo(this.t + dt);
    } catch (error) {
      this.halted = error.message;
    }
    this.t = this.veld.moment;
    this.unread = (this.unread ?? 0) + dt;
  }

  settle() {
    const dt = this.unread ?? 0;
    this.unread = 0;
    this.sync(dt);
    this.translate();
    this.place(dt);
    for (const n of this.nodes) {
      if (n.state === "departing") {
        n.fade += dt;
        if (n.fade > this.P.fadeTime) n.state = "gone";
      }
      n.flash = Math.max(0, n.flash - dt * 2.5);
      n.zPulse = Math.max(0, n.zPulse - dt * 3);
      n.lookPulse = Math.max(0, n.lookPulse - dt * 6);
      n.zflash = Math.max(0, (n.zflash || 0) - dt * 2);
    }
    this.nodes = this.nodes.filter((n) => n.state !== "gone");
    for (const d of this.wholes) {
      d.flash = Math.max(0, d.flash - dt * 2.5);
      d.zPulse = Math.max(0, (d.zPulse || 0) - dt * 3);
      d.zflash = Math.max(0, (d.zflash || 0) - dt * 2);
    }
  }

  // --- what a host may write -----------------------------------------------------

  schrift(n, v) {
    if (!n || n.state !== "live") return;
    // a holder's Eigen is its Leden's read together, so it is written into its body
    if (n.gevoel) v /= n.gevoel.share;
    this.veld.write({ relatie: n.gevoel ? n.read.body : n.name, spectrum: SPECTRUM, value: v });
    n.flash = 1;
    this.stats.schriften += 1;
    this.events.push({ kind: "schrift", node: n, v });
    this.records = this.records.filter((r) => r.kind !== "schrift");
  }

  // A Solo's place by the viewer's hand: drawn where the hand holds it, and
  // written into the Veld, a Schrift on its Plaats, where the hand lets go.
  movePlace(n, hx, hy, done) {
    if (!n || n.kind !== "solo" || n.state !== "live") return;
    n.hx = Math.max(0.05, Math.min(this.bw - 0.05, hx));
    n.hy = Math.max(0.05, Math.min(this.bh - 0.05, hy));
    n.dragging = !done;
    if (done) {
      this.veld.write({ relatie: n.name, value: { plaats: { x: n.hx, y: n.hy } } });
      this.stats.schriften += 1;
      this.events.push({ kind: "moved", node: n });
    }
  }

  // The viewer is the sun: how strongly the Veld's God gives, where it stands.
  setSun(strength) {
    this.P.sun = strength;
    this.shine();
  }

  // What it gives now, a covenant wherever that has moved.
  shine() {
    const gift = giftAt(this.P, this.t);
    if (gift === this.gift) return;
    this.gift = gift;
    this.veld.covenant({ god: { gift } });
  }

  // --- Lezingen -------------------------------------------------------------------

  live() {
    let c = 0;
    for (const n of this.nodes) if (n.state === "live") c += 1;
    return c;
  }

  get warmte() {
    return (this.snapshot?.warmte ?? 0) + (this.snapshot?.outside ?? 0);
  }

  closure() {
    return this.snapshot?.closure ?? 0;
  }

  // What the God has given the Medium, and what the Godin has taken up.
  given() {
    return this.snapshot?.given ?? 0;
  }

  takenUp() {
    return this.snapshot?.takenUp ?? 0;
  }

  // The Warmte its stretches hold, and the warmth where the Solos stand.
  medium() {
    let sum = 0;
    for (const [, warmte] of this.snapshot?.field?.cells ?? []) sum += warmte;
    return sum;
  }

  // Each stretch of the Medium: its middle, how wide it is, and the Warmte it
  // holds.
  stretches() {
    return (this.snapshot?.field?.cells ?? []).map(([key, warmte]) => {
      const [i, j] = key.split(",").map(Number);
      return { x: (i + 0.5) * this.P.stretch, y: (j + 0.5) * this.P.stretch, size: this.P.stretch, warmte };
    });
  }

  // Where the sun stands on its way across the day, from 0 where it rises to 1
  // where it sets, and how strongly it gives there against its highest.
  sunlight() {
    const { sun, day, dawn } = this.P;
    if (!(sun > 0)) return { at: 0.5, light: 0 };
    if (!(day > 0)) return { at: 0.5, light: 1 };
    const turn = this.t / day + dawn;
    const at = 2 * (turn - Math.floor(turn));
    return { at, light: at < 1 ? Math.sin(Math.PI * at) : 0 };
  }

  temperature() {
    let sum = 0;
    let count = 0;
    for (const n of this.nodes) {
      if (n.state !== "live") continue;
      sum += n.temperature ?? 0;
      count += 1;
    }
    return count ? sum / count : 0;
  }

  // What Stilte carries across at the turning: the Zelf-Rouw resting there.
  turning() {
    const resting = this.snapshot?.turned?.stilte?.[SPECTRUM];
    if (resting !== undefined) return resting;
    const z = this.snapshot?.zelfRouw ?? {};
    return ["positive", "negative"].reduce((sum, sign) => sum + (z[sign]?.spectra?.[SPECTRUM]?.trouw ?? 0), 0);
  }

  dist(a, b) {
    return Math.hypot(a.hx - b.hx, a.hy - b.hy);
  }

  delta(a, b) {
    return this.dist(a, b) / this.P.speed;
  }

  past(n, t) {
    const h = n.hist ?? [];
    for (let i = h.length - 1; i >= 0; i -= 1) if (h[i].t <= t) return h[i].x;
    return h.length ? h[0].x : 0;
  }

  partner(d, n) {
    return d.a === n ? d.b : d.a;
  }

  duoOf(n, m) {
    for (const d of this.duos) {
      if ((d.a === n && d.b === m) || (d.a === m && d.b === n)) return d;
    }
    return null;
  }

  bindingRead(n) {
    return n.read?.spectra[SPECTRUM].bindingRead ?? 0;
  }

  standing(n) {
    return n.read?.spectra[SPECTRUM].bindingStanding ?? 0;
  }

  // All that could hold it across: its Leeg, its Zelf, and each Duo it stands
  // in. A Relatie of three or more is no term of its Leden's Binding.
  holdAll(o) {
    let held = o.S + pos(o.trouw);
    for (const d of o.within ?? []) if (d.kind === "duo") held += pos(d.trouw);
    return held;
  }

  greep(n) {
    return n.read?.greep ?? 0;
  }

  marge(n) {
    if (!n.e.n) return this.holdAll(n) - n.th;
    const u = this.standing(n);
    return Math.min(u - n.th, 0.5 * n.trouw + pos(u - n.trouw * n.zs.n - n.th));
  }

  // --- the drawing room, read by nothing in the Veld -------------------------------

  setSize(W, H) {
    if (W > 0 && H > 0) {
      this.W = W;
      this.H = H;
      this.place(0);
    }
  }

  fitView(dt) {
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    // room for the widest outline round them
    let m = 0.1 + 0.007 * this.many.reduce((most, d) => Math.max(most, d.solos.length), 0);
    for (const n of this.nodes) {
      if (n.state !== "live") continue;
      x0 = Math.min(x0, n.hx);
      x1 = Math.max(x1, n.hx);
      y0 = Math.min(y0, n.hy);
      y1 = Math.max(y1, n.hy);
    }
    if (x0 > x1) {
      x0 = 0; x1 = this.bw; y0 = 0; y1 = this.bh; m = 0;
    }
    x0 -= m; x1 += m; y0 -= m; y1 += m;
    let c;
    if (this.round) {
      // the furthest of them stands within the glass, which shows 100 of its picture's 112
      const cx = (x0 + x1) / 2;
      const cy = (y0 + y1) / 2;
      let r = 0;
      for (const n of this.nodes) if (n.state === "live") r = Math.max(r, Math.hypot(n.hx - cx, n.hy - cy));
      r = 1.12 * (r + m);
      x0 = cx - r; x1 = cx + r; y0 = cy - r; y1 = cy + r;
    }
    if (x1 - x0 < 0.4 * this.bw) { c = (x0 + x1) / 2; x0 = c - 0.2 * this.bw; x1 = c + 0.2 * this.bw; }
    if (y1 - y0 < 0.4 * this.bh) { c = (y0 + y1) / 2; y0 = c - 0.2 * this.bh; y1 = c + 0.2 * this.bh; }
    const k = dt > 0 ? 1 - Math.exp(-dt / 4) : 1;
    if (!this.view) this.view = { x0: 0, y0: 0, x1: this.bw, y1: this.bh };
    const v = this.view;
    v.x0 += (x0 - v.x0) * k; v.x1 += (x1 - v.x1) * k; v.y0 += (y0 - v.y0) * k; v.y1 += (y1 - v.y1) * k;
  }

  frame() {
    const v = this.view || { x0: 0, y0: 0, x1: this.bw, y1: this.bh };
    const w = v.x1 - v.x0;
    const h = v.y1 - v.y0;
    const s = Math.min(this.W / w, this.H / h);
    return { s, ox: (this.W - s * w) / 2 - s * v.x0, oy: (this.H - s * h) / 2 - s * v.y0 };
  }

  place(dt) {
    if (dt > 0 || !this.view) this.fitView(dt);
    const f = this.frame();
    const s = f.s;
    const nodes = this.nodes;
    const t = this.t;
    // the clock of their drift, which keeps its calm however fast the Veld runs
    const drift = this.drift = (this.drift ?? 0) + Math.min(dt, 0.1);
    const L = Math.min(this.W, this.H);
    const ease = dt > 0 ? 1 - Math.exp(-dt / 0.9) : 1;
    for (const a of nodes) {
      const grow = Math.max(0.15, Math.min(1, (t - a.born) / 1.2));
      a.r = L * (0.013 + 0.008 * Math.sqrt(Math.min(a.z ?? 0, 4) / 4)) * grow;
      a.R = a.r + L * 0.012 + Math.ceil(Math.min((a.rouw ?? []).length, 36) / 12) * L * 0.008;
      let tx = 0;
      let ty = 0;
      let wsum = 0;
      for (const d of a.within ?? []) {
        const m = d.kind === "duo" ? this.partner(d, a) : d;
        const wt = pos(d.trouw);
        tx += wt * (m.hx - a.hx);
        ty += wt * (m.hy - a.hy);
        wsum += wt;
      }
      const lean = 0.36 * wsum / (1 + wsum);
      if (wsum > 0) { tx *= lean / wsum; ty *= lean / wsum; }
      const wob = 0.012 * ((a.within ?? []).length ? 0.6 : 1);
      tx += wob * Math.sin(drift * a.w1 + a.p1);
      ty += wob * Math.cos(drift * a.w2 + a.p2);
      a.dx += (tx - a.dx) * ease;
      a.dy += (ty - a.dy) * ease;
      a.x = f.ox + s * (a.hx + a.dx);
      a.y = f.oy + s * (a.hy + a.dy);
    }
    for (let pass = 0; pass < 2; pass += 1) {
      for (let i = 0; i < nodes.length; i += 1) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j += 1) {
          const c = nodes[j];
          let ex = c.x - a.x;
          let ey = c.y - a.y;
          let dd = Math.sqrt(ex * ex + ey * ey);
          const minD = a.R + c.R + L * 0.008;
          if (dd >= minD) continue;
          if (dd < 1e-6) { ex = 1; ey = 0; dd = 1; }
          const push = (minD - dd) / dd / 2;
          a.x -= ex * push; a.y -= ey * push; c.x += ex * push; c.y += ey * push;
        }
      }
    }
    // a Relatie stands at the middle of its Leden, inner before outer
    for (const d of this.wholes) {
      for (const at of ["x", "y", "hx", "hy"]) {
        d[at] = d.leden.reduce((sum, lid) => sum + lid[at], 0) / d.leden.length;
      }
    }
  }

  nodeAt(x, y) {
    let best = null;
    let bd = Infinity;
    for (const n of this.nodes) {
      if (n.state !== "live") continue;
      const d = Math.hypot(n.x - x, n.y - y);
      if (d < Math.max(n.R, 14) && d < bd) { bd = d; best = n; }
    }
    return best;
  }

  duoAt(x, y) {
    let best = null;
    let bd = 10;
    for (const b of this.duos) {
      if (!b.a || !b.b) continue;
      const ax = b.a.x;
      const ay = b.a.y;
      const dx = b.b.x - ax;
      const dy = b.b.y - ay;
      const l2 = dx * dx + dy * dy || 1;
      const u = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2));
      const d = Math.hypot(ax + u * dx - x, ay + u * dy - y);
      if (d < bd) { bd = d; best = b; }
    }
    return best;
  }
}

window.VeldSim = { Field, opening, valueAt, held };
const page = document.createElement("script");
page.src = "veld.js";
document.body.append(page);
