import { BODIES, EPOCH_JD, G } from "./solar-system-data.js";
import {
  accelerationFrom,
  orbitalElements,
  relativeState,
  SolarVeld,
  inVeld
} from "./solar-system-veld.js";
import { PAST } from "./solar-system-past.js";

const AU_KM = 149597870.7;
const byName = new Map(BODIES.map((body) => [body.naam, body]));
const SPEEDS = [
  { label: "1 hour / s", seconds: 3600 },
  { label: "6 hours / s", seconds: 6 * 3600 },
  { label: "1 day / s", seconds: 86400 },
  { label: "3 days / s", seconds: 3 * 86400 },
  { label: "1 week / s", seconds: 7 * 86400 },
  { label: "1 month / s", seconds: 30.436875 * 86400 }
];
const MIN_SCALE = 2;          // pixels per au
const MAX_SCALE = 4e9;
const FLIGHT = 1.1;           // seconds
const TRAIL = 480;            // points kept per body
const TRAIL_PER_TURN = 360;   // points per turn about its parent: a trail holds 1⅓ turns
const STRETCH = 600;           // seconds of Veld the frame advances at a time
const FRAME_BUDGET = 12;      // milliseconds of Veld work per frame
const CARRIED_OVER = 1;       // seconds over which the pace the Veld carries is read

// ?embed=1: the sky alone, as a card on the homepage shows it: the inner
// planets, a week a second
const EMBEDDED = new URLSearchParams(location.search).get("embed") === "1";
if (EMBEDDED) document.body.classList.add("embed");

const canvas = document.getElementById("sky");
const context = canvas.getContext("2d");
const $ = (id) => document.getElementById(id);

const state = {
  playing: true,
  speed: 2,
  pushSize: 0.05,
  selected: "Sun",
  focus: null,
  flight: null,
  camera: { x: 0, y: 0, scale: 20 },
  target: { x: 0, y: 0, scale: 20 },
  show: { trails: true, orbits: true, vectors: true, labels: true, pulls: true },
  width: 0,
  height: 0,
  ratio: 1,
  carried: { sim: 0, real: 0, rate: 0 },
  behind: 0,
};

// --- The Veld and what it says ----------------------------------------------------

// The Veld opens with the Sun, the planets, Pluto and their major moons; the
// body manager can open one with any other set of bodies that have a mass.
const OPENING_SET = [
  "Sun", "Mercury", "Venus", "Earth", "Moon", "Mars", "Phobos", "Deimos",
  "Jupiter", "Io", "Europa", "Ganymede", "Callisto",
  "Saturn", "Mimas", "Enceladus", "Tethys", "Dione", "Rhea", "Titan", "Iapetus",
  "Uranus", "Miranda", "Ariel", "Umbriel", "Titania", "Oberon",
  "Neptune", "Triton", "Pluto", "Charon"
];
const availableBodies = () => BODIES.filter(inVeld);
let activeNames = new Set(availableBodies().filter((body) => OPENING_SET.includes(body.naam)).map((body) => body.naam));
const activeBodies = () => BODIES.filter((body) => activeNames.has(body.naam));
// The Sun's own planets, in the Veld or not: the top bar offers every one.
const solarPlanets = () => BODIES.filter((body) => body.parent === "Sun");

// A body as a sentence names it.
const named = (name) => (name === "Sun" ? "the Sun" : name);

// How finely a body's trail is sampled about the body JPL has it circle.
const ownTrail = new Map(BODIES.filter((body) => body.parent).map((body) => {
  const parent = byName.get(body.parent);
  const r = Math.hypot(body.state.x - parent.state.x, body.state.y - parent.state.y, body.state.z - parent.state.z);
  return [body.naam, Math.max(60, 2 * Math.PI * Math.sqrt(r ** 3 / (G * (body.mass + parent.mass))) / TRAIL_PER_TURN)];
}));

// The body a body circles now, read from the Veld as it stands: of the bodies
// heavier than it, the nearest it is bound to, their two-body energy below
// zero. So a moon circles its planet and a planet the Sun; a moon whose planet
// has gone circles the Sun, and a body slowed enough near Jupiter circles
// Jupiter. A Lezing, read once for each reading: it moves nothing.
let hosts = new Map();
let hostsRead = null;

function readHosts() {
  const next = new Map();
  const bodies = activeBodies();
  for (const body of bodies) {
    let best = null;
    let nearest = Infinity;
    for (const other of bodies) {
      if (!(other.mass > body.mass)) continue;
      const { d, v } = relativeState(reading, body.naam, other.naam);
      const r = Math.hypot(d.x, d.y, d.z);
      const energy = (v.x * v.x + v.y * v.y + v.z * v.z) / 2 - G * (body.mass + other.mass) / r;
      if (energy < 0 && r < nearest) {
        best = other.naam;
        nearest = r;
      }
    }
    next.set(body.naam, best);
  }
  return next;
}

function hostOf(body) {
  if (!body) return null;
  if (hostsRead !== reading) {
    const next = readHosts();
    const moved = [...next].filter(([name, host]) => hosts.has(name) && hosts.get(name) !== host).map(([name]) => name);
    const changed = moved.length > 0 || next.size !== hosts.size;
    hosts = next;
    hostsRead = reading;
    // a body that has come to circle another begins its trail anew about that
    // one, sampled at that one's pace
    for (const name of moved) {
      trails.set(name, { host: next.get(name), points: [] });
      lastSample.delete(name);
    }
    if (changed) measureTrails();
  }
  return hosts.get(body.naam) ?? null;
}

// What a push is read against: the body it circles, or, where it circles
// none, the heavier body that pulls it most, so it can be slowed into an
// orbit about that one. The heaviest body that circles none has none.
function pushReference(body) {
  const host = hostOf(body);
  if (host) return host;
  let best = null;
  let most = 0;
  for (const other of activeBodies()) {
    if (!(other.mass > body.mass)) continue;
    const r = relative(body.naam, other.naam).r;
    const pull = other.mass / (r * r);
    if (pull > most) {
      best = other.naam;
      most = pull;
    }
  }
  return best;
}

// What the wide view shows: the planets, and every moon whose planet is gone.
const moonsOf = (name) => activeBodies().filter((body) => body.parent === name && body.kind === "moon");

let sky = new SolarVeld(activeBodies());
let reading = sky.read().relaties;
// A trail is where its body went relative to the body it circles now, so it
// draws that orbit wherever that one has gone since; a body that circles none
// shows its own path through space. Each trail is { host, points }.
const trails = new Map();
const lastSample = new Map();

// Positions on screen are read from the Veld, in au, seen from above.
function at(name) {
  const p = reading[name].plaats;
  return { x: p.x / AU_KM, y: p.y / AU_KM };
}

function relative(name, to) {
  const { d, v } = relativeState(reading, name, to);
  return { d, v, r: Math.hypot(d.x, d.y, d.z), speed: Math.hypot(v.x, v.y, v.z) };
}

// Each trail is sampled often enough to show a turn as a course rather than
// as one chord across it: a turn about the body it circles now, as it stands,
// read again whenever the Veld opens anew; a body that circles none, daily.
let trailEvery = new Map();
function measureTrails() {
  trailEvery = new Map();
  for (const body of activeBodies()) {
    const host = hostOf(body);
    if (!host) {
      trailEvery.set(body.naam, 86400);
      continue;
    }
    const { d, v } = relativeState(reading, body.naam, host);
    const r = Math.hypot(d.x, d.y, d.z);
    const speed = Math.hypot(v.x, v.y, v.z);
    const mu = G * (body.mass + byName.get(host).mass);
    const semiMajor = 1 / (2 / r - speed * speed / mu);
    const reach = semiMajor > 0 ? semiMajor : r;
    let every = Math.max(60, 2 * Math.PI * Math.sqrt(reach ** 3 / mu) / TRAIL_PER_TURN);
    // a moon whose planet has gone keeps a trail fine enough to show the
    // moons drifting apart, not one point per twelfth of a solar turn
    if (body.kind === "moon" && host !== body.parent) every = Math.min(every, 16 * ownTrail.get(body.naam));
    trailEvery.set(body.naam, every);
  }
}
measureTrails();

// Samples each named body that is due, from `points`, a reading that holds
// it and the body it circles. A body whose host has changed begins anew.
function sampleFrom(points, names) {
  const now = sky.moment;
  for (const name of names) {
    const every = trailEvery.get(name);
    if (every === undefined || now - (lastSample.get(name) ?? -Infinity) < every) continue;
    const host = hostOf(byName.get(name));
    let trail = trails.get(name);
    if (!trail || trail.host !== host) {
      trail = { host, points: [] };
      trails.set(name, trail);
    }
    const p = points[name]?.plaats;
    const h = host ? points[host]?.plaats : { x: 0, y: 0 };
    if (!p || !h) continue;
    lastSample.set(name, now);
    trail.points.push({ x: (p.x - h.x) / AU_KM, y: (p.y - h.y) / AU_KM });
    if (trail.points.length > TRAIL) trail.points.shift();
  }
}

// Every body due is sampled at each frame, from the reading the frame took.
function sampleTrails() {
  sampleFrom(reading, activeNames);
}

// Between frames, at each stretch of the Veld's advance, the bodies on screen
// whose turns are quicker than a frame carries are sampled too, so a fast
// moon in view keeps its turn as a course; nothing off screen is read.
let watched = [];
function updateWatched() {
  watched = [];
  const span = SPEEDS[state.speed].seconds / 60;
  for (const body of activeBodies()) {
    if (!(trailEvery.get(body.naam) < span) || !visibleBody(body.naam)) continue;
    const s = worldToScreen(at(body.naam));
    if (s.x < -VIEW_MARGIN || s.y < -VIEW_MARGIN || s.x > state.width + VIEW_MARGIN || s.y > state.height + VIEW_MARGIN) continue;
    watched.push(body.naam);
  }
}

function sampleStretch() {
  const now = sky.moment;
  const due = watched.filter((name) => now - (lastSample.get(name) ?? -Infinity) >= trailEvery.get(name));
  if (due.length === 0) return;
  const need = new Set(due);
  for (const name of due) {
    const host = hostOf(byName.get(name));
    if (host) need.add(host);
  }
  sampleFrom(sky.readBodies([...need]), due);
}

// Two bodies meet where they overlap.
function checkMeetings() {
  const bodies = activeBodies().filter((body) => body.radius !== null);
  for (let i = 0; i < bodies.length; i += 1) {
    for (let j = i + 1; j < bodies.length; j += 1) {
      const a = bodies[i];
      const b = bodies[j];
      const r = relative(a.naam, b.naam).r;
      if (r < a.radius + b.radius) return [a.naam, b.naam];
    }
  }
  return null;
}

// A trail of a body on its JPL orbit about the body JPL has it circle opens
// with where JPL gives it over its last turn there; from then on, every point
// is the Veld's.
function pastOf(body) {
  const host = hostOf(body);
  return host && host === body.parent && PAST[body.naam]
    ? PAST[body.naam].map(([x, y]) => ({ x, y }))
    : [];
}

function openTrails() {
  trails.clear();
  lastSample.clear();
  for (const body of activeBodies()) trails.set(body.naam, { host: hostOf(body), points: pastOf(body) });
  sampleTrails();
}

function restart() {
  sky = new SolarVeld(activeBodies());
  reading = sky.read().relaties;
  measureTrails();
  openTrails();
  state.carried = { sim: 0, real: 0, rate: 0 };
  state.behind = 0;
  clockShown = "";
  $("toast").hidden = true;
  setPlaying(true);
  updatePanel(true);
}

// A Veld holds its bodies for as long as they live: none leaves it while it
// runs, since its Trek is never off. So where a body is taken out or brought
// in, a new Veld opens at this moment, every other body where it stands and
// moving as it moves: nothing else is moved, and what follows is the Veld's.
function reopen(standing, moment) {
  sky = SolarVeld.from(activeBodies(), standing, moment);
  reading = sky.read().relaties;
  measureTrails();
  for (const body of activeBodies()) {
    const trail = trails.get(body.naam);
    if (trail && trail.host !== hostOf(body)) {
      trails.set(body.naam, { host: hostOf(body), points: [] });
      lastSample.delete(body.naam);
    }
  }
  sampleTrails();
  $("toast").hidden = true;
}

function removeBody(name) {
  if (!activeNames.has(name)) return;
  if (activeNames.size === 1) {
    toast("Keep at least one body in the Veld.");
    return;
  }
  const standing = sky.read().relaties;
  const moment = sky.moment;
  activeNames.delete(name);
  trails.delete(name);
  lastSample.delete(name);
  const body = byName.get(name);
  const moons = BODIES.filter((moon) => moon.parent === name && activeNames.has(moon.naam))
    .sort((a, b) => b.mass - a.mass);
  const watched = state.selected === name || state.focus === name;
  reopen(standing, moment);
  if (watched && moons.length > 0) {
    // follow the heaviest of its moons, at the scale the view had, to watch
    // the moons go their own ways
    state.selected = moons[0].naam;
    state.focus = moons[0].naam;
    state.flight = null;
  } else {
    if (!activeNames.has(state.selected)) state.selected = hostOf(body) ?? activeBodies()[0].naam;
    if (state.focus && !activeNames.has(state.focus)) overview();
  }
  renderPicker();
  updatePanel(true);
  toast(moons.length > 0
    ? `${name} has left the Veld. Its ${moons.length === 1 ? "moon goes" : `${moons.length} moons go`} on from where ${moons.length === 1 ? "it stands" : "they stand"}, pulled by the rest.`
    : `${name} has left the Veld; the rest go on from where they stand.`);
}

// Where two bodies meet, the heavier takes in the lighter: the lighter leaves
// the Veld, and its momentum joins the heavier's course, so the two go on as
// one at the speed they shared; the heavier keeps the Massa it was measured
// at. Everything else goes on from where it stands, as at any body taken out.
function takeIn(a, b) {
  const [heavy, light] = byName.get(a).mass >= byName.get(b).mass ? [a, b] : [b, a];
  const standing = { ...sky.read().relaties };
  const moment = sky.moment;
  const m = byName.get(heavy).mass;
  const n = byName.get(light).mass;
  const h = standing[heavy].koers;
  const l = standing[light].koers;
  standing[heavy] = {
    ...standing[heavy],
    koers: { x: (m * h.x + n * l.x) / (m + n), y: (m * h.y + n * l.y) / (m + n), z: (m * h.z + n * l.z) / (m + n) }
  };
  activeNames.delete(light);
  trails.delete(light);
  lastSample.delete(light);
  reopen(standing, moment);
  if (state.selected === light) state.selected = heavy;
  if (state.focus === light) state.focus = heavy;
  renderPicker();
  updatePanel(true);
  toast(`${light} met ${named(heavy)} and was taken in by it; the rest go on.`);
}

// A body brought in enters on its JPL orbit about the body it circles,
// carried with where that one stands now; with no such body in the Veld, it
// enters where JPL gave it at the epoch.
function addBody(name) {
  const body = byName.get(name);
  if (!body || activeNames.has(name)) return;
  const standing = { ...sky.read().relaties };
  const moment = sky.moment;
  const host = body.parent && activeNames.has(body.parent) ? body.parent : null;
  const from = host ? byName.get(host).state : { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 };
  const there = host
    ? standing[host]
    : { plaats: { x: 0, y: 0, z: 0 }, koers: { x: 0, y: 0, z: 0 } };
  const entry = {
    plaats: {
      x: there.plaats.x + body.state.x - from.x,
      y: there.plaats.y + body.state.y - from.y,
      z: there.plaats.z + body.state.z - from.z
    },
    koers: {
      x: there.koers.x + body.state.vx - from.vx,
      y: there.koers.y + body.state.vy - from.vy,
      z: there.koers.z + body.state.vz - from.vz
    }
  };
  standing[name] = entry;
  activeNames.add(name);
  reopen(standing, moment);
  trails.set(name, { host: hostOf(body), points: pastOf(body) });
  lastSample.delete(name);
  sampleTrails();
  state.selected = name;
  renderPicker();
  updatePanel(true);
  toast(host
    ? `${name} enters the Veld on its JPL orbit about ${named(host)}.`
    : `${name} enters the Veld where JPL gave it at the epoch.`);
}

// A push is a Schrift on the body's course, relative to the one it circles,
// or to the heavier one that pulls it most.
function push(kind) {
  const body = byName.get(state.selected);
  const host = pushReference(body);
  if (!host) return;
  const rel = relative(body.naam, host);
  const along = rel.speed > 0 ? { x: rel.v.x / rel.speed, y: rel.v.y / rel.speed, z: rel.v.z / rel.speed } : { x: 0, y: 0, z: 0 };
  const out = { x: rel.d.x / rel.r, y: rel.d.y / rel.r, z: rel.d.z / rel.r };
  const size = rel.speed * state.pushSize;
  const direction = { slower: [along, -1], faster: [along, 1], inward: [out, -1], outward: [out, 1] }[kind];
  const [unit, sign] = direction;
  // the body is pushed with all that circles it, its moons and theirs, so a
  // planet's orbit changes and its moons go on circling it
  const delta = { x: unit.x * size * sign, y: unit.y * size * sign, z: unit.z * size * sign };
  const family = circling(body.naam);
  for (const name of [body.naam, ...family]) sky.push(name, delta);
  reading = sky.read().relaties;
  const company = family.length === 0 ? "" : family.length === 1 ? " with its moon" : ` with its ${family.length} moons`;
  toast(`${body.naam} pushed ${kind}${company} by ${formatNumber(size, 3)} km/s, about ${named(host)}.`);
}

// Every body that circles this one, and every body that circles those.
function circling(name) {
  const found = [];
  const queue = [name];
  while (queue.length > 0) {
    const at = queue.shift();
    for (const body of activeBodies()) {
      if (hostOf(body) === at && !found.includes(body.naam) && body.naam !== name) {
        found.push(body.naam);
        queue.push(body.naam);
      }
    }
  }
  return found;
}

let toastTimer = 0;
function toast(text, sticky = false) {
  const element = $("toast");
  element.textContent = text;
  element.hidden = false;
  clearTimeout(toastTimer);
  if (!sticky) toastTimer = setTimeout(() => { element.hidden = true; }, 5000);
}

// --- Camera ---------------------------------------------------------------------

function resize() {
  state.ratio = Math.min(window.devicePixelRatio || 1, 2);
  state.width = window.innerWidth;
  state.height = window.innerHeight;
  canvas.width = Math.round(state.width * state.ratio);
  canvas.height = Math.round(state.height * state.ratio);
}

function clampScale(scale) {
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale));
}

function viewSize() {
  return Math.max(120, Math.min(state.width, state.height - 150));
}

function fitScale(name) {
  const body = byName.get(name);
  const size = viewSize() / 2;
  if (body.kind === "star") return size / 1.75;
  const host = hostOf(body);
  if (host && moonsOf(name).length === 0 && (body.kind !== "moon" || host !== body.parent)) {
    const parent = byName.get(host);
    const elements = orbitalElements(reading, body, parent);
    const reach = Math.max(elements?.apoapsis ?? elements?.r ?? 1, elements?.r ?? 1) / AU_KM;
    return size * 0.82 / reach;
  }
  const moons = body.kind === "moon" && activeNames.has(body.parent)
    ? moonsOf(body.parent)
    : moonsOf(name);
  if (moons.length > 0) {
    const host = body.kind === "moon" ? body.parent : name;
    const reach = Math.max(...moons.map((moon) => relative(moon.naam, host).r)) / AU_KM;
    return size * 0.8 / reach;
  }
  return body.radius === null
    ? size * 0.8 / (relative(body.naam, body.parent).r / AU_KM || 1)
    : size * 0.8 / (body.radius * 40 / AU_KM);
}

function closeScale(name) {
  const body = byName.get(name);
  if (!(body.radius > 0)) return clampScale(fitScale(name));
  return clampScale(viewSize() * 0.34 / (body.radius / AU_KM));
}

function overviewScale() {
  return viewSize() / 2 / 52;
}

function worldToScreen(p) {
  const c = state.camera;
  return {
    x: state.width / 2 + (p.x - c.x) * c.scale,
    y: state.height / 2 - (p.y - c.y) * c.scale
  };
}

function screenToWorld(x, y) {
  const c = state.camera;
  return {
    x: c.x + (x - state.width / 2) / c.scale,
    y: c.y - (y - state.height / 2) / c.scale
  };
}

// A flight lands where it is going in a fixed time, at any frame rate: it
// pulls back far enough on the way to keep both ends in view, comes in, and
// from there the camera follows its body.
function startFlight(toScale, toPoint = null) {
  const c = state.camera;
  const end = toPoint ?? at(state.focus);
  const distance = Math.hypot(end.x - c.x, end.y - c.y);
  const from = Math.log(c.scale);
  const to = Math.log(toScale);
  const fits = distance > 0 ? Math.log(0.8 * viewSize() / distance) : Infinity;
  state.flight = {
    x: c.x, y: c.y, from, to,
    dip: Math.max(0, (from + to) / 2 - fits),
    point: toPoint,
    start: performance.now()
  };
  state.target.scale = toScale;
}

// The camera follows a body, or none. A body with moons is followed itself,
// framing its moons; a moon, at the body it circles, with that one's other
// moons; a body without moons, at the body it circles, framing its orbit; a
// body that circles none, close.
function focusOn(name, { zoom = true } = {}) {
  const body = byName.get(name);
  if (!activeNames.has(name)) return;
  const host = hostOf(body);
  const hasMoons = moonsOf(name).length > 0;
  state.selected = name;
  state.focus = hasMoons || !host ? name : host;
  const scale = !host && !hasMoons ? closeScale(name) : fitScale(name);
  startFlight(zoom ? clampScale(scale) : state.target.scale, at(state.focus));
  renderPicker();
  updatePanel(true);
}

function focusBody(name = state.selected) {
  if (!activeNames.has(name)) return;
  state.selected = name;
  state.focus = name;
  startFlight(closeScale(name), at(name));
  renderPicker();
  updatePanel(true);
}

function overview() {
  state.focus = null;
  startFlight(clampScale(overviewScale()), { x: 0, y: 0 });
  renderPicker();
}

function zoomBy(factor, anchor = null) {
  if (state.flight) {
    state.target.scale = state.camera.scale;
    state.flight = null;
  }
  const after = clampScale(state.target.scale * factor);
  if (anchor && !state.focus) {
    const world = screenToWorld(anchor.x, anchor.y);
    state.target.x = world.x - (anchor.x - state.width / 2) / after;
    state.target.y = world.y + (anchor.y - state.height / 2) / after;
    state.camera.x = state.target.x;
    state.camera.y = state.target.y;
    state.camera.scale = after;
  }
  state.target.scale = after;
}

function stepCamera(seconds, now) {
  const c = state.camera;
  const t = state.target;
  const flight = state.flight;
  if (flight) {
    const u = Math.min(1, (now - flight.start) / (FLIGHT * 1000));
    const s = u * u * (3 - 2 * u);
    const end = flight.point ?? at(state.focus);
    c.x = flight.x + (end.x - flight.x) * s;
    c.y = flight.y + (end.y - flight.y) * s;
    c.scale = Math.exp(flight.from + (flight.to - flight.from) * s - flight.dip * 4 * s * (1 - s));
    if (u >= 1) {
      state.flight = null;
      t.x = end.x;
      t.y = end.y;
    }
    return;
  }
  const ease = 1 - Math.exp(-seconds * 8);
  c.scale = Math.exp(Math.log(c.scale) + (Math.log(t.scale) - Math.log(c.scale)) * ease);
  if (state.focus) {
    if (activeNames.has(state.focus)) {
      const p = at(state.focus);
      c.x = t.x = p.x;
      c.y = t.y = p.y;
    }
  } else {
    c.x += (t.x - c.x) * ease;
    c.y += (t.y - c.y) * ease;
  }
}

// --- Drawing --------------------------------------------------------------------

function bodyPixels(body) {
  const real = body.radius === null ? 0 : body.radius / AU_KM * state.camera.scale;
  const least = body.kind === "star" ? 6 : body.kind === "moon" ? 1.8 : 3.2;
  return Math.max(real, least);
}

// Every body is drawn; a moon appears where it stands apart from the planet
// it circles on screen, at whatever scale and whatever is followed.
function visibleBody(name) {
  const body = byName.get(name);
  if (body.kind !== "moon" || name === state.selected) return true;
  const host = hostOf(body);
  if (host !== body.parent) return true;
  return relative(name, host).r / AU_KM * state.camera.scale >= 8;
}

// Only what the screen shows is stroked. Each segment is clipped to the view
// first, so a trail millions of pixels round at a close view costs no more
// than the screen it crosses.
const VIEW_MARGIN = 40;

function clipSegment(a, b) {
  const x0 = -VIEW_MARGIN;
  const y0 = -VIEW_MARGIN;
  const x1 = state.width + VIEW_MARGIN;
  const y1 = state.height + VIEW_MARGIN;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  let enter = 0;
  let leave = 1;
  for (const [p, q] of [[-dx, a.x - x0], [dx, x1 - a.x], [-dy, a.y - y0], [dy, y1 - a.y]]) {
    if (p === 0) {
      if (q < 0) return null;
      continue;
    }
    const r = q / p;
    if (p < 0) {
      if (r > leave) return null;
      if (r > enter) enter = r;
    } else {
      if (r < enter) return null;
      if (r < leave) leave = r;
    }
  }
  return {
    from: { x: a.x + dx * enter, y: a.y + dy * enter },
    to: { x: a.x + dx * leave, y: a.y + dy * leave },
    whole: enter === 0 && leave === 1
  };
}

// Adds a run of screen points to the current path, clipped to the view.
function tracePolyline(points) {
  let open = false;
  for (let index = 1; index < points.length; index += 1) {
    const segment = clipSegment(points[index - 1], points[index]);
    if (!segment) {
      open = false;
      continue;
    }
    if (!open || segment.from.x !== points[index - 1].x || segment.from.y !== points[index - 1].y) {
      context.moveTo(segment.from.x, segment.from.y);
    }
    context.lineTo(segment.to.x, segment.to.y);
    open = segment.whole || (segment.to.x === points[index].x && segment.to.y === points[index].y);
  }
}

function drawTrails() {
  for (const body of activeBodies()) {
    if (!visibleBody(body.naam)) continue;
    const trail = trails.get(body.naam);
    if (!trail || trail.points.length === 0 || (trail.host && !activeNames.has(trail.host))) continue;
    const origin = trail.host ? at(trail.host) : { x: 0, y: 0 };
    const run = trail.points.map((point) => worldToScreen({ x: origin.x + point.x, y: origin.y + point.y }));
    run.push(worldToScreen(at(body.naam)));
    const chosen = body.naam === state.selected || body.naam === state.focus;
    context.beginPath();
    tracePolyline(run);
    context.strokeStyle = chosen ? "rgba(212, 175, 55, .55)" : "rgba(255, 255, 255, .16)";
    context.lineWidth = chosen ? 1.1 : 0.8;
    context.stroke();
  }
}

// Where a body is heading, were the body it circles the only one to pull it:
// the path its course and that one's hold make now, a closed orbit where it is
// bound and an open one where it is not. A Lezing drawn as a guide: it moves
// nothing, and a push or a body taken out reshapes it at once, so what a
// change will do shows long before the Veld has carried it there.
function projected(name) {
  const body = byName.get(name);
  const host = hostOf(body);
  if (!host) return null;
  const { d, v } = relativeState(reading, name, host);
  const mu = G * (body.mass + byName.get(host).mass);
  const r = Math.hypot(d.x, d.y, d.z);
  const v2 = v.x * v.x + v.y * v.y + v.z * v.z;
  const h = { x: d.y * v.z - d.z * v.y, y: d.z * v.x - d.x * v.z, z: d.x * v.y - d.y * v.x };
  const hn = Math.hypot(h.x, h.y, h.z);
  if (!(r > 0) || !(hn > 0)) return null;
  const rv = d.x * v.x + d.y * v.y + d.z * v.z;
  const k = v2 - mu / r;
  const ev = { x: (k * d.x - rv * v.x) / mu, y: (k * d.y - rv * v.y) / mu, z: (k * d.z - rv * v.z) / mu };
  const e = Math.hypot(ev.x, ev.y, ev.z);
  const p = e > 1e-9 ? { x: ev.x / e, y: ev.y / e, z: ev.z / e } : { x: d.x / r, y: d.y / r, z: d.z / r };
  const q = {
    x: (h.y * p.z - h.z * p.y) / hn,
    y: (h.z * p.x - h.x * p.z) / hn,
    z: (h.x * p.y - h.y * p.x) / hn
  };
  // r = semilatus / (1 + e·cos ν): every turn of a closed orbit; of an open
  // one, the way in and the way out, short of where it runs off for good
  const semilatus = hn * hn / mu;
  const reach = e < 1 ? Math.PI : 0.97 * Math.acos(-1 / e);
  return { host, e, p, q, semilatus, reach };
}

const ORBIT_STEPS = 160;

function drawOrbits() {
  const scale = state.camera.scale;
  for (const body of activeBodies()) {
    if (!visibleBody(body.naam)) continue;
    const orbit = projected(body.naam);
    if (!orbit || orbit.semilatus / AU_KM * scale < 4) continue;
    const origin = at(orbit.host);
    const points = [];
    for (let step = 0; step <= ORBIT_STEPS; step += 1) {
      const nu = -orbit.reach + 2 * orbit.reach * step / ORBIT_STEPS;
      const r = orbit.semilatus / (1 + orbit.e * Math.cos(nu)) / AU_KM;
      const c = Math.cos(nu) * r;
      const s = Math.sin(nu) * r;
      points.push(worldToScreen({
        x: origin.x + c * orbit.p.x + s * orbit.q.x,
        y: origin.y + c * orbit.p.y + s * orbit.q.y
      }));
    }
    const chosen = body.naam === state.selected;
    context.beginPath();
    tracePolyline(points);
    context.setLineDash(orbit.e < 1 ? [2, 5] : [6, 4]);
    context.strokeStyle = chosen ? "rgba(241, 210, 124, .62)" : "rgba(255, 255, 255, .13)";
    context.lineWidth = chosen ? 1.2 : 0.65;
    context.stroke();
    context.setLineDash([]);
  }
}

// The selected body's strongest pulls, read from the Veld: towards where it
// reads each other, a Vertraging late, thicker the larger the share.
function drawPulls() {
  const pulls = sky.pulls([state.selected])[state.selected];
  if (!pulls) return;
  const total = pulls.reached.reduce((sum, each) => sum + each.bend, 0);
  if (!(total > 0)) return;
  const origin = worldToScreen(at(state.selected));
  const strongest = [...pulls.reached].sort((a, b) => b.bend - a.bend).slice(0, 6);
  for (const each of strongest) {
    if (!visibleBody(each.other)) continue;
    const share = each.bend / total;
    if (share < 1e-4) continue;
    const target = worldToScreen({ x: each.toward.x / AU_KM, y: each.toward.y / AU_KM });
    const margin = Math.max(state.width, state.height) * 0.25;
    if (target.x < -margin || target.y < -margin || target.x > state.width + margin || target.y > state.height + margin) {
      continue;
    }
    context.beginPath();
    tracePolyline([origin, target]);
    context.strokeStyle = `rgba(212, 175, 55, ${0.12 + 0.55 * Math.sqrt(share)})`;
    context.lineWidth = 0.6 + 2.2 * Math.sqrt(share);
    context.stroke();
  }
}

function drawBodies() {
  if (activeNames.has("Sun")) {
    const sun = worldToScreen(at("Sun"));
    const sunRadius = bodyPixels(byName.get("Sun"));
    const glow = context.createRadialGradient(sun.x, sun.y, sunRadius * 0.6, sun.x, sun.y, sunRadius * 4);
    glow.addColorStop(0, "rgba(241, 210, 124, .35)");
    glow.addColorStop(1, "rgba(241, 210, 124, 0)");
    context.fillStyle = glow;
    context.beginPath();
    context.arc(sun.x, sun.y, sunRadius * 4, 0, Math.PI * 2);
    context.fill();
  }
  for (const body of activeBodies()) {
    if (!visibleBody(body.naam)) continue;
    const s = worldToScreen(at(body.naam));
    const radius = bodyPixels(body);
    if (s.x + radius < -50 || s.y + radius < -50 || s.x - radius > state.width + 50 || s.y - radius > state.height + 50) continue;
    context.beginPath();
    context.arc(s.x, s.y, radius, 0, Math.PI * 2);
    context.fillStyle = body.colour;
    context.fill();
    if (body.naam === state.selected) {
      context.beginPath();
      context.arc(s.x, s.y, radius + 4, 0, Math.PI * 2);
      context.strokeStyle = "rgba(212, 175, 55, .8)";
      context.lineWidth = 1;
      context.stroke();
    }
  }
}

function arrow(from, vector, length, colour, label) {
  const projected = Math.hypot(vector.x, vector.y);
  if (!(projected > 0)) return;
  const x = from.x + vector.x / projected * length;
  const y = from.y - vector.y / projected * length;
  const angle = Math.atan2(y - from.y, x - from.x);
  context.beginPath();
  context.moveTo(from.x, from.y);
  context.lineTo(x, y);
  context.moveTo(x, y);
  context.lineTo(x - Math.cos(angle - Math.PI / 6) * 7, y - Math.sin(angle - Math.PI / 6) * 7);
  context.moveTo(x, y);
  context.lineTo(x - Math.cos(angle + Math.PI / 6) * 7, y - Math.sin(angle + Math.PI / 6) * 7);
  context.strokeStyle = colour;
  context.lineWidth = 1.35;
  context.stroke();
  context.font = `italic 12px ${getComputedStyle(document.body).fontFamily}`;
  context.fillStyle = colour;
  context.fillText(label, x + 6, y - 4);
}

function drawVectors() {
  const body = byName.get(state.selected);
  if (!activeNames.has(state.selected)) return;
  const own = reading[state.selected];
  const pulls = sky.pulls([state.selected])[state.selected];
  const acceleration = accelerationFrom(pulls);
  const origin = worldToScreen(at(state.selected));
  const velocityLength = Math.min(86, Math.max(34, 28 + Math.log10(1 + Math.hypot(own.koers.x, own.koers.y, own.koers.z)) * 22));
  arrow(origin, own.koers, velocityLength, "rgba(255, 255, 255, .82)", "v");
  if (acceleration) {
    const accelerationLength = Math.min(80, Math.max(32, 30 + Math.log10(1 + acceleration.magnitude * 1e6) * 10));
    arrow(origin, acceleration, accelerationLength, "rgba(241, 210, 124, .86)", "a");
  }
  if (body.naam === "Sun") {
    context.beginPath();
    context.arc(origin.x, origin.y, 2.2, 0, Math.PI * 2);
    context.fillStyle = "rgba(241, 210, 124, .8)";
    context.fill();
  }
}

// Where each name stands on the canvas, so a click on it selects its body.
let labelBoxes = [];

function drawLabels() {
  const taken = [];
  labelBoxes = taken;
  context.font = `12px ${getComputedStyle(document.body).fontFamily}`;
  context.textBaseline = "middle";
  const rank = (body) => ["star", "planet", "dwarf planet", "moon"].indexOf(body.kind);
  const order = activeBodies().sort((a, b) =>
    (b.naam === state.selected) - (a.naam === state.selected) || rank(a) - rank(b)
  );
  for (const body of order) {
    if (!visibleBody(body.naam)) continue;
    const s = worldToScreen(at(body.naam));
    const x = s.x + bodyPixels(body) + 6;
    const width = context.measureText(body.naam).width;
    const box = { x, y: s.y - 8, w: width, h: 16 };
    if (box.x > state.width || box.y > state.height || box.x + box.w < 0 || box.y + box.h < 0) continue;
    if (taken.some((t) => box.x < t.x + t.w + 4 && t.x < box.x + box.w + 4 && box.y < t.y + t.h && t.y < box.y + box.h)) continue;
    box.naam = body.naam;
    taken.push(box);
    context.fillStyle = body.naam === state.selected
      ? "#f1d27c"
      : body.kind === "moon" ? "rgba(255, 255, 255, .5)" : "rgba(255, 255, 255, .72)";
    context.fillText(body.naam, x, s.y);
  }
}

function niceLength(au) {
  const km = au * AU_KM;
  const useAu = km >= 0.2 * AU_KM;
  const value = useAu ? au : km;
  const power = 10 ** Math.floor(Math.log10(value));
  const step = [1, 2, 5, 10].find((m) => m * power >= value) * power;
  return { value: step, unit: useAu ? "au" : "km", au: useAu ? step : step / AU_KM };
}

function drawScale() {
  const length = niceLength(110 / state.camera.scale);
  const element = $("scale");
  element.style.width = `${Math.round(length.au * state.camera.scale)}px`;
  const shown = length.value >= 1000 ? length.value.toLocaleString("en") : String(length.value);
  element.textContent = `${shown} ${length.unit}`;
}

function draw() {
  context.setTransform(state.ratio, 0, 0, state.ratio, 0, 0);
  context.fillStyle = "#000";
  context.fillRect(0, 0, state.width, state.height);
  if (state.show.orbits) drawOrbits();
  if (state.show.trails) drawTrails();
  if (state.show.pulls) drawPulls();
  drawBodies();
  if (state.show.vectors) drawVectors();
  if (state.show.labels) drawLabels();
  drawScale();
}

// --- Panel ------------------------------------------------------------------------

function superscript(number) {
  const map = { "-": "⁻", 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" };
  return String(number).split("").map((c) => map[c]).join("");
}

function formatNumber(value, digits = 3) {
  if (!Number.isFinite(value)) return "–";
  if (Math.abs(value) >= 1e6 || (Math.abs(value) < 1e-3 && value !== 0)) {
    const [mantissa, exponent] = value.toExponential(digits - 1).split("e");
    return `${mantissa} × 10${superscript(Number(exponent))}`;
  }
  return value.toLocaleString("en", { maximumSignificantDigits: digits + 1 });
}

function formatVector(vector, digits = 3) {
  return ["x", "y", "z"].map((axis) => formatNumber(vector[axis], digits)).join(" · ");
}

function formatSeconds(seconds) {
  if (seconds < 120) return `${formatNumber(seconds, 3)} s`;
  if (seconds < 7200) return `${formatNumber(seconds / 60, 3)} min`;
  if (seconds < 172800) return `${formatNumber(seconds / 3600, 3)} h`;
  if (seconds < 2 * 365.25 * 86400) return `${formatNumber(seconds / 86400, 3)} days`;
  return `${formatNumber(seconds / (365.25 * 86400), 4)} years`;
}

function setFacts(element, rows) {
  element.replaceChildren(...rows.flatMap(([term, value]) => {
    const dt = document.createElement("dt");
    dt.textContent = term;
    const dd = document.createElement("dd");
    dd.textContent = value;
    return [dt, dd];
  }));
}

let lastPanel = 0;
function updatePanel(force = false) {
  const now = performance.now();
  if (!force && now - lastPanel < 250) return;
  lastPanel = now;
  const body = byName.get(state.selected);
  $("body-name").textContent = body.naam;
  const moons = moonsOf(body.naam).length;
  const circling = hostOf(body);
  const circlingNow = circling && circling !== body.parent ? ` · now circling ${named(circling)}` : "";
  $("body-kind").textContent = body.kind === "star"
    ? `The star at the centre${circlingNow}`
    : body.kind === "moon"
      ? activeNames.has(body.parent)
        ? `Moon of ${body.parent}${circlingNow}`
        : `Moon of ${body.parent}, which has left the Veld${circlingNow}`
      : `${body.kind === "planet" ? "Planet" : "Dwarf planet"} · ${moons || "no"} moon${moons === 1 ? "" : "s"} in the Veld${circlingNow}`;
  const own = reading[body.naam];
  const pulls = sky.pulls([body.naam])[body.naam];
  const acceleration = accelerationFrom(pulls);
  const rows = [
    ["Radius", body.radius === null ? "unknown" : `${formatNumber(body.radius, 4)} km`],
    ["Mass", `${formatNumber(body.mass, 4)} kg`],
    ["Horizons", String(body.horizonsId)],
    ["Speed · barycentric", `${formatNumber(Math.hypot(own.koers.x, own.koers.y, own.koers.z), 4)} km/s`],
    ["Velocity · ICRF xyz", `${formatVector(own.koers, 3)} km/s`],
    ["Gravity acceleration", `${formatNumber(acceleration?.magnitude ?? 0, 4)} km/s²`],
    ["Acceleration · xyz", `${formatVector(acceleration ?? { x: 0, y: 0, z: 0 }, 3)} km/s²`]
  ];
  const host = hostOf(body);
  if (host) {
    const parent = byName.get(host);
    const elements = orbitalElements(reading, body, parent);
    rows.push([`From ${host}`, elements.r > 0.05 * AU_KM ? `${(elements.r / AU_KM).toFixed(4)} au` : `${formatNumber(elements.r, 5)} km`]);
    rows.push([`Speed about ${host}`, `${formatNumber(elements.speed, 4)} km/s`]);
    if (elements.bound) {
      rows.push(["Osculating eccentricity", elements.eccentricity.toFixed(4)]);
      const apsides = elements.r > 0.05 * AU_KM
        ? `${formatNumber(elements.periapsis / AU_KM, 4)} · ${formatNumber(elements.apoapsis / AU_KM, 4)} au`
        : `${formatNumber(elements.periapsis, 5)} · ${formatNumber(elements.apoapsis, 5)} km`;
      rows.push(["Osculating q · Q", apsides]);
      rows.push(["Orbit period", formatSeconds(elements.period)]);
    } else {
      rows.push(["Orbit", `unbound · e ${elements.eccentricity.toFixed(4)}`]);
    }
  } else if (activeBodies().some((other) => other.mass > body.mass)) {
    rows.push(["Circles", body.parent && !activeNames.has(body.parent)
      ? `nothing: ${named(body.parent)} has left the Veld, and no heavier body holds it`
      : "nothing: no heavier body holds it"]);
  }
  setFacts($("body-facts"), rows);

  const strongest = [...pulls.reached].sort((a, b) => b.bend - a.bend);
  const total = strongest.reduce((sum, each) => sum + each.bend, 0);
  const evenwicht = own.spectra.Evenwicht;
  const veldRows = [["Massa", `${formatNumber(own.massa, 4)} kg`]];
  for (const each of strongest.slice(0, 3)) {
    const share = total > 0 ? each.bend / total : 0;
    veldRows.push([`Trek of ${each.other}`, `${(share * 100).toFixed(share > 0.1 ? 1 : 3)}%, ${formatSeconds(each.delay)} late`]);
  }
  veldRows.push(["Course bent", `every ${formatSeconds(sky.bentEvery(body.naam))}`]);
  veldRows.push(["Tijd", `${formatNumber(own.tijd, 4)} per s`]);
  veldRows.push(["Zelf", `${evenwicht.zelfPole === 1 ? "across" : "short"}, Trouw ${evenwicht.trouw.toFixed(3)}`]);
  veldRows.push(["Traagheid", `I⁰ ${formatNumber(own.traagheid, 3)} · Zelf Echo rate ${formatNumber(evenwicht.zelfEchoRate, 4)}`]);
  const trajectory = evenwicht.trajectory;
  veldRows.push(["Trajectory", `${trajectory.state} ${trajectory.symbol} · gap ${formatNumber(trajectory.gap, 4)} · Helling ${formatNumber(trajectory.helling, 4)} · θλ ${formatNumber(trajectory.thetaLambda, 3)}`]);
  setFacts($("veld-read"), veldRows);
  const reference = pushReference(body);
  $("push").hidden = !reference;
  if (reference) $("push-about").textContent = `about ${named(reference)}`;
  $("remove-body").disabled = activeNames.size === 1;
  $("remove-body").title = `Take ${body.naam} out of the Veld (Delete); the rest go on from where they stand`;
}

// --- Controls ---------------------------------------------------------------------

// The top bar offers every body: those in the Veld to follow, those out of
// it, marked with a plus, to bring in.
function renderPicker() {
  const make = (name, small = false) => {
    const button = document.createElement("button");
    button.type = "button";
    const inside = activeNames.has(name);
    button.textContent = inside ? name : `+ ${name}`;
    button.setAttribute("aria-pressed", String(inside && name === state.selected));
    if (small) button.classList.add("small");
    if (!inside) {
      button.classList.add("absent");
      button.title = `Bring ${name} into the Veld`;
    }
    button.addEventListener("click", () => (inside ? focusOn(name) : addBody(name)));
    return button;
  };
  $("planets").replaceChildren(make("Sun"), ...solarPlanets().map((body) => make(body.naam)));
  const selected = byName.get(state.selected);
  const host = selected.kind === "moon" ? selected.parent : state.selected;
  const choices = BODIES
    .filter((moon) => moon.kind === "moon" && moon.parent === host)
    .sort((a, b) => a.naam.localeCompare(b.naam));
  if (choices.length <= 12) {
    $("moons").replaceChildren(...choices.map((moon) => make(moon.naam, true)));
  } else {
    const select = document.createElement("select");
    select.className = "moon-select";
    select.setAttribute("aria-label", `${choices.length} moons of ${host}`);
    const prompt = document.createElement("option");
    prompt.value = "";
    prompt.textContent = `${choices.length} moons · choose one`;
    select.append(prompt);
    for (const moon of choices) {
      const option = document.createElement("option");
      option.value = moon.naam;
      option.textContent = activeNames.has(moon.naam) ? moon.naam : `+ ${moon.naam} · bring in`;
      option.selected = moon.naam === state.selected;
      select.append(option);
    }
    select.addEventListener("change", () => {
      if (!select.value) return;
      if (activeNames.has(select.value)) focusOn(select.value);
      else addBody(select.value);
    });
    $("moons").replaceChildren(select);
  }
  $("body-count").textContent = `${activeNames.size} of ${BODIES.length} in the Veld`;
}

// The speed asked for always shows; where this device cannot carry it, a note
// beside it says what it does carry, read over the last second, and asking
// for more is closed, since it would not run any faster.
let clockShown = "";
function updateClock() {
  const date = new Date((EPOCH_JD - 2440587.5) * 86_400_000 + sky.moment * 1000);
  const wanted = SPEEDS[state.speed].seconds;
  const iso = date.toISOString();
  const dateText = wanted <= 86400 ? `${iso.slice(0, 10)} ${iso.slice(11, 16)}` : iso.slice(0, 10);
  const lagging = state.playing && state.behind > 0.5 && state.carried.rate > 0 && state.carried.rate < 0.9 * wanted;
  const reachedText = lagging ? `the Veld carries ${formatSeconds(state.carried.rate)} / s here` : "";
  const key = `${dateText}|${state.speed}|${reachedText}`;
  if (key === clockShown) return;
  clockShown = key;
  $("date").textContent = dateText;
  const speed = $("speed");
  speed.textContent = SPEEDS[state.speed].label;
  speed.classList.toggle("lagging", lagging);
  const reached = $("reached");
  reached.textContent = reachedText;
  reached.hidden = !lagging;
  $("faster").disabled = lagging || state.speed === SPEEDS.length - 1;
  $("faster").title = lagging ? "This device runs no faster" : "Faster (])";
  $("slower").disabled = state.speed === 0;
}

function setPlaying(playing) {
  state.playing = playing;
  const button = $("play");
  button.textContent = playing ? "❚❚" : "▶";
  button.setAttribute("aria-label", playing ? "Pause" : "Play");
}

function setSpeed(index) {
  state.speed = Math.max(0, Math.min(SPEEDS.length - 1, index));
  state.carried = { sim: 0, real: 0, rate: 0 };
  state.behind = 0;
}

function wireControls() {
  $("play").addEventListener("click", () => setPlaying(!state.playing));
  $("slower").addEventListener("click", () => setSpeed(state.speed - 1));
  $("faster").addEventListener("click", () => setSpeed(state.speed + 1));
  $("restart").addEventListener("click", restart);
  $("zoom-in").addEventListener("click", () => zoomBy(2));
  $("zoom-out").addEventListener("click", () => zoomBy(0.5));
  $("overview").addEventListener("click", overview);
  $("focus-body").addEventListener("click", () => focusBody());
  $("remove-body").addEventListener("click", () => removeBody(state.selected));
  for (const key of ["trails", "orbits", "vectors", "labels", "pulls"]) {
    $(`show-${key}`).addEventListener("change", (event) => { state.show[key] = event.target.checked; });
  }
  for (const button of document.querySelectorAll("[data-push]")) {
    button.addEventListener("click", () => push(button.dataset.push));
  }
  for (const button of document.querySelectorAll("[data-size]")) {
    button.addEventListener("click", () => {
      state.pushSize = Number(button.dataset.size);
      for (const other of document.querySelectorAll("[data-size]")) {
        other.setAttribute("aria-pressed", String(other === button));
      }
    });
  }
  $("panel-toggle").addEventListener("click", () => {
    const collapsed = $("panel").classList.toggle("collapsed");
    $("panel-toggle").setAttribute("aria-expanded", String(!collapsed));
  });

  window.addEventListener("keydown", (event) => {
    if (event.target instanceof HTMLInputElement) return;
    if (event.key === " ") { event.preventDefault(); setPlaying(!state.playing); }
    else if (event.key === "+" || event.key === "=") zoomBy(1.6);
    else if (event.key === "-" || event.key === "_") zoomBy(1 / 1.6);
    else if (event.key === "Escape") overview();
    else if (event.key === "Delete" || event.key === "Backspace") removeBody(state.selected);
    else if (event.key === "]" && !$("faster").disabled) setSpeed(state.speed + 1);
    else if (event.key === "[") setSpeed(state.speed - 1);
  });

  canvas.addEventListener("wheel", (event) => {
    event.preventDefault();
    const factor = Math.exp(-event.deltaY * (event.deltaMode === 1 ? 0.05 : 0.0015));
    zoomBy(factor, { x: event.clientX, y: event.clientY });
  }, { passive: false });

  const pointers = new Map();
  let drag = null;
  let pinch = null;
  canvas.addEventListener("pointerdown", (event) => {
    canvas.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.size === 1) {
      drag = { x: event.clientX, y: event.clientY, moved: 0 };
    } else if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinch = { distance: Math.hypot(a.x - b.x, a.y - b.y), scale: state.target.scale };
      drag = null;
    }
  });
  canvas.addEventListener("pointermove", (event) => {
    if (!pointers.has(event.pointerId)) {
      // a hand over a body or its name may pick it
      if (event.pointerType === "mouse") canvas.classList.toggle("over-body", !!bodyAt(event.clientX, event.clientY));
      return;
    }
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pinch && pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const distance = Math.hypot(a.x - b.x, a.y - b.y);
      zoomBy(pinch.scale * distance / pinch.distance / state.target.scale, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
    } else if (drag) {
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      drag.moved += Math.hypot(dx, dy);
      drag.x = event.clientX;
      drag.y = event.clientY;
      if (drag.moved > 4) {
        canvas.classList.add("dragging");
        state.focus = null;
        if (state.flight) {
          state.flight = null;
          state.target.scale = state.camera.scale;
        }
        state.camera.x -= dx / state.camera.scale;
        state.camera.y += dy / state.camera.scale;
        state.target.x = state.camera.x;
        state.target.y = state.camera.y;
      }
    }
  });
  const release = (event) => {
    if (!pointers.has(event.pointerId)) return;
    pointers.delete(event.pointerId);
    canvas.classList.remove("dragging");
    if (drag && drag.moved <= 4 && pointers.size === 0) pick(event.clientX, event.clientY);
    if (pointers.size < 2) pinch = null;
    if (pointers.size === 0) drag = null;
  };
  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointercancel", release);
  canvas.addEventListener("dblclick", (event) => {
    const body = bodyAt(event.clientX, event.clientY);
    if (body) focusBody(body);
    else zoomBy(2.5, { x: event.clientX, y: event.clientY });
  });
}

// The body under a point: its name where the point is on its label, else
// the nearest body within reach.
function bodyAt(x, y) {
  const r = canvas.getBoundingClientRect();
  const cx = x - r.left;
  const cy = y - r.top;
  if (state.show.labels) {
    const label = labelBoxes.find((b) => cx >= b.x - 4 && cx <= b.x + b.w + 4 && cy >= b.y - 3 && cy <= b.y + b.h + 3);
    if (label) return label.naam;
  }
  let best = null;
  let bestDistance = Infinity;
  for (const body of activeBodies()) {
    if (!visibleBody(body.naam)) continue;
    const s = worldToScreen(at(body.naam));
    const distance = Math.hypot(s.x - cx, s.y - cy) - bodyPixels(body);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = body;
    }
  }
  return best && bestDistance <= 14 ? best.naam : null;
}

function pick(x, y) {
  const name = bodyAt(x, y);
  if (name) focusOn(name, { zoom: false });
}

// --- Loop -------------------------------------------------------------------------

let last = performance.now();
function frame(now) {
  const seconds = Math.min(0.1, Math.max(0, (now - last) / 1000));
  last = now;
  if (state.playing && seconds > 0) {
    const before = sky.moment;
    updateWatched();
    const reached = sky.advanceTo(
      before + SPEEDS[state.speed].seconds * seconds,
      FRAME_BUDGET,
      sampleStretch,
      STRETCH
    );
    // how long it has kept falling short, and what it carried over the last second
    state.behind = sky.caughtUp ? 0 : state.behind + seconds;
    const carried = state.carried;
    carried.sim += reached - before;
    carried.real += seconds;
    if (carried.real >= CARRIED_OVER) {
      carried.rate = carried.sim / carried.real;
      carried.sim = 0;
      carried.real = 0;
    }
    reading = sky.read().relaties;
    sampleTrails();
    for (let met = checkMeetings(); met; met = checkMeetings()) takeIn(...met);
  }
  stepCamera(seconds, now);
  draw();
  updatePanel();
  updateClock();
  requestAnimationFrame(frame);
}

openTrails();
resize();
window.addEventListener("resize", resize);
if (window.matchMedia("(max-width: 720px)").matches) {
  $("panel").classList.add("collapsed");
  $("panel-toggle").setAttribute("aria-expanded", "false");
}
state.camera.scale = state.target.scale = clampScale(EMBEDDED ? viewSize() / 2 / 1.7 : overviewScale());
wireControls();
setSpeed(EMBEDDED ? 4 : state.speed);
renderPicker();
updatePanel(true);
updateClock();
requestAnimationFrame(frame);

// For tests and for the curious: the page's state, read only by convention.
window.SolarSystemPage = {
  state,
  sky: () => sky,
  focusOn,
  focusBody,
  overview,
  activeBodies: () => activeBodies(),
  removeBody,
  addBody,
  zoomBy,
  setPlaying,
  push: (name, kind) => { focusOn(name, { zoom: false }); push(kind); },
  setSpeed,
  labels: () => labelBoxes.map((box) => ({ ...box })),
  trails: () => trails,
  orbit: (name) => projected(name),
  host: (name) => hostOf(byName.get(name))
};
