import test from "node:test";
import assert from "node:assert/strict";

import { eigenValueAt } from "../src/formulas.js";
import { Veld } from "../src/veld.js";
import { SpeelgoedWet } from "../src/wetten/speelgoed.js";
import { makeDeclaration } from "../test-support/fixtures.js";

const VORMING = {
  y0: 0.4, drempel: 0.5, leeg: 0.3,
  waarden: { t0: 1, lam0: 3, I0: 0, ups: 0.3, upsR: 0.03, lean: 0.4, gR: 0.5, thetaA: 0.01, etaA: 0.05, thetaPi: 0.01, thetaLambda: 1e-9 }
};
const START = {
  W: 0.3,
  thetaNew: 0.1,
  step: 0.02,
  nieuw: {
    drempel: 0.6, leeg: 0.3, trouw: 0.2, zelfEigen: 0.05,
    waarden: { D: 1, t0: 1, lam0: 3, I0: 0, ups: 0.3, upsR: 0.03, lean: 0.4, gR: 0.5, thetaA: 0.01, etaA: 0.05, thetaPi: 0.01, thetaLambda: 1e-9 }
  }
};

// One Solo, short of its Drempel, its Leeg and Zelf carrying it across: its
// crossing towards Naar joins its own Trouw, a Winst past its Vol pole.
function bearing() {
  const declaration = makeDeclaration();
  declaration.relaties = declaration.relaties.filter((relatie) => relatie.naam === "A");
  declaration.octaven[0].vorming = structuredClone(VORMING);
  declaration.octaven[0].start = structuredClone(START);
  declaration.octaven[0].medium.outside = 40;
  const band = declaration.relaties[0].spectra.Band;
  Object.assign(band, { eigen: 0.2, drempel: 0.7, leeg: 0.5, trouw: 0.55, zelfEigen: 0.4, zelfEcho: 0.9, joined: false });
  return declaration;
}

function run(declaration, until) {
  const records = [];
  const veld = Veld.open(declaration, { logger: { record: (record) => records.push(record) } });
  try {
    veld.advanceTo(until);
  } catch (error) {
    records.push({ kind: "error", what: { message: error.message } });
  }
  return { veld, records };
}

test("§XI: a Winst past the Vol pole bears one newborn for each θ_new of its excess", () => {
  const { veld, records } = run(bearing(), 3);
  assert.equal(records.find((record) => record.kind === "error"), undefined);
  const start = records.find((record) => record.kind === "start");
  assert.ok(start, "A must bear in this room");
  assert.equal(start.relatie, "A");
  assert.equal(start.what.newborns.length, Math.floor((start.what.excess + 1e-12) / START.thetaNew));
  const births = records.filter((record) =>
    record.kind === "forming" &&
    record.what.birth &&
    record.madeBy.kind === start.madeBy.kind &&
    record.madeBy.sequence === start.madeBy.sequence
  );
  const handed = births.reduce((sum, record) => sum + record.what.trouw, 0);
  assert.ok(Math.abs(handed - start.what.excess) < 1e-12, "the excess becomes the newborns' Trouw");
  // Its books close: what it bore is booked as borne, every binding closes.
  assert.ok(Math.abs(veld.read().octaven.General.snapshot.closure) < 1e-9);
  assert.ok(veld.read("A").bore > 0);
  // Each plans one look and one look at itself. Any other of its looks in the
  // queue is stale, passed over as it comes.
  const saved = veld.save();
  const planned = new Set();
  for (const event of saved.queue.items) {
    const version = { look: "lookVersion", "zelf look": "zelfLookVersion" }[event.kind];
    if (!version || saved.wetten.General.state.find((state) => state.naam === event.relatie)[version] !== event.version) continue;
    assert.equal(planned.has(event.name), false, `${event.name} was planned twice`);
    planned.add(event.name);
  }
  assert.ok(planned.size > 0);
});

test("§XI: a newborn is born across, carried by the parent that binds it most, until their Duo first crosses", () => {
  const { veld, records } = run(bearing(), 3);
  const start = records.find((record) => record.kind === "start");
  assert.ok(start);
  const name = start.what.newborns[0];
  const birthMoment = start.moment;
  const outAt = records.find((record) => record.kind === "change" && record.relatie === name && record.what.quantity === "carried");
  const bond = `A–${name}`;
  const bondCrossed = records.find((record) => record.kind === "crossing" && record.relatie === bond);
  if (outAt) {
    assert.ok(bondCrossed || records.some((record) => record.kind === "einde"), "it comes out at a crossing or an ending");
    assert.ok(outAt.moment >= birthMoment);
  } else {
    assert.equal(veld.read(name).carriedBy, "A");
  }
  const born = veld.read().relaties[name];
  if (born) assert.equal(born.kind, "Solo");
});

test("§II.1, The first motion kept: of a newborn nothing is read in a whole before its first signal arrives", () => {
  const declaration = bearing();
  const [octaaf] = declaration.octaven;
  const [a] = declaration.relaties;
  Object.assign(octaaf.waarden, { kMed: 0, beta: 0 });
  Object.assign(octaaf.medium, { speed: 1, reach: 1 });
  // It is born a wide step beyond its parent, seen from the one that reads
  // them; and their Duo stands well short of its Drempel.
  octaaf.start.step = 1;
  octaaf.vorming.drempel = 5;
  Object.assign(a.waarden, { ups: 1e-12, thetaA: 1e6 });
  a.plaats = { x: 0, y: 0 };
  const reader = structuredClone(a);
  Object.assign(reader, { naam: "R", plaats: { x: 0.5, y: 0 } });
  Object.assign(reader.waarden, { lam0: 40, thetaPi: 0.01 });
  Object.assign(reader.spectra.Band, { eigen: 2, drempel: -5, leeg: 1.45, zelfEigen: 0.55, zelfEcho: 2, joined: true });
  declaration.relaties.push(reader);
  const { veld, records } = run(declaration, 0);
  const start = () => records.find((record) => record.kind === "start");
  while (!start()) veld.advance(0.01);
  const { moment, what: { newborns: [naam] } } = start();
  const from = veld.read(naam).plaats;
  const far = Math.hypot(from.x - 0.5, from.y);
  assert.ok(far > 1.3);
  // The two have formed: that comes from the parent, and nothing yet of the other.
  veld.advanceTo(moment + 0.7);
  const stateOf = (name) => veld.save().wetten.General.state.find((state) => state.naam === name);
  const { at, echo } = stateOf("R").read[`A–${naam}`];
  assert.ok(at >= moment + 0.5 && at < moment + far);
  const kept = stateOf("A").spectra.Band.history;
  const motion = kept.findLast(({ t0 }) => t0 <= at - 0.5 + 1e-9);
  const parent = eigenValueAt(motion, Math.max(at - 0.5, motion.t0));
  assert.ok(Math.abs(echo.Band - parent) < 1e-9, `it reads ${echo.Band}, its parent stood at ${parent}`);
});

test("Schrift I §IV.3: where no Solo lives, the Veld turns, and the next opens with its Rouw as Trouw", () => {
  const declaration = makeDeclaration();
  declaration.octaven[0].vorming = structuredClone(VORMING);
  for (const relatie of declaration.relaties) {
    relatie.spectra.Band.trouw = relatie.leden.length === 0 ? 0.2 : relatie.spectra.Band.trouw;
    if (relatie.leden.length === 0) relatie.spectra.Band.leeg = 0.05;
  }
  // Nothing holds these Solos: each ends at its first Vonk of its own.
  for (const relatie of declaration.relaties.filter((r) => r.leden.length === 2)) relatie.spectra.Band.trouw = 0.01;
  const { veld, records } = run(declaration, 10);
  const turning = records.find((record) => record.kind === "einde" && record.relatie === null);
  assert.ok(turning, "every Solo ends here, and the Veld turns");
  assert.equal(turning.what.veld, "turning");
  const turned = veld.read().octaven.General.snapshot.turned;
  assert.deepEqual(turned.stilte, turning.what.stilte);
  assert.ok(turned.stilte.Band > 0);

  const next = makeDeclaration();
  next.octaven[0].stilte = turned.stilte;
  const opened = Veld.open(next);
  const solos = next.relaties.filter((relatie) => relatie.leden.length === 0);
  for (const relatie of solos) {
    const expected = relatie.spectra.Band.trouw + turned.stilte.Band / solos.length;
    assert.ok(Math.abs(opened.read(relatie.naam).spectra.Band.trouw - expected) < 1e-12);
  }
});

test("a Veld that bore saves and loads with its newborns", () => {
  const { veld, records } = run(bearing(), 3);
  assert.ok(records.some((record) => record.kind === "start"));
  const loaded = Veld.load(JSON.parse(JSON.stringify(veld.save())), { wetten: [SpeelgoedWet] });
  assert.deepEqual(loaded.read(), veld.read());
  loaded.advanceTo(5);
  assert.ok(Math.abs(loaded.read().octaven.General.snapshot.closure) < 1e-9);
});
