import test from "node:test";
import assert from "node:assert/strict";

import { Veld } from "../src/veld.js";
import { OpeningRefusedError } from "../src/errors.js";
import { learnTrouw } from "../src/formulas.js";
import { SpeelgoedWet } from "../src/wetten/speelgoed.js";
import { makeDeclaration } from "../test-support/fixtures.js";

function recorded(declaration) {
  const records = [];
  const veld = Veld.open(declaration, {
    logger: { record: (record) => records.push(record) }
  });
  return { veld, records };
}

function wetState(veld, name) {
  return veld.save().wetten.General.state.find((state) => state.naam === name);
}

function strangerRoom() {
  const declaration = makeDeclaration();
  declaration.relaties = declaration.relaties.filter((relation) => relation.leden.length === 0);
  declaration.octaven[0].vorming = {
    y0: 0.4,
    drempel: 0.6,
    leeg: 0.3,
    waarden: {
      t0: 1,
      lam0: 3,
      I0: 0,
      ups: 0.3,
      upsR: 0.03,
      lean: 0.4,
      gR: 0.5,
      thetaA: 0.01,
      etaA: 0.05,
      thetaPi: 0.01,
      thetaLambda: 0.12
    }
  };
  for (const relation of declaration.relaties) {
    relation.waarden.thetaA = 1e6;
    relation.waarden.thetaPi = 0.1;
    relation.spectra.Band.eigen = 0.9;
    relation.spectra.Band.drempel = 0.6;
    relation.spectra.Band.leeg = 0.7;
    relation.spectra.Band.trouw = 0.3;
    relation.spectra.Band.zelfEigen = 0.3;
    relation.spectra.Band.zelfEcho = 0.9;
  }
  declaration.relaties.find((relation) => relation.naam === "C").plaats = { x: 10, y: 10 };
  return declaration;
}

// Two Solos that hold themselves across and stand within reach of each other,
// their Vervorming too small to move anything and no pull of theirs past θ_A.
function quietRoom(change = () => { }) {
  const declaration = makeDeclaration();
  declaration.octaven[0].waarden.kMed = 0;
  declaration.relaties = declaration.relaties.slice(0, 2);
  for (const relation of declaration.relaties) {
    Object.assign(relation.waarden, { ups: 1e-9, thetaA: 1e6 });
    Object.assign(relation.spectra.Band, {
      eigen: 1, drempel: 0.6, leeg: 0.7, trouw: 0.3, zelfEigen: 0.3, zelfEcho: 1
    });
  }
  change(...declaration.relaties);
  return declaration;
}
// What the Medium takes to carry a signal between the two.
const VERTRAGING = Math.hypot(0.3, 0.1) / 1.2;

test("§XIX: reach lookup keeps far strangers out, then notices a moved Plaats", () => {
  const { veld, records } = recorded(strangerRoom());
  veld.advanceTo(0.4);
  const before = wetState(veld, "A").read;
  assert.equal(before.B.within, true);
  assert.equal("C" in before, false);
  for (const quantity of ["Echo", "Gewenning", "Diepte"]) {
    assert.ok(records.some((record) =>
      record.kind === "change" &&
      record.relatie === "A" &&
      record.other === "B" &&
      record.what.quantity === quantity &&
      record.madeBy.kind === "look"
    ), `no ${quantity} change recorded for a Vreemdeling`);
  }

  // It is read no sooner than its signal comes: a Vertraging after it moved.
  veld.write({ relatie: "C", value: { plaats: { x: 0.2, y: 0.2 } } });
  const arrives = 0.4 + Math.hypot(0.2, 0.2) / 1.2;
  veld.advanceTo(arrives - 1e-6);
  assert.equal("C" in wetState(veld, "A").read, false);
  veld.advanceTo(arrives + 0.5);
  assert.equal(wetState(veld, "A").read.C.within, true);
});

test("§XIX: one gone out of reach is looked at no more, and what a form keeps of it stays", () => {
  const { veld, records } = recorded(strangerRoom());
  veld.advanceTo(0.4);
  veld.write({ relatie: "B", value: { plaats: { x: 50, y: -50 } } });
  veld.advanceTo(2);
  const then = wetState(veld, "A");
  assert.equal("B" in then.read, false);
  assert.equal(then.nextLook, null);
  const gewenning = (state) => Object.values(state.kept).map((kept) => kept.spectra.Band.Z);
  assert.ok(gewenning(then).some((Z) => Z > 0));
  const looks = records.filter((record) => record.kind === "look").length;
  veld.advanceTo(12);
  assert.equal(records.filter((record) => record.kind === "look").length, looks);
  assert.deepEqual(gewenning(wetState(veld, "A")), gewenning(then));
});

test("§IV, What is new of one: a look comes where something new has reached its reader, and at no other", () => {
  for (const pace of [1, 40]) {
    const { veld, records } = recorded(quietRoom((a, b) => {
      a.waarden.t0 = pace;
      b.spectra.Band.drempel = 0.3;
    }));
    const looks = () => records.filter((record) => record.kind === "look");
    veld.advanceTo(20);
    // Each has read the other: one looked, and the one it looked at answered.
    assert.equal(looks().length, 1);
    assert.equal(veld.read().octaven.General.snapshot.statistics["answered look"], 1);

    // B moves, and stays on the side of A's Drempel where A last read it.
    veld.write({ relatie: "B", spectrum: "Band", value: -0.2 });
    veld.advanceTo(40);
    assert.equal(looks().length, 1);

    // B falls below what A's own Drempel reads it across, and comes back.
    veld.write({ relatie: "B", spectrum: "Band", value: -0.5 });
    const back = 0.7 * veld.read("B").tijd * Math.log(0.5 / 0.4);
    const step = 1 / (2.8 * veld.read("A").tijd);
    veld.advanceTo(80);
    const [, falls, returns, ...more] = looks();
    assert.equal(more.length, 0);
    assert.deepEqual([falls.relatie, returns.relatie], ["A", "A"]);
    assert.ok(Math.abs(falls.moment - (40 + VERTRAGING)) < 1e-9);
    assert.ok(Math.abs(returns.moment - Math.max(falls.moment + step, 40 + back + VERTRAGING)) < 1e-9);
  }
});

test("§IV: an aim that turns is new to the one it turns to, and a pull that passes θ_A to its own reader", () => {
  // A takes the first look, and B answers it.
  const room = (thetaA) => recorded(quietRoom((a) => {
    Object.assign(a.waarden, { thetaA, lam0: 8 });
  }));
  const looksOf = (records, name) => records.filter((record) => record.kind === "look" && record.relatie === name);

  const still = room(1e6);
  still.veld.advanceTo(20);
  assert.equal(looksOf(still.records, "A").length, 1);
  assert.equal(looksOf(still.records, "B").length, 0);

  // A's pull at B stands past θ_A as it first reads B, and what that look
  // adds to what it is used to carries it back below.
  const falls = room(0.64);
  falls.veld.advanceTo(20);
  assert.equal(looksOf(falls.records, "A").length, 2);
  assert.equal(looksOf(falls.records, "B").length, 0);

  // Here A comes to aim at B, and B reads that a Vertraging later.
  const aims = room(0.1);
  aims.veld.advanceTo(20);
  const zin = aims.records.find((record) => record.kind === "change" && record.what.quantity === "Zin");
  assert.deepEqual([zin.relatie, zin.what.after], ["A", "B"]);
  const [reads] = looksOf(aims.records, "B");
  assert.ok(Math.abs(reads.moment - (zin.moment + VERTRAGING)) < 1e-9);
  assert.equal(wetState(aims.veld, "B").read.A.aims, true);
});

test("§IV: where a move carries a pull across θ_A, that is new to its reader, whichever of the two moved", () => {
  // Nothing grows used to anything here, so A's pull at B is e^(−d/0.8), and
  // passes 0.8 where the two stand 0.8·ln(1/0.8) = 0.1785 apart.
  const declaration = quietRoom((a) => {
    Object.assign(a.waarden, { thetaA: 0.8, lam0: 8 });
  });
  Object.assign(declaration.octaven[0].waarden, { gZ: 0, gz: Number.MIN_VALUE });
  const { veld, records } = recorded(declaration);
  const looks = () => records.filter((record) => record.kind === "look" && record.relatie === "A");
  const move = (naam, x, at) => {
    veld.advanceTo(at);
    veld.write({ relatie: naam, value: { plaats: { x, y: 0 } } });
  };
  move("B", 0.3, 10);
  veld.advanceTo(20);
  const settled = looks().length;
  move("A", 0.05, 20); // 0.25 apart: on the same side
  move("A", 0.2, 30);  // 0.1 apart: A itself carried it across, and reads that at once
  move("B", 0.35, 40); // 0.15 apart: on the same side
  move("B", 0.5, 50);  // 0.3 apart: B carried it back, and A reads that a Vertraging later
  move("B", 0.25, 60); // 0.05 apart: and across again
  veld.advanceTo(80);
  const moments = looks().slice(settled).map((record) => record.moment);
  const due = [30, 50 + 0.3 / 1.2, 60 + 0.05 / 1.2];
  assert.equal(moments.length, due.length, `A looked at ${moments}`);
  moments.forEach((moment, k) => assert.ok(Math.abs(moment - due[k]) < 1e-9, `${moment} against ${due[k]}`));
  // Each of those looks reads its aim again.
  const zin = records.filter((record) => record.relatie === "A" && record.what?.quantity === "Zin");
  assert.deepEqual(zin.map((record) => record.what.after), ["B", null, "B"]);
});

test("§II: Greep counts every positive Trouw once, whatever its pole, and a bond quickens its two Leden", () => {
  const declaration = makeDeclaration();
  declaration.octaven[0].waarden.kMed = 0;
  declaration.relaties = declaration.relaties.filter((relation) => ["A", "B", "AB"].includes(relation.naam));
  for (const relation of declaration.relaties) {
    Object.assign(relation.waarden, { ups: 1e-9, thetaA: 1e6 });
  }
  const [a, b, ab] = declaration.relaties;
  Object.assign(a.spectra.Band, { eigen: 1.5, leeg: 1, zelfEigen: 0.24 });
  Object.assign(b.spectra.Band, { eigen: 1.5, leeg: 1, zelfEigen: 0, joined: false });
  Object.assign(ab.spectra.Band, { zelfEigen: 0.3, zelfEcho: 1.5 });
  const veld = Veld.open(declaration);
  const read = veld.read().relaties;
  assert.ok(Math.abs(read.A.greep - (0.24 + 0.3)) < 1e-12);
  assert.ok(Math.abs(read.B.greep - (0.26 + 0.3)) < 1e-12);
  assert.ok(Math.abs(read.AB.greep - 0.3) < 1e-12);
  // Held in Naar-mode: A its own Trouw and the bond, B the bond alone.
  const paced = (own, t0, held) => (own * t0 + 0.3 * ab.waarden.t0) / (own + 0.3) * Math.exp(held / 3);
  assert.ok(Math.abs(read.A.tijd - paced(0.24, a.waarden.t0, 0.54)) < 1e-12);
  assert.ok(Math.abs(read.B.tijd - paced(0.26, b.waarden.t0, 0.3)) < 1e-12);
  assert.equal(read.AB.tijd, ab.waarden.t0);
  // Nor does it quicken itself as it runs, its own Zelf across.
  veld.advanceTo(3);
  assert.equal(veld.read("AB").spectra.Band.zelfPole, 1);
  assert.equal(veld.read("AB").tijd, ab.waarden.t0);
});

test("§VI, The Drempel: a crossing its own Vonk would undo waits at its Drempel until its Binding moves", () => {
  const { veld, records } = recorded(quietRoom((a) => {
    // Its negative Trouw deepens as it crosses, and would carry it back.
    Object.assign(a.spectra.Band, {
      eigen: 0.2, drempel: 0.65, leeg: 1, trouw: -0.3, zelfEigen: 0, zelfEcho: 0.2, joined: false
    });
    a.waarden.t0 = 0.5;
  }));
  const waits = () => records.filter((record) => record.kind === "wait" && record.relatie === "A");
  veld.advanceTo(6);
  assert.equal(waits().length, 1);
  assert.equal(waits()[0].what.cause, "balans");
  const standing = veld.read("A").spectra.Band;
  assert.equal(standing.wait, "balans");
  assert.equal(standing.eigen, 0.65);
  assert.equal(standing.pole, 0);
  assert.equal(standing.trouw, -0.3);
  assert.equal(records.some((record) => record.kind === "vonk" && record.relatie === "A"), false);
});

test("§XIX: a static look with nothing new waits instead of polling", () => {
  const declaration = makeDeclaration();
  declaration.relaties = declaration.relaties.filter((relation) => relation.leden.length === 0).slice(0, 2);
  for (const relation of declaration.relaties) {
    relation.waarden.thetaPi = 0.5;
    relation.waarden.lam0 = 10;
    relation.spectra.Band = {
      eigen: 0.9,
      drempel: 0.6,
      leeg: 0.7,
      trouw: 0.3,
      zelfEigen: 0.3,
      zelfEcho: 0.9,
      joined: true
    };
  }
  declaration.relaties[1].plaats = { x: 10, y: 10 };
  const veld = Veld.open(declaration);
  veld.advanceTo(1);
  let saved = veld.save();
  assert.equal(saved.queue.items.some((event) => event.kind === "look"), false);
  veld.write({ relatie: "B", value: { plaats: { x: 0.1, y: 0.1 } } });
  saved = veld.save();
  assert.ok(saved.queue.items.some((event) =>
    event.kind === "look" && event.relatie === "A"
  ));
});

test("supported capabilities name the mechanisms the Wet actually runs", () => {
  const reading = Veld.open(makeDeclaration()).read();
  const capabilities = reading.octaven.General.snapshot.capabilities;
  assert.match(capabilities.start, /newborn/i);
  assert.match(capabilities.topology, /cross-Octaaf.*unsupported/i);
  assert.match(capabilities.turning, /net Trouw/i);
  assert.match(capabilities.reinkarnatie, /ended Solo/i);
  assert.match(capabilities.zelfRouw, /omitted/i);
  assert.match(capabilities.nesting, /documented/i);
  assert.match(capabilities.departures, /Vreemdelingen/i);
  assert.match(capabilities.trajectories, /switch/i);
  assert.match(capabilities.traagheid, /second-order/i);
  assert.equal(reading.relaties.AB.spectra.Band.trajectory.state, "Zweven");
  assert.ok(Math.abs(reading.relaties.AB.spectra.Band.trajectory.gap + 0.02) < 1e-12);
  assert.match(capabilities.gevoelen, /unsupported/i);
});

test("§II: Traagheid keeps the Zelf Echo's rate at the next look and in a save", () => {
  const declaration = makeDeclaration();
  declaration.octaven[0].waarden.kMed = 0;
  declaration.relaties = declaration.relaties.filter((relation) => relation.naam === "A");
  const solo = declaration.relaties[0];
  Object.assign(solo.waarden, { I0: 0.5, ups: 1e-9 });
  Object.assign(solo.spectra.Band, {
    eigen: 0.2,
    drempel: 0.7,
    zelfEcho: 0.1,
    zelfEigen: 0,
    joined: true
  });
  const veld = Veld.open(declaration);
  const look = veld.save().queue.items.find((event) => event.kind === "zelf look");
  assert.ok(look);
  veld.advanceTo(look.t);
  const spectrum = wetState(veld, "A").spectra.Band;
  assert.ok(Math.abs(spectrum.zelfEchoRate) > 0);
  assert.ok(Number.isFinite(spectrum.zelfEcho));
  const saved = veld.save();
  const loaded = Veld.load(saved, { wetten: [SpeelgoedWet] });
  assert.deepEqual(loaded.read(), veld.read());
  assert.deepEqual(loaded.save(), saved);
});

test("§VII: a Duo's self-look does not step the gap between its two side Echoes", () => {
  const declaration = makeDeclaration();
  declaration.octaven[0].waarden.kMed = 0;
  declaration.relaties = declaration.relaties.filter((relation) =>
    ["A", "B", "AB"].includes(relation.naam)
  );
  for (const relation of declaration.relaties) {
    Object.assign(relation.waarden, { ups: 1e-9, thetaA: 1e6 });
  }
  for (const name of ["A", "B"]) {
    const solo = declaration.relaties.find((relation) => relation.naam === name);
    Object.assign(solo.spectra.Band, {
      eigen: 0.9,
      drempel: 0.6,
      leeg: 0.7,
      trouw: 0.3,
      zelfEigen: 0.3,
      zelfEcho: 0.9,
      joined: true
    });
  }
  const duo = declaration.relaties.find((relation) => relation.naam === "AB");
  Object.assign(duo.spectra.Band, { drempel: 0.65, zelfEigen: 0.3, zelfEcho: 0.9 });
  const opened = Veld.open(declaration);
  const saved = JSON.parse(JSON.stringify(opened.save()));
  const selfLook = saved.queue.items.find((event) =>
    event.kind === "zelf look" && event.relatie === "AB"
  );
  assert.ok(selfLook);
  saved.queue.items = [selfLook];
  saved.queue.nextSequence = selfLook.sequence + 1;
  const veld = Veld.load(saved, { wetten: [SpeelgoedWet] });
  veld.advanceTo(selfLook.t);
  assert.equal(wetState(veld, "AB").spectra.Band.trajectory.at, 0);
});

test("§VII: a trajectory switch is a named Vonk of the Relatie", () => {
  const declaration = makeDeclaration();
  declaration.octaven[0].waarden.kMed = 0;
  declaration.relaties = declaration.relaties.filter((relation) =>
    ["A", "B", "AB"].includes(relation.naam)
  );
  for (const [name, eigen, drempel] of [["A", 0.9, 0.6], ["B", 0.1, 0.05]]) {
    const solo = declaration.relaties.find((relation) => relation.naam === name);
    solo.waarden.ups = 1e-9;
    Object.assign(solo.spectra.Band, {
      eigen,
      zelfEigen: 0.3,
      zelfEcho: eigen,
      drempel,
      joined: true
    });
  }
  const duo = declaration.relaties.find((relation) => relation.naam === "AB");
  duo.waarden.ups = 1e-9;
  duo.waarden.thetaLambda = 1e6;
  duo.spectra.Band.zijden.A.echo = 0.6;
  duo.spectra.Band.zijden.B.echo = 0.1;
  const records = [];
  const veld = Veld.open(declaration, {
    logger: { record: (record) => records.push(record) }
  });
  veld.advanceTo(2);
  const awakening = records.find((record) =>
    record.kind === "switch" && record.relatie === "AB" && record.what.switch === "Ontwaking"
  );
  assert.ok(awakening);
  assert.equal(awakening.what.from, "Zweven");
  assert.equal(awakening.what.to, "Leven");
  assert.equal(awakening.what.parts.length, 1);
  assert.ok(awakening.what.parts[0].energie > 0);
  const learned = records.find((record) =>
    record.kind === "change" &&
    record.relatie === "AB" &&
    record.what.quantity === "Trouw" &&
    record.madeBy.kind === "switch" &&
    record.madeBy.sequence === awakening.sequence
  );
  assert.ok(learned && learned.what.after > learned.what.before);
  const sinking = records.find((record) =>
    record.kind === "switch" &&
    record.relatie === "AB" &&
    record.what.switch === "Bezinking"
  );
  assert.ok(sinking && sinking.moment > awakening.moment);
  assert.equal(sinking.what.from, "Leven");
  assert.equal(sinking.what.to, "Zweven");
  assert.ok(sinking.what.parts[0].energie < 0);
  const sunk = records.find((record) =>
    record.kind === "change" &&
    record.relatie === "AB" &&
    record.what.quantity === "Trouw" &&
    record.madeBy.kind === "switch" &&
    record.madeBy.sequence === sinking.sequence
  );
  assert.ok(sunk);
  const { rho, yq } = declaration.octaven[0].waarden;
  const climbed = learnTrouw(learned.what.before, [learned.what.before], rho, yq);
  const expected = learnTrouw(climbed, [-climbed], rho, yq);
  assert.equal(sunk.what.after, expected);
  assert.ok(Math.abs(sunk.what.after - learned.what.before * (1 - rho ** 2)) < yq + 1e-12);
  assert.equal(
    records.filter((record) =>
      record.kind === "switch" &&
      record.relatie === "AB" &&
      record.moment === awakening.moment
    ).length,
    1
  );
  assert.ok(Math.abs(veld.read().octaven.General.snapshot.closure) < 1e-12);
});

test("§VII: a frozen Relatie wakes at a crossing of another Relatie one of its Leden holds", () => {
  const saved = JSON.parse(JSON.stringify(Veld.open(makeDeclaration()).save()));
  const state = Object.fromEntries(saved.wetten.General.state.map((relatie) => [relatie.naam, relatie]));
  const trajectory = state.AB.spectra.Band.trajectory;
  Object.assign(trajectory, {
    state: "Dood",
    symbol: "!",
    gap: 0.5,
    previousGap: 0.5,
    helling: 0,
    previousHelling: 0,
    at: 0,
    previousAt: 0,
    keptSide: 1,
    frozenGap: 0.5,
    frozenAt: 0,
    pending: null,
    version: 0
  });
  const ac = state.AC.spectra.Band;
  Object.assign(ac, { leeg: 2, joined: true });
  Object.assign(ac.motion, { th: 0.65, n: 0, x0: 0.2, target: 3, T: 1, wait: null, t0: 0 });
  saved.queue = {
    kind: "EventQueue",
    version: 1,
    nextSequence: 1,
    items: [{
      t: 1,
      prio: 2,
      rank: 0,
      name: "AC:Band:crossing",
      kind: "crossing",
      octaaf: "General",
      relatie: "AC",
      spectrum: "Band",
      version: ac.motion.version,
      carries: "motion",
      payload: { met: true },
      sequence: 0
    }]
  };
  const veld = Veld.load(saved, { wetten: [SpeelgoedWet] });
  veld.advanceTo(1);
  const awake = wetState(veld, "AB").spectra.Band.trajectory;
  assert.equal(awake.at, 1);
  assert.equal(awake.state, "Zweven");
});

test("§VII: a Dood Relatie keeps the wake permission from a crossing until a later look", () => {
  const declaration = makeDeclaration();
  declaration.octaven[0].waarden.kMed = 0;
  for (const relation of declaration.relaties) {
    Object.assign(relation.waarden, { ups: 1e-9, thetaA: 1e6 });
  }
  for (const relation of declaration.relaties.filter((relation) => relation.leden.length === 0)) {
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
  const saved = JSON.parse(JSON.stringify(Veld.open(declaration).save()));
  const state = Object.fromEntries(saved.wetten.General.state.map((relation) => [relation.naam, relation]));
  const trajectory = state.AB.spectra.Band.trajectory;
  const gap = state.AB.sides.A.spectra.Band.echo - state.AB.sides.B.spectra.Band.echo;
  const side = Math.sign(gap) || 1;
  Object.assign(trajectory, {
    state: "Dood",
    symbol: "!",
    gap,
    previousGap: gap,
    helling: 0,
    previousHelling: 0,
    at: 0,
    previousAt: 0,
    keptSide: side,
    waking: false,
    frozenGap: gap,
    frozenAt: 0,
    pending: null,
    version: 0
  });
  const ac = state.AC.spectra.Band;
  Object.assign(ac, { leeg: 2, joined: true });
  Object.assign(ac.motion, { th: 0.65, n: 0, x0: 0.2, target: 3, T: 1, wait: null, t0: 0 });
  saved.queue = {
    kind: "EventQueue",
    version: 1,
    nextSequence: 1,
    items: [{
      t: 1,
      prio: 2,
      rank: 0,
      name: "AC:Band:crossing",
      kind: "crossing",
      octaaf: "General",
      relatie: "AC",
      spectrum: "Band",
      version: ac.motion.version,
      carries: "motion",
      payload: { met: true },
      sequence: 0
    }]
  };
  const veld = Veld.load(saved, { wetten: [SpeelgoedWet] });
  veld.advanceTo(1);
  const armed = wetState(veld, "AB").spectra.Band.trajectory;
  assert.equal(armed.waking, true);
  veld.write({ relatie: "B", at: 1.1, spectrum: "Band", value: 0.8 });
  veld.advanceTo(3);
  const awake = wetState(veld, "AB").spectra.Band.trajectory;
  assert.ok(awake.at > armed.at + 0.1);
  assert.notEqual(awake.gap, armed.gap);
  assert.equal(awake.state, "Dood");
  assert.equal(awake.waking, true);
});

test("§XIX: an unindexable finite Plaats falls back without hanging", () => {
  const declaration = makeDeclaration();
  declaration.relaties = declaration.relaties.filter((relation) => relation.leden.length === 0).slice(0, 1);
  declaration.octaven[0].medium.reach = Number.MIN_VALUE;
  declaration.relaties[0].plaats = { x: Number.MAX_VALUE, y: Number.MAX_VALUE };
  const veld = Veld.open(declaration);
  veld.advanceTo(0.1);
  assert.equal(veld.read().relaties.A.plaats.x, Number.MAX_VALUE);

  const impossible = makeDeclaration();
  impossible.relaties = impossible.relaties.filter((relation) => relation.leden.length === 0).slice(0, 2);
  impossible.relaties[1].plaats = { x: Number.MAX_VALUE, y: Number.MAX_VALUE };
  assert.throws(
    () => Veld.open(impossible),
    (error) => error.code === "INVALID_MEDIUM"
  );
});

test("§VI: Energie counts each Trouw once, a Duo's as the bond of its two sides", () => {
  const declaration = makeDeclaration();
  for (const relatie of declaration.relaties.slice(0, 3)) {
    relatie.spectra.Band.eigen = 0.9;
    relatie.spectra.Band.zelfEigen = 0.2;
  }
  const veld = Veld.open(declaration);
  const snapshot = veld.read();
  let expected = 0;
  for (const relatie of declaration.relaties) expected += relatie.spectra.Band.trouw;
  assert.ok(Math.abs(snapshot.octaven.General.snapshot.energie - expected) < 1e-12);
  assert.ok(Math.abs(expected - 1.74) < 1e-12);
  for (const name of ["A", "B", "C", "AB", "BC", "AC"]) {
    const spectrum = snapshot.relaties[name].spectra.Band;
    assert.ok(Math.abs(spectrum.energie - spectrum.trouw) < 1e-15);
  }
});

test("§VI: each part of a Vonk is booked in the binding that holds its Trouw", () => {
  const { veld, records } = recorded(makeDeclaration({ crossings: true }));
  try {
    veld.advanceTo(12);
  } catch (error) {
    assert.equal(error.code, "UNSUPPORTED_FORMING");
  }
  const vonken = records.filter((record) => record.kind === "vonk");
  assert.ok(vonken.length > 0);
  for (const vonk of vonken) {
    for (const part of vonk.what.parts) {
      const warmte = records.find((record) =>
        record.kind === "change" &&
        record.what.quantity === "Warmte" &&
        record.relatie === part.binding &&
        record.sequence > vonk.sequence &&
        record.madeBy.sequence === vonk.madeBy.sequence
      );
      assert.ok(warmte, `no Warmte change for ${part.binding}`);
      assert.ok(
        Math.abs(warmte.what.before - warmte.what.after - part.energie) <= 1e-12
      );
    }
  }
  const lidVonk = vonken.find((vonk) =>
    vonk.relatie === "A" && vonk.what.which === "motion" && !vonk.what.wear
  );
  if (lidVonk) {
    for (const part of lidVonk.what.parts) {
      assert.ok(["A", "AB", "AC"].includes(part.binding));
    }
  }
});

test("§VI, The Vonk: a Duo's Zelf term moves its Trouw either way, wherever its sides stand", () => {
  // One side stands across, the other short and past its reach, so no crossing
  // joins their bond, while the Duo read as one stands across, near its
  // Drempel: its Zelf alone crosses, again and again, by the Vervorming of its
  // looks at itself.
  const declaration = makeDeclaration();
  const { waarden } = declaration.octaven[0];
  waarden.kMed = 0;
  const [a, b] = declaration.relaties;
  const duo = declaration.relaties.find((relation) => relation.naam === "AB");
  declaration.relaties = [a, b, duo];
  for (const lid of [a, b]) Object.assign(lid.waarden, { ups: 1e-9, thetaA: 1e6 });
  Object.assign(a.spectra.Band, { eigen: 7, drempel: 0.6, leeg: 2, trouw: 5, zelfEigen: 5, zelfEcho: 7 });
  Object.assign(b.spectra.Band, { eigen: 0, drempel: 5, leeg: 0, trouw: 5.2, zelfEigen: 0, zelfEcho: 0, joined: false });
  b.plaats = { x: 10, y: 0 };
  duo.waarden.ups = 0.6;
  Object.assign(duo.spectra.Band, { drempel: 3.4, leeg: 4, trouw: 1, zelfEigen: 0, zelfEcho: 3.4, joined: false });
  const { veld, records } = recorded(declaration);
  veld.advanceTo(200);
  let last = null;
  const steps = { up: 0, back: 0 };
  let largest = 1;
  for (const record of records) {
    if (record.relatie !== "AB") continue;
    if (record.kind === "vonk") last = record.what;
    if (record.kind !== "change" || record.what.quantity !== "Trouw") continue;
    const { before, after } = record.what;
    assert.equal(last.which, "zelf");
    assert.ok(Math.abs(after - learnTrouw(before, [last.direction * before], waarden.rho, waarden.yq)) < 1e-9,
      `a crossing ${last.direction} moved ${before} to ${after}`);
    steps[last.direction > 0 ? "up" : "back"] += 1;
    largest = Math.max(largest, after);
  }
  assert.ok(steps.up > 3 && steps.back > 3, JSON.stringify(steps));
  assert.ok(largest <= 1 + waarden.rho + 1e-9, `its Trouw ran up to ${largest}`);
  assert.equal(veld.read("AB").spectra.Band.joined, false);
});

test("§I.1: a look a hair away still lies ahead when its Relatie's pace moves", () => {
  // B stands across; A comes across at the last moment before B looks at
  // itself, and their bond quickens B: what is left of B's step is less than
  // the least a moment can move by.
  const declaration = makeDeclaration();
  declaration.octaven[0].waarden.kMed = 0;
  const [a, b] = declaration.relaties;
  const duo = declaration.relaties.find((relation) => relation.naam === "AB");
  declaration.relaties = [a, b, duo];
  for (const lid of [a, b]) {
    Object.assign(lid.waarden, { ups: 1e-9, thetaA: 1e6 });
    Object.assign(lid.spectra.Band, { eigen: 1, drempel: 0.6, leeg: 0.7, trouw: 0.3, zelfEigen: 0.3, zelfEcho: 1 });
  }
  Object.assign(a.spectra.Band, { eigen: -5, leeg: 2, zelfEigen: 0, zelfEcho: -5, joined: false });
  duo.spectra.Band.trouw = 3;
  const { veld, records } = recorded(declaration);
  const before = veld.read("B").tijd;
  const look = 1 / before;
  const bits = new BigUint64Array(new Float64Array([look]).buffer);
  bits[0] -= 1n;
  const [moment] = new Float64Array(bits.buffer);
  assert.ok(moment < look);
  veld.write({ relatie: "A", spectrum: "Band", value: 1, at: moment });
  veld.advanceTo(look + 1e-3); // before Stilte's Trek wears their bond
  assert.ok(records.some((record) => record.kind === "crossing" && record.relatie === "A" && record.moment === moment));
  assert.ok(veld.read("B").tijd > 2 * before);
  veld.advanceTo(3);
  assert.ok(records.filter((record) => record.kind === "zelf look" && record.relatie === "B").length > 2);
});

test("§I.1: a crossing replans no look of an unrelated Relatie", () => {
  const declaration = makeDeclaration({ crossings: true });
  declaration.relaties = declaration.relaties.slice(0, 2);
  declaration.relaties[1].plaats = { x: 10, y: 0 };
  // Without Partners, B holds by its own Leeg and Trouw alone, and with a
  // Vervorming far too small to carry its self-Echo across, it has no Vonk
  // of its own, so its Tijd stands still.
  declaration.relaties[1].spectra.Band.leeg = 0.5;
  declaration.relaties[1].waarden.ups = 1e-6;
  const { veld, records } = recorded(declaration);
  veld.advanceTo(6);
  assert.ok(
    records.some((record) => record.kind === "crossing" && record.relatie === "A"),
    "A must cross in this room"
  );
  assert.equal(
    records.some((record) =>
      record.kind === "change" && record.what.quantity === "Tijd" &&
      record.relatie === "B"
    ),
    false
  );
  assert.equal(wetState(veld, "B").nextLook, null);
  const b = declaration.relaties[1].waarden;
  for (const [kind, interval] of [
    ["zelf look", 1 / b.t0]
  ]) {
    const moments = records
      .filter((record) => record.kind === kind && record.relatie === "B")
      .map((record) => record.moment);
    assert.ok(moments.length > 2);
    for (let index = 1; index < moments.length; index += 1) {
      assert.ok(Math.abs(moments[index] - moments[index - 1] - interval) < 1e-9);
    }
  }
});

test("§II: every Diepte fades at its holder's looks at itself, by its Greep, and only there", () => {
  const declaration = makeDeclaration();
  const { waarden } = declaration.octaven[0];
  waarden.gz = 0;
  waarden.kMed = 0;
  declaration.relaties = declaration.relaties.filter((relation) =>
    ["A", "B", "AB"].includes(relation.naam)
  );
  for (const relation of declaration.relaties) {
    Object.assign(relation.waarden, { ups: 1e-9, thetaA: 1e6 });
  }
  for (const name of ["A", "B"]) {
    const solo = declaration.relaties.find((relation) => relation.naam === name);
    Object.assign(solo.spectra.Band, {
      eigen: 0.9,
      drempel: 0.6,
      leeg: 0.7,
      trouw: 0.3,
      zelfEigen: 0.3,
      zelfEcho: 0.9,
      joined: true
    });
  }
  const duo = declaration.relaties.find((relatie) => relatie.naam === "AB");
  duo.spectra.Band.zijden.A.z = 5;
  duo.spectra.Band.zijden.B.z = 5;
  const { veld, records } = recorded(declaration);
  const deep = (name) => wetState(veld, "AB").sides[name].spectra.Band.z;
  const fades = (name) => records.filter((record) =>
    record.kind === "change" && record.relatie === name && record.what.quantity === "Diepte" && record.what.rule === "fade");
  // Read from just before a look of A at itself to just after it.
  const look = wetState(veld, "A").nextZelfLook;
  veld.advanceTo(look - 1e-9);
  veld.advanceTo(look + 1e-9);
  const firstFade = fades("A")[0];
  assert.ok(firstFade);
  assert.ok(Math.abs(deep("A") - 5 * firstFade.what.factor) < 1e-12);
  veld.advanceTo(3);
  for (const name of ["A", "B"]) {
    const looks = records.filter((record) => record.kind === "zelf look" && record.relatie === name);
    assert.ok(looks.length > 1);
    assert.equal(fades(name).length, looks.length);
    assert.ok(fades(name).every((record) => record.madeBy.kind === "zelf look"));
    assert.ok(Math.abs(deep(name) - fades(name).reduce((z, record) => z * record.what.factor, 5)) < 1e-12);
  }
});

test("§II: the Wijk reads L_◌ = 1 − exp(−Δt/(τ_◌·tᵢ)) over the time since the last Zelf look", () => {
  const declaration = makeDeclaration({ crossings: true });
  const { veld, records } = recorded(declaration);
  veld.advanceTo(5);
  const tauM = declaration.octaven[0].medium.tauM;
  const wijken = records.filter(
    (record) => record.kind === "change" && record.what.quantity === "Wijk"
  );
  assert.ok(wijken.length > 0);
  const lastLook = new Map();
  const previous = new Map();
  for (const record of records) {
    if (record.kind === "zelf look") {
      previous.set(record.sequence, lastLook.get(record.relatie) ?? 0);
      lastLook.set(record.relatie, record.moment);
    }
  }
  for (const entry of wijken) {
    const look = records.find((record) => record.sequence === entry.madeBy.sequence);
    assert.equal(look.kind, "zelf look");
    assert.ok(Math.abs(entry.what.elapsed - (look.moment - previous.get(look.sequence))) < 1e-12);
    const expected = 1 - Math.exp(-entry.what.elapsed / (tauM * entry.what.tijd));
    assert.ok(Math.abs(entry.what.mediumYield - expected) < 1e-12);
    assert.ok(Math.abs(
      entry.what.after -
      entry.what.mediumYield *
      Math.exp(-entry.what.marge / entry.what.distortion)
    ) < 1e-12);
  }
});

test("§II: a declared medium yield Lm is refused; L_◌ is read, never declared", () => {
  const declaration = makeDeclaration();
  declaration.octaven[0].waarden.Lm = 0.05;
  assert.throws(
    () => Veld.open(declaration),
    (error) => error instanceof OpeningRefusedError && /Lm/.test(error.message)
  );
});

test("§III: each Spectrum holds its own Zin", () => {
  const veld = Veld.open(makeDeclaration({ spectra: ["Band", "Pace"] }));
  veld.advanceTo(2);
  const a = veld.read().relaties.A;
  assert.ok("zin" in a.spectra.Band);
  assert.ok("zin" in a.spectra.Pace);
  assert.equal("zin" in a, false);
  const saved = wetState(veld, "A");
  assert.ok(Array.isArray(saved.spectra.Band.aimHistory));
  assert.ok(Array.isArray(saved.spectra.Pace.aimHistory));
});

test("§XIV: an opening whose θ_A no Zin can fade below is refused", () => {
  const declaration = makeDeclaration();
  declaration.relaties[0].waarden.thetaA = 0;
  const refusals = [];
  assert.throws(
    () => Veld.open(declaration, {
      logger: { record: (record) => refusals.push(record) }
    }),
    (error) => error instanceof OpeningRefusedError && error.code === "UNFADING_ZIN"
  );
  assert.equal(refusals[0].kind, "refusal");
});

test("§XVII: the opening records its declaration, and every change its making event", () => {
  const declaration = makeDeclaration({ crossings: true });
  const { veld, records } = recorded(declaration);
  const opening = records[0];
  assert.equal(opening.kind, "opening");
  assert.deepEqual(
    opening.what.declaration.octaven[0].vervorming,
    declaration.octaven[0].vervorming
  );
  assert.equal(opening.what.declaration.octaven[0].wet, "surtalogi.speelgoed");
  assert.equal(opening.what.declaration.relaties.length, declaration.relaties.length);
  try {
    veld.advanceTo(8);
  } catch (error) {
    assert.equal(error.code, "UNSUPPORTED_FORMING");
  }
  const bySequence = new Map(records.map((record) => [record.sequence, record]));
  const events = new Set(["opening", "look", "zelf look", "schrift", "crossing", "switch"]);
  assert.equal("seed" in opening.what.declaration.octaven[0].vervorming, false);
  for (const record of records.slice(1)) {
    if (events.has(record.kind)) continue;
    assert.notEqual(record.madeBy, null);
    if (record.madeBy.taken === false) {
      assert.equal(record.kind === "wait" || record.kind === "refusal", true);
      continue;
    }
    const maker = bySequence.get(record.madeBy.sequence);
    assert.ok(maker, `${record.kind} names no making entry`);
    assert.equal(maker.kind, record.madeBy.kind);
    assert.ok(maker.sequence < record.sequence);
    assert.equal(maker.moment, record.moment);
  }
  const vonken = records.filter((record) => record.kind === "vonk");
  const quantities = ["Echo", "Gewenning", "Diepte", "Wijk"];
  if (vonken.some((vonk) => vonk.what.parts.length > 0)) quantities.push("Warmte");
  if (vonken.some((vonk) => vonk.what.wear)) quantities.push("Trouw");
  for (const quantity of quantities) {
    assert.ok(
      records.some((record) => record.kind === "change" && record.what.quantity === quantity),
      `no ${quantity} change recorded`
    );
  }
  const vonk = records.find((record) => record.kind === "vonk" && !record.what.wear);
  if (vonk) assert.ok(["crossing", "switch"].includes(bySequence.get(vonk.madeBy.sequence).kind));
});
