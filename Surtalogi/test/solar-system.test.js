import test from "node:test";
import assert from "node:assert/strict";

import { BODIES } from "../../SolarSystem/solar-system-data.js";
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
