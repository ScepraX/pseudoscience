// The Solar System as one Surtalogi Veld, run as Formal Structure writes it.
//
// Every body is a Solo standing in a Medium that carries courses. Its Plaats
// is held as its course, and at each of its looks the Trek of every other Lid
// bends it over the time since its last look: Dₖ·πₖₓ towards each k, Dₖ all
// the Energie within k, πₖₓ = G/r², read a Vertraging r/c late where k's
// course has carried it since (State variables, Plaats; What the Medium
// adds; the Cosmic Octaaf §2.1–2.2). The Veld moves every body; this page
// only advances it, reads it and draws what it reads, and a push is a
// Schrift on a course.
//
// Each body is a Relatie with a Zelf, on one Spectrum, Evenwicht: what the
// Cosmic Octaaf reads as a body's equilibrium (§3.9). Its Leeg alone carries
// it past its Drempel, so it holds; its Zelf reads itself with a Vervorming
// of its own, and where that carries its Zelf across, the Vonk moves its Tijd
// and with it the pace of its looks, so no two runs are alike.
//
// Choices of this page, not of the Speelgoed: how often each body looks (a
// fraction of the quickest pairing it is in, read from the JPL state it
// opens with) and the values of its Spectrum below.

import { open } from "../Surtalogi/src/index.js";
import { SpeelgoedWet } from "../Surtalogi/src/wetten/speelgoed.js";
import { BODIES, G, LIGHT } from "./solar-system-data.js";

// How often a body looks, a choice of this page: 300 times in the quickest
// turn it makes with another. Over 90 days that keeps the size of every
// orbit to within about 0.2% (Mercury's, the least kept; Phobos's to 0.02%),
// at a third of the work of 600 looks a turn.
const LOOKS_PER_TURN = 300;
const ZELF_EVERY = 8;                 // looks between two looks of a Zelf at itself
const SPECTRUM = "Evenwicht";
const TRAJECTORY_STRETCH = 600;

function lookInterval(body, bodies) {
  let quickest = Infinity;
  for (const other of bodies) {
    if (other === body) continue;
    const r = Math.hypot(body.state.x - other.state.x, body.state.y - other.state.y, body.state.z - other.state.z);
    quickest = Math.min(quickest, 2 * Math.PI * Math.sqrt(r ** 3 / (G * ((body.mass ?? 0) + (other.mass ?? 0)))));
  }
  return Number.isFinite(quickest) ? quickest / LOOKS_PER_TURN : 3600;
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
        rho: 0.2, gZ: 0.08, gz: 0.06, kZ: 0.02, kz: 0.03, zeta: 1, alpha: 0.3,
        Tt: 3, beta: 0.05, kMed: 0.03, ageMed: 120, S0: 0.42, Y0: 2.2,
        // its Quantum: each body's Trouw holds three hundred of them
        yq: 0.001
      },
      medium: {
        naam: "Space",
        axes: ["x", "y", "z"],
        tauM: 0.7,
        speed: LIGHT,
        reach: 1,
        warmte: 20,
        // Trek reaches as G/r², never over less than a micro-second of light.
        course: { trek: G, least: 1e-6 }
      }
    }],
    relaties: bodies.map((body, index) => {
      const h = lookInterval(body, bodies);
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
          ups: 0.15,
          upsR: 0.03,
          lean: 0.3,
          gR: 0.5,
          thetaA: 0.05,
          etaA: 0.05,
          // Its Waarneming reads no other: what reaches each body of the
          // others here is their Trek alone, which needs no Waarneming.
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

export function accelerationFrom(pull) {
  if (!pull) return null;
  const at = pull.plaats;
  const vector = { x: 0, y: 0, z: 0 };
  for (const reached of pull.reached) {
    const towards = subtract(reached.toward, at);
    const r = length(towards);
    if (!(r > 0)) continue;
    vector.x += reached.bend * towards.x / r;
    vector.y += reached.bend * towards.y / r;
    vector.z += reached.bend * towards.z / r;
  }
  return { ...vector, magnitude: length(vector) };
}

export class SolarVeld {
  constructor(bodies = BODIES, moment = 0) {
    this.bodies = bodies.filter(inVeld);
    this.declared = declaration(this.bodies, moment);
    this.paces = new Map(this.declared.relaties.map((r) => [r.naam, r.waarden.lam0]));
    this.veld = open(this.declared);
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

  // Advance towards `target`, in short stretches, for at most `budget`
  // milliseconds; every event inside a stretch is taken at its own moment.
  advanceTo(target, budget = 8, onStretch = null, stretch = TRAJECTORY_STRETCH) {
    const started = performance.now();
    while (this.veld.moment < target) {
      const moment = Math.min(target, this.veld.moment + stretch);
      this.veld.advanceTo(moment);
      if (onStretch) onStretch(moment);
      if (performance.now() - started > budget) break;
    }
    // whether it reached the moment asked within its budget
    this.caughtUp = this.veld.moment >= target;
    return this.veld.moment;
  }

  // How long a body waits between its looks, at its Tijd now.
  lookInterval(name, read) {
    return 1 / (this.paces.get(name) * read.tijd);
  }

  push(name, delta) {
    const koers = { ...this.veld.read(name).koers };
    for (const axis of ["x", "y", "z"]) koers[axis] += delta[axis] ?? 0;
    this.veld.write({ relatie: name, value: { koers } });
  }

  read(name = null) {
    return name === null ? this.veld.read() : this.veld.read(name);
  }

  readBodies(names) {
    return Object.fromEntries(names.map((name) => [name, this.veld.read(name)]));
  }

  pulls(names) {
    return this.veld.pulls(names);
  }
}
