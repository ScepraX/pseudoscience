import { BODIES, EPOCH_JD, G } from "./solar-system-data.js";
import {
  accelerationFrom,
  orbitalElements,
  relativeState,
  SolarVeld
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
const LOCAL_TRAJECTORY_STRETCH = 240;
const WIDE_TRAJECTORY_STRETCH = 600;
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
  cameraMode: "overview",
  flight: null,
  camera: { x: 0, y: 0, scale: 20 },
  target: { x: 0, y: 0, scale: 20 },
  show: { trails: true, guides: true, vectors: true, labels: true, pulls: true },
  width: 0,
  height: 0,
  ratio: 1,
  carried: { sim: 0, real: 0, rate: 0 },
  behind: 0,
  met: null
};

// --- The Veld and what it says ----------------------------------------------------

let activeNames = new Set(BODIES.map((body) => body.naam));
const activeBodies = () => BODIES.filter((body) => activeNames.has(body.naam));
const primaries = () => activeBodies().filter((body) => body.parent === "Sun");
const moonsOf = (name) => activeBodies().filter((body) => body.parent === name && body.kind === "moon");

let sky = new SolarVeld(BODIES);
let reading = sky.read().relaties;
const trails = new Map();
const localTrails = new Map();
const lastSample = new Map();
const lastLocalSample = new Map();
const apsisReferences = new Map();

// Positions on screen are read from the Veld, in au, seen from above.
function at(name) {
  const p = reading[name].plaats;
  return { x: p.x / AU_KM, y: p.y / AU_KM };
}

function relative(name, to) {
  const { d, v } = relativeState(reading, name, to);
  return { d, v, r: Math.hypot(d.x, d.y, d.z), speed: Math.hypot(v.x, v.y, v.z) };
}

// Live trails are barycentric Plaatsen, sampled often enough to show each
// turn as a course rather than as one chord across it. The older one-turn
// curves from JPL are separate orbit guides.
const trailEvery = new Map(BODIES.filter((body) => body.parent).map((body) => {
  const parent = byName.get(body.parent);
  const r = Math.hypot(body.state.x - parent.state.x, body.state.y - parent.state.y, body.state.z - parent.state.z);
  const turn = 2 * Math.PI * Math.sqrt(r ** 3 / (G * (body.mass + parent.mass)));
  return [body.naam, Math.max(60, turn / TRAIL_PER_TURN)];
}));

function sampledBodies() {
  const selected = byName.get(state.selected);
  if (state.cameraMode === "body") return [];
  if (state.cameraMode === "local" && selected?.parent) {
    return [byName.get(selected.parent), ...moonsOf(selected.parent)].filter(Boolean);
  }
  return primaries();
}

function sampleTrails(names = sampledBodies().map((body) => body.naam)) {
  const now = sky.moment;
  const points = sky.readBodies(names.filter((name) => activeNames.has(name)));
  const selected = byName.get(state.selected);
  const localParent = state.cameraMode === "local" ? selected?.parent : null;
  const parentPoint = localParent ? points[localParent] : null;
  for (const [name, point] of Object.entries(points)) {
    const body = byName.get(name);
    if (!body?.parent) continue;
    const every = trailEvery.get(body.naam);
    if (now - (lastSample.get(body.naam) ?? -Infinity) >= every) {
      lastSample.set(body.naam, now);
      const trail = trails.get(body.naam) ?? [];
      trail.push({ x: point.plaats.x / AU_KM, y: point.plaats.y / AU_KM, t: now });
      if (trail.length > TRAIL) trail.shift();
      trails.set(body.naam, trail);
    }
    if (localParent && body.parent === localParent && parentPoint) {
      if (now - (lastLocalSample.get(body.naam) ?? -Infinity) >= every) {
        lastLocalSample.set(body.naam, now);
        const local = localTrails.get(body.naam) ?? [];
        local.push({
          x: (point.plaats.x - parentPoint.plaats.x) / AU_KM,
          y: (point.plaats.y - parentPoint.plaats.y) / AU_KM,
          t: now
        });
        if (local.length > TRAIL) local.shift();
        localTrails.set(body.naam, local);
      }
    }
  }
}

// Two bodies meet where they overlap. The Veld has no Relatie for a meeting
// of bodies, so the page stops there and says so.
function checkMeetings() {
  const bodies = activeBodies();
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

// The live trail opens at the current JPL state. The one-turn PAST curves
// remain parent-relative guides, and are never presented as an inertial
// trajectory the live Veld has carried.
function openTrails() {
  trails.clear();
  localTrails.clear();
  lastSample.clear();
  lastLocalSample.clear();
  const points = sky.readBodies(activeBodies().map((body) => body.naam));
  for (const [name, point] of Object.entries(points)) {
    if (!byName.get(name).parent) continue;
    trails.set(name, [{ x: point.plaats.x / AU_KM, y: point.plaats.y / AU_KM, t: sky.moment }]);
    lastSample.set(name, sky.moment);
  }
}

function openApsisReference(name) {
  const body = byName.get(name);
  if (!body?.parent || !reading[body.parent]) {
    apsisReferences.delete(name);
    return;
  }
  const elements = orbitalElements(reading, body, byName.get(body.parent));
  if (elements) apsisReferences.set(name, elements);
  else apsisReferences.delete(name);
}

function openApsisReferences() {
  apsisReferences.clear();
  for (const body of BODIES) openApsisReference(body.naam);
}

function restart() {
  sky = new SolarVeld(BODIES);
  for (const body of BODIES) {
    if (!activeNames.has(body.naam)) sky.setActive(body.naam, false);
  }
  reading = sky.read().relaties;
  openTrails();
  openApsisReferences();
  state.met = null;
  state.carried = { sim: 0, real: 0, rate: 0 };
  state.behind = 0;
  clockShown = "";
  $("toast").hidden = true;
  setPlaying(true);
  updatePanel(true);
}

function openBodySet(names) {
  const next = new Set(names);
  if (next.size === 0) {
    toast("Keep at least one body in the Veld.");
    return false;
  }
  const before = new Set(activeNames);
  const changed = [];
  for (const body of BODIES) {
    const active = next.has(body.naam);
    if (active === before.has(body.naam)) continue;
    sky.setActive(body.naam, active);
    changed.push({ name: body.naam, active });
  }
  activeNames = new Set(BODIES.filter((body) => next.has(body.naam)).map((body) => body.naam));
  reading = sky.read().relaties;
  const current = sky.moment;
  for (const change of changed) {
    trails.delete(change.name);
    localTrails.delete(change.name);
    lastSample.delete(change.name);
    lastLocalSample.delete(change.name);
    if (change.active && byName.get(change.name).parent) {
      const point = reading[change.name];
      trails.set(change.name, [{ x: point.plaats.x / AU_KM, y: point.plaats.y / AU_KM, t: current }]);
      lastSample.set(change.name, current);
      openApsisReference(change.name);
      for (const child of BODIES) {
        if (child.parent === change.name && activeNames.has(child.naam)) openApsisReference(child.naam);
      }
    }
  }
  if (!activeNames.has(state.selected)) {
    state.selected = activeNames.has("Sun") ? "Sun" : activeBodies()[0].naam;
  }
  if (state.focus && !activeNames.has(state.focus)) {
    state.focus = null;
    state.cameraMode = "overview";
    startFlight(clampScale(overviewScale()), { x: 0, y: 0 });
  }
  renderPicker();
  renderBodyManager();
  updatePanel(true);
  if (changed.length === 0) {
    toast("The running body set is unchanged.");
    return true;
  }
  const removed = changed.filter((change) => !change.active).length;
  const added = changed.length - removed;
  toast(`${removed ? `${removed} removed` : ""}${removed && added ? " · " : ""}${added ? `${added} restored` : ""} in the running Veld; the moment did not reset.`);
  return true;
}

// A push is a Schrift on the body's course, relative to the one it circles.
function push(kind) {
  const body = byName.get(state.selected);
  if (!body.parent) return;
  const rel = relative(body.naam, body.parent);
  const along = rel.speed > 0 ? { x: rel.v.x / rel.speed, y: rel.v.y / rel.speed, z: rel.v.z / rel.speed } : { x: 0, y: 0, z: 0 };
  const out = { x: rel.d.x / rel.r, y: rel.d.y / rel.r, z: rel.d.z / rel.r };
  const size = rel.speed * state.pushSize;
  const direction = { slower: [along, -1], faster: [along, 1], inward: [out, -1], outward: [out, 1] }[kind];
  const [unit, sign] = direction;
  sky.push(body.naam, { x: unit.x * size * sign, y: unit.y * size * sign, z: unit.z * size * sign });
  reading = sky.read().relaties;
  openApsisReference(body.naam);
  toast(`${body.naam} pushed ${kind === "slower" || kind === "faster" ? kind : kind} by ${formatNumber(size, 3)} km/s.`);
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
  if (body.kind !== "moon" && body.parent && activeNames.has(body.parent)) {
    const parent = byName.get(body.parent);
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
  return size * 0.8 / (body.radius * 40 / AU_KM);
}

function closeScale(name) {
  const body = byName.get(name);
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

function focusOn(name, { zoom = true } = {}) {
  const body = byName.get(name);
  if (!activeNames.has(name)) return;
  const parentActive = body.parent && activeNames.has(body.parent);
  state.cameraMode = !parentActive
    ? "body"
    : body.kind === "moon"
      ? "local"
      : "orbit";
  state.selected = name;
  state.focus = state.cameraMode === "body" ? body.naam : body.parent ?? body.naam;
  localTrails.clear();
  lastLocalSample.clear();
  if (state.cameraMode === "local") sampleTrails();
  const scale = state.cameraMode === "body" ? closeScale(name) : fitScale(name);
  startFlight(zoom ? clampScale(scale) : state.target.scale, at(state.focus));
  renderPicker();
  updatePanel(true);
}

function focusBody(name = state.selected) {
  if (!activeNames.has(name)) return;
  state.cameraMode = "body";
  state.selected = name;
  state.focus = name;
  localTrails.clear();
  lastLocalSample.clear();
  startFlight(closeScale(name), at(name));
  renderPicker();
  updatePanel(true);
}

function overview() {
  state.focus = null;
  state.cameraMode = "overview";
  localTrails.clear();
  lastLocalSample.clear();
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
  const real = body.radius / AU_KM * state.camera.scale;
  const least = body.kind === "star" ? 6 : body.kind === "moon" ? 1.8 : 3.2;
  return Math.max(real, least);
}

function moonVisible(moon) {
  if (moon.naam === state.selected) return true;
  if (state.cameraMode === "body") return false;
  if (state.cameraMode !== "local") return false;
  if (state.focus && moon.parent !== state.focus) return false;
  const r = relative(moon.naam, moon.parent).r / AU_KM * state.camera.scale;
  return r >= 9;
}

function visibleBody(name) {
  const body = byName.get(name);
  return body.kind !== "moon" || moonVisible(body);
}

function drawOrbitGuides() {
  if (state.cameraMode === "body") return;
  for (const body of activeBodies()) {
    if (!body.parent || !PAST[body.naam] || !activeNames.has(body.parent)) continue;
    if (state.cameraMode === "local") {
      if (body.kind !== "moon" || body.parent !== state.focus) continue;
    } else if (body.kind === "moon") {
      continue;
    }
    const points = PAST[body.naam];
    const origin = at(body.parent);
    const chosen = body.naam === state.selected;
    context.beginPath();
    for (let index = 0; index < points.length; index += 1) {
      const s = worldToScreen({ x: origin.x + points[index][0], y: origin.y + points[index][1] });
      if (index === 0) context.moveTo(s.x, s.y);
      else context.lineTo(s.x, s.y);
    }
    context.setLineDash([body.naam === "Pluto" ? 6 : 2, 5]);
    context.strokeStyle = chosen
      ? "rgba(241, 210, 124, .62)"
      : body.naam === "Pluto"
        ? "rgba(212, 175, 55, .32)"
        : "rgba(255, 255, 255, .12)";
    context.lineWidth = chosen ? 1.2 : body.naam === "Pluto" ? 0.95 : 0.65;
    context.stroke();
    context.setLineDash([]);
  }
}

function drawTrails() {
  if (state.cameraMode === "body") return;
  for (const body of activeBodies()) {
    if (!body.parent || !visibleBody(body.naam)) continue;
    if (state.cameraMode === "local" && body.parent !== state.focus) continue;
    const local = body.kind === "moon" && state.cameraMode === "local" && body.parent === state.focus;
    const trail = local ? localTrails.get(body.naam) : trails.get(body.naam);
    if (!trail || trail.length < 2) continue;
    const chosen = body.naam === state.selected || body.naam === state.focus;
    const gap = Math.max(60, trailEvery.get(body.naam) * 5);
    const origin = local ? at(body.parent) : null;
    context.beginPath();
    let connected = false;
    for (let k = 0; k < trail.length; k += 1) {
      if (k > 0 && trail[k].t - trail[k - 1].t > gap) connected = false;
      const point = local
        ? { x: origin.x + trail[k].x, y: origin.y + trail[k].y }
        : trail[k];
      const s = worldToScreen(point);
      if (!connected) {
        context.moveTo(s.x, s.y);
        connected = true;
      } else {
        context.lineTo(s.x, s.y);
      }
    }
    const s = worldToScreen(at(body.naam));
    if (sky.moment - trail[trail.length - 1].t > gap) context.moveTo(s.x, s.y);
    else context.lineTo(s.x, s.y);
    context.strokeStyle = chosen ? "rgba(212, 175, 55, .55)" : "rgba(255, 255, 255, .16)";
    context.lineWidth = chosen ? 1.1 : 0.8;
    context.stroke();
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
    context.moveTo(origin.x, origin.y);
    context.lineTo(target.x, target.y);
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

function drawBodyApsides(body, name = false) {
  if (!body?.parent || !activeNames.has(body.parent)) return;
  const elements = apsisReferences.get(body.naam);
  if (!elements?.bound || elements.apoapsis === null || !(elements.eccentricity > 0.0005)) return;
  const parent = worldToScreen(at(body.parent));
  const e = elements.eccentricity;
  const ux = elements.eccentricityVector.x / e;
  const uy = elements.eccentricityVector.y / e;
  const from = {
    x: parent.x + ux * elements.periapsis / AU_KM * state.camera.scale,
    y: parent.y - uy * elements.periapsis / AU_KM * state.camera.scale
  };
  const to = {
    x: parent.x - ux * elements.apoapsis / AU_KM * state.camera.scale,
    y: parent.y + uy * elements.apoapsis / AU_KM * state.camera.scale
  };
  context.beginPath();
  context.moveTo(from.x, from.y);
  context.lineTo(to.x, to.y);
  context.setLineDash([3, 5]);
  context.strokeStyle = "rgba(212, 175, 55, .42)";
  context.lineWidth = 0.9;
  context.stroke();
  context.setLineDash([]);
  context.font = `11px ${getComputedStyle(document.body).fontFamily}`;
  context.fillStyle = "rgba(241, 210, 124, .76)";
  const labelApsis = (value) => elements.r > 0.05 * AU_KM
    ? `${(value / AU_KM).toFixed(2)} au`
    : `${formatNumber(value, 4)} km`;
  for (const [point, text] of [
    [from, `${name ? `${body.naam} ` : ""}q₀ ${labelApsis(elements.periapsis)}`],
    [to, `${name ? `${body.naam} ` : ""}Q₀ ${labelApsis(elements.apoapsis)}`]
  ]) {
    context.beginPath();
    context.arc(point.x, point.y, 2.2, 0, Math.PI * 2);
    context.fill();
    context.fillText(text, point.x + 6, point.y - 5);
  }
}

function drawApsides() {
  if (state.cameraMode === "body") return;
  drawBodyApsides(byName.get(state.selected));
  if (state.cameraMode === "overview" && state.selected !== "Pluto" && activeNames.has("Pluto")) {
    drawBodyApsides(byName.get("Pluto"), true);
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
  if (state.show.guides) drawOrbitGuides();
  if (state.show.trails) drawTrails();
  if (state.show.pulls) drawPulls();
  if (state.show.guides) drawApsides();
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
  $("body-kind").textContent = body.kind === "star"
    ? "The star at the centre"
    : body.kind === "moon"
      ? activeNames.has(body.parent)
        ? `Moon of ${body.parent}`
        : `Moon · ${body.parent} is outside this Veld`
      : `${body.kind === "planet" ? "Planet" : "Dwarf planet"} · ${moons || "no"} moon${moons === 1 ? "" : "s"} in the Veld`;
  const own = reading[body.naam];
  const pulls = sky.pulls([body.naam])[body.naam];
  const acceleration = accelerationFrom(pulls);
  const rows = [
    ["Radius", `${formatNumber(body.radius, 4)} km`],
    ["Mass", `${formatNumber(body.mass, 4)} kg`],
    ["Speed · barycentric", `${formatNumber(Math.hypot(own.koers.x, own.koers.y, own.koers.z), 4)} km/s`],
    ["Velocity · ICRF xyz", `${formatVector(own.koers, 3)} km/s`],
    ["Gravity acceleration", `${formatNumber(acceleration?.magnitude ?? 0, 4)} km/s²`],
    ["Acceleration · xyz", `${formatVector(acceleration ?? { x: 0, y: 0, z: 0 }, 3)} km/s²`]
  ];
  if (body.parent && activeNames.has(body.parent)) {
    const parent = byName.get(body.parent);
    const elements = orbitalElements(reading, body, parent);
    rows.push([`From ${body.parent}`, elements.r > 0.05 * AU_KM ? `${(elements.r / AU_KM).toFixed(4)} au` : `${formatNumber(elements.r, 5)} km`]);
    rows.push([`Speed about ${body.parent}`, `${formatNumber(elements.speed, 4)} km/s`]);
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
  } else if (body.parent) {
    rows.push([body.kind === "moon" ? "Parent course" : "Solar primary", `${body.parent} is outside this Veld`]);
  }
  setFacts($("body-facts"), rows);

  const strongest = [...pulls.reached].sort((a, b) => b.bend - a.bend);
  const total = strongest.reduce((sum, each) => sum + each.bend, 0);
  const evenwicht = own.spectra.Evenwicht;
  const veldRows = [["Massa", `${formatNumber(pulls.massa, 4)} kg`]];
  for (const each of strongest.slice(0, 3)) {
    const share = total > 0 ? each.bend / total : 0;
    veldRows.push([`Trek of ${each.other}`, `${(share * 100).toFixed(share > 0.1 ? 1 : 3)}%, ${formatSeconds(each.delay)} late`]);
  }
  veldRows.push(["Looks", `every ${formatSeconds(sky.lookInterval(body.naam, own))}`]);
  veldRows.push(["Tijd", `${formatNumber(own.tijd, 4)} per s`]);
  veldRows.push(["Zelf", `${evenwicht.zelfPole === 1 ? "across" : "short"}, Trouw ${evenwicht.trouw.toFixed(3)}`]);
  setFacts($("veld-read"), veldRows);
  $("push").hidden = !body.parent || !activeNames.has(body.parent);
}

// --- Controls ---------------------------------------------------------------------

function renderPicker() {
  const make = (name, small = false) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = name;
    button.setAttribute("aria-pressed", String(name === state.selected));
    if (small) button.classList.add("small");
    button.addEventListener("click", () => focusOn(name));
    return button;
  };
  const sun = activeNames.has("Sun") ? [make("Sun")] : [];
  $("planets").replaceChildren(...sun, ...primaries().map((body) => make(body.naam)));
  const selected = byName.get(state.selected);
  const host = selected.kind === "moon" ? selected.parent : state.selected;
  const offered = new Set(moonsOf(host).map((moon) => moon.naam));
  for (const moon of activeBodies()) {
    if (moon.kind === "moon" && !activeNames.has(moon.parent)) offered.add(moon.naam);
  }
  $("moons").replaceChildren(...BODIES
    .filter((moon) => offered.has(moon.naam))
    .map((moon) => make(moon.naam, true)));
  $("body-count").textContent = `${activeNames.size} bodies`;
}

function renderBodyManager() {
  const host = $("body-options");
  host.replaceChildren();
  for (const primary of [byName.get("Sun"), ...BODIES.filter((body) => body.parent === "Sun")]) {
    const group = document.createElement("fieldset");
    const legend = document.createElement("legend");
    const primaryLabel = document.createElement("label");
    const primaryInput = document.createElement("input");
    primaryInput.type = "checkbox";
    primaryInput.value = primary.naam;
    primaryInput.dataset.primary = primary.naam;
    primaryInput.checked = activeNames.has(primary.naam);
    primaryLabel.append(primaryInput, document.createTextNode(` ${primary.naam}`));
    legend.append(primaryLabel);
    group.append(legend);
    const moons = BODIES.filter((body) => body.kind === "moon" && body.parent === primary.naam);
    for (const moon of moons) {
      const label = document.createElement("label");
      const input = document.createElement("input");
      input.type = "checkbox";
      input.value = moon.naam;
      input.dataset.moon = moon.naam;
      input.checked = activeNames.has(moon.naam);
      label.append(input, document.createTextNode(` ${moon.naam}`));
      group.append(label);
    }
    host.append(group);
  }
}

function selectedBodyNames() {
  return [...$("body-options").querySelectorAll("input:checked")].map((input) => input.value);
}

// The pace asked for always shows; where this device cannot carry it, a note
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
  $("faster").title = lagging ? "This device carries no faster pace" : "Faster (])";
  $("slower").disabled = state.speed === 0;
}

function setPlaying(playing) {
  if (playing && state.met) return;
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
  $("body-manager-open").addEventListener("click", () => {
    renderBodyManager();
    $("body-manager").showModal();
  });
  $("body-manager-apply").addEventListener("click", () => {
    if (openBodySet(selectedBodyNames())) $("body-manager").close();
  });
  for (const key of ["trails", "guides", "vectors", "labels", "pulls"]) {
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
    const stretch = state.cameraMode === "local" ? LOCAL_TRAJECTORY_STRETCH : WIDE_TRAJECTORY_STRETCH;
    const reached = sky.advanceTo(
      before + SPEEDS[state.speed].seconds * seconds,
      FRAME_BUDGET,
      () => sampleTrails(),
      stretch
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
    const met = checkMeetings();
    if (met) {
      state.met = met;
      setPlaying(false);
      state.playing = false;
      toast(`${met[0]} and ${met[1]} met. The Veld holds no Relatie for two bodies that meet, so the page stops here. Restart to begin again from JPL.`, true);
    }
  }
  stepCamera(seconds, now);
  draw();
  updatePanel();
  updateClock();
  requestAnimationFrame(frame);
}

openTrails();
openApsisReferences();
resize();
window.addEventListener("resize", resize);
if (window.matchMedia("(max-width: 720px)").matches) {
  $("panel").classList.add("collapsed");
  $("panel-toggle").setAttribute("aria-expanded", "false");
}
state.camera.scale = state.target.scale = clampScale(EMBEDDED ? viewSize() / 2 / 1.7 : overviewScale());
wireControls();
setSpeed(EMBEDDED ? 4 : state.speed);
renderBodyManager();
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
  openBodySet,
  zoomBy,
  setPlaying,
  push: (name, kind) => { focusOn(name, { zoom: false }); push(kind); },
  setSpeed,
  labels: () => labelBoxes.map((box) => ({ ...box })),
  apsis: (name) => apsisReferences.has(name) ? { ...apsisReferences.get(name) } : null,
  trails: () => trails,
  localTrails: () => localTrails
};
