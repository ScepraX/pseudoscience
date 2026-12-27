import test from "node:test";
import assert from "node:assert/strict";

import { eigenMotion, eigenValueAt, passingOf, sideOf, valueOf } from "../src/formulas.js";

// A course from one value towards another at its own pace, as it leaves at t0.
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
