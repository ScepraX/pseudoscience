import test from "node:test";
import assert from "node:assert/strict";

import { Veld } from "../src/veld.js";
import { SpeelgoedWet } from "../src/wetten/speelgoed.js";
import { OpeningRefusedError, HostRefusalError } from "../src/errors.js";
import { bendBeweging } from "../src/medium-course.js";

const G = 6.6743e-20;      // km³ kg⁻¹ s⁻²
const C = 299792.458;      // km/s

// A Medium that carries courses, its Leden Solos that hold themselves: Leeg
// alone carries each past its Drempel, so none can come to an Einde, and
// what its Zelf reads at itself carries a Vervorming of its own.
function courseVeld(bodies, { ups = 0.15, warmte = 0 } = {}) {
  return {
    octaven: [{
      naam: "Sky",
      wet: SpeelgoedWet,
      spectra: ["Evenwicht"],
      vervorming: { shape: "normal" },
      waarden: {
        rho: 0.2, gZ: 0.08, gz: 0.06, kZ: 0.02, kz: 0.03, zeta: 1, alpha: 0.3,
        Tt: 3, beta: 0.05, kMed: 0.03, ageMed: 120, S0: 0.42, Y0: 2.2, yq: 0.01
      },
      medium: {
        naam: "Space",
        axes: ["x", "y"],
        tauM: 0.7,
        speed: C,
        reach: 1,
        warmte,
        course: { trek: G, least: 1e-6 }
      }
    }],
    relaties: bodies.map(({ naam, massa, plaats, koers, step }, index) => ({
      naam,
      kind: "Lid",
      octaaf: "Sky",
      leden: [],
      plaats,
      koers,
      massa,
      waarden: {
        D: 1, t0: 1 / (8 * step), lam0: 8, ups, upsR: 0.03, lean: 0.3, gR: 0.5,
        thetaA: 0.05, etaA: 0.05, thetaPi: 1
      },
      spectra: {
        Evenwicht: {
          eigen: 0.9 + index * 1e-3, drempel: 0.6, leeg: 0.7, trouw: 0.3,
          zelfEigen: 0.3, zelfEcho: 0.9, joined: true
        }
      }
    }))
  };
}

test("a Medium that carries courses needs each Solo's koers and massa", () => {
  const ok = courseVeld([
    { naam: "A", massa: 1e24, plaats: { x: 0, y: 0 }, koers: { x: 0, y: 0 }, step: 60 },
    { naam: "B", massa: 1e22, plaats: { x: 1e5, y: 0 }, koers: { x: 0, y: 1 }, step: 60 }
  ]);
  const veld = Veld.open(ok);
  const a = veld.read().relaties.A;
  assert.deepEqual(a.plaats, { x: 0, y: 0 });
  assert.equal(typeof a.massa, "number");

  const noKoers = courseVeld([{ naam: "A", massa: 1, plaats: { x: 0, y: 0 }, koers: { x: 0, y: 0 }, step: 1 }]);
  delete noKoers.relaties[0].koers;
  assert.throws(() => Veld.open(noKoers), OpeningRefusedError);

  const noCourse = courseVeld([{ naam: "A", massa: 1, plaats: { x: 0, y: 0 }, koers: { x: 0, y: 0 }, step: 1 }]);
  delete noCourse.octaven[0].medium.course;
  assert.throws(() => Veld.open(noCourse), (error) => error.code === "INVALID_MEDIUM");

  const tooFast = courseVeld([{ naam: "A", massa: 1, plaats: { x: 0, y: 0 }, koers: { x: C, y: 0 }, step: 1 }]);
  assert.throws(() => Veld.open(tooFast), (error) => error.code === "INVALID_KOERS");

  // Trek is never off (Formal Structure §III), and all the Energie within a
  // Lid is its Massa: no Lid holds none, and none is declared massless.
  const empty = courseVeld([
    { naam: "A", massa: 1e24, plaats: { x: 0, y: 0 }, koers: { x: 0, y: 0 }, step: 60 },
    { naam: "Test", massa: 0, plaats: { x: 1e5, y: 0 }, koers: { x: 0, y: 1 }, step: 60 }
  ]);
  assert.throws(() => Veld.open(empty), OpeningRefusedError);
  const flagged = courseVeld([
    { naam: "A", massa: 1e24, plaats: { x: 0, y: 0 }, koers: { x: 0, y: 0 }, step: 60 },
    { naam: "Test", massa: 1, plaats: { x: 1e5, y: 0 }, koers: { x: 0, y: 1 }, step: 60 }
  ]);
  flagged.relaties[1].massless = true;
  assert.throws(() => Veld.open(flagged), OpeningRefusedError);
  const both = Veld.open(courseVeld([
    { naam: "A", massa: 1e24, plaats: { x: 0, y: 0 }, koers: { x: 0, y: 0 }, step: 60 },
    { naam: "Test", massa: 1, plaats: { x: 1e5, y: 0 }, koers: { x: 0, y: 1 }, step: 60 }
  ]));
  assert.ok(both.pulls(["Test"]).Test.reached.some((pull) => pull.other === "A"));
  assert.ok(both.pulls(["A"]).A.reached.some((pull) => pull.other === "Test"));
});

test("the Trek of k bends a course by Dₖ·πₖₓ, alike for every Lid, Dₖ all the Energie within k", () => {
  const r = 384400;
  const veld = Veld.open(courseVeld([
    { naam: "Earth", massa: 5.97217e24, plaats: { x: 0, y: 0 }, koers: { x: 0, y: 0 }, step: 60 },
    { naam: "Light", massa: 1, plaats: { x: r, y: 0 }, koers: { x: 0, y: 0 }, step: 60 },
    { naam: "Heavy", massa: 1e22, plaats: { x: -r, y: 0 }, koers: { x: 0, y: 0 }, step: 60 }
  ], { warmte: 20 }));
  const earth = veld.read().relaties.Earth;
  // Its Massa is what it is made of, the Trouw its Relatie holds and the
  // Warmte inside it.
  assert.ok(Math.abs(earth.massa - (5.97217e24 + earth.spectra.Evenwicht.energie + 20)) < 1e9);
  const pulls = veld.pulls();
  const onLight = pulls.Light.reached.find((each) => each.other === "Earth");
  const onHeavy = pulls.Heavy.reached.find((each) => each.other === "Earth");
  const expected = G * earth.massa / (r * r);
  assert.ok(Math.abs(onLight.bend - expected) / expected < 1e-12);
  assert.ok(Math.abs(onHeavy.bend - onLight.bend) / expected < 1e-12);
  assert.ok(Math.abs(onLight.delay - r / C) < 1e-12);
});

test("no course is bent over less than the least Vertraging, nor up to the Medium's pace", () => {
  const veld = Veld.open(courseVeld([
    { naam: "A", massa: 1e24, plaats: { x: 0, y: 0 }, koers: { x: 0, y: 0 }, step: 60 },
    { naam: "B", massa: 1, plaats: { x: 0.01, y: 0 }, koers: { x: 0, y: 0 }, step: 60 }
  ]));
  const least = 1e-6 * C;
  const reading = veld.pulls(["B"]).B.reached[0];
  assert.ok(Math.abs(reading.bend - G * veld.read("A").massa / (least * least)) < 1e-6 * reading.bend);
  const bent = bendBeweging({
    koers: { x: 0.9 * C, y: 0 },
    pull: { x: 1e9, y: 0 },
    elapsed: 1e9,
    pace: C,
    axes: ["x", "y"]
  });
  assert.ok(bent.x < C);
  assert.ok(bent.x > 0.999999 * C);
});

test("a course is read where it has carried on to, a Vertraging late", () => {
  const veld = Veld.open(courseVeld([
    { naam: "Reader", massa: 1, plaats: { x: 0, y: 0 }, koers: { x: 0, y: 0 }, step: 1e6 },
    { naam: "Source", massa: 1, plaats: { x: 3e6, y: 0 }, koers: { x: 0, y: 30 }, step: 1e6 }
  ]));
  veld.advanceTo(100);
  let seen = veld.pulls(["Reader"]).Reader.reached[0];
  assert.ok(Math.abs(seen.toward.y - 30 * 100) < 1e-6);
  const records = [];
  veld.onRecord((record) => records.push(record));
  veld.write({ relatie: "Source", value: { koers: { x: 0, y: -30 } } });
  assert.ok(records.some((record) => record.kind === "change" && record.what.quantity === "koers" &&
    record.madeBy.kind === "schrift"));
  veld.advanceTo(101);
  seen = veld.pulls(["Reader"]).Reader.reached[0];
  assert.ok(seen.delay > 9);
  assert.ok(Math.abs(seen.toward.y - 30 * 101) < 1e-6);
  veld.advanceTo(112);
  seen = veld.pulls(["Reader"]).Reader.reached[0];
  assert.ok(Math.abs(seen.toward.y - (30 * 100 - 30 * 12)) < 1e-6);
  assert.throws(() => veld.write({ relatie: "Source", value: { koers: { x: C, y: 0 } } }), HostRefusalError);
});

test("the Veld alone carries a circular orbit round, bent at each look", () => {
  const M = 1.989e30;
  const r = 1.496e8;
  const v = Math.sqrt(G * M / r);
  const period = 2 * Math.PI * r / v;
  const veld = Veld.open(courseVeld([
    { naam: "Sun", massa: M, plaats: { x: 0, y: 0 }, koers: { x: 0, y: 0 }, step: period / 50 },
    { naam: "Planet", massa: 1, plaats: { x: r, y: 0 }, koers: { x: 0, y: v }, step: period / 4000 }
  ], { ups: 0.05 }));
  const looks = [];
  veld.onRecord((record) => looks.push(record), "look");
  const quarter = veld.advanceTo(period / 4).read("Planet").plaats;
  assert.ok(Math.abs(quarter.x) / r < 0.03 && Math.abs(quarter.y - r) / r < 0.03);
  const end = veld.advanceTo(period).read("Planet").plaats;
  const off = Math.hypot(end.x - r, end.y) / r;
  assert.ok(off < 0.02, `ended ${off} of r away`);
  assert.ok(looks.length > 3000);
  const saved = veld.save().wetten.Sky.state.find((state) => state.naam === "Planet");
  assert.ok(saved.course.length < 20);
});

test("two runs of one declaration fork, by the Vervorming of the looks a Zelf takes at itself", () => {
  const room = () => courseVeld([
    { naam: "Sun", massa: 1.989e30, plaats: { x: 0, y: 0 }, koers: { x: 0, y: 0 }, step: 3600 * 24 },
    { naam: "Planet", massa: 1, plaats: { x: 1.496e8, y: 0 }, koers: { x: 0, y: 29.78 }, step: 3600 * 6 }
  ], { ups: 0.5 });
  const first = Veld.open(room());
  const second = Veld.open(room());
  first.advanceTo(86400 * 60);
  second.advanceTo(86400 * 60);
  assert.notDeepEqual(first.read("Planet").plaats, second.read("Planet").plaats);
});
