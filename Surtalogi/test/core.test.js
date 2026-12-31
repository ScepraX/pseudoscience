import test from "node:test";
import assert from "node:assert/strict";

import { Veld } from "../src/veld.js";
import {
  HostRefusalError,
  InvariantViolationError,
  OpeningRefusedError
} from "../src/errors.js";
import { ARITHMETIC_EPSILON } from "../src/math.js";
import { makeDeclaration } from "../test-support/fixtures.js";
import { STALE_SWEEP } from "../src/wetten/speelgoed.js";

test("opening is the first record and public reads are immutable", () => {
  const records = [];
  const veld = Veld.open(makeDeclaration(), {
    logger: { record: (record) => records.push(record) }
  });
  assert.equal(records[0].kind, "opening");
  const before = veld.read();
  assert.throws(() => {
    before.relaties.A.waarden = {};
  }, TypeError);
  assert.equal(veld.read().relaties.A.naam, "A");
});

test("unchanged host Lezingen reuse one immutable reading and invalidate at the next moment", () => {
  const veld = Veld.open(makeDeclaration());
  const snapshot = veld.read();
  assert.equal(veld.read(), snapshot);
  assert.equal(veld.read("A"), snapshot.relaties.A);
  const other = Veld.open(makeDeclaration());
  const named = other.read("A");
  assert.equal(other.read().relaties.A, named);
  assert.throws(() => { snapshot.relaties.A.waarden.t0 = -1; }, TypeError);
  veld.advanceTo(0.01);
  assert.notEqual(veld.read(), snapshot);
  assert.notEqual(veld.read("A"), snapshot.relaties.A);

  const standing = veld.read();
  veld.write({ relatie: "A", at: veld.moment + 0.5, spectrum: "Band", value: 0.01 });
  assert.equal(veld.read(), standing);
  veld.advanceTo(veld.moment + 0.25);
  assert.notEqual(veld.read(), standing);
  veld.advanceTo(veld.moment + 0.25);
  assert.notEqual(veld.read(), standing);
});

test("Relatie and Spectrum names remain own data keys", () => {
  const declaration = makeDeclaration();
  declaration.relaties = declaration.relaties.filter((relation) => relation.leden.length === 0);
  declaration.octaven[0].spectra = ["__proto__"];
  declaration.relaties[1].naam = "__proto__";
  for (const relation of declaration.relaties) {
    relation.spectra = Object.fromEntries([["__proto__", relation.spectra.Band]]);
    relation.waarden.thetaA = 1e6;
    relation.waarden.thetaPi = 0.1;
    relation.spectra.__proto__ = {
      eigen: 0.9,
      drempel: 0.6,
      leeg: 0.7,
      trouw: 0.3,
      zelfEigen: 0.3,
      zelfEcho: 0.9,
      joined: true
    };
  }
  const veld = Veld.open(declaration);
  veld.advanceTo(0.4);
  const read = veld.read();
  assert.ok(Object.hasOwn(read.relaties, "__proto__"));
  assert.equal(read.relaties.__proto__.naam, "__proto__");
  assert.ok(Object.hasOwn(read.relaties.__proto__.spectra, "__proto__"));
  assert.ok(Object.hasOwn(read.octaven, "General"));
  assert.ok(JSON.stringify(read).includes('"__proto__"'));
  const a = veld.save().wetten.General.state.find((state) => state.naam === "A");
  assert.ok(Object.hasOwn(a.read, "__proto__"));
  const loaded = Veld.load(veld.save(), { wetten: [declaration.octaven[0].wet] });
  assert.ok(Object.hasOwn(loaded.read().relaties, "__proto__"));
});

test("missing open values are refused, and only alike Leden at one Plaats are refused", () => {
  const missing = makeDeclaration();
  const refusals = [];
  delete missing.octaven[0].waarden.rho;
  assert.throws(
    () => Veld.open(missing, {
      logger: { record: (record) => refusals.push(record) }
    }),
    (error) => error instanceof OpeningRefusedError &&
      error.code === "INVALID_SPEELGOED_VALUE"
  );
  assert.equal(refusals[0].kind, "refusal");
  assert.match(refusals[0].what.reason, /rho/);

  const inertia = makeDeclaration();
  inertia.relaties[0].waarden.I0 = -0.1;
  assert.throws(
    () => Veld.open(inertia),
    (error) => error instanceof OpeningRefusedError && /I0/.test(error.message)
  );

  // One Plaats keeps as many books as there are bindings there (Formal
  // Structure §VI, From its Medium, and back): two Leden may stand at one.
  const equal = makeDeclaration();
  equal.relaties[1].plaats = { ...equal.relaties[0].plaats };
  // None aims at another, so none forms again after an ending.
  for (const relation of equal.relaties) relation.waarden.thetaA = 1e6;
  const shared = Veld.open(equal);
  assert.deepEqual(shared.read("B").plaats, shared.read("A").plaats);
  shared.advanceTo(5);

  const courses = makeDeclaration();
  courses.relaties = courses.relaties.filter((relation) => relation.leden.length === 0).slice(0, 2);
  courses.octaven[0].medium.course = true;
  courses.octaven[0].medium.speed = 100;
  for (const relation of courses.relaties) {
    relation.waarden = structuredClone(courses.relaties[0].waarden);
    relation.spectra = structuredClone(courses.relaties[0].spectra);
    relation.plaats = { x: 1, y: 1 };
  }
  Object.assign(courses.relaties[0], { koers: { x: 1, y: 0 }, massa: 1 });
  Object.assign(courses.relaties[1], { koers: { x: 2, y: 0 }, massa: 2 });
  const distinctCourses = Veld.open(courses);
  assert.deepEqual(distinctCourses.read("A").plaats, distinctCourses.read("B").plaats);

  courses.relaties[1].koers = structuredClone(courses.relaties[0].koers);
  courses.relaties[1].massa = courses.relaties[0].massa;
  assert.throws(
    () => Veld.open(courses),
    (error) => error instanceof OpeningRefusedError && error.code === "ALIKE_RELATIES"
  );

  const moving = Veld.open(makeDeclaration());
  moving.write({ relatie: "B", value: { plaats: { ...moving.read("A").plaats } } });
  assert.deepEqual(moving.read("B").plaats, moving.read("A").plaats);
  moving.advanceTo(5);
});

test("a current Schrift is taken as an event and leaves its moment unchanged", () => {
  const records = [];
  const veld = Veld.open(makeDeclaration({ crossings: true }), {
    logger: { record: (record) => records.push(record) }
  });
  veld.write({
    relatie: "A",
    spectrum: "Band",
    value: 0.01
  });
  assert.equal(veld.moment, 0);
  const schrift = records.findLast((record) => record.kind === "schrift");
  assert.equal(schrift.relatie, "A");
  assert.equal(schrift.spectrum, "Band");
  assert.equal(schrift.madeBy, "host");
  const after = records.slice(records.indexOf(schrift) + 1);
  assert.ok(after.length > 0);
  for (const record of after) {
    assert.deepEqual(record.madeBy, { kind: "schrift", sequence: schrift.sequence });
  }
  assert.ok(after.some((record) =>
    record.kind === "change" && record.what.quantity === "Eigen"
  ));
});

test("writeMany validates the whole host batch before it enters the schedule", () => {
  const veld = Veld.open(makeDeclaration());
  const before = veld.save().queue;
  assert.throws(
    () => veld.writeMany([
      { relatie: "A", spectrum: "Band", value: 0.01 },
      { relatie: "Missing", spectrum: "Band", value: 0.01 }
    ]),
    (error) => error instanceof HostRefusalError
  );
  assert.deepEqual(veld.save().queue, before);
  assert.deepEqual(veld.read(), Veld.open(makeDeclaration()).read());
});

test("writeMany takes each Schrift at its own moment", () => {
  const records = [];
  const declaration = makeDeclaration();
  declaration.relaties = declaration.relaties.filter((relation) => relation.leden.length === 0);
  for (const relation of declaration.relaties) {
    Object.assign(relation.waarden, { ups: 1e-9, thetaA: 1e6 });
    Object.assign(relation.spectra.Band, {
      eigen: 0.9,
      drempel: 0.6,
      leeg: 0.7,
      trouw: 0.3,
      zelfEigen: 0.3,
      zelfEcho: 0.9,
      joined: true
    });
  }
  const veld = Veld.open(declaration);
  veld.onRecord((record) => records.push(record), "schrift");
  veld.advanceTo(1);
  const taken = veld.writeMany([
    { relatie: "A", at: 1.75, spectrum: "Band", value: 0.01 },
    { relatie: "B", at: 1.25, spectrum: "Band", value: 0.01 },
    { relatie: "C", spectrum: "Band", value: 0.01 }
  ]);
  assert.equal(taken, 3);
  veld.advanceTo(2);
  assert.deepEqual(
    records.map((record) => [record.relatie, record.moment]),
    [["C", 1], ["B", 1.25], ["A", 1.75]]
  );
  // None is taken in the past, and a batch that names one is refused whole.
  const before = veld.save().queue;
  assert.throws(
    () => veld.writeMany([
      { relatie: "A", at: 3, spectrum: "Band", value: 0.01 },
      { relatie: "B", at: 1, spectrum: "Band", value: 0.01 }
    ]),
    (error) => error instanceof HostRefusalError
  );
  assert.deepEqual(veld.save().queue, before);
});

test("host reads during an event and writes to unknown Relaties are refused", () => {
  const veld = Veld.open(makeDeclaration());
  const unsubscribe = veld.onRecord((record) => {
    if (record.kind === "look") {
      assert.throws(() => veld.read(), HostRefusalError);
    }
  });
  veld.advance(0.8);
  unsubscribe();
  assert.throws(
    () => veld.write({ relatie: "Missing", spectrum: "Band", value: 1 }),
    HostRefusalError
  );
});

test("host step length moves no crossing to the edge of a step", () => {
  // Formal Structure §I.1, Every crossing comes at its own moment.
  for (const step of [1, 0.25, 0.125]) {
    const records = [];
    const veld = Veld.open(makeDeclaration({ crossings: true }), {
      logger: { record: (record) => records.push(record) }
    });
    try {
      for (let moment = step; moment <= 8; moment += step) veld.advanceTo(moment);
    } catch (error) {
      assert.equal(error.code, "UNSUPPORTED_FORMING");
    }
    const crossings = records.filter((record) => record.kind === "crossing");
    assert.ok(crossings.length > 0);
    // A crossing that a look sets off is taken at that look's own moment,
    // which may fall on an edge by its own pace; any other on an edge is
    // one the Instantie rounded there.
    const looked = new Set(records
      .filter((record) => record.kind === "look" || record.kind === "zelf look")
      .map((record) => record.moment));
    const onEdge = crossings.filter((record) =>
      Math.abs(record.moment / step - Math.round(record.moment / step)) < 1e-12 &&
      !looked.has(record.moment)
    );
    assert.equal(onEdge.length, 0);
  }
});

test("no Veld is made to repeat: two runs of one declaration part at a look", () => {
  // Formal Structure §I.1, No Veld is made to repeat.
  const first = Veld.open(makeDeclaration());
  const second = Veld.open(makeDeclaration());
  first.advanceTo(2);
  second.advanceTo(2);
  assert.notDeepEqual(first.read(), second.read());
  assert.throws(
    () => {
      const seeded = makeDeclaration();
      seeded.octaven[0].vervorming.seed = 17;
      Veld.open(seeded);
    },
    (error) => error.code === "REPEATING_VERVORMING"
  );
});

test("every draw serves a look, and the look names its draws", () => {
  const records = [];
  const veld = Veld.open(makeDeclaration({ crossings: true }), {
    logger: { record: (record) => records.push(record) }
  });
  try {
    veld.advanceTo(4);
  } catch (error) {
    assert.equal(error.code, "UNSUPPORTED_FORMING");
  }
  const looks = records.filter((record) =>
    record.kind === "look" || record.kind === "zelf look"
  );
  assert.ok(looks.length > 0);
  for (const look of looks) assert.ok(Number.isInteger(look.what.draws));
  assert.ok(looks.some((look) => look.kind === "look" && look.what.draws > 0));
  // A Zelf's look at itself draws one reading of itself, and where ε holds
  // its Trouw, the readings its wear takes on its Quanta: one for each wait
  // between the Quanta it carries over, and the wait past the last.
  for (const look of looks.filter((record) => record.kind === "zelf look")) {
    assert.ok(look.what.draws >= 1);
  }
  for (const record of records.filter((entry) => entry.kind === "crossing")) {
    assert.equal(record.what.draws, undefined);
  }
});

test("multiple Spectra stay distinct and are read together only at the Zelf", () => {
  const veld = Veld.open(makeDeclaration({
    crossings: true,
    spectra: ["Band", "Pace"]
  }));
  veld.write({ relatie: "A", spectrum: "Band", value: 0.02 });
  const before = veld.read().relaties.A.spectra;
  veld.advanceTo(0.4);
  const after = veld.read().relaties.A.spectra;
  assert.notEqual(before.Band.eigen, after.Band.eigen);
  assert.notEqual(before.Pace.eigen, after.Pace.eigen);
  assert.equal(typeof before.Band.trouw, "number");
  assert.equal(typeof before.Pace.trouw, "number");
});

test("a Duo Eigen is read from its two Leden and no copied Eigen is accepted", () => {
  const veld = Veld.open(makeDeclaration());
  const snapshot = veld.read();
  const a = snapshot.relaties.A;
  const b = snapshot.relaties.B;
  const duo = snapshot.relaties.AB;
  const expected =
    (a.greep * a.spectra.Band.eigen +
      b.greep * b.spectra.Band.eigen) /
    (a.greep + b.greep);
  assert.ok(
    Math.abs(duo.spectra.Band.eigen - expected) < 1e-12
  );
  assert.equal(duo.trek, a.trek + b.trek);

  const invalid = makeDeclaration();
  invalid.relaties.find((relatie) => relatie.naam === "AB")
    .spectra.Band.eigen = 0.3;
  assert.throws(
    () => Veld.open(invalid),
    (error) =>
      error.code === "DUPLICATE_EIGEN" &&
      /read from its Leden/.test(error.message)
  );
});

test("an unseeded answer halts where no vorming is declared, and an Einde runs", () => {
  const forming = makeDeclaration();
  forming.relaties = forming.relaties.slice(0, 2);
  for (const relation of forming.relaties) {
    relation.waarden.thetaA = 1e-9;
    relation.spectra.Band.leeg = 0.8;
  }
  const records = [];
  const unseeded = Veld.open(forming, {
    logger: { record: (record) => records.push(record) }
  });
  assert.throws(
    () => unseeded.advanceTo(2),
    (error) =>
      error instanceof HostRefusalError &&
      error.code === "UNSUPPORTED_FORMING" &&
      /cannot form a new Relatie/.test(error.message)
  );
  const refusal = records.find((record) => record.kind === "refusal");
  assert.ok(refusal);
  assert.equal(refusal.what.code, "UNSUPPORTED_FORMING");
  assert.equal(refusal.madeBy.kind, "look");
  assert.ok(Number.isInteger(refusal.madeBy.sequence));
  const stoppedAt = unseeded.moment;
  assert.ok(stoppedAt < 2);
  assert.equal(unseeded.halted.code, "UNSUPPORTED_FORMING");
  assert.throws(() => unseeded.advanceTo(3), HostRefusalError);
  assert.equal(unseeded.moment, stoppedAt);
  assert.equal(typeof unseeded.read().relaties.A.naam, "string");

  // A Relatie opens at whole Quanta, at least one: a seeded Trouw of
  // nothing is refused.
  const nothing = makeDeclaration();
  nothing.relaties.find((relation) => relation.naam === "A").spectra.Band.trouw = 0;
  assert.throws(() => Veld.open(nothing), OpeningRefusedError);

  // A Relatie held as one Quantum holds it whole until a look of its Zelf
  // at itself carries it across; its Trouw has then come to nothing, and it
  // ends at that Vonk, every Duo it stood in ending with it, its Partner
  // keeping Rouw. Its Leeg only just holds it across, so that look comes soon,
  // also where both its Duos have ended before it: one that stands alone
  // misreads little, and further past its Drempel it holds for thousands of
  // looks. None aims at another, so none forms or parts.
  const ending = makeDeclaration();
  for (const relation of ending.relaties) relation.waarden.thetaA = 1e6;
  const lone = ending.relaties.find((relation) => relation.naam === "A");
  Object.assign(lone.spectra.Band, {
    eigen: 0.9, leeg: 0.73, zelfEigen: 0.3, zelfEcho: 0.9, joined: true, trouw: ending.octaven[0].waarden.yq
  });
  lone.waarden.ups = 2;
  const endRecords = [];
  const endVeld = Veld.open(ending, { logger: { record: (record) => endRecords.push(record) } });
  const einde = () => endRecords.find((record) => record.kind === "einde" && record.relatie === "A");
  for (let t = 1; t <= 400 && !einde(); t += 1) endVeld.advanceTo(t);
  assert.ok(einde());
  const worn = endRecords.filter((record) => record.kind === "vonk" && record.relatie === "A" && record.what.wear);
  // Held whole, it wears by no part: a wear, where one comes before the end
  // (its Zelf may fall back first), carries its one Quantum across whole.
  assert.ok(worn.length <= 1);
  for (const vonk of worn) assert.ok(Math.abs(vonk.what.parts[0].energie + ending.octaven[0].waarden.yq) < 1e-12);
  // every Duo of A still standing as it ends, ends with it
  const at = endRecords.indexOf(einde());
  const endedBefore = new Set(endRecords.slice(0, at)
    .filter((record) => record.kind === "einde" || record.kind === "scheiding")
    .flatMap((record) => record.what.ended ?? [record.relatie]));
  assert.deepEqual([...einde().what.ended].sort(), ["A", "AB", "AC"].filter((name) => name === "A" || !endedBefore.has(name)));
  const read = endVeld.read();
  assert.equal(read.relaties.A.state, "ended");
  // each Partner of a Duo that ended with A keeps A as Rouw, on its own or
  // read as one with Rouw alike
  for (const duo of einde().what.ended.filter((name) => name !== "A")) {
    const partner = duo.replace("A", "");
    assert.ok(read.relaties[partner].rouw.some((rouw) => rouw.of.split(" + ").includes("A")));
  }
  assert.ok(Math.abs(read.octaven.General.snapshot.closure) < 1e-9);
});

test("long runs close the Telraam and keep planned state bounded", () => {
  const declaration = makeDeclaration({ crossings: true });
  const { D, ...waarden } = declaration.relaties[0].waarden;
  declaration.octaven[0].vorming = { y0: 0.4, drempel: 0.6, leeg: 0.3, waarden };
  const veld = Veld.open(declaration);
  veld.advanceTo(40);
  const snapshot = veld.read();
  const scale = Math.max(1, Math.abs(snapshot.octaven.General.snapshot.telraam));
  assert.ok(
    Math.abs(snapshot.octaven.General.snapshot.closure) <=
    ARITHMETIC_EPSILON * scale
  );
  const saved = veld.save();
  // Each Relatie plans one look and one look at itself, each Eigen and each
  // Zelf one crossing. One planned again leaves its old one stale in the
  // queue, until a sweep takes every stale one out, after STALE_SWEEP plans.
  const relaties = saved.wetten.General.state.length;
  const spectra = saved.declaration.octaven[0].spectra.length;
  assert.ok(saved.queue.items.length <= 2 * relaties * (1 + spectra) + STALE_SWEEP);
  // What a Relatie keeps of its own past motion reaches back only as far as
  // a signal can still be on its way: one motion older than the Medium's
  // greatest Vertraging, never more, however long the Veld has run.
  const reach = saved.wetten.General.maximumDelay;
  for (const state of saved.wetten.General.state) {
    for (const spectrum of Object.values(state.spectra)) {
      if (spectrum.history.length === 0) continue;
      const newest = spectrum.history.at(-1).t0;
      for (const motion of spectrum.history.slice(1)) {
        assert.ok(motion.t0 >= newest - reach);
      }
    }
  }
});

