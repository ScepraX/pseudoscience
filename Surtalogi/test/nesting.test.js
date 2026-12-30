import test from "node:test";
import assert from "node:assert/strict";

import { Veld } from "../src/veld.js";
import { OpeningRefusedError } from "../src/errors.js";
import { SpeelgoedWet } from "../src/wetten/speelgoed.js";
import { makeDeclaration } from "../test-support/fixtures.js";

// Relaties of three and more, and Relaties of Relaties, as Formal Structure
// §II (A Relatie of Leden read as one), §III (How a Relatie of Leden forms),
// §XI and §XII run them, at every level by one rule.

const near = (a, b, tolerance = 1e-12) => assert.ok(Math.abs(a - b) <= tolerance, `${a} is not ${b}`);
const key = (leden) => [...leden].sort().join(" ");

function room({ solos = ["A", "B", "C", "D"], wholes = [], start = false, edit = () => { } } = {}) {
  const declaration = makeDeclaration();
  const [octaaf] = declaration.octaven;
  const [a, , , ab] = declaration.relaties;
  const at = [[0, 0], [0.2, 0.05], [0.1, 0.2], [0.35, 0.3], [0.5, 0.1], [0.45, 0.45]];
  const lid = (naam, k) => {
    const relatie = structuredClone(a);
    relatie.naam = naam;
    relatie.plaats = { x: at[k][0], y: at[k][1] };
    relatie.waarden.t0 += k * 0.01;
    Object.assign(relatie.waarden, { ups: 0.01, thetaA: 0.05, etaA: 0.02 });
    relatie.spectra.Band.leeg = 0.8; // it holds on its own
    return relatie;
  };
  const whole = (naam, leden, k) => {
    const relatie = structuredClone(ab);
    Object.assign(relatie, { naam, leden });
    Object.assign(relatie.waarden, { t0: 0.7 + k * 0.01, ups: 0.01, thetaA: 0.05, thetaPi: 0.3 });
    relatie.spectra.Band.zijden = Object.fromEntries(leden.map((name) => [name, { echo: 0.2, Z: 0, z: 0 }]));
    return relatie;
  };
  declaration.relaties = [
    ...solos.map(lid),
    ...wholes.map(([naam, leden], k) => whole(naam, leden, k))
  ];
  const values = { t0: 0.8, lam0: 3, I0: 0, ups: 0.01, upsR: 0.03, lean: 0.4, gR: 0.5, thetaA: 0.05, etaA: 0.02, thetaPi: 0.3, thetaLambda: 0.12 };
  octaaf.vorming = { y0: 0.4, drempel: 0.4, leeg: 0.3, waarden: values };
  octaaf.medium.outside = 400;
  if (start) {
    octaaf.start = {
      W: 0.3, thetaNew: 0.1, step: 0.02,
      nieuw: { drempel: 0.6, leeg: 0.4, trouw: 0.3, zelfEigen: 0, waarden: { D: 1, ...values, thetaPi: 0.05 } }
    };
  }
  edit(declaration, Object.fromEntries(declaration.relaties.map((relatie) => [relatie.naam, relatie])));
  return declaration;
}

function run(declaration, until = null) {
  const veld = Veld.open(declaration);
  const records = [];
  veld.onRecord((record) => records.push(record));
  if (until !== null) veld.advanceTo(until);
  return { veld, records, of: (kind) => records.filter((record) => record.kind === kind) };
}

const greepOf = (all, relatie) => [relatie, ...relatie.lidVan.map((naam) => all[naam])]
  .reduce((sum, each) => sum + Math.max(0, each.spectra.Band.trouw), 0);

test("a Relatie of any count opens, at any depth, and its Eigen is its Leden's read together by their Greep", () => {
  const { veld } = run(room({
    solos: ["A", "B", "C", "D", "E"],
    wholes: [["AB", ["A", "B"]], ["ABC", ["A", "B", "C"]], ["AB-C", ["AB", "C"]], ["ABC-D-E", ["ABC", "D", "E"]]]
  }));
  for (const moment of [0, 0.4, 1.3]) {
    veld.advanceTo(moment);
    const all = veld.read().relaties;
    for (const relatie of Object.values(all).filter((each) => each.leden.length > 0 && each.state === "live")) {
      const weights = relatie.leden.map((naam) => greepOf(all, all[naam]));
      const total = weights.reduce((sum, weight) => sum + weight, 0);
      const mean = relatie.leden.reduce((sum, naam, k) => sum + weights[k] / total * all[naam].spectra.Band.eigen, 0);
      if (relatie.spectra.Band.wait === null) near(relatie.spectra.Band.eigen, mean, 1e-9);
    }
  }
  assert.deepEqual([...veld.read("ABC-D-E").solos].sort(), ["A", "B", "C", "D", "E"]);
  near(veld.read("ABC-D-E").trek, ["A", "B", "C", "D", "E"].reduce((sum, naam) => sum + veld.read(naam).trek, 0));
});

test("Leden that share a Lid at any level, the same Leden twice, and a Relatie of one are refused", () => {
  const refused = (wholes, code) => assert.throws(
    () => Veld.open(room({ wholes })),
    (error) => error instanceof OpeningRefusedError && error.code === code
  );
  refused([["AB", ["A", "B"]], ["AB-A", ["AB", "A"]]], "OVERLAPPING_LEDEN");
  refused([["AB", ["A", "B"]], ["BC", ["B", "C"]], ["AB-BC-D", ["AB", "BC", "D"]]], "OVERLAPPING_LEDEN");
  refused([["ABC", ["A", "B", "C"]], ["CAB", ["C", "A", "B"]]], "DUPLICATE_RELATIE");
  refused([["A1", ["A"]]], "UNSUPPORTED_RELATIE");
});

test("a SpeelgoedWet refuses cross-Octaaf membership with an explicit code", () => {
  const declaration = makeDeclaration();
  declaration.relaties = declaration.relaties.filter((relation) => ["A", "B", "AB"].includes(relation.naam));
  const { wet, ...serialisable } = declaration.octaven[0];
  declaration.octaven.push({ ...structuredClone(serialisable), naam: "Other", wet });
  declaration.relaties.find((relation) => relation.naam === "B").octaaf = "Other";
  assert.throws(
    () => Veld.open(declaration),
    (error) => error instanceof OpeningRefusedError && error.code === "CROSS_OCTAAF_RELATIE"
  );
});

test("what moves a Lid moves at once every Relatie it stands in, at every level, and its Partner only at a look", () => {
  const { veld } = run(room({
    wholes: [["AB", ["A", "B"]], ["AB-C", ["AB", "C"]], ["AB-C-D", ["AB-C", "D"]]]
  }), 0.05);
  const before = veld.read().relaties;
  veld.write({ relatie: "A", spectrum: "Band", value: 0.2 });
  const after = veld.read().relaties;
  let share = 1;
  let inner = "A";
  for (const naam of ["AB", "AB-C", "AB-C-D"]) {
    const total = before[naam].leden.reduce((sum, lid) => sum + greepOf(before, before[lid]), 0);
    share *= greepOf(before, before[inner]) / total;
    near(after[naam].spectra.Band.eigen - before[naam].spectra.Band.eigen, 0.2 * share, 1e-9);
    inner = naam;
  }
  assert.equal(after.AB.spectra.Band.sides.B.echo, before.AB.spectra.Band.sides.B.echo);
});

test("a Relatie of three or more is no term of its Leden's Binding, and holds its Trouw as its Zelf's", () => {
  const { veld } = run(room({ wholes: [["AB", ["A", "B"]], ["ABC", ["A", "B", "C"]]] }), 0.01);
  const { A, B, AB, ABC } = veld.read().relaties;
  near(A.spectra.Band.bindingStanding,
    A.spectra.Band.leeg + A.spectra.Band.trouw * A.spectra.Band.zelfPole + AB.spectra.Band.trouw * B.spectra.Band.pole);
  near(A.greep, A.spectra.Band.trouw + AB.spectra.Band.trouw + ABC.spectra.Band.trouw);
  near(ABC.spectra.Band.energie, ABC.spectra.Band.trouw * ABC.spectra.Band.pole * ABC.spectra.Band.zelfPole);
});

test("§VIII.2: from outside a bound Relatie is looked at as one, and none of its Leden beside it", () => {
  const { veld, of } = run(room({
    wholes: [["ABC", ["A", "B", "C"]]],
    edit: (d, { A, B, C, ABC }) => { for (const relatie of [A, B, C, ABC]) relatie.waarden.thetaA = 1e6; }
  }), 6);
  const looks = of("look").filter((record) => record.relatie === "D").map((record) => record.what.at);
  assert.ok(looks.length > 0);
  assert.deepEqual([...new Set(looks)], ["ABC"]);
  // Its own Leden read it, and one another.
  assert.ok(of("look").some((record) => record.relatie === "A" && record.what.at === "ABC"));
  assert.ok(of("look").some((record) => record.relatie === "A" && record.what.at === "B"));
  assert.equal(of("forming").filter((record) => record.what.leden.includes("D")).length, 0, "none answers it");
  assert.equal(veld.read("D").spectra.Band.zin, "ABC");
});

test("§II: an outside look weighs each Solo of a whole by what reaches it", () => {
  const declaration = room({
    solos: ["A", "B", "C"],
    wholes: [["AB", ["A", "B"]]],
    edit: (d, { A, B, C, AB }) => {
      Object.assign(d.octaven[0].waarden, { kMed: 0, gz: 0, kz: 0 });
      Object.assign(d.octaven[0].medium, { reach: 1, speed: 1 });
      A.plaats = { x: 0.1, y: 0 };
      B.plaats = { x: 10, y: 0 };
      C.plaats = { x: 0, y: 0 };
      AB.spectra.Band.zijden.B.z = 100;
      for (const relatie of Object.values({ A, B, C })) {
        Object.assign(relatie.waarden, { ups: 1e-12, thetaA: 1e6 });
      }
      for (const [relatie, eigen, trouw] of [[A, 0.1, 0.3], [B, 0.9, 0.1]]) {
        Object.assign(relatie.spectra.Band, {
          eigen,
          drempel: 2,
          leeg: eigen,
          trouw,
          zelfEigen: 0,
          zelfEcho: 0
        });
      }
    }
  });
  const { veld } = run(declaration, 1);
  const reader = veld.save().wetten.General.state.find(({ naam }) => naam === "C");
  const nearWeight = 0.6 * Math.exp(-0.1);
  const farWeight = 0.4 * Math.exp(-10);
  const reach = nearWeight + farWeight;
  const depth = farWeight * 100 / reach;
  const eigen = (nearWeight * 0.1 + farWeight * 0.9) / reach -
    declaration.octaven[0].waarden.beta * depth;
  assert.ok(reader.read.AB, "C must read AB as one");
  near(reader.read.AB.reach.Band, reach);
  near(reader.read.AB.echo.Band, eigen, 1e-10);
});

test("§VIII.2: a whole whose Lid is set down elsewhere is read as one all the while", () => {
  // All hold themselves across, their Vervorming too small to move anything,
  // and none aims, so nothing forms and nothing ends.
  const { veld, of } = run(room({
    solos: ["A", "B", "C"],
    wholes: [["AB", ["A", "B"]]],
    edit: (d, all) => {
      d.octaven[0].waarden.kMed = 0;
      for (const relatie of Object.values(all)) {
        Object.assign(relatie.waarden, { ups: 1e-9, thetaA: 1e6 });
        Object.assign(relatie.spectra.Band, { drempel: 0.6, leeg: 0.7, trouw: 0.3, zelfEigen: 0.3, zelfEcho: 1 });
        if (relatie.leden.length === 0) relatie.spectra.Band.eigen = 1;
      }
    }
  }), 3);
  const C = () => veld.save().wetten.General.state.find(({ naam }) => naam === "C");
  assert.deepEqual(Object.keys(C().read), ["AB"]);
  for (let k = 0; k < 12; k += 1) {
    veld.write({ relatie: "B", value: { plaats: { x: 0.2 + 0.1 * (k % 3), y: 0.05 } } });
    // Neither while word of that move is on its way, nor once it has come.
    for (const wait of [0.01, 0.1, 0.5]) {
      veld.advanceTo(veld.moment + wait);
      assert.deepEqual(Object.keys({ ...C().read, ...C().opens }), ["AB"]);
    }
  }
  assert.deepEqual(["A", "B", "C", "AB"].map((naam) => veld.read(naam).state), Array(4).fill("live"));
  assert.ok(of("look").every((record) => record.relatie !== "C" || record.what.at === "AB"));
});

test("§III, Zin: a Relatie of Leden reads by the share of its Leden that answer", () => {
  // One of its three answers D: a third of it reads, past a θ_π of 0.3, short
  // of one of 0.4.
  const looksAtD = (thetaPi) => run(room({
    wholes: [["ABC", ["A", "B", "C"]]],
    edit: (d, { B, C, ABC }) => {
      B.waarden.thetaA = 1e6;
      C.waarden.thetaA = 1e6;
      ABC.waarden.thetaPi = thetaPi;
      ABC.waarden.thetaA = 1e6;
    }
  }), 6).of("look").filter((record) => record.relatie === "ABC" && record.what.at === "D").length;
  assert.ok(looksAtD(0.3) > 0);
  assert.equal(looksAtD(0.4), 0);
});

test("§III: a newcomer that answers a whole of three forms their Duo and the Relatie of all four, and the three keep theirs", () => {
  const declaration = room({
    wholes: [["ABC", ["A", "B", "C"]]],
    // D can hold nowhere, and its slow Zelf first looks at itself after 20.
    edit: (d, { D }) => {
      Object.assign(D.waarden, { t0: 0.05, lam0: 60 });
      Object.assign(D.spectra.Band, { drempel: 4, leeg: 0 });
    }
  });
  const { veld, records, of } = run(declaration, 0);
  const joins = () => of("forming").filter((record) => record.what.leden.includes("D"));
  while (joins().length === 0 && veld.moment < 15) veld.advance(0.01);
  const [first, second] = joins();
  assert.deepEqual([key(first.what.leden), key(second.what.leden)], [key(["ABC", "D"]), key(["A", "B", "C", "D"])]);
  assert.equal(second.moment, first.moment);
  assert.deepEqual([first.relatie, second.relatie], ["(ABC)–D", "A–B–C–D"]);
  assert.deepEqual([...veld.read("ABC").leden], ["A", "B", "C"]);
  assert.equal(veld.read("A–B–C–D").spectra.Band.trouw, 0.4);
  assert.equal(veld.read("A–B–C–D").spectra.Band.joined, false);

  veld.advanceTo(30);
  const einde = of("einde").find((record) => record.relatie === "D");
  assert.ok(einde, "D cannot hold and must end");
  const stood = records.filter((record) => record.kind === "forming" && record.moment <= einde.moment && record.relatie.includes("D"))
    .map((record) => record.relatie)
    .filter((naam) => !of("einde").concat(of("scheiding")).some((record) => record !== einde && record.what.ended?.includes(naam) && record.moment < einde.moment));
  // Every Relatie it stood in ends with it, at every level.
  assert.deepEqual([...einde.what.ended].sort(), ["D", ...new Set(stood)].sort());
  const all = veld.read().relaties;
  for (const relatie of Object.values(all)) {
    if (relatie.state === "live") assert.ok(!relatie.solos.includes("D"), relatie.naam);
  }
  // The three's own stands, unless a Vonk of its own has ended it since, or
  // one of them and the other two, read as one, have let go of each other.
  if (!of("einde").concat(of("scheiding")).some((record) => record !== einde && record.what.ended?.includes("ABC"))) {
    assert.equal(all.ABC.state, "live");
  }
  // Each Lid keeps the Rouw of the whole it lost, and the whole of its Partner.
  if (all.A.state === "live") assert.ok(all.A.rouw.some((rouw) => rouw.of.includes("A–B–C–D")));
  near(veld.read().octaven.General.snapshot.closure, 0, 1e-9);
});

test("§XI: each birth forms the newborn's Duo with each parent and one Relatie of all of them, whatever its parents stand in", () => {
  const { of, veld } = run(room({
    wholes: [["AB", ["A", "B"]], ["ABC", ["A", "B", "C"]], ["AB-C", ["AB", "C"]]],
    start: true,
    edit: (d, all) => {
      for (const naam of ["A", "B", "C"]) Object.assign(all[naam].spectra.Band, { eigen: 1, leeg: 0.9, zelfEigen: 0.3, zelfEcho: 1 });
      for (const naam of ["AB", "ABC", "AB-C"]) {
        Object.assign(all[naam].spectra.Band, { drempel: 0.3, zelfEcho: 1, trouw: 0.35 });
      }
      Object.assign(d.octaven[0].medium, { warmte: 1, outside: 12 });
    }
  }), 6);
  const births = of("start");
  const leden = { AB: ["A", "B"], ABC: ["A", "B", "C"], "AB-C": ["AB", "C"] };
  assert.ok(births.some((record) => record.relatie in leden), "one of the seeded wholes bears");
  for (const birth of births.filter((record) => record.relatie in leden)) {
    const parents = leden[birth.relatie];
    for (const naam of birth.what.newborns) {
      const formed = of("forming").filter((record) => record.what.birth && record.what.leden.includes(naam));
      const own = formed.filter((record) => record.moment === birth.moment).map((record) => key(record.what.leden));
      assert.deepEqual(own.sort(), [...parents.map((parent) => key([parent, naam])), key([...parents, naam])].sort());
      const handed = formed.filter((record) => record.what.leden.length === 2 && parents.includes(record.what.leden[0]));
      assert.ok(handed.every((record) => record.what.trouw >= 0.01 - 1e-12), "each parent binds it by a Quantum at least");
    }
  }
  near(veld.read().octaven.General.snapshot.closure, 0, 1e-9);
});

test("§VI, The supply: a whole whose Winst its Warmte cannot pay waits at its Drempel, read there, its Leden keeping their own Eigen", () => {
  const { veld, of } = run(room({
    wholes: [["AB", ["A", "B"]], ["AB-C", ["AB", "C"]]],
    edit: (d, all) => {
      d.octaven[0].medium.warmte = 0;
      for (const naam of ["A", "B"]) {
        Object.assign(all[naam].spectra.Band, { eigen: 0.2, drempel: 3, leeg: 2, zelfEigen: 0, zelfEcho: 0.2 });
        all[naam].waarden.t0 = naam === "A" ? 0.3 : 0.31;
      }
      Object.assign(all.C.spectra.Band, { eigen: 0.2, drempel: 0.1, leeg: 0.2 });
      // Its Zelf reads it across already, so its own crossing joins its Trouw
      // with C, a Winst that nothing inside it can pay.
      Object.assign(all.AB.spectra.Band, { drempel: 0.6, zelfEigen: 1, zelfEcho: 1 });
      all.AB.spectra.Band.zijden.A.echo = 0.2;
      all.AB.spectra.Band.zijden.B.echo = 0.2;
      all["AB-C"].waarden.thetaLambda = 1e300;
      Object.assign(all["AB-C"].spectra.Band, { drempel: 5, zelfEcho: 0.2, joined: false });
      d.octaven[0].medium.outside = 0;
    }
  }), 1.2);
  const wait = of("wait").find((record) => record.relatie === "AB" && record.what.which === "motion");
  assert.equal(wait?.what.cause, "hunger");
  const { A, B, C, AB, "AB-C": all } = veld.read().relaties;
  assert.equal(AB.spectra.Band.eigen, 0.6);
  assert.ok(A.spectra.Band.eigen > 0.6 && B.spectra.Band.eigen > 0.6);
  const [ab, c] = [AB.greep, C.greep];
  near(all.spectra.Band.eigen, (ab * 0.6 + c * C.spectra.Band.eigen) / (ab + c), 1e-9);
});

test("a Veld nests, bears and ends for a while with every book closed, and saves and loads as it stands", () => {
  let deepest = 0;
  let largest = 0;
  for (let k = 0; k < 3; k += 1) {
    const { veld } = run(room({
      solos: ["A", "B", "C", "D", "E", "F"],
      start: true,
      edit: (d) => {
        Object.assign(d.octaven[0].medium, { warmte: 1, outside: 12 });
        d.octaven[0].start.thetaNew = 0.3;
        for (const relatie of d.relaties) relatie.waarden.ups = 0.2;
      }
    }));
    for (let moment = 1; moment <= 8; moment += 1) {
      veld.advanceTo(moment);
      const read = veld.read();
      const live = Object.values(read.relaties).filter((relatie) => relatie.state === "live");
      const level = (relatie) => relatie.leden.reduce((most, naam) => Math.max(most, level(read.relaties[naam]) + 1), 0);
      for (const relatie of live) {
        deepest = Math.max(deepest, level(relatie));
        largest = Math.max(largest, relatie.leden.length);
        for (const naam of relatie.leden) assert.equal(read.relaties[naam].state, "live");
      }
      near(read.octaven.General.snapshot.closure, 0, 1e-8);
    }
    const saved = JSON.parse(JSON.stringify(veld.save()));
    const loaded = Veld.load(saved, { wetten: [SpeelgoedWet] });
    assert.deepEqual(loaded.read(), veld.read());
    loaded.advanceTo(9);
    near(loaded.read().octaven.General.snapshot.closure, 0, 1e-8);
  }
  assert.ok(deepest >= 2, `nested ${deepest} deep`);
  assert.ok(largest >= 3, `${largest} Leden at most`);
});
