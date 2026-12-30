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
    t0: 1, lam0: 3, I0: 0, ups: 0.3, upsR: 0.03, lean: 0.4, gR: 0.5,
    thetaA: 0.01, etaA: 0.05, thetaPi: 0.01, thetaLambda: 0.12
  }
};

// Solos without a Duo between them, within reach and wanting, in a Medium
// that keeps Warmte of its own outside every binding.
function room(names = ["A", "B"], change = () => { }) {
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

test("§XIII: a Rouw never fades, takes in nothing of the present, and waits where no look reads it alike", () => {
  // A and B end here and aim at none again, so each keeps the one Rouw.
  const declaration = room(["A", "B", "AB"], (d) => {
    for (const relatie of d.relaties) relatie.waarden.thetaA = 1e6;
    const duo = d.relaties.find((relatie) => relatie.naam === "AB");
    Object.assign(duo.spectra.Band, { leeg: 0.1, trouw: 0.2 });
    duo.spectra.Band.zijden.A = { echo: 0.5, Z: 0.4, z: 0.7 };
  });
  const { veld, records } = run(declaration, 3);
  const ended = records.find((record) => record.kind === "einde" && record.relatie === "AB");
  assert.ok(ended);
  const kept = veld.read("A").rouw;
  assert.deepEqual(kept.map((rouw) => rouw.of), ["B"]);
  assert.ok(Math.abs(kept[0].until - ended.moment - Math.hypot(0.3, 0.1) / 1.2) < 1e-12, "its last signal is still to come");
  veld.advanceTo(40);
  const [later, ...others] = veld.read("A").rouw;
  assert.equal(others.length, 0);
  // What it holds stands as the ending left it, however often its keeper has
  // looked at others and at itself since.
  for (const held of ["trouw", "Z", "z"]) assert.equal(later.spectra.Band[held], kept[0].spectra.Band[held]);
  assert.equal(later.spectra.Band.trouw, 0.2);
  assert.ok(later.spectra.Band.Z > 0.35 && later.spectra.Band.z > 0.6);
  // Its Echo and its signal move only at a look that reads one alike with it.
  const looked = (from) => records.filter((record) => record.kind === "look" && record.moment > from).length;
  const before = looked(0);
  veld.advanceTo(41);
  if (looked(0) === before) assert.deepEqual(veld.read("A").rouw, [later]);
  // An ended Relatie its opening declared stays declared, holding nothing.
  assert.equal(veld.read().relaties.AB.state, "ended");
});

test("§XII, Scheiding: two part where each lets go while it still reads the other's aim, and one alone parts nothing", () => {
  // A and B aim at each other. C comes to stand beside A, and D beside B:
  // each turns to its own newcomer before it can read that the other has.
  const parting = (comers) => {
    const declaration = room(["A", "B", "AB"], (d) => {
      d.octaven[0].waarden.kMed = 0;
      const [a, b, duo] = d.relaties;
      const [c, e] = [a, b].map((relatie, index) => ({ ...structuredClone(relatie), naam: "CD"[index] }));
      a.plaats = { x: 0, y: 0 };
      b.plaats = { x: 0.8, y: 0 };
      c.plaats = { x: -40, y: 0 };
      e.plaats = { x: 40, y: 0 };
      d.relaties = [a, b, c, e, duo];
      for (const relatie of [a, b, c, e]) {
        Object.assign(relatie.waarden, { ups: 1e-9, thetaPi: 0.1, thetaA: 0.05 });
        Object.assign(relatie.spectra.Band, { eigen: 1.3, leeg: 1, trouw: 0.3, zelfEigen: 0.3, zelfEcho: 1.3 });
      }
      c.waarden.thetaA = 1e6;
      e.waarden.thetaA = 1e6;
      Object.assign(duo.spectra.Band, { trouw: 0.3, zelfEigen: 0.3, zelfEcho: 1.3 });
      for (const lid of ["A", "B"]) duo.spectra.Band.zijden[lid] = { echo: 1.3, Z: 0, z: 0 };
    });
    const { veld, records } = run(declaration, 10);
    assert.deepEqual(["A", "B"].map((name) => veld.read(name).spectra.Band.zin), ["B", "A"]);
    veld.writeMany([
      { relatie: "C", value: { plaats: { x: -0.1, y: 0 } } },
      { relatie: "D", value: { plaats: { x: 0.9, y: 0 } } }
    ].slice(0, comers));
    veld.advanceTo(30);
    return {
      veld,
      parted: records.filter((record) => record.kind === "scheiding"),
      turned: records.filter((record) =>
        record.moment > 10 && record.what.quantity === "Zin" && record.relatie !== "AB")
    };
  };

  const both = parting(2);
  assert.deepEqual(both.parted.map((record) => record.what.ended), [["AB"]]);
  // They part as the later of the two lets go.
  assert.deepEqual(both.turned.map((record) => record.relatie).sort(), ["A", "B"]);
  assert.equal(both.parted[0].moment, both.turned[1].moment);
  assert.deepEqual(["A", "B"].map((name) => both.veld.read(name).spectra.Band.zin), ["C", "D"]);
  for (const [name, other] of [["A", "B"], ["B", "A"]]) {
    assert.deepEqual(both.veld.read(name).rouw.map((rouw) => rouw.of), [other]);
    assert.equal(both.veld.read(name).state, "live");
  }

  // Where C alone comes, A lets go by itself, B reads it and still aims, and
  // their Relatie stands.
  const one = parting(1);
  assert.equal(one.parted.length, 0);
  assert.deepEqual(["A", "B"].map((name) => one.veld.read(name).spectra.Band.zin), ["C", "A"]);
  assert.equal(one.veld.read("AB").state, "live");
});

// Three stand at rest: A and B close together, C apart from them. The three
// hold their Relatie; C holds a Duo with A and B read as one, and one with A by
// itself. Then D comes to stand beside C, and E beside A and B, and each side
// turns to its own newcomer before it can read that the other has.
function leaving({ comers = ["D", "E"], edit = () => { } } = {}) {
  const declaration = room(["A", "B", "C"], (d) => {
    Object.assign(d.octaven[0].waarden, { kMed: 0, zeta: 1e-6 });
    const [a] = d.relaties;
    const duo = makeDeclaration().relaties.find((relatie) => relatie.naam === "AB");
    const still = { eigen: 1.3, leeg: 1, trouw: 0.3, zelfEigen: 0.3, zelfEcho: 1.3 };
    const solo = (naam, x, thetaA) => {
      const relatie = { ...structuredClone(a), naam, plaats: { x, y: 0 } };
      Object.assign(relatie.waarden, { ups: 1e-9, thetaPi: 0.1, thetaA });
      Object.assign(relatie.spectra.Band, still);
      return relatie;
    };
    const whole = (naam, leden) => {
      const relatie = { ...structuredClone(duo), naam, leden };
      Object.assign(relatie.waarden, { ups: 1e-9, thetaPi: 0.1, thetaA: 0.05 });
      const { eigen, ...held } = still;
      Object.assign(relatie.spectra.Band, held, {
        zijden: Object.fromEntries(leden.map((lid) => [lid, { echo: 1.3, Z: 0, z: 0 }]))
      });
      return relatie;
    };
    // A answers C no more at that distance and B does, so what the two reach
    // as one grows where both answer: at E.
    d.relaties = [
      solo("A", 0, 0.5), solo("B", 0.04, 0.05), solo("C", 1.04, 0.05), solo("D", 40, 1e6), solo("E", -40, 1e6),
      whole("AB", ["A", "B"]), whole("AC", ["A", "C"]), whole("AB-C", ["AB", "C"]), whole("ABC", ["A", "B", "C"])
    ];
    edit(d);
  });
  const { veld, records } = run(declaration, 10);
  const aims = () => ["AB", "C"].map((name) => veld.read(name).spectra.Band.zin);
  assert.deepEqual(aims(), ["C", "AB"]);
  veld.writeMany([
    { relatie: "D", value: { plaats: { x: 1.09, y: 0 } } },
    { relatie: "E", value: { plaats: { x: 0.02, y: 0.1 } } }
  ].filter((schrift) => comers.includes(schrift.relatie)));
  veld.advanceTo(16);
  return { veld, records, aims, parted: records.filter((record) => record.kind === "scheiding") };
}

test("§XII, A Lid leaves so too: where one and the rest of its Relatie, read as one, let go of each other, both end", () => {
  const { veld, aims, parted } = leaving();
  assert.deepEqual(aims(), ["E", "D"]);
  assert.deepEqual(parted.map((record) => [record.relatie, record.what.ended]), [["AB-C", ["AB-C", "ABC"]]]);
  // The Duo of the other two goes on, and so does the one C holds with A.
  assert.deepEqual(["AB", "AC"].map((name) => veld.read(name).state), ["live", "live"]);
  // C reads what it lost alike, so it keeps the two as one Rouw.
  const kept = (name) => veld.read(name).rouw.flatMap((rouw) => rouw.of.split(" + ")).sort();
  assert.deepEqual(["A", "B", "C", "AB"].map(kept), [["ABC"], ["ABC"], ["AB", "ABC"], ["C"]]);
  assert.ok(Math.abs(veld.read().octaven.General.snapshot.closure) < 1e-9);

  // Where C alone turns, the other two read it and still aim, and all stands.
  const one = leaving({ comers: ["D"] });
  assert.deepEqual(one.aims(), ["C", "D"]);
  assert.equal(one.parted.length, 0);
  assert.equal(one.veld.read("ABC").state, "live");
});

test("§XIII, Reïncarnatie: an ended Solo's Zelf-Rouw rests in the Medium, and a forming binds its share", () => {
  const declaration = room(["A", "B", "C"], (d) => {
    const a = d.relaties.find((relatie) => relatie.naam === "A");
    a.waarden.ups = 1e-9;
    a.waarden.thetaLambda = 1e300;
    a.spectra.Band.leeg = 0.1;
    a.spectra.Band.trouw = 0.2;
    a.spectra.Band.zelfEcho = 0.9;
    a.plaats = { x: 40, y: 40 };
    for (const name of ["B", "C"]) {
      const holder = d.relaties.find((relatie) => relatie.naam === name);
      Object.assign(holder.waarden, { ups: 1e-9, thetaA: 1e6 });
      Object.assign(holder.spectra.Band, {
        eigen: 0.9,
        drempel: 0.6,
        leeg: 0.7,
        trouw: 0.3,
        zelfEigen: 0.3,
        zelfEcho: 0.9,
        joined: true
      });
    }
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
  assert.ok(Math.abs(resting.spectra.Band.signal - resting.spectra.Band.echo) > 1e-3);
});

test("§XII, Einde: one that has ended reads no one any more, while its last is still on its way", () => {
  // A ends at the first look its quick Zelf takes at itself. What it left
  // before that goes on reaching B for some three moments.
  const declaration = room(["A", "B"], (d) => {
    const a = d.relaties.find((relatie) => relatie.naam === "A");
    Object.assign(a.waarden, { t0: 20, lam0: 1e-3 });
    Object.assign(a.spectra.Band, { leeg: 0.1, trouw: 0.2 });
    d.octaven[0].medium.speed = 0.1;
  });
  const { records } = run(declaration, 3);
  const einde = records.find((record) => record.kind === "einde" && record.relatie === "A");
  assert.ok(einde, "A cannot hold and must end");
  const since = records.filter((record) => record.moment > einde.moment);
  assert.ok(since.some((record) => record.kind === "look" && record.relatie === "B" && record.what.at === "A"));
  assert.deepEqual(since.filter((record) => record.relatie === "A"), []);
});

test("§XIII: a Zelf that held unlike signs leaves a Zelf-Rouw of each, and a forming binds both", () => {
  const declaration = makeDeclaration({ spectra: ["Band", "Pace"] });
  declaration.octaven[0].vorming = structuredClone(VORMING);
  declaration.octaven[0].medium.outside = 40;
  declaration.relaties = declaration.relaties.slice(0, 3);
  const [a, ...others] = declaration.relaties;
  // A stands far off and can hold itself across on neither Spectrum, so it
  // ends at the first look its quick Zelf takes at itself.
  a.plaats = { x: 40, y: 40 };
  a.waarden.t0 = 20;
  Object.assign(a.spectra.Band, { leeg: 0.1, trouw: 0.2 });
  Object.assign(a.spectra.Pace, { leeg: 0.1, trouw: -0.2 });
  for (const relatie of others) {
    relatie.waarden.thetaA = 1e-9;
    relatie.waarden.ups = 1e-6;
    for (const spectrum of Object.values(relatie.spectra)) spectrum.leeg = 0.8;
  }
  const { veld, records } = run(declaration, 8);
  const einde = records.find((record) => record.kind === "einde" && record.relatie === "A");
  assert.ok(einde);
  const forming = records.find((record) => record.kind === "forming" && record.moment > einde.moment);
  assert.ok(forming, "B and C form after A has ended");
  assert.deepEqual(forming.what.zelfRouw, ["positive", "negative"]);
  const share = forming.what.warmte / (40 + 20);
  const [positive, negative] = veld.read(forming.relatie).rouw.map((rouw) => rouw.spectra);
  assert.ok(Math.abs(positive.Band.trouw - 0.2 * share) < 1e-12);
  assert.ok(Math.abs(negative.Pace.trouw + 0.2 * share) < 1e-12);
  assert.deepEqual([positive.Pace.trouw, negative.Band.trouw], [0, 0]);
});

test("a Veld whose Relaties formed saves and loads with them", () => {
  // Saved as it forms, before any Vonk of its own could end it.
  const veld = Veld.open(room());
  let forming = null;
  veld.onRecord((record) => { forming ??= record; }, "forming");
  while (!forming && veld.moment < 20) veld.advance(0.05);
  assert.ok(forming);
  const saved = veld.save();
  assert.deepEqual(saved.born.map((relatie) => relatie.naam), [forming.relatie]);
  const loaded = Veld.load(JSON.parse(JSON.stringify(saved)), { wetten: [SpeelgoedWet] });
  assert.deepEqual(loaded.read(), veld.read());
  loaded.advanceTo(6);
  assert.ok(loaded.moment === 6 || loaded.halted);
});
