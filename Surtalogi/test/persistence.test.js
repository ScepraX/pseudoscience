import test from "node:test";
import assert from "node:assert/strict";

import { Veld } from "../src/veld.js";
import { SpeelgoedWet } from "../src/wetten/speelgoed.js";
import { makeDeclaration } from "../test-support/fixtures.js";

test("a save holds what the Veld holds, and a loaded Veld goes on by chance", () => {
  const original = Veld.open(makeDeclaration({ crossings: true }));
  original.advanceTo(3);
  const saved = original.save();
  const loaded = Veld.load(saved, { wetten: [SpeelgoedWet] });
  assert.deepEqual(loaded.read(), original.read());
  assert.deepEqual(loaded.save(), saved);
  assert.equal(JSON.stringify(saved).includes("seed"), false);
  for (const veld of [original, loaded]) {
    try {
      veld.advanceTo(7);
    } catch (error) {
      assert.equal(error.code, "UNSUPPORTED_EINDE");
    }
    assert.ok(veld.moment > 3);
    assert.ok(Math.abs(veld.read().octaven.General.snapshot.closure) < 1e-12);
  }
});

test("loading refuses a save when its Wet is not supplied", () => {
  const saved = Veld.open(makeDeclaration()).save();
  assert.throws(
    () => Veld.load(saved),
    /was not supplied while loading/
  );
});

test("save data is frozen and serialisable JSON", () => {
  const veld = Veld.open(makeDeclaration());
  veld.advanceTo(2);
  const saved = veld.save();
  assert.ok(Object.isFrozen(saved));
  const json = JSON.stringify(saved);
  assert.ok(json.length > 0);
  assert.equal(JSON.parse(json).format, "surtalogi.veld");
});

