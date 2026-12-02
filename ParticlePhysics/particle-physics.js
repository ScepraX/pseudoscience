import {
  DEFAULTS,
  PAIR_THRESHOLD_MEGA_EV,
  QuantumField
} from "./quantum-veld.js";

const GOLD = "212,175,55";
const GOLDB = "241,210,124";
const WHITE = "255,255,255";
const SERIF = '"Iowan Old Style", "Palatino Linotype", Palatino, Georgia, "Times New Roman", serif';
const opening = new URLSearchParams(location.search);
const embedded = opening.get("embed") === "1";
const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

document.body.classList.toggle("embed", embedded);

const $ = (id) => document.getElementById(id);
const canvas = $("particle-detector");
const ctx = canvas.getContext("2d");
const controls = {
  play: $("play"),
  replay: $("replay"),
  newField: $("new-field"),
  pace: $("pace"),
  seed: $("seed"),
  pending: $("pending"),
  reduced: $("reduced"),
  write: $("p-write"),
  clear: $("p-clear"),
  pair: $("pair-production"),
  arm: $("arm-detector")
};
const sliders = {
  supply: $("s-supply"),
  pairs: $("s-pairs"),
  reach: $("s-reach"),
  noise: $("s-noise")
};
const state = {
  running: !reduced,
  speed: Number(opening.get("speed")) || 1,
  seed: 0,
  selection: null,
  hover: null,
  show: {
    tracks: true,
    interactions: true,
    signals: true,
    events: true,
    labels: true
  }
};

let field = null;
let cssW = 0;
let cssH = 0;
let dpr = 1;
let fieldNumber = Number(opening.get("field")) || 0;
let tracks = new Map();
let effects = [];
let motes = [];
let signals = [];
let eventLog = [];
let panelAt = 0;
let paceMean = 1;
let paceText = "";
let supplyTimer = 0;
let logDirty = false;
let last = performance.now();
let haltedShown = false;
let labelBoxes = [];

function rgba(color, alpha) {
  return `rgba(${color},${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
}

function clamp(value, low, high) {
  return Math.max(low, Math.min(high, value));
}

function fmt(value, digits = 2) {
  if (value === null || value === undefined) return "—";
  if (!Number.isFinite(Number(value))) return "—";
  const number = Number(value);
  return (number < 0 ? "−" : "") + Math.abs(number).toFixed(digits);
}

function row(table, name, value, className = "") {
  const tr = document.createElement("tr");
  if (className) tr.className = className;
  const th = document.createElement("th");
  const td = document.createElement("td");
  th.textContent = name;
  td.textContent = value;
  tr.append(th, td);
  table.appendChild(tr);
}

function setRows(id, rows) {
  const table = $(id);
  table.replaceChildren();
  rows.forEach(([name, value, className]) => row(table, name, value, className || ""));
}

function resize() {
  const width = Math.max(240, canvas.clientWidth);
  const height = Math.max(240, canvas.clientHeight);
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  const pixelWidth = Math.round(width * dpr);
  const pixelHeight = Math.round(height * dpr);
  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
  }
  if (field && (width !== cssW || height !== cssH)) field.setSize(width, height);
  cssW = width;
  cssH = height;
}

function parameters() {
  return {
    supply: Number(sliders.supply.value),
    pairs: Number(sliders.pairs.value),
    reach: Number(sliders.reach.value),
    noise: Number(sliders.noise.value)
  };
}

function openField(replay = false) {
  if (!field) state.seed = fieldNumber || 1;
  else if (!replay) state.seed = fieldNumber ? fieldNumber : state.seed + 1;
  fieldNumber = 0;
  resize();
  field = new QuantumField({
    seed: state.seed,
    width: cssW,
    height: cssH,
    params: parameters()
  });
  tracks = new Map();
  effects = [];
  motes = [];
  signals = [];
  eventLog = [];
  state.selection = null;
  state.hover = null;
  logDirty = true;
  haltedShown = false;
  controls.seed.textContent = `opening ${state.seed}`;
  controls.pending.textContent = "";

  const warm = Math.min(Number(opening.get("warm")) || (reduced && !embedded ? 18 : embedded ? 8 : 10), 600);
  for (let index = 0; index < warm * 10; index += 1) {
    field.advance(0.1);
    if (index % 10 === 9) field.settle();
  }
  field.settle();
  field.events = [];
  captureTracks();
  addLog(`Opening ${state.seed}: ${field.live()} drawn quantum systems and ${field.duos.length} Duos close every scattering at 1.`);
  renderLog();
  updatePanel(true);
}

function addLog(text) {
  eventLog.unshift({ text, t: field?.t ?? 0 });
  if (eventLog.length > 12) eventLog.length = 12;
  logDirty = true;
}

function renderLog() {
  if (!logDirty) return;
  logDirty = false;
  const list = $("event-log");
  list.replaceChildren();
  eventLog.forEach((entry) => {
    const item = document.createElement("li");
    const time = document.createElement("time");
    time.textContent = `${Math.floor(entry.t)} s · `;
    item.append(time, document.createTextNode(entry.text));
    list.appendChild(item);
  });
}

function pointOf(owner) {
  if (!owner) return { x: cssW / 2, y: cssH / 2 };
  if (owner.kind === "duo" && owner.a && owner.b) {
    return { x: (owner.a.x + owner.b.x) / 2, y: (owner.a.y + owner.b.y) / 2 };
  }
  return { x: owner.x, y: owner.y };
}

function emitMotes(point, kind, color, seed) {
  const count = kind === "start" ? 24 : kind === "measurement" ? 18 : 9;
  const inward = kind === "measurement";
  for (let index = 0; index < count; index += 1) {
    const angle = index / count * Math.PI * 2 + seed * 1.618;
    const speed = 28 + ((seed * 9 + index * 13) % 46);
    const radius = inward ? 34 + (index % 4) * 7 : 3;
    motes.push({
      x: point.x + Math.cos(angle) * radius,
      y: point.y + Math.sin(angle) * radius,
      px: point.x + Math.cos(angle) * radius,
      py: point.y + Math.sin(angle) * radius,
      vx: Math.cos(angle) * speed * (inward ? -1 : 1),
      vy: Math.sin(angle) * speed * (inward ? -1 : 1),
      color,
      size: kind === "start" ? 1.8 : 1.2,
      life: kind === "start" ? 2.1 : 1.35,
      max: kind === "start" ? 2.1 : 1.35
    });
  }
  if (motes.length > 480) motes.splice(0, motes.length - 480);
}

function makeEffect(owner, kind, label, color = GOLD) {
  const point = pointOf(owner);
  emitMotes(point, kind, color, owner?.id ?? effects.length);
  const life = kind === "start" ? 1.8 : 1.25;
  effects.push({ ...point, kind, label, color, life, max: life, phase: ((owner?.id ?? 1) * 1.618) % 1 });
  if (effects.length > 72) effects.shift();
}

function makeSignal(from, to, outcome) {
  if (!from || !to) return;
  const start = pointOf(from);
  const end = pointOf(to);
  const delay = clamp(field.delta(to, from), 0.26, 0.9);
  signals.push({
    x0: start.x,
    y0: start.y,
    x1: end.x,
    y1: end.y,
    outcome,
    delay,
    age: 0,
    max: delay + 0.95,
    phase: from.id * 0.73 + to.id * 0.41
  });
  if (signals.length > 28) signals.shift();
}

function consumeEvents() {
  const events = field.events.splice(0);
  for (const event of events) {
    switch (event.kind) {
      case "scattering":
        makeSignal(event.owner, event.other, event.outcome);
        makeEffect(event.other, "scatter", "", event.outcome === "Doorbraak" ? GOLDB : WHITE);
        addLog(`${event.owner?.name || "A system"} meets ${event.other?.name || "the apparatus"}: ${event.outcome}. The displayed outcome weights account to ${fmt(event.accounting ?? 1, 3)}.`);
        break;
      case "measurement":
        makeEffect(event.owner, "measurement", event.branch ? "pointer 1" : "pointer 0", GOLDB);
        addLog(`${event.owner?.name || "The detector"} amplifies ${event.other?.name || "a system"} into branch ${event.branch}; the ${fmt(event.energy, 3)}-unit record comes from the apparatus, not the particle.`);
        break;
      case "pair":
        for (const node of event.nodes ?? []) makeEffect(node, "start", "Start", GOLDB);
        addLog(`Pair production at ${fmt(event.energy, 3)} MeV: ${(event.nodes ?? []).map((node) => node.name).join(" + ")}; the charges sum to zero above 2mc².`);
        break;
      case "wait":
        makeEffect(event.owner, "scatter", "Balans", WHITE);
        addLog(event.what?.cause === "below pair-production threshold"
          ? `${fmt(event.what.energy, 3)} MeV is below 2mc² = ${PAIR_THRESHOLD_MEGA_EV.toFixed(3)} MeV. No pair is born.`
          : "The apparatus cannot cross yet; its Drempel waits in Balans.");
        break;
      default:
        break;
    }
  }
}

function captureTracks() {
  const seen = new Set();
  for (const node of field.nodes) {
    seen.add(node.name);
    let points = tracks.get(node.name);
    if (!points) {
      points = [];
      tracks.set(node.name, points);
    }
    const last = points[points.length - 1];
    if (!last || Math.hypot(node.x - last.x, node.y - last.y) > 0.5 || field.t - last.t > 0.35) {
      points.push({ x: node.x, y: node.y, t: field.t });
    }
    const oldest = field.t - 8;
    while (points.length > 2 && points[1].t < oldest) points.shift();
    while (points.length > 140) points.shift();
  }
  for (const [name, points] of tracks) {
    if (!seen.has(name) && points[points.length - 1].t < field.t - 8) tracks.delete(name);
  }
}

function halo(text, x, y) {
  ctx.lineJoin = "round";
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(0,0,0,.88)";
  ctx.strokeText(text, x, y);
  ctx.fillText(text, x, y);
}

function clearHalo(text, x, y) {
  const halfWidth = ctx.measureText(text).width / 2 + 5;
  let placedY = y;
  for (let attempt = 0; attempt < 7; attempt += 1) {
    const direction = attempt % 2 ? -1 : 1;
    placedY = clamp(y + direction * Math.ceil(attempt / 2) * 14, 12, cssH - 5);
    const overlaps = labelBoxes.some((box) =>
      x + halfWidth > box.x0 &&
      x - halfWidth < box.x1 &&
      placedY + 3 > box.y0 &&
      placedY - 11 < box.y1
    );
    if (!overlaps) break;
  }
  labelBoxes.push({ x0: x - halfWidth, x1: x + halfWidth, y0: placedY - 11, y1: placedY + 3 });
  halo(text, x, placedY);
}

function drawMedium() {
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, cssW, cssH);

  const glow = ctx.createRadialGradient(cssW / 2, cssH / 2, 0, cssW / 2, cssH / 2, Math.max(cssW, cssH) * 0.72);
  glow.addColorStop(0, rgba(GOLD, 0.06));
  glow.addColorStop(1, rgba(GOLD, 0));
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, cssW, cssH);

  const centerX = cssW / 2;
  const centerY = cssH / 2;
  const radius = Math.min(cssW, cssH);
  const sweep = field.t * 0.31;
  ctx.lineWidth = 1;
  ctx.setLineDash([2, 7]);
  for (const [index, part] of [0.18, 0.34, 0.5].entries()) {
    ctx.strokeStyle = rgba(GOLD, 0.085 + index * 0.025);
    ctx.lineDashOffset = -(sweep + index * 0.9) * (index % 2 ? -10 : 10);
    ctx.beginPath();
    ctx.ellipse(centerX, centerY, radius * part, radius * part, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.lineDashOffset = 0;

  for (let index = 0; index < 64; index += 1) {
    const angle = index / 64 * Math.PI * 2 + sweep * 0.08;
    const major = index % 8 === 0;
    const length = major ? 8 : index % 4 === 0 ? 5 : 2.5;
    ctx.strokeStyle = rgba(GOLD, index % 4 === 0 ? 0.22 : 0.1);
    ctx.beginPath();
    ctx.moveTo(centerX + Math.cos(angle) * radius * 0.47, centerY + Math.sin(angle) * radius * 0.47);
    ctx.lineTo(centerX + Math.cos(angle) * (radius * 0.47 + length), centerY + Math.sin(angle) * (radius * 0.47 + length));
    ctx.stroke();
  }

  for (let index = 0; index < 3; index += 1) {
    const start = sweep * (index % 2 ? -0.72 : 0.58) + index * 2.1;
    ctx.strokeStyle = rgba(index === 1 ? GOLDB : GOLD, 0.09 + index * 0.025);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius * (0.2 + index * 0.145), start, start + 0.55);
    ctx.stroke();
  }

  const endX = centerX + Math.cos(sweep) * radius * 0.49;
  const endY = centerY + Math.sin(sweep) * radius * 0.49;
  const line = ctx.createLinearGradient(centerX, centerY, endX, endY);
  line.addColorStop(0, rgba(GOLD, 0));
  line.addColorStop(0.72, rgba(GOLD, 0.08));
  line.addColorStop(1, rgba(GOLDB, 0.38));
  ctx.strokeStyle = line;
  ctx.beginPath();
  ctx.moveTo(centerX, centerY);
  ctx.lineTo(endX, endY);
  ctx.stroke();
  ctx.fillStyle = rgba(GOLDB, 0.45);
  ctx.beginPath();
  ctx.arc(endX, endY, 2, 0, Math.PI * 2);
  ctx.fill();
}

function outline(members, padding = 14) {
  const points = [];
  for (const node of members) {
    for (let side = 0; side < 8; side += 1) {
      const angle = side * Math.PI / 4;
      points.push([node.x + Math.cos(angle) * (node.R + padding), node.y + Math.sin(angle) * (node.R + padding)]);
    }
  }
  points.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (origin, a, b) => (a[0] - origin[0]) * (b[1] - origin[1]) - (a[1] - origin[1]) * (b[0] - origin[0]);
  const lower = [];
  const upper = [];
  for (const point of points) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], point) <= 0) lower.pop();
    lower.push(point);
  }
  for (let index = points.length - 1; index >= 0; index -= 1) {
    const point = points[index];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], point) <= 0) upper.pop();
    upper.push(point);
  }
  lower.pop();
  upper.pop();
  return lower.concat(upper);
}

function drawGroups() {
  if (!state.show.interactions) return;
  ctx.save();
  ctx.setLineDash([3, 6]);
  for (const group of field.groups()) {
    const hull = outline(group.members);
    if (hull.length < 3) continue;
    ctx.lineDashOffset = -field.t * 8 - group.members.length;
    ctx.strokeStyle = rgba(GOLD, 0.38 + Math.sin(field.t * 1.4) * 0.08);
    ctx.beginPath();
    hull.forEach((point, index) => {
      if (index === 0) ctx.moveTo(point[0], point[1]);
      else ctx.lineTo(point[0], point[1]);
    });
    ctx.closePath();
    ctx.stroke();
    if (state.show.labels) {
      const top = hull.reduce((best, point) => point[1] < best[1] ? point : best, hull[0]);
      ctx.font = `italic 11px ${SERIF}`;
      ctx.textAlign = "center";
      ctx.fillStyle = rgba(GOLD, 0.75);
      clearHalo(group.name, clamp(top[0], 36, cssW - 36), Math.max(14, top[1] - 7));
    }
  }
  ctx.restore();
}

function drawTracks() {
  if (!state.show.tracks) return;
  ctx.save();
  for (const node of field.nodes) {
    const points = tracks.get(node.name) ?? [];
    for (let index = 1; index < points.length; index += 1) {
      const age = clamp((field.t - points[index].t) / 8, 0, 1);
      const color = node.pointer === 1 ? GOLDB : WHITE;
      ctx.strokeStyle = rgba(color, (1 - age) * 0.46);
      ctx.lineWidth = 0.6 + (1 - age) * 0.8;
      ctx.beginPath();
      ctx.moveTo(points[index - 1].x, points[index - 1].y);
      ctx.lineTo(points[index].x, points[index].y);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawDuo(duo) {
  if (!state.show.interactions || !duo.a || !duo.b) return;
  const selected = state.selection?.type === "duo" && state.selection.item === duo;
  const hovered = state.hover?.type === "duo" && state.hover.item === duo;
  const dx = duo.b.x - duo.a.x;
  const dy = duo.b.y - duo.a.y;
  const distance = Math.hypot(dx, dy) || 1;
  const ux = dx / distance;
  const uy = dy / distance;
  const nx = -uy;
  const ny = ux;
  const x0 = duo.a.x + ux * duo.a.r;
  const y0 = duo.a.y + uy * duo.a.r;
  const x1 = duo.b.x - ux * duo.b.r;
  const y1 = duo.b.y - uy * duo.b.r;
  const entangled = duo.role === "entanglement";
  const strength = entangled ? clamp(duo.coherence, 0, 1) : 0;
  const pulse = strength > 0 ? 0.5 + Math.sin(field.t * 3.1 + duo.id) * 0.5 : 0;

  ctx.save();
  ctx.setLineDash(strength > 0 ? [] : [3, 5]);
  ctx.strokeStyle = rgba(strength > 0 ? GOLD : WHITE, 0.08 + 0.14 * strength);
  ctx.lineWidth = 6 + 3 * strength;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.strokeStyle = rgba(strength > 0 ? GOLD : WHITE, 0.24 + 0.62 * strength + duo.flash * 0.18);
  ctx.lineWidth = 1 + 2.3 * strength + (hovered ? 0.8 : 0);
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.setLineDash([]);

  if (strength > 0) {
    for (const lane of [-1, 1]) {
      ctx.strokeStyle = rgba(lane > 0 ? GOLDB : WHITE, 0.16 + 0.26 * strength);
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      for (let step = 0; step <= 36; step += 1) {
        const amount = step / 36;
        const wave = Math.sin(amount * Math.PI * 3.5 - field.t * (2.4 + strength) + lane) * Math.sin(amount * Math.PI);
        const x = x0 + (x1 - x0) * amount + nx * (lane * 1.8 + wave * 2.5);
        const y = y0 + (y1 - y0) * amount + ny * (lane * 1.8 + wave * 2.5);
        if (step === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }

  if (selected || hovered) {
    ctx.strokeStyle = rgba(GOLDB, 0.96);
    ctx.lineWidth = selected ? 1.4 : 1;
    for (const [x, y, sign] of [[x0, y0, 1], [x1, y1, -1]]) {
      ctx.beginPath();
      ctx.moveTo(x + nx * 8 + ux * sign * 5, y + ny * 8 + uy * sign * 5);
      ctx.lineTo(x + nx * 8, y + ny * 8);
      ctx.lineTo(x - nx * 8, y - ny * 8);
      ctx.lineTo(x - nx * 8 + ux * sign * 5, y - ny * 8 + uy * sign * 5);
      ctx.stroke();
    }
  }

  if (state.show.signals && strength > 0) {
    const delay = field.delta(duo.b, duo.a);
    const packets = clamp(Math.round(1.5 + delay * 4), 2, 5);
    for (let lane = 0; lane < 2; lane += 1) {
      const from = lane ? duo.b : duo.a;
      const to = lane ? duo.a : duo.b;
      const offset = lane ? -2.4 : 2.4;
      for (let packet = 0; packet < packets; packet += 1) {
        const phase = (field.t / Math.max(delay, 0.12) + packet / packets + lane * 0.41) % 1;
        for (let tail = 3; tail >= 0; tail -= 1) {
          const tailPhase = (phase - tail * 0.018 + 1) % 1;
          const x = from.x + (to.x - from.x) * tailPhase + nx * offset;
          const y = from.y + (to.y - from.y) * tailPhase + ny * offset;
          ctx.fillStyle = rgba(packet === 0 ? GOLDB : WHITE, (0.18 + 0.62 * strength) * (1 - tail * 0.2));
          ctx.beginPath();
          ctx.arc(x, y, tail === 0 ? 2.15 : 1.15, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  const middleX = (x0 + x1) / 2;
  const middleY = (y0 + y1) / 2;
  ctx.strokeStyle = rgba(strength > 0 ? GOLDB : WHITE, 0.72);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(middleX, middleY, 3 + 5 * strength + pulse * 1.4, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawSignals() {
  if (!state.show.signals) return;
  ctx.save();
  for (const signal of signals) {
    const progress = clamp(signal.age / signal.delay, 0, 1);
    const after = clamp((signal.age - signal.delay) / (signal.max - signal.delay), 0, 1);
    const alpha = 1 - signal.age / signal.max;
    const color = signal.outcome === "Doorbraak" ? GOLDB : WHITE;
    const dx = signal.x1 - signal.x0;
    const dy = signal.y1 - signal.y0;
    const length = Math.hypot(dx, dy) || 1;
    const ux = dx / length;
    const uy = dy / length;

    ctx.strokeStyle = rgba(color, alpha * 0.28);
    ctx.lineWidth = signal.outcome === "Doorbraak" ? 1.4 : 1;
    ctx.setLineDash([1, 5]);
    ctx.lineDashOffset = -signal.age * 24;
    ctx.beginPath();
    ctx.moveTo(signal.x0, signal.y0);
    ctx.lineTo(signal.x1, signal.y1);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.lineDashOffset = 0;

    if (progress < 1) {
      for (let tail = 5; tail >= 0; tail -= 1) {
        const amount = clamp(progress - tail * 0.022, 0, 1);
        const x = signal.x0 + dx * amount;
        const y = signal.y0 + dy * amount;
        ctx.fillStyle = rgba(color, alpha * (1 - tail * 0.14));
        ctx.beginPath();
        ctx.arc(x, y, tail === 0 ? 2.5 : 1.25, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      const x = signal.x1;
      const y = signal.y1;
      ctx.strokeStyle = rgba(color, alpha * (1 - after));
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(x, y, 4 + after * 18, 0, Math.PI * 2);
      ctx.stroke();

      if (signal.outcome === "Doorgang") {
        const pass = 8 + after * 44;
        const headX = x + ux * pass;
        const headY = y + uy * pass;
        ctx.strokeStyle = rgba(GOLDB, alpha * (1 - after));
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(headX, headY);
        ctx.stroke();
        ctx.fillStyle = rgba(GOLDB, alpha * (1 - after));
        ctx.beginPath();
        ctx.arc(headX, headY, 2.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (signal.outcome === "Weigering") {
        const reflected = 8 + after * 34;
        const headX = x - ux * reflected;
        const headY = y - uy * reflected;
        ctx.strokeStyle = rgba(WHITE, alpha * (1 - after));
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(headX, headY);
        ctx.stroke();
        ctx.fillStyle = rgba(WHITE, alpha * (1 - after));
        ctx.beginPath();
        ctx.arc(headX, headY, 2.2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = rgba(GOLDB, alpha * (1 - after));
        for (let ray = 0; ray < 8; ray += 1) {
          const angle = ray / 8 * Math.PI * 2 + signal.phase;
          const inner = 5 + after * 6;
          const outer = 11 + after * 30;
          ctx.beginPath();
          ctx.moveTo(x + Math.cos(angle) * inner, y + Math.sin(angle) * inner);
          ctx.lineTo(x + Math.cos(angle) * outer, y + Math.sin(angle) * outer);
          ctx.stroke();
        }
      }

      if (state.show.labels && after > 0.12) {
        const mark = signal.outcome === "Doorgang" ? "O" : signal.outcome === "Weigering" ? "P" : "Y";
        ctx.font = `italic 13px ${SERIF}`;
        ctx.textAlign = "center";
        ctx.fillStyle = rgba(color, alpha);
        clearHalo(mark, clamp(x, 18, cssW - 18), Math.max(14, y - 16 - after * 12));
      }
    }
  }
  ctx.restore();
}

function drawNode(node) {
  const selected = state.selection?.type === "node" && state.selection.item === node;
  const hovered = state.hover?.type === "node" && state.hover.item === node;
  const radius = Math.max(2, node.r);
  const definite = node.pointer !== null;
  const p0 = node.outcomeProbabilities?.[0] ?? 0;
  const p1 = node.outcomeProbabilities?.[1] ?? 0;
  const color = definite ? (node.pointer ? GOLDB : WHITE) : GOLD;
  const active = selected || hovered;
  const breath = 0.86 + Math.sin(field.t * 1.7 + node.id) * 0.14;

  ctx.save();
  const glow = ctx.createRadialGradient(node.x, node.y, radius * 0.4, node.x, node.y, radius * 4.2);
  glow.addColorStop(0, rgba(color, node.flash > 0 ? 0.46 : (active ? 0.32 : 0.18 + breath * 0.07)));
  glow.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(node.x, node.y, radius * 4.2, 0, Math.PI * 2);
  ctx.fill();

  const shown = Math.min(node.rouw.length, 28);
  for (let index = node.rouw.length - shown; index < node.rouw.length; index += 1) {
    const record = node.rouw[index];
    const ring = Math.floor((index - (node.rouw.length - shown)) / 9);
    const orbit = radius + 10 + ring * 6;
    const angle = record.ang + field.t * 0.08 * (ring % 2 ? -1 : 1);
    ctx.strokeStyle = rgba(WHITE, 0.24 + 0.44 * ((index + 1) % 4) / 4);
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.arc(node.x + Math.cos(angle) * orbit, node.y + Math.sin(angle) * orbit, 1.6, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = node.role === "apparatus" ? "#000" : rgba(GOLD, node.role === "confined" ? 0.34 : 0.18);
  ctx.strokeStyle = rgba(active ? GOLDB : color, active ? 1 : 0.9);
  ctx.lineWidth = selected ? 2 : hovered ? 1.55 : 1.1;
  ctx.beginPath();
  ctx.arc(node.x, node.y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (node.amplitudes) {
    const phase = (node.phase || 0) + field.t * (0.34 + (node.tijd || 1) * 0.12);
    for (let branch = 0; branch < 2; branch += 1) {
      const probability = branch ? p1 : p0;
      if (probability < 0.001) continue;
      const ringRadius = radius + 5 + branch * 4;
      const direction = branch ? -1 : 1;
      const start = definite ? (branch ? Math.PI * 0.5 : -Math.PI * 0.5) : direction * phase + branch * Math.PI;
      const span = Math.PI * (0.38 + probability * 0.72);
      const branchColor = branch ? WHITE : GOLDB;
      ctx.strokeStyle = rgba(definite ? color : branchColor, 0.45 + 0.38 * probability);
      ctx.lineWidth = 0.8 + probability * 0.65;
      ctx.setLineDash(definite ? [] : [5, 3]);
      ctx.lineDashOffset = branch ? field.t * 9 : -field.t * 9;
      ctx.beginPath();
      ctx.arc(node.x, node.y, ringRadius, start, start + span * direction, direction < 0);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.lineDashOffset = 0;
      const pointAngle = start + span * direction;
      ctx.fillStyle = rgba(branchColor, 0.5 + probability * 0.4);
      ctx.beginPath();
      ctx.arc(
        node.x + Math.cos(pointAngle) * ringRadius,
        node.y + Math.sin(pointAngle) * ringRadius,
        1.25 + probability,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  }

  if (node.role === "apparatus") {
    const armed = node.apparatus?.armed;
    const stored = node.apparatus ? clamp(node.apparatus.stored / node.apparatus.capacity, 0, 1) : 0;
    const start = -Math.PI / 2;
    ctx.strokeStyle = rgba(armed ? GOLD : WHITE, 0.22);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(node.x, node.y, node.R + 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = rgba(armed ? GOLDB : WHITE, armed ? 0.82 : 0.5);
    ctx.lineWidth = 2;
    ctx.setLineDash(armed ? [8, 5] : [1.5, 2.5]);
    ctx.lineDashOffset = field.t * (armed ? 7 : -12);
    ctx.beginPath();
    ctx.arc(node.x, node.y, node.R + 4, start, start + Math.PI * 2 * stored);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.lineDashOffset = 0;
    ctx.font = `10px ${SERIF}`;
    ctx.textAlign = "center";
    ctx.fillStyle = rgba(armed ? GOLDB : WHITE, 0.8);
    halo(armed ? "θ" : "reset", node.x, node.y + 3.5);
  }

  if (node.lookPulse > 0) {
    ctx.strokeStyle = rgba(WHITE, 0.72 * node.lookPulse);
    ctx.beginPath();
    ctx.arc(node.x, node.y, radius + 5 + (1 - node.lookPulse) * 16, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (node.flash > 0) {
    ctx.strokeStyle = rgba(GOLDB, node.flash * 0.72);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(node.x, node.y, node.R + 5 + (1 - node.flash) * 22, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (node.role === "confined") {
    ctx.strokeStyle = rgba(GOLD, 0.62);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(node.x - radius * 0.55, node.y - radius * 0.55);
    ctx.lineTo(node.x + radius * 0.55, node.y + radius * 0.55);
    ctx.moveTo(node.x + radius * 0.55, node.y - radius * 0.55);
    ctx.lineTo(node.x - radius * 0.55, node.y + radius * 0.55);
    ctx.stroke();
  }

  if (state.show.labels) {
    const suffix = node.role === "apparatus" ? " · D" : node.rouwCount ? ` · R${node.rouwCount}` : "";
    ctx.font = `11px ${SERIF}`;
    ctx.textAlign = "center";
    ctx.fillStyle = rgba(WHITE, active ? 0.98 : 0.65);
    let y = node.y + node.R + 12;
    if (y > cssH - 5) y = node.y - node.R - 5;
    clearHalo(`${node.name}${suffix}`, node.x, y);
  }
  ctx.restore();
}

function stepEffects(dt) {
  const signalDt = dt * clamp(state.speed, 1, 8);
  for (let index = signals.length - 1; index >= 0; index -= 1) {
    signals[index].age += signalDt;
    if (signals[index].age >= signals[index].max) signals.splice(index, 1);
  }
  for (let index = effects.length - 1; index >= 0; index -= 1) {
    effects[index].life -= dt;
    if (effects[index].life <= 0) effects.splice(index, 1);
  }
  for (let index = motes.length - 1; index >= 0; index -= 1) {
    const mote = motes[index];
    mote.life -= dt;
    if (mote.life <= 0) {
      motes.splice(index, 1);
      continue;
    }
    mote.px = mote.x;
    mote.py = mote.y;
    mote.x += mote.vx * dt;
    mote.y += mote.vy * dt;
    mote.vx *= Math.exp(-0.7 * dt);
    mote.vy *= Math.exp(-0.7 * dt);
  }
}

function drawEffects() {
  if (!state.show.events) return;
  ctx.save();
  for (const effect of effects) {
    const progress = 1 - effect.life / effect.max;
    const alpha = 1 - progress;
    const radius = 4 + progress * 52 * (effect.kind === "start" ? 1.4 : effect.kind === "measurement" ? 0.84 : 1);
    ctx.strokeStyle = rgba(effect.color, alpha * 0.9);
    ctx.lineWidth = effect.kind === "measurement" ? 1.45 : 1.15;
    ctx.beginPath();
    ctx.arc(effect.x, effect.y, radius, 0, Math.PI * 2);
    ctx.stroke();
    const rays = effect.kind === "start" ? 16 : effect.kind === "measurement" ? 6 : 10;
    for (let ray = 0; ray < rays; ray += 1) {
      const angle = ray / rays * Math.PI * 2 + effect.phase;
      const inner = effect.kind === "measurement" ? radius * 0.44 : radius * 0.28;
      ctx.beginPath();
      ctx.moveTo(effect.x + Math.cos(angle) * inner, effect.y + Math.sin(angle) * inner);
      ctx.lineTo(effect.x + Math.cos(angle) * radius * 0.62, effect.y + Math.sin(angle) * radius * 0.62);
      ctx.stroke();
    }
    if (state.show.labels && effect.label) {
      ctx.font = `italic 12px ${SERIF}`;
      ctx.textAlign = "center";
      ctx.fillStyle = rgba(effect.color, alpha);
      clearHalo(effect.label, clamp(effect.x, 40, cssW - 40), Math.max(14, effect.y - radius - 7));
    }
  }
  for (const mote of motes) {
    const alpha = clamp(mote.life / mote.max * 1.8, 0, 1);
    ctx.strokeStyle = rgba(mote.color, alpha * 0.52);
    ctx.lineWidth = Math.max(0.6, mote.size * 0.65);
    ctx.beginPath();
    ctx.moveTo(mote.px, mote.py);
    ctx.lineTo(mote.x, mote.y);
    ctx.stroke();
    ctx.fillStyle = rgba(mote.color, alpha);
    ctx.beginPath();
    ctx.arc(mote.x, mote.y, mote.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function draw(dt) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  labelBoxes = [];
  stepEffects(dt);
  drawMedium();
  drawGroups();
  drawTracks();
  for (const duo of field.duos) drawDuo(duo);
  drawSignals();
  for (const node of field.nodes) drawNode(node);
  drawEffects();

  if (!state.running) {
    ctx.font = `12px ${SERIF}`;
    ctx.textAlign = "left";
    ctx.fillStyle = rgba(WHITE, 0.5);
    halo("paused", 12, cssH - 12);
  }
}

function fillLinks(items) {
  const box = $("p-links");
  box.replaceChildren();
  for (const item of items) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = item.label;
    button.dataset[item.type] = String(item.value);
    box.appendChild(button);
  }
}

function renderSelected() {
  const card = $("selected-card");
  const selection = state.selection;
  controls.write.hidden = true;
  controls.clear.hidden = !selection;
  if (!selection) {
    card.classList.add("empty");
    $("p-title").textContent = "Select a quantum system";
    $("p-state").textContent = "Choose a system or Duo to read its Eigen, entanglement and copied record.";
    $("p-values").replaceChildren();
    fillLinks([]);
    return;
  }

  card.classList.remove("empty");
  if (selection.type === "node") {
    const node = selection.item;
    if (!field.nodes.includes(node)) {
      state.selection = null;
      renderSelected();
      return;
    }
    $("p-title").textContent = `${node.species} · ${node.name}`;
    $("p-state").textContent = node.apparatus
      ? `${node.apparatus.armed ? "Balans: armed at its Drempel" : "Vonk taken: the apparatus resets"} · stored ${fmt(node.apparatus.stored, 3)}`
      : node.pointer === null
        ? "Pre-decoherence Eigen: a phase-bearing complex state, with no single pointer outcome."
        : `Definite Eigen after a record: pointer branch ${node.pointer}.`;
    const complex = node.amplitudes
      ? node.amplitudes.map((amplitude) => `${fmt(amplitude.re, 2)} ${amplitude.im < 0 ? "−" : "+"} ${fmt(Math.abs(amplitude.im), 2)}i`).join(" · ")
      : "not an amplitude-bearing member";
    setRows("p-values", [
      ["Role / species", `${node.role} · ${node.species}`],
      ["Complex amplitudes", complex],
      ["Pointer odds", node.outcomeProbabilities ? `${fmt(node.outcomeProbabilities[0], 3)} · ${fmt(node.outcomeProbabilities[1], 3)}` : "—"],
      ["Phase", fmt(node.phase ?? 0, 3)],
      ["Entanglement / ceiling", `${fmt(node.entanglement, 3)} / ${fmt(node.maxEntanglement, 3)}`],
      ["Charge", fmt(node.charge, 3)],
      ["Mass", node.mass === null ? "not assigned here" : `${fmt(node.mass, 3)} MeV/c²`],
      ["Rouw records", `${node.rouwCount} compressed · ${node.rouw.length} shown`]
    ]);
    fillLinks(node.duos.map((duo) => ({
      type: "duo",
      value: duo.id,
      label: `${field.partner(duo, node).name} · ${duo.coherence > 0 ? "coherent" : "recorded"}`
    })));
    controls.write.hidden = node.state !== "live" || !node.amplitudes;
    controls.write.textContent = `Measure ${node.name}`;
    return;
  }

  const duo = selection.item;
  if (!field.duos.includes(duo)) {
    state.selection = null;
    renderSelected();
    return;
  }
  $("p-title").textContent = `Relatie ${duo.a.name}–${duo.b.name}`;
  $("p-state").textContent = duo.role === "entanglement"
    ? duo.coherence > 0
      ? "Entangled: the pair is definite as one while its Leden have no pointer outcome of their own."
      : "A measurement has been copied. The pair is no longer coherent; its records remain as Rouw."
    : "A Start relation holding a particle and its antiparticle; charge is conserved, without an automatic entanglement claim.";
  setRows("p-values", [
    [duo.role === "entanglement" ? "Trouw / entanglement" : "Trouw / pair", fmt(duo.entanglement, 3)],
    [duo.role === "entanglement" ? "Coherence" : "Pair held", fmt(duo.coherence, 3)],
    ["Diepte ceiling", fmt(duo.maxEntanglement, 3)],
    ["Charge · mass", `${fmt(duo.charge, 3)} · ${duo.mass === null ? "not assigned" : `${fmt(duo.mass, 3)} MeV/c²`}`],
    ["Vertraging", `${fmt(field.delta(duo.a, duo.b))} s each way in this chamber`],
    ["Signalling", "correlation only; no Echo crosses faster than the Medium"]
  ]);
  fillLinks([
    { type: "node", value: duo.a.name, label: `Read ${duo.a.name}` },
    { type: "node", value: duo.b.name, label: `Read ${duo.b.name}` }
  ]);
}

function updatePanel(force = false) {
  const now = performance.now();
  if (!force && now - panelAt < 160) return;
  panelAt = now;
  let rouw = 0;
  for (const node of field.nodes) rouw += node.rouwCount;
  const snapshot = field.snapshot;
  const entangled = field.duos.filter((duo) => duo.role === "entanglement");
  const coherent = entangled.filter((duo) => duo.coherence > 0).length;
  const closure = field.closure();
  setRows("detector-stats", [
    ["Quantum systems", String(field.live())],
    ["Entangled Duos", `${coherent} of ${entangled.length}`],
    ["Scattering / O · P · Y", String(snapshot.scatters)],
    ["Apparatus crossings", String(snapshot.measurements)],
    ["e− / e+ Starts", String(snapshot.pairs)],
    ["Rouw records", String(rouw)],
    ["Waiting in Balans", String(snapshot.waits)],
    ["Irreducible composites", String(field.groups().length)],
    ["Apparatus supply", fmt(snapshot.supply, 3)],
    ["2mc² threshold", `${PAIR_THRESHOLD_MEGA_EV.toFixed(3)} MeV`],
    ["Moment", `${Math.floor(field.t)} s`],
    ["Outcome accounting / Telraam", Math.abs(closure) < 1e-12 ? `closes · ${snapshot.accounting.toFixed(3)}` : `off by ${closure.toExponential(2)}`, "bad"]
  ]);
  const account = [...$("detector-stats").rows].find((item) => item.cells[0]?.textContent === "Outcome accounting / Telraam");
  if (account && Math.abs(closure) < 1e-12) account.classList.remove("bad");

  $("hud-particles").textContent = String(field.live());
  $("hud-interactions").textContent = String(coherent);
  $("hud-vertices").textContent = String(snapshot.measurements);
  renderSelected();
  renderLog();
}

function at(event) {
  const rect = canvas.getBoundingClientRect();
  return [event.clientX - rect.left - canvas.clientLeft, event.clientY - rect.top - canvas.clientTop];
}

function selectNode(node) {
  state.selection = node ? { type: "node", item: node } : null;
  updatePanel(true);
}

function selectDuo(duo) {
  state.selection = duo ? { type: "duo", item: duo } : null;
  updatePanel(true);
}

function writeSelected() {
  if (state.selection?.type !== "node") return;
  field.measure(state.selection.item);
}

function setRunning(running) {
  state.running = running;
  controls.play.textContent = running ? "Pause" : "Play";
  controls.play.setAttribute("aria-label", running ? "Pause" : "Play");
  if (running) controls.reduced.hidden = true;
  else controls.pace.textContent = "";
}

function wireButton(element, action) {
  if (!element) return;
  element.addEventListener("click", (event) => {
    action();
    if (event.detail) element.blur();
  });
}

canvas.addEventListener("pointermove", (event) => {
  if (event.pointerType !== "mouse") return;
  const [x, y] = at(event);
  const node = field.nodeAt(x, y);
  const duo = node ? null : field.duoAt(x, y);
  state.hover = node ? { type: "node", item: node } : duo ? { type: "duo", item: duo } : null;
  canvas.style.cursor = state.hover ? "pointer" : "default";
});

canvas.addEventListener("pointerleave", () => {
  state.hover = null;
  canvas.style.cursor = "default";
});

canvas.addEventListener("click", (event) => {
  const [x, y] = at(event);
  const node = field.nodeAt(x, y);
  if (node) {
    selectNode(node);
    return;
  }
  const duo = field.duoAt(x, y);
  if (duo) {
    selectDuo(duo);
    return;
  }
  selectNode(null);
});

$("p-links").addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  if (button.dataset.node) selectNode(field.nodes.find((node) => node.name === button.dataset.node));
  if (button.dataset.duo) selectDuo(field.duos.find((duo) => String(duo.id) === button.dataset.duo));
});

wireButton(controls.play, () => setRunning(!state.running));
wireButton(controls.replay, () => openField(true));
wireButton(controls.newField, () => openField(false));
wireButton(controls.write, writeSelected);
wireButton(controls.clear, () => selectNode(null));
wireButton(controls.pair, () => field.pair(PAIR_THRESHOLD_MEGA_EV * 1.04));
wireButton(controls.arm, () => field.arm());

document.querySelectorAll("[data-particle-speed]").forEach((button) => {
  const speed = Number(button.dataset.particleSpeed);
  button.setAttribute("aria-pressed", speed === state.speed ? "true" : "false");
  wireButton(button, () => {
    state.speed = speed;
    document.querySelectorAll("[data-particle-speed]").forEach((other) => {
      other.setAttribute("aria-pressed", other === button ? "true" : "false");
    });
  });
});

for (const [key, id] of [
  ["tracks", "show-tracks"],
  ["interactions", "show-interactions"],
  ["signals", "show-signals"],
  ["events", "show-events"],
  ["labels", "show-labels"]
]) {
  const input = $(id);
  input.addEventListener("change", () => { state.show[key] = input.checked; });
}

function bindSlider(id, digits, live = false) {
  const input = $(id);
  const output = $(`${id}-v`);
  function update(event) {
    output.textContent = Number(input.value).toFixed(digits);
    if (!event || !field) return;
    if (live) {
      clearTimeout(supplyTimer);
      supplyTimer = setTimeout(() => field.setSupply(Number(input.value)), 120);
    } else {
      controls.pending.textContent = "These open values apply to the next opening.";
    }
  }
  input.addEventListener("input", update);
  input.addEventListener("change", update);
  update();
}

bindSlider("s-supply", 2, true);
bindSlider("s-pairs", 0);
bindSlider("s-reach", 2);
bindSlider("s-noise", 2);

document.addEventListener("keydown", (event) => {
  if (event.key !== " " || event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (event.target !== document.body && event.target !== canvas) return;
  const rect = canvas.getBoundingClientRect();
  if (rect.bottom < 0 || rect.top > innerHeight) return;
  event.preventDefault();
  setRunning(!state.running);
});

if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas);
window.addEventListener("resize", resize);

function frame(now) {
  const realDt = Math.min(0.1, Math.max(0, (now - last) / 1000));
  last = now;
  let simulated = 0;
  if (state.running && realDt > 0 && !field.halted) {
    const wanted = realDt * state.speed;
    const budgetAt = performance.now();
    while (simulated < wanted - 1e-9) {
      const step = Math.min(0.1, wanted - simulated);
      field.advance(step);
      simulated += step;
      if (performance.now() - budgetAt > 12) break;
    }
    field.settle();
    captureTracks();
    paceMean = paceMean * 0.9 + 0.1 * simulated / realDt;
    const nextPace = state.speed > 1 && paceMean < state.speed * 0.85 ? `running at ${Math.round(paceMean)}×` : "";
    if (nextPace !== paceText) {
      paceText = nextPace;
      controls.pace.textContent = nextPace;
    }
  }
  if (field.halted && !haltedShown) {
    haltedShown = true;
    setRunning(false);
    addLog(`The Quantum Octaaf halted: ${field.halted}`);
  }
  consumeEvents();
  draw(state.running ? realDt : 0);
  updatePanel();
  requestAnimationFrame(frame);
}

setRunning(state.running);
controls.reduced.hidden = !reduced;
resize();
openField();
requestAnimationFrame(frame);

window.ParticlePhysicsPage = {
  field: () => field,
  state,
  openField,
  writeSelected,
  pair: () => field.pair()
};
