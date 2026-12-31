import test from "node:test";
import assert from "node:assert/strict";

import { Veld } from "../src/veld.js";
import { HostRefusalError, OpeningRefusedError } from "../src/errors.js";
import { makeDeclaration } from "../test-support/fixtures.js";

const VORMING = {
  y0: 0.4, drempel: 0.5, leeg: 0.3,
  waarden: { t0: 1, lam0: 3, I0: 0, ups: 0.3, upsR: 0.03, lean: 0.4, gR: 0.5, thetaA: 0.01, etaA: 0.05, thetaPi: 0.01, thetaLambda: 1e-9 }
};

// A Medium that keeps its Warmte stretch by stretch, under a God that gives.
function fielded({ gift = 2, takeUp = 0.5, even = 1 } = {}) {
  const declaration = makeDeclaration();
  declaration.octaven[0].vorming = structuredClone(VORMING);
  delete declaration.octaven[0].medium.outside;
  declaration.octaven[0].medium.field = {
    size: 0.25, extent: { x: [-1, 1], y: [-1, 1] }, even, capacity: 4, g: 0.3
  };
  declaration.octaven[0].god = { gift };
  declaration.octaven[0].godin = { takeUp };
  return declaration;
}

test("§VI, Where it stands: a field opens even, stretch by stretch, and its books close", () => {
  const veld = Veld.open(fielded());
  const snapshot = veld.read().octaven.General.snapshot;
  assert.equal(snapshot.field.cells.length, 64);
  for (const [, warmte] of snapshot.field.cells) assert.equal(warmte, 1);
  assert.ok(Math.abs(snapshot.closure) < 1e-9);
});

test("a stretch takes in what the God gives and gives up towards the Godin, settling between them", () => {
  const declaration = fielded({ gift: 2, takeUp: 0.5 });
  const veld = Veld.open(declaration);
  // Where no Relatie stands, nothing else moves what a stretch holds.
  const stretch = (value) => Math.floor((value + 1) / 0.25);
  const stand = new Set(declaration.relaties.filter(({ plaats }) => plaats)
    .map(({ plaats }) => `${stretch(plaats.x)},${stretch(plaats.y)}`));
  for (const moment of [0.5, 4, 30]) {
    try {
      veld.advanceTo(moment);
    } catch (error) {
      assert.equal(error.code, "UNSUPPORTED_FORMING");
    }
    const { field, closure } = veld.read().octaven.General.snapshot;
    const settles = 4 + (1 - 4) * Math.exp(-0.5 * veld.moment);
    const empty = field.cells.filter(([key]) => !stand.has(key));
    assert.equal(empty.length, 64 - 3);
    for (const [key, warmte] of empty) assert.ok(Math.abs(warmte - settles) < 1e-9, `${key} reads ${warmte}, not ${settles}`);
    assert.ok(Math.abs(closure) < 1e-9, `closure ${closure}`);
  }
  assert.ok(veld.read("B").temperature > 0.5);
});

test("a covenant sets how strongly the God gives, while the Veld runs", () => {
  const records = [];
  const veld = Veld.open(fielded({ gift: 0.2, takeUp: 0.5 }), { logger: { record: (record) => records.push(record) } });
  veld.advanceTo(5);
  const cold = veld.read().octaven.General.snapshot.field.cells.reduce((sum, [, w]) => sum + w, 0);
  veld.covenant({ god: { gift: 3 } });
  const covenant = records.find((record) => record.kind === "covenant");
  assert.ok(covenant);
  const change = records.find((record) => record.kind === "change" && record.what.quantity === "gift");
  assert.equal(change.what.after, 3);
  assert.deepEqual(change.madeBy, { kind: "covenant", sequence: covenant.sequence });
  try {
    veld.advanceTo(15);
  } catch (error) {
    assert.equal(error.code, undefined, error.message);
  }
  const warm = veld.read().octaven.General.snapshot.field.cells.reduce((sum, [, w]) => sum + w, 0);
  assert.ok(warm > 3 * cold, `${warm} against ${cold}`);
  assert.ok(Math.abs(veld.read().octaven.General.snapshot.closure) < 1e-6);
  assert.throws(() => veld.covenant({ god: { gift: -1 } }), HostRefusalError);
});

test("a stretch holds at least as much as one inside, so what forms there can take its share", () => {
  const thin = fielded();
  thin.octaven[0].medium.field.capacity = 0.75;
  assert.throws(() => Veld.open(thin), OpeningRefusedError);
  thin.octaven[0].medium.field.capacity = 1;
  assert.ok(Veld.open(thin));
});

test("a field takes no outside, and a God's gift needs a field", () => {
  const both = fielded();
  both.octaven[0].medium.outside = 3;
  assert.throws(() => Veld.open(both), OpeningRefusedError);
  const plain = makeDeclaration();
  plain.octaven[0].god = { gift: 1 };
  plain.octaven[0].godin = { takeUp: 1 };
  assert.throws(() => Veld.open(plain), OpeningRefusedError);
  assert.throws(() => Veld.open(makeDeclaration()).covenant({ god: { gift: 1 } }), HostRefusalError);
});
