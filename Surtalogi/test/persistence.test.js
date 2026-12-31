import test from "node:test";
import assert from "node:assert/strict";

import { Veld } from "../src/veld.js";
import { OpeningRefusedError } from "../src/errors.js";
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
      assert.equal(error.code, "UNSUPPORTED_FORMING");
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

test("pre-trajectory v1 saves are refused instead of inventing an open quantity", () => {
  const saved = JSON.parse(JSON.stringify(Veld.open(makeDeclaration()).save()));
  saved.version = 1;
  for (const relation of saved.declaration.relaties) delete relation.waarden.thetaLambda;
  for (const state of saved.wetten.General.state) {
    delete state.waarden.thetaLambda;
    for (const spectrum of Object.values(state.spectra)) delete spectrum.trajectory;
  }
  assert.throws(
    () => Veld.load(saved, { wetten: [SpeelgoedWet] }),
    (error) => error.name === "PersistenceError" && /Unknown Surtalogi save format/.test(error.message)
  );
});

test("pre-Traagheid v2 saves are refused instead of inventing Echo rates", () => {
  const saved = JSON.parse(JSON.stringify(Veld.open(makeDeclaration()).save()));
  saved.version = 2;
  assert.throws(
    () => Veld.load(saved, { wetten: [SpeelgoedWet] }),
    (error) => error.name === "PersistenceError" && /Unknown Surtalogi save format/.test(error.message)
  );
});

test("v3 saves, from before a Gevoel could stand in a Veld, are refused instead of guessing who meets whom as one", () => {
  const saved = JSON.parse(JSON.stringify(Veld.open(makeDeclaration()).save()));
  saved.version = 3;
  assert.throws(
    () => Veld.load(saved, { wetten: [SpeelgoedWet] }),
    (error) => error.name === "PersistenceError" && /Unknown Surtalogi save format/.test(error.message)
  );
});

test("a malformed v4 Speelgoed save is refused instead of reconstructing open state", () => {
  const opened = Veld.open(makeDeclaration()).save();
  for (const damage of [
    (saved) => delete saved.wetten.General.state[0].waarden.I0,
    (saved) => delete saved.wetten.General.state[0].stands,
    (saved) => delete saved.wetten.General.state[0].spectra.Band.zelfEchoRate,
    (saved) => delete saved.wetten.General.state[3].sides.A.spectra.Band.rate,
    (saved) => {
      const rest = saved.wetten.General.cells[0][1].rest;
      rest.positive = { spectra: { Band: { trouw: 0.1, z: 0.1, echo: 0.2, rate: 0, signal: 0.3 } } };
      delete rest.positive.spectra.Band.signal;
    },
    (saved) => delete saved.wetten.General.state[0].spectra.Band.trajectory,
    (saved) => delete saved.wetten.General.state[0].spectra.Band.trajectory.waking,
    (saved) => delete saved.wetten.General.state[0].spectra.Band.trajectory.since,
    (saved) => { saved.wetten.General.state[0].spectra.Band.trajectory.state = "Dood"; },
    (saved) => { saved.wetten.General.state[0].spectra.Band.trajectory.gap = null; },
    (saved) => { saved.wetten.General.state[0].spectra.Band.trajectory.pending = {}; }
  ]) {
    const saved = JSON.parse(JSON.stringify(opened));
    damage(saved);
    assert.throws(
      () => Veld.load(saved, { wetten: [SpeelgoedWet] }),
      (error) => error instanceof OpeningRefusedError
    );
  }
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

test("loading refuses an event queue that repeats a sequence", () => {
  const saved = Veld.open(makeDeclaration()).save();
  const duplicate = JSON.parse(JSON.stringify(saved));
  duplicate.queue.items.push({ ...duplicate.queue.items[0] });
  assert.throws(
    () => Veld.load(duplicate, { wetten: [SpeelgoedWet] }),
    (error) => error.code === "INVALID_EVENT_QUEUE"
  );
});

test("loading owns nested future event payloads", () => {
  const veld = Veld.open(makeDeclaration());
  veld.write({
    at: 5,
    relatie: "A",
    spectrum: "Band",
    value: { nested: 1 }
  });
  const saved = JSON.parse(JSON.stringify(veld.save()));
  const loaded = Veld.load(saved, { wetten: [SpeelgoedWet] });
  const future = saved.queue.items.find((event) => event.kind === "schrift");
  future.carries.nested = 99;
  const loadedFuture = loaded.save().queue.items.find((event) => event.kind === "schrift");
  assert.equal(loadedFuture.carries.nested, 1);
});

