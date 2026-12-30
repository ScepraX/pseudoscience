import test from "node:test";
import assert from "node:assert/strict";

import { eigenMotion, eigenValueAt, passingOf, sideOf, valueOf, weightedCrossingMoment } from "../src/formulas.js";
import { Veld } from "../src/veld.js";
import { makeDeclaration } from "../test-support/fixtures.js";

// A course from one value towards another at its own speed, as it leaves at t0.
function course(x0, target, T, t0 = 0) {
  return Object.assign(eigenMotion(x0, 0), { target, T, t0 });
}

test("several courses read together pass a level where their sum does, and no passing is missed", () => {
  const between = (low, high) => low + (high - low) * Math.random();
  let found = 0;
  for (let run = 0; run < 1500; run += 1) {
    const still = Math.random();
    const terms = Array.from({ length: 1 + Math.floor(7 * Math.random()) }, () => {
      const x0 = between(-1, 2);
      const motion = course(x0, Math.random() < still ? x0 : between(-1, 2), between(0.2, 2.2), -Math.random());
      return { weight: Math.random(), motion, delay: Math.random() < 0.3 ? 0 : Math.random() };
    });
    const from = between(1, 3);
    const until = Math.random() < 0.5 ? Infinity : from + 2 * Math.random() ** 2;
    // a level near where they go from here, so that many pass it and many do not
    const [here, there] = [valueOf(terms, from), valueOf(terms, from + 4 * Math.random())];
    const level = here + (there - here) * between(-0.3, 1.3);
    const side = sideOf(terms, from, level, 0);
    const at = passingOf(terms, level, side, from, until);
    if (at !== null) {
      found += 1;
      assert.ok(at >= from && at < until, `it passes at ${at}, between ${from} and ${until}`);
      assert.ok(Math.abs(valueOf(terms, at) - level) < 1e-11, "where it passes it stands at the level");
    }
    const end = at ?? Math.min(until, from + 30);
    for (let step = 0; step < 200; step += 1) {
      const moment = from + (end - from) * step / 200;
      const past = valueOf(terms, moment) - level;
      assert.ok(Math.abs(past) < 1e-9 || (past > 0 ? 1 : 0) === side, `passed unseen at ${moment}`);
    }
  }
  assert.ok(found > 200, `${found} found`);
});

test("where one course alone still moves, they pass exactly where it carries them", () => {
  const moving = course(0, 1, 0.8);
  const terms = [{ weight: 1, motion: moving }, { weight: 3, motion: course(0.4, 0.4, 1) }];
  // (x + 3·0.4)/4 = 0.5 where x = 0.8, at T·ln 5
  const at = passingOf(terms, 0.5, 0, 0);
  assert.ok(Math.abs(at - 0.8 * Math.log(5)) < 1e-12);
  assert.ok(Math.abs(eigenValueAt(moving, at) - 0.8) < 1e-12);
  // a stretch that ends before it holds no passing, and one that ends after it does
  assert.equal(passingOf(terms, 0.5, 0, 0, at - 1e-6), null);
  assert.ok(Math.abs(passingOf(terms, 0.5, 0, 0, at + 1e-6) - at) < 1e-12);
});

test("courses that carry each other over a level and back pass it both ways", () => {
  // a quick rise and a slow fall: together above the level for a while alone
  const terms = [{ weight: 1, motion: course(0, 1, 0.2) }, { weight: 1, motion: course(1, 0, 3) }];
  const up = passingOf(terms, 0.8, 0, 0);
  assert.ok(up !== null && Math.abs(valueOf(terms, up) - 0.8) < 1e-12);
  const down = passingOf(terms, 0.8, 1, up + 1e-6);
  assert.ok(down > up && Math.abs(valueOf(terms, down) - 0.8) < 1e-12);
  assert.equal(passingOf(terms, 0.8, 0, down + 1e-6), null);
});

test("§VI, At a Drempel: what comes to rest on a Drempel stands on the side it came from, and crosses nothing", () => {
  for (const T of [0.2, 0.7, 1, 2]) {
    for (const [level, x0, x1, side] of [[0.5, 0, 0.2, 0], [0.5, 1, 0.8, 1], [6, 2, 5, 0], [6, 9, 7, 1]]) {
      const terms = [{ weight: 1, motion: course(x0, level, T) }, { weight: 2, motion: course(x1, level, 0.5 * T) }];
      for (let moment = 0; moment < 45 * T; moment += 0.01) {
        assert.equal(sideOf(terms, moment, level, side), side);
        assert.equal(weightedCrossingMoment(terms, level, side, moment), null);
      }
      // One that is at it on its way past it crosses it there.
      const past = [{ weight: 1, motion: course(level, 2 * level - x0, T) }];
      assert.deepEqual(weightedCrossingMoment(past, level, side, 0), { moment: 0, met: true });
      assert.equal(sideOf(past, 0, level, side), 1 - side);
    }
  }
});

test("§VI, At a Drempel: one at rest on its reader's Drempel is read short of it, and brings nothing new", () => {
  const declaration = makeDeclaration();
  declaration.octaven[0].waarden.kMed = 0;
  declaration.relaties = declaration.relaties.slice(0, 2);
  const [a, b] = declaration.relaties;
  for (const relatie of [a, b]) Object.assign(relatie.waarden, { ups: 1e-9, thetaA: 1e6, thetaPi: 0.01 });
  Object.assign(a.spectra.Band, {
    eigen: 0.9,
    leeg: 0.9,
    trouw: 0.3,
    zelfEigen: 0.3,
    zelfEcho: 0.9,
    joined: true
  });
  // B holds itself at rest past its own Drempel, on that of A: A has read it on
  // no side yet.
  Object.assign(b.spectra.Band, {
    eigen: 0.72,
    leeg: -0.28,
    drempel: 0.5,
    trouw: 1,
    zelfEigen: 0.6,
    zelfEcho: 0.72,
    joined: true
  });
  const veld = Veld.open(declaration);
  const looks = [];
  veld.onRecord((record) => { if (record.relatie === "A") looks.push(record); }, "look");
  const shown = () => veld.save().wetten.General.state.find((state) => state.naam === "A").read.B.shown.Band;
  veld.advanceTo(4);
  assert.deepEqual([looks.length, shown()], [0, "010"]);
  // Past it, it is new.
  veld.write({ relatie: "B", spectrum: "Band", value: 0.9 });
  veld.advanceTo(8);
  assert.deepEqual([looks.length, shown()], [1, "110"]);
});
