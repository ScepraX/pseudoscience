// The Solar System as one Surtalogi Veld, run as Formal Structure writes it.
//
// Every body is a Solo standing in a Medium that carries courses. Its Plaats
// is held as its course, where it stands and how it moves, and between Vonken
// it keeps that course until a Schrift writes another (State variables,
// Distance). What writes the courses here is gravity, as physics reads it
// (gravity.js): each body's koers is bent at a pace of its own by the pull of
// every other, a Schrift on its course each time. The Veld carries every body;
// this page writes how it bends, reads it and draws what it reads, and a push
// is a Schrift too.
//
// Each body is a Relatie with a Zelf, on one Spectrum, Evenwicht: what the
// Cosmic Octaaf reads as a body's equilibrium (§3.9). Its Leeg alone carries
// it past its Drempel, so it holds; its Zelf reads itself with a Vervorming
// of its own, and each Vonk of it moves the pace of its Tijd, at which its
// course is bent, so no two runs are alike.
//
// Choices of this page, not of the Speelgoed: how often each course is bent (a
// fraction of the quickest pairing its body is in, read from the JPL state it
// opens with) and the values of its Spectrum below. A Vonk of a body's Zelf
// moves a twentieth of its Trouw, so each keeps a Zelf that holds: over five
// years none ended, and 51 or 52 of the 53 passed through Zweven, Dood and Leven.

import { open } from "../Surtalogi/src/index.js";
import { SpeelgoedWet } from "../Surtalogi/src/wetten/speelgoed.js";
import { Gravity } from "./gravity.js";
import { BODIES, G, LIGHT } from "./solar-system-data.js";

export { accelerationFrom } from "./gravity.js";

// How often a course is bent, a choice of this page: 300 times in the quickest
// turn its body makes with another. Measured against courses bent ten times as
// often, that keeps the size of every orbit to about 0.01%, the Moon's to
// 0.06%, and Nix's and Hydra's about Pluto to 0.3%. Over 90 days the planets
// stand within 0.1% of their distance of where they should; the quicker a
// moon, the further it slips along its orbit, Phobos by 8% in 30 days.
const BENDS_PER_TURN = 300;
const ZELF_EVERY = 8;                 // bends between two looks of a Zelf at itself
const SPECTRUM = "Evenwicht";
const TRAJECTORY_STRETCH = 600;

function bendsEvery(body, bodies) {
  let quickest = Infinity;
  for (const other of bodies) {
    if (other === body) continue;
    const r = Math.hypot(body.state.x - other.state.x, body.state.y - other.state.y, body.state.z - other.state.z);
    quickest = Math.min(quickest, 2 * Math.PI * Math.sqrt(r ** 3 / (G * ((body.mass ?? 0) + (other.mass ?? 0)))));
  }
  return Number.isFinite(quickest) ? quickest / BENDS_PER_TURN : 3600;
}

// A body enters the Veld with a state and a Massa: all the Energie within a
// Lid is its Massa, and its Trek is never off (Formal Structure §III), so a
// body whose mass no one has measured stays out rather than in at none.
export const inVeld = (body) => Boolean(body.state) && body.mass !== null && body.mass !== undefined;

export function declaration(bodies = BODIES, moment = 0) {
  bodies = bodies.filter(inVeld);
  return {
    moment,
    octaven: [{
      naam: "Zonnestelsel",
      wet: SpeelgoedWet,
      spectra: [SPECTRUM],
      vervorming: { shape: "normal" },
      waarden: {
        rho: 0.05, gZ: 0.08, gz: 0.06, kZ: 0.02, kz: 0.03, zeta: 1, alpha: 0.3,
        Tt: 3, beta: 0.05, kMed: 0.03, ageMed: 120, S0: 0.42, Y0: 2.2,
        // its Quantum: each body's Trouw opens at three hundred of them
        yq: 0.001
      },
      medium: {
        naam: "Space",
        axes: ["x", "y", "z"],
        tauM: 0.7,
        speed: LIGHT,
        reach: 1,
        warmte: 20,
        course: true
      }
    }],
    relaties: bodies.map((body, index) => {
      const h = bendsEvery(body, bodies);
      return {
        naam: body.naam,
        kind: body.kind,
        octaaf: "Zonnestelsel",
        leden: [],
        plaats: { x: body.state.x, y: body.state.y, z: body.state.z },
        koers: { x: body.state.vx, y: body.state.vy, z: body.state.vz },
        massa: body.mass,
        waarden: {
          D: 1,
          t0: 1 / (ZELF_EVERY * h),
          lam0: ZELF_EVERY,
          I0: 0.28,
          ups: 0.15,
          upsR: 0.03,
          lean: 0.3,
          gR: 0.5,
          thetaA: 0.05,
          etaA: 0.05,
          // A Helling is a rate, so its Drempel goes by the body's own pace:
          // its gap is still where it closes by less than an eighth in a step
          // of its Tijd.
          thetaLambda: 0.12 / (ZELF_EVERY * h),
          // Its Waarneming reads no other: nothing of one body reaches
          // another here but its gravity, which this page writes.
          thetaPi: 1
        },
        spectra: {
          [SPECTRUM]: {
            eigen: 0.9 + index * 1e-4,
            drempel: 0.6,
            leeg: 0.7,
            trouw: 0.3,
            zelfEigen: 0.3,
            zelfEcho: 0.9,
            joined: true
          }
        }
      };
    })
  };
}

const subtract = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
const length = (vector) => Math.hypot(vector.x, vector.y, vector.z);
const cross = (a, b) => ({
  x: a.y * b.z - a.z * b.y,
  y: a.z * b.x - a.x * b.z,
  z: a.x * b.y - a.y * b.x
});

export function relativeState(reading, name, reference) {
  return {
    d: subtract(reading[name].plaats, reading[reference].plaats),
    v: subtract(reading[name].koers, reading[reference].koers)
  };
}

// Osculating two-body elements read from the live barycentric state. These
// are diagnostics; Surtalogi, not this reduction, carries the course.
export function orbitalElements(reading, body, parent) {
  if (!reading[parent.naam]) return null;
  const { d: rVector, v } = relativeState(reading, body.naam, parent.naam);
  const r = length(rVector);
  const speed = length(v);
  const mu = G * ((body.mass ?? 0) + (parent.mass ?? 0));
  if (!(r > 0) || !(mu > 0)) return null;
  const rv = dot(rVector, v);
  const momentum = cross(rVector, v);
  const momentumSquared = dot(momentum, momentum);
  const energy = speed * speed / 2 - mu / r;
  const eccentricityVector = {
    x: ((speed * speed - mu / r) * rVector.x - rv * v.x) / mu,
    y: ((speed * speed - mu / r) * rVector.y - rv * v.y) / mu,
    z: ((speed * speed - mu / r) * rVector.z - rv * v.z) / mu
  };
  const eccentricity = length(eccentricityVector);
  const semiMajor = energy < 0 ? -mu / (2 * energy) : null;
  const momentumMagnitude = length(momentum);
  return {
    r,
    speed,
    energy,
    bound: energy < 0,
    eccentricity,
    eccentricityVector,
    periapsis: momentumSquared / (mu * (1 + eccentricity)),
    apoapsis: semiMajor === null ? null : semiMajor * (1 + eccentricity),
    semiMajor,
    period: semiMajor === null ? null : 2 * Math.PI * Math.sqrt(semiMajor ** 3 / mu),
    inclination: momentumMagnitude > 0
      ? Math.acos(Math.max(-1, Math.min(1, Math.abs(momentum.z) / momentumMagnitude)))
      : null
  };
}

export class SolarVeld {
  constructor(bodies = BODIES, moment = 0) {
    this.bodies = bodies.filter(inVeld);
    this.veld = open(declaration(this.bodies, moment));
    this.gravity = new Gravity(this.bodies, moment);
    this.turns = new Map(this.bodies.map(({ naam }) => [naam, { naam, since: moment, due: moment, every: this.bentEvery(naam) }]));
    // A Tijd changes only at a Vonk, so a pace is read anew only there.
    this.crossed = new Set();
    this.veld.onRecord(({ relatie }) => this.crossed.add(relatie), "vonk");
  }

  // A Veld opened at `moment` with each body where `standing` holds it, its
  // Plaats and its koers: where a body set changes, a new Veld opens from
  // where every body stands and how it moves, and none is moved by it.
  static from(bodies, standing, moment) {
    return new SolarVeld(bodies.map((body) => {
      const now = standing[body.naam];
      if (!now) return body;
      return {
        ...body,
        state: {
          x: now.plaats.x, y: now.plaats.y, z: now.plaats.z,
          vx: now.koers.x, vy: now.koers.y, vz: now.koers.z
        }
      };
    }), moment);
  }

  get moment() {
    return this.veld.moment;
  }

  // How long a body's course goes on between two bends: Λ⁰ of them to each
  // step of its Tijd.
  bentEvery(name) {
    return 1 / (ZELF_EVERY * this.veld.read(name).tijd);
  }

  // Carry the bodies on to a moment: each course is bent as its turn comes, in
  // the order of the turns, by what has reached its body by then, over the
  // time from halfway since its last turn to halfway its next, and every bend
  // is a Schrift the Veld takes at that moment.
  #carry(moment) {
    const schriften = [];
    for (; ;) {
      let next = null;
      for (const turn of this.turns.values()) if (next === null || turn.due < next.due) next = turn;
      if (next === null || next.due > moment) break;
      const { naam, since, due, every } = next;
      schriften.push({ relatie: naam, at: due, value: { koers: this.gravity.bend(naam, due, (due - since + every) / 2) } });
      Object.assign(next, { since: due, due: due + every });
    }
    this.veld.writeMany(schriften);
    this.veld.advanceTo(moment);
    for (const naam of this.crossed) this.turns.get(naam).every = this.bentEvery(naam);
    this.crossed.clear();
  }

  // Advance towards `target`, in short stretches, for at most `budget`
  // milliseconds; every event inside a stretch is taken at its own moment.
  advanceTo(target, budget = 8, onStretch = null, stretch = TRAJECTORY_STRETCH) {
    const started = performance.now();
    while (this.veld.moment < target) {
      const moment = Math.min(target, this.veld.moment + stretch);
      this.#carry(moment);
      if (onStretch) onStretch(moment);
      if (performance.now() - started > budget) break;
    }
    // whether it reached the moment asked within its budget
    this.caughtUp = this.veld.moment >= target;
    return this.veld.moment;
  }

  push(name, delta) {
    const koers = { ...this.veld.read(name).koers };
    for (const axis of ["x", "y", "z"]) koers[axis] += delta[axis] ?? 0;
    this.veld.write({ relatie: name, value: { koers } });
    this.gravity.write(name, this.moment, koers);
  }

  read(name = null) {
    return name === null ? this.veld.read() : this.veld.read(name);
  }

  readBodies(names) {
    return Object.fromEntries(names.map((name) => [name, this.veld.read(name)]));
  }

  // What pulls each of these bodies now.
  pulls(names) {
    return Object.fromEntries(names.map((name) => [name, this.gravity.read(name, this.moment)]));
  }
}
