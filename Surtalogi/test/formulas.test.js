import test from "node:test";
import assert from "node:assert/strict";

import {
  bindingEnergie,
  bindingRead,
  crossingMoment,
  eigenMotion,
  eigenValueAt,
  echoStep,
  energyHeld,
  fadeDiepte,
  gapHelling,
  learnTrouw,
  lookClaim,
  marge,
  trajectorySwitch,
  mediumYield,
  passingMoment,
  sideAt,
  tijd,
  weightedCrossingMoment,
  wijk
} from "../src/formulas.js";

test("exact exponential motion solves a Drempel crossing", () => {
  const motion = eigenMotion(0.2, 0.7, 0);
  motion.t0 = 2;
  motion.target = 0.9;
  motion.T = 3;
  const crossing = crossingMoment(motion, 2);
  const expected = 2 + 3 * Math.log((0.2 - 0.9) / (0.7 - 0.9));
  assert.ok(crossing);
  assert.ok(Math.abs(crossing.moment - expected) < 1e-14);
  assert.ok(Math.abs(eigenValueAt(motion, crossing.moment) - 0.7) < 1e-14);
});

test("§II: the first kept motion stands at its opening value before it began", () => {
  const motion = { ...eigenMotion(0.2, 0.7), t0: 10, target: 0.9, T: 3 };
  assert.equal(eigenValueAt(motion, -1), 0.2);
  assert.equal(eigenValueAt(motion, 10), 0.2);
});

test("§VI, At a Drempel: one a hair short of its Drempel, on its way past it, crosses it", () => {
  // as an Eigen stands that rested at its Drempel, its last digit lost
  const rested = { ...eigenMotion(1.19 - 0.77, 0.42), target: 1.19, T: 0.63 };
  assert.ok(rested.x0 < rested.th);
  for (const motion of [rested, { ...rested, x0: 0.42 + 2 ** -54, target: 0.1, n: 1 }]) {
    const planned = crossingMoment(motion, 2014);
    assert.ok(planned !== null && planned.moment >= 2014 && planned.moment < 2014 + 1e-9);
  }
  // and one that only comes to rest there, or turns back, does not
  assert.equal(crossingMoment({ ...rested, target: 0.42 }, 2014), null);
  assert.equal(crossingMoment({ ...rested, target: 0.1 }, 2014), null);
});

test("when a motion passes a level is solved from it, and there it stands on the side it turns to", () => {
  const motion = { ...eigenMotion(0.2, 0.7, 0), t0: 2, target: 0.9, T: 3 };
  const moment = passingMoment(motion, 0.5, 2);
  assert.ok(Math.abs(eigenValueAt(motion, moment) - 0.5) < 1e-14);
  assert.equal(sideAt(motion, moment - 1e-6, 0.5), 0);
  assert.equal(sideAt(motion, moment, 0.5), 1);
  assert.equal(passingMoment(motion, 0.5, moment + 1e-9), null, "it has passed");
  assert.equal(passingMoment(motion, 0.95, 2), null, "it never comes there");
  // One that waits at its Drempel passes nothing, and keeps its pole.
  const waits = { ...motion, wait: "hunger" };
  assert.equal(passingMoment(waits, 0.5, 2), null);
  assert.equal(sideAt(waits, 9, 0.7), 0);
});

test("Binding and Trouw use the formulas rather than a proxy", () => {
  assert.equal(
    bindingRead({
      leeg: 0.1,
      trouwZelf: 0.4,
      poleZelf: 1,
      sides: [
        { trouw: 0.3, poleRead: 1 },
        { trouw: -0.2, poleRead: 1 }
      ]
    }),
    0.6
  );
  assert.equal(learnTrouw(0.4, [0.2, -0.1], 0.5), 0.45);
});

test("Tijd, Marge and Wijk retain both poles and remain finite", () => {
  assert.equal(tijd({
    inherited: 2,
    positiveTrouw: 0,
    energyPerEfold: 3
  }), 2);
  assert.equal(marge({
    bindingAcross: 0.9,
    threshold: 0.6,
    trouwZelf: 0.5
  }), 0.25);
  assert.equal(wijk({
    mediumYield: 0.04,
    marge: 1,
    distortion: 0.2
  }), 0.04 * Math.exp(-5));
});

test("§VII: the six reciprocation switches read gap and Helling past their Marge", () => {
  // Half its Trouw is its Marge, 0.2; the side it kept is above parity.
  const read = (change) => trajectorySwitch({
    state: "Zweven", previousGap: 0.8, currentGap: 0.7, helling: 1, keptSide: 1,
    frozenGap: 0.8, thetaLambda: 0.1, trouw: 0.4, ...change
  })?.name ?? null;
  assert.equal(gapHelling(0.8, -0.8, 1), 2);
  assert.equal(gapHelling(-0.5, -0.25, 2), 0.25);
  assert.equal(gapHelling(0, 0.3, 1), null, "a step that starts at parity reads none");

  assert.equal(read({}), null);
  assert.equal(read({ currentGap: -0.3 }), "Ontwaking");
  assert.equal(read({ currentGap: -0.1 }), null, "it only trembles across parity");
  assert.equal(read({ currentGap: 0.3, keptSide: -1 }), "Ontwaking");
  assert.equal(read({ helling: -0.01 }), "Verstijving");
  assert.equal(read({ currentGap: 0.1, helling: 0.01 }), "Verstijving", "no Marge holds it from freezing");
  assert.equal(read({ helling: null }), null);

  assert.equal(read({ state: "Dood", currentGap: 1.2 }), "Ontdooiing");
  assert.equal(read({ state: "Dood", currentGap: -0.1 }), "Ontdooiing");
  assert.equal(read({ state: "Dood", currentGap: -0.3 }), "Herrijzenis");
  assert.equal(read({ state: "Dood", currentGap: 0.65 }), null, "within its Marge of where it froze");
  assert.equal(read({ state: "Dood", currentGap: 1.2, helling: 0.01 }), null);
  assert.equal(read({ state: "Dood", currentGap: 1.2, helling: null }), null);

  const across = { state: "Leven", keptSide: -1, previousGap: -0.4 };
  assert.equal(read({ ...across, currentGap: -0.8 }), "Bezinking");
  assert.equal(read({ ...across, currentGap: -0.3 }), null);
  assert.equal(read({ ...across, currentGap: 0.8 }), null);
  assert.equal(read({ ...across, currentGap: -0.8, helling: 0.01 }), "Verkwisting");
  assert.deepEqual(
    ["Ontwaking", "Verkwisting"].map((name) => {
      const { direction, thresholds } = trajectorySwitch({
        state: name === "Ontwaking" ? "Zweven" : "Leven", previousGap: 0.8, currentGap: -0.8,
        helling: name === "Ontwaking" ? 2 : 0, keptSide: 1, thetaLambda: 0.1, trouw: 0.4
      });
      return [direction, thresholds];
    }),
    [[1, 1], [-1, 2]]
  );
});

test("a Duo crossing is solved from the weighted sum of its Leden", () => {
  const first = eigenMotion(0.1, 0.7, 0);
  const second = eigenMotion(0.9, 0.7, 0);
  first.target = 0.9;
  first.T = 1;
  second.target = 0.2;
  second.T = 4;
  const crossing = weightedCrossingMoment(
    [
      { motion: first, weight: 3 },
      { motion: second, weight: 1 }
    ],
    0.7,
    0,
    0
  );
  assert.ok(crossing);
  const value =
    0.75 * eigenValueAt(first, crossing.moment) +
    0.25 * eigenValueAt(second, crossing.moment);
  assert.ok(Math.abs(value - 0.7) < 1e-12);
});


test("§VI: a binding holds its one Trouw once, joined and with every side across", () => {
  assert.equal(bindingEnergie({ trouw: 0.3, joined: true, poles: [1, 1] }), 0.3);
  assert.equal(bindingEnergie({ trouw: 0.3, joined: true, poles: [1, 0] }), 0);
  assert.equal(bindingEnergie({ trouw: -0.2, joined: true, poles: [1, 1] }), -0.2);
  assert.equal(bindingEnergie({ trouw: 0.3, joined: false, poles: [1, 1] }), 0);
});

test("§II: εᵢ counts positive Trouw in Naar-mode only", () => {
  assert.equal(energyHeld({
    eigen: 1,
    trouwZelf: 0.4,
    poleZelf: 1,
    partners: [{ trouw: 0.3, poleOther: 1 }, { trouw: -0.5, poleOther: 1 }]
  }), 0.7);
  assert.equal(energyHeld({
    eigen: 0,
    trouwZelf: 0.4,
    poleZelf: 1,
    partners: [{ trouw: 0.3, poleOther: 1 }]
  }), 0);
});

test("§II: L_◌ is what the Eigen moves between two looks of its Zelf at itself", () => {
  assert.equal(mediumYield({ elapsed: 0.7, tauM: 0.7, tijd: 1 }), 1 - Math.exp(-1));
  assert.ok(mediumYield({ elapsed: 1e-9, tauM: 0.7, tijd: 1 }) > 0);
  assert.ok(mediumYield({ elapsed: 50, tauM: 0.7, tijd: 1 }) <= 1);
});

test("§II: Traagheid advances its Echo and keeps the rate at the next look", () => {
  const step = { echo: 0.2, rate: 0, reading: 1, elapsed: 0.7, tau: 1.4 };
  const firstOrder = echoStep({ ...step, inertia0: 0 });
  assert.ok(Math.abs(firstOrder.echo - (1 - 0.8 * Math.exp(-0.5))) < 1e-14);
  assert.ok(Math.abs(firstOrder.rate - (0.8 * Math.exp(-0.5) / 1.4)) < 1e-14);

  const critical = echoStep({ ...step, elapsed: 1, tau: 1, inertia0: 0.25 });
  assert.ok(Math.abs(critical.echo - (1 - 0.8 * 3 * Math.exp(-2))) < 1e-14);

  const swing = echoStep({ ...step, elapsed: 3, tau: 1, inertia0: 0.5 });
  assert.ok(swing.echo > 1, "the underdamped Echo passes its reading before it settles");
  assert.ok(echoStep({ ...swing, reading: 1, elapsed: 30, tau: 1, inertia0: 0.5 }).echo < 1 + 1e-10);

  for (const inertia0 of [0, 0.1, 0.25, 0.5]) {
    const whole = echoStep({ ...step, elapsed: 3, tau: 1.2, inertia0 });
    const halfway = echoStep({ ...step, elapsed: 1.1, tau: 1.2, inertia0 });
    const split = echoStep({ ...halfway, reading: 1, elapsed: 1.9, tau: 1.2, inertia0 });
    assert.ok(Math.abs(split.echo - whole.echo) < 1e-12);
    assert.ok(Math.abs(split.rate - whole.rate) < 1e-12);
  }
  for (const inertia0 of [Number.MIN_VALUE, Number.MAX_VALUE]) {
    const finite = echoStep({ ...step, elapsed: 3, tau: 1.2, inertia0 });
    assert.ok(Number.isFinite(finite.echo));
    assert.ok(Number.isFinite(finite.rate));
  }
});

test("§II: a Diepte fades the more slowly the greater its holder's Greep", () => {
  assert.equal(fadeDiepte(2, 0.03), 2 * 0.97);
  assert.equal(fadeDiepte(2, 0.03, 4, 0.5), 2 * (1 - 0.03 / 3));
  assert.equal(fadeDiepte(-2, 0.03, 4, 0.5), -2 * (1 - 0.03 / 3));
});

test("§IV: χᵢⱼ gives an aim its share in full and the others theirs beside it", () => {
  const base = {
    trek: 2,
    reach: 0.5,
    gewenning: 0.3,
    diepte: 0.1,
    decay: 1,
    greepZelf: 0.25,
    greep: 1
  };
  const zeta = 1 / (1 + 0.4);
  assert.equal(lookClaim({ ...base, aim: "this" }), 1);
  assert.ok(Math.abs(lookClaim({ ...base, aim: "none" }) - zeta) < 1e-15);
  assert.ok(Math.abs(lookClaim({ ...base, aim: "other" }) - zeta * 0.25) < 1e-15);
  // One whose Zelf gives it no Greep looks beside its aim at nothing.
  assert.equal(lookClaim({ ...base, greepZelf: 0, greep: 0, aim: "other" }), 0);
  assert.equal(lookClaim({ ...base, greepZelf: 0, greep: 0, aim: "this" }), 1);
});
