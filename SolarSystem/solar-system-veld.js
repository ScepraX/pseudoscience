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

const LOOKS_PER_TURN = 600;
const ZELF_EVERY = 8;                 // looks between two looks of a Zelf at itself
const SPECTRUM = "Evenwicht";

function lookInterval(body, bodies) {
  let quickest = Infinity;
  for (const other of bodies) {
    if (other === body) continue;
    const r = Math.hypot(body.state.x - other.state.x, body.state.y - other.state.y, body.state.z - other.state.z);
    quickest = Math.min(quickest, 2 * Math.PI * Math.sqrt(r ** 3 / (G * (body.mass + other.mass))));
  }
  return quickest / LOOKS_PER_TURN;
}

export function declaration(bodies = BODIES) {
  return {
    octaven: [{
      naam: "Zonnestelsel",
      wet: SpeelgoedWet,
      spectra: [SPECTRUM],
      vervorming: { shape: "normal" },
      waarden: {
        rho: 0.2, gZ: 0.08, gz: 0.06, kZ: 0.02, kz: 0.03, zeta: 1, alpha: 0.3,
        Tt: 3, beta: 0.05, kMed: 0.03, ageMed: 120, S0: 0.42, Y0: 2.2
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

export class SolarVeld {
  constructor(bodies = BODIES) {
    this.bodies = bodies;
    this.declared = declaration(bodies);
    this.paces = new Map(this.declared.relaties.map((r) => [r.naam, r.waarden.lam0]));
    this.veld = open(this.declared);
  }

  get moment() {
    return this.veld.moment;
  }

  // Advance towards `target`, in short stretches, for at most `budget`
  // milliseconds; every event inside a stretch is taken at its own moment.
  advanceTo(target, budget = 8) {
    const started = performance.now();
    const stretch = 600;
    while (this.veld.moment < target) {
      this.veld.advanceTo(Math.min(target, this.veld.moment + stretch));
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

  read() {
    return this.veld.read();
  }

  pulls(names) {
    return this.veld.pulls(names);
  }
}
