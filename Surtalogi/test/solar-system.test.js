import test from "node:test";
import assert from "node:assert/strict";

import { BODIES, G, LIGHT } from "../../SolarSystem/solar-system-data.js";
import { bendBeweging, Gravity } from "../../SolarSystem/gravity.js";
import {
  accelerationFrom,
  orbitalElements,
  SolarVeld
} from "../../SolarSystem/solar-system-veld.js";

const body = (name) => BODIES.find((candidate) => candidate.naam === name);
const AU = 149597870.7;
const pair = (a, b) => {
  const bodies = [body(a), body(b)];
  return { sky: new SolarVeld(bodies), a: bodies[0], b: bodies[1] };
};

test("every body in the data has a measured mass and a JPL state", () => {
  assert.ok(BODIES.length > 30);
  for (const candidate of BODIES) {
    assert.ok(candidate.mass > 0, `${candidate.naam} holds a mass`);
    assert.ok(candidate.state && Number.isFinite(candidate.state.x), `${candidate.naam} holds a state`);
  }
  for (const name of ["Moon", "Phobos", "Io", "Titan", "Miranda", "Triton", "Charon"]) {
    assert.ok(body(name), `${name} is among the bodies`);
  }
});

test("Pluto opens on its eccentric JPL orbit, not a circular guide", () => {
  const { sky, a: sun, b: pluto } = pair("Sun", "Pluto");
  const elements = orbitalElements(sky.read().relaties, pluto, sun);
  assert.ok(elements.eccentricity > 0.24 && elements.eccentricity < 0.251);
  assert.ok(elements.periapsis / AU > 29.5);
  assert.ok(elements.periapsis / AU < 29.7);
  assert.ok(elements.apoapsis / AU > 48.7);
  assert.ok(elements.apoapsis / AU < 49.0);
});

test("the rendered acceleration is the sum of live Trek vectors", () => {
  const { sky, b: earth } = pair("Sun", "Earth");
  const pull = sky.pulls([earth.naam])[earth.naam];
  const acceleration = accelerationFrom(pull);
  const towards = pull.reached[0].toward;
  const dx = towards.x - pull.plaats.x;
  const dy = towards.y - pull.plaats.y;
  const dz = towards.z - pull.plaats.z;
  const expected = pull.reached[0].bend;
  assert.ok(Math.abs(acceleration.magnitude - expected) / expected < 1e-10);
  assert.ok(acceleration.x * dx + acceleration.y * dy + acceleration.z * dz > 0);
});

// A body as the page's data gives one: a mass, and how it stands and moves.
const made = (naam, mass, { x = 0, y = 0, z = 0, vx = 0, vy = 0, vz = 0 } = {}) =>
  ({ naam, kind: "body", mass, state: { x, y, z, vx, vy, vz } });

test("gravity pulls every body by G·m/r², alike whatever the mass it pulls", () => {
  const r = 384400;
  const gravity = new Gravity([
    made("Earth", 5.97217e24), made("Light", 1, { x: r }), made("Heavy", 1e22, { x: -r })
  ], 0);
  const expected = G * 5.97217e24 / (r * r);
  for (const name of ["Light", "Heavy"]) {
    const pull = gravity.read(name, 0).reached.find((each) => each.other === "Earth");
    assert.ok(Math.abs(pull.bend - expected) / expected < 1e-12);
    assert.ok(Math.abs(pull.delay - r / LIGHT) < 1e-12);
  }
});

test("no pull is read over less than a micro-second of light, and none bends a course up to light's pace", () => {
  const gravity = new Gravity([made("A", 1e24), made("B", 1, { x: 0.01 })], 0);
  const least = 1e-6 * LIGHT;
  const { bend } = gravity.read("B", 0).reached[0];
  assert.ok(Math.abs(bend - G * 1e24 / (least * least)) < 1e-12 * bend);
  const bent = bendBeweging({ x: 0.9 * LIGHT, y: 0, z: 0 }, { x: 1e9, y: 0, z: 0 }, 1e9);
  assert.ok(bent.x < LIGHT && bent.x > 0.999999 * LIGHT);
});

test("a pull comes from where a body's course has carried it since the pull left, a Vertraging before", () => {
  const gravity = new Gravity([made("Reader", 1), made("Source", 1, { x: 3e6, vy: 30 })], 0);
  const seen = (moment) => gravity.read("Reader", moment).reached[0];
  assert.ok(Math.abs(seen(100).toward.y - 30 * 100) < 1e-6);
  // It turns at 100, and the reader hears of it some ten seconds later.
  gravity.write("Source", 100, { x: 0, y: -30, z: 0 });
  assert.ok(seen(101).delay > 9);
  assert.ok(Math.abs(seen(101).toward.y - 30 * 101) < 1e-6);
  assert.ok(Math.abs(seen(112).toward.y - (30 * 100 - 30 * 12)) < 1e-6);
});

test("a planet goes round its star and comes back to where it stood", () => {
  const M = 1.989e30;
  const r = 1.496e8;
  const v = Math.sqrt(G * M / r);
  const period = 2 * Math.PI * r / v;
  const sky = new SolarVeld([made("Star", M), made("Planet", 1, { x: r, vy: v })]);
  const at = (moment) => {
    sky.advanceTo(moment, Infinity, null, period / 100);
    return sky.read("Planet").plaats;
  };
  const quarter = at(period / 4);
  assert.ok(Math.hypot(quarter.x, quarter.y - r) / r < 0.005);
  const end = at(period);
  assert.ok(Math.hypot(end.x - r, end.y) / r < 0.005, `ended ${Math.hypot(end.x - r, end.y) / r} of r away`);
});

test("a push is a Schrift the Veld takes, and the course runs on from it", () => {
  const sky = new SolarVeld(["Sun", "Earth"].map(body));
  sky.advanceTo(86400, Infinity);
  const before = sky.read("Earth");
  const other = sky.read("Sun");
  sky.push("Earth", { x: 0, y: 0, z: 5 });
  const after = sky.read("Earth");
  assert.deepEqual(after.plaats, before.plaats);
  assert.ok(Math.abs(after.koers.z - before.koers.z - 5) < 1e-12);
  assert.deepEqual(sky.read("Sun").koers, other.koers);
  sky.advanceTo(86400 + 600, Infinity);
  assert.ok(Math.abs(sky.read("Earth").plaats.z - before.plaats.z - 600 * after.koers.z) < 5);
});

test("two runs of one Solar Veld part, by the Vervorming of the looks a Zelf takes at itself", () => {
  const run = () => {
    const sky = new SolarVeld(["Sun", "Mercury"].map(body));
    sky.advanceTo(60 * 86400, Infinity, null, 86400);
    return sky.read("Mercury").plaats;
  };
  assert.notDeepEqual(run(), run());
});

test("a reduced body set and long moon run stay valid at fast-forward", () => {
  const names = ["Sun", "Mars", "Phobos", "Deimos"];
  const bodies = names.map(body);
  const sky = new SolarVeld(bodies);
  const opening = sky.read().relaties;
  const before = Object.fromEntries(["Phobos", "Deimos"].map((name) => [
    name,
    orbitalElements(opening, body(name), body("Mars"))
  ]));
  const samples = [];
  sky.advanceTo(30 * 86400, Infinity, (moment) => samples.push(moment));
  const after = sky.read().relaties;
  assert.ok(samples.length > 4000);
  for (const name of ["Phobos", "Deimos"]) {
    const elements = orbitalElements(after, body(name), body("Mars"));
    assert.equal(elements.bound, true);
    assert.ok(Math.abs(elements.semiMajor / before[name].semiMajor - 1) < 0.005);
  }
  assert.deepEqual(Object.keys(after).sort(), [...names].sort());
});

test("every body of a Veld pulls every other for as long as it lives, and a body set opens a Veld of its own", () => {
  const sky = new SolarVeld(["Sun", "Earth", "Moon"].map(body));
  sky.advanceTo(86400, Infinity);
  const pulls = sky.pulls(["Sun", "Earth", "Moon"]);
  for (const [name, others] of [["Sun", ["Earth", "Moon"]], ["Earth", ["Sun", "Moon"]], ["Moon", ["Sun", "Earth"]]]) {
    for (const other of others) assert.ok(pulls[name].reached.some((pull) => pull.other === other), `${other} reaches ${name}`);
  }
  assert.equal(typeof sky.setActive, "undefined");
  const without = new SolarVeld(["Sun", "Moon"].map(body));
  assert.equal(without.moment, 0);
  assert.equal(without.pulls(["Moon"]).Moon.reached.some((pull) => pull.other === "Earth"), false);
});
