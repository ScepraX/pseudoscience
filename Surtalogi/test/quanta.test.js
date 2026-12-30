import test from "node:test";
import assert from "node:assert/strict";

import { Veld } from "../src/veld.js";
import { OpeningRefusedError } from "../src/errors.js";
import { inWholeQuanta, learnTrouw } from "../src/formulas.js";
import { Vervorming } from "../src/vervorming.js";
import { SpeelgoedWet } from "../src/wetten/speelgoed.js";
import { makeDeclaration } from "../test-support/fixtures.js";

// Formal Structure, Axioms (The Quantum) and State variables (Trouw): what is
// held is held in whole Quanta of its Octaaf's y_q; Stilte's Trek wears it a
// Quantum at a time, and a Vonk joins and leaves it in whole Quanta.

// Lone nuclei, each a Solo that reads no other, held by its own Trouw Y. Its
// Marge is its Leeg past the Drempel, η = S, and its Vervorming ‖υ‖ = Y·υ, so
// each stands at η/‖υ‖ = S / (Y·υ), its Zelf far across its own Drempel.
const Y = 2;
const THETA = 2;
const UPS = 0.1;

function nuclei(yq, leegs, copies) {
  const relaties = [];
  leegs.forEach((leeg, row) => {
    for (let k = 0; k < copies; k += 1) {
      relaties.push({
        naam: `N${row}_${k}`,
        kind: "Kern",
        octaaf: "Kern",
        leden: [],
        plaats: { x: k * 10, y: row * 10 },
        waarden: { D: 1, t0: 1, lam0: 4, I0: 0, ups: UPS, upsR: 0.03, lean: 0.3, gR: 0.5, thetaA: 0.05, etaA: 0.05, thetaPi: 1, thetaLambda: 0.12 },
        spectra: { Band: { eigen: Y + 0.5, drempel: THETA, leeg, trouw: Y, zelfEigen: Y, zelfEcho: Y + 0.5, joined: true } }
      });
    }
  });
  return {
    octaven: [{
      naam: "Kern",
      wet: SpeelgoedWet,
      spectra: ["Band"],
      vervorming: { shape: "normal" },
      waarden: {
        rho: 0.2, gZ: 0.08, gz: 0.06, kZ: 0.02, kz: 0.03, zeta: 1, alpha: 0.3,
        Tt: 3, beta: 0.05, kMed: 0, ageMed: 120, S0: 0.42, Y0: 2.2, yq
      },
      medium: { naam: "Field", axes: ["x", "y"], tauM: 0.7, speed: 1e6, reach: 1, warmte: 5 }
    }],
    relaties
  };
}

// Runs every nucleus to its end and reads each row's lifetimes.
function lifetimes(yq, leegs, copies) {
  const veld = Veld.open(nuclei(yq, leegs, copies));
  const ended = new Map();
  const wears = [];
  veld.onRecord((record) => {
    if (record.relatie && !ended.has(record.relatie)) ended.set(record.relatie, record.moment);
  }, "einde");
  veld.onRecord((record) => {
    if (record.what.wear) wears.push(record);
  }, "vonk");
  for (let t = 50; t <= 20000 && ended.size < leegs.length * copies; t += 50) veld.advanceTo(t);
  const rows = leegs.map((_, row) => {
    const times = [];
    for (let k = 0; k < copies; k += 1) times.push(ended.get(`N${row}_${k}`));
    assert.ok(times.every((time) => time !== undefined), "every nucleus ends");
    const mean = times.reduce((sum, time) => sum + time, 0) / times.length;
    const sd = Math.sqrt(times.reduce((sum, time) => sum + (time - mean) ** 2, 0) / (times.length - 1));
    // the share of those left at the start of a stretch one mean long that
    // end within it: the first stretch, and the next
    const share = (from) => {
      const left = times.filter((time) => time > from * mean);
      return left.filter((time) => time <= (from + 1) * mean).length / left.length;
    };
    return { mean, cv: sd / mean, first: share(0), next: share(1) };
  });
  return { rows, wears };
}

test("the Octaaf names its Quantum, and what opens, is handed or is given comes in whole Quanta", () => {
  const missing = makeDeclaration();
  delete missing.octaven[0].waarden.yq;
  assert.throws(() => Veld.open(missing), OpeningRefusedError);
  const part = makeDeclaration();
  part.relaties[0].spectra.Band.trouw = 0.245;
  assert.throws(() => Veld.open(part), /whole number of Quanta/);
  const nothing = makeDeclaration();
  nothing.relaties[0].spectra.Band.trouw = 0;
  assert.throws(() => Veld.open(nothing), /at least one/);
  const enmity = makeDeclaration();
  enmity.relaties[0].spectra.Band.trouw = -0.3;
  assert.doesNotThrow(() => Veld.open(enmity));
});

test("a step is taken in whole Quanta towards nothing", () => {
  assert.equal(inWholeQuanta(0.37, 0.1), 0.30000000000000004);
  assert.equal(inWholeQuanta(-0.37, 0.1), -0.30000000000000004);
  assert.equal(inWholeQuanta(0.09, 0.1), 0);
  // a step read within a hair of a whole number is that number
  assert.equal(inWholeQuanta(0.3, 0.1), 0.30000000000000004);
  // y ← y + ⌊ρ·ΣT⌋_q, held whole before and after
  assert.equal(learnTrouw(0.4, [0.2, -0.1], 0.5, 0.01), 0.45);
  assert.equal(learnTrouw(0.4, [0.2, -0.1], 0.5, 0.1), 0.4);
  assert.equal(learnTrouw(0.4, [-0.3], 0.5, 0.1), 0.30000000000000004);
  // without a Quantum the step is read whole
  assert.equal(learnTrouw(0.4, [0.2, -0.1], 0.5), 0.45);
});

test("a look carries each of many over on its own: few drawn one by one, many read as their shape", () => {
  const noise = new Vervorming();
  assert.equal(noise.carried(0, 0.5), 0);
  assert.equal(noise.carried(10, 0), 0);
  assert.equal(noise.carried(10, 1), 10);
  for (const [n, p, runs] of [[1, 0.3, 4000], [40, 0.05, 2000], [40, 0.9, 2000], [100000, 0.2, 400]]) {
    let sum = 0;
    let squares = 0;
    for (let run = 0; run < runs; run += 1) {
      const count = noise.carried(n, p);
      assert.ok(Number.isInteger(count) && count >= 0 && count <= n);
      sum += count;
      squares += count * count;
    }
    const mean = sum / runs;
    const variance = squares / runs - mean * mean;
    const expected = n * p * (1 - p);
    // within five standard errors of the binomial's mean, and its spread
    assert.ok(Math.abs(mean - n * p) < 5 * Math.sqrt(expected / runs), `mean ${mean} for ${n}, ${p}`);
    assert.ok(Math.abs(variance / expected - 1) < 0.35, `variance ${variance} for ${n}, ${p}`);
  }
});

test("Formal Structure, Checks: what is held as one Quantum holds whole until it is carried across", () => {
  const leegs = [0.3, 0.5];
  const copies = 400;
  const one = lifetimes(Y, leegs, copies);
  const many = lifetimes(Y / 100, [0.5], copies);
  // Held whole, it wears by no part: its one wear is its whole Quantum.
  const worn = new Map();
  for (const vonk of one.wears) {
    assert.ok(Math.abs(vonk.what.parts[0].energie + Y) < 1e-12);
    worn.set(vonk.relatie, (worn.get(vonk.relatie) ?? 0) + 1);
  }
  assert.ok([...worn.values()].every((count) => count === 1));
  // The same share of those left ends in every stretch, and the lifetimes
  // spread as far as their mean.
  for (const row of one.rows) {
    assert.ok(row.cv > 0.7 && row.cv < 1.4, `cv ${row.cv}`);
    assert.ok(Math.abs(row.next - row.first) < 0.2, `shares ${row.first} then ${row.next}`);
  }
  // The control ages: its lifetimes bunch, and the share rises with age.
  const control = many.rows[0];
  assert.ok(control.cv < 0.5, `control cv ${control.cv}`);
  assert.ok(control.next > control.first + 0.2, `control shares ${control.first} then ${control.next}`);
  // The mean lifetime grows e-fold with each ‖υ‖ more of Marge.
  const perUpsilon = Math.log(one.rows[1].mean / one.rows[0].mean) / ((leegs[1] - leegs[0]) / (Y * UPS));
  assert.ok(perUpsilon > 0.6 && perUpsilon < 1.5, `e-folds per ‖υ‖: ${perUpsilon}`);
});

test("Formal Structure, Checks: a crossing moves a Trouw only by whole Quanta", () => {
  // Nuclei held far past their Drempel by their Leeg alone, so deep that
  // Stilte's Trek all but never wears them, each Zelf at its own Drempel:
  // the Vervorming of their looks at themselves carries each Zelf across, a
  // Vonk that moves its own Trouw by ρ·Y. Below one Quantum, it moves nothing.
  const copies = 40;
  for (const [yq, holdsWhole] of [[Y, true], [Y / 100, false]]) {
    const declaration = nuclei(yq, [12], copies);
    for (const relatie of declaration.relaties) {
      Object.assign(relatie.spectra.Band, { eigen: 12, zelfEigen: Y / 2, zelfEcho: Y / 2 });
      relatie.waarden.ups = 0.5;
    }
    const records = [];
    const veld = Veld.open(declaration, { logger: { record: (record) => records.push(record) } });
    veld.advanceTo(100);
    const crossings = records.filter((record) => record.kind === "vonk" && record.what.which === "zelf");
    assert.ok(crossings.length >= copies / 2, `${crossings.length} crossings`);
    const trouw = records
      .filter((record) => record.kind === "change" && record.what.quantity === "Trouw")
      .map((record) => record.what.after);
    for (const value of trouw) {
      const count = value / yq;
      assert.ok(Math.abs(count - Math.round(count)) < 1e-9, `${value} is ${count} Quanta`);
    }
    if (holdsWhole) {
      // ρ·Y is below its one Quantum: it holds that Quantum through every crossing
      assert.ok(trouw.every((value) => value === 0), "only a wear of its whole Quantum moves it");
      for (const relatie of declaration.relaties) {
        const now = veld.read(relatie.naam);
        if (now.state === "live") assert.equal(now.spectra.Band.trouw, Y);
      }
    } else {
      // ρ·Y is twenty of its Quanta: each crossing moves it by whole ones
      const steps = crossings.map((record) => record.what.parts[0].energie);
      assert.ok(trouw.some((value) => value !== Y), "the control's Trouw moves");
      assert.ok(steps.length > 0);
    }
  }
});
