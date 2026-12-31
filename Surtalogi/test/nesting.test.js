import test from "node:test";
import assert from "node:assert/strict";

import { Veld } from "../src/veld.js";
import { OpeningRefusedError } from "../src/errors.js";
import { eigenValueAt } from "../src/formulas.js";
import { SpeelgoedWet } from "../src/wetten/speelgoed.js";
import { makeDeclaration, shaken } from "../test-support/fixtures.js";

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
  const values = { t0: 0.8, lam0: 3, I0: 0, ups: 0.01, upsR: 0.03, lean: 0.4, gR: 0.5, thetaA: 0.05, etaA: 0.02, thetaPi: 0.3, thetaLambda: 1e-9 };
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

test("§II: a look at a whole takes in all that reaches of each Solo in it, each weighed by that", () => {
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
  const whole = nearWeight + farWeight;
  const depth = farWeight * 100 / whole;
  const eigen = (nearWeight * 0.1 + farWeight * 0.9) / whole -
    declaration.octaven[0].waarden.beta * depth;
  assert.ok(reader.read.AB, "C must read AB as one");
  near(reader.read.AB.reach.Band, Math.exp(-0.1) + Math.exp(-10));
  near(reader.read.AB.echo.Band, eigen, 1e-10);
});

// Solos that hold themselves across and still, so that what one reads of
// others is told by where they stand. Each reads itself a little short, so its
// gap closes: at parity, under a Vervorming this small, it would now and then
// come out alike twice, to the last digit, and so stand still and freeze.
function still(d, all, eigens, trouw = {}) {
  Object.assign(d.octaven[0].waarden, { kMed: 0, beta: 0 });
  Object.assign(d.octaven[0].medium, { reach: 1, speed: 1 });
  const holds = (naam) => trouw[naam] ?? 0.3;
  for (const relatie of Object.values(all)) {
    Object.assign(relatie.waarden, { ups: 1e-12, thetaA: 1e6, thetaPi: 0.1 });
    const y = holds(relatie.naam);
    Object.assign(relatie.spectra.Band, { drempel: -5, trouw: y, zelfEigen: y, zelfEcho: 0.5 });
    if (relatie.leden.length > 0) continue;
    // Its Binding holds it where it stands: its Leeg, its Zelf and its Duos.
    const eigen = eigens[relatie.naam];
    const duos = Object.values(all).filter(({ leden }) => leden.length === 2 && leden.includes(relatie.naam));
    const leeg = duos.reduce((left, duo) => left - holds(duo.naam), eigen - y);
    Object.assign(relatie.spectra.Band, { eigen, leeg, zelfEcho: eigen - 0.1 });
  }
}
const readOf = (veld, reader, other) =>
  veld.save().wetten.General.state.find(({ naam }) => naam === reader).read[other];
// Where a Solo stood at a moment, on the course it kept.
function stoodAt(veld, solo, moment) {
  const { history } = veld.save().wetten.General.state.find(({ naam }) => naam === solo).spectra.Band;
  const motion = history.findLast(({ t0 }) => t0 <= moment + 1e-9) ?? history[0];
  return eigenValueAt(motion, Math.max(moment, motion.t0));
}

test("§II: many Leden, each past a reader's reach alone and all within it together, are read", () => {
  for (const count of [1, 3, 5]) {
    const leden = ["A", "B", "C", "D", "E"].slice(0, count);
    const whole = leden.join("");
    const { veld } = run(room({
      solos: [...leden, "F"],
      wholes: count > 1 ? [[whole, leden]] : [],
      edit: (d, all) => {
        still(d, all, { A: 0.7, B: 0.8, C: 0.9, D: 1, E: 1.1, F: 0.5 });
        // Of each, 0.06 reaches F, whose Waarneming begins at 0.1.
        const far = -Math.log(0.06);
        leden.forEach((naam, k) => { all[naam].plaats = { x: far * Math.cos(k * 0.01), y: far * Math.sin(k * 0.01) }; });
        all.F.plaats = { x: 0, y: 0 };
      }
    }), 8);
    const read = readOf(veld, "F", whole);
    assert.equal(Boolean(read?.within), count > 1);
    if (count > 1) near(read.reach.Band, count * 0.06, 1e-12);
  }
});

test("§II: of a Duo one of which goes ever further, a reader beside the other comes to read that one alone", () => {
  let last = null;
  for (const far of [0.5, 1, 2, 4, 8, 40, 744, 800, 1e6]) {
    const { veld } = run(room({
      solos: ["A", "B", "C"],
      wholes: [["AB", ["A", "B"]]],
      edit: (d, all) => {
        still(d, all, { A: 0.2, B: 1, C: 0.5 });
        d.octaven[0].medium.speed = 1e7;
        all.A.plaats = { x: 0.1, y: 0 };
        all.B.plaats = { x: 0.1 + far, y: 0 };
        all.C.plaats = { x: 0, y: 0 };
      }
    }), 4);
    const falls = Math.exp(-far);
    const { echo, reach } = readOf(veld, "C", "AB");
    near(echo.Band, (0.2 + 1 * falls) / (1 + falls), 1e-9);
    near(reach.Band, Math.exp(-0.1) * (1 + falls), 1e-12);
    if (last !== null) assert.ok(echo.Band <= last + 1e-9);
    last = echo.Band;
    // Nor does its going end the Duo.
    assert.deepEqual(["A", "B", "AB"].map((naam) => veld.read(naam).state), ["live", "live", "live"]);
    assert.ok(Number.isFinite(veld.read("AB").spectra.Band.eigen));
  }
});

// The Leden of a whole at the places given, and C at the middle, moving on
// slowly, that the whole reads as one. Of each reading: what stood there, and
// what shook it.
function together(places, { ups = 0.02, own = 0.05, kMed = 0, thetaA = 0.05 } = {}) {
  const leden = ["A", "B", "D", "E", "F"].slice(0, places.length);
  const whole = leden.join("");
  const { veld } = shaken(() => run(room({
    solos: [...leden, "C"],
    wholes: [[whole, leden]],
    edit: (d, all) => {
      still(d, all, { A: 0.5, B: 0.5, D: 0.5, E: 0.5, F: 0.5, C: 0.2 });
      Object.assign(d.octaven[0].waarden, { kMed, gZ: 1e-12, gz: 1e-12 });
      leden.forEach((naam, k) => {
        all[naam].plaats = { x: places[k][0], y: places[k][1] };
        Object.assign(all[naam].waarden, { D: 1, thetaA, ups });
      });
      Object.assign(all[whole].waarden, { ups: own, thetaPi: 0.01 });
      all.C.plaats = { x: 0, y: 0 };
      all.C.spectra.Band.leeg += 1;
    }
  }), 12));
  const { at, echo } = readOf(veld, whole, "C");
  // Each reads C as it stood when that left it.
  return { echo: echo.Band, stood: (delay) => stoodAt(veld, "C", at - delay), warm: veld.read("C").temperature };
}

test("§II.1, A whole is read by what reaches of each in it: one that looks reads so too, and leaps nowhere", () => {
  // One of the two ever further from the one they look at: past where it
  // answers it, and past where any of it arrives.
  for (const far of [0.2, 1, 2, 2.9, 3, 3.1, 5, 20, 800]) {
    const { echo, stood } = together([[0.2, 0], [far, 0]]);
    const reaches = Math.exp(0.2 - far);
    const [near1, far1] = [1 / (1 + reaches), reaches / (1 + reaches)];
    const reads = near1 * stood(0.2) + (far1 > 0 ? far1 * stood(far) : 0);
    near(echo - reads, Math.hypot(0.05, near1 * 0.02, far1 * 0.02), 1e-9);
  }
});

test("§VI, What the Medium adds: what shakes many that look as one falls as the root of their count, and what they make up together adds stays", () => {
  for (const count of [2, 3, 5]) {
    // Round the one they look at, each nearer to it than to one another.
    const round = Array.from({ length: count }, (_, k) => [0.5 * Math.cos(2 * Math.PI * k / count), 0.5 * Math.sin(2 * Math.PI * k / count)]);
    for (const kMed of [0, 0.002]) {
      const { echo, stood, warm } = together(round, { kMed, thetaA: 0.58 });
      const each = Math.hypot(0.02, kMed * warm * Math.sqrt(0.5));
      near(echo - stood(0.5), Math.hypot(0.05, each / Math.sqrt(count)), 1e-9);
    }
  }
});

test("§II.1, Standing apart: a whole weighs in a larger one by one weight for all its Leden, the newest that has arrived from any of them", () => {
  const { veld, of } = run(room({
    solos: ["A", "B", "C", "D"],
    wholes: [["AB", ["A", "B"]], ["AB-C", ["AB", "C"]]],
    edit: (d, all) => {
      still(d, all, { A: 0.5, B: 0.4, C: 0.3, D: 2 });
      ["A", "B", "C", "D"].forEach((naam, k) => { all[naam].plaats = { x: [0.2, 2, 0.3, 0][k], y: 0 }; });
      // The Duo stands short of its Drempel, and its own crossing moves its Trouw.
      Object.assign(all.AB.spectra.Band, { drempel: 1, leeg: 2, joined: false });
      // D tells what comes of A's leap apart from all before it.
      all.D.spectra.Band.drempel = 1;
    }
  }), 4);
  const shares = () => {
    const [a, b, ab, c] = ["A", "B", "AB", "C"].map((naam) => veld.read(naam).greep);
    return { A: a / (a + b), B: b / (a + b), AB: ab / (ab + c), C: c / (ab + c) };
  };
  const before = shares();
  veld.write({ relatie: "A", spectrum: "Band", value: 3 });
  veld.advance(0.01);
  const after = shares();
  assert.equal(of("vonk").filter(({ relatie, what }) => relatie === "AB" && what.which === "motion").length, 1);
  assert.ok(after.AB > before.AB + 0.03, `${before.AB} to ${after.AB}`);
  // A's leap has reached D, and B's side of the same crossing has not.
  veld.advanceTo(4.25);
  const { at, echo } = readOf(veld, "D", "AB-C");
  assert.ok(at > 4.2 - 1e-9 && at < 4.25, `it looked at ${at}`);
  const ways = [["A", 0.2, after.AB * after.A], ["B", 2, after.AB * before.B], ["C", 0.3, before.C]]
    .map(([naam, far, weighs]) => [weighs * Math.exp(-far), stoodAt(veld, naam, at - far)]);
  const whole = ways.reduce((sum, [weight]) => sum + weight, 0);
  near(echo.Band, ways.reduce((sum, [weight, eigen]) => sum + weight * eigen, 0) / whole, 1e-6);
});

test("§II, As one of its own Leden reads it: a Lid reads the rest of its whole, itself left out", () => {
  const { veld } = run(room({
    solos: ["A", "B", "C"],
    wholes: [["ABC", ["A", "B", "C"]]],
    edit: (d, all) => {
      still(d, all, { A: 0.4, B: 0.9, C: 1.4 }, { C: 0.6 });
      all.A.plaats = { x: 0, y: 0 };
      all.B.plaats = { x: 0.2, y: 0 };
      all.C.plaats = { x: 0, y: 0.7 };
    }
  }), 4);
  const { echo, reach } = readOf(veld, "A", "ABC");
  const [b, c] = [Math.exp(-0.2), Math.exp(-0.7)];
  const { B, C } = veld.read().relaties;
  near(reach.Band, b + c, 1e-12);
  assert.ok(C.greep > B.greep);
  near(echo.Band, (b * B.greep * 0.9 + c * C.greep * 1.4) / (b * B.greep + c * C.greep), 1e-9);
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
        // Their trajectories run too: some gaps freeze, thaw and pass parity.
        for (const relatie of d.relaties) Object.assign(relatie.waarden, { ups: 0.2, thetaLambda: 0.1 });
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
