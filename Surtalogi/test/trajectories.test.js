import test from "node:test";
import assert from "node:assert/strict";

import { Veld } from "../src/veld.js";
import { learnTrouw } from "../src/formulas.js";
import { SpeelgoedWet } from "../src/wetten/speelgoed.js";
import { makeDeclaration } from "../test-support/fixtures.js";

// Formal Structure §VII, Reciprocation trajectories, and its tests in §VII.1.

const THETA = 0.1;
const RHO = 0.1;
const YQ = 1e-4;
const near = (a, b, tolerance = 1e-9) => assert.ok(Math.abs(a - b) <= tolerance, `${a} is not ${b}`);

// One Solo, A, far past its Drempel, in a Medium so slow that its Eigen stands
// where a Schrift sets it. Its gap lies between that Eigen and its Zelf's Echo
// of it, which steps at each look of its Zelf at itself. Two others stand out
// of reach, each in a Duo with it whose own Drempel a Schrift can carry it over.
function alone({ trouw = 0.4, joined = true, gap = 0.5, field = null } = {}) {
  const declaration = makeDeclaration();
  const [octaaf] = declaration.octaven;
  Object.assign(octaaf.waarden, { rho: RHO, yq: YQ, kMed: 0 });
  octaaf.medium.tauM = 1e12;
  if (field) {
    octaaf.medium.field = { size: 1e5, extent: { x: [-1e5, 1e5], y: [-1e5, 1e5] }, even: 0, capacity: 4, g: 0.5 };
    octaaf.medium.warmte = 0;
    octaaf.god = { gift: 0 };
    octaaf.godin = { takeUp: 1e-6 };
  }
  declaration.relaties = declaration.relaties.filter(({ naam }) => naam !== "BC");
  for (const relatie of declaration.relaties) {
    Object.assign(relatie.waarden, { ups: 1e-12, thetaA: 1e6, thetaPi: 1, thetaLambda: 1e-9 });
    Object.assign(relatie.spectra.Band, { drempel: -100, leeg: 5, zelfEigen: 1 });
    if (relatie.leden.length === 0) Object.assign(relatie.spectra.Band, { eigen: 0, zelfEcho: 0 });
    else Object.assign(relatie.spectra.Band, { drempel: 50, leeg: 90, trouw: YQ, joined: false });
  }
  const [a, b, c] = declaration.relaties;
  b.plaats = { x: 9e4, y: 0 };
  c.plaats = { x: 0, y: 9e4 };
  a.waarden.thetaLambda = THETA;
  Object.assign(a.spectra.Band, { eigen: 3, zelfEcho: 3 - gap, trouw, joined });
  const records = [];
  const veld = Veld.open(declaration, { logger: { record: (record) => records.push(record) } });
  const held = () => veld.save().wetten.General.state.find(({ naam }) => naam === "A");
  const band = () => veld.read("A").spectra.Band;
  return {
    veld,
    records,
    band,
    // The next look A's Zelf takes at itself reads this gap: the Schrift sets
    // its Eigen where what that look leaves of the gap is it.
    look(gap) {
      const { nextZelfLook, lastZelfLook, tijd } = held();
      const left = Math.exp(-(nextZelfLook - lastZelfLook) * tijd);
      const { eigen, zelfEcho } = band();
      veld.write({ relatie: "A", spectrum: "Band", value: zelfEcho + gap / left - eigen });
      veld.advanceTo(nextZelfLook);
      return band().trajectory;
    },
    // A crossing of another Relatie A holds: its Partner's Eigen carries it over.
    wake(partner) {
      veld.write({ relatie: partner, spectrum: "Band", value: 1e4 });
      const crossing = records.at(-1) && records.findLast((record) => record.kind === "crossing");
      assert.equal(crossing.relatie, `A${partner}`);
    },
    switches: () => records.filter((record) => record.kind === "switch" && record.relatie === "A")
  };
}

test("§VII: each of the six switches is a crossing of the Relatie itself, its Vonk what it moves of its Trouw", () => {
  const { veld, look, wake, band, records, switches } = alone();
  assert.deepEqual([band().trajectory.state, band().trajectory.keptSide, band().trajectory.helling], ["Zweven", 1, null]);
  // It closes, and trembles across parity by less than half its Trouw.
  for (const gap of [0.3, -0.1, 0.12, -0.15]) {
    near(look(gap).gap, gap);
    assert.deepEqual([band().trajectory.state, band().trajectory.keptSide], ["Zweven", 1]);
  }
  assert.equal(switches().length, 0);

  const steps = [
    [-0.3, "Ontwaking", "Zweven", "Leven", 1, 1],     // past parity by more than its Marge
    [-0.5, "Bezinking", "Leven", "Zweven", -1, 1],    // it opens again on the far side
    [-0.499, "Verstijving", "Zweven", "Dood", -1, 1], // it stops moving
    ["B"],
    [-0.1, "Ontdooiing", "Dood", "Zweven", 1, 1],     // it moves again
    [-0.1001, "Verstijving", "Zweven", "Dood", -1, 1],
    ["C"],
    [0.4, "Herrijzenis", "Dood", "Leven", 1, 2],      // it moves again, and past parity
    [0.3999, "Verkwisting", "Leven", "Dood", -1, 2]   // across, it stops moving
  ];
  let taken = 0;
  let { trouw } = band();
  let { warmte } = veld.read("A");
  for (const [gap, name, from, to, direction, thresholds] of steps) {
    if (name === undefined) {
      wake(gap);
      continue;
    }
    const read = look(gap);
    taken += 1;
    assert.equal(switches().length, taken, `${name} at ${gap}`);
    const { what, sequence } = switches().at(-1);
    assert.deepEqual([what.switch, what.from, what.to, what.direction, read.state], [name, from, to, direction, to]);
    // Its own Trouw moves by one part for each Drempel, in whole Quanta, and
    // what that changes of ε is its Vonk, paid by the Warmte inside it.
    const after = learnTrouw(trouw, Array(thresholds).fill(direction * trouw), RHO, YQ);
    assert.equal(band().trouw, after);
    assert.equal(what.parts.length, thresholds);
    assert.ok(what.parts.every((part) => part.binding === "A" && Math.sign(part.energie) === direction));
    near(what.parts.reduce((sum, part) => sum + part.energie, 0), after - trouw, 1e-12);
    near(veld.read("A").warmte, warmte - (after - trouw), 1e-12);
    assert.ok(records.some((record) => record.kind === "vonk" && record.what.switch === name && record.madeBy.sequence === sequence));
    trouw = after;
    ({ warmte } = veld.read("A"));
    near(veld.read().octaven.General.snapshot.closure, 0, 1e-11);
  }
});

test("§VII: a passage into Leven and out again leaves its Trouw weaker by ρ² of what held it", () => {
  const { look, band, switches } = alone();
  const { trouw } = band();
  look(-0.4);
  look(-0.6);
  assert.deepEqual(switches().map(({ what }) => what.switch), ["Ontwaking", "Bezinking"]);
  near(band().trouw, trouw * (1 - RHO ** 2), 2 * YQ);
  const energie = switches().flatMap(({ what }) => what.parts).reduce((sum, part) => sum + part.energie, 0);
  near(energie, band().trouw - trouw, 1e-12);
});

test("§VII: a switch of an enmity turns over, and one of a Trouw ε does not hold moves no Energie", () => {
  const enmity = alone({ trouw: -0.4 });
  enmity.look(-0.4);
  const [awakes] = enmity.switches();
  assert.equal(awakes.what.switch, "Ontwaking");
  near(enmity.band().trouw, -0.44, YQ);
  near(awakes.what.parts[0].energie, -0.04, YQ);

  const loose = alone({ joined: false });
  loose.look(-0.4);
  const [moves] = loose.switches();
  assert.equal(moves.what.switch, "Ontwaking");
  assert.deepEqual(moves.what.parts, []);
  near(loose.band().trouw, 0.44, YQ);
});

test("§VII: in Dood it reads its gap no more until a crossing, and thaws only past its Marge from where it froze", () => {
  const { look, wake, band, switches } = alone();
  const frozen = look(0.499);
  assert.equal(frozen.state, "Dood");
  // Its Zelf looks on, and its gap moves, unread.
  for (const gap of [0.1, -0.6, 0.9]) assert.deepEqual(look(gap), frozen);
  // Nor does a crossing read it: from there it is read at its looks again.
  wake("B");
  assert.deepEqual(band().trajectory, frozen);
  // It moves fast, and stands within its Marge of where it froze.
  const { trouw } = band();
  for (const gap of [0.499 - 0.45 * trouw, 0.499 + 0.45 * trouw]) {
    const read = look(gap);
    near(read.gap, gap);
    assert.ok(Math.abs(read.helling) > THETA);
    assert.equal(read.state, "Dood");
  }
  // Past it, it thaws at that look; its Helling is read from its last step.
  const before = band().trajectory;
  const read = look(0.499 - 0.55 * trouw);
  assert.equal(read.state, "Zweven");
  assert.deepEqual(switches().map(({ what }) => what.switch), ["Verstijving", "Ontdooiing"]);
  near(read.helling, -(read.gap - before.gap) / (before.gap * (read.at - before.at)), 1e-9);
});

test("§VII: the side its gap keeps turns only where it passes parity by more than its Marge", () => {
  // Frozen within its Marge on the far side, it still keeps the side it had.
  const { look, wake, band } = alone();
  look(0.1);
  look(-0.15);
  assert.equal(look(-0.1501).state, "Dood");
  assert.equal(band().trajectory.keptSide, 1);
  wake("B");
  assert.equal(look(0.15).state, "Zweven");
  assert.equal(band().trajectory.keptSide, 1);
  // Across, it runs back past parity and opens there: it keeps that side.
  assert.equal(look(-0.5).state, "Leven");
  assert.equal(look(-0.3).state, "Leven");
  assert.equal(look(0.3).state, "Leven");
  assert.equal(look(0.5).state, "Zweven");
  assert.equal(band().trajectory.keptSide, 1);
});

test("§VII: a step that starts at parity reads no Helling, and stops nothing", () => {
  const { look, band } = alone({ gap: 0 });
  assert.equal(band().trajectory.keptSide, 0);
  const first = look(0.05);
  assert.deepEqual([first.state, first.helling, first.keptSide], ["Zweven", null, 1]);
  assert.ok(look(0.04).helling > 0);
});

test("§VII and §VI, The supply: a switch its Warmte cannot pay waits, and is read again at every look", () => {
  const { veld, look, band, records, switches } = alone({ field: true });
  assert.equal(veld.read("A").warmte, 0);
  assert.equal(look(-0.3).state, "Zweven");
  assert.deepEqual([band().hungers, band().wait, band().zelfWait], [true, null, null]);
  const waits = () => records.filter((record) => record.kind === "wait" && record.what.which === "trajectory");
  assert.deepEqual(waits().map(({ what }) => [what.cause, what.switch]), [["hunger", "Ontwaking"]]);
  near(look(-0.25).gap, -0.25);
  assert.equal(band().hungers, true);
  // It runs back before any Warmte comes: what it waited for is gone.
  look(-0.1);
  assert.equal(band().hungers, false);
  // It passes again, and is taken as the Warmte comes, on the gap it reads then.
  look(-0.35);
  assert.equal(band().hungers, true);
  assert.equal(switches().length, 0);
  veld.covenant({ god: { gift: 5 } });
  assert.equal(look(-0.28).state, "Leven");
  const [awakes, ...more] = switches();
  assert.equal(more.length, 0);
  assert.deepEqual([awakes.what.switch, awakes.moment], ["Ontwaking", veld.moment]);
  near(awakes.what.gap, -0.28);
  assert.equal(band().hungers, false);
  near(veld.read().octaven.General.snapshot.closure, 0, 1e-9);
});

test("§VII: in a running Veld a gap steps only at its sides' looks, and a frozen one only after a crossing that woke it", () => {
  const taken = {};
  for (let run = 0; run < 12; run += 1) {
    const declaration = makeDeclaration({ crossings: true });
    declaration.octaven[0].waarden.rho = 0.1;
    for (const relatie of declaration.relaties) {
      relatie.waarden.thetaLambda = 0.4;
      relatie.spectra.Band.leeg += 0.35;
    }
    const lids = Object.fromEntries(declaration.relaties.map(({ naam, leden }) => [naam, leden.length > 0 ? leden : [naam]]));
    // One wakes at a crossing of one of its Leden, or of another Relatie one
    // of them holds; a Solo's one Lid is itself.
    const wakes = (naam, crossed) => lids[naam].includes(crossed) ||
      (crossed !== naam && lids[crossed].length > 1 && lids[crossed].some((lid) => lids[naam].includes(lid)));
    let records = [];
    const veld = Veld.open(declaration, { logger: { record: (record) => records.push(record) } });
    const trouw = Object.fromEntries(declaration.relaties.map(({ naam, spectra }) => [naam, spectra.Band.trouw]));
    const frozen = {};
    let last = veld.read().relaties;
    try {
      while (veld.moment < 30) {
        records = [];
        veld.advance(0.02);
        for (const { kind, relatie, moment, what } of records) {
          if (kind === "change" && what.quantity === "Trouw") trouw[relatie] = what.after;
          if (kind !== "crossing" && kind !== "switch") continue;
          if (kind === "switch") {
            taken[what.switch] = (taken[what.switch] ?? 0) + 1;
            const from = frozen[relatie];
            if (what.from === "Dood") {
              assert.ok(from.woken, `${relatie} thawed with no crossing that woke it`);
              assert.ok(Math.abs(what.helling) > 0.4);
              assert.ok(Math.abs(what.gap - from.gap) > 0.5 * Math.abs(trouw[relatie]));
            }
          }
          for (const naam in frozen) if (frozen[naam] && wakes(naam, relatie)) frozen[naam].woken = true;
          if (kind === "switch") frozen[relatie] = what.to === "Dood" ? { gap: what.gap, at: moment, woken: false } : null;
        }
        const now = veld.read().relaties;
        for (const [naam, { state, spectra }] of Object.entries(now)) {
          const [before, after] = [last[naam].spectra.Band.trajectory, spectra.Band.trajectory];
          if (state !== "live" || (before.gap === after.gap && before.helling === after.helling)) continue;
          const duo = lids[naam].length === 2;
          const looked = records.some((record) => record.moment === after.at && (duo
            ? record.kind === "look" && [record.relatie, record.what.at].some((one) => lids[naam].includes(one))
            : record.kind === "zelf look" && record.relatie === naam));
          assert.ok(looked, `${naam} read its gap at ${after.at}, with no look of a side of it`);
          if (frozen[naam] && frozen[naam].at < after.at) assert.ok(frozen[naam].woken, `${naam} read its gap in Dood`);
        }
        last = now;
      }
    } catch (error) {
      if (error.code !== "UNSUPPORTED_FORMING") throw error;
    }
  }
  for (const name of ["Verstijving", "Ontdooiing"]) assert.ok(taken[name] > 0, `no ${name} in ${JSON.stringify(taken)}`);
});

test("§VII: a trajectory saves and loads as it stands, asleep, woken or waiting", () => {
  const { veld, look, wake, band } = alone();
  const same = () => {
    const loaded = Veld.load(JSON.parse(JSON.stringify(veld.save())), { wetten: [SpeelgoedWet] });
    assert.deepEqual(loaded.read(), veld.read());
    assert.deepEqual(loaded.save(), veld.save());
  };
  look(0.499);
  look(0.2);
  same();
  wake("B");
  same();
  assert.equal(band().trajectory.state, "Dood");
  const hungry = alone({ field: true });
  hungry.look(-0.3);
  const loaded = Veld.load(JSON.parse(JSON.stringify(hungry.veld.save())), { wetten: [SpeelgoedWet] });
  assert.deepEqual(loaded.read(), hungry.veld.read());
  loaded.covenant({ god: { gift: 5 } });
  loaded.advance(1.5);
  assert.equal(loaded.read("A").spectra.Band.hungers, false);
});
