/* =====================================================================
   The Veld in Motion, run by Surtalogi.

   Everything that happens in the Veld happens in a Surtalogi Veld, run as
   Formal Structure writes it: looks, crossings and Schriften, each at its
   own moment; forming, Einde, Scheiding, Start, Rouw and the Veld's turning;
   its Medium keeping Warmte stretch by stretch under a sun whose strength
   the viewer sets, a covenant on what the Veld's God gives.

   This module is the page's window onto it. It opens the Veld from the
   page's settings, reads it after every advance, and hands the page what it
   draws: a view of each Solo and Duo, and the events the Veld recorded. It
   moves nothing in the Veld but by a Schrift or a covenant. Where it places
   a node on the canvas, how it frames them and which of them it groups are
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
export const DEFAULTS = {
  rho: 0.5, y0: 0.6, W: 0.3, reach: 0.35, sun: 0.6, ups: [0.255, 0.425],
  nInit: 9, thetaNew: 0.601, kMed: 0.5, even: 3, capacity: 3, g: 0.4, takeUp: 0.2,
  theta: [0.64, 0.84], vol: [0.1, 0.4], volNew: 0.2, D: [0.8, 1.2], t0: [0.8, 1.0],
  lam0: [3.0, 4.0], upsR: [0.02, 0.04], lean: [0.2, 0.6], gR: [0.3, 0.7],
  thetaA: [0.2, 0.28], etaA: [0.06, 0.1], thetaPi: [0.08, 0.12],
  speed: 1, fadeTime: 2.5
};

const RECORD_KINDS = ["look", "zelf look", "vonk", "wait", "forming", "einde", "scheiding", "start"];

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
// What a binding holds, ε: read from the Veld, each Trouw once.
export function duoEps(d) {
  return d.energie ?? 0;
}

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

export class Field {
  constructor(opts = {}) {
    this.P = { ...DEFAULTS, ...(opts.params ?? {}) };
    this.W = opts.width || 900;
    this.H = opts.height || 600;
    this.carry = +opts.carry || 0;
    this.layout = opts.seed || 1;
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
      const x = m + halton(i + 1 + offset, 2) * (this.bw - 2 * m);
      const y = m + halton(i + 1 + offset, 3) * (this.bh - 2 * m);
      const v = pick(P.vol, u(1));
      const leeg = S0 * (1 - v);
      relaties.push({
        naam: LETTERS.charAt(i % 26) + (i >= 26 ? String(Math.floor(i / 26) + 1) : ""),
        kind: "Solo",
        octaaf: "Veld",
        leden: [],
        plaats: { x, y },
        waarden: {
          D: pick(P.D, u(2)), t0: pick(P.t0, u(3)), lam0: pick(P.lam0, u(4)),
          ups: pick(P.ups, u(5)), upsR: pick(P.upsR, u(6)), lean: pick(P.lean, u(7)),
          gR: pick(P.gR, u(8)), thetaA: pick(P.thetaA, u(9)), etaA: pick(P.etaA, u(10)),
          thetaPi: pick(P.thetaPi, u(11))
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
    const mid = (range) => (range[0] + range[1]) / 2;
    const duoValues = {
      t0: mid(P.t0), lam0: mid(P.lam0), ups: mid(P.ups), upsR: mid(P.upsR), lean: mid(P.lean),
      gR: mid(P.gR), thetaA: mid(P.thetaA), etaA: mid(P.etaA), thetaPi: mid(P.thetaPi)
    };
    return {
      octaven: [{
        naam: "Veld",
        wet: SpeelgoedWet,
        spectra: [SPECTRUM],
        vervorming: { shape: "normal" },
        waarden: {
          rho: P.rho, gZ: 0.08, gz: 0.08, kZ: 0.02, kz: 0.03, zeta: 1, alpha: 0.3,
          Tt: 3, beta: 0.05, kMed: P.kMed, ageMed: 120, S0, Y0, yq: YQ
        },
        vorming: { y0: whole(P.y0), drempel: 0.535 * P.y0, leeg: 0.025, waarden: duoValues },
        start: {
          W: whole(P.W), thetaNew: P.thetaNew, step: 0.05,
          nieuw: {
            drempel: mid(P.theta), leeg: S0 * (1 - P.volNew), trouw: whole(Y0 * P.volNew), zelfEigen: 0,
            waarden: { D: mid(P.D), ...duoValues }
          }
        },
        ...(this.carry ? { stilte: { [SPECTRUM]: this.carry } } : {}),
        god: { gift: P.sun },
        godin: { takeUp: P.takeUp },
        medium: {
          naam: "Medium", axes: ["x", "y"], tauM: 0.7, speed: P.speed, reach: P.reach, warmte: 1,
          field: {
            size: 0.1, extent: { x: [0, this.bw], y: [0, this.bh] },
            even: P.even, capacity: P.capacity, g: P.g
          }
        }
      }],
      relaties
    };
  }

  reset() {
    this.veld = open(this.declaration());
    this.records = [];
    // only the kinds this page reads: the Veld builds no record nobody takes
    for (const kind of RECORD_KINDS) this.veld.onRecord((record) => this.records.push(record), kind);
    this.t = 0;
    this.views = new Map();
    this.nodes = [];
    this.duos = [];
    this.events = [];
    this.looks = [];
    this.nextId = 1;
    this.ledger = { winst: 0, verlies: 0 };
    this.stats = {
      looks: 0, zlooks: 0, vonken: 0, winsten: 0, verliezen: 0, hunger: 0, balans: 0, bound: 0, paid: 0,
      relaties: 0, eindes: 0, scheidingen: 0, partners: 0, starts: 0, born: 0,
      perfectus: 0, schriften: 0
    };
    this.carried = this.carry;
    this.left = 0;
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
    for (const [name, r] of Object.entries(relaties)) {
      if (r.leden.length === 0) this.syncNode(name, r);
    }
    for (const [name, r] of Object.entries(relaties)) {
      if (r.leden.length === 2) this.syncDuo(name, r, dt);
    }
    for (const view of this.views.values()) {
      if (view.kind === "solo") {
        if (!relaties[view.name] && view.state === "live") view.state = "departing";
        view.duos = (view.lidVan ?? []).map((n) => this.views.get(n)).filter((d) => d && d.state === "live");
        view.aim = view.aimName ? this.views.get(view.aimName) ?? null : null;
      } else {
        if (!relaties[view.name] && view.state === "live") view.state = "ended";
        view.duos = (view.lidVan ?? []).map((n) => this.views.get(n)).filter((d) => d && d.state === "live");
      }
    }
    this.nodes = [...this.views.values()].filter((v) => v.kind === "solo" && v.state !== "gone");
    this.duos = [...this.views.values()].filter((v) => v.kind === "duo" && v.state === "live");
  }

  syncNode(name, r) {
    let n = this.views.get(name);
    const b = r.spectra[SPECTRUM];
    if (!n) {
      const id = this.nextId++;
      const u = (k) => unit(id, k + 40, 0);
      n = {
        kind: "solo", id, name, hx: r.plaats.x, hy: r.plaats.y, x: 0, y: 0, dx: 0, dy: 0,
        born: this.t, state: "live", fade: 0, r: 0, R: 0, flash: 0, zPulse: 0, lookPulse: 0, zflash: 0,
        sparkW: 0, sparkV: 0, hist: [], carried: 0,
        w1: 0.13 + 0.12 * u(1), w2: 0.11 + 0.12 * u(2), p1: 6.283 * u(3), p2: 6.283 * u(4), spin: 6.283 * u(5)
      };
      this.views.set(name, n);
    }
    if (r.state !== "live") {
      if (n.state === "live") n.state = "departing";
      return;
    }
    if (!n.dragging) {
      n.hx = r.plaats.x;
      n.hy = r.plaats.y;
    }
    n.read = r;
    n.th = b.drempel;
    n.e = { x0: b.eigen, t0: this.t, target: b.bindingRead, T: 1, th: b.drempel, n: b.pole, wait: b.wait, ver: 0 };
    n.zs = { x0: b.zelfEigen, t0: this.t, target: b.zelfEigen, T: 1, th: 0.5 * b.trouw, n: b.zelfPole, wait: null, ver: 0 };
    n.yS = b.trouw;
    n.S = b.leeg;
    n.vol = b.trouw / Y0;
    n.eS = b.zelfEcho;
    n.ex = b.eigen;
    n.xs = b.zelfEigen;
    n.energie = b.energie;
    n.z = r.diepte;
    n.rouw = r.rouw.map((ro) => ({ name: ro.of, y: ro.spectra[SPECTRUM].trouw, ang: 6.283 * unit(ro.endedAt * 7.1, 3, ro.of.length) }));
    n.tijd = r.tijd;
    n.Lhat = b.wijk;
    n.eta = b.eta;
    n.aimName = b.zin;
    n.lidVan = r.lidVan;
    n.temperature = r.temperature;
    n.carriedBy = r.carriedBy;
    n.hist.push({ t: this.t, x: b.eigen });
    while (n.hist.length > 2 && n.hist[1].t < this.t - 6) n.hist.shift();
  }

  syncDuo(name, r, dt) {
    let d = this.views.get(name);
    const b = r.spectra[SPECTRUM];
    const [aName, bName] = r.leden;
    if (!d) {
      d = {
        kind: "duo", id: this.nextId++, name, born: this.t, state: "live",
        gap: [], xh: [], uh: [], gapT: 0, traj: "'", trajT: 0,
        sparkW: 0, sparkV: 0, flash: 0, zflash: 0, bound: false
      };
      this.views.set(name, d);
    }
    d.a = this.pin(this.views.get(aName));
    d.b = this.pin(this.views.get(bName));
    if (r.state !== "live") {
      d.state = "ended";
      return;
    }
    d.state = "live";
    d.read = r;
    d.y = b.trouw;
    d.th = b.drempel;
    d.e = { x0: b.eigen, t0: this.t, target: b.bindingRead, T: 1, th: b.drempel, n: b.pole, wait: b.wait, ver: 0 };
    d.zs = { x0: b.zelfEigen, t0: this.t, target: b.zelfEigen, T: 1, th: 0.5 * b.trouw, n: b.zelfPole, wait: null, ver: 0 };
    d.E = { ab: b.sides[aName].echo, ba: b.sides[bName].echo };
    d.Z = { ab: b.sides[aName].Z, ba: b.sides[bName].Z };
    d.z = { ab: b.sides[aName].z, ba: b.sides[bName].z };
    d.S = b.leeg;
    d.tijd = r.tijd;
    d.bore = r.bore;
    d.Lhat = b.wijk;
    d.eta = b.eta;
    d.ex = b.eigen;
    d.energie = b.energie;
    d.joined = b.joined;
    if (d.bound && this.t - d.boundAt > 3) d.bound = false;
    // read as one, a Duo may itself be a Lid: of the Relatie it bears into
    d.yS = b.trouw;
    d.vol = b.trouw / Y0;
    d.eS = b.zelfEcho;
    d.rouw = r.rouw.map((ro) => ({ name: ro.of, y: ro.spectra[SPECTRUM].trouw, ang: 0 }));
    d.lidVan = r.lidVan;
    d.temperature = r.temperature;
    d.gapT += dt;
    while (d.gapT >= 0.1) {
      d.gapT -= 0.1;
      d.gap.push(d.E.ab - d.E.ba);
      d.xh.push(d.ex);
      d.uh.push(d.e.target);
      if (d.gap.length > 300) {
        d.gap.shift();
        d.xh.shift();
        d.uh.shift();
      }
    }
    this.trajectory(d, dt);
  }

  // A Duo that is a Lid, as the Relatie it bears into is drawn: the Duo
  // itself in every reading, standing at the middle of its own Leden.
  pin(view) {
    if (!view || view.kind !== "duo") return view;
    if (!view.pinned) {
      view.pinned = new Proxy(view, {
        get(target, key) {
          if (key === "x") return target.px ?? 0;
          if (key === "y") return target.py ?? 0;
          return target[key];
        }
      });
    }
    return view.pinned;
  }

  // Its trajectory (Formal Structure §VII), read from outside on the gap
  // between its two Echoes: Leven where the gap runs through parity past the
  // Marge its Zelf holds there, half its own Trouw, so a gap that only
  // trembles across parity is no Leven; Dood where its Helling has come to
  // rest short of parity; Zweven while it keeps moving. A Lezing, moving
  // nothing: this page does not run the switches as crossings.
  trajectory(d, dt) {
    const g = d.gap;
    const n = g.length;
    if (n < 30) return;
    const now = g[n - 1];
    const then = g[n - 30];
    const marge = Math.max(0.02, 0.5 * Math.abs(d.y));
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = n - 30; i < n; i += 1) {
      lo = Math.min(lo, g[i]);
      hi = Math.max(hi, g[i]);
    }
    const prev = d.traj;
    if (lo < -marge && hi > marge && then * now < 0 && Math.abs(now) > marge) d.traj = "?";
    else if (hi - lo < 0.1 * marge && Math.abs(now) > marge) d.traj = "!";
    else if (prev !== "?" || d.trajT > 6) d.traj = "'";
    if (d.traj !== prev) {
      d.trajT = 0;
      this.events.push({ kind: "traj", duo: d, traj: d.traj });
    } else {
      d.trajT += dt;
    }
  }

  // What the Veld recorded, as the page reads it.
  translate() {
    const records = this.records;
    this.records = [];
    for (const r of records) {
      const owner = r.relatie ? this.views.get(r.relatie) : null;
      const what = r.what ?? {};
      switch (r.kind) {
        case "look": {
          this.stats.looks += 1;
          const to = what.at ? this.views.get(what.at) : null;
          if (owner && to) {
            this.looks.push({ from: owner, to, t: r.moment });
            owner.lookPulse = 1;
          }
          break;
        }
        case "zelf look":
          this.stats.zlooks += 1;
          if (owner) owner.zPulse = 1;
          break;
        case "vonk": {
          if (!owner) break;
          const parts = what.parts ?? [];
          let net = 0;
          for (const part of parts) {
            net += part.energie;
            const bound = this.views.get(part.binding);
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
          if (what.wear) break;
          const which = what.which === "zelf" ? "zs" : "e";
          if (which === "e") owner.flash = 1;
          else owner.zflash = 1;
          this.events.push({ kind: "vonk", owner, which, up: what.direction > 0, T: net });
          break;
        }
        case "wait": {
          if (!owner) break;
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
              this.events.push({ kind: "bound", duo: owner, cause: what.ending, lack: what.lack });
            }
            owner.bound = true;
            owner.boundAt = r.moment;
          }
          break;
        }
        case "forming":
          if (what.birth) break;
          if (owner) {
            this.stats.relaties += 1;
            this.events.push({ kind: "relatie", duo: owner, T: 0 });
          }
          break;
        case "einde": {
          if (!r.relatie) break;
          if (owner?.kind === "duo") {
            this.stats.eindes += 1;
            owner.state = "ended";
            owner.ended = "einde";
            this.events.push({ kind: "end", duo: owner, cause: "einde", paid: what.paid ?? 0 });
          } else if (owner) {
            for (const ended of what.ended ?? []) {
              if (ended === owner.name) continue;
              const duo = this.views.get(ended);
              if (!duo) continue;
              duo.state = "ended";
              duo.ended = "partner";
              this.stats.partners += 1;
              this.events.push({ kind: "end", duo, cause: "partner", departed: owner });
            }
            this.stats.perfectus += 1;
            if (owner.state === "live") owner.state = "departing";
            this.events.push({ kind: "perfectus", node: owner });
          }
          break;
        }
        case "scheiding":
          if (owner) {
            this.stats.scheidingen += 1;
            owner.state = "ended";
            owner.ended = "scheiding";
            this.events.push({ kind: "end", duo: owner, cause: "scheiding", paid: what.paid ?? 0 });
          }
          break;
        case "start": {
          const born = (what.newborns ?? []).map((name) => this.views.get(name)).filter(Boolean);
          this.stats.starts += 1;
          this.stats.born += born.length;
          // a parent, or a newborn, may have formed and ended within one
          // frame and so have no view: it is still told, by name
          this.events.push({
            kind: "start",
            duo: owner?.kind === "duo" ? owner : null,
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
    this.duos = this.duos.filter((d) => d.state === "live");
  }

  // --- advancing --------------------------------------------------------------

  // The Veld runs every event up to the moment asked; the page's view of it
  // is read once a frame, at settle().
  advance(dt) {
    try {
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
    for (const d of this.duos) {
      d.flash = Math.max(0, d.flash - dt * 2.5);
      d.zflash = Math.max(0, (d.zflash || 0) - dt * 2);
    }
  }

  // --- what a host may write -----------------------------------------------------

  schrift(n, v) {
    if (!n || n.state !== "live") return;
    this.veld.write({ relatie: n.name, spectrum: SPECTRUM, value: v });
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

  // The viewer is the sun: how strongly the Veld's God gives, a covenant.
  setSun(gift) {
    this.P.sun = gift;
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

  bindingSolo(n) {
    return n.read?.spectra[SPECTRUM].bindingRead ?? 0;
  }

  standing(n) {
    return n.read?.spectra[SPECTRUM].bindingStanding ?? 0;
  }

  holdAll(o) {
    if (o.kind === "duo") return o.S + pos(o.y);
    let held = o.S + pos(o.yS);
    for (const d of o.duos ?? []) held += pos(d.y);
    return held;
  }

  greep(n) {
    return n.read?.greep ?? 0;
  }

  marge(n) {
    if (!n.e.n) return this.holdAll(n) - n.th;
    const u = this.standing(n);
    return Math.min(u - n.th, 0.5 * n.yS + pos(u - n.yS * n.zs.n - n.th));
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
    let m = 0.09;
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
    const L = Math.min(this.W, this.H);
    const ease = dt > 0 ? 1 - Math.exp(-dt / 0.9) : 1;
    for (const a of nodes) {
      const grow = Math.max(0.15, Math.min(1, (t - a.born) / 1.2));
      a.r = L * (0.013 + 0.008 * Math.sqrt(Math.min(a.z ?? 0, 4) / 4)) * grow;
      a.R = a.r + L * 0.012 + Math.ceil(Math.min((a.rouw ?? []).length, 36) / 12) * L * 0.008;
      let tx = 0;
      let ty = 0;
      let wsum = 0;
      for (const d of a.duos ?? []) {
        const m = this.partner(d, a);
        if (!m) continue;
        const wt = pos(d.y);
        tx += wt * (m.hx - a.hx);
        ty += wt * (m.hy - a.hy);
        wsum += wt;
      }
      const lean = 0.18 * wsum / (1 + wsum);
      if (wsum > 0) { tx *= lean / wsum; ty *= lean / wsum; }
      const wob = 0.012 * ((a.duos ?? []).length ? 0.6 : 1);
      tx += wob * Math.sin(t * a.w1 + a.p1);
      ty += wob * Math.cos(t * a.w2 + a.p2);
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
    // a Duo held as a Lid is drawn at the middle of its own Leden
    for (const d of this.views.values()) {
      if (d.kind !== "duo" || !d.a || !d.b) continue;
      d.px = (d.a.x + d.b.x) / 2;
      d.py = (d.a.y + d.b.y) / 2;
      d.hx = (d.a.hx + d.b.hx) / 2;
      d.hy = (d.a.hy + d.b.hy) / 2;
      d.r = 2;
      d.R = 4;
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

  // Relaties of three or more bound in Naar that stay connected whichever
  // single Lid wavers: the blocks of the Duos standing across, read from
  // outside.
  groups() {
    const adj = {};
    const disc = {};
    const low = {};
    let clock = 0;
    const stack = [];
    const out = [];
    for (const b of this.duos) {
      if (!b.e?.n || !b.a || !b.b) continue;
      (adj[b.a.id] = adj[b.a.id] || []).push(b.b);
      (adj[b.b.id] = adj[b.b.id] || []).push(b.a);
    }
    const visit = (u, parent) => {
      disc[u.id] = low[u.id] = ++clock;
      for (const v of adj[u.id]) {
        if (!disc[v.id]) {
          stack.push([u, v]);
          visit(v, u);
          low[u.id] = Math.min(low[u.id], low[v.id]);
          if (low[v.id] >= disc[u.id]) {
            const seen = {};
            const members = [];
            let e;
            do {
              e = stack.pop();
              if (!seen[e[0].id]) { seen[e[0].id] = 1; members.push(e[0]); }
              if (!seen[e[1].id]) { seen[e[1].id] = 1; members.push(e[1]); }
            } while (!(e[0] === u && e[1] === v));
            if (members.length >= 3) out.push({ members });
          }
        } else if (v !== parent && disc[v.id] < disc[u.id]) {
          stack.push([u, v]);
          low[u.id] = Math.min(low[u.id], disc[v.id]);
        }
      }
    };
    for (const n of this.nodes) if (adj[n.id] && !disc[n.id]) visit(n, null);
    return out;
  }
}

window.VeldSim = { Field, DEFAULTS, valueAt, duoEps };
const page = document.createElement("script");
page.src = "veld.js";
document.body.append(page);
