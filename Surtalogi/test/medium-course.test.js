import test from "node:test";
import assert from "node:assert/strict";

import { Veld } from "../src/veld.js";
import { SpeelgoedWet } from "../src/wetten/speelgoed.js";
import { HostRefusalError, OpeningRefusedError } from "../src/errors.js";

const SPEED = 2;           // how far the Medium carries a signal in one unit of time
const THETA_PI = 0.5;      // so a Waarneming reaches ln 2 of the Medium's reach, 1

// A Medium that carries courses, its Leden Solos that hold themselves, their
// Vervorming too small to move anything by itself.
function courseVeld(bodies, { warmte = 0, thetaPi = THETA_PI } = {}) {
  return {
    octaven: [{
      naam: "Sky",
      wet: SpeelgoedWet,
      spectra: ["Evenwicht"],
      vervorming: { shape: "normal" },
      waarden: {
        rho: 0.2, gZ: 0.08, gz: 0.06, kZ: 0.02, kz: 0.03, zeta: 1, alpha: 0.3,
        Tt: 3, beta: 0.05, kMed: 0, ageMed: 120, S0: 0.42, Y0: 2.2, yq: 0.01
      },
      medium: {
        naam: "Space", axes: ["x", "y"], tauM: 0.7, speed: SPEED, reach: 1, warmte, course: true
      }
    }],
    relaties: bodies.map(({ naam, massa = 1, plaats, koers = { x: 0, y: 0 } }, index) => ({
      naam,
      kind: "Lid",
      octaaf: "Sky",
      leden: [],
      plaats,
      koers,
      massa,
      waarden: {
        D: 1, t0: 1, lam0: 8, I0: 0, ups: 1e-9, upsR: 0.03, lean: 0.3, gR: 0.5,
        thetaA: 1e6, etaA: 0.05, thetaPi, thetaLambda: 1e-9
      },
      spectra: {
        Evenwicht: {
          eigen: 1 + index * 1e-3, drempel: 0.6, leeg: 0.7, trouw: 0.3,
          zelfEigen: 0.3, zelfEcho: 1, joined: true
        }
      }
    }))
  };
}

function recorded(declaration, kind) {
  const records = [];
  const veld = Veld.open(declaration);
  veld.onRecord((record) => records.push(record), kind);
  return { veld, records };
}

test("a Medium that carries courses needs each Solo's koers and massa", () => {
  const bodies = () => [
    { naam: "A", massa: 1e24, plaats: { x: 0, y: 0 } },
    { naam: "B", plaats: { x: 9, y: 0 }, koers: { x: 0, y: 1 } }
  ];
  const a = Veld.open(courseVeld(bodies())).read().relaties.A;
  assert.deepEqual(a.plaats, { x: 0, y: 0 });
  assert.equal(typeof a.massa, "number");

  const refused = (change, code) => {
    const declaration = courseVeld(bodies());
    change(declaration.octaven[0].medium, declaration.relaties[1]);
    assert.throws(() => Veld.open(declaration), (error) =>
      error instanceof OpeningRefusedError && (code === undefined || error.code === code));
  };
  refused((medium, b) => delete b.koers);
  refused((medium, b) => delete b.massa);
  refused((medium) => delete medium.course, "INVALID_MEDIUM");
  refused((medium, b) => { b.koers = { x: SPEED, y: 0 }; }, "INVALID_KOERS");
  // Trek is never off (Formal Structure §III), and all the Energie within a
  // Lid is its Massa: no Lid holds none, and none is declared massless.
  refused((medium, b) => { b.massa = 0; });
  refused((medium, b) => { b.massless = true; });
  // The Medium carries courses or it does not: what bends one is its host's.
  refused((medium) => { medium.course = { trek: 1, least: 1 }; }, "INVALID_MEDIUM");
});

test("§II, Distance: a course keeps itself until a Schrift writes another, whatever stands beside it", () => {
  const { veld, records } = recorded(courseVeld([
    { naam: "Heavy", massa: 1e30, plaats: { x: 0, y: 0 } },
    { naam: "Light", plaats: { x: 0.2, y: 0 }, koers: { x: 0, y: 0.05 } }
  ]), "change");
  veld.advanceTo(4);
  assert.deepEqual(veld.read("Heavy").plaats, { x: 0, y: 0 });
  assert.deepEqual(veld.read("Light").plaats, { x: 0.2, y: 0.05 * 4 });

  // Each Schrift is taken at its own moment, and the course runs on from there.
  veld.writeMany([
    { relatie: "Light", at: 5, value: { koers: { x: 0.1, y: 0 } } },
    { relatie: "Light", at: 7, value: { plaats: { x: 3, y: 3 }, koers: { x: 0, y: -0.1 } } }
  ]);
  veld.advanceTo(6);
  const bent = veld.read("Light");
  assert.ok(Math.abs(bent.plaats.x - 0.3) < 1e-12 && Math.abs(bent.plaats.y - 0.25) < 1e-12);
  assert.deepEqual(bent.koers, { x: 0.1, y: 0 });
  veld.advanceTo(8);
  assert.deepEqual(veld.read("Light").plaats, { x: 3, y: 3 - 0.1 });
  const written = records.filter((record) => record.what.quantity === "koers");
  assert.deepEqual(written.map((record) => record.moment), [5, 7]);
  assert.ok(written.every((record) => record.madeBy.kind === "schrift"));

  // No Lid outruns what the Medium carries of it.
  assert.throws(() => veld.write({ relatie: "Light", value: { koers: { x: 0, y: SPEED } } }), HostRefusalError);
});

test("§II, Distance: all the Energie within a Lid is its Massa", () => {
  const veld = Veld.open(courseVeld([{ naam: "A", massa: 5, plaats: { x: 0, y: 0 } }], { warmte: 20 }));
  const a = veld.read("A");
  // What it is made of, the Trouw its Relatie holds and the Warmte inside it.
  assert.ok(a.spectra.Evenwicht.energie > 0);
  assert.ok(Math.abs(a.massa - (5 + a.spectra.Evenwicht.energie + a.warmte)) < 1e-12);
});

test("§IV: courses that bring two within reach, and apart again, each draw a look a Vertraging later", () => {
  const span = -Math.log(THETA_PI);
  const pace = 0.1;
  const passing = recorded(courseVeld([
    { naam: "A", plaats: { x: 0, y: 0 } },
    { naam: "B", plaats: { x: 3, y: 0 }, koers: { x: -pace, y: 0 } }
  ]), "look");
  passing.veld.advanceTo(100);
  const within = (3 - span) / pace + span / SPEED;
  const past = (3 + span) / pace + span / SPEED;
  const comes = passing.records.filter((record) => record.moment < 30);
  const leaves = passing.records.filter((record) => record.moment >= 30);
  // As it comes, one looks and the other answers; as it leaves, there is
  // nothing to answer, so each looks for itself and takes nothing in.
  assert.equal(comes.length, 1);
  assert.equal(leaves.length, 2);
  for (const record of comes) assert.ok(Math.abs(record.moment - within) < 1e-6, `${record.moment} against ${within}`);
  for (const record of leaves) assert.ok(Math.abs(record.moment - past) < 1e-6, `${record.moment} against ${past}`);
  assert.equal(passing.veld.save().queue.items.some((event) => event.kind === "look"), false);

  // One whose course never comes so near draws none.
  const far = recorded(courseVeld([
    { naam: "A", plaats: { x: 0, y: 0 } },
    { naam: "B", plaats: { x: 3, y: 1 }, koers: { x: -pace, y: 0 } }
  ]), "look");
  far.veld.advanceTo(100);
  assert.equal(far.records.length, 0);
});

test("§IV: a course that carries a pull across θ_A, in and out again, draws a look at each, whichever of the two it is", () => {
  const pace = 0.1;
  const near = -Math.log(0.8); // how far apart a pull of e^(−d) passes 0.8
  for (const reader of ["A", "B"]) {
    const declaration = courseVeld([
      { naam: "A", plaats: { x: 0, y: 0 } },
      { naam: "B", plaats: { x: 3, y: 0 }, koers: { x: -pace, y: 0 } }
    ]);
    // Nothing grows used to anything here, and one of the two alone aims.
    Object.assign(declaration.octaven[0].waarden, { gZ: 0, gz: Number.MIN_VALUE });
    declaration.relaties.find(({ naam }) => naam === reader).waarden.thetaA = 0.8;
    const { veld, records } = recorded(declaration, "look");
    veld.advanceTo(100);
    const due = [(3 - near) / pace + near / SPEED, (3 + near) / pace + near / SPEED];
    const moments = records
      .filter((record) => record.relatie === reader && record.moment > 25 && record.moment < 35)
      .map((record) => record.moment);
    assert.equal(moments.length, 2, `${reader} looked at ${moments}`);
    moments.forEach((moment, k) => assert.ok(Math.abs(moment - due[k]) < 1e-6, `${moment} against ${due[k]}`));
  }
});

test("a Veld that carries courses saves and loads with each where it runs", () => {
  const veld = Veld.open(courseVeld([
    { naam: "A", plaats: { x: 0, y: 0 } },
    { naam: "B", plaats: { x: 3, y: 0 }, koers: { x: -0.1, y: 0 } }
  ]));
  veld.advanceTo(12.3);
  const loaded = Veld.load(JSON.parse(JSON.stringify(veld.save())), { wetten: [SpeelgoedWet] });
  assert.deepEqual(loaded.read(), veld.read());
  loaded.advanceTo(20);
  assert.ok(Math.abs(loaded.read("B").plaats.x - 1) < 1e-12);
});
