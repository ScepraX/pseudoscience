import test from "node:test";
import assert from "node:assert/strict";

import { Veld } from "../src/veld.js";
import { SpeelgoedWet } from "../src/wetten/speelgoed.js";
import { makeDeclaration } from "../test-support/fixtures.js";

const VORMING = {
  y0: 0.4,
  drempel: 0.6,
  leeg: 0.3,
  waarden: {
    t0: 1, lam0: 3, ups: 0.3, upsR: 0.03, lean: 0.4, gR: 0.5,
    thetaA: 0.01, etaA: 0.05, thetaPi: 0.01
  }
};

// Solos without a Duo between them, within reach and wanting, in a Medium
// that keeps Warmte of its own outside every binding.
function room(names = ["A", "B"], change = () => {}) {
  const declaration = makeDeclaration();
  declaration.relaties = declaration.relaties.filter((relatie) => names.includes(relatie.naam));
  declaration.octaven[0].vorming = structuredClone(VORMING);
  declaration.octaven[0].medium.outside = 40;
  for (const relatie of declaration.relaties) {
    relatie.waarden.thetaA = 1e-9;
    relatie.spectra.Band.leeg = 0.8;
  }
  change(declaration);
  return declaration;
}

function run(declaration, until) {
  const records = [];
  const veld = Veld.open(declaration, { logger: { record: (record) => records.push(record) } });
  veld.advanceTo(until);
  return { veld, records };
}

test("§III, The answer: two Zins that answer form a Duo, its Trouw at y⁰ and joined to nothing yet", () => {
  const { veld, records } = run(room(), 3);
  const formings = records.filter((record) => record.kind === "forming");
  assert.ok(formings.length > 0, "the two must answer in this room");
  for (const forming of formings) assert.deepEqual([...forming.what.leden].sort(), ["A", "B"]);
  // A Duo that ended is let go once nothing can still read it; the newest
  // one stands, or has ended too.
  const forming = formings.at(-1);
  const duo = veld.read().relaties[forming.relatie];
  const ended = records.some((record) => record.kind === "einde" && record.relatie === forming.relatie);
  assert.ok(duo || ended);
  if (duo && duo.state === "live") {
    assert.equal(duo.kind, "Duo");
    assert.ok(veld.read().relaties.A.lidVan.includes(forming.relatie));
  }
  // A new Relatie between the same Partners begins beside the Rouw of the old.
  if (formings.length > 1) {
    assert.ok(veld.read().relaties.A.rouw.length > 0);
  }
  const first = records.find((record) => record.relatie === forming.relatie && record.kind === "change" && record.what.quantity === "joined");
  if (!first && duo) assert.equal(duo.spectra.Band.joined, false);
  // It took in what its forming keeps of the Medium's Warmte, no Winst.
  assert.equal(forming.what.warmte, 20);
  const snapshot = veld.read().octaven.General.snapshot;
  assert.ok(Math.abs(snapshot.closure) < 1e-9);
  assert.equal(records.some((record) => record.kind === "refusal"), false);
});

test("§XII, Einde: a Duo that can no longer hold ends, each Partner keeping its Rouw, its Warmte going to them", () => {
  const declaration = makeDeclaration();
  declaration.octaven[0].vorming = structuredClone(VORMING);
  const duo = declaration.relaties.find((relatie) => relatie.naam === "AB");
  duo.spectra.Band.leeg = 0.1;
  duo.spectra.Band.trouw = 0.2;
  const { veld, records } = run(declaration, 3);
  const einde = records.find((record) => record.kind === "einde" && record.relatie === "AB");
  assert.ok(einde);
  assert.deepEqual(einde.what.ended, ["AB"]);
  const read = veld.read().relaties;
  assert.equal(read.AB.state, "ended");
  assert.ok(!read.A.lidVan.includes("AB") && !read.B.lidVan.includes("AB"));
  const rouwOfB = read.A.rouw.find((rouw) => rouw.of.includes("B"));
  const rouwOfA = read.B.rouw.find((rouw) => rouw.of.includes("A"));
  assert.ok(rouwOfB && rouwOfA);
  const heat = records.find((record) => record.kind === "change" && record.relatie === "AB" && record.what.to);
  assert.deepEqual([...heat.what.to].sort(), ["A", "B"]);
  assert.ok(Math.abs(veld.read().octaven.General.snapshot.closure) < 1e-9);
});

test("§XIII: a Rouw is permanent, takes in nothing after the last signals, and leans its keeper's Zelf", () => {
  const declaration = makeDeclaration();
  declaration.octaven[0].vorming = structuredClone(VORMING);
  const duo = declaration.relaties.find((relatie) => relatie.naam === "AB");
  duo.spectra.Band.leeg = 0.1;
  duo.spectra.Band.trouw = 0.2;
  const records = [];
  const veld = Veld.open(declaration, { logger: { record: (record) => records.push(record) } });
  veld.advanceTo(3);
  const ended = records.find((record) => record.kind === "einde" && record.relatie === "AB");
  const kept = veld.read("A").rouw.find((rouw) => rouw.of.includes("B"));
  assert.equal(kept.spectra.Band.trouw, 0.2);
  assert.ok(kept.until > ended.moment);
  veld.advanceTo(30);
  const later = veld.read("A").rouw.find((rouw) => rouw.of.includes("B"));
  assert.ok(later, "a Rouw is never let go");
  assert.equal(later.spectra.Band.trouw, 0.2);
  // An ended Relatie born at the opening stays declared, holding nothing.
  assert.equal(veld.read().relaties.AB.state, "ended");
});

test("§XIII, Reïncarnatie: an ended Solo's Zelf-Rouw rests in the Medium, and a forming binds its share", () => {
  const declaration = room(["A", "B", "C"], (d) => {
    const a = d.relaties.find((relatie) => relatie.naam === "A");
    a.spectra.Band.leeg = 0.1;
    a.spectra.Band.trouw = 0.2;
    a.plaats = { x: 40, y: 40 };
  });
  const { veld, records } = run(declaration, 6);
  const einde = records.find((record) => record.kind === "einde" && record.relatie === "A");
  assert.ok(einde, "A cannot hold and must end");
  const outsideAfter = records.find((record) => record.kind === "change" && record.relatie === "A" && record.what.to === "Medium");
  assert.ok(outsideAfter);
  const forming = records.find((record) => record.kind === "forming" && record.moment > einde.moment);
  if (forming) {
    assert.deepEqual(forming.what.zelfRouw, ["positive"]);
    const duo = veld.read().relaties[forming.relatie];
    assert.ok(duo.rouw.some((rouw) => rouw.of === "Zelf-Rouw"));
  }
  const resting = veld.read().octaven.General.snapshot.zelfRouw.positive;
  assert.ok(resting && resting.spectra.Band.trouw > 0);
  assert.ok(resting.spectra.Band.trouw <= 0.2 + 1e-12);
});

test("a Veld whose Relaties formed saves and loads with them", () => {
  const { veld, records } = run(room(), 3);
  const forming = records.find((record) => record.kind === "forming");
  assert.ok(forming);
  const saved = veld.save();
  assert.equal(saved.born.length >= 1, true);
  const loaded = Veld.load(JSON.parse(JSON.stringify(saved)), { wetten: [SpeelgoedWet] });
  assert.deepEqual(loaded.read(), veld.read());
  loaded.advanceTo(6);
  assert.ok(loaded.moment === 6 || loaded.halted);
});
