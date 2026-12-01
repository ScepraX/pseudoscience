import { Veld, Wet } from "../Surtalogi/src/index.js";

const OCTAAF = "Quantum";
const ELECTRON_REST_MEGA_EV = 0.511;
export const PAIR_THRESHOLD_MEGA_EV = 2 * ELECTRON_REST_MEGA_EV;

export const DEFAULTS = Object.freeze({
  supply: 0.8,
  noise: 1,
  reach: 0.45,
  pairs: 2,
  speed: 1,
  fadeTime: 2.5
});

const copy = (value) => JSON.parse(JSON.stringify(value));
const unit = (index, salt) => {
  const value = Math.sin((index + 1) * 12.9898 + salt * 78.233) * 43758.5453;
  return value - Math.floor(value);
};
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

function normalise(amplitudes) {
  const square = amplitudes.reduce(
    (sum, amplitude) => sum + amplitude.re * amplitude.re + amplitude.im * amplitude.im,
    0
  );
  if (!(square > 0)) return [{ re: 1, im: 0 }, { re: 0, im: 0 }];
  const root = Math.sqrt(square);
  return amplitudes.map((amplitude) => ({ re: amplitude.re / root, im: amplitude.im / root }));
}

function probability(amplitude) {
  return amplitude.re * amplitude.re + amplitude.im * amplitude.im;
}

function quantumState(declaration, id) {
  const q = declaration.quantum;
  const now = 0;
  return {
    id,
    naam: declaration.naam,
    kind: declaration.kind,
    role: q.role,
    species: q.species ?? declaration.kind,
    leden: [...declaration.leden],
    plaats: declaration.plaats ? copy(declaration.plaats) : null,
    live: true,
    stable: q.stable !== false,
    amplitudes: q.amplitudes ? normalise(copy(q.amplitudes)) : null,
    pointer: q.pointer ?? null,
    phase: q.phase ?? 0,
    pace: q.pace ?? 1,
    autoscatter: q.autoscatter !== false,
    charge: q.charge ?? 0,
    mass: q.mass ?? null,
    energy: q.energy ?? 0,
    entanglement: q.entanglement ?? 0,
    maxEntanglement: q.maxEntanglement ?? Math.log(2),
    coherence: q.coherence ?? 1,
    records: [],
    rouw: { 0: 0, 1: 0 },
    rouwCount: 0,
    partner: q.partner ?? null,
    apparatus: q.apparatus ? copy(q.apparatus) : null,
    bornAt: now,
    lastLook: now
  };
}

export class QuantumWet extends Wet {
  static id = "pseudoscience.quantum-octaaf.animation";

  #octaaf;
  #state = new Map();
  #nextId = 1;
  #pairCount = 0;
  #stats = {
    scatters: 0,
    measurements: 0,
    pairs: 0,
    waits: 0,
    vonken: 0,
    records: 0
  };
  #supply = DEFAULTS.supply;
  #noise = DEFAULTS.noise;
  #accountingError = 0;

  constructor(octaaf) {
    super();
    this.#octaaf = octaaf;
    this.#supply = octaaf.waarden.supply;
    this.#noise = octaaf.waarden.noise;
  }

  validateOpening(runtime, relaties) {
    if (!relaties.some((relatie) => relatie.quantum?.role === "apparatus")) {
      throw new TypeError("The Quantum Octaaf needs an apparatus with a Drempel.");
    }
    for (const relatie of relaties) {
      if (!relatie.quantum || typeof relatie.quantum.role !== "string") {
        throw new TypeError(`${relatie.naam}: a Quantum Octaaf Relatie needs quantum state.`);
      }
    }
  }

  open(runtime) {
    for (const relation of runtime.relaties()) {
      const state = quantumState(relation, this.#nextId++);
      this.#state.set(state.naam, state);
    }
    for (const state of this.#state.values()) {
      if (state.role === "quantum" && state.amplitudes && state.autoscatter) {
        this.#planLook(state, runtime, 0.2 + unit(state.id, 2));
      }
    }
  }

  handle(event, runtime) {
    switch (event.kind) {
      case "look":
        return this.#scatter(event, runtime);
      case "zelf look":
        return this.#reset(event, runtime);
      case "crossing":
        return this.#cross(event, runtime);
      case "switch":
        return false;
      default:
        return false;
    }
  }

  write(event, runtime) {
    const state = this.#state.get(event.relatie);
    const command = event.carries;
    if (!state || !command || typeof command !== "object") {
      runtime.refuse("A Quantum Schrift names a system and a command.", { relatie: event.relatie });
      return false;
    }
    if (command.type === "scatter") {
      runtime.schedule({
        kind: "look",
        at: runtime.moment + 0.001,
        relatie: state.naam,
        carries: { target: this.#apparatus().naam, host: true }
      });
      return { what: { type: "scatter", system: state.naam } };
    }
    if (command.type === "measure") {
      runtime.schedule({
        kind: "crossing",
        at: runtime.moment,
        relatie: this.#apparatus().naam,
        carries: { type: "measurement", system: state.naam, host: true }
      });
      return { what: { type: "measure", system: state.naam } };
    }
    if (command.type === "pair") {
      const energy = Number(command.energy);
      if (!(energy > 0)) return false;
      runtime.schedule({
        kind: "crossing",
        at: runtime.moment,
        relatie: state.naam,
        carries: { type: "pair-production", energy }
      });
      return { what: { type: "pair", energy } };
    }
    if (command.type === "arm") {
      const apparatus = this.#apparatus();
      apparatus.apparatus.stored = Math.min(
        apparatus.apparatus.capacity,
        apparatus.apparatus.stored + Math.max(0, this.#supply) * apparatus.apparatus.reset
      );
      apparatus.apparatus.armed = true;
      return { what: { type: "arm", energy: apparatus.apparatus.stored } };
    }
    runtime.refuse(`Unknown Quantum Schrift: ${String(command.type)}.`, { relatie: state.naam });
    return false;
  }

  covenant(event, runtime) {
    const command = event.payload;
    const supply = Number(command?.value?.supply);
    if (Number.isFinite(supply) && supply >= 0) {
      const before = this.#supply;
      this.#supply = supply;
      const apparatus = this.#apparatus();
      apparatus.apparatus.stored = Math.min(apparatus.apparatus.capacity, apparatus.apparatus.stored + Math.max(0, supply - before));
      runtime.emit("change", {
        spectrum: "Apparatus",
        what: { quantity: "supply", before, after: supply }
      });
      return { what: { supply } };
    }
    return false;
  }

  read(name) {
    const state = this.#state.get(name);
    if (!state) return null;
    const amplitudes = state.amplitudes ? state.amplitudes.map((amplitude) => ({ ...amplitude })) : null;
    const outcomeProbabilities = amplitudes
      ? [probability(amplitudes[0]), probability(amplitudes[1])]
      : null;
    return {
      naam: state.naam,
      kind: state.kind,
      role: state.role,
      species: state.species,
      leden: [...state.leden],
      plaats: state.plaats ? copy(state.plaats) : null,
      live: state.live,
      stable: state.stable,
      amplitudes,
      outcomeProbabilities,
      pointer: state.pointer,
      phase: state.phase,
      pace: state.pace,
      charge: state.charge,
      mass: state.mass,
      energy: state.energy,
      entanglement: state.entanglement,
      maxEntanglement: state.maxEntanglement,
      coherence: state.coherence,
      records: state.records.map((record) => ({ ...record })),
      rouw: { ...state.rouw },
      rouwCount: state.rouwCount,
      partner: state.partner,
      apparatus: state.apparatus ? copy(state.apparatus) : null,
      bornAt: state.bornAt
    };
  }

  snapshot() {
    const living = [...this.#state.values()].filter((state) => state.live).length;
    const records = [...this.#state.values()].reduce((sum, state) => sum + state.rouwCount, 0);
    return {
      name: OCTAAF,
      living,
      supply: this.#supply,
      noise: this.#noise,
      pairThreshold: PAIR_THRESHOLD_MEGA_EV,
      measurements: this.#stats.measurements,
      scatters: this.#stats.scatters,
      pairs: this.#stats.pairs,
      waits: this.#stats.waits,
      vonken: this.#stats.vonken,
      records,
      accounting: 1 - this.#accountingError,
      environment: {
        records,
        max: Math.max(1, [...this.#state.values()].reduce((sum, state) => sum + state.maxEntanglement, 0))
      }
    };
  }

  save() {
    return {
      id: QuantumWet.id,
      state: Object.fromEntries([...this.#state].map(([name, state]) => [name, copy(state)])),
      nextId: this.#nextId,
      pairCount: this.#pairCount,
      stats: copy(this.#stats),
      supply: this.#supply,
      noise: this.#noise,
      accountingError: this.#accountingError
    };
  }

  restore(saved) {
    this.#state = new Map(Object.entries(saved.state).map(([name, state]) => [name, copy(state)]));
    this.#nextId = saved.nextId;
    this.#pairCount = saved.pairCount;
    this.#stats = copy(saved.stats);
    this.#supply = saved.supply;
    this.#noise = saved.noise;
    this.#accountingError = saved.accountingError;
  }

  #apparatus() {
    return [...this.#state.values()].find((state) => state.role === "apparatus");
  }

  #nucleus() {
    return [...this.#state.values()].find((state) => state.role === "field");
  }

  #partnerOf(name) {
    for (const state of this.#state.values()) {
      if (state.role !== "entanglement" || state.leden.length !== 2) continue;
      if (state.leden.includes(name)) {
        return { relation: state, partner: this.#state.get(state.leden.find((member) => member !== name)) };
      }
    }
    return { relation: null, partner: null };
  }

  #planLook(state, runtime, delay = 0) {
    if (!state.live || !state.amplitudes || !state.autoscatter) return;
    const reach = clamp(this.#octaaf.medium.reach ?? DEFAULTS.reach, 0, 1);
    const period = 0.34 + (1 - reach) * 0.4 + unit(state.id + Math.floor(runtime.moment), 19) * 0.6;
    runtime.schedule({
      kind: "look",
      at: runtime.moment + delay + period / Math.max(0.25, state.pace),
      relatie: state.naam,
      carries: { target: this.#apparatus().naam }
    });
  }

  #scatter(event, runtime) {
    const state = this.#state.get(event.relatie);
    if (!state?.live || !state.amplitudes) return false;
    const target = this.#state.get(event.carries?.target) ?? this.#apparatus();
    const elapsed = Math.max(0, runtime.moment - state.lastLook);
    state.lastLook = runtime.moment;
    state.phase = (state.phase + elapsed * state.pace) % (Math.PI * 2);
    const phase = Math.min(1, elapsed * state.pace) * this.#noise;
    state.amplitudes = normalise(state.amplitudes.map((amplitude, index) => {
      const angle = index ? phase : -phase;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      return {
        re: amplitude.re * cos - amplitude.im * sin,
        im: amplitude.re * sin + amplitude.im * cos
      };
    }));
    const values = this.#octaaf.waarden.scatter;
    this.#accountingError = Math.max(
      this.#accountingError,
      Math.abs(values.doorgang + values.weigering + values.doorbraak - 1)
    );
    const draw = Math.random();
    const outcome = draw < values.doorgang
      ? "Doorgang"
      : draw < values.doorgang + values.weigering
        ? "Weigering"
        : "Doorbraak";
    this.#stats.scatters += 1;
    runtime.emit("meeting", {
      relatie: state.naam,
      other: target.naam,
      what: {
        octaaf: OCTAAF,
        outcome,
        probabilities: { ...values },
        accounting: 1 - this.#accountingError,
        phase: state.phase
      }
    });
    if (outcome === "Doorbraak") {
      runtime.schedule({
        kind: "crossing",
        at: runtime.moment,
        relatie: target.naam,
        carries: { type: "measurement", system: state.naam, outcome }
      });
    }
    this.#planLook(state, runtime);
    return {
      what: {
        octaaf: OCTAAF,
        action: "scattering",
        at: target.naam,
        outcome,
        probabilities: { ...values },
        accounting: 1 - this.#accountingError,
        phase: state.phase
      }
    };
  }

  #reset(event, runtime) {
    const state = this.#state.get(event.relatie);
    if (!state?.apparatus || state.apparatus.armed) return false;
    const refill = Math.max(0, this.#supply) * state.apparatus.reset;
    state.apparatus.stored = Math.min(state.apparatus.capacity, state.apparatus.stored + refill);
    state.apparatus.armed = true;
    runtime.emit("change", {
      relatie: state.naam,
      what: { quantity: "apparatus", before: "Vonk taken", after: "Balans restored", stored: state.apparatus.stored }
    });
    return { what: { action: "reset", apparatus: state.naam } };
  }

  #cross(event, runtime) {
    const command = event.carries ?? {};
    if (command.type === "pair-production") return this.#producePair(event.relatie, command.energy, runtime);
    if (command.type !== "measurement") return false;
    const apparatus = this.#state.get(event.relatie);
    const state = this.#state.get(command.system);
    if (!apparatus?.apparatus || !state?.amplitudes) return false;
    if (!apparatus.apparatus.armed || apparatus.apparatus.stored < apparatus.apparatus.cost) {
      this.#stats.waits += 1;
      runtime.emit("wait", {
        relatie: apparatus.naam,
        other: state.naam,
        what: { cause: "apparatus not armed", supply: apparatus.apparatus.stored }
      });
      return false;
    }
    const p1 = probability(state.amplitudes[1]);
    const branch = Math.random() < p1 ? 1 : 0;
    this.#collapse(state, branch, runtime);
    const { relation, partner } = this.#partnerOf(state.naam);
    if (partner && relation?.role === "entanglement") {
      this.#collapse(partner, 1 - branch, runtime);
      relation.coherence = 0;
      relation.entanglement = 0;
    }
    const before = apparatus.apparatus.stored;
    apparatus.apparatus.stored -= apparatus.apparatus.cost;
    apparatus.apparatus.armed = false;
    apparatus.apparatus.outcome = branch;
    apparatus.records.push({
      of: state.naam,
      branch,
      at: runtime.moment,
      energy: apparatus.apparatus.cost
    });
    apparatus.rouwCount += 1;
    apparatus.rouw[String(branch)] = (apparatus.rouw[String(branch)] ?? 0) + 1;
    if (apparatus.records.length > 24) apparatus.records.shift();
    this.#stats.measurements += 1;
    this.#stats.vonken += 1;
    this.#stats.records += 1;
    runtime.emit("vonk", {
      relatie: apparatus.naam,
      other: state.naam,
      what: {
        action: "measurement",
        branch,
        basis: apparatus.apparatus.basis,
        energy: apparatus.apparatus.cost,
        source: "apparatus",
        before,
        after: apparatus.apparatus.stored
      }
    });
    runtime.schedule({
      kind: "zelf look",
      at: runtime.moment + apparatus.apparatus.resetTime,
      relatie: apparatus.naam
    });
    return { what: { action: "measurement", system: state.naam, branch } };
  }

  #collapse(state, branch, runtime) {
    state.amplitudes = branch
      ? [{ re: 0, im: 0 }, { re: 1, im: 0 }]
      : [{ re: 1, im: 0 }, { re: 0, im: 0 }];
    state.pointer = branch;
    state.coherence = 0;
    state.entanglement = 0;
    const record = { of: state.naam, branch, at: runtime.moment };
    state.records.push(record);
    state.rouwCount += 1;
    state.rouw[String(branch)] = (state.rouw[String(branch)] ?? 0) + 1;
    if (state.records.length > 24) state.records.shift();
    runtime.emit("change", {
      relatie: state.naam,
      other: this.#apparatus().naam,
      what: { quantity: "Eigen", before: "superposition", after: branch, rouw: state.records.length }
    });
  }

  #producePair(relationName, energy, runtime) {
    const field = this.#state.get(relationName) ?? this.#nucleus();
    if (!(energy >= PAIR_THRESHOLD_MEGA_EV)) {
      this.#stats.waits += 1;
      runtime.emit("wait", {
        relatie: field.naam,
        what: {
          cause: "below pair-production threshold",
          energy,
          threshold: PAIR_THRESHOLD_MEGA_EV
        }
      });
      return false;
    }
    const index = ++this.#pairCount;
    const electron = `e−${index}`;
    const positron = `e+${index}`;
    const pair = `Pair${index}`;
    const spread = 0.055 + index * 0.008;
    const base = field.plaats ?? { x: 0.72, y: 0.5 };
    const members = [
      {
        naam: electron,
        kind: "Particle",
        leden: [],
        octaaf: OCTAAF,
        plaats: { x: base.x - spread, y: base.y - spread * 0.35 },
        quantum: {
          role: "quantum",
          species: "electron",
          stable: true,
          amplitudes: [{ re: 1, im: 0 }, { re: 0, im: 0 }],
          pointer: 0,
          charge: -1,
          mass: ELECTRON_REST_MEGA_EV,
          energy: energy / 2,
          entanglement: 0,
          maxEntanglement: Math.log(2),
          coherence: 1,
          partner: null
        }
      },
      {
        naam: positron,
        kind: "Particle",
        leden: [],
        octaaf: OCTAAF,
        plaats: { x: base.x + spread, y: base.y + spread * 0.35 },
        quantum: {
          role: "quantum",
          species: "positron",
          stable: true,
          amplitudes: [{ re: 0, im: 0 }, { re: 1, im: 0 }],
          pointer: 1,
          charge: 1,
          mass: ELECTRON_REST_MEGA_EV,
          energy: energy / 2,
          entanglement: 0,
          maxEntanglement: Math.log(2),
          coherence: 1,
          partner: null
        }
      }
    ];
    for (const member of members) {
      runtime.declare(member);
      const state = quantumState(member, this.#nextId++);
      state.bornAt = runtime.moment;
      this.#state.set(member.naam, state);
      this.#planLook(state, runtime, 0.15 + unit(state.id, 8));
    }
    const duo = {
      naam: pair,
      kind: "Relatie",
      leden: [electron, positron],
      octaaf: OCTAAF,
      quantum: {
        role: "pair",
        species: "electron–positron pair",
        stable: true,
        entanglement: 0,
        maxEntanglement: Math.log(2),
        coherence: 1,
        charge: 0,
        mass: 2 * ELECTRON_REST_MEGA_EV,
        energy
      }
    };
    runtime.declare(duo);
    this.#state.set(pair, quantumState(duo, this.#nextId++));
    this.#stats.pairs += 1;
    runtime.emit("start", {
      relatie: field.naam,
      what: {
        newborns: [electron, positron],
        duo: pair,
        energy,
        threshold: PAIR_THRESHOLD_MEGA_EV,
        charge: 0
      }
    });
    return { what: { action: "pair production", newborns: [electron, positron], energy } };
  }
}

function relationDeclarations(params) {
  const pairs = Math.round(clamp(params.pairs, 1, 4));
  const relations = [];
  const pairNames = [];
  for (let index = 0; index < pairs; index += 1) {
    const a = `γ${index * 2 + 1}`;
    const b = `γ${index * 2 + 2}`;
    pairNames.push([a, b]);
    const x = 0.14 + index * 0.07;
    relations.push({
      naam: a,
      kind: "Particle",
      octaaf: OCTAAF,
      leden: [],
      plaats: { x, y: 0.24 + (index % 2) * 0.13 },
      quantum: {
        role: "quantum",
        species: "photon",
        stable: true,
        amplitudes: [{ re: Math.SQRT1_2, im: 0 }, { re: 0, im: Math.SQRT1_2 }],
        phase: unit(index, 3) * Math.PI * 2,
        pace: 0.9 + unit(index, 4) * 0.3,
        autoscatter: index > 0,
        charge: 0,
        mass: 0,
        entanglement: Math.log(2),
        maxEntanglement: Math.log(2),
        coherence: 1,
        partner: `Bell${index + 1}`
      }
    });
    relations.push({
      naam: b,
      kind: "Particle",
      octaaf: OCTAAF,
      leden: [],
      plaats: { x, y: 0.74 - (index % 2) * 0.13 },
      quantum: {
        role: "quantum",
        species: "photon",
        stable: true,
        amplitudes: [{ re: Math.SQRT1_2, im: 0 }, { re: 0, im: -Math.SQRT1_2 }],
        phase: unit(index, 7) * Math.PI * 2,
        pace: 0.9 + unit(index, 6) * 0.3,
        autoscatter: index > 0,
        charge: 0,
        mass: 0,
        entanglement: Math.log(2),
        maxEntanglement: Math.log(2),
        coherence: 1,
        partner: `Bell${index + 1}`
      }
    });
    relations.push({
      naam: `Bell${index + 1}`,
      kind: "Relatie",
      octaaf: OCTAAF,
      leden: [a, b],
      quantum: {
        role: "entanglement",
        species: "Bell pair",
        stable: true,
        entanglement: Math.log(2),
        maxEntanglement: Math.log(2),
        coherence: 1
      }
    });
  }
  relations.push(
    {
      naam: "Detector",
      kind: "Apparatus",
      octaaf: OCTAAF,
      leden: [],
      plaats: { x: 0.52, y: 0.5 },
      quantum: {
        role: "apparatus",
        species: "metastable detector",
        stable: true,
        pointer: 0,
        charge: 0,
        coherence: 1,
        apparatus: {
          armed: true,
          basis: "z",
          stored: 1,
          capacity: 1,
          cost: 0.16,
          reset: 0.8,
          resetTime: 0.7,
          threshold: 0.16,
          outcome: null
        }
      }
    },
    {
      naam: "Nucleus",
      kind: "Field",
      octaaf: OCTAAF,
      leden: [],
      plaats: { x: 0.79, y: 0.5 },
      quantum: {
        role: "field",
        species: "pair-production field",
        stable: true,
        pointer: 0,
        charge: 1,
        energy: PAIR_THRESHOLD_MEGA_EV,
        coherence: 1
      }
    },
    {
      naam: "e⁻",
      kind: "Particle",
      octaaf: OCTAAF,
      leden: [],
      plaats: { x: 0.76, y: 0.2 },
      quantum: {
        role: "quantum",
        species: "electron",
        stable: true,
        amplitudes: [{ re: 1, im: 0 }, { re: 0, im: 0 }],
        pointer: 0,
        phase: 0,
        charge: -1,
        mass: ELECTRON_REST_MEGA_EV,
        coherence: 1
      }
    },
    {
      naam: "u₁",
      kind: "Particle",
      octaaf: OCTAAF,
      leden: [],
      plaats: { x: 0.76, y: 0.78 },
      quantum: { role: "confined", species: "up quark", stable: true, pointer: 0, charge: 2 / 3, coherence: 1 }
    },
    {
      naam: "u₂",
      kind: "Particle",
      octaaf: OCTAAF,
      leden: [],
      plaats: { x: 0.84, y: 0.82 },
      quantum: { role: "confined", species: "up quark", stable: true, pointer: 0, charge: 2 / 3, coherence: 1 }
    },
    {
      naam: "d",
      kind: "Particle",
      octaaf: OCTAAF,
      leden: [],
      plaats: { x: 0.88, y: 0.72 },
      quantum: { role: "confined", species: "down quark", stable: true, pointer: 1, charge: -1 / 3, coherence: 1 }
    },
    {
      naam: "Proton",
      kind: "Composite",
      octaaf: OCTAAF,
      leden: ["u₁", "u₂", "d"],
      quantum: {
        role: "composite",
        species: "proton",
        stable: true,
        charge: 1,
        mass: 938.27,
        entanglement: 0,
        coherence: 1
      }
    }
  );
  return relations;
}

export class QuantumField {
  constructor(options = {}) {
    this.P = { ...DEFAULTS, ...(options.params ?? {}) };
    this.W = options.width || 900;
    this.H = options.height || 600;
    this.layout = options.seed || 1;
    this.declared = {
      octaven: [{
        naam: OCTAAF,
        wet: QuantumWet,
        spectra: ["Pointer"],
        vervorming: { shape: "normal" },
        waarden: {
          supply: this.P.supply,
          noise: this.P.noise,
          scatter: { doorgang: 0.48, weigering: 0.34, doorbraak: 0.18 }
        },
        medium: { naam: "Detector environment", axes: ["x", "y"], speed: 1, reach: this.P.reach }
      }],
      relaties: relationDeclarations(this.P)
    };
    this.veld = Veld.open(this.declared);
    this.records = [];
    this.veld.onRecord((record) => this.records.push(record));
    this.t = 0;
    this.nodes = [];
    this.duos = [];
    this.composites = [];
    this.views = new Map();
    this.looks = [];
    this.events = [];
    this.nextViewId = 1;
    this.stats = { scatters: 0, measurements: 0, pairs: 0, waits: 0, vonken: 0, records: 0 };
    this.reset();
  }

  reset() {
    this.t = this.veld.moment;
    this.halted = null;
    this.sync(0);
    this.records = [];
  }

  get snapshot() {
    return this.veld.read().octaven[OCTAAF].snapshot;
  }

  get base() {
    return 1;
  }

  get warmte() {
    return this.snapshot?.supply ?? 0;
  }

  advance(dt) {
    try {
      this.veld.advanceTo(this.t + dt);
      this.t = this.veld.moment;
      this.unread = (this.unread ?? 0) + dt;
    } catch (error) {
      this.halted = error.message;
      this.t = this.veld.moment;
    }
  }

  settle() {
    const dt = this.unread ?? 0;
    this.unread = 0;
    this.sync(dt);
    this.translate();
  }

  sync(dt) {
    const read = this.veld.read();
    const relations = read.relaties;
    const liveNames = new Set(Object.keys(relations));
    for (const [name, relation] of Object.entries(relations)) {
      if (relation.leden.length === 0) this.#syncNode(relation);
      else if (relation.leden.length === 2) this.#syncDuo(relation);
      else this.#syncComposite(relation);
    }
    for (const view of this.views.values()) {
      if (!liveNames.has(view.name) && view.state === "live") view.state = "gone";
      if (view.kind === "node") view.duos = view.relationNames
        .map((relationName) => this.views.get(relationName))
        .filter((relation) => relation?.kind === "duo");
    }
    this.nodes = [...this.views.values()].filter((view) => view.kind === "node" && view.state !== "gone");
    this.duos = [...this.views.values()].filter((view) => view.kind === "duo" && view.state !== "gone");
    this.composites = [...this.views.values()].filter((view) => view.kind === "composite");
    this.#place(dt);
  }

  #syncNode(relation) {
    let node = this.views.get(relation.naam);
    if (!node) {
      node = {
        kind: "node",
        id: this.nextViewId++,
        name: relation.naam,
        state: "live",
        hx: relation.plaats.x,
        hy: relation.plaats.y,
        x: 0,
        y: 0,
        dx: 0,
        dy: 0,
        r: 0,
        R: 0,
        born: relation.bornAt,
        fade: 0,
        flash: 0,
        lookPulse: 0,
        relationNames: [],
        history: []
      };
      this.views.set(node.name, node);
    }
    node.read = relation;
    node.species = relation.species;
    node.role = relation.role;
    node.charge = relation.charge;
    node.mass = relation.mass;
    node.energy = relation.energy;
    node.amplitudes = relation.amplitudes;
    node.outcomeProbabilities = relation.outcomeProbabilities;
    node.pointer = relation.pointer;
    node.phase = relation.phase;
    node.entanglement = relation.entanglement;
    node.maxEntanglement = relation.maxEntanglement;
    node.coherence = relation.coherence;
    node.stable = relation.stable;
    node.partner = relation.partner;
    node.apparatus = relation.apparatus;
    node.rouwCount = relation.rouwCount;
    node.rouwByBranch = relation.rouw;
    const probabilities = relation.outcomeProbabilities ?? [0.5, 0.5];
    node.e = {
      x0: probabilities[1] ?? 0,
      t0: this.t,
      target: probabilities[1] ?? 0,
      T: 1,
      th: 0.5,
      n: relation.pointer === null ? 0 : 1,
      wait: null,
      ver: 0
    };
    node.zs = { n: relation.coherence > 0 ? 1 : 0 };
    node.th = 0.5;
    node.yS = relation.entanglement;
    node.vol = clamp(relation.coherence, 0, 1) * 0.3;
    node.S = 0.1;
    node.eS = probabilities[1] ?? 0;
    node.energie = relation.energy;
    node.z = relation.entanglement;
    node.tijd = relation.pace;
    node.Lhat = relation.coherence;
    node.eta = Math.max(0, 1 - relation.coherence);
    node.aim = null;
    node.rouw = relation.records.map((record, index) => ({
      name: record.of,
      y: 1,
      ang: (index + 1) * 2.399963229728653
    }));
    node.history.push({ t: this.t, phase: node.phase });
    while (node.history.length > 80) node.history.shift();
    node.relationNames = Object.values(this.veld.read().relaties)
      .filter((candidate) => candidate.leden.includes(node.name))
      .map((candidate) => candidate.naam);
  }

  #syncDuo(relation) {
    let duo = this.views.get(relation.naam);
    if (!duo) {
      duo = {
        kind: "duo",
        id: this.nextViewId++,
        name: relation.naam,
        state: "live",
        flash: 0,
        lookPulse: 0,
        born: 0,
        gap: 0
      };
      this.views.set(duo.name, duo);
    }
    duo.read = relation;
    duo.a = this.views.get(relation.leden[0]);
    duo.b = this.views.get(relation.leden[1]);
    duo.role = relation.role;
    duo.entanglement = relation.entanglement;
    duo.maxEntanglement = relation.maxEntanglement;
    duo.coherence = relation.coherence;
    duo.charge = relation.charge;
    duo.mass = relation.mass;
    duo.energy = relation.energy;
    duo.bound = relation.role === "entanglement" && duo.coherence > 0;
    duo.y = relation.entanglement;
    duo.e = {
      x0: relation.coherence,
      t0: this.t,
      target: relation.coherence,
      T: 1,
      th: 0.5,
      n: relation.coherence > 0 ? 1 : 0,
      wait: null,
      ver: 0
    };
    duo.traj = relation.role === "entanglement" ? "↔" : "·";
  }

  #syncComposite(relation) {
    let composite = this.views.get(relation.naam);
    if (!composite) {
      composite = { kind: "composite", id: this.nextViewId++, name: relation.naam, members: [], state: "live" };
      this.views.set(composite.name, composite);
    }
    composite.read = relation;
    composite.members = relation.leden.map((member) => this.views.get(member)).filter(Boolean);
    composite.coherence = relation.coherence;
  }

  translate() {
    const records = this.records;
    this.records = [];
    for (const record of records) {
      const owner = record.relatie ? this.views.get(record.relatie) : null;
      const other = record.other ? this.views.get(record.other) : null;
      const what = record.what ?? {};
      switch (record.kind) {
        case "look": {
          this.stats.scatters += 1;
          const target = other ?? (what.at ? this.views.get(what.at) : null);
          if (owner && target) {
            owner.lookPulse = 1;
            this.looks.push({ from: owner, to: target, t: record.moment, outcome: what.outcome });
          }
          this.events.push({ kind: "scattering", owner, other: target, outcome: what.outcome, accounting: what.accounting });
          break;
        }
        case "meeting":
          break;
        case "vonk": {
          this.stats.vonken += 1;
          this.stats.measurements += 1;
          if (owner) owner.flash = 1;
          if (other) other.flash = 1;
          this.events.push({ kind: "measurement", owner, other, branch: what.branch, energy: what.energy });
          break;
        }
        case "start": {
          this.stats.pairs += 1;
          this.events.push({
            kind: "pair",
            owner,
            nodes: (what.newborns ?? []).map((name) => this.views.get(name)).filter(Boolean),
            duo: this.views.get(what.duo),
            energy: what.energy,
            threshold: what.threshold
          });
          break;
        }
        case "wait":
          this.stats.waits += 1;
          this.events.push({ kind: "wait", owner, what });
          break;
        case "change":
          if (what.quantity === "Eigen") this.stats.records += 1;
          break;
        default:
          break;
      }
    }
    this.looks = this.looks.filter((look) => look.t > this.t - 1.8);
  }

  live() {
    return this.nodes.filter((node) => node.role === "quantum" || node.role === "confined" || node.role === "apparatus" || node.role === "field").length;
  }

  closure() {
    return 1 - (this.snapshot?.accounting ?? 1);
  }

  setSize(width, height) {
    this.W = width;
    this.H = height;
    this.#place(0);
  }

  frame() {
    const margin = 0.055;
    const scale = Math.min(this.W / (1 + 2 * margin), this.H / (1 + 2 * margin));
    return {
      s: scale,
      ox: (this.W - scale) / 2,
      oy: (this.H - scale) / 2
    };
  }

  #place(dt) {
    const frame = this.frame();
    const size = Math.min(this.W, this.H);
    const ease = dt > 0 ? 1 - Math.exp(-dt / 0.8) : 1;
    for (const node of this.nodes) {
      const phase = Number.isFinite(node.phase) ? node.phase : 0;
      const wobble = node.role === "confined" ? 0.005 : node.role === "apparatus" ? 0.002 : 0.009;
      const tx = Math.sin(this.t * 0.5 + phase + node.id) * wobble;
      const ty = Math.cos(this.t * 0.35 + phase - node.id) * wobble;
      node.dx += (tx - node.dx) * ease;
      node.dy += (ty - node.dy) * ease;
      node.x = frame.ox + frame.s * (node.hx + node.dx);
      node.y = frame.oy + frame.s * (node.hy + node.dy);
      const entropy = clamp(node.entanglement / Math.max(node.maxEntanglement, 1e-9), 0, 1);
      node.r = node.role === "apparatus"
        ? size * 0.025
        : size * (0.012 + 0.01 * entropy);
      node.R = node.r + size * (0.012 + Math.min(node.rouw.length, 20) * 0.002);
      node.lookPulse = Math.max(0, node.lookPulse - dt * 3.5);
      node.flash = Math.max(0, node.flash - dt * 2.6);
    }
    for (const duo of this.duos) {
      if (!duo.a || !duo.b) continue;
      duo.x = (duo.a.x + duo.b.x) / 2;
      duo.y = (duo.a.y + duo.b.y) / 2;
      duo.flash = Math.max(0, duo.flash - dt * 2.4);
    }
  }

  nodeAt(x, y) {
    let best = null;
    let distance = Infinity;
    for (const node of this.nodes) {
      const candidate = Math.hypot(node.x - x, node.y - y);
      if (candidate < Math.max(node.R, 14) && candidate < distance) {
        distance = candidate;
        best = node;
      }
    }
    return best;
  }

  duoAt(x, y) {
    let best = null;
    let distance = 10;
    for (const duo of this.duos) {
      if (!duo.a || !duo.b) continue;
      const dx = duo.b.x - duo.a.x;
      const dy = duo.b.y - duo.a.y;
      const length2 = dx * dx + dy * dy || 1;
      const amount = Math.max(0, Math.min(1, ((x - duo.a.x) * dx + (y - duo.a.y) * dy) / length2));
      const candidate = Math.hypot(duo.a.x + amount * dx - x, duo.a.y + amount * dy - y);
      if (candidate < distance) {
        distance = candidate;
        best = duo;
      }
    }
    return best;
  }

  groups() {
    return this.composites.map((composite) => ({ members: composite.members, name: composite.name }));
  }

  delta(to, from) {
    const distance = Math.hypot(to.hx - from.hx, to.hy - from.hy);
    return distance / Math.max(0.001, this.declared.octaven[0].medium.speed);
  }

  phaseAt(node, moment) {
    if (!node.history?.length) return node.phase ?? 0;
    for (let index = node.history.length - 1; index >= 0; index -= 1) {
      if (node.history[index].t <= moment) return node.history[index].phase;
    }
    return node.history[0].phase;
  }

  past(node, moment) {
    return this.phaseAt(node, moment) > Math.PI ? 1 : 0;
  }

  greep(node) {
    return node?.entanglement ?? 0;
  }

  schrift(node) {
    return this.measure(node);
  }

  setSun(supply) {
    this.setSupply(supply);
  }

  partner(duo, node) {
    return duo.a === node ? duo.b : duo.a;
  }

  duoOf(a, b) {
    return this.duos.find(
      (duo) => (duo.a === a && duo.b === b) || (duo.a === b && duo.b === a)
    ) ?? null;
  }

  measure(node) {
    if (!node || node.role === "confined" || node.role === "apparatus" || node.role === "field") return false;
    this.veld.write({ relatie: node.name, value: { type: "measure" } });
    return true;
  }

  scatter(node) {
    if (!node?.amplitudes) return false;
    this.veld.write({ relatie: node.name, value: { type: "scatter" } });
    return true;
  }

  arm() {
    this.veld.write({ relatie: "Detector", value: { type: "arm" } });
  }

  pair(energy = PAIR_THRESHOLD_MEGA_EV * 1.04) {
    this.veld.write({ relatie: "Nucleus", value: { type: "pair", energy } });
  }

  setSupply(supply) {
    this.P.supply = supply;
    this.veld.covenant({ octaaf: OCTAAF, value: { supply } });
  }
}
