// Gravity as physics reads it: each body pulls every other by G·m/r², alike
// whatever the mass it pulls, towards where its course has carried it since
// that pull left it, a Vertraging r/c before.
//
// Gravity is every Relatie's Trek, read on a Medium's axes. The Veld runs
// each Lid's Trek as its own, which bends no way, and "a host that runs
// physics writes that reading into the courses it gives" (Mensen en
// Parasieten §XII.5). So this file holds the physics, and the Veld the bodies.

import { G, LIGHT } from "./solar-system-data.js";

// No pull is read over less than a micro-second of light, so none is endless.
const NEAREST = 1e-6 * LIGHT;

const size = ({ x, y, z }) => Math.sqrt(x * x + y * y + z * z);
const apart = (a, b) => size({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });

// Where a course stands at a moment: its Plaats carried on its koers.
function standsAt({ t, plaats, koers }, moment) {
  const elapsed = moment - t;
  return {
    x: plaats.x + koers.x * elapsed,
    y: plaats.y + koers.y * elapsed,
    z: plaats.z + koers.z * elapsed
  };
}

// The course a body kept at a moment gone by, oldest first.
function courseAt(courses, moment) {
  let low = 0;
  let high = courses.length - 1;
  if (moment >= courses[high].t) return courses[high];
  while (high - low > 1) {
    const middle = (low + high) >> 1;
    if (courses[middle].t <= moment) low = middle;
    else high = middle;
  }
  return courses[low];
}

// What one standing at `at` reads of a body at a moment: how late, found where
// the pace of light and the distance it crossed agree, and where the course
// that body kept as it left has carried it since.
export function readAcross(courses, at, moment) {
  let course = courses[courses.length - 1];
  let delay = apart(at, standsAt(course, moment)) / LIGHT;
  for (let k = 0; k < 6; k += 1) {
    const earlier = courseAt(courses, moment - delay);
    const next = apart(at, standsAt(earlier, moment - delay)) / LIGHT;
    const settled = earlier === course && Math.abs(next - delay) <= 1e-12 * Math.max(1, next);
    course = earlier;
    delay = next;
    if (settled) break;
  }
  return { delay, toward: standsAt(course, moment) };
}

// A koers bent over `elapsed` by a pull: what it bends is the course's
// Beweging, its Energie times how it moves over the square of light's pace.
// For each of its Energie that is γ·v, which grows by γ·pull·elapsed, and how
// it moves is read back from it, so it never reaches the pace of light.
export function bendBeweging(koers, pull, elapsed) {
  const gamma = 1 / Math.sqrt(1 - (size(koers) / LIGHT) ** 2);
  const u = {
    x: gamma * (koers.x + pull.x * elapsed),
    y: gamma * (koers.y + pull.y * elapsed),
    z: gamma * (koers.z + pull.z * elapsed)
  };
  const pace = size(u);
  // where the digits can no longer tell it from light's, it stays a step short
  const back = Math.min(1 / Math.sqrt(1 + (pace / LIGHT) ** 2), (LIGHT * (1 - 4 * Number.EPSILON)) / pace);
  return { x: u.x * back, y: u.y * back, z: u.z * back };
}

// Every pull that reaches a body, read together.
export function accelerationFrom(pull) {
  if (!pull) return null;
  const vector = { x: 0, y: 0, z: 0 };
  for (const { bend, toward } of pull.reached) {
    const r = apart(toward, pull.plaats);
    if (!(r > 0)) continue;
    vector.x += bend * (toward.x - pull.plaats.x) / r;
    vector.y += bend * (toward.y - pull.plaats.y) / r;
    vector.z += bend * (toward.z - pull.plaats.z) / r;
  }
  return { ...vector, magnitude: size(vector) };
}

// The bodies' courses, each kept as it ran for as long as light from it can
// still be on its way to another.
export class Gravity {
  #bodies = new Map();
  #farthest = 0;

  constructor(bodies, moment) {
    for (const { naam, mass, state: { x, y, z, vx, vy, vz } } of bodies) {
      const course = { t: moment, plaats: { x, y, z }, koers: { x: vx, y: vy, z: vz } };
      this.#bodies.set(naam, { mass, courses: [course] });
      this.#farthest = Math.max(this.#farthest, size(course.plaats));
    }
  }

  // What reaches a body of every other at a moment.
  read(naam, moment) {
    const plaats = standsAt(this.#bodies.get(naam).courses.at(-1), moment);
    const reached = [];
    for (const [other, { mass, courses }] of this.#bodies) {
      if (other === naam) continue;
      const { delay, toward } = readAcross(courses, plaats, moment);
      reached.push({ other, bend: G * mass / Math.max(apart(toward, plaats), NEAREST) ** 2, delay, toward });
    }
    return { plaats, reached };
  }

  // A body's koers bent at a moment by all that reaches it, over the time
  // given.
  bend(naam, moment, elapsed) {
    const { koers } = this.#bodies.get(naam).courses.at(-1);
    return this.write(naam, moment, bendBeweging(koers, accelerationFrom(this.read(naam, moment)), elapsed));
  }

  // The koers a body keeps from a moment on, where it stands then.
  write(naam, moment, koers) {
    const { courses } = this.#bodies.get(naam);
    const plaats = standsAt(courses.at(-1), moment);
    courses.push({ t: moment, plaats, koers });
    this.#farthest = Math.max(this.#farthest, size(plaats));
    const oldest = moment - 2 * this.#farthest / LIGHT;
    let gone = 0;
    while (gone + 2 < courses.length && courses[gone + 1].t <= oldest) gone += 1;
    if (gone > 64) courses.splice(0, gone);
    return koers;
  }
}
