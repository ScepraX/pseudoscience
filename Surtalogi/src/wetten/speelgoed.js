import { OpeningRefusedError, InvariantViolationError } from "../errors.js";
import { Vervorming } from "../vervorming.js";
import { Wet } from "../wet.js";
import { ARITHMETIC_EPSILON, CompensatedSum } from "../math.js";
import {
  bindingEnergie,
  bindingRead,
  bindingStanding,
  closeEcho,
  crossingMoment,
  echoAlpha,
  eigenMotion,
  eigenValueAt,
  energyHeld,
  fadeDiepte,
  fadeGewenning,
  growDiepte,
  growGewenning,
  learnTrouw,
  lookClaim,
  marge,
  mediumYield,
  pole,
  positivePart,
  quantaIn,
  QUANTUM_HAIR,
  tijd,
  vonkParts,
  weightedCrossingMoment,
  wijk,
  zinStrength
} from "../formulas.js";
import { validateSpeelgoedOpening } from "./speelgoed-validation.js";
import { bendBeweging, plaatsOn, readAcross } from "../medium-course.js";

function copy(value) {
  return JSON.parse(JSON.stringify(value));
}

function setOwn(object, name, value) {
  Object.defineProperty(object, name, {
    value,
    enumerable: true,
    configurable: true,
    writable: true
  });
}

function dictionary(value) {
  return Object.assign(Object.create(null), value ?? {});
}

// The Relaties a Wet holds, in the order they entered the Veld: the book's
// order (Formal Structure §XIX, One moment, one order).
class BookOrder extends Map {
  #order = new Map();
  #next = 0;

  set(key, value) {
    if (!this.#order.has(key)) this.#order.set(key, this.#next++);
    return super.set(key, value);
  }

  delete(key) {
    this.#order.delete(key);
    return super.delete(key);
  }

  // The names given, in the book's order.
  inOrder(names) {
    if (names.size === 0) return [];
    const present = [...names].filter((name) => this.has(name));
    if (present.length > 1) present.sort((a, b) => this.#order.get(a) - this.#order.get(b));
    return present;
  }
}

export const STALE_SWEEP = 4096;

// Whole Quanta among shares: one to each first, then the rest by each share,
// the largest remainders taking what the floors leave, the earlier first.
function apportion(quanta, shares) {
  const rest = quanta - shares.length;
  const ideal = shares.map((share) => rest * share);
  const counts = ideal.map((value) => Math.floor(value));
  let left = rest - counts.reduce((sum, count) => sum + count, 0);
  const order = ideal
    .map((value, index) => ({ index, remainder: value - Math.floor(value) }))
    .sort((a, b) => b.remainder - a.remainder || a.index - b.index);
  for (const { index } of order) {
    if (left <= 0) break;
    counts[index] += 1;
    left -= 1;
  }
  return counts.map((count) => count + 1);
}

function sign(value) {
  return value > 0 ? 1 : value < 0 ? -1 : 0;
}

const NO_AIM = Object.freeze({ moment: -Number.MAX_VALUE, naam: null });

export class SpeelgoedWet extends Wet {
  static id = "surtalogi.speelgoed";
  static capabilities = Object.freeze({
    spectra: "multiple, each with its own Zin, Echoes, Gewenning and Diepte",
    topology: "seeded Solo/Duo graph",
    warmte: "kept inside each binding; a declared Medium field or outside supply is traded at crossings",
    courses: "a Solo's Plaats held as its course where its Medium carries courses, bent by the Trek of every Lid at each of its looks",
    forming: "a Duo forms where two Zins answer, its Trouw at y⁰, where the Octaaf declares vorming; otherwise the Veld halts with a refusal",
    einde: "a Relatie ends at a Vonk of its own that leaves it unable to hold; every Relatie it ends leaves its Rouw",
    scheiding: "a Duo parts where both withdraw their Zin, each while it still reads the other's aim",
    lack: "a parting takes what it lacks from the bonds its Leden hold outside it, and waits, bound, where they cannot give it",
    start: "a Winst past the Vol pole bears a newborn for each θ_new of its excess, bound to each parent by its share and carried by the one that binds it most; no Relatie of a Duo's Leden and their newborn is formed",
    turning: "where no Solo lives, the Veld turns: it records what Stilte carries, its Zelf-Rouw, for a next Veld to open with as its first Solos' Trouw",
    rouw: "kept by each Partner, settling to the last signals and then moving by its keeper's Vervorming alone; what reads alike is one; it leans its keeper's Zelf",
    zelfRouw: "an ended holder's Zelf-Rouw rests in the Medium's Warmte, one of each sign, and a forming binds of it by the share of that Warmte it takes in",
    nesting: "unsupported by this Wet",
    reinkarnatie: "an ended holder leaves Zelf-Rouw in the Medium, and a later forming binds its share",
    gevoelen: "unsupported by this Wet",
    brein: "unsupported by this Wet",
  });

  #octaaf;
  #state = new BookOrder();
  // Relaties that may wait on Warmte for a crossing, or for a wear: a
  // superset, kept as they begin to wait and pruned where they no longer do.
  #hungry = new Set();
  #wearWaiting = new Set();
  #replans = 0;
  #pairByMembers = new Map();
  #noise;
  // Formal Structure §VI, The supply: the Warmte inside each binding, kept by
  // the Relatie that holds its Trouw.
  #inside = new Map();
  #bindingBase = new Map();
  #base = 0;
  #ledger = new Map();
  #maximumDelay = 0;
  #statistics = {};
  #moved = new Set();
  #now = 0;
  // The Warmte the Medium keeps outside every binding, and the Zelf-Rouw
  // resting in it, one of each sign of Trouw.
  // Formal Structure §VI, Where it stands: the Medium keeps its Warmte at the
  // Plaatsen its own Leden stand, stretch by stretch. A Medium declared with
  // no field is one stretch.
  #cells = new Map();
  #fieldOf = null;
  #spatialCells = new Map();
  #spatialOverflow = new Set();
  #spatialDirty = true;
  #gravitating = new Set();
  #gift = 0;
  #giftIn = new CompensatedSum();
  #takenUp = new CompensatedSum();
  #ended = [];
  #formed = new Map();
  #births = 0;
  #turned = null;

  constructor(octaaf) {
    super();
    this.#octaaf = octaaf;
  }

  // Its Quantum, y_q: the least Trouw a Vonk of its Relaties moves.
  get #yq() {
    return this.#octaaf.waarden.yq;
  }

  validateOpening(runtime, relaties) {
    const result = validateSpeelgoedOpening(this.#octaaf, relaties);
    this.#pairByMembers = result.pairByMembers;
  }

  open(runtime) {
    const moment = runtime.moment;
    this.#now = moment;
    let id = 0;
    const solos = runtime.relaties().filter((relatie) => relatie.leden.length === 0).length;
    for (const declaration of runtime.relaties()) {
      id += 1;
      const state = {
        bore: 0,
        carried: null,
        id,
        naam: declaration.naam,
        kind: declaration.kind,
        leden: [...declaration.leden],
        lidVan: [],
        octaaf: declaration.octaaf,
        plaats: declaration.plaats ? { ...declaration.plaats } : null,
        waarden: copy(declaration.waarden),
        spectra: Object.create(null),
        state: "live",
        born: moment,
        tijd: declaration.waarden.t0,
        tijdInherited: declaration.waarden.t0,
        lastZelfLook: moment,
        lookVersion: 0,
        zelfLookVersion: 0,
        nextLook: null,
        nextZelfLook: null,
        course: this.#octaaf.medium.course && declaration.leden.length === 0
          ? [{ t: moment, plaats: { ...declaration.plaats }, koers: { ...declaration.koers } }]
          : null,
        massa: declaration.massa ?? null,
        lastBend: moment,
        owed: Object.create(null),
        first: Object.create(null),
        rouw: []
      };
      for (const spectrumName of this.#octaaf.spectra) {
        // Schrift I §IV.3: a Veld that opens from a turning begins with the
        // old one's Rouw as its Trouw, shared evenly among its first Solos.
        // Each share is given in whole Quanta: the part below one stays in Stilte.
        const share = declaration.leden.length === 0 && solos > 0
          ? (this.#octaaf.stilte?.[spectrumName] ?? 0) / solos
          : 0;
        const carried = Math.sign(share) * quantaIn(share, this.#yq) * this.#yq;
        const values = { ...declaration.spectra[spectrumName], trouw: declaration.spectra[spectrumName].trouw + carried };
        const initialEigen = declaration.leden.length === 0 ? values.eigen : 0;
        const motion = eigenMotion(
          initialEigen,
          values.drempel,
          initialEigen > values.drempel ? 1 : 0
        );
        motion.t0 = moment;
        const zelf = eigenMotion(
          values.zelfEigen,
          0.5 * values.trouw,
          values.zelfEigen > 0.5 * values.trouw ? 1 : 0
        );
        zelf.t0 = moment;
        const sides = copy(values.zijden ?? {});
        for (const side of Object.values(sides)) side.lastLook = moment;
        setOwn(state.spectra, spectrumName, {
          naam: spectrumName,
          motion,
          history: [{ ...motion }],
          target: initialEigen,
          zelf,
          zelfEcho: values.zelfEcho,
          leeg: values.leeg,
          trouw: values.trouw,
          joined: values.joined,
          born: { leeg: values.leeg, trouw: values.trouw },
          eta: 0,
          wijk: 0,
          wearWait: null,
          sides,
          // Formal Structure §II: a Relatie holds its aim on each Spectrum.
          aim: null,
          aimHistory: [{ ...NO_AIM }]
        });
      }
      this.#state.set(state.naam, state);
    }

    for (const state of this.#state.values()) {
      for (const lid of state.leden) this.#state.get(lid).lidVan.push(state.naam);
    }
    this.#noise = new Vervorming();
    // Formal Structure §VI, Where it stands: a Veld opens even, every inside
    // holding the Warmte its Medium declares at the opening temperature.
    for (const state of this.#state.values()) {
      const sum = new CompensatedSum();
      sum.add(this.#octaaf.medium.warmte);
      this.#inside.set(state.naam, sum);
    }
    this.#openMedium(moment);
    this.#rebuildGravitating();
    this.#maximumDelay = this.#computeMaximumDelay();
    if (!Number.isFinite(this.#maximumDelay)) {
      throw new OpeningRefusedError(
        `${this.#octaaf.naam}: the Medium cannot represent the Vertraging between its opening Plaatsen.`,
        { code: "INVALID_MEDIUM" }
      );
    }
    this.#tijdAll(runtime, false);
    for (const state of this.#state.values()) {
      if (state.leden.length === 2) {
        for (const spectrum of Object.values(state.spectra)) {
          const eigen = this.#relatieEigenValue(state, spectrum, moment);
          spectrum.motion.x0 = eigen;
          spectrum.motion.target = eigen;
          spectrum.motion.n = eigen > spectrum.motion.th ? 1 : 0;
          spectrum.history = [];
        }
      }
    }
    for (const state of this.#state.values()) {
      for (const spectrum of Object.values(state.spectra)) {
        this.#anchor(state, spectrum, runtime);
      }
      this.#planLook(state, runtime);
      this.#planZelfLook(state, runtime);
    }
    for (const state of this.#state.values()) {
      this.#bindingBase.set(
        state.naam,
        this.#bindingTotal(state) + this.#insideOf(state.naam)
      );
    }
    this.#base = this.#energy() + this.#warmteTotal() + this.#mediumTotal();
    runtime.emit("change", {
      what: { quantity: "Telraam.base", before: null, after: this.#base }
    });
  }

  handle(event, runtime) {
    this.#now = runtime.moment;
    const state = this.#state.get(event.relatie);
    if (!state || state.state !== "live") return false;
    switch (event.kind) {
      case "look":
        if (state.lookVersion !== event.version) return false;
        this.#noise.takeCount();
        const at = this.#look(state, runtime);
        return { what: { draws: this.#noise.takeCount(), at } };
      case "zelf look":
        if (state.zelfLookVersion !== event.version) return false;
        this.#noise.takeCount();
        this.#zelfLook(state, runtime);
        return { what: { draws: this.#noise.takeCount() } };
      case "crossing":
        return this.#cross(state, event, runtime);
      case "switch":
        return false;
      default:
        throw new InvariantViolationError(
          `SpeelgoedWet cannot handle event kind ${event.kind}.`
        );
    }
  }

  write(event, runtime) {
    this.#now = runtime.moment;
    const state = this.#state.get(event.relatie);
    if (!state || state.state !== "live") {
      return runtime.refuse(`Schrift names no live Relatie: ${event.relatie}.`, {
        relatie: event.relatie
      });
    }
    if (state.leden.length === 2) {
      return runtime.refuse(
        "A Schrift cannot replace a Duo's Eigen; its Eigen is read from its Leden.",
        { relatie: state.naam, code: "UNSUPPORTED_DUO_SCHRIFT" }
      );
    }
    if (state.course && event.carries && typeof event.carries === "object") {
      return this.#writeCourse(state, event, runtime);
    }
    if (!state.course && state.plaats && event.carries && typeof event.carries === "object") {
      return this.#writePlaats(state, event, runtime);
    }
    if (typeof event.carries !== "number" || !Number.isFinite(event.carries)) {
      return runtime.refuse("A Schrift value must be a finite number.", {
        relatie: event.relatie,
        code: "INVALID_SCHRIFT"
      });
    }
    if (!event.spectrum || !state.spectra[event.spectrum]) {
      return runtime.refuse(
        `Schrift names no Spectrum on ${event.relatie}: ${event.spectrum}.`,
        { relatie: event.relatie, spectrum: event.spectrum }
      );
    }
    const spectrum = state.spectra[event.spectrum];
    const before = eigenValueAt(spectrum.motion, runtime.moment);
    spectrum.motion.x0 = before + event.carries;
    spectrum.motion.t0 = runtime.moment;
    spectrum.motion.version += 1;
    this.#rememberMotion(state, spectrum, runtime);
    this.#change(runtime, state, spectrum, "Eigen", before, before + event.carries);
    // A Schrift moves the Eigen of its Relatie, so every Relatie whose Eigen
    // is read from it moves with it.
    for (const name of [state.naam, ...state.lidVan]) {
      const relation = this.#state.get(name);
      for (const each of Object.values(relation.spectra)) {
        if (each.naam === spectrum.naam) {
          if (relation === state) this.#planCrossing(state, spectrum, runtime);
          else this.#anchor(relation, each, runtime);
        }
      }
    }
    return true;
  }

  // Formal Structure §XV, A covenant declares what the Veld holds: a value it
  // declares is one an Octaaf holds, read by every event from that moment.
  // What a God it relies on gives is such a value: how strongly its sun
  // shines on the Medium.
  covenant(event, runtime) {
    this.#now = runtime.moment;
    const gift = event.payload?.god?.gift;
    if (!this.#fieldOf || typeof gift !== "number" || !Number.isFinite(gift) || gift < 0) {
      return runtime.refuse(
        "This Wet takes one covenant: { god: { gift } }, a finite gift at or above zero, where its Medium holds a field.",
        { code: "UNSUPPORTED_COVENANT" }
      );
    }
    for (const cell of this.#cells.values()) this.#meet(cell, runtime.moment);
    const before = this.#gift;
    this.#gift = gift;
    runtime.emit("change", { what: { quantity: "gift", before, after: gift } });
    return true;
  }

  read(name, runtime) {
    this.#now = runtime.moment;
    const state = this.#state.get(name);
    if (!state) {
      throw new InvariantViolationError(`No state for Relatie ${name}.`);
    }
    const spectra = {};
    for (const spectrum of Object.values(state.spectra)) {
      setOwn(spectra, spectrum.naam, {
        eigen: this.#relatieEigenValue(state, spectrum, runtime.moment),
        pole: spectrum.motion.n,
        drempel: spectrum.motion.th,
        bindingRead: this.#bindingRead(state, spectrum),
        bindingStanding: this.#bindingStanding(state, spectrum),
        trouw: spectrum.trouw,
        joined: spectrum.joined,
        leeg: spectrum.leeg,
        zelfEigen: eigenValueAt(spectrum.zelf, runtime.moment),
        zelfPole: spectrum.zelf.n,
        zelfEcho: spectrum.zelfEcho,
        zin: spectrum.aim,
        ...(state.leden.length === 2 ? { sides: copy(spectrum.sides) } : {}),
        eta: spectrum.eta,
        wijk: spectrum.wijk,
        energie: this.#bindingEnergieOf(state, spectrum),
        wait: spectrum.motion.wait ?? spectrum.zelf.wait ??
          (spectrum.wearWait ? "hunger" : null)
      });
    }
    return {
      naam: state.naam,
      kind: state.kind,
      octaaf: state.octaaf,
      state: state.state,
      leden: [...state.leden],
      lidVan: [...state.lidVan],
      plaats: state.plaats ? { ...state.plaats } : null,
      tijd: state.tijd,
      trek: this.#trek(state),
      greep: this.#greep(state),
      diepte: this.#depth(state),
      warmte: this.#insideOf(state.naam),
      bore: state.bore ?? 0,
      carriedBy: state.carried ?? null,
      temperature: this.#temperatureAt(state),
      ...(state.course ? {
        plaats: this.#plaatsOf(state),
        koers: { ...this.#courseOf(state).koers },
        massa: this.#massa(state)
      } : {}),
      spectra,
      rouw: state.rouw.map((rouw) => copy(rouw))
    };
  }

  snapshot(runtime) {
    this.#now = runtime.moment;
    const energie = this.#energy();
    const warmte = this.#warmteTotal();
    return {
      capabilities: { ...SpeelgoedWet.capabilities },
      energie,
      warmte,
      outside: this.#mediumTotal(),
      zelfRouw: this.#restingTotal(),
      field: this.#fieldOf ? {
        size: this.#fieldOf.size,
        extent: this.#fieldOf.extent,
        capacity: this.#fieldOf.capacity,
        gift: this.#gift,
        cells: [...this.#cells].map(([key, cell]) => [key, this.#warmteNow(cell)])
      } : null,
      turned: this.#turned ? copy(this.#turned) : null,
      telraam: this.#base,
      given: this.#giftIn.value,
      takenUp: this.#takenUp.value,
      closure: energie + warmte + this.#mediumTotal() - this.#base - this.#giftIn.value + this.#takenUp.value,
      maximumDelay: this.#maximumDelay,
      statistics: { ...this.#statistics }
    };
  }

  save() {
    const sums = (map) => Object.fromEntries(
      [...map].map(([key, sum]) => [key, sum.save()])
    );
    return {
      id: SpeelgoedWet.id,
      inside: sums(this.#inside),
      cells: [...this.#cells].map(([key, cell]) => [key, { sum: cell.sum.save(), lastMet: cell.lastMet, rest: cell.rest }]),
      gift: this.#gift,
      giftIn: this.#giftIn.save(),
      takenUp: this.#takenUp.save(),
      ended: copy(this.#ended),
      formed: Object.fromEntries(this.#formed),
      births: this.#births,
      turned: this.#turned,
      bindingBase: Object.fromEntries(this.#bindingBase),
      base: this.#base,
      ledger: sums(this.#ledger),
      maximumDelay: this.#maximumDelay,
      statistics: { ...this.#statistics },
      state: [...this.#state.values()].map((state) => copy(state))
    };
  }

  restore(saved, runtime) {
    if (
      !saved ||
      saved.id !== SpeelgoedWet.id ||
      !Array.isArray(saved.state) ||
      !saved.inside ||
      !saved.bindingBase
    ) {
      throw new OpeningRefusedError("Invalid SpeelgoedWet save.", {
        code: "INVALID_SAVE"
      });
    }
    const sums = (object) => new Map(
      Object.entries(object ?? {}).map(([key, value]) => {
        const sum = new CompensatedSum();
        sum.restore(value);
        return [key, sum];
      })
    );
    this.#noise = new Vervorming();
    this.#inside = sums(saved.inside);
    this.#fieldOf = this.#octaaf.medium.field ?? null;
    this.#cells = new Map((saved.cells ?? []).map(([key, cell]) => {
      const sum = new CompensatedSum();
      sum.restore(cell.sum);
      const rest = copy(cell.rest);
      for (const sign of ["positive", "negative"]) {
        if (rest?.[sign]) rest[sign].spectra = dictionary(rest[sign].spectra);
      }
      return [key, { sum, lastMet: cell.lastMet, rest }];
    }));
    this.#gift = saved.gift ?? 0;
    this.#giftIn = new CompensatedSum();
    if (saved.giftIn) this.#giftIn.restore(saved.giftIn);
    this.#takenUp = new CompensatedSum();
    if (saved.takenUp) this.#takenUp.restore(saved.takenUp);
    this.#ended = copy(saved.ended ?? []);
    this.#formed = new Map(Object.entries(saved.formed ?? {}));
    this.#births = saved.births ?? 0;
    this.#turned = saved.turned ?? null;
    this.#bindingBase = new Map(Object.entries(saved.bindingBase));
    this.#base = saved.base;
    this.#ledger = sums(saved.ledger);
    this.#maximumDelay = saved.maximumDelay;
    this.#statistics = { ...saved.statistics };
    this.#state = new BookOrder();
    for (const state of saved.state) this.#state.set(state.naam, copy(state));
    for (const state of this.#state.values()) {
      state.spectra = dictionary(state.spectra);
      state.owed = dictionary(state.owed);
      state.first = dictionary(state.first);
      for (const kept of Object.values(state.first)) kept.spectra = dictionary(kept.spectra);
      for (const rouw of state.rouw) rouw.spectra = dictionary(rouw.spectra);
      for (const spectrum of Object.values(state.spectra)) {
        if (spectrum.sides) spectrum.sides = dictionary(spectrum.sides);
        if (spectrum.withdrawn) spectrum.withdrawn = dictionary(spectrum.withdrawn);
      }
      if (state.leden.length === 2 && state.state === "live") {
        this.#pairByMembers.set([...state.leden].sort().join("\0"), state.naam);
      }
    }
    this.#rebuildGravitating();
    this.#hungry = new Set([...this.#state.values()]
      .filter((state) => state.state === "live" && this.#waitsOnWarmte(state)).map((state) => state.naam));
    this.#wearWaiting = new Set([...this.#state.values()]
      .filter((state) => state.state === "live" && Object.values(state.spectra).some((spectrum) => spectrum.wearWait))
      .map((state) => state.naam));
  }

  // --- Courses -------------------------------------------------------------
  // Formal Structure, State variables (Plaats): a Plaats is held as its
  // course; between its Lid's looks it keeps it, and only the Trek reaching
  // it on the Medium's axes bends it, at each look over the time since a look
  // last bent it, alike for every Lid. What the Medium adds: the Trek of k
  // bends a course at x towards k by Dₖ·πₖₓ, Dₖ all the Energie within k,
  // πₖₓ thinning as the square of the distance, never over less than the
  // least Vertraging the Medium carries; it left k a Vertraging before and
  // pulls towards where k's course has carried it since; what it bends is
  // the course's Beweging, so no course reaches the Medium's pace.

  #courseOf(state) {
    return state.course[state.course.length - 1];
  }

  #plaatsOf(state) {
    return plaatsOn(this.#courseOf(state), this.#now, this.#octaaf.medium.axes);
  }

  // All the Energie within a Lid: what it is made of, the Trouw its own
  // Relatie holds, and the Warmte inside it.
  #massa(state) {
    let held = state.massa + this.#insideOf(state.naam);
    for (const spectrum of Object.values(state.spectra)) {
      if (spectrum.joined && spectrum.motion.n === 1 && spectrum.zelf.n === 1) held += spectrum.trouw;
    }
    return held;
  }

  #reaching(state) {
    const axes = this.#octaaf.medium.axes;
    const pace = this.#octaaf.medium.speed;
    const { trek, least } = this.#octaaf.medium.course;
    const nearest = least * pace;
    const at = this.#plaatsOf(state);
    const reached = [];
    for (const name of this.#reachingSources()) {
      const other = this.#state.get(name);
      if (other === state || !other.course || other.state !== "live") continue;
      const { delay, toward } = readAcross(other.course, at, this.#now, pace, axes);
      let square = 0;
      for (const axis of axes) square += (toward[axis] - at[axis]) ** 2;
      const r = Math.sqrt(square);
      if (r === 0) continue;
      const span = Math.max(r, nearest);
      reached.push({
        other: other.naam,
        bend: this.#massa(other) * trek / (span * span),
        delay,
        toward
      });
    }
    return { at, reached };
  }

  #bend(state, runtime) {
    const elapsed = this.#now - state.lastBend;
    state.lastBend = this.#now;
    if (!(elapsed > 0)) return;
    const axes = this.#octaaf.medium.axes;
    const { at, reached } = this.#reaching(state);
    // The Vertraging it read from each other is the farthest it reaches.
    state.farthest = reached.reduce((most, each) => Math.max(most, each.delay), 0);
    const pull = Object.fromEntries(axes.map((axis) => [axis, 0]));
    for (const each of reached) {
      let square = 0;
      for (const axis of axes) square += (each.toward[axis] - at[axis]) ** 2;
      const r = Math.sqrt(square);
      for (const axis of axes) pull[axis] += each.bend * (each.toward[axis] - at[axis]) / r;
    }
    const before = this.#courseOf(state).koers;
    const koers = bendBeweging({ koers: before, pull, elapsed, pace: this.#octaaf.medium.speed, axes });
    this.#holdCourse(state, at, koers, false);
    runtime.emit("change", {
      relatie: state.naam,
      what: { quantity: "koers", before, after: koers, elapsed }
    });
  }

  // A course from this moment on, kept for as long as a signal from it can
  // still be on its way.
  #holdCourse(state, plaats, koers, measure = true) {
    const now = this.#now;
    const next = { t: now, plaats, koers };
    const history = state.course;
    if (history[history.length - 1].t === now) history[history.length - 1] = next;
    else history.push(next);
    this.#maximumDelay = measure ? this.#farthest(state) : this.#greatestDelay();
    const oldest = now - 1.25 * this.#maximumDelay;
    let keep = 0;
    while (keep + 1 < history.length && history[keep + 1].t <= oldest) keep += 1;
    if (keep > 0) history.splice(0, keep);
  }

  // The greatest Vertraging in the Veld: each Lid keeps the greatest from
  // itself to any other, read again as its course is held anew.
  #farthest(state) {
    const axes = this.#octaaf.medium.axes;
    const here = this.#plaatsOf(state);
    let greatest = 0;
    for (const name of this.#reachingSources()) {
      const other = this.#state.get(name);
      if (other === state || !other.course) continue;
      const there = this.#plaatsOf(other);
      let square = 0;
      for (const axis of axes) square += (here[axis] - there[axis]) ** 2;
      greatest = Math.max(greatest, Math.sqrt(square));
    }
    state.farthest = greatest / this.#octaaf.medium.speed;
    return this.#greatestDelay();
  }

  #greatestDelay() {
    let most = 0;
    for (const each of this.#state.values()) most = Math.max(most, each.farthest ?? 0);
    return most;
  }

  // Every live Lid that holds a course reaches every other with its Trek:
  // Trek is never off (Formal Structure §III).
  #rebuildGravitating() {
    this.#gravitating.clear();
    for (const state of this.#state.values()) {
      if (state.course && state.state === "live") this.#gravitating.add(state.naam);
    }
  }

  #reachingSources() {
    return this.#octaaf.medium.course ? this.#gravitating : this.#state.keys();
  }

  // A Schrift on a course: its host writes how a Lid moves, or where it
  // stands, from this moment on.
  #writeCourse(state, event, runtime) {
    const axes = this.#octaaf.medium.axes;
    const value = event.carries;
    const vectorOf = (name) => {
      const v = value[name];
      if (v === undefined) return null;
      if (!v || typeof v !== "object" || !axes.every((axis) => Number.isFinite(v[axis]))) {
        return runtime.refuse(`A Schrift on ${state.naam} needs a finite ${name} on every axis.`, {
          relatie: state.naam,
          code: "INVALID_SCHRIFT"
        });
      }
      return Object.fromEntries(axes.map((axis) => [axis, v[axis]]));
    };
    const plaats = vectorOf("plaats");
    const koers = vectorOf("koers");
    if (!plaats && !koers) {
      return runtime.refuse(`A Schrift on the course of ${state.naam} writes a plaats, a koers or both.`, {
        relatie: state.naam,
        code: "INVALID_SCHRIFT"
      });
    }
    const last = this.#courseOf(state);
    const next = { plaats: plaats ?? this.#plaatsOf(state), koers: koers ?? { ...last.koers } };
    if (!(Math.hypot(...axes.map((axis) => next.koers[axis])) < this.#octaaf.medium.speed)) {
      return runtime.refuse(`${state.naam}: no koers reaches the Medium's pace.`, {
        relatie: state.naam,
        code: "INVALID_KOERS"
      });
    }
    const before = { plaats: this.#plaatsOf(state), koers: { ...last.koers } };
    this.#holdCourse(state, next.plaats, next.koers);
    if (plaats) runtime.emit("change", { relatie: state.naam, what: { quantity: "Plaats", before: before.plaats, after: next.plaats } });
    if (koers) runtime.emit("change", { relatie: state.naam, what: { quantity: "koers", before: before.koers, after: next.koers } });
    return true;
  }

  // A Schrift on a Plaats that holds no course: its host writes where a Lid
  // stands on the Medium's axes; from then its reach and its Vertraging to
  // every other are read from there.
  #writePlaats(state, event, runtime) {
    const axes = this.#octaaf.medium.axes;
    const plaats = event.carries.plaats;
    if (!plaats || typeof plaats !== "object" || !axes.every((axis) => Number.isFinite(plaats[axis]))) {
      return runtime.refuse(`A Schrift on ${state.naam}'s Plaats needs a finite value on every axis.`, {
        relatie: state.naam,
        code: "INVALID_SCHRIFT"
      });
    }
    const before = { ...state.plaats };
    state.plaats = Object.fromEntries(axes.map((axis) => [axis, plaats[axis]]));
    this.#spatialDirty = true;
    this.#maximumDelay = this.#computeMaximumDelay();
    this.#wakeLookers(runtime);
    runtime.emit("change", { relatie: state.naam, what: { quantity: "Plaats", before, after: state.plaats } });
    for (const name of [state.naam, ...state.lidVan]) {
      const relation = this.#state.get(name);
      for (const spectrum of Object.values(relation.spectra)) this.#anchor(relation, spectrum, runtime);
    }
    return true;
  }

  // A Lezing of what the Trek of every other Lid bends each course by: Dₖ·πₖₓ
  // towards where it reads each, a Vertraging late. It moves nothing.
  pulls(runtime, names = null) {
    this.#now = runtime.moment;
    const readers = names
      ? names.map((name) => this.#state.get(name))
      : [...this.#state.values()].filter((state) => state.course);
    const out = {};
    for (const state of readers) {
      if (!state?.course) continue;
      const { at, reached } = this.#reaching(state);
      setOwn(out, state.naam, {
        plaats: at,
        koers: { ...this.#courseOf(state).koers },
        massa: this.#massa(state),
        reached
      });
    }
    return out;
  }

  // --- Schedule -----------------------------------------------------------

  #scheduleLook(state, kind, at, runtime, replace = false) {
    if (replace) {
      runtime.cancel(
        (event) => event.relatie === state.naam && event.kind === kind
      );
    }
    const field = kind === "look" ? "lookVersion" : "zelfLookVersion";
    state[field] += 1;
    if (kind === "look") state.nextLook = at;
    else state.nextZelfLook = at;
    runtime.schedule({ kind, at, relatie: state.naam, version: state[field] });
  }

  // A look comes one step of its Tijd after the last, and the first one step
  // after the opening: nothing in the schedule is drawn.
  #planLook(state, runtime, replace = false) {
    const interval = 1 / (state.waarden.lam0 * state.tijd);
    this.#scheduleLook(state, "look", runtime.moment + interval, runtime, replace);
  }

  #planZelfLook(state, runtime, replace = false) {
    this.#scheduleLook(state, "zelf look", runtime.moment + 1 / state.tijd, runtime, replace);
  }

  // Formal Structure §XIX: a Relatie looks towards one only where Stilte
  // stands open, so a program polls for none. A look is due while it has
  // something to read or something its looks move: a course the Trek bends,
  // one it perceives, a Rouw to look through, a Partner or a Vreemdeling it
  // remembers, whose Gewenning fades at every look, or an aim it holds,
  // which it loses at a look where its target has left its reach.
  #looksAhead(state, perceived) {
    return Boolean(state.course) ||
      perceived.length > 0 ||
      state.rouw.length > 0 ||
      state.lidVan.length > 0 ||
      Object.keys(state.first).length > 0 ||
      Object.values(state.spectra).some((spectrum) => spectrum.aim !== null);
  }

  #ensureLook(state, runtime) {
    if (
      state.state !== "live" ||
      state.nextLook !== null && state.nextLook > runtime.moment
    ) {
      return;
    }
    if (this.#looksAhead(state, this.#perceived(state))) this.#planLook(state, runtime);
  }

  // What a Plaats Schrift or a birth opens: the readers that waited look again.
  #wakeLookers(runtime, excluded = null) {
    for (const state of this.#state.values()) {
      if (excluded?.has(state.naam)) continue;
      this.#ensureLook(state, runtime);
    }
  }

  #perceived(state) {
    if (state.waarden.thetaPi >= 1) return [];
    return this.#perceivedCandidates(state).filter((other) =>
      other !== state &&
      other.state === "live" &&
      other.leden.length === 0 &&
      !state.leden.includes(other.naam) &&
      this.#waarnemingReach(state, other) > state.waarden.thetaPi
    );
  }

  // Formal Structure §I.1: a look falls where it falls on its Relatie's own
  // clock, so a pace that moves moves it, and only then. What remains of the
  // step to its next look is read at the new pace.
  #repace(state, previousTijd, runtime) {
    const ratio = previousTijd / state.tijd;
    for (const [kind, next] of [
      ["look", state.nextLook],
      ["zelf look", state.nextZelfLook]
    ]) {
      if (next === null || !(next > runtime.moment)) continue;
      this.#scheduleLook(
        state,
        kind,
        runtime.moment + (next - runtime.moment) * ratio,
        runtime,
        true
      );
    }
  }

  #anchor(state, spectrum, runtime) {
    const x = this.#relatieEigenValue(state, spectrum, runtime.moment);
    spectrum.motion.x0 = x;
    spectrum.motion.t0 = runtime.moment;
    spectrum.motion.target = state.leden.length === 2
      ? this.#relatieEigenTarget(state, spectrum)
      : this.#bindingRead(state, spectrum);
    spectrum.motion.T = this.#octaaf.medium.tauM * state.tijd;
    spectrum.motion.version += 1;
    spectrum.motion.wait = this.#remainingWait(spectrum.motion);
    this.#rememberMotion(state, spectrum, runtime);

    const zelfX = eigenValueAt(spectrum.zelf, runtime.moment);
    spectrum.zelf.x0 = zelfX;
    spectrum.zelf.t0 = runtime.moment;
    spectrum.zelf.th = 0.5 * spectrum.trouw;
    spectrum.zelf.target =
      spectrum.trouw * pole(spectrum.zelfEcho, spectrum.motion.th);
    spectrum.zelf.T = this.#octaaf.medium.tauM * state.tijd;
    spectrum.zelf.version += 1;
    spectrum.zelf.wait = this.#remainingWait(spectrum.zelf);
    if (spectrum.motion.wait === "hunger" || spectrum.zelf.wait === "hunger") this.#hungry.add(state.naam);
    this.#planCrossing(state, spectrum, runtime);
    this.#planCrossing(state, spectrum, runtime, "zelf");
  }

  #staleCrossing(event) {
    const owner = this.#state.get(event.relatie);
    const spectrum = owner?.spectra[event.spectrum];
    if (!spectrum || owner.state !== "live") return true;
    const motion = event.carries === "zelf" ? spectrum.zelf : spectrum.motion;
    return motion.version !== event.version;
  }

  #rememberMotion(state, spectrum, runtime) {
    if (state.leden.length === 2) return;
    spectrum.history.push({ ...spectrum.motion });
    const oldest = runtime.moment - this.#maximumDelay;
    while (spectrum.history.length > 2 && spectrum.history[1].t0 < oldest) {
      spectrum.history.shift();
    }
  }

  // Every crossing is planned on a version its motion has just taken, so the
  // one planned before it is stale: its version no longer matches, and it is
  // taken as nothing. Stale crossings are swept out of the schedule now and
  // then, so it does not grow with them.
  #planCrossing(state, spectrum, runtime, which = "motion") {
    const motion = which === "zelf" ? spectrum.zelf : spectrum.motion;
    this.#replans += 1;
    if (this.#replans >= STALE_SWEEP) {
      this.#replans = 0;
      runtime.cancel((event) => event.kind === "crossing" && this.#staleCrossing(event));
    }
    const planned = which === "motion" && state.leden.length === 2
      ? weightedCrossingMoment(
          this.#weightedLeden(state, spectrum),
          spectrum.motion.th,
          spectrum.motion.n,
          runtime.moment
        )
      : crossingMoment(motion, runtime.moment);
    if (!planned) return;
    const target = which === "motion"
      ? this.#bindingRead(state, spectrum)
      : motion.target;
    const direction = motion.n === 0 ? 1 : -1;
    runtime.schedule({
      kind: "crossing",
      at: planned.moment,
      relatie: state.naam,
      spectrum: spectrum.naam,
      version: motion.version,
      rank: direction * (target - motion.th),
      carries: which,
      payload: { met: planned.met }
    });
  }

  // --- Looks --------------------------------------------------------------

  #look(state, runtime) {
    let lookedAt = null;
    // π is at most all of j, so a Waarneming whose Drempel stands at 1
    // perceives no one, and its look reads no one.
    const perceived = this.#perceived(state);
    if (perceived.length > 0) {
      const selected = this.#owedLook(state, perceived);
      if (selected) this.#lookAt(state, selected, runtime);
      lookedAt = selected ? selected.naam : null;
    }
    if (state.course) this.#bend(state, runtime);
    // Formal Structure §II: every Gewenning i holds fades at every look it
    // takes, one rule at one event, recorded once.
    const remembers = this.#remembers(state);
    if (state.lidVan.length > 0 || remembers) {
      const kZ = this.#octaaf.waarden.kZ;
      for (const pairName of state.lidVan) {
        const pair = this.#state.get(pairName);
        for (const spectrumName of this.#octaaf.spectra) {
          const side = this.#side(pair, state.naam, spectrumName);
          side.Z = fadeGewenning(side.Z, kZ);
        }
      }
      if (remembers) {
        state.firstFade = fadeGewenning(state.firstFade ?? 1, kZ);
        if (state.firstFade < 1e-200) this.#settleFirst(state);
      }
      runtime.emit("change", {
        relatie: state.naam,
        what: { quantity: "Gewenning", rule: "fade", factor: 1 - kZ }
      });
    }
    this.#rouwLooks(state, runtime);
    this.#readAim(state, perceived, runtime);
    if (this.#looksAhead(state, perceived)) this.#planLook(state, runtime);
    else state.nextLook = null;
    return lookedAt;
  }

  // Formal Structure §IV, Waarneming: each one perceived is owed
  // χᵢⱼ / Σₖ χᵢₖ of every look, χᵢⱼ = Σ_C Dᵢ,C·πᵢⱼ·ζᵢⱼ·wᵢ,C, and each look
  // goes to the one owed most so far.
  #owedLook(reader, perceived) {
    const greep = this.#greep(reader);
    const greepZelf = this.#greepZelf(reader);
    const trek = this.#trek(reader);
    const decay = this.#octaaf.waarden.zeta;
    const shares = perceived.map((other) => {
      const reach = this.#waarnemingReach(reader, other);
      const pair = this.#pair(reader, other);
      let value = 0;
      for (const spectrumName of this.#octaaf.spectra) {
        const aim = reader.spectra[spectrumName].aim;
        const side = pair ? this.#side(pair, reader.naam, spectrumName) : null;
        value += lookClaim({
          trek,
          reach,
          gewenning: side ? side.Z : 0,
          diepte: side ? side.z : 0,
          decay,
          aim: aim === other.naam ? "this" : aim === null ? "none" : "other",
          greepZelf,
          greep
        });
      }
      return { other, value };
    });
    const total = shares.reduce((sum, share) => sum + share.value, 0);
    if (!(total > 0)) return null;
    let best = null;
    let bestDebt = -Infinity;
    const owed = reader.owed;
    for (const share of shares) {
      const debt = (owed[share.other.naam] ?? 0) + share.value / total;
      owed[share.other.naam] = debt;
      if (
        debt > bestDebt ||
        (debt === bestDebt && share.other.naam < best.other.naam)
      ) {
        bestDebt = debt;
        best = share;
      }
    }
    owed[best.other.naam] -= 1;
    return best.other;
  }

  #lookAt(reader, other, runtime) {
    if (reader.leden.length === 2) {
      this.#lookAtCompound(reader, other, runtime);
      return;
    }
    const pair = this.#pair(reader, other);
    for (const spectrumName of this.#octaaf.spectra) {
      this.#serve(reader, other, pair, spectrumName, runtime);
      this.#increment("look");
    }
    // The one looked at reads the one looking, by these same steps; it took
    // no look, so none of its Gewenning fades.
    for (const spectrumName of this.#octaaf.spectra) {
      this.#serve(other, reader, pair, spectrumName, runtime);
    }
    this.#increment("answered look");
  }

  // One side's reading of the other at a look, and all it moves: the Echo it
  // serves, and the Gewenning and Diepte that grow from what it takes in.
  #serve(reader, other, pair, spectrumName, runtime) {
    const values = this.#octaaf.waarden;
    const reach = this.#reach(reader, other);
    const spectrum = reader.spectra[spectrumName];
    const otherSpectrum = other.spectra[spectrumName];
    const past = this.#valueAtPast(
      other,
      otherSpectrum,
      runtime.moment - this.#delay(reader, other)
    );
    const reading =
      past +
      values.beta * (this.#depth(reader) - this.#depth(other)) +
      this.#distortion(reader, other, pair, runtime) * this.#noise.normal();
    if (!pair) {
      const kept = this.#rememberFirst(reader, other, spectrumName, reading, runtime.moment, runtime);
      // A Vreemdeling's Gewenning and Diepte grow in the sign of y⁰.
      const y0 = this.#octaaf.vorming?.y0 ?? 0;
      const near = Math.exp(-((reading - kept.before) ** 2) / (2 * values.alpha ** 2));
      const Z = this.#firstZ(reader, kept);
      const before = { Z, z: kept.z };
      const grown = growGewenning({ gewenning: Z, gain: values.gZ, signTrouw: sign(y0), reach, near });
      this.#setFirstZ(reader, kept, grown);
      kept.z = growDiepte({ diepte: kept.z, gain: values.gz, signTrouw: sign(y0), reach, near, gewenning: Z });
      this.#change(runtime, reader, spectrum, "Gewenning", before.Z, grown, other.naam);
      this.#change(runtime, reader, spectrum, "Diepte", before.z, kept.z, other.naam);
      return;
    }
    const side = this.#side(pair, reader.naam, spectrumName);
    const near = Math.exp(
      -((reading - side.echo) ** 2) / (2 * values.alpha ** 2)
    );
    const oldPole = side.echo > otherSpectrum.motion.th;
    const elapsed = Math.max(
      1e-12,
      runtime.moment - (side.lastLook ?? runtime.moment)
    );
    const before = { echo: side.echo, Z: side.Z, z: side.z };
    side.echo = closeEcho({
      echo: side.echo,
      reading,
      alpha: echoAlpha({
        reach,
        lookPace: reader.waarden.lam0 * reader.tijd,
        elapsed
      })
    });
    side.lastLook = runtime.moment;
    const signTrouw = sign(pair.spectra[spectrumName].trouw);
    side.Z = growGewenning({
      gewenning: before.Z,
      gain: values.gZ,
      signTrouw,
      reach,
      near
    });
    side.z = growDiepte({
      diepte: before.z,
      gain: values.gz,
      signTrouw,
      reach,
      near,
      gewenning: before.Z
    });
    this.#change(runtime, reader, spectrum, "Echo", before.echo, side.echo, other.naam);
    this.#change(runtime, reader, spectrum, "Gewenning", before.Z, side.Z, other.naam);
    this.#change(runtime, reader, spectrum, "Diepte", before.z, side.z, other.naam);
    if ((side.echo > otherSpectrum.motion.th) !== oldPole) {
      this.#anchor(reader, spectrum, runtime);
    }
  }

  #lookAtCompound(reader, other, runtime) {
    for (const spectrumName of this.#octaaf.spectra) {
      const readings = reader.leden.map((name) => {
        const lid = this.#state.get(name);
        if (this.#reach(lid, other) <= lid.waarden.thetaPi) return null;
        const past = this.#valueAtPast(
          other,
          other.spectra[spectrumName],
          runtime.moment - this.#delay(lid, other)
        );
        return {
          value:
            past +
            this.#octaaf.waarden.beta * (this.#depth(lid) - this.#depth(other)) +
            this.#distortion(lid, other, this.#pair(lid, other), runtime) *
              this.#noise.normal(),
          weight: this.#greep(lid)
        };
      }).filter(Boolean);
      if (readings.length === 0) continue;
      const weight = readings.reduce((sum, reading) => sum + reading.weight, 0);
      const divisor = weight > 0 ? weight : readings.length;
      const reading = readings.reduce(
        (sum, entry) => sum + entry.value * (weight > 0 ? entry.weight : 1),
        0
      ) / divisor;
      this.#rememberFirst(reader, other, spectrumName, reading, runtime.moment, runtime);
    }
    this.#increment("compound look");
  }

  // Whether a Relatie remembers any Vreemdeling.
  #remembers(state) {
    for (const name in state.first) return true;
    return false;
  }

  // A remembered Gewenning as it stands, and written back as it stands: what
  // is kept is read against the factor every look since has faded it by.
  #firstZ(reader, reading) {
    return reading.Z * (reader.firstFade ?? 1);
  }

  #setFirstZ(reader, reading, value) {
    reading.Z = value / (reader.firstFade ?? 1);
  }

  #settleFirst(state) {
    const factor = state.firstFade ?? 1;
    for (const kept of Object.values(state.first)) {
      for (const reading of Object.values(kept.spectra)) reading.Z *= factor;
    }
    state.firstFade = 1;
  }

  #rememberFirst(reader, other, spectrum, echo, moment, runtime) {
    const kept = reader.first[other.naam] ?? { spectra: Object.create(null), moment };
    const before = kept.spectra[spectrum];
    kept.spectra[spectrum] = {
      echo,
      moment,
      before: before?.echo ?? echo,
      Z: before?.Z ?? 0,
      z: before?.z ?? 0
    };
    kept.moment = moment;
    reader.first[other.naam] = kept;
    this.#change(
      runtime,
      reader,
      reader.spectra[spectrum],
      "Echo",
      before?.echo ?? null,
      echo,
      other.naam
    );
    return kept.spectra[spectrum];
  }

  // Formal Structure §III, Zin: on each Spectrum, the aim goes to the one its
  // pull reaches most past what it is used to there, past θ_A, and turns to
  // another only past η_A.
  #readAim(reader, perceived, runtime) {
    const trek = this.#trek(reader);
    const decay = this.#octaaf.waarden.zeta;
    for (const spectrumName of this.#octaaf.spectra) {
      const spectrum = reader.spectra[spectrumName];
      let best = null;
      let bestValue = -Infinity;
      let currentValue = -Infinity;
      for (const other of perceived) {
        const pair = this.#pair(reader, other);
        if (!pair && !reader.first[other.naam]?.spectra[spectrumName]) continue;
        const side = pair ? this.#side(pair, reader.naam, spectrumName) : null;
        const value = zinStrength({
          trek,
          reach: this.#waarnemingReach(reader, other),
          gewenning: side ? side.Z : 0,
          diepte: side ? side.z : 0,
          decay
        });
        if (other.naam === spectrum.aim) currentValue = value;
        if (value > bestValue || (value === bestValue && other.naam < best?.naam)) {
          bestValue = value;
          best = other;
        }
      }

      const current = spectrum.aim ? this.#state.get(spectrum.aim) : null;
      if (
        spectrum.aim &&
        (!current || current.state !== "live" || currentValue < reader.waarden.thetaA)
      ) {
        this.#setAim(reader, spectrum, null, runtime);
      }
      if (
        best &&
        best.naam !== spectrum.aim &&
        bestValue > reader.waarden.thetaA &&
        bestValue > (spectrum.aim ? currentValue + reader.waarden.etaA : -Infinity)
      ) {
        this.#setAim(reader, spectrum, best.naam, runtime);
      }

      if (!spectrum.aim) continue;
      const other = this.#state.get(spectrum.aim);
      const otherSpectrum = other.spectra[spectrumName];
      if (
        this.#aimAt(otherSpectrum, runtime.moment - this.#delay(other, reader)) ===
          reader.naam &&
        this.#aimAt(spectrum, runtime.moment - this.#delay(reader, other)) ===
          other.naam
      ) {
        if (!this.#pair(reader, other) && this.#octaaf.vorming) {
          this.#form(reader, other, runtime);
          continue;
        }
        if (!this.#pair(reader, other)) {
          runtime.halt(
            `The Zins of ${reader.naam} and ${other.naam} answered on ${spectrumName}, but SpeelgoedWet cannot form a new Relatie; implement forming in a custom Wet or seed that Duo.`,
            {
              relatie: reader.naam,
              other: other.naam,
              spectrum: spectrumName,
              code: "UNSUPPORTED_FORMING"
            }
          );
          return;
        }
        runtime.emit("meeting", {
          relatie: reader.naam,
          other: other.naam,
          spectrum: spectrumName
        });
      }
    }
  }

  #setAim(state, spectrum, target, runtime) {
    if (spectrum.aim === target) return;
    const before = spectrum.aim;
    if (before) this.#withdraw(state, spectrum, before, runtime);
    spectrum.aim = target;
    spectrum.aimHistory.push({ moment: runtime.moment, naam: target });
    const oldest = runtime.moment - this.#maximumDelay;
    while (
      spectrum.aimHistory.length > 2 &&
      spectrum.aimHistory[1].moment < oldest
    ) {
      spectrum.aimHistory.shift();
    }
    this.#change(runtime, state, spectrum, "Zin", before, target);
  }

  #zelfLook(state, runtime) {
    // A look of a Zelf at itself is a Vermenigvuldiging, and so a Vonk: its
    // inside trades with the Medium where it stands.
    this.#moved = new Set();
    this.#trade(state, runtime);
    const elapsed = Math.max(1e-12, runtime.moment - state.lastZelfLook);
    state.lastZelfLook = runtime.moment;
    this.#increment("zelf look");
    // The self-Echo closes on where the Relatie stands, over the time since
    // its Zelf last looked at itself, its Vervorming leaning towards its Rouw.
    for (const spectrum of Object.values(state.spectra)) {
      const x = this.#relatieEigenValue(state, spectrum, runtime.moment);
      const reading =
        x + this.#rouwLean(state, spectrum.naam, x) + state.waarden.ups * this.#noise.normal();
      const before = spectrum.zelfEcho;
      spectrum.zelfEcho += -Math.expm1(-elapsed * state.tijd) * (reading - before);
      this.#change(runtime, state, spectrum, "zelfEcho", before, spectrum.zelfEcho);
      this.#anchor(state, spectrum, runtime);
    }
    if (state.course) this.#bend(state, runtime);
    // Every Diepte it holds fades, at the looks its Zelf takes at itself.
    const kz = this.#octaaf.waarden.kz;
    if (state.lidVan.length > 0 || state.rouw.length > 0) {
      for (const pairName of state.lidVan) {
        const pair = this.#state.get(pairName);
        for (const spectrumName of this.#octaaf.spectra) {
          const side = this.#side(pair, state.naam, spectrumName);
          side.z = fadeDiepte(side.z, kz);
        }
      }
      for (const rouw of state.rouw) {
        for (const kept of Object.values(rouw.spectra)) kept.z = fadeDiepte(kept.z, kz);
      }
      runtime.emit("change", {
        relatie: state.naam,
        what: { quantity: "Diepte", rule: "fade", factor: 1 - kz }
      });
    }
    for (const spectrum of Object.values(state.spectra)) {
      this.#wear(state, spectrum, elapsed, runtime);
    }
    this.#after(state, runtime);
    if (state.state === "live") this.#planZelfLook(state, runtime);
  }

  // Formal Structure §XIII, The Zelf it colours: on each Spectrum the Zelf's
  // Vervorming leans towards where its Rouw stands, by at most the Trouw-
  // weighted mean, its own signal weighed by its Zelf's Trouw.
  #rouwLean(state, spectrumName, x) {
    let numerator = 0;
    let denominator = Math.abs(state.spectra[spectrumName].trouw);
    for (const rouw of state.rouw) {
      const kept = rouw.spectra[spectrumName];
      if (!kept) continue;
      numerator += kept.trouw * (kept.echo - x);
      denominator += Math.abs(kept.trouw);
    }
    return denominator > 0 ? state.waarden.lean * numerator / denominator : 0;
  }

  // Formal Structure §II, Trouw and Wijk: at its look at itself a Zelf reads
  // its Wijk, L̂ = L_◌·exp(−η̂/‖υ‖), L_◌ = 1 − exp(−Δt/(τ_◌·tᵢ)), and where ε
  // holds its Trouw, Stilte's Trek wears it a Quantum at a time: each of its
  // Quanta is carried across where the Vervorming of that look, read on it,
  // carries it over, at the share L̂. What holds many wears by that share,
  // read as one; what holds one holds whole, or is carried across. The
  // Quanta carried across are the parts of the look's Vonk, booked in its
  // binding, and a look that carries none fires no Vonk; a wear that is a
  // Winst waits where the Warmte cannot pay it.
  #wear(state, spectrum, elapsed, runtime) {
    const readAcross = spectrum.zelfEcho > spectrum.motion.th;
    const binding = this.#bindingRead(state, spectrum, readAcross ? 1 : undefined);
    const beforeWijk = spectrum.wijk;
    spectrum.eta = readAcross
      ? positivePart(marge({
          bindingAcross: binding,
          threshold: spectrum.motion.th,
          trouwZelf: spectrum.trouw
        }))
      : positivePart(this.#holdAll(state, spectrum) - spectrum.motion.th);
    const yieldOfMedium = mediumYield({
      elapsed,
      tauM: this.#octaaf.medium.tauM,
      tijd: state.tijd
    });
    const distortion = this.#sigmaOf(state, runtime);
    spectrum.wijk = wijk({
      mediumYield: yieldOfMedium,
      marge: spectrum.eta,
      distortion
    });
    runtime.emit("change", {
      relatie: state.naam,
      spectrum: spectrum.naam,
      what: {
        quantity: "Wijk",
        before: beforeWijk,
        after: spectrum.wijk,
        mediumYield: yieldOfMedium,
        marge: spectrum.eta,
        distortion,
        elapsed,
        tijd: state.tijd
      }
    });
    if (!this.#trouwHeld(state, spectrum) || spectrum.wijk === 0) return;
    const before = spectrum.trouw;
    const held = Math.round(Math.abs(before) / this.#yq);
    const worn = this.#noise.carried(held, spectrum.wijk);
    if (worn === 0) return;
    const proposed = Math.sign(before) * (held - worn) * this.#yq;
    const kept = this.#keep(spectrum);
    const energyBefore = this.#bindingEnergieOf(state, spectrum);
    this.#setTrouw(state, spectrum, proposed, runtime);
    const T = this.#bindingEnergieOf(state, spectrum) - energyBefore;
    if (T > this.#insideOf(state.naam)) {
      this.#restore(spectrum, kept);
      spectrum.wearWait = { binding: state.naam, before, proposed, energie: T };
      this.#wearWaiting.add(state.naam);
      runtime.emit("wait", {
        relatie: state.naam,
        spectrum: spectrum.naam,
        what: { cause: "hunger", binding: state.naam, energie: T, wear: true }
      });
      return;
    }
    spectrum.wearWait = null;
    runtime.emit("vonk", {
      relatie: state.naam,
      spectrum: spectrum.naam,
      what: { wear: true, parts: [{ binding: state.naam, energie: T }] }
    });
    this.#bookPart(state.naam, T, runtime);
    this.#change(runtime, state, spectrum, "Trouw", before, spectrum.trouw);
    this.#change(runtime, state, spectrum, "Leeg", kept.leeg, spectrum.leeg);
  }

  // ε holds a Relatie's own Trouw where it is joined and every side it binds
  // stands across: a Solo's Eigen and Zelf, a Duo's two Leden.
  #trouwHeld(state, spectrum) {
    return state.state === "live" &&
      spectrum.joined &&
      this.#bindingPoles(state, spectrum).every((pole) => pole === 1);
  }

  // --- Crossings ----------------------------------------------------------

  #cross(state, event, runtime) {
    const spectrum = state.spectra[event.spectrum];
    if (!spectrum) return false;
    const which = event.carries;
    const motion = which === "zelf" ? spectrum.zelf : spectrum.motion;
    if (motion.version !== event.version || motion.wait !== null) return false;
    this.#moved = new Set();
    const direction = motion.n === 0 ? 1 : -1;
    const isDuo = state.leden.length === 2;

    // The bindings this crossing joins or leaves: the Relatie's own, and for
    // a Lid's Eigen, every Duo it stands in.
    const pairs = !isDuo && which === "motion"
      ? state.lidVan.map((name) => this.#state.get(name))
      : [];
    const bindings = [state, ...pairs];
    const before = bindings.map((relation) =>
      this.#bindingEnergieOf(relation, relation.spectra[spectrum.naam])
    );
    const kept = this.#keep(spectrum);
    const keptPairs = pairs.map((pair) => pair.spectra[spectrum.naam].joined);

    // Its pole parts, on the poles and the Trouw as they stood (§VI).
    const parts = vonkParts({
      direction,
      eigenTrouw: spectrum.trouw,
      eigenZelfPole: which === "zelf" ? spectrum.motion.n : spectrum.zelf.n,
      partners: pairs.map((pair) => ({
        trouw: pair.spectra[spectrum.naam].trouw,
        poleStanding: this.#partner(pair, state.naam).spectra[spectrum.naam].motion.n
      }))
    });
    motion.n += direction;
    this.#setTrouw(state, spectrum, learnTrouw(spectrum.trouw, parts, this.#octaaf.waarden.rho, this.#yq), runtime);
    // A Trouw is joined at a crossing towards Naar that leaves both its sides
    // across: a Solo's by its Eigen or its Zelf, a Duo's by its sides alone.
    if (direction > 0) {
      if (!isDuo && spectrum.motion.n === 1 && spectrum.zelf.n === 1) {
        spectrum.joined = true;
      }
      for (const pair of pairs) {
        const pairSpectrum = pair.spectra[spectrum.naam];
        if (this.#bindingPoles(pair, pairSpectrum).every((pole) => pole === 1)) {
          pairSpectrum.joined = true;
        }
      }
    }
    const after = bindings.map((relation) =>
      this.#bindingEnergieOf(relation, relation.spectra[spectrum.naam])
    );
    const vonk = bindings
      .map((relation, index) => ({
        binding: relation.naam,
        energie: after[index] - before[index]
      }))
      .filter((part) => part.energie !== 0);

    const undo = () => {
      this.#restore(spectrum, kept);
      pairs.forEach((pair, index) => {
        pair.spectra[spectrum.naam].joined = keptPairs[index];
      });
    };
    const waitAt = (cause, what) => {
      undo();
      motion.wait = cause;
      if (cause === "hunger") this.#hungry.add(state.naam);
      motion.waitDirection = direction;
      motion.waitNeeds = what.needs ?? [];
      motion.x0 = motion.th;
      motion.t0 = runtime.moment;
      motion.version += 1;
      runtime.emit("wait", {
        relatie: state.naam,
        spectrum: spectrum.naam,
        what: { cause, direction, which, ...what }
      });
      return false;
    };

    // A crossing whose Vonk would carry the Binding it reads back across the
    // Drempel it crossed does not happen (§VI, The Drempel).
    const target = which === "zelf"
      ? spectrum.trouw * pole(spectrum.zelfEcho, spectrum.motion.th)
      : this.#bindingRead(state, spectrum);
    if (!(direction * (target - motion.th) > 0)) return waitAt("balans", {});

    // Formal Structure §VI, Where it stands: at each crossing, before its
    // parts are booked, each inside it moves trades a share g of what stands
    // between it and the Medium where it stands.
    for (const relation of bindings) this.#trade(relation, runtime);

    // A Winst among its parts happens only where the Warmte inside its
    // binding can pay it (§VI, The supply).
    const needs = vonk.filter((part) => part.energie > 0);
    if (needs.some((part) => part.energie > this.#insideOf(part.binding))) {
      return waitAt("hunger", { needs });
    }

    motion.wait = null;
    motion.x0 = event.payload.met
      ? motion.th
      : which === "motion"
        ? this.#relatieEigenValue(state, spectrum, runtime.moment)
        : eigenValueAt(motion, runtime.moment);
    motion.t0 = runtime.moment;
    motion.version += 1;
    const what = { direction, which, parts: vonk };
    runtime.emit("vonk", { relatie: state.naam, spectrum: spectrum.naam, what });
    for (const part of vonk) this.#bookPart(part.binding, part.energie, runtime);
    // Formal Structure §XI: only a Winst carries what a Relatie holds past its
    // Vol pole.
    if (this.#octaaf.start) {
      for (const part of vonk) {
        if (part.energie > 0) this.#bear(this.#state.get(part.binding), spectrum.naam, runtime);
      }
    }
    if (isDuo) this.#comeOut(state, runtime);
    this.#change(
      runtime, state, spectrum,
      which === "zelf" ? "Zelf pole" : "pole",
      motion.n - direction, motion.n
    );
    this.#change(runtime, state, spectrum, "Trouw", kept.trouw, spectrum.trouw);
    this.#change(runtime, state, spectrum, "Leeg", kept.leeg, spectrum.leeg);
    if (kept.joined !== spectrum.joined) {
      this.#change(runtime, state, spectrum, "joined", kept.joined, spectrum.joined);
    }
    pairs.forEach((pair, index) => {
      const pairSpectrum = pair.spectra[spectrum.naam];
      if (keptPairs[index] !== pairSpectrum.joined) {
        this.#change(runtime, pair, pairSpectrum, "joined", keptPairs[index], true);
      }
    });
    this.#after(state, runtime);
    return { what };
  }

  // Formal Structure §I: after every event, the next crossing is read again
  // for each Eigen whose value, Binding, Drempel or Tijd moved, and for each
  // that waits on Warmte where the Warmte moved, and for no other; a look is
  // planned again only where its pace moved.
  // Formal Structure §I: after every event, the next crossing is read again
  // for each Eigen whose value, Binding, Drempel or Tijd moved, and for each
  // that waits on Warmte where the Warmte moved, and for no other; a look is
  // planned again only where its pace moved. Only what the event could reach
  // is read again: the Relatie it fell to, the Relaties it is read in or reads,
  // and those whose Warmte or Tijd it moved.
  #after(origin, runtime) {
    const touched = new Set([origin.naam, ...origin.lidVan, ...origin.leden]);
    if (this.#waitingWears() > 0) {
      for (const name of this.#retryWear(runtime)) {
        const relation = this.#state.get(name);
        for (const each of [name, ...relation.lidVan, ...relation.leden]) touched.add(each);
      }
    }
    const scope = new Set(touched);
    for (const name of touched) {
      const relation = this.#state.get(name);
      for (const each of [...relation.leden, ...relation.lidVan]) scope.add(each);
      for (const duo of relation.lidVan) {
        for (const lid of this.#state.get(duo).leden) scope.add(lid);
      }
    }
    const before = new Map([...scope].map((name) => [name, this.#state.get(name).tijd]));
    this.#tijdAll(runtime, true, scope);
    const repaced = [];
    for (const [name, previous] of before) {
      const relation = this.#state.get(name);
      if (relation.tijd !== previous) {
        touched.add(name);
        repaced.push([relation, previous]);
      }
    }
    if (this.#moved.size > 0) {
      for (const name of this.#state.inOrder(this.#hungry)) {
        const relation = this.#state.get(name);
        if (relation.state !== "live" || !this.#waitsOnWarmte(relation)) {
          this.#hungry.delete(name);
          continue;
        }
        for (const spectrum of Object.values(relation.spectra)) {
          for (const motion of [spectrum.motion, spectrum.zelf]) {
            if (
              motion.wait === "hunger" &&
              (motion.waitNeeds ?? []).some((need) => this.#moved.has(need.binding))
            ) {
              touched.add(relation.naam);
            }
          }
        }
      }
    }
    for (const name of touched) {
      const relation = this.#state.get(name);
      if (relation.state !== "live") continue;
      for (const spectrum of Object.values(relation.spectra)) {
        this.#anchor(relation, spectrum, runtime);
      }
    }
    for (const [relation, previous] of repaced) {
      this.#repace(relation, previous, runtime);
    }
    this.#assertTelraam(new Set([...touched, ...this.#moved].filter((name) => this.#state.get(name)?.state === "live")));
    if (origin.state === "live" && this.#cannotHold(origin)) this.#einde(origin, "einde", runtime);
    this.#letGo(runtime);
  }

  #waitsOnWarmte(state) {
    return Object.values(state.spectra).some((spectrum) =>
      spectrum.motion.wait === "hunger" || spectrum.zelf.wait === "hunger"
    );
  }

  #waitingWears() {
    return this.#wearWaiting.size;
  }

  #retryWear(runtime) {
    const worn = [];
    for (const name of this.#state.inOrder(this.#wearWaiting)) {
      const state = this.#state.get(name);
      if (state.state !== "live" || !Object.values(state.spectra).some((spectrum) => spectrum.wearWait)) {
        this.#wearWaiting.delete(name);
        continue;
      }
      for (const spectrum of Object.values(state.spectra)) {
        const wait = spectrum.wearWait;
        if (!wait) continue;
        if (spectrum.trouw !== wait.before) {
          spectrum.wearWait = null;
          continue;
        }
        if (this.#insideOf(wait.binding) < wait.energie) continue;
        const kept = this.#keep(spectrum);
        const energyBefore = this.#bindingEnergieOf(state, spectrum);
        this.#setTrouw(state, spectrum, wait.proposed, runtime);
        const actual = this.#bindingEnergieOf(state, spectrum) - energyBefore;
        const scale = Math.max(1, Math.abs(wait.energie));
        if (Math.abs(actual - wait.energie) > ARITHMETIC_EPSILON * scale) {
          this.#restore(spectrum, kept);
          spectrum.wearWait = null;
          continue;
        }
        spectrum.wearWait = null;
        runtime.emit("vonk", {
          relatie: state.naam,
          spectrum: spectrum.naam,
          what: {
            wear: true,
            deferred: true,
            parts: [{ binding: wait.binding, energie: actual }]
          }
        });
        this.#bookPart(wait.binding, actual, runtime);
        this.#change(runtime, state, spectrum, "Trouw", wait.before, spectrum.trouw);
        worn.push(state.naam);
      }
    }
    return worn;
  }

  #remainingWait(motion) {
    if (motion.wait !== "hunger") return null;
    if (
      motion.waitDirection !== undefined &&
      motion.waitDirection * (motion.target - motion.th) <= 0
    ) {
      return null;
    }
    // A part asked of a binding that has since ended no longer stands.
    const needs = (motion.waitNeeds ?? []).filter(
      (need) => this.#state.get(need.binding)?.state === "live"
    );
    if (needs.every((need) => this.#insideOf(need.binding) >= need.energie)) {
      return null;
    }
    return motion.wait;
  }

  // --- Forming, Einde, Scheiding and Rouw ------------------------------------

  // Formal Structure §III, The answer: where two aims answer, their Relatie
  // forms. Each Echo begins at what its Vermenigvuldiging read, each side's
  // Gewenning and Diepte at what its looks added; its Trouw opens at y⁰ and
  // joins nothing yet. It takes in what its forming keeps of the Medium's
  // Warmte, and with it its share of every Zelf-Rouw resting there.
  #form(a, b, runtime) {
    const vorming = this.#octaaf.vorming;
    const key = [a.naam, b.naam].sort().join("\0");
    const naam = this.#duoName(a.naam, b.naam);
    const now = runtime.moment;
    const state = {
      bore: 0,
      carried: null,
      id: this.#state.size + 1,
      naam,
      kind: "Duo",
      leden: [a.naam, b.naam],
      lidVan: [],
      octaaf: a.octaaf,
      plaats: null,
      waarden: copy(vorming.waarden),
      spectra: Object.create(null),
      state: "live",
      born: now,
      tijd: vorming.waarden.t0,
      tijdInherited: vorming.waarden.t0,
      lastZelfLook: now,
      lookVersion: 0,
      zelfLookVersion: 0,
      nextLook: null,
      nextZelfLook: null,
      course: null,
      massa: null,
      lastBend: now,
      owed: Object.create(null),
      first: Object.create(null),
      rouw: []
    };
    for (const spectrumName of this.#octaaf.spectra) {
      const sideOf = (reader, other) => {
        const kept = reader.first[other.naam]?.spectra[spectrumName];
        return {
          echo: kept ? kept.echo : this.#valueAtPast(other, other.spectra[spectrumName], now - this.#delay(reader, other)),
          Z: kept ? this.#firstZ(reader, kept) : 0,
          z: kept?.z ?? 0,
          lastLook: now
        };
      };
      const motion = eigenMotion(0, vorming.drempel, 0);
      motion.t0 = now;
      const zelf = eigenMotion(0, 0.5 * vorming.y0, 0);
      zelf.t0 = now;
      state.spectra[spectrumName] = {
        naam: spectrumName,
        motion,
        history: [],
        target: 0,
        zelf,
        zelfEcho: 0,
        leeg: vorming.leeg,
        trouw: vorming.y0,
        joined: false,
        born: { leeg: vorming.leeg, trouw: vorming.y0 },
        eta: 0,
        wijk: 0,
        wearWait: null,
        sides: { [a.naam]: sideOf(a, b), [b.naam]: sideOf(b, a) },
        aim: null,
        aimHistory: [{ ...NO_AIM }]
      };
    }
    delete a.first[b.naam];
    delete b.first[a.naam];
    this.#state.set(naam, state);
    this.#spatialDirty = true;
    this.#pairByMembers.set(key, naam);
    a.lidVan.push(naam);
    b.lidVan.push(naam);
    runtime.declare({ naam, kind: "Duo", leden: [a.naam, b.naam] });

    // What its forming keeps of the Medium's Warmte where it forms, and with
    // it its share of every Zelf-Rouw resting there.
    const { taken, bound } = this.#takeIn(state);

    for (const spectrum of Object.values(state.spectra)) {
      const eigen = this.#relatieEigenValue(state, spectrum, now);
      spectrum.motion.x0 = eigen;
      spectrum.motion.target = eigen;
      spectrum.motion.n = eigen > spectrum.motion.th ? 1 : 0;
      spectrum.zelfEcho = eigen;
    }
    runtime.emit("forming", {
      relatie: naam,
      what: { leden: [a.naam, b.naam], trouw: vorming.y0, warmte: taken, zelfRouw: bound }
    });
    this.#tijdAll(runtime, true, new Set([naam, a.naam, b.naam]));
    for (const relation of [state, a, b]) {
      for (const spectrum of Object.values(relation.spectra)) this.#anchor(relation, spectrum, runtime);
    }
    this.#planLook(state, runtime);
    this.#planZelfLook(state, runtime);
  }

  // Formal Structure §XIII, Reïncarnatie: a forming binds of each Zelf-Rouw
  // resting in the Warmte where it forms the share of that Warmte it took in,
  // one Rouw of each sign, and no Gewenning comes with it.
  #bindZelfRouw(state, cell, share) {
    if (!(share > 0)) return [];
    const bound = [];
    for (const signName of ["positive", "negative"]) {
      const resting = cell.rest[signName];
      if (!resting) continue;
      const part = { of: "Zelf-Rouw", endedAt: this.#now, until: this.#now, spectra: Object.create(null) };
      for (const [name, kept] of Object.entries(resting.spectra)) {
        part.spectra[name] = { trouw: kept.trouw * share, Z: 0, z: kept.z * share, echo: kept.echo, signal: kept.echo };
        kept.trouw *= 1 - share;
        kept.z *= 1 - share;
      }
      state.rouw.push(part);
      bound.push(signName);
    }
    return bound;
  }

  // Formal Structure §XII, Einde: at a Vonk of its own, a Relatie ends where
  // all that holds it could no longer carry it back across, on every Spectrum
  // it holds, or where its own Trouw has come to nothing.
  #cannotHold(state) {
    return Object.values(state.spectra).every(
      (spectrum) => spectrum.trouw === 0 || this.#holdAll(state, spectrum) < spectrum.motion.th
    );
  }

  // What a parting lacks: its books at its forming less its books now.
  #lack(state) {
    return this.#bindingBase.get(state.naam) - (this.#bindingTotal(state) + this.#insideOf(state.naam));
  }

  // An ending, an Einde or a Scheiding. Every Relatie it ends books what ε
  // held of it, each part its own, in its own binding; leaves every sum it
  // stood in; stays in its Leden as Rouw; and its Warmte goes to its Leden
  // that live on, alike, or, a Solo's, into the Medium where it ended.
  #einde(state, cause, runtime) {
    const ending = [state];
    if (state.leden.length === 0) {
      for (const pairName of state.lidVan) {
        const pair = this.#state.get(pairName);
        if (pair.state === "live") ending.push(pair);
      }
    }
    // Formal Structure §XII, What it takes: a parting that leaves its Leden
    // standing apart takes what it lacks from the Relaties that meet it from
    // outside, the bonds its Leden hold with others, its newborns' among
    // them; where they cannot give all of it, it waits, bound.
    // what its parting lacks, and so pays where it parts (Einde, What it takes)
    const owed = state.leden.length === 2 ? this.#lack(state) : 0;
    const paid = owed > ARITHMETIC_EPSILON * Math.max(1, Math.abs(this.#bindingBase.get(state.naam))) ? owed : 0;
    if (state.leden.length === 2 && !this.#payLack(state, runtime)) {
      runtime.emit("wait", {
        relatie: state.naam,
        what: { cause: "lack", lack: this.#lack(state), ending: cause }
      });
      return false;
    }
    const now = runtime.moment;
    const names = new Set(ending.map((relation) => relation.naam));

    // Each Partner of every Relatie that ends keeps its Rouw, as it stood
    // before the Vonk that ended it.
    for (const relation of ending) {
      if (relation.leden.length !== 2) continue;
      for (const keeperName of relation.leden) {
        const keeper = this.#state.get(keeperName);
        if (names.has(keeperName) || keeper.state !== "live") continue;
        const lost = this.#partner(relation, keeperName);
        this.#keepRouw(keeper, lost, relation, now);
      }
    }
    if (state.leden.length === 0) this.#restZelfRouw(state, now);

    const parts = [];
    for (const relation of ending) {
      for (const spectrum of Object.values(relation.spectra)) {
        const held = this.#bindingEnergieOf(relation, spectrum);
        if (held !== 0) parts.push({ binding: relation.naam, energie: -held });
      }
    }
    runtime.emit(cause, {
      relatie: state.naam,
      what: { ended: [...names], parts, ...(paid > 0 ? { paid } : {}) }
    });
    for (const part of parts) this.#bookPart(part.binding, part.energie, runtime);

    for (const relation of ending) {
      relation.state = "ended";
      this.#spatialDirty = true;
      relation.endedAt = now;
      const warmte = this.#insideOf(relation.naam);
      const heirs = relation.leden
        .map((name) => this.#state.get(name))
        .filter((lid) => lid.state === "live" && !names.has(lid.naam));
      this.#inside.get(relation.naam).add(-warmte);
      if (heirs.length > 0) {
        for (const heir of heirs) {
          this.#inside.get(heir.naam).add(warmte / heirs.length);
          this.#bindingBase.set(heir.naam, this.#bindingBase.get(heir.naam) + warmte / heirs.length);
        }
      } else {
        this.#giveBack(relation, warmte);
      }
      this.#bindingBase.delete(relation.naam);
      runtime.emit("change", {
        relatie: relation.naam,
        what: { quantity: "Warmte", before: warmte, after: 0, to: heirs.length > 0 ? heirs.map((heir) => heir.naam) : "Medium" }
      });
      if (relation.leden.length === 2) {
        this.#pairByMembers.delete([...relation.leden].sort().join("\0"));
        for (const lidName of relation.leden) {
          const lid = this.#state.get(lidName);
          lid.lidVan = lid.lidVan.filter((name) => name !== relation.naam);
        }
      }
      runtime.cancel((event) => event.relatie === relation.naam);
      this.#ended.push({ naam: relation.naam, forgetAt: now + 1.25 * this.#maximumDelay + 1e-9 });
    }
    this.#rebuildGravitating();

    for (const relation of this.#state.values()) {
      if (relation.carried && (names.has(relation.carried) || relation.carriedDuo && names.has(relation.carriedDuo))) {
        this.#release(relation, runtime);
      }
    }
    if (state.leden.length === 0) this.#turnIfEmpty(runtime);

    // What the ending moved is read again: every Lid that lives on.
    const lived = new Set();
    for (const relation of ending) {
      for (const name of relation.leden) {
        if (this.#state.get(name).state === "live") lived.add(name);
      }
    }
    if (lived.size > 0) {
      const before = new Map([...lived].map((name) => [name, this.#state.get(name).tijd]));
      this.#tijdAll(runtime, true, lived);
      for (const name of lived) {
        const relation = this.#state.get(name);
        for (const spectrum of Object.values(relation.spectra)) this.#anchor(relation, spectrum, runtime);
        if (relation.tijd !== before.get(name)) this.#repace(relation, before.get(name), runtime);
      }
    }
    return true;
  }

  // Formal Structure §XIII: a Rouw keeps the Partner's last Echo, the
  // keeper's Gewenning and Diepte of it, and the Trouw the Relatie held,
  // re-homed to the keeper alone; two it reads alike are one.
  #keepRouw(keeper, lost, relation, now) {
    const rouw = {
      of: lost.naam,
      endedAt: now,
      until: now + this.#delay(keeper, lost),
      lastLook: now,
      spectra: Object.create(null)
    };
    for (const spectrumName of this.#octaaf.spectra) {
      const side = relation.spectra[spectrumName].sides[keeper.naam];
      rouw.spectra[spectrumName] = {
        trouw: relation.spectra[spectrumName].trouw,
        Z: side.Z,
        z: side.z,
        echo: side.echo,
        signal: side.echo
      };
    }
    keeper.rouw.push(rouw);
  }

  // Two Rouw read alike are kept as one: what each held is added, and their
  // Echo and signal are read together, weighed by their Trouw.
  #mergeRouw(one, two) {
    for (const spectrumName of this.#octaaf.spectra) {
      const a = one.spectra[spectrumName];
      const b = two.spectra[spectrumName];
      const weight = Math.abs(a.trouw) + Math.abs(b.trouw);
      const mean = (x, y) => weight > 0 ? (Math.abs(a.trouw) * x + Math.abs(b.trouw) * y) / weight : (x + y) / 2;
      one.spectra[spectrumName] = {
        trouw: a.trouw + b.trouw,
        Z: a.Z + b.Z,
        z: a.z + b.z,
        echo: mean(a.echo, b.echo),
        signal: mean(a.signal, b.signal)
      };
    }
    one.of = `${one.of} + ${two.of}`;
    one.until = Math.max(one.until, two.until);
  }

  // Formal Structure §XIII, What it reads alike is one: on every Spectrum the
  // keeper reads both Echoes at the same pole of its own Drempel, and their
  // Trouw, Gewenning and Diepte each have one sign. A Rouw still taking in
  // the last signals of the one it lost is read apart until they have come.
  #alike(keeper, one, two) {
    if (this.#now < one.until || this.#now < two.until) return false;
    return this.#octaaf.spectra.every((spectrumName) => {
      const a = one.spectra[spectrumName];
      const b = two.spectra[spectrumName];
      const th = keeper.spectra[spectrumName].motion.th;
      return (a.echo > th) === (b.echo > th) &&
        a.trouw * b.trouw >= 0 && a.Z * b.Z >= 0 && a.z * b.z >= 0;
    });
  }

  // Formal Structure §XIII, Reïncarnatie: a Zelf ends when its holder does,
  // and leaves its Zelf-Rouw, its reading of itself as it ended at its Zelf's
  // Trouw, with the Diepte it ended at. It rests in the Medium's Warmte, read
  // as one with every other there of its sign.
  #restZelfRouw(state, now) {
    const cell = this.#cellAt(this.#placesOf(state)[0]);
    for (const spectrum of Object.values(state.spectra)) {
      const y = spectrum.trouw;
      if (y === 0) continue;
      const signName = y > 0 ? "positive" : "negative";
      const resting = cell.rest[signName] ?? { spectra: Object.create(null) };
      const kept = resting.spectra[spectrum.naam] ?? { trouw: 0, z: 0, echo: 0 };
      const weight = Math.abs(kept.trouw) + Math.abs(y);
      kept.echo = weight > 0 ? (Math.abs(kept.trouw) * kept.echo + Math.abs(y) * spectrum.zelfEcho) / weight : spectrum.zelfEcho;
      kept.trouw += y;
      kept.z += this.#depth(state);
      resting.spectra[spectrum.naam] = kept;
      cell.rest[signName] = resting;
    }
  }

  // Formal Structure §XIII, The Echo, and its looking: a Rouw moves only at
  // its keeper's looks. Until the last of its lost one's signals has come, it
  // settles towards them; after, its signal moves by its keeper's Vervorming
  // alone, υᴿ, and it takes in nothing.
  #rouwLooks(state, runtime) {
    for (const rouw of state.rouw) {
      const lost = this.#state.get(rouw.of);
      const elapsed = Math.max(1e-12, runtime.moment - (rouw.lastLook ?? runtime.moment));
      rouw.lastLook = runtime.moment;
      for (const [spectrumName, kept] of Object.entries(rouw.spectra)) {
        if (runtime.moment < rouw.until && lost) {
          kept.signal = this.#valueAtPast(lost, lost.spectra[spectrumName], runtime.moment - this.#delay(state, lost));
        } else {
          kept.signal += state.waarden.upsR * this.#noise.normal();
        }
        kept.echo = closeEcho({
          echo: kept.echo,
          reading: kept.signal,
          alpha: echoAlpha({ reach: 1, lookPace: state.waarden.lam0 * state.tijd, elapsed })
        });
      }
    }
    // What it keeps of what no longer answers it, it keeps as one where it
    // reads them alike.
    for (let i = 0; i < state.rouw.length; i += 1) {
      for (let j = state.rouw.length - 1; j > i; j -= 1) {
        if (this.#alike(state, state.rouw[i], state.rouw[j])) {
          this.#mergeRouw(state.rouw[i], state.rouw[j]);
          state.rouw.splice(j, 1);
        }
      }
    }
  }

  // Formal Structure §XII, Scheiding: where both Partners withdraw their Zin,
  // each while it still reads the other's aim on it, their Relatie ends at
  // the later withdrawal.
  #withdraw(state, spectrum, from, runtime) {
    const other = this.#state.get(from);
    const pair = other ? this.#pair(state, other) : null;
    if (!pair || pair.state !== "live") return;
    const otherSpectrum = other.spectra[spectrum.naam];
    const readsOther = this.#aimAt(otherSpectrum, runtime.moment - this.#delay(other, state)) === state.naam;
    const pairSpectrum = pair.spectra[spectrum.naam];
    pairSpectrum.withdrawn = pairSpectrum.withdrawn ?? Object.create(null);
    pairSpectrum.withdrawn[state.naam] = { at: runtime.moment, readsOther };
    const theirs = pairSpectrum.withdrawn[other.naam];
    if (readsOther && theirs?.readsOther && otherSpectrum.aim !== state.naam) {
      this.#einde(pair, "scheiding", runtime);
    }
  }

  // An ended Relatie is let go once no signal of it can still be on its way.
  #letGo(runtime) {
    while (this.#ended.length > 0 && this.#ended[0].forgetAt <= runtime.moment) {
      const { naam } = this.#ended.shift();
      const referenced = [...this.#state.values()].some(
        (state) => state.state === "live" && state.rouw.some((rouw) => rouw.of === naam && runtime.moment < rouw.until)
      );
      if (referenced) {
        this.#ended.push({ naam, forgetAt: runtime.moment + this.#maximumDelay + 1e-9 });
        break;
      }
      for (const state of this.#state.values()) delete state.first[naam];
      // A Relatie born in the Veld is let go whole; one its opening declared
      // stays in the declaration, ended, holding nothing that moves.
      if (runtime.forget(naam)) {
        this.#state.delete(naam);
        this.#spatialDirty = true;
        this.#inside.delete(naam);
      } else {
        const ended = this.#state.get(naam);
        for (const spectrum of Object.values(ended.spectra)) {
          spectrum.history = spectrum.history.slice(-1);
        }
      }
    }
  }

  // --- Start, and the Veld's turning ------------------------------------------

  // Formal Structure §XI: a Relatie holds ε up to its Vol pole W, where the
  // God of its Octaaf stands; past it, it holds the excess only until it
  // exceeds θ_new, and there bears one newborn for each θ_new it carries. Its
  // Trouw falls back until it stands within its Vol again, and the excess
  // becomes its newborns' Trouw with each of its Leden.
  #bear(parent, spectrumName, runtime) {
    if (!parent || parent.state !== "live") return;
    const start = this.#octaaf.start;
    const spectrum = parent.spectra[spectrumName];
    const held = this.#bindingEnergieOf(parent, spectrum);
    const excess = held - start.W;
    const count = Math.floor(excess / start.thetaNew);
    if (!(count >= 1)) return;
    const kept = this.#keep(spectrum);
    // ε = y·Π poles, every pole across: its Trouw falls back to W.
    this.#setTrouw(parent, spectrum, start.W, runtime);
    const borne = held - this.#bindingEnergieOf(parent, spectrum);
    parent.bore = (parent.bore ?? 0) + borne;
    this.#change(runtime, parent, spectrum, "Trouw", kept.trouw, spectrum.trouw);
    const leden = parent.leden.length === 0 ? [parent] : parent.leden.map((name) => this.#state.get(name));
    // Each Lid's share is read on that Lid: by the Trouw it holds with itself.
    const weights = leden.map((lid) => positivePart(lid.spectra[spectrumName].trouw));
    const total = weights.reduce((sum, weight) => sum + weight, 0);
    const shares = weights.map((weight) => (total > 0 ? weight / total : 1 / leden.length));
    // What is handed comes in whole Quanta: each newborn its count's even
    // part of the excess, and of that each parent at least one Quantum, the
    // rest by its share, every Quantum of the excess handed.
    const quanta = Math.round(borne / this.#yq);
    const newborns = [];
    for (let k = 0; k < count; k += 1) {
      const own = Math.floor(quanta / count) + (k < quanta % count ? 1 : 0);
      const handed = apportion(own, shares).map((each) => each * this.#yq);
      newborns.push(this.#bornOf(parent, leden, shares, spectrumName, handed, runtime));
    }
    runtime.emit("start", {
      relatie: parent.naam,
      spectrum: spectrumName,
      what: { newborns, excess: borne, W: start.W, thetaNew: start.thetaNew }
    });
  }

  #bornOf(parent, leden, shares, spectrumName, handed, runtime) {
    const start = this.#octaaf.start;
    const vorming = this.#octaaf.vorming;
    const now = runtime.moment;
    this.#births += 1;
    // Carried within the Lid that binds it by the largest share: it stands
    // a step from where that one stands, the least the Medium carries.
    const carrierIndex = shares.indexOf(Math.max(...shares));
    const carrier = leden[carrierIndex];
    // Named by the one that carries it and the count of births in the Veld.
    let naam = `${carrier.naam.replace(/\d+$/, "")}${this.#births}`;
    while (this.#state.has(naam)) {
      this.#births += 1;
      naam = `${carrier.naam.replace(/\d+$/, "")}${this.#births}`;
    }
    const angle = this.#births * 2.399963229728653;
    const plaats = Object.fromEntries(this.#octaaf.medium.axes.map((axis, index) => [
      axis,
      carrier.plaats[axis] + start.step * (index === 0 ? Math.cos(angle) : index === 1 ? Math.sin(angle) : 0)
    ]));
    const state = {
      bore: 0,
      carried: carrier.naam,
      carriedDuo: null,
      id: this.#state.size + 1,
      naam,
      kind: "Solo",
      leden: [],
      lidVan: [],
      octaaf: parent.octaaf,
      plaats,
      waarden: copy(start.nieuw.waarden),
      spectra: Object.create(null),
      state: "live",
      born: now,
      tijd: start.nieuw.waarden.t0,
      tijdInherited: start.nieuw.waarden.t0,
      lastZelfLook: now,
      lookVersion: 0,
      zelfLookVersion: 0,
      nextLook: null,
      nextZelfLook: null,
      course: null,
      massa: null,
      lastBend: now,
      owed: Object.create(null),
      first: Object.create(null),
      rouw: []
    };
    for (const name of this.#octaaf.spectra) {
      // Its Eigen begins between its parents, at its first reading of each,
      // weighted by its Trouw with that one.
      const weightTotal = shares.reduce((sum, share) => sum + share, 0);
      const eigen = leden.reduce(
        (sum, lid, index) => sum + shares[index] * this.#relatieEigenValue(lid, lid.spectra[name], now),
        0
      ) / weightTotal;
      const drempel = name === spectrumName ? start.thetaNew : start.nieuw.drempel;
      const motion = eigenMotion(eigen, drempel, name === spectrumName ? 1 : (eigen > drempel ? 1 : 0));
      motion.t0 = now;
      const zelf = eigenMotion(start.nieuw.zelfEigen, 0.5 * start.nieuw.trouw, 0);
      zelf.t0 = now;
      state.spectra[name] = {
        naam: name,
        motion,
        history: [{ ...motion }],
        target: eigen,
        zelf,
        zelfEcho: eigen,
        leeg: start.nieuw.leeg,
        trouw: start.nieuw.trouw,
        joined: false,
        born: { leeg: start.nieuw.leeg, trouw: start.nieuw.trouw },
        eta: 0,
        wijk: 0,
        wearWait: null,
        sides: {},
        aim: null,
        aimHistory: [{ ...NO_AIM }]
      };
    }
    this.#state.set(naam, state);
    this.#spatialDirty = true;
    runtime.declare({ naam, kind: "Solo", leden: [], plaats });
    this.#wakeLookers(runtime, new Set([naam]));
    // It takes in its share of the Medium's Warmte where it is born.
    this.#takeIn(state);

    // Its bond with each parent holds that parent's share of its excess,
    // joined from its first moment. Each parent reads no pole of it until a
    // look of its own reads it.
    leden.forEach((lid, index) => {
      const duo = this.#bindNewborn(lid, state, spectrumName, handed[index], vorming, now, runtime);
      if (lid === carrier) state.carriedDuo = duo;
    });
    this.#tijdAll(runtime, true, new Set([naam, ...state.lidVan, ...leden.map((lid) => lid.naam)]));
    for (const relation of [state, ...leden, ...state.lidVan.map((name) => this.#state.get(name))]) {
      for (const spectrum of Object.values(relation.spectra)) this.#anchor(relation, spectrum, runtime);
    }
    for (const relation of [state, ...state.lidVan.map((name) => this.#state.get(name))]) {
      this.#planLook(relation, runtime);
      this.#planZelfLook(relation, runtime);
    }
    return naam;
  }

  #bindNewborn(parent, newborn, spectrumName, trouw, vorming, now, runtime) {
    const key = [parent.naam, newborn.naam].sort().join("\0");
    const naam = this.#duoName(parent.naam, newborn.naam);
    const state = {
      bore: 0,
      carried: null,
      id: this.#state.size + 1,
      naam,
      kind: "Duo",
      leden: [parent.naam, newborn.naam],
      lidVan: [],
      octaaf: parent.octaaf,
      plaats: null,
      waarden: copy(vorming.waarden),
      spectra: Object.create(null),
      state: "live",
      born: now,
      tijd: vorming.waarden.t0,
      tijdInherited: vorming.waarden.t0,
      lastZelfLook: now,
      lookVersion: 0,
      zelfLookVersion: 0,
      nextLook: null,
      nextZelfLook: null,
      course: null,
      massa: null,
      lastBend: now,
      owed: Object.create(null),
      first: Object.create(null),
      rouw: []
    };
    for (const name of this.#octaaf.spectra) {
      const y = name === spectrumName ? trouw : vorming.y0;
      const motion = eigenMotion(0, vorming.drempel, 0);
      motion.t0 = now;
      const zelf = eigenMotion(0, 0.5 * y, 0);
      zelf.t0 = now;
      const newbornEigen = newborn.spectra[name].motion.x0;
      state.spectra[name] = {
        naam: name,
        motion,
        history: [],
        target: 0,
        zelf,
        zelfEcho: 0,
        leeg: vorming.leeg,
        trouw: y,
        joined: name === spectrumName,
        born: { leeg: vorming.leeg, trouw: y },
        eta: 0,
        wijk: 0,
        wearWait: null,
        sides: {
          // The newborn reads its parent as it first reaches it; the parent
          // reads no pole of the newborn until its own look reads it.
          [newborn.naam]: { echo: this.#relatieEigenValue(parent, parent.spectra[name], now), Z: 0, z: 0, lastLook: now },
          [parent.naam]: { echo: newbornEigen - Math.abs(newbornEigen) - 1, Z: 0, z: 0, lastLook: now }
        },
        aim: null,
        aimHistory: [{ ...NO_AIM }]
      };
    }
    this.#state.set(naam, state);
    this.#spatialDirty = true;
    this.#pairByMembers.set(key, naam);
    parent.lidVan.push(naam);
    newborn.lidVan.push(naam);
    runtime.declare({ naam, kind: "Duo", leden: [parent.naam, newborn.naam] });
    const inside = new CompensatedSum();
    this.#inside.set(naam, inside);
    for (const spectrum of Object.values(state.spectra)) {
      const eigen = this.#relatieEigenValue(state, spectrum, now);
      spectrum.motion.x0 = eigen;
      spectrum.motion.target = eigen;
      spectrum.motion.n = eigen > spectrum.motion.th ? 1 : 0;
      spectrum.zelfEcho = eigen;
    }
    this.#bindingBase.set(naam, this.#bindingTotal(state));
    runtime.emit("forming", {
      relatie: naam,
      what: { leden: [parent.naam, newborn.naam], trouw, birth: true }
    });
    return naam;
  }

  // Every Duo between the same two is named by them, sorted, and one formed
  // again beside an older one's Rouw by its count: A–B, A–B·2.
  #duoName(a, b) {
    const key = [a, b].sort().join("\0");
    let count = this.#formed.get(key) ?? 0;
    let naam;
    do {
      count += 1;
      naam = `${[a, b].sort().join("–")}${count > 1 ? `·${count}` : ""}`;
    } while (this.#state.has(naam));
    this.#formed.set(key, count);
    return naam;
  }

  // It comes out across its carrier's edge at the first crossing of their
  // Duo, and stands where that one stands.
  #comeOut(duo, runtime) {
    for (const lidName of duo.leden) {
      const lid = this.#state.get(lidName);
      if (lid.carried && lid.carriedDuo === duo.naam) this.#release(lid, runtime);
    }
  }

  #release(newborn, runtime) {
    const carrier = newborn.carried;
    newborn.carried = null;
    newborn.carriedDuo = null;
    runtime.emit("change", {
      relatie: newborn.naam,
      what: { quantity: "carried", before: carrier, after: null }
    });
  }

  // What the bonds its Leden hold outside it give, each from what it holds,
  // goes into the Medium inside it, so its Leden stand apart as they stood.
  #payLack(state, runtime) {
    const lack = this.#lack(state);
    const tolerance = ARITHMETIC_EPSILON * Math.max(1, Math.abs(this.#bindingBase.get(state.naam)));
    if (!(lack > tolerance)) return true;
    const givers = [];
    for (const lidName of state.leden) {
      for (const pairName of this.#state.get(lidName).lidVan) {
        if (pairName === state.naam) continue;
        const pair = this.#state.get(pairName);
        for (const spectrum of Object.values(pair.spectra)) {
          const holds = this.#bindingEnergieOf(pair, spectrum);
          if (holds > 0) givers.push({ pair, spectrum, holds });
        }
      }
    }
    // What each bond gives is a step in its Trouw, so it comes in whole Quanta:
    // the lack is met by as many as cover it, each bond giving by its share
    // and none more than it holds.
    const yq = this.#yq;
    const owed = Math.ceil(lack / yq - QUANTUM_HAIR);
    const counts = givers.map((giver) => Math.round(giver.holds / yq));
    const can = counts.reduce((sum, count) => sum + count, 0);
    if (can < owed) return false;
    const ideal = counts.map((count) => owed * count / can);
    const gives = ideal.map((value) => Math.floor(value));
    let left = owed - gives.reduce((sum, count) => sum + count, 0);
    const order = ideal
      .map((value, index) => ({ index, remainder: value - Math.floor(value) }))
      .sort((a, b) => b.remainder - a.remainder || a.index - b.index);
    for (const { index } of order) {
      if (left <= 0) break;
      if (gives[index] < counts[index]) {
        gives[index] += 1;
        left -= 1;
      }
    }
    let given = 0;
    givers.forEach((giver, index) => {
      if (gives[index] === 0) return;
      const before = giver.spectrum.trouw;
      const part = gives[index] * yq;
      this.#setTrouw(giver.pair, giver.spectrum, (Math.round(before / yq) - Math.sign(before) * gives[index]) * yq, runtime);
      giver.pair.bore = (giver.pair.bore ?? 0) + part;
      given += part;
      this.#change(runtime, giver.pair, giver.spectrum, "Trouw", before, giver.spectrum.trouw);
    });
    this.#inside.get(state.naam).add(given);
    state.bore -= given;
    runtime.emit("change", {
      relatie: state.naam,
      what: { quantity: "Warmte", before: this.#insideOf(state.naam) - given, after: this.#insideOf(state.naam), lack, given, from: givers.map((giver) => giver.pair.naam) }
    });
    return true;
  }

  // Schrift I §IV.3, The Veld's turning: where no Solo lives any more,
  // nothing in the Veld is held and it ends towards Van. Stilte carries
  // across what it leaves, every Rouw already in it: here the Zelf-Rouw that
  // rests in its Warmte, read as one. A next Veld opens with it as its Trouw.
  #turnIfEmpty(runtime) {
    if (this.#turned) return;
    const anyLive = [...this.#state.values()].some((state) => state.leden.length === 0 && state.state === "live");
    if (anyLive) return;
    const resting = this.#restingTotal();
    const carries = Object.create(null);
    for (const spectrumName of this.#octaaf.spectra) {
      carries[spectrumName] = ["positive", "negative"].reduce(
        (sum, signName) => sum + (resting[signName]?.spectra[spectrumName]?.trouw ?? 0),
        0
      );
    }
    this.#turned = { moment: runtime.moment, stilte: carries };
    runtime.emit("einde", {
      relatie: null,
      what: { veld: "turning", stilte: carries }
    });
  }

  // --- The Medium's Warmte, stretch by stretch --------------------------------
  // Formal Structure §VI, Where it stands. Where the Medium is defined, its own
  // Leden are not run: they are read as one where they meet a Lid, the
  // stand-in each stretch holds. So a stretch takes in what the God gives and
  // gives up towards the Godin when an event meets it, for the time since it
  // was last met; between events nothing moves it. A Medium declared with no
  // field is one stretch, given nothing and giving up nothing.

  #openMedium(moment) {
    this.#fieldOf = this.#octaaf.medium.field ?? null;
    this.#cells = new Map();
    this.#giftIn = new CompensatedSum();
    this.#takenUp = new CompensatedSum();
    if (!this.#fieldOf) {
      const sum = new CompensatedSum();
      sum.add(this.#octaaf.medium.outside ?? 0);
      this.#cells.set("*", { sum, lastMet: moment, rest: { positive: null, negative: null } });
      this.#gift = 0;
      return;
    }
    this.#gift = this.#octaaf.god.gift;
    const field = this.#fieldOf;
    const axes = this.#octaaf.medium.axes;
    const counts = axes.map((axis) => Math.max(1, Math.ceil((field.extent[axis][1] - field.extent[axis][0]) / field.size)));
    const walk = (index, prefix) => {
      if (index === axes.length) {
        const sum = new CompensatedSum();
        sum.add(field.even);
        this.#cells.set(prefix.join(","), { sum, lastMet: moment, rest: { positive: null, negative: null } });
        return;
      }
      for (let k = 0; k < counts[index]; k += 1) walk(index + 1, [...prefix, k]);
    };
    walk(0, []);
  }

  #cellKey(plaats) {
    if (!this.#fieldOf) return "*";
    const field = this.#fieldOf;
    return this.#octaaf.medium.axes.map((axis) => {
      const [low, high] = field.extent[axis];
      const count = Math.max(1, Math.ceil((high - low) / field.size));
      return Math.min(count - 1, Math.max(0, Math.floor((plaats[axis] - low) / field.size)));
    }).join(",");
  }

  #cellAt(plaats) {
    const cell = this.#cells.get(this.#cellKey(plaats));
    this.#meet(cell, this.#now);
    return cell;
  }

  // What the God gave and the Godin took up since the stretch was last met:
  // a gift at its rate, and the Godin's share of what stands there.
  #meet(cell, moment) {
    const elapsed = moment - cell.lastMet;
    cell.lastMet = moment;
    if (!this.#fieldOf || !(elapsed > 0)) return;
    const before = cell.sum.value;
    const after = this.#warmteAfter(before, elapsed);
    const given = this.#gift * elapsed;
    this.#giftIn.add(given);
    this.#takenUp.add(given - (after - before));
    cell.sum.add(after - before);
  }

  #warmteAfter(before, elapsed) {
    const takeUp = this.#octaaf.godin.takeUp;
    const settles = this.#gift / takeUp;
    return settles + (before - settles) * Math.exp(-takeUp * elapsed);
  }

  // A Lezing of what a stretch holds now, as it would read if met: it moves
  // nothing.
  #warmteNow(cell) {
    if (!this.#fieldOf) return cell.sum.value;
    return this.#warmteAfter(cell.sum.value, this.#now - cell.lastMet);
  }

  #mediumTotal() {
    const total = new CompensatedSum();
    for (const cell of this.#cells.values()) total.add(cell.sum.value);
    return total.value;
  }

  #restingTotal() {
    const total = { positive: null, negative: null };
    for (const cell of this.#cells.values()) {
      for (const signName of ["positive", "negative"]) {
        const resting = cell.rest[signName];
        if (!resting) continue;
        total[signName] = total[signName] ?? { spectra: Object.create(null) };
        for (const [name, kept] of Object.entries(resting.spectra)) {
          const sum = total[signName].spectra[name] ?? { trouw: 0, z: 0, echo: 0 };
          const weight = Math.abs(sum.trouw) + Math.abs(kept.trouw);
          sum.echo = weight > 0 ? (Math.abs(sum.trouw) * sum.echo + Math.abs(kept.trouw) * kept.echo) / weight : kept.echo;
          sum.trouw += kept.trouw;
          sum.z += kept.z;
          total[signName].spectra[name] = sum;
        }
      }
    }
    return total;
  }

  // Where a Relatie stands: a Solo at its Plaats, a Relatie of Leden at each
  // of its Leden.
  #placesOf(state) {
    return this.#places(state);
  }

  // The temperature where a reader stands: what its stretch holds, read at
  // the capacity of a stretch.
  #temperatureAt(state) {
    if (!this.#fieldOf) return this.#warmteTotal() / Math.max(1, this.#inside.size);
    const places = this.#placesOf(state);
    let sum = 0;
    for (const plaats of places) sum += this.#warmteNow(this.#cells.get(this.#cellKey(plaats)));
    return sum / places.length / this.#fieldOf.capacity;
  }

  // What a Relatie that forms or is born takes in where it stands: as every
  // inside holds at the temperature around it, a stretch's Warmte over its
  // capacity, shared over its Leden; with it, its share of the Zelf-Rouw
  // resting there. A Medium of one stretch gives the even amount, as far as
  // it holds it.
  #takeIn(state) {
    let taken = 0;
    let bound = [];
    if (!this.#fieldOf) {
      const cell = this.#cells.get("*");
      const available = cell.sum.value;
      taken = Math.max(0, Math.min(this.#octaaf.medium.warmte, available));
      cell.sum.add(-taken);
      bound = this.#bindZelfRouw(state, cell, available > 0 ? taken / available : 0);
    } else {
      const places = this.#placesOf(state);
      for (const plaats of places) {
        const cell = this.#cellAt(plaats);
        const available = cell.sum.value;
        const part = Math.max(0, available / this.#fieldOf.capacity / places.length);
        cell.sum.add(-part);
        taken += part;
        for (const signName of this.#bindZelfRouw(state, cell, available > 0 ? part / available : 0)) {
          if (!bound.includes(signName)) bound.push(signName);
        }
      }
    }
    const sum = new CompensatedSum();
    sum.add(taken);
    this.#inside.set(state.naam, sum);
    this.#bindingBase.set(state.naam, this.#bindingTotal(state) + taken);
    return { taken, bound };
  }

  // What an ending with no Lid to take it leaves goes into the Medium where
  // it ended, alike at each of its Leden.
  #giveBack(state, warmte) {
    const places = this.#placesOf(state);
    for (const plaats of places) this.#cellAt(plaats).sum.add(warmte / places.length);
  }

  // At a crossing, each inside it moves and the Medium where it stands trade
  // a share g of what stands between what the inside holds and what it
  // would hold at their one temperature, before its parts are booked.
  #trade(state, runtime) {
    if (!this.#fieldOf || state.state !== "live") return;
    const g = this.#fieldOf.g;
    const capacity = this.#fieldOf.capacity;
    const places = this.#placesOf(state);
    for (const plaats of places) {
      const cell = this.#cellAt(plaats);
      const inside = this.#insideOf(state.naam) / places.length;
      const together = inside + cell.sum.value;
      const settled = together / (1 + capacity);
      const moves = g * (settled - inside);
      if (moves === 0) continue;
      this.#inside.get(state.naam).add(moves);
      cell.sum.add(-moves);
      this.#bindingBase.set(state.naam, this.#bindingBase.get(state.naam) + moves);
      this.#moved.add(state.naam);
    }
  }

  // --- Books --------------------------------------------------------------

  #keep(spectrum) {
    return {
      trouw: spectrum.trouw,
      leeg: spectrum.leeg,
      joined: spectrum.joined,
      motion: { ...spectrum.motion },
      zelf: { ...spectrum.zelf }
    };
  }

  #restore(spectrum, kept) {
    spectrum.trouw = kept.trouw;
    spectrum.leeg = kept.leeg;
    spectrum.joined = kept.joined;
    Object.assign(spectrum.motion, kept.motion);
    Object.assign(spectrum.zelf, kept.zelf);
  }

  #setTrouw(state, spectrum, value, runtime) {
    if (!Number.isFinite(value)) {
      throw new InvariantViolationError(
        `${state.naam} produced non-finite Trouw on ${spectrum.naam}.`
      );
    }
    // Formal Structure §II, Trouw: every Trouw is a whole number of Quanta.
    const count = value / this.#yq;
    if (Math.abs(count - Math.round(count)) > 1e-6 * Math.max(1, Math.abs(count))) {
      throw new InvariantViolationError(
        `${state.naam} would hold ${count} Quanta of Trouw on ${spectrum.naam}, not a whole number.`
      );
    }
    value = Math.round(count) * this.#yq;
    const old = spectrum.trouw;
    spectrum.trouw = value;
    spectrum.leeg =
      spectrum.born.leeg -
      (this.#octaaf.waarden.S0 / this.#octaaf.waarden.Y0) *
        (spectrum.trouw - spectrum.born.trouw);
    // The Zelf keeps its side of its Drempel as the Trouw moves.
    spectrum.zelf.x0 = old !== 0
      ? 0.5 * value +
        (eigenValueAt(spectrum.zelf, runtime.moment) - 0.5 * old) *
          Math.abs(value) / Math.abs(old)
      : 0.5 * value;
    spectrum.zelf.t0 = runtime.moment;
    spectrum.zelf.th = 0.5 * value;
    spectrum.zelf.version += 1;
  }

  #bookPart(binding, T, runtime) {
    if (!Number.isFinite(T)) {
      throw new InvariantViolationError(
        `A Vonk produced non-finite Energie: ${String(T)}.`
      );
    }
    const inside = this.#inside.get(binding);
    const before = inside.value;
    inside.add(-T);
    if (inside.value < 0) {
      throw new InvariantViolationError(
        `The Warmte inside ${binding} fell below zero by ${-inside.value}.`
      );
    }
    const key = T >= 0 ? "winst" : "verlies";
    if (!this.#ledger.has(key)) this.#ledger.set(key, new CompensatedSum());
    this.#ledger.get(key).add(Math.abs(T));
    this.#moved.add(binding);
    runtime.emit("change", {
      relatie: binding,
      what: { quantity: "Warmte", before, after: inside.value }
    });
  }

  // A binding that has ended and been let go holds no Warmte.
  #insideOf(name) {
    return this.#inside.get(name)?.value ?? 0;
  }

  #warmteTotal() {
    const total = new CompensatedSum();
    for (const [name, sum] of this.#inside) {
      if (this.#state.get(name)?.state === "live") total.add(sum.value);
    }
    return total.value;
  }

  #bindingPoles(state, spectrum) {
    if (state.leden.length === 0) return [spectrum.motion.n, spectrum.zelf.n];
    return state.leden.map(
      (name) => this.#state.get(name).spectra[spectrum.naam].motion.n
    );
  }

  // Formal Structure §VI: ε(n) = Σᵢ y_ii·nᵢ·n_ii + Σᵢ<ⱼ y_ij·nᵢ·nⱼ, each
  // Trouw once, where it is held: a Solo's as its Zelf's, a Duo's as the bond
  // of its two sides.
  #bindingEnergieOf(state, spectrum) {
    if (state.state !== "live") return 0;
    return bindingEnergie({
      trouw: spectrum.trouw,
      joined: spectrum.joined,
      poles: this.#bindingPoles(state, spectrum)
    });
  }

  #bindingTotal(state) {
    const total = new CompensatedSum();
    for (const spectrum of Object.values(state.spectra)) {
      total.add(this.#bindingEnergieOf(state, spectrum));
    }
    return total.value;
  }

  #energy() {
    const total = new CompensatedSum();
    for (const state of this.#state.values()) total.add(this.#bindingTotal(state));
    return total.value;
  }

  // Each binding's books close at every Vonk, ε + T_◌ the same there before
  // and after it, and so do the Veld's.
  #assertTelraam(names = null) {
    const states = names
      ? [...names].map((name) => this.#state.get(name)).filter(Boolean)
      : [...this.#state.values()];
    for (const state of states) {
      if (state.state !== "live") continue;
      const base = this.#bindingBase.get(state.naam);
      const closure = this.#bindingTotal(state) + this.#insideOf(state.naam) + (state.bore ?? 0) - base;
      if (Math.abs(closure) > ARITHMETIC_EPSILON * Math.max(1, Math.abs(base))) {
        throw new InvariantViolationError(
          `The Telraam of ${state.naam} does not close: ${closure}.`
        );
      }
    }
    if (names) return;
    const closure = this.#energy() + this.#warmteTotal() + this.#mediumTotal() - this.#base - this.#giftIn.value + this.#takenUp.value;
    const scale = Math.max(1, Math.abs(this.#base));
    if (Math.abs(closure) > ARITHMETIC_EPSILON * scale) {
      throw new InvariantViolationError(
        `Telraam does not close: ${closure} at scale ${scale}.`
      );
    }
  }

  // --- Tijd ---------------------------------------------------------------

  // Formal Structure §II, Tijd: tᵢ = t̄ᵢ · exp( εᵢ / T_t ), t̄ᵢ read from the
  // Relaties it stands across in that give it Greep, its Zelf among them.
  #tijdAll(runtime, record, scope = null) {
    const Tt = this.#octaaf.waarden.Tt;
    const states = scope
      ? [...scope].map((name) => this.#state.get(name))
      : [...this.#state.values()];
    const before = new Map(states.map((state) => [state.naam, state.tijd]));
    for (const state of states) {
      if (state.leden.length !== 2) continue;
      state.tijd = tijd({
        inherited: state.waarden.t0,
        positiveTrouw: this.#positiveHeld(state),
        energyPerEfold: Tt
      });
    }
    for (const state of states) {
      if (state.leden.length !== 0) continue;
      const ownGreep = this.#greepZelf(state);
      let weighted = ownGreep * state.waarden.t0;
      let weight = ownGreep;
      for (const pairName of state.lidVan) {
        const pair = this.#state.get(pairName);
        const other = this.#partner(pair, state.naam);
        for (const spectrumName of this.#octaaf.spectra) {
          const pairWeight = positivePart(pair.spectra[spectrumName].trouw);
          if (
            pair.spectra[spectrumName].joined &&
            state.spectra[spectrumName].motion.n &&
            other.spectra[spectrumName].motion.n &&
            pairWeight > 0
          ) {
            weight += pairWeight;
            weighted += pairWeight * pair.tijd;
          }
        }
      }
      const inherited = weight > 0 ? weighted / weight : state.waarden.t0;
      state.tijdInherited = inherited;
      state.tijd = tijd({
        inherited,
        positiveTrouw: this.#positiveHeld(state),
        energyPerEfold: Tt
      });
    }
    for (const state of states) {
      if (!(state.tijd > 0) || !Number.isFinite(state.tijd)) {
        throw new InvariantViolationError(
          `${state.naam} produced an invalid Tijd: ${String(state.tijd)}.`
        );
      }
      if (record && state.tijd !== before.get(state.naam)) {
        runtime.emit("change", {
          relatie: state.naam,
          what: { quantity: "Tijd", before: before.get(state.naam), after: state.tijd }
        });
      }
    }
  }

  // εᵢ = nᵢ · ( y⁺_ii·n_ii + Σⱼ y⁺_ij·nⱼ ), each Trouw only once joined.
  #positiveHeld(state) {
    let value = 0;
    for (const name of this.#octaaf.spectra) {
      const spectrum = state.spectra[name];
      value += energyHeld({
        eigen: spectrum.motion.n,
        trouwZelf: spectrum.joined ? spectrum.trouw : 0,
        poleZelf: spectrum.zelf.n,
        partners: state.lidVan.map((pairName) => {
          const pair = this.#state.get(pairName);
          const pairSpectrum = pair.spectra[spectrum.naam];
          return {
            trouw: pairSpectrum.joined ? pairSpectrum.trouw : 0,
            poleOther: this.#partner(pair, state.naam).spectra[spectrum.naam].motion.n
          };
        })
      });
    }
    return value;
  }

  // --- Readings -------------------------------------------------------------

  #bindingRead(state, spectrum, zelfPole) {
    return bindingRead({
      leeg: spectrum.leeg,
      trouwZelf: spectrum.trouw,
      poleZelf: zelfPole === undefined ? spectrum.zelf.n : zelfPole,
      sides: this.#sidesOf(state, spectrum)
    });
  }

  #bindingStanding(state, spectrum) {
    return bindingStanding({
      leeg: spectrum.leeg,
      trouwZelf: spectrum.trouw,
      poleZelf: spectrum.zelf.n,
      sides: this.#sidesOf(state, spectrum)
    });
  }

  #sidesOf(state, spectrum) {
    if (state.leden.length !== 0) return [];
    return state.lidVan.map((pairName) => {
      const pair = this.#state.get(pairName);
      const other = this.#partner(pair, state.naam);
      const otherSpectrum = other.spectra[spectrum.naam];
      const side = this.#side(pair, state.naam, spectrum.naam);
      return {
        trouw: pair.spectra[spectrum.naam].trouw,
        poleRead: pole(side.echo, otherSpectrum.motion.th),
        poleStanding: otherSpectrum.motion.n
      };
    });
  }

  // Where it is not across, its Marge is how far everything that holds it
  // could still carry it across, Sᵢ + y⁺_ii + Σⱼ y⁺_ij − θᵢ (§II, Wijk).
  #holdAll(state, spectrum) {
    let held = spectrum.leeg + positivePart(spectrum.trouw);
    if (state.leden.length === 0) {
      for (const pairName of state.lidVan) {
        held += positivePart(this.#state.get(pairName).spectra[spectrum.naam].trouw);
      }
    }
    return held;
  }

  #greepZelf(state) {
    let hold = 0;
    for (const name of this.#octaaf.spectra) {
      const spectrum = state.spectra[name];
      if (spectrum.joined) hold += positivePart(spectrum.trouw);
    }
    return hold;
  }

  #greep(state) {
    let hold = this.#greepZelf(state);
    for (const pairName of state.lidVan) {
      hold += this.#greepZelf(this.#state.get(pairName));
    }
    return hold;
  }

  #depth(state) {
    let depth = 0;
    for (const pairName of state.lidVan) {
      const pair = this.#state.get(pairName);
      for (const spectrumName of this.#octaaf.spectra) {
        depth += positivePart(this.#side(pair, state.naam, spectrumName).z);
      }
    }
    for (const rouw of state.rouw) {
      for (const kept of Object.values(rouw.spectra)) depth += state.waarden.gR * positivePart(kept.z);
    }
    return depth;
  }

  #sigmaOf(state, runtime) {
    let sigmaSquared = 0;
    for (const spectrum of Object.values(state.spectra)) {
      sigmaSquared += (positivePart(spectrum.trouw) * state.waarden.ups) ** 2;
    }
    for (const pairName of state.lidVan) {
      const pair = this.#state.get(pairName);
      const other = this.#partner(pair, state.naam);
      const sigma = this.#distortion(state, other, pair, runtime);
      sigmaSquared += sigma ** 2 *
        Object.values(pair.spectra).reduce(
          (sum, spectrum) => sum + Math.abs(spectrum.trouw),
          0
        );
    }
    return Math.sqrt(sigmaSquared);
  }

  // The Medium's share of the Vervorming grows with how warm it stands, read
  // as the mean Warmte its bindings hold.
  #distortion(reader, other, pair, runtime) {
    const medium =
      this.#octaaf.waarden.kMed *
      this.#temperatureAt(reader) *
      Math.sqrt(this.#distance(reader, other) / this.#octaaf.medium.reach) *
      (1 + (pair ? runtime.moment - pair.born : 0) / this.#octaaf.waarden.ageMed);
    return Math.hypot(reader.waarden.ups, medium);
  }

  #spatialKey(place) {
    const cells = this.#octaaf.medium.axes.map((axis) =>
      this.#spatialCoordinate(place[axis])
    );
    return cells.every((cell) => cell !== null) ? cells.join("\0") : null;
  }

  #spatialCoordinate(value) {
    const cell = Math.floor(value / this.#octaaf.medium.reach);
    return Number.isSafeInteger(cell) ? cell : null;
  }

  #rebuildSpatialIndex() {
    if (!this.#spatialDirty) return;
    this.#spatialCells.clear();
    this.#spatialOverflow.clear();
    for (const state of this.#state.values()) {
      if (state.state !== "live" || state.leden.length !== 0 || state.course || !state.plaats) continue;
      const key = this.#spatialKey(state.plaats);
      if (key === null) {
        this.#spatialOverflow.add(state);
        continue;
      }
      const cell = this.#spatialCells.get(key);
      if (cell) cell.push(state);
      else this.#spatialCells.set(key, [state]);
    }
    this.#spatialDirty = false;
  }

  #perceivedCandidates(reader) {
    this.#rebuildSpatialIndex();
    const members = reader.leden.length === 0
      ? [reader]
      : reader.leden.map((name) => this.#state.get(name));
    const candidates = new Set(this.#spatialOverflow);
    for (const state of this.#state.values()) {
      if (
        state.state === "live" &&
        state.leden.length === 0 &&
        state.course
      ) {
        candidates.add(state);
      }
    }
    const size = this.#octaaf.medium.reach;
    for (const member of members) {
      if (!(member.waarden.thetaPi > 0)) {
        return [...this.#state.values()];
      }
      const radius = size * -Math.log(member.waarden.thetaPi);
      const ranges = this.#octaaf.medium.axes.map((axis) => {
        let nearest = Infinity;
        let farthest = -Infinity;
        for (const place of this.#places(member)) {
          nearest = Math.min(nearest, place[axis] - radius);
          farthest = Math.max(farthest, place[axis] + radius);
        }
        const low = this.#spatialCoordinate(nearest);
        const high = this.#spatialCoordinate(farthest);
        return low === null || high === null ? null : [low, high];
      });
      if (ranges.some((range) => range === null)) {
        return [...this.#state.values()];
      }
      const cells = ranges.reduce((count, [low, high]) => count * (high - low + 1), 1);
      if (!Number.isSafeInteger(cells) || cells > 4096) {
        return [...this.#state.values()];
      }
      const indices = new Array(ranges.length);
      const visit = (dimension) => {
        if (dimension < ranges.length) {
          const [low, high] = ranges[dimension];
          for (let value = low; value <= high; value += 1) {
            indices[dimension] = value;
            visit(dimension + 1);
          }
          return;
        }
        for (const state of this.#spatialCells.get(indices.join("\0")) ?? []) {
          candidates.add(state);
        }
      };
      visit(0);
    }
    return [...candidates];
  }

  #reach(a, b) {
    return Math.exp(-this.#distance(a, b) / this.#octaaf.medium.reach);
  }

  #waarnemingReach(reader, other) {
    if (reader.leden.length === 0) return this.#reach(reader, other);
    const reads = reader.leden.filter((name) => {
      const lid = this.#state.get(name);
      return this.#reach(lid, other) > lid.waarden.thetaPi;
    }).length;
    return reads / reader.leden.length;
  }

  #trek(state) {
    return state.leden.length === 0
      ? state.waarden.D
      : state.leden.reduce((sum, name) => sum + this.#trek(this.#state.get(name)), 0);
  }

  #distance(a, b) {
    const placesA = this.#places(a);
    const placesB = this.#places(b);
    let total = 0;
    let count = 0;
    for (const pa of placesA) {
      for (const pb of placesB) {
        let square = 0;
        for (const axis of this.#octaaf.medium.axes) {
          const delta = pa[axis] - pb[axis];
          square += delta * delta;
        }
        total += Math.sqrt(square);
        count += 1;
      }
    }
    return count > 0 ? total / count : 0;
  }

  #places(state) {
    if (state.course) return [this.#plaatsOf(state)];
    if (state.plaats) return [state.plaats];
    return state.leden.flatMap((name) => this.#places(this.#state.get(name)));
  }

  // The Vertraging is how long the Medium takes to carry a signal between
  // two Plaatsen.
  #delay(from, to) {
    return this.#distance(from, to) / this.#octaaf.medium.speed;
  }

  #pair(a, b) {
    const name = this.#pairByMembers.get([a.naam, b.naam].sort().join("\0"));
    return name ? this.#state.get(name) : null;
  }

  #partner(pair, member) {
    const other = pair.leden[0] === member ? pair.leden[1] : pair.leden[0];
    return this.#state.get(other);
  }

  #side(pair, member, spectrum) {
    const value = pair.spectra[spectrum].sides[member];
    if (!value) {
      throw new InvariantViolationError(
        `${pair.naam} has no side for ${member} on ${spectrum}.`
      );
    }
    return value;
  }

  #aimAt(spectrum, moment) {
    for (let index = spectrum.aimHistory.length - 1; index >= 0; index -= 1) {
      if (spectrum.aimHistory[index].moment <= moment) {
        return spectrum.aimHistory[index].naam;
      }
    }
    return null;
  }

  #valueAtPast(state, spectrum, moment) {
    for (let index = spectrum.history.length - 1; index >= 0; index -= 1) {
      const motion = spectrum.history[index];
      if (motion.t0 <= moment) return eigenValueAt(motion, moment);
    }
    return spectrum.history[0].x0;
  }

  #relatieEigenValue(state, spectrum, moment) {
    if (state.leden.length === 0) return eigenValueAt(spectrum.motion, moment);
    if (spectrum.motion.wait !== null) return spectrum.motion.th;
    const weight = this.#normalisedLeden(state, spectrum);
    return weight.reduce(
      (sum, term) => sum + term.weight * eigenValueAt(term.motion, moment),
      0
    );
  }

  #relatieEigenTarget(state, spectrum) {
    const weight = this.#normalisedLeden(state, spectrum);
    return weight.reduce((sum, term) => sum + term.weight * term.motion.target, 0);
  }

  #normalisedLeden(state, spectrum) {
    const weighted = this.#weightedLeden(state, spectrum);
    const total = weighted.reduce((sum, term) => sum + term.weight, 0);
    const terms = total > 0
      ? weighted
      : weighted.map((term) => ({ ...term, weight: 1 }));
    const denominator = terms.reduce((sum, term) => sum + term.weight, 0);
    return terms.map((term) => ({ ...term, weight: term.weight / denominator }));
  }

  #weightedLeden(state, spectrum) {
    return state.leden.map((name) => {
      const lid = this.#state.get(name);
      return { weight: this.#greep(lid), motion: lid.spectra[spectrum.naam].motion };
    });
  }

  #computeMaximumDelay() {
    let maximum = 0;
    const readers = [...this.#state.values()].filter(
      (state) => state.leden.length === 0 && state.state === "live"
    );
    const sources = this.#octaaf.medium.course
      ? [...this.#gravitating].map((name) => this.#state.get(name))
      : readers;
    for (const reader of readers) {
      for (const source of sources) {
        if (reader !== source) maximum = Math.max(maximum, this.#delay(reader, source));
      }
    }
    return maximum;
  }

  #change(runtime, state, spectrum, quantity, before, after, other = null) {
    if (Object.is(before, after)) return;
    runtime.emit("change", {
      relatie: state.naam,
      other,
      spectrum: spectrum?.naam ?? null,
      what: { quantity, before, after }
    });
  }

  #increment(key) {
    this.#statistics[key] = (this.#statistics[key] ?? 0) + 1;
  }
}
