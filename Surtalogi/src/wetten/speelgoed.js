import { OpeningRefusedError, InvariantViolationError } from "../errors.js";
import { Vervorming } from "../vervorming.js";
import { Wet } from "../wet.js";
import { ARITHMETIC_EPSILON, CompensatedSum } from "../math.js";
import {
  bindingEnergie,
  bindingRead,
  bindingStanding,
  crossingMoment,
  echoStep,
  eigenMotion,
  eigenValueAt,
  energyHeld,
  fadeDiepte,
  fadeGewenning,
  gapHelling,
  growDiepte,
  growGewenning,
  learnTrouw,
  lookClaim,
  marge,
  mediumYield,
  passingOf,
  pole,
  positivePart,
  quantaIn,
  QUANTUM_HAIR,
  sideOf,
  tijd,
  trajectorySwitch,
  valueOf,
  vonkParts,
  weightedCrossingMoment,
  wijk,
  zinStrength
} from "../formulas.js";
import { validateSpeelgoedOpening } from "./speelgoed-validation.js";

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

// What a kept past held at a moment: its newest entry by then, or its oldest
// where none is as old.
function indexAt(past, moment) {
  let index = past.length - 1;
  while (index > 0 && past[index].t0 > moment) index -= 1;
  return index;
}

function heldAt(past, moment) {
  return past[indexAt(past, moment)];
}

function newest(past) {
  return past[past.length - 1];
}

// What a kept course runs between, from where it stood to where it heads: of a
// whole, what all its Solos run between.
function runs({ wait, th, x0, target, between }) {
  if (wait !== null) return [th, th];
  return between ?? (x0 < target ? [x0, target] : [target, x0]);
}

// Whether two readings of a whole read the same Leden, each by the same weight
// and on the same course, or held at the same Drempel.
function readsAlike(before, after) {
  return before.length === after.length && before.every((term, k) =>
    term.weight === after[k].weight && (term.motion === after[k].motion ||
      (term.motion.held === true && after[k].motion.held === true && term.motion.th === after[k].motion.th)));
}

// Who they are, whatever order they are named in.
function keyOf(leden) {
  return [...leden].sort().join("\0");
}

const TRAJECTORY_SWITCHES = Object.freeze({
  Ontwaking: { from: "Zweven", to: "Leven", direction: 1, thresholds: 1 },
  Herrijzenis: { from: "Dood", to: "Leven", direction: 1, thresholds: 2 },
  Bezinking: { from: "Leven", to: "Zweven", direction: -1, thresholds: 1 },
  Verkwisting: { from: "Leven", to: "Dood", direction: -1, thresholds: 2 },
  Ontdooiing: { from: "Dood", to: "Zweven", direction: 1, thresholds: 1 },
  Verstijving: { from: "Zweven", to: "Dood", direction: -1, thresholds: 1 }
});

function validEcho(spectrum) {
  return spectrum && Number.isFinite(spectrum.echo) && Number.isFinite(spectrum.rate);
}

function validEchoHolder(holder) {
  return holder && holder.spectra && Object.values(holder.spectra).every(validEcho);
}

function validRouwHolder(holder) {
  return validEchoHolder(holder) &&
    Object.values(holder.spectra).every((spectrum) => Number.isFinite(spectrum.signal));
}

function validRest(rest) {
  return rest === null || validRouwHolder(rest);
}

function validTraagheidState(state) {
  const holders = state.leden.length > 0 ? state.sides : state.kept;
  return Number.isFinite(state.waarden?.I0) &&
    state.waarden.I0 >= 0 &&
    Object.values(state.spectra).every((spectrum) =>
      Number.isFinite(spectrum.zelfEchoRate) &&
      validTrajectory(spectrum.trajectory, state.naam)
    ) &&
    Array.isArray(state.rouw) &&
    state.rouw.every(validRouwHolder) &&
    Boolean(holders) &&
    Object.values(holders).every(validEchoHolder);
}

function validTrajectory(trajectory, relationName) {
  if (!trajectory || typeof trajectory !== "object") return false;
  if (!["Zweven", "Leven", "Dood"].includes(trajectory.state)) return false;
  if (trajectory.symbol !== (trajectory.state === "Leven" ? "?" : trajectory.state === "Dood" ? "!" : "'")) return false;
  for (const name of ["gap", "previousGap", "helling", "previousHelling", "at", "previousAt", "thetaLambda"]) {
    if (!Number.isFinite(trajectory[name])) return false;
  }
  if (!(trajectory.thetaLambda > 0) || ![-1, 0, 1].includes(trajectory.keptSide)) return false;
  if (!Number.isInteger(trajectory.version) || trajectory.version < 0 || typeof trajectory.waking !== "boolean") return false;
  if (trajectory.frozenGap !== null && !Number.isFinite(trajectory.frozenGap)) return false;
  if (trajectory.frozenAt !== null && !Number.isFinite(trajectory.frozenAt)) return false;
  if (trajectory.pending === null) return true;
  const pending = trajectory.pending;
  const expected = pending && TRAJECTORY_SWITCHES[pending.name];
  return Boolean(expected) &&
    typeof pending === "object" &&
    pending.from === expected.from &&
    pending.to === expected.to &&
    pending.direction === expected.direction &&
    pending.thresholds === expected.thresholds &&
    typeof pending.awakened === "boolean" &&
    pending.binding === relationName &&
    (pending.energie === null || Number.isFinite(pending.energie)) &&
    typeof pending.waiting === "boolean";
}

export class SpeelgoedWet extends Wet {
  static id = "surtalogi.speelgoed";
  static capabilities = Object.freeze({
    spectra: "multiple, each with its own Zin, Echoes, Gewenning and Diepte",
    topology: "Solos, Duos, Relaties of all of three or more, and Relaties of Relaties, at any depth within one Octaaf; cross-Octaaf meetings and unions are unsupported",
    looks: "every Relatie looks by its own Tijd, and only where Stilte stands open: at one from whom something new has reached it since it last read it, or where its own reach or pull at that one has turned",
    warmte: "kept inside each Relatie; a declared Medium field or outside supply is traded at crossings",
    courses: "a Solo's Plaats held as its course where its Medium carries courses, until a Schrift writes another; this Wet bends none",
    forming: "where two Zins answer, the Duo of the two that answered forms, and beside it, where one is a Relatie of Leden, the Relatie of all those Leden and the other; each Trouw at y⁰, where the Octaaf declares vorming; otherwise the Veld halts with a refusal",
    einde: "a Relatie ends at a Vonk of its own that leaves it unable to hold, and every Relatie it stands in ends with it, at every level; each leaves its Rouw",
    scheiding: "two part where each lets go of its last aim at the other while it still reads an aim of the other's, at the later of the two or once what the parting lacks can be given; where the one is a Lid of a larger Relatie and the other the rest of it, read as one, that Relatie ends with their Duo",
    lack: "a parting takes what it lacks from the bonds its Leden hold outside it, and waits, bound, where they cannot give it",
    start: "a Winst past the Vol pole bears a newborn for each θ_new of its excess, bound to each parent by its share and carried by the one that binds it most; the Relatie of the parents and the newborn forms beside",
    turning: "where no Solo lives, the Veld turns: it records the net Trouw of retained Solo Zelf-Rouw for the next Veld; ended-whole Zelf-Rouw, individual Rouw state and resting Warmte are not carried",
    trajectories: "gap and Helling read at the Relatie's own looks; Zweven, Leven and Dood enter through their six named switch crossings, each booked as a Vonk",
    traagheid: "each Echo keeps the rate of its second-order filter; I⁰ = 0 is the first-order limit, and I⁰ > 1/4 overshoots before settling",
    rouw: "kept by each Partner, and by each Lid of a larger Relatie, and never fading; it moves only at the looks that read something alike with it, and past the last signals by its keeper's Vervorming alone; what reads alike is one; it leans its keeper's Zelf",
    zelfRouw: "an ended Solo leaves Zelf-Rouw in the Medium's Warmte, one of each sign, and a forming binds its share; Zelf-Rouw from an ended Relatie of Leden is omitted",
    nesting: "at every level by one structural rule, with the documented look and Echo simplifications: a Relatie of Leden is read, looks, aims, answers, crosses, bears and ends as one",
    kringen: "unsupported by this Wet: no Medium lays one",
    axes: "read only as where each stands: no aim, Echo or Gewenning of a Plaats is kept, and no look of a Zelf at itself moves how far it reads another",
    reinkarnatie: "an ended Solo leaves Zelf-Rouw in the Medium, and a later forming binds its share; ended Relaties of Leden are not retained",
    departures: "one Octaaf's SpeelgoedWet does not implement cross-Octaaf meetings; Vreemdelingen are read separately; novelty ignores the colour/Vervorming of a look; Plaats has no aim/Echo state and one speed serves every Spectrum; whole looks close Solo Echoes at each Solo's Tijd; Rouw merging and Zelf-Rouw provenance are simplified, and turning carries net Trouw only; Massa/composition is tracked only for course-bearing Solos; courses stay below the Medium speed; newborn and unread-Rouw starting states are simplified",
    gevoelen: "unsupported by this Wet",
    brein: "unsupported by this Wet",
  });

  #octaaf;
  #state = new BookOrder();
  // Relaties that may wait on Warmte for a crossing, or for a wear: a
  // superset, kept as they begin to wait and pruned where they no longer do;
  // and the Duos both sides have let go of, waiting on what they lack.
  #hungry = new Set();
  #wearWaiting = new Set();
  #parting = new Set();
  #plans = 0;
  // Every Relatie of Leden that stands, by who its Leden are.
  #byLeden = new Map();
  #noise;
  // Formal Structure §VI, The supply: the Warmte inside each Relatie, where its
  // own Trouw is booked.
  #inside = new Map();
  #bindingBase = new Map();
  #base = 0;
  #ledger = new Map();
  #maximumDelay = 0;
  #statistics = {};
  #now = 0;
  // The Warmte the Medium keeps outside every Relatie, and the retained Solo
  // Zelf-Rouw resting in it, one aggregate of each sign of Trouw.
  // Formal Structure §VI, Where it stands: the Medium keeps its Warmte at the
  // Plaatsen its own Leden stand, stretch by stretch. A Medium declared with
  // no field is one stretch.
  #cells = new Map();
  #fieldOf = null;
  // Where each Solo stands, by stretches of the Medium's reach, the farthest
  // any Waarneming reaches, and for each Relatie those that may hear of it.
  #index = new Map();
  #widest = 0;
  #heard = new Map();
  // What an event moved, read again once it is done: the Relaties whose Warmte
  // it moved; those whose Binding, Trouw or Tijd it moved, which travel anew;
  // those a whole reads otherwise from now; those whose Tijd it reads anew;
  // those others may hear of; and those whose next look is planned again.
  #moved = new Set();
  #bent = new Set();
  #reread = new Set();
  #paced = new Set();
  #stirred = new Set();
  #waking = new Set();
  #trajectoryReads = new Map();
  // Lezingen kept until what they are read from moves: each one's Greep and
  // how it weighs its Leden, until a Trouw moves; the Relaties each stands in,
  // until one forms or ends; and what the Medium sets between two that stand
  // still, until one is set down elsewhere.
  #greeps = new Map();
  #weights = new Map();
  #aboves = new Map();
  #sides = new Map();
  #gaps = new WeakMap();
  #overlaps = new WeakMap();
  #gift = 0;
  #giftIn = new CompensatedSum();
  #takenUp = new CompensatedSum();
  #ended = [];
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
    validateSpeelgoedOpening(this.#octaaf, relaties);
  }

  // One value on each Spectrum.
  #each(read) {
    const out = Object.create(null);
    for (const naam of this.#octaaf.spectra) out[naam] = read(naam);
    return out;
  }

  // What a Relatie holds as it stands, however it came to be: one form for
  // every kind, at every level (Formal Structure §II.1, What a Relatie holds).
  #stand({ naam, kind, octaaf, leden, waarden, plaats = null, koers = null, massa = null, comes = null }) {
    const now = this.#now;
    const lids = leden.map((lid) => this.#state.get(lid));
    const state = {
      naam,
      kind,
      octaaf,
      leden: [...leden],
      lidVan: [],
      // The Solos it is made of, through every level, and how many levels deep
      // it nests: its Leden never change, so neither do these.
      solos: lids.length === 0 ? [naam] : lids.flatMap((lid) => lid.solos),
      level: lids.reduce((level, lid) => Math.max(level, lid.level + 1), 0),
      waarden: copy(waarden),
      spectra: Object.create(null),
      state: "live",
      // How often each Relatie it was the first of has formed (#nameOf).
      formed: Object.create(null),
      born: now,
      endedAt: null,
      // When it came to stand where others read it, where the Veld saw it come;
      // when a Schrift last set it down elsewhere; and when it last came out of
      // a whole it was read in.
      comes,
      moved: null,
      bare: null,
      tijd: waarden.t0,
      bore: 0,
      rouw: [],
      lastZelfLook: now,
      nextZelfLook: null,
      zelfLookVersion: 0,
      // What it last read of each one it perceives, when Stilte opens towards
      // each, and what each is owed of its looks.
      read: Object.create(null),
      opens: Object.create(null),
      owed: Object.create(null),
      due: now,
      nextLook: null,
      lookVersion: 0
    };
    if (leden.length > 0) {
      // Formal Structure §III, Trek: a whole pulls with its Leden's Trek read
      // together, D_K = Σ D_l.
      state.waarden.D = lids.reduce((sum, lid) => sum + lid.waarden.D, 0);
      // Each side's own of what it reads there, and who has let go of whom.
      return Object.assign(state, { sides: Object.create(null), loose: Object.create(null) });
    }
    return Object.assign(state, {
      // Where it stands and, on a Medium that carries courses, how it moves
      // from there since.
      plaats: { ...plaats },
      koers: koers ? { ...koers } : null,
      since: now,
      massa,
      carried: null,
      carriedDuo: null,
      // Its readings of Vreemdelingen, one for each Kleur it reads them in, and
      // its Diepte as it stood, as far back as a reader can still ask for it.
      kept: Object.create(null),
      depths: [{ t0: now, z: 0 }]
    });
  }

  #spectrum({
    naam, eigen = 0, drempel, leeg, trouw, joined = false, zelfEigen, zelfEcho = eigen,
    zelfEchoRate = 0, pole: n = pole(eigen, drempel), zelfPole = pole(zelfEigen, 0.5 * trouw)
  }) {
    const motion = { ...eigenMotion(eigen, drempel, n), t0: this.#now };
    return {
      naam,
      motion,
      // The run of motions it took, or, of a Relatie of Leden, the readings of
      // its Leden together, as far back as a signal can still be on its way.
      history: [{ ...motion }],
      zelf: { ...eigenMotion(zelfEigen, 0.5 * trouw, zelfPole), t0: this.#now, planned: null },
      zelfEcho,
      zelfEchoRate,
      leeg,
      trouw,
      joined,
      born: { leeg, trouw },
      eta: 0,
      wijk: 0,
      wearWait: null,
      trajectory: null,
      // Formal Structure §II: a Relatie holds its aim on each Spectrum.
      aim: null,
      aimHistory: [{ t0: this.#now, naam: null }]
    };
  }

  open(runtime) {
    const moment = runtime.moment;
    this.#now = moment;
    const relaties = runtime.relaties();
    const solos = relaties.filter((relatie) => relatie.leden.length === 0).length;
    // Each enters in the order it is declared, and stands once its Leden do.
    for (const { naam } of relaties) this.#state.set(naam, null);
    const declared = new Map(relaties.map((relatie) => [relatie.naam, relatie]));
    const stand = (relatie) => {
      if (this.#state.get(relatie.naam) !== null) return;
      for (const lid of relatie.leden) stand(declared.get(lid));
      const solo = relatie.leden.length === 0;
      const state = this.#stand(relatie);
      for (const naam of this.#octaaf.spectra) {
        const values = relatie.spectra[naam];
        // Schrift I §IV.3: a Veld that opens from a turning begins with the
        // old one's Rouw as its Trouw, shared evenly among its first Solos.
        // Each share is given in whole Quanta: the part below one stays in Stilte.
        const share = solo ? (this.#octaaf.stilte?.[naam] ?? 0) / solos : 0;
        const trouw = values.trouw + Math.sign(share) * quantaIn(share, this.#yq) * this.#yq;
        state.spectra[naam] = this.#spectrum({ ...values, naam, eigen: solo ? values.eigen : 0, trouw });
      }
      for (const lid of relatie.leden) {
        state.sides[lid] = {
          lastLook: moment,
          spectra: this.#each((naam) => ({ rate: 0, Z: 0, z: 0, ...relatie.spectra[naam].zijden[lid] }))
        };
      }
      this.#state.set(state.naam, state);
    };
    relaties.forEach(stand);
    const states = [...this.#state.values()];
    const wholes = states.filter((state) => state.leden.length > 0);
    for (const state of wholes) {
      for (const lid of state.leden) this.#state.get(lid).lidVan.push(state.naam);
      this.#byLeden.set(keyOf(state.leden), state.naam);
    }
    this.#noise = new Vervorming();
    // Formal Structure §VI, Where it stands: a Veld opens even, every inside
    // holding the Warmte its Medium declares at the opening temperature.
    for (const state of states) {
      const sum = new CompensatedSum();
      sum.add(this.#octaaf.medium.warmte);
      this.#inside.set(state.naam, sum);
    }
    this.#openMedium(moment);
    for (const state of [...this.#solos(), ...wholes]) this.#enter(state);
    if (!Number.isFinite(this.#maximumDelay)) {
      throw new OpeningRefusedError(
        `${this.#octaaf.naam}: the Medium cannot represent the Vertraging between its opening Plaatsen.`,
        { code: "INVALID_MEDIUM" }
      );
    }
    for (const state of this.#outward(wholes)) this.#readLeden(state);
    for (const state of states) this.#openTrajectory(state);
    for (const state of wholes) {
      for (const lid of state.leden) {
        const reader = this.#state.get(lid);
        this.#acquaint(reader, state.leden.length === 2 ? this.#partner(state, lid) : state);
      }
    }
    for (const state of this.#solos()) state.depths = [{ t0: moment, z: this.#depth(state) }];
    for (const state of this.#outward(states).reverse()) {
      this.#readTijd(state);
      state.due = moment + this.#step(state);
    }
    for (const state of states) {
      this.#bent.add(state);
      this.#planZelfLook(state, runtime);
      this.#openBooks(state.naam, this.#bindingTotal(state) + this.#insideOf(state.naam));
    }
    this.#settle(runtime);
    this.#base = this.#energy() + this.#warmteTotal() + this.#mediumTotal();
    runtime.emit("change", {
      what: { quantity: "Telraam.base", before: null, after: this.#base }
    });
  }

  // From the innermost out, each level in the book's order.
  #outward(states) {
    return [...states].sort((a, b) => a.level - b.level);
  }

  handle(event, runtime) {
    this.#now = runtime.moment;
    this.#moved.clear();
    const state = this.#state.get(event.relatie);
    if (!state || state.state !== "live") return false;
    const result = this.#handle(state, event, runtime);
    this.#settle(runtime);
    return result;
  }

  #handle(state, event, runtime) {
    this.#noise.takeCount();
    switch (event.kind) {
      case "look": {
        if (state.lookVersion !== event.version) return false;
        const at = this.#look(state, runtime);
        return at === null ? false : { what: { draws: this.#noise.takeCount(), at } };
      }
      case "zelf look":
        if (state.zelfLookVersion !== event.version) return false;
        this.#zelfLook(state, runtime);
        return { what: { draws: this.#noise.takeCount() } };
      case "crossing":
        return this.#cross(state, event, runtime);
      case "switch":
        return this.#switch(state, event, runtime);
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
    if (state.leden.length > 0) {
      return runtime.refuse(
        "A Schrift cannot replace the Eigen of a Relatie of Leden; its Eigen is read from its Leden.",
        { relatie: state.naam, code: "UNSUPPORTED_DUO_SCHRIFT" }
      );
    }
    if (event.carries && typeof event.carries === "object") {
      this.#writePlaats(state, event.carries, runtime);
      this.#settle(runtime);
      return true;
    }
    if (typeof event.carries !== "number" || !Number.isFinite(event.carries)) {
      return runtime.refuse("A Schrift value must be a finite number.", {
        relatie: event.relatie,
        code: "INVALID_SCHRIFT"
      });
    }
    const spectrum = event.spectrum && state.spectra[event.spectrum];
    if (!spectrum) {
      return runtime.refuse(
        `Schrift names no Spectrum on ${event.relatie}: ${event.spectrum}.`,
        { relatie: event.relatie, spectrum: event.spectrum }
      );
    }
    // It waits, where it waited, until it is written (§II.1): what is written
    // carries it from where it stood, and every Relatie it is read in with it.
    const { motion } = spectrum;
    const before = eigenValueAt(motion, this.#now);
    Object.assign(motion, { x0: before + event.carries, t0: this.#now, wait: null, version: motion.version + 1 });
    this.#change(runtime, state, spectrum, "Eigen", before, before + event.carries);
    this.#bent.add(state);
    this.#settle(runtime);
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
    const whole = state.leden.length > 0;
    const spectra = {};
    for (const spectrum of Object.values(state.spectra)) {
      setOwn(spectra, spectrum.naam, {
        eigen: this.#eigen(state, spectrum),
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
        zelfEchoRate: spectrum.zelfEchoRate,
        zin: spectrum.aim,
        ...(whole ? {
          sides: Object.fromEntries(state.leden.map((lid) => [lid, { ...state.sides[lid].spectra[spectrum.naam] }]))
        } : {}),
        eta: spectrum.eta,
        wijk: spectrum.wijk,
        trajectory: spectrum.trajectory ? this.#trajectoryView(spectrum.trajectory) : null,
        energie: this.#bindingEnergieOf(state, spectrum),
        wait: spectrum.motion.wait ?? spectrum.zelf.wait ??
          (spectrum.wearWait || spectrum.trajectory?.pending?.waiting ? "hunger" : null)
      });
    }
    return {
      naam: state.naam,
      kind: state.kind,
      octaaf: state.octaaf,
      state: state.state,
      leden: [...state.leden],
      lidVan: [...state.lidVan],
      solos: [...state.solos],
      plaats: whole ? null : this.#plaatsOf(state),
      tijd: state.tijd,
      traagheid: state.waarden.I0,
      trek: state.waarden.D,
      greep: this.#greep(state),
      diepte: this.#depth(state),
      warmte: this.#insideOf(state.naam),
      bore: state.bore,
      carriedBy: state.carried ?? null,
      temperature: this.#temperatureAt(state),
      ...(state.koers ? { koers: { ...state.koers }, massa: this.#massa(state) } : {}),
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
      births: this.#births,
      turned: this.#turned,
      bindingBase: sums(this.#bindingBase),
      base: this.#base,
      ledger: sums(this.#ledger),
      maximumDelay: this.#maximumDelay,
      statistics: { ...this.#statistics },
      state: [...this.#state.values()].map((state) => copy(state))
    };
  }

  restore(saved, runtime) {
    this.#now = runtime.moment;
    if (
      !saved ||
      saved.id !== SpeelgoedWet.id ||
      !Array.isArray(saved.state) ||
      !saved.inside ||
      !saved.bindingBase ||
      !Array.isArray(saved.cells) ||
      !saved.cells.every((entry) =>
        Array.isArray(entry) &&
        entry.length === 2 &&
        entry[1]?.rest &&
        validRest(entry[1].rest.positive) &&
        validRest(entry[1].rest.negative)
      ) ||
      !saved.state.every((state) =>
        Array.isArray(state.solos) &&
        Array.isArray(state.leden) &&
        state.read &&
        Number.isFinite(state.waarden?.thetaLambda) &&
        state.waarden.thetaLambda > 0 &&
        state.spectra &&
        validTraagheidState(state) &&
        (state.leden.length > 0 ? state.sides : state.kept)
      )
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
    this.#births = saved.births ?? 0;
    this.#turned = saved.turned ?? null;
    this.#bindingBase = sums(saved.bindingBase);
    this.#base = saved.base;
    this.#ledger = sums(saved.ledger);
    this.#maximumDelay = saved.maximumDelay;
    this.#statistics = { ...saved.statistics };
    this.#state = new BookOrder();
    for (const state of saved.state) this.#state.set(state.naam, copy(state));
    const spread = (kept) => Object.assign(kept, { spectra: dictionary(kept.spectra) });
    for (const state of this.#state.values()) {
      spread(state);
      for (const rouw of state.rouw) spread(rouw);
      for (const field of ["read", "opens", "owed", "formed"]) state[field] = dictionary(state[field]);
      for (const read of Object.values(state.read)) {
        for (const field of ["reach", "shown", "pull", "answers", "echo"]) if (read[field]) read[field] = dictionary(read[field]);
      }
      if (state.leden.length === 0) {
        state.kept = dictionary(state.kept);
        for (const kept of Object.values(state.kept)) spread(kept);
        continue;
      }
      state.sides = dictionary(state.sides);
      for (const side of Object.values(state.sides)) spread(side);
      state.loose = dictionary(state.loose);
      if (state.state === "live") this.#byLeden.set(keyOf(state.leden), state.naam);
    }
    const live = [...this.#state.values()].filter((state) => state.state === "live");
    for (const state of this.#outward(live)) {
      this.#enter(state);
      if (this.#waitsOnWarmte(state)) this.#hungry.add(state.naam);
      if (Object.values(state.spectra).some((spectrum) => spectrum.wearWait)) this.#wearWaiting.add(state.naam);
      if (state.leden.length === 2 && state.leden.every((lid) => lid in state.loose)) this.#parting.add(state.naam);
    }
    for (const state of live) {
      for (const naam in state.read) this.#heard.get(naam)?.add(state);
    }
  }

  // --- Where each stands ----------------------------------------------------

  // The Solos that live, in the book's order.
  #solos() {
    return [...this.#state.values()].filter((state) => state.leden.length === 0 && state.state === "live");
  }

  // Formal Structure §II, Distance: a Plaats is held as its course, and
  // between Vonken it keeps that course until a Schrift writes another.
  #plaatsOf(state) {
    if (!state.koers) return { ...state.plaats };
    const elapsed = this.#now - state.since;
    return Object.fromEntries(this.#octaaf.medium.axes.map((axis) => [
      axis,
      state.plaats[axis] + state.koers[axis] * elapsed
    ]));
  }

  // All the Energie within a Lid: what it is made of, the Trouw its own
  // Relatie holds, and the Warmte inside it.
  #massa(state) {
    return state.massa + this.#bindingTotal(state) + this.#insideOf(state.naam);
  }

  // How far a Waarneming reaches: where π falls to its own Drempel, θ_π.
  #span(state) {
    const { thetaPi } = state.waarden;
    return thetaPi >= 1 ? 0 : thetaPi > 0 ? -Math.log(thetaPi) * this.#octaaf.medium.reach : Infinity;
  }

  #stretch(value) {
    return Math.floor(value / this.#octaaf.medium.reach);
  }

  #stretchOf(plaats) {
    return this.#octaaf.medium.axes.map((axis) => this.#stretch(plaats[axis])).join(",");
  }

  // Formal Structure §XIX, Reach bounds the reading: those that may stand
  // within reach of one, or it of them, are found through the index; all are
  // walked only where courses move them, or where the stretches to look
  // through are more than those anyone stands in.
  #around(state) {
    const ranges = this.#octaaf.medium.axes.map((axis) => [
      this.#stretch(state.plaats[axis] - this.#widest),
      this.#stretch(state.plaats[axis] + this.#widest)
    ]);
    const stretches = ranges.reduce((count, [low, high]) => count * (high - low + 1), 1);
    if (state.koers || !(stretches <= this.#index.size) || !ranges.flat().every(Number.isSafeInteger)) {
      return this.#solos().filter((other) => other !== state);
    }
    const keys = ranges.reduce(
      (found, [low, high]) => found.flatMap((key) =>
        Array.from({ length: high - low + 1 }, (_, k) => [...key, low + k])),
      [[]]
    );
    return keys.flatMap((key) => [...(this.#index.get(key.join(",")) ?? [])])
      .filter((other) => other !== state && other.state === "live");
  }

  // The Solos that may stand within reach of any one is made of, or it of
  // them, its own apart.
  #near(state) {
    const near = new Set();
    for (const naam of state.solos) {
      for (const other of this.#around(this.#state.get(naam))) near.add(other);
    }
    for (const naam of state.solos) near.delete(this.#state.get(naam));
    return near;
  }

  // One comes to stand where it stands: who may hear of whom is read, both
  // ways. A Relatie of Leden hears only by its Leden, so it joins as they come
  // to answer (#answered). Where no Waarneming reaches another, no one hears
  // of any.
  #enter(state) {
    this.#heard.set(state.naam, new Set());
    const solo = state.leden.length === 0;
    if (solo) this.#widest = Math.max(this.#widest, this.#span(state));
    if (this.#widest === 0) return;
    if (solo) {
      for (const other of this.#solos()) {
        if (other !== state) this.#maximumDelay = Math.max(this.#maximumDelay, this.#between(state, other).delay);
      }
      if (!state.koers) {
        const key = this.#stretchOf(state.plaats);
        if (!this.#index.has(key)) this.#index.set(key, new Set());
        this.#index.get(key).add(state);
      } else if (Number.isFinite(this.#widest)) {
        this.#maximumDelay = Math.max(this.#maximumDelay, this.#widest / this.#octaaf.medium.speed);
      }
    }
    for (const other of this.#near(state)) {
      this.#mayHear(other, state);
      if (!solo) continue;
      this.#mayHear(state, other);
      for (const whole of this.#above(other)) this.#mayHear(state, whole);
    }
    if (state.leden.length > 2) {
      for (const naam of state.solos) this.#mayHear(this.#state.get(naam), state);
    }
  }

  #mayHear(solo, other) {
    if (this.#span(solo) === 0) return;
    if (solo.koers || this.#reaches(solo, this.#reach(solo, other))) this.#heard.get(other.naam)?.add(solo);
  }

  // It stands there no more, and reads no one from there.
  #leave(state) {
    if (state.leden.length === 0 && !state.koers) this.#index.get(this.#stretchOf(state.plaats))?.delete(state);
    for (const readers of this.#heard.values()) readers.delete(state);
  }

  // A Schrift on a Plaats: its host writes where a Lid stands or, where its
  // Medium carries courses, how it moves, from this moment on.
  #writePlaats(state, value, runtime) {
    const { axes, speed } = this.#octaaf.medium;
    const refuse = (message, code) => runtime.refuse(message, { relatie: state.naam, code });
    const next = {};
    for (const part of state.koers ? ["plaats", "koers"] : ["plaats"]) {
      const given = value[part];
      if (given === undefined) continue;
      if (!given || typeof given !== "object" || !axes.every((axis) => Number.isFinite(given[axis]))) {
        refuse(`A Schrift on ${state.naam} needs a finite ${part} on every axis.`, "INVALID_SCHRIFT");
      }
      next[part] = Object.fromEntries(axes.map((axis) => [axis, given[axis]]));
    }
    if (!next.plaats && !next.koers) {
      refuse(`A Schrift on ${state.naam} writes a plaats${state.koers ? ", a koers or both" : ""}.`, "INVALID_SCHRIFT");
    }
    if (next.koers && !(Math.hypot(...Object.values(next.koers)) < speed)) {
      refuse(`${state.naam}: no koers reaches the Medium's speed.`, "INVALID_KOERS");
    }
    const before = { plaats: this.#plaatsOf(state), koers: state.koers };
    if (this.#widest > 0) for (const each of [state, ...this.#above(state)]) this.#leave(each);
    state.plaats = next.plaats ?? before.plaats;
    state.koers = next.koers ?? before.koers;
    state.since = this.#now;
    for (const [quantity, part] of [["Plaats", "plaats"], ["koers", "koers"]]) {
      if (next[part]) runtime.emit("change", { relatie: state.naam, what: { quantity, before: before[part], after: next[part] } });
    }
    if (this.#widest === 0) return;
    // What is still on its way to it now comes to where it stands, an ending
    // among it; and every Relatie it is read in stands otherwise with it.
    const moved = [state, ...this.#above(state)];
    this.#gaps = new WeakMap();
    for (const each of moved) {
      if (next.plaats) each.moved = this.#now;
      this.#enter(each);
    }
    for (const other of this.#state.values()) {
      if (moved.includes(other)) continue;
      for (const each of moved) {
        if (each.naam in other.read) this.#heard.get(each.naam).add(other);
        if (other.naam in each.read) this.#heard.get(other.naam)?.add(each);
        this.#hear(each, other, Boolean(next.plaats));
        this.#hear(other, each, Boolean(next.plaats));
      }
      this.#waking.add(other);
    }
    for (const each of moved) this.#waking.add(each);
    if (!next.plaats) return;
    // From here on it holds each from where it stands now, the wholes it stands
    // in among them, and answers it from there.
    for (const whole of this.#above(state)) this.#hear(state, whole, true);
    for (const naam in state.read) {
      const reach = this.#reach(state, this.#state.get(naam));
      if (state.read[naam].within && this.#reaches(state, reach)) state.read[naam].reach = reach;
    }
    this.#reopenBy([state]);
  }

  // --- Schedule -------------------------------------------------------------

  // Every look and every crossing is planned on a version its pace or motion
  // has just taken, so the one planned before it is stale: its version no
  // longer matches, and it is passed over as it comes. Stale ones are swept
  // out of the schedule now and then, so it does not grow with them.
  #plan(event, runtime) {
    this.#plans += 1;
    if (this.#plans >= STALE_SWEEP) {
      this.#plans = 0;
      runtime.cancel((planned) => this.#stale(planned));
    }
    runtime.schedule(event);
  }

  #stale(event) {
    if (event.version === undefined) return false;
    const owner = this.#state.get(event.relatie);
    if (!owner || owner.state !== "live") return true;
    if (event.kind === "look") return owner.lookVersion !== event.version;
    if (event.kind === "zelf look") return owner.zelfLookVersion !== event.version;
    const spectrum = owner.spectra[event.spectrum];
    if (!spectrum) return true;
    if (event.kind === "switch") return spectrum.trajectory.version !== event.version;
    return (event.carries === "zelf" ? spectrum.zelf : spectrum.motion).version !== event.version;
  }

  // One step of its Waarneming: Λ⁰ᵢ looks to each step of its Tijd.
  #step(state) {
    return 1 / (state.waarden.lam0 * state.tijd);
  }

  // The least a moment can lie ahead of this one and still read as later.
  get #hair() {
    return 8 * Number.EPSILON * Math.max(1, Math.abs(this.#now));
  }

  // Formal Structure §IV, Waarneming, and §XIX: a look comes as soon as its
  // pace allows and Stilte stands open towards one that draws a share of it.
  // Where nothing new is on its way it waits, and no look polls. A Relatie
  // whose Zelf gives it no Greep pulls at its aims alone beside them.
  #planLook(state, runtime) {
    const bound = !(this.#greepZelf(state) > 0) &&
      Object.values(state.spectra).every((spectrum) => spectrum.aim !== null);
    let opens = Infinity;
    for (const naam in state.opens) {
      if (!bound || this.#aimsAt(state, naam)) opens = Math.min(opens, state.opens[naam]);
    }
    const at = opens === Infinity ? null : Math.max(state.due, opens, this.#now + this.#hair);
    if (at === state.nextLook) return;
    state.nextLook = at;
    state.lookVersion += 1;
    if (at !== null) this.#plan({ kind: "look", at, relatie: state.naam, version: state.lookVersion }, runtime);
  }

  #planZelfLook(state, runtime, at = this.#now + 1 / state.tijd) {
    state.nextZelfLook = at;
    state.zelfLookVersion += 1;
    this.#plan({ kind: "zelf look", at, relatie: state.naam, version: state.zelfLookVersion }, runtime);
  }

  // Formal Structure §I.1: a look falls where it falls on its Relatie's own
  // clock, so a pace that moves moves it, and only then. What remains of the
  // step to its next look is read at the new pace, and however little of it
  // is left, that look still lies ahead.
  #repace(state, previousTijd, runtime) {
    const moved = (next) => this.#now + Math.max(this.#hair, (next - this.#now) * previousTijd / state.tijd);
    if (state.nextZelfLook > this.#now) this.#planZelfLook(state, runtime, moved(state.nextZelfLook));
    if (state.due > this.#now) state.due = moved(state.due);
    this.#waking.add(state);
  }

  // After every event, once: each Eigen and Zelf it bent travels anew from
  // where it stands; each Relatie of Leden read from what it moved is read
  // again, the innermost first (§II.1, A reading of many at one moment is one
  // reading); those who may hear of any of these read when Stilte opens to
  // them; and each look that moved with it is planned again.
  #settle(runtime) {
    this.#readTijden(runtime);
    if (this.#moved.size > 0) this.#feed(runtime);
    this.#readTrajectorySteps(runtime);
    for (const state of this.#bent) if (state.state === "live") this.#bend(state, runtime);
    this.#bent.clear();
    if (this.#reread.size > 0) {
      const wholes = new Set();
      for (const state of this.#reread) {
        if (state.leden.length > 0) wholes.add(state);
        for (const whole of this.#above(state)) wholes.add(whole);
      }
      this.#reread.clear();
      for (const whole of this.#outward(wholes)) if (whole.state === "live") this.#readAgain(whole, runtime);
    }
    for (const state of this.#stirred) {
      this.#waking.add(state);
      for (const reader of this.#heard.get(state.naam) ?? []) {
        this.#hear(reader, state);
        this.#waking.add(reader);
      }
    }
    this.#stirred.clear();
    for (const reader of this.#waking) {
      if (reader.state === "live") this.#planLook(reader, runtime);
    }
    this.#waking.clear();
  }

  // Each that waits on Warmte this event moved reads again whether it can pay.
  #feed(runtime) {
    for (const naam of this.#state.inOrder(this.#hungry)) {
      const state = this.#state.get(naam);
      if (state.state !== "live" || !this.#waitsOnWarmte(state)) {
        this.#hungry.delete(naam);
        continue;
      }
      for (const spectrum of Object.values(state.spectra)) {
        const pending = spectrum.trajectory?.pending;
        if (
          pending?.waiting &&
          this.#moved.has(pending.binding) &&
          this.#insideOf(pending.binding) >= pending.energie
        ) {
          pending.waiting = false;
          this.#plan({
            kind: "switch",
            at: this.#now,
            relatie: state.naam,
            spectrum: spectrum.naam,
            version: spectrum.trajectory.version,
            carries: "trajectory",
            payload: { name: pending.name }
          }, runtime);
        }
      }
      const waits = Object.values(state.spectra).flatMap(({ motion, zelf }) => [motion, zelf]);
      if (waits.some(({ wait, waitNeeds }) => wait === "hunger" && waitNeeds.some((need) => this.#moved.has(need.binding)))) {
        this.#bent.add(state);
      }
    }
  }

  // What an event bent travels anew from where it stands: a Solo's Eigen after
  // the Binding it reads, every Zelf after its Trouw, each at its own Tijd. One
  // that nothing moved keeps its course, and its plan with it.
  #bend(state, runtime) {
    const T = this.#octaaf.medium.tauM * state.tijd;
    const bends = (motion, target, planned) => {
      const leads = motion.waitDirection * (target - motion.th) > 0;
      const wait = this.#stillWaits(motion, target, leads);
      if (planned === motion.version && motion.target === target && motion.T === T && motion.wait === wait) return false;
      const x0 = eigenValueAt(motion, this.#now);
      Object.assign(motion, { x0, t0: this.#now, target, T, wait, version: motion.version + 1 });
      return true;
    };
    for (const spectrum of Object.values(state.spectra)) {
      const { motion, zelf, history } = spectrum;
      if (state.leden.length > 0) {
        this.#reread.add(state);
      } else if (bends(motion, this.#bindingRead(state, spectrum), newest(history).version)) {
        // A Solo's motion as others will read it, a Vertraging late.
        history.push({ ...motion });
        this.#trim(history);
        this.#reread.add(state);
        this.#stirred.add(state);
        this.#planCrossing(state, spectrum, runtime);
      }
      if (bends(zelf, this.#zelfBinding(spectrum), zelf.planned)) {
        zelf.planned = zelf.version;
        this.#planCrossing(state, spectrum, runtime, "zelf");
      }
      if (motion.wait === "hunger" || zelf.wait === "hunger") this.#hungry.add(state.naam);
    }
  }

  // Formal Structure §II, A Relatie of Leden read as one: its Eigen is its
  // Leden's read together, each by its Greep, and moves only as they move; so
  // it is kept as that reading, from each moment one of them bent or weighed
  // otherwise.
  #readAgain(state, runtime) {
    for (const spectrum of Object.values(state.spectra)) {
      const { motion, history } = spectrum;
      const terms = this.#terms(state, spectrum.naam);
      const leads = motion.wait !== null && sideOf(terms, this.#now, motion.th, 1 - motion.n) !== motion.n;
      const wait = this.#stillWaits(motion, this.#bindingRead(state, spectrum), leads);
      const last = newest(history);
      if (last.version === motion.version && wait === motion.wait && readsAlike(last.terms, terms)) continue;
      motion.wait = wait;
      motion.version += 1;
      history.push(this.#readTogether(motion, terms));
      this.#trim(history);
      this.#stirred.add(state);
      this.#planCrossing(state, spectrum, runtime);
    }
  }

  #readTogether({ n, th, wait, version }, terms) {
    const spans = terms.map(({ motion }) => runs(motion));
    const between = [Math.min(...spans.map(([low]) => low)), Math.max(...spans.map(([, high]) => high))];
    return { t0: this.#now, n, th, wait, version, terms, between };
  }

  // The Solos a Relatie of Leden is read by on a Spectrum, each on its own
  // course and by its weight through every level. A whole among its Leden that
  // waits is read at its Drempel, whatever its own Leden do.
  #terms(state, name, weight = 1, held = null, terms = []) {
    const shares = this.#shares(state);
    state.leden.forEach((naam, k) => {
      const lid = this.#state.get(naam);
      const { motion, history } = lid.spectra[name];
      if (lid.leden.length === 0) {
        terms.push({ naam, weight: weight * shares[k], motion: held ?? newest(history) });
      } else {
        const waits = motion.wait === null ? null : { held: true, wait: motion.wait, th: motion.th, t0: this.#now };
        this.#terms(lid, name, weight * shares[k], held ?? waits, terms);
      }
    });
    return terms;
  }

  // How a whole weighs its Leden: each by its Greep, alike where none holds any.
  #shares(state) {
    let shares = this.#weights.get(state);
    if (!shares) {
      const greeps = state.leden.map((naam) => this.#greep(this.#state.get(naam)));
      const total = greeps.reduce((sum, greep) => sum + greep, 0);
      shares = greeps.map((greep) => (total > 0 ? greep / total : 1 / greeps.length));
      this.#weights.set(state, shares);
    }
    return shares;
  }

  // As it comes to stand, its Leden's Eigens read together from the start, and
  // its pole that Eigen against its own Drempel.
  #readLeden(state) {
    for (const spectrum of Object.values(state.spectra)) {
      const { motion } = spectrum;
      const terms = this.#terms(state, spectrum.naam);
      const eigen = valueOf(terms, this.#now);
      Object.assign(motion, { x0: eigen, target: eigen, n: pole(eigen, motion.th) });
      // No crossing of it is planned yet: the first reading after this does.
      spectrum.history = [{ ...this.#readTogether(motion, terms), version: null }];
    }
  }

  // Where a Relatie stands on a Spectrum now.
  #eigen(state, { motion, history }) {
    return state.leden.length === 0 || motion.wait !== null
      ? eigenValueAt(motion, this.#now)
      : valueOf(newest(history).terms, this.#now);
  }

  // Formal Structure §VII: a Duo reads the two side Echoes; every other
  // Relatie reads its Eigen against its self-Echo.
  #trajectoryGap(state, spectrum) {
    if (state.leden.length === 2) {
      const [left, right] = state.leden;
      return state.sides[left].spectra[spectrum.naam].echo -
        state.sides[right].spectra[spectrum.naam].echo;
    }
    return this.#eigen(state, spectrum) - spectrum.zelfEcho;
  }

  #openTrajectory(state) {
    for (const spectrum of Object.values(state.spectra)) {
      const gap = this.#trajectoryGap(state, spectrum);
      spectrum.trajectory = {
        state: "Zweven",
        symbol: "'",
        gap,
        previousGap: gap,
        helling: 0,
        previousHelling: 0,
        at: this.#now,
        previousAt: this.#now,
        keptSide: sign(gap),
        thetaLambda: state.waarden.thetaLambda,
        waking: false,
        frozenGap: null,
        frozenAt: null,
        pending: null,
        version: 0
      };
    }
  }

  #trajectoryView(trajectory) {
    return {
      state: trajectory.state,
      symbol: trajectory.symbol,
      gap: trajectory.gap,
      helling: trajectory.helling,
      thetaLambda: trajectory.thetaLambda,
      at: trajectory.at,
      frozenGap: trajectory.frozenGap,
      frozenAt: trajectory.frozenAt
    };
  }

  #trajectorySymbol(state) {
    return state === "Leven" ? "?" : state === "Dood" ? "!" : "'";
  }

  #markTrajectory(state, spectrum, awakened) {
    if (state?.state !== "live" || !spectrum?.trajectory) return;
    let reads = this.#trajectoryReads.get(state);
    if (!reads) this.#trajectoryReads.set(state, reads = new Map());
    reads.set(spectrum.naam, Boolean(reads.get(spectrum.naam)) || awakened);
  }

  // A crossing of K wakes every whole that holds it and every other Relatie
  // one of K's Leden holds on this Spectrum. A trajectory switch does not
  // wake K itself: its one read must not cross a second Drempel in that read.
  #wakeTrajectories(state, spectrumName, includeSelf = true) {
    const affected = new Set(this.#above(state));
    if (includeSelf) affected.add(state);
    for (const lidName of state.leden) {
      const lid = this.#state.get(lidName);
      for (const name of lid.lidVan) {
        const relation = this.#state.get(name);
        if (includeSelf || relation !== state) affected.add(relation);
        for (const whole of this.#above(relation)) {
          if (includeSelf || whole !== state) affected.add(whole);
        }
      }
    }
    for (const relation of affected) {
      this.#markTrajectory(relation, relation.spectra[spectrumName], true);
    }
  }

  #readTrajectorySteps(runtime) {
    const reads = this.#trajectoryReads;
    this.#trajectoryReads = new Map();
    for (const [state, spectra] of reads) {
      if (state.state !== "live") continue;
      for (const [name, awakened] of spectra) {
        const spectrum = state.spectra[name];
        if (spectrum) this.#stepTrajectory(state, spectrum, awakened, runtime);
      }
    }
  }

  #stepTrajectory(state, spectrum, awakened, runtime) {
    const trajectory = spectrum.trajectory;
    if (trajectory.pending?.waiting) return;
    const wake = awakened || trajectory.waking;
    if (trajectory.state === "Dood" && !wake) return;
    if (wake && trajectory.state !== "Dood" && trajectory.at !== this.#now) return;
    if (trajectory.state === "Dood") trajectory.waking = true;
    const thetaLambda = state.waarden.thetaLambda;
    if (!(thetaLambda > 0) || !Number.isFinite(thetaLambda)) return;
    const gap = this.#trajectoryGap(state, spectrum);
    if (this.#now !== trajectory.at) {
      trajectory.previousGap = trajectory.gap;
      trajectory.previousAt = trajectory.at;
      trajectory.previousHelling = trajectory.helling;
    }
    const elapsed = this.#now - trajectory.previousAt;
    trajectory.gap = gap;
    trajectory.helling = gapHelling(trajectory.previousGap, gap, elapsed);
    trajectory.at = this.#now;
    if (trajectory.keptSide === 0 && sign(gap) !== 0) trajectory.keptSide = sign(gap);
    const next = trajectorySwitch({
      state: trajectory.state,
      previousGap: trajectory.previousGap,
      currentGap: gap,
      helling: trajectory.helling,
      previousHelling: trajectory.previousHelling,
      keptSide: trajectory.keptSide,
      frozenGap: trajectory.frozenGap ?? gap,
      elapsed,
      awakened: wake,
      thetaLambda,
      trouw: spectrum.trouw
    });
    if (!next) {
      if (trajectory.pending && !trajectory.pending.waiting) {
        trajectory.pending = null;
        trajectory.version += 1;
      }
      return;
    }
    if (trajectory.pending?.name === next.name) return;
    trajectory.version += 1;
    trajectory.pending = {
      ...next,
      awakened,
      binding: state.naam,
      energie: null,
      waiting: false
    };
    this.#plan({
      kind: "switch",
      at: this.#now,
      relatie: state.naam,
      spectrum: spectrum.naam,
      version: trajectory.version,
      carries: "trajectory",
      payload: { name: next.name }
    }, runtime);
  }

  // A past is kept only as far back as a signal can still be on its way: one
  // entry as old as the greatest Vertraging, and all since.
  #trim(past) {
    const oldest = this.#now - this.#maximumDelay;
    let gone = 0;
    while (gone + 1 < past.length && past[gone + 1].t0 <= oldest) gone += 1;
    if (gone > 0) past.splice(0, gone);
  }

  // The next crossing of an Eigen or a Zelf; and of a whole that waits at its
  // Drempel, the moment its Leden carry it back to its own side of it.
  #planCrossing(state, spectrum, runtime, which = "motion") {
    const motion = which === "zelf" ? spectrum.zelf : spectrum.motion;
    const read = which === "motion" && state.leden.length > 0;
    const returns = motion.wait !== null;
    if (returns && !read) return;
    const planned = read
      ? weightedCrossingMoment(newest(spectrum.history).terms, motion.th, returns ? 1 - motion.n : motion.n, this.#now)
      : crossingMoment(motion, this.#now);
    if (!planned) return;
    const target = which === "motion" ? this.#bindingRead(state, spectrum) : motion.target;
    this.#plan({
      kind: "crossing",
      at: planned.moment,
      relatie: state.naam,
      spectrum: spectrum.naam,
      version: motion.version,
      rank: (motion.n === 0 ? 1 : -1) * (target - motion.th),
      carries: which,
      payload: { met: planned.met, ...(returns ? { returns } : {}) }
    }, runtime);
  }

  // --- Stilte, and the looks that cross it ------------------------------------

  // Every Relatie one stands in, at every level of nesting.
  #above(state) {
    let above = this.#aboves.get(state);
    if (!above) {
      above = new Set();
      for (const naam of state.lidVan) {
        const whole = this.#state.get(naam);
        above.add(whole);
        for (const each of this.#above(whole)) above.add(each);
      }
      this.#aboves.set(state, above);
    }
    return above;
  }

  #overlap(a, b) {
    let row = this.#overlaps.get(a);
    if (!row) this.#overlaps.set(a, row = new WeakMap());
    let shared = row.get(b);
    if (shared === undefined) row.set(b, shared = a.solos.some((naam) => b.solos.includes(naam)));
    return shared;
  }

  // Schrift I §VIII.2, Scale invariance: from outside, a Relatie of Leden is
  // perceived as one, and none of its Leden beside it, save one its reader
  // holds a Relatie with or belongs with to a Relatie of them both. A reader
  // perceives each Relatie of three or more it belongs to as well; a Duo it
  // reads by itself and its Partner.
  #perceives(reader, other) {
    const above = this.#above(reader);
    if (above.has(other)) return other.leden.length > 2;
    if (this.#overlap(reader, other)) return false;
    let hidden = false;
    for (const naam of other.lidVan) {
      const whole = this.#state.get(naam);
      if (above.has(whole)) return true;
      hidden ||= !this.#overlap(reader, whole) &&
        (whole.comes === null || whole.comes <= this.#left(reader, whole));
    }
    return !hidden;
  }

  // The Relatie a look at one is layered on: the Duo the two hold, or the
  // whole itself where its reader is a Lid of it.
  #relation(reader, other) {
    return reader.lidVan.includes(other.naam) ? other : this.#pair(reader, other);
  }

  // What the Medium sets between two: the least and greatest Vertraging
  // between their Solos. A Relatie of Leden stands where its Leden stand, and
  // at no distance from itself.
  #between(reader, other) {
    const { speed, course } = this.#octaaf.medium;
    let row = this.#gaps.get(reader);
    const known = row?.get(other);
    if (known) return known;
    let least = null;
    let most = 0;
    for (const from of reader.solos) {
      for (const to of other.solos) {
        if (from === to) {
          least = 0;
          continue;
        }
        const apart = this.#distance(this.#state.get(from), this.#state.get(to));
        least = least === null ? apart : Math.min(least, apart);
        most = Math.max(most, apart);
      }
    }
    const between = { delay: (least ?? 0) / speed, longest: most / speed };
    if (!course) {
      if (!row) this.#gaps.set(reader, row = new WeakMap());
      row.set(other, between);
    }
    return between;
  }

  #fall(from, to) {
    if (from === to) return 1;
    return Math.exp(-this.#between(from, to).delay *
      this.#octaaf.medium.speed / this.#octaaf.medium.reach);
  }

  #weightedSolos(state) {
    if (state.leden.length === 0) return [[state, 1]];
    const shares = this.#shares(state);
    return state.leden.flatMap((naam, index) =>
      this.#weightedSolos(this.#state.get(naam)).map(([solo, weight]) =>
        [solo, shares[index] * weight]));
  }

  // Formal Structure §III, Zin: how much of one reaches its reader on each
  // Spectrum, π̂ᵢⱼ. A Solo takes in all that reaches it of each Solo that one is
  // made of; a Relatie of Leden the share of its Leden that answer it, each by
  // its own Zin, at its own scale.
  #reach(reader, other) {
    if (reader.leden.length === 0) {
      const reach = this.#weightedSolos(other).reduce((sum, [solo, weight]) =>
        sum + weight * this.#fall(reader, solo), 0);
      return this.#each(() => reach);
    }
    const reads = reader.leden.map((naam) => this.#state.get(naam).read[other.naam]);
    return this.#each((name) => reads.reduce((count, read) => count + (read?.answers[name] ? 1 : 0), 0) / reads.length);
  }

  #reaches(reader, reach) {
    return this.#octaaf.spectra.some((name) => reach[name] > reader.waarden.thetaPi);
  }

  // How much of one reaches it as its reader holds it between its looks: a
  // Solo as it last read that one; a Relatie of Leden by those of its Leden
  // that answer now, or, where none does any more, as it last read it.
  #reachRead(reader, other) {
    const read = reader.read[other.naam];
    if (read && reader.leden.length === 0) return read.reach;
    const reach = this.#reach(reader, other);
    return read && !this.#octaaf.spectra.some((name) => reach[name] > 0) ? read.reach : reach;
  }

  // The Solos one is read by: a Solo reads by itself, a Relatie of Leden by
  // those of its Solos that answer that one, each by its weight in the whole,
  // and by all of them where none does.
  #readsBy(reader, other) {
    if (reader.leden.length === 0) return [[reader, 1]];
    const { terms } = newest(reader.spectra[this.#octaaf.spectra[0]].history);
    const all = terms.map(({ naam, weight }) => [this.#state.get(naam), weight]);
    const answering = all.filter(([solo]) => {
      const read = solo.read[other.naam];
      return read && this.#octaaf.spectra.some((name) => read.answers[name]);
    });
    const reads = answering.length > 0 ? answering : all;
    return reads.some(([, weight]) => weight > 0) ? reads : reads.map(([solo]) => [solo, 1]);
  }

  // The ways a reading of one crosses: between each Solo it is read by and
  // each it is made of, each at its own Vertraging (§XIX, What a reading of a
  // whole costs).
  #ways(reader, other) {
    return this.#readsBy(reader, other).flatMap(([from, share]) => other.solos.map((naam, at) => {
      const to = this.#state.get(naam);
      return {
        at,
        share,
        fall: this.#fall(from, to),
        delay: this.#between(from, to).delay
      };
    }));
  }

  // What reaches a reader along those ways at a moment: each Solo on the
  // course it ran, by the weight it held and by how much of it arrives.
  #arriving(ways, other, name, moment) {
    const { history } = other.spectra[name];
    return ways.map(({ at, share, fall, delay }) =>
      this.#partOf(heldAt(history, moment - delay + this.#hair), at, share, fall, delay));
  }

  // What one of the Solos another is made of brings along a way: a Solo its own
  // course, one of a whole's the course it runs there, by the weight it holds
  // and the Medium fall on that way.
  #partOf(entry, at, share, fall, delay) {
    if (!entry.terms) return { weight: share * fall, motion: entry, delay };
    const { weight, motion } = entry.terms[at];
    return { weight: share * fall * weight, motion: entry.wait === null ? motion : entry, delay };
  }

  // The moment what reaches a reader now left the one it reads, its digits
  // kept, so that what turned as it left has turned as it arrives.
  #left(reader, other) {
    return this.#now - this.#delay(reader, other) + this.#hair;
  }

  // Formal Structure §IV, What is new of one: what a reader reads another by,
  // as that one stood when what reaches it now left it. On each Spectrum: the
  // side of the reader's own Drempel it stood on, its own pole, and whether it
  // aimed at the reader. One at rest on that Drempel stands on the side it came
  // from (§VI, At a Drempel): its own where it waits there, else the one it was
  // last read on, and short of it where it was read on none.
  #shown(reader, other, arrives) {
    const left = this.#left(reader, other);
    const last = reader.read[other.naam]?.shown;
    return this.#each((name) => {
      const { history, aimHistory } = other.spectra[name];
      const { n, wait } = heldAt(history, left);
      const came = wait === null ? +(last?.[name][0] ?? 0) : n;
      const side = sideOf(arrives[name], this.#now, reader.spectra[name].motion.th, came);
      return `${side}${n}${heldAt(aimHistory, left).naam === reader.naam ? 1 : 0}`;
    });
  }

  // The first moment something new of another reaches a reader: where what
  // reaches it first differs from what it last read, found on that one's
  // motions, poles and aims as they are written, a Vertraging late; or none.
  #turns(reader, other, shown) {
    const from = this.#left(reader, other);
    const delay = this.#delay(reader, other);
    let ways = null;
    let first = Infinity;
    const turned = (past, turns) => {
      for (let k = indexAt(past, from); k < past.length; k += 1) {
        if (turns(past[k])) return Math.max(from, past[k].t0) + delay;
      }
      return Infinity;
    };
    for (const name of this.#octaaf.spectra) {
      const { history, aimHistory } = other.spectra[name];
      const [side, n, aims] = shown[name];
      first = Math.min(
        first,
        turned(history, (entry) => entry.n !== +n),
        turned(aimHistory, (entry) => (entry.naam === reader.naam) !== (aims === "1"))
      );
      const stays = this.#staysOn(reader, other, name);
      if (stays === null) {
        ways ??= this.#ways(reader, other);
        first = Math.min(first, this.#passesDrempel(reader, other, name, +side, ways, first));
      } else if (stays !== +side) {
        first = Math.min(first, this.#now);
      }
    }
    return first;
  }

  // The side of the reader's own Drempel that all still on its way from another
  // stands on, whichever way it comes; or none, where it runs across it.
  #staysOn(reader, other, name) {
    const { history } = other.spectra[name];
    const { th } = reader.spectra[name].motion;
    const oldest = this.#now - this.#between(reader, other).longest;
    const near = 1e-9 * Math.max(1, Math.abs(th));
    let low = Infinity;
    let high = -Infinity;
    for (let k = history.length - 1; k >= 0; k -= 1) {
      const [from, to] = runs(history[k]);
      if (from < low) low = from;
      if (to > high) high = to;
      if (low < th + near && high > th - near) return null;
      if (history[k].t0 <= oldest) break;
    }
    return low > th ? 1 : 0;
  }

  // The first moment, before one given, at which what reaches a reader of
  // another passes the reader's own Drempel on a Spectrum. What comes along
  // each way runs one course from one moment to the next that moved it; a
  // stretch over which all of it together cannot come across holds no
  // passing, and any other is halved, the nearer half first.
  #passesDrempel(reader, other, name, side, ways, before) {
    const { history } = other.spectra[name];
    const level = reader.spectra[name].motion.th;
    const moments = new Set([this.#now]);
    const comes = ways.map(({ at, share, fall, delay }) => {
      const parts = [];
      for (let k = indexAt(history, this.#now - delay + this.#hair); k < history.length; k += 1) {
        const from = parts.length === 0 ? this.#now : history[k].t0 + delay;
        if (from >= before) break;
        const part = this.#partOf(history[k], at, share, fall, delay);
        const last = parts[parts.length - 1];
        if (last && last.motion === part.motion && last.weight === part.weight) continue;
        moments.add(from);
        parts.push({ ...part, from });
        // One that came to stand after what reaches its reader now left it is
        // read as it came to stand, and moves from when that arrives.
        const { motion } = part;
        const moves = motion.t0 + delay;
        if (last || motion.wait !== null || moves <= from || moves >= before) continue;
        parts[0].motion = { ...motion, target: motion.x0 };
        moments.add(moves);
        parts.push({ ...part, from: moves });
      }
      return parts;
    });
    const starts = [...moments].sort((a, b) => a - b);
    const ranges = [starts.length, 0];
    while (ranges.length > 0) {
      const first = ranges.pop();
      const last = ranges.pop();
      const end = starts[last] ?? before;
      if (!this.#mayCross(comes, level, side, starts[first], end)) continue;
      if (last - first > 1) {
        const middle = (first + last) >> 1;
        ranges.push(last, middle, middle, first);
        continue;
      }
      const start = starts[first];
      const terms = comes.map((parts) => parts.findLast(({ from }) => from <= start));
      if (sideOf(terms, start, level, side) !== side) return start;
      const at = passingOf(terms, level, side, start, end);
      if (at !== null) return at;
    }
    return Infinity;
  }

  // Whether what comes along all its ways can, between two moments, stand
  // together on the other side of a level: each at the end of its course
  // there that brings it furthest across.
  #mayCross(comes, level, side, start, end) {
    const towards = side === 1 ? -1 : 1;
    let most = 0;
    let whole = 0;
    for (const parts of comes) {
      let best = -Infinity;
      let heaviest = 0;
      for (let k = parts.length - 1; k >= 0; k -= 1) {
        const { from, weight, motion, delay } = parts[k];
        const until = Math.min(end, parts[k + 1]?.from ?? Infinity);
        if (from >= end && k > 0) continue;
        const one = eigenValueAt(motion, Math.max(start - delay, from - delay, motion.t0));
        const two = eigenValueAt(motion, Math.max(until - delay, motion.t0));
        best = Math.max(best, weight * towards * ((towards * one > towards * two ? one : two) - level));
        heaviest = Math.max(heaviest, weight);
        if (from <= start) break;
      }
      most += best;
      whole += heaviest;
    }
    return most > -1e-9 * whole * Math.max(1, Math.abs(level));
  }

  // Where courses move them, whichever of the two: the next moment they pass
  // the edge of the reader's reach or, within it, how far apart its own pull
  // passes θ_A, as that reaches it. Read between Solos alone.
  #passes(reader, other) {
    if (!reader.koers || !other.koers) return Infinity;
    const { axes, reach, speed } = this.#octaaf.medium;
    const spans = [this.#span(reader)];
    if (reader.read[other.naam]?.within) {
      // Its pull falls with how far apart they stand, from what it is beside it.
      const beside = this.#pull(reader, other, new Map(), this.#each(() => 1));
      for (const pull of Object.values(beside)) spans.push(reach * Math.log(pull / reader.waarden.thetaA));
    }
    const [a, b] = [this.#plaatsOf(reader), this.#plaatsOf(other)];
    let [square, half, apart] = [0, 0, 0];
    for (const axis of axes) {
      const [gap, moves] = [b[axis] - a[axis], other.koers[axis] - reader.koers[axis]];
      square += moves * moves;
      half += gap * moves;
      apart += gap * gap;
    }
    let first = Infinity;
    for (const span of spans) {
      const rest = apart - span * span;
      const root = half * half - square * rest;
      if (!(square > 0 && span > 0 && root >= 0)) continue;
      const q = -(half + (half < 0 ? -1 : 1) * Math.sqrt(root));
      const next = Math.min(...[q / square, rest / q].filter((after) => after > 0));
      first = Math.min(first, this.#now + next + span / speed);
    }
    return first;
  }

  // Since when one stands where it stands: as the Veld saw it come, or as a
  // Schrift set it down there; from ever, where it was declared there.
  #standsSince({ comes, moved }) {
    return Math.max(comes ?? -Infinity, moved ?? -Infinity);
  }

  // When Stilte opens from a reader towards another: it stands open from the
  // moment something new has reached it until a look reads it. What is new is
  // read again as either moves, until it has left: from then it is on its way,
  // and only one that is itself set down elsewhere meets it at another moment.
  #hear(reader, other, elsewhere = false) {
    if (reader.state !== "live") return;
    const { naam } = other;
    const planned = reader.opens[naam];
    if (planned <= this.#now) return;
    const delay = this.#delay(reader, other);
    if (!elsewhere && planned - delay <= this.#now) return;
    const read = reader.read[naam];
    const live = other.state === "live";
    const perceives = live && this.#perceives(reader, other);
    if (live && !perceives && read?.within) {
      // It stands in a whole now, which its reader reads as one from its first
      // look at that whole, and until then reads this one as it knew it. Where
      // it reads that whole already, this one is read apart no more.
      const reads = [...this.#above(other)].some((whole) => whole.naam in reader.read);
      if (reads) reader.opens[naam] = this.#now;
      else delete reader.opens[naam];
      return;
    }
    const reach = perceives ? this.#reach(reader, other) : null;
    const within = perceives && this.#reaches(reader, reach);
    const whole = reader.leden.length > 0;
    let opens = this.#passes(reader, other);
    // What a move of the other's changed comes a Vertraging after it, and what
    // its reader's own changed, at once. So too what more or fewer of a
    // whole's own Leden answer, which it holds from inside.
    const comes = (way) => {
      const since = other.endedAt ?? Math.max(this.#standsSince(other), other.bare ?? -Infinity);
      return (live && whole) || since === -Infinity ? this.#now : Math.max(this.#now, since + way);
    };
    if (within !== Boolean(read?.within)) {
      // It came within reach, or left it, or ended: from one written away,
      // the last of what it sent comes from where its reader read it.
      opens = comes(live && !within ? read.way : delay);
    } else if (within) {
      const turned = whole
        ? this.#octaaf.spectra.some((name) => reach[name] !== read.reach[name])
        : (elsewhere || reader.koers) && this.#pullTurned(reader, read, this.#pull(reader, other, new Map(), reach));
      if (turned) opens = Math.min(opens, comes(delay));
      if (opens > this.#now) opens = Math.min(opens, this.#turns(reader, other, read.shown));
    }
    if (opens === Infinity) delete reader.opens[naam];
    else reader.opens[naam] = opens;
  }

  // One it holds a Relatie with is held by that Relatie, read or not: until a
  // look reads it, its reader knows it by that Relatie's own side alone.
  #acquaint(reader, other) {
    reader.read[other.naam] ??= {
      within: false,
      reach: this.#reach(reader, other),
      way: this.#delay(reader, other),
      aims: false,
      kleur: null,
      pull: this.#each(() => false),
      answers: this.#each(() => false)
    };
  }

  // A Vreemdeling out of reach is held apart no longer: what its reader's
  // form keeps of it stays, by its Kleur.
  #letPass(reader, naam) {
    for (const held of [reader.read, reader.opens, reader.owed]) delete held[naam];
  }

  // Its reader reads one no more: a Partner stays known, past reach, and every
  // other passes. Where it answered that one, each whole that reads by it
  // hears of it.
  #loses(reader, other) {
    const read = reader.read[other.naam];
    const answered = read && this.#octaaf.spectra.some((name) => read.answers[name]);
    if (read && this.#relation(reader, other)) {
      Object.assign(read, { within: false, answers: this.#each(() => false) });
    } else {
      this.#letPass(reader, other.naam);
    }
    if (answered) this.#answered(reader, other);
  }

  #look(state, runtime) {
    state.nextLook = null;
    this.#waking.add(state);
    const view = this.#view(state);
    const other = this.#owedLook(state, view);
    state.due = this.#now + this.#step(state);
    if (other === null) return null;
    const met = this.#take(state, other, view, runtime);
    this.#increment("look");
    // The one looked at reads the one looking, by these same steps, where
    // something new of it has reached it within its own reach; it took no
    // look, so none of its Gewenning fades and its Zin reads nothing again.
    // One that has ended, its last still on its way, reads no one any more.
    if (
      met && other.state === "live" && other.opens[state.naam] <= this.#now &&
      this.#perceives(other, state) && this.#reaches(other, this.#reach(other, state))
    ) {
      this.#take(other, state, this.#view(other), runtime);
      this.#increment("answered look");
      this.#waking.add(other);
    }
    // Formal Structure §II: every Gewenning i holds fades at every look it
    // takes, one rule at one event, recorded once; a whole's is its Leden's,
    // and fades by theirs.
    const held = this.#fading(state);
    if (held.length > 0) {
      const { kZ } = this.#octaaf.waarden;
      for (const kept of held) {
        for (const each of Object.values(kept.spectra)) each.Z = fadeGewenning(each.Z, kZ);
      }
      runtime.emit("change", {
        relatie: state.naam,
        what: { quantity: "Gewenning", rule: "fade", factor: 1 - kZ }
      });
    }
    this.#gatherRouw(state);
    this.#readAims(state, runtime);
    if (met) this.#answer(state, other, runtime);
    this.#reopenBy(other.state === "live" ? [state, other] : [state]);
    return other.naam;
  }

  // Formal Structure §IV, Waarneming: each one towards whom Stilte stands open
  // draws χᵢⱼ / Σₖ χᵢₖ of a look, χᵢⱼ = Σ_C Dᵢ,C·π̂ᵢⱼ·ζᵢⱼ·wᵢ,C, and none draws
  // any beside them.
  #view(reader) {
    const at = new Map();
    const greep = this.#greep(reader);
    const greepZelf = this.#greepZelf(reader);
    const shares = [];
    let total = 0;
    for (const naam in reader.opens) {
      if (reader.opens[naam] > this.#now) continue;
      const other = this.#state.get(naam);
      if (other.state === "live" && !this.#perceives(reader, other)) {
        // It stands in a whole that has reached its reader by now.
        delete reader.opens[naam];
        continue;
      }
      const used = this.#used(reader, other, at);
      const reach = this.#reachRead(reader, other);
      let value = 0;
      for (const name of this.#octaaf.spectra) {
        const { aim } = reader.spectra[name];
        value += lookClaim({
          trek: reader.waarden.D,
          reach: reach[name],
          gewenning: used[name].Z,
          diepte: used[name].z,
          decay: this.#octaaf.waarden.zeta,
          aim: aim === naam ? "this" : aim === null ? "none" : "other",
          greepZelf,
          greep
        });
      }
      total += value;
      shares.push({ other, value, kleur: reader.read[naam]?.kleur ?? null });
    }
    return { at, shares, total };
  }

  // Each look goes to the one owed most of its shares so far; what one
  // towards whom Stilte stands closed was owed stands as it was.
  #owedLook(reader, { shares, total }) {
    if (!(total > 0)) return null;
    let best = null;
    for (const { other, value } of shares) {
      const debt = (reader.owed[other.naam] ?? 0) + value / total;
      reader.owed[other.naam] = debt;
      if (best === null || debt > best.debt || (debt === best.debt && other.naam < best.other.naam)) {
        best = { other, debt };
      }
    }
    reader.owed[best.other.naam] -= 1;
    return best.other;
  }

  // One side's reading of the other at a look, and all it leaves: what it
  // reads of that one from now, and what it moves in the reader's form; or
  // nothing, where that one stands past its reach.
  #take(reader, other, { at, shares, total }, runtime) {
    const { naam } = other;
    const left = this.#left(reader, other);
    delete reader.opens[naam];
    const reach = this.#reach(reader, other);
    if (
      (other.endedAt ?? Infinity) <= left ||
      (other.state === "live" && !this.#perceives(reader, other)) ||
      !this.#reaches(reader, reach)
    ) {
      // Beyond reach, or ended, too little of it arrives for a Vermenigvuldiging
      // to form: the look takes nothing of it in.
      this.#loses(reader, other);
      if (other.state === "live") this.#hear(reader, other);
      return false;
    }
    const first = reader.read[naam] === undefined;
    const relation = this.#relation(reader, other);
    // A whole reads by its Leden: each of its Solos that answers that one
    // reads it here too, at its own Vertraging, as at a look of its own (§II,
    // One it knows).
    if (reader.leden.length > 0) {
      for (const [solo] of this.#readsBy(reader, other)) {
        this.#take(solo, other, { at, shares: [{ other, value: 1, kleur: null }], total: 1 }, runtime);
        this.#waking.add(solo);
      }
    }
    const read = this.#takeDown(reader, other, relation, at, reach);
    // An Echo closes at the pace of all the looks that serve it: the share of
    // its reader's own looks that go to this one and to those it knows alike.
    const alike = shares.reduce((sum, share) =>
      share.other === other || share.kleur === read.kleur ? sum + share.value : sum, 0);
    const pace = total > 0 ? reader.waarden.lam0 * reader.tijd * alike / total : 0;
    this.#serve(reader, other, relation, pace, runtime);
    // What it is used to has moved, and with it what each whole that reads by
    // it is used to.
    for (const each of [reader, ...this.#above(reader)]) at.delete(each);
    if (first && other.leden.length > 0) {
      // What stands in it, its reader reads from now in it alone.
      for (const name of Object.keys(reader.read)) {
        const each = this.#state.get(name);
        if (each.state === "live" && !this.#perceives(reader, each)) this.#loses(reader, each);
      }
    }
    this.#hear(reader, other);
    this.#deepen(reader);
    // A letting go stands no longer once the other has read it and has none
    // of its own (§XII, Scheiding).
    if (relation && !read.aims && relation.loose[naam] <= left && relation.loose[reader.naam] === undefined) {
      delete relation.loose[naam];
    }
    return true;
  }

  // What a reader holds of another from a look on: its Eigen as it left that
  // one a Vertraging before, coloured by how the two Diepten differ and
  // carrying the Vervorming of this look, in the Kleur it reads that in; what
  // that one showed; and its own pull at that one, on each side of θ_A, as
  // this look finds it.
  #takeDown(reader, other, relation, at, reach = this.#reach(reader, other)) {
    const pull = this.#pull(reader, other, at, reach);
    const ways = this.#ways(reader, other);
    const arrives = this.#each((name) => this.#arriving(ways, other, name, this.#now));
    const colour = this.#octaaf.waarden.beta *
      (this.#depth(reader) - this.#depthArriving(other, ways, this.#now));
    const distortion = this.#distortion(reader, other, relation, ways);
    const echo = this.#each((name) =>
      valueOf(arrives[name], this.#now) + colour + distortion * this.#noise.normal());
    const shown = this.#shown(reader, other, arrives);
    reader.read[other.naam] = {
      at: this.#now,
      within: true,
      reach,
      way: this.#delay(reader, other),
      aims: Object.values(shown).some((each) => each[2] === "1"),
      kleur: this.#kleurOf(reader, (name) => echo[name]),
      shown,
      pull: this.#each((name) => pull[name] > reader.waarden.thetaA),
      answers: reader.read[other.naam]?.answers ?? this.#each(() => false),
      echo
    };
    return reader.read[other.naam];
  }

  // Formal Structure §II, One it knows: a look serves the Relatie it is
  // layered on and everything else its form knows that one by, each Echo there
  // closing and its Gewenning and Diepte growing in the sign of the Relatie it
  // is kept in. Where it serves nothing, its reader keeps the reading in its
  // own form. A Rouw takes in nothing: it looks at the present through it. A
  // Relatie of Leden keeps each Echo as one, and its Gewenning and Diepte in
  // its Leden, which read by these same steps.
  #stepEcho(state, echo, rate, reading, reach, pace, elapsed) {
    const frequency = reach * pace;
    return frequency > 0
      ? echoStep({ echo, rate, reading, elapsed, tau: 1 / frequency, inertia0: state.waarden.I0 })
      : { echo, rate };
  }

  #serve(reader, other, relation, pace, runtime) {
    const { gZ, gz, alpha: width } = this.#octaaf.waarden;
    const { kleur, reach, echo } = reader.read[other.naam];
    const solo = reader.leden.length === 0;
    const served = [];
    for (const naam of reader.lidVan) {
      const holds = this.#state.get(naam);
      const side = this.#side(holds, reader.naam);
      if (holds === relation || this.#kleur(reader, side) === kleur) served.push([side, holds]);
    }
    if (solo) {
      if (served.length === 0) {
        reader.kept[kleur] ??= { unread: true, spectra: this.#each((name) => ({ echo: echo[name], rate: 0, Z: 0, z: 0 })) };
      }
      if (reader.kept[kleur]) served.push([reader.kept[kleur], null]);
    }
    for (const [kept, holds] of served) {
      const of = holds ? this.#readIn(holds, reader.naam) : other;
      const elapsed = this.#now - (kept.lastLook ?? this.#now);
      for (const name of this.#octaaf.spectra) {
        const each = kept.spectra[name];
        const before = { ...each };
        // How near it finds its Echo of that one; at a first reading, as near
        // as can be, since that Echo begins at what it reads.
        const near = kept.unread ? 1 : Math.exp(-((echo[name] - each.echo) ** 2) / (2 * width ** 2));
        const signTrouw = this.#growsBy(holds?.spectra[name].trouw);
        if (kept.unread) {
          each.echo = echo[name];
          each.rate = 0;
        } else {
          const stepped = this.#stepEcho(reader, each.echo, each.rate, echo[name], reach[name], pace, elapsed);
          each.echo = stepped.echo;
          each.rate = stepped.rate;
        }
        if (solo) {
          each.Z = growGewenning({ gewenning: before.Z, gain: gZ, signTrouw, reach: reach[name], near });
          each.z = growDiepte({ diepte: before.z, gain: gz, signTrouw, reach: reach[name], near, gewenning: before.Z });
        }
        const spectrum = reader.spectra[name];
        this.#change(runtime, reader, spectrum, "Echo", kept.unread ? null : before.echo, each.echo, of.naam);
        this.#change(runtime, reader, spectrum, "Echo rate", kept.unread ? null : before.rate, each.rate, of.naam);
        this.#change(runtime, reader, spectrum, "Gewenning", before.Z, each.Z, of.naam);
        this.#change(runtime, reader, spectrum, "Diepte", before.z, each.z, of.naam);
        // A Partner's pole as it reads it now moves its Binding.
        const { th } = of.spectra[name].motion;
        if (holds?.leden.length === 2) this.#markTrajectory(holds, holds.spectra[name], false);
        if (holds?.leden.length === 2 && pole(before.echo, th) !== pole(each.echo, th)) this.#bent.add(reader);
      }
      kept.lastLook = this.#now;
      delete kept.unread;
    }
    for (const rouw of reader.rouw) {
      if (this.#kleur(reader, rouw) === kleur) this.#rouwLook(reader, rouw, reach, pace);
    }
  }

  // What a side of a Relatie reads there: a Duo's the Partner, a larger
  // Relatie's the whole.
  #readIn(relation, member) {
    return relation.leden.length === 2 ? this.#partner(relation, member) : relation;
  }

  // The sign Gewenning and Diepte grow in: the Trouw's, and at none, y⁰'s.
  #growsBy(trouw = 0) {
    return sign(trouw) || sign(this.#octaaf.vorming?.y0 ?? 1);
  }

  // The Kleur a reader's own Drempels read a thing in, on every Spectrum
  // together; what it has not read has none.
  #kleurOf(reader, at) {
    return this.#octaaf.spectra.map((name) => pole(at(name), reader.spectra[name].motion.th)).join("");
  }

  #kleur(reader, kept) {
    return kept.unread ? null : this.#kleurOf(reader, (name) => kept.spectra[name].echo);
  }

  // All a Solo's form keeps that fades: its own side of each Relatie, and its
  // readings of Vreemdelingen. A Rouw's never does, and a Relatie of Leden
  // keeps none of its own beside its Leden's.
  #fading(state) {
    if (state.leden.length > 0) return [];
    return [
      ...state.lidVan.map((naam) => this.#side(this.#state.get(naam), state.naam)),
      ...Object.values(state.kept)
    ];
  }

  // All a Solo's form keeps, a Rouw's among it, read together by Kleur.
  #heldOf(solo) {
    const held = new Map();
    for (const kept of [...this.#fading(solo), ...solo.rouw]) {
      const kleur = this.#kleur(solo, kept);
      if (kleur === null) continue;
      if (!held.has(kleur)) held.set(kleur, this.#each(() => ({ Z: 0, z: 0 })));
      for (const name of this.#octaaf.spectra) {
        held.get(kleur)[name].Z += Math.abs(kept.spectra[name].Z);
        held.get(kleur)[name].z += Math.abs(kept.spectra[name].z);
      }
    }
    return held;
  }

  // What it is used to of one, Ẑᵢⱼ and ẑᵢⱼ: over the Relatie between them and
  // everything it knows that one by, as its last look at that one read it; of
  // a Relatie of Leden, its Leden's read together, as its Eigen is. What many
  // readings ask of one moment is read once, and kept in `at` while they ask.
  #used(reader, other, at) {
    let used = at.get(reader);
    if (!used) at.set(reader, used = new Map());
    if (!used.has(other)) used.set(other, this.#usedTo(reader, other, at));
    return used.get(other);
  }

  #usedTo(reader, other, at) {
    if (reader.leden.length > 0) {
      const shares = this.#shares(reader);
      const used = reader.leden.map((naam) => this.#used(this.#state.get(naam), other, at));
      return this.#each((name) => used.reduce((sum, each, k) => ({
        Z: sum.Z + shares[k] * each[name].Z,
        z: sum.z + shares[k] * each[name].z
      }), { Z: 0, z: 0 }));
    }
    const kept = at.get(reader);
    if (!kept.has(reader)) kept.set(reader, this.#heldOf(reader));
    const kleur = reader.read[other.naam]?.kleur ?? null;
    const known = kleur === null ? null : kept.get(reader).get(kleur);
    const relation = this.#relation(reader, other);
    const own = relation ? this.#side(relation, reader.naam) : null;
    const apart = own !== null && this.#kleur(reader, own) !== kleur;
    return this.#each((name) => ({
      Z: (known?.[name].Z ?? 0) + (apart ? Math.abs(own.spectra[name].Z) : 0),
      z: (known?.[name].z ?? 0) + (apart ? Math.abs(own.spectra[name].z) : 0)
    }));
  }

  // Formal Structure §III, Zin: its pull at one on each Spectrum, Dᵢ·π̂ᵢⱼ·ζᵢⱼ.
  #pull(reader, other, at, reach = this.#reachRead(reader, other)) {
    const used = this.#used(reader, other, at);
    return this.#each((name) => zinStrength({
      trek: reader.waarden.D,
      reach: reach[name],
      gewenning: used[name].Z,
      diepte: used[name].z,
      decay: this.#octaaf.waarden.zeta
    }));
  }

  // Its pull at each one it reads: its Partners, every Vreemdeling it has read
  // within its reach, and each whole it belongs to.
  #pulls(reader, at = new Map()) {
    return Object.keys(reader.read).map((naam) => {
      const other = this.#state.get(naam);
      return { other, at: this.#pull(reader, other, at) };
    });
  }

  // What these are used to has moved, and with it what each whole that reads by
  // them is used to.
  #reopenBy(states) {
    const readers = new Set();
    for (const state of states) {
      for (const naam of state.solos) {
        const solo = this.#state.get(naam);
        readers.add(solo);
        for (const whole of this.#above(solo)) readers.add(whole);
      }
    }
    const now = new Map();
    for (const reader of readers) this.#reopen(reader, now);
  }

  // Where its own pull at one, as it holds that one, has passed θ_A since it
  // last read it, that turn is new to it too, and to each whole that reads by
  // it (§IV, What is new of one). Of one that moves, or was set down elsewhere
  // since, how far apart it passes moves with what its reader is used to, and
  // is read again.
  #reopen(reader, now) {
    if (reader.state !== "live") return;
    this.#waking.add(reader);
    for (const { other, at } of this.#pulls(reader, now)) {
      const read = reader.read[other.naam];
      if (!read) continue;
      if (read.within && this.#pullTurned(reader, read, at)) {
        reader.opens[other.naam] = Math.min(this.#now, reader.opens[other.naam] ?? Infinity);
      } else if (
        read.within && reader.leden.length === 0 && this.#perceives(reader, other) &&
        (other.koers || (other.moved ?? -Infinity) >= read.at)
      ) {
        this.#hear(reader, other, !other.koers);
      }
      this.#answersBy(reader, other, at);
    }
  }

  // Whether its pull at one stands on another side of θ_A than its last look
  // at that one found it on.
  #pullTurned(reader, read, pull) {
    return this.#octaaf.spectra.some((name) => (pull[name] > reader.waarden.thetaA) !== read.pull[name]);
  }

  // Formal Structure §III, Zin: a Lid answers one where that one stands within
  // its reach and its own pull at it, past what it is used to, passes its own
  // θ_A. Where that turns, each whole that reads by it reads that one by more
  // or fewer of its Leden, and a whole that holds that whole hears of it only
  // where it turns that whole's own answer.
  #answersBy(reader, other, at) {
    const read = reader.read[other.naam];
    const answers = this.#each((name) => read.within && at[name] > reader.waarden.thetaA);
    if (this.#octaaf.spectra.every((name) => answers[name] === read.answers[name])) return;
    read.answers = answers;
    this.#answered(reader, other);
  }

  #answered(lid, other) {
    for (const naam of lid.lidVan) {
      const whole = this.#state.get(naam);
      if (whole.state !== "live" || whole === other) continue;
      if (!(other.naam in whole.read) && !(other.state === "live" && this.#perceives(whole, other))) continue;
      this.#heard.get(other.naam)?.add(whole);
      this.#hear(whole, other);
      this.#waking.add(whole);
      if (whole.read[other.naam]) this.#answersBy(whole, other, this.#pull(whole, other, new Map()));
    }
  }

  #aimsAt(state, naam) {
    return Object.values(state.spectra).some((spectrum) => spectrum.aim === naam);
  }

  // Formal Structure §III, Zin: on each Spectrum, the aim goes to the one its
  // pull reaches most past what it is used to there, past θ_A, and turns to
  // another only past η_A; it is lost where that pull falls below θ_A, or
  // where the one it rests on is read no more. A Zin is aimed at one other,
  // never at a whole its holder stands in.
  #readAims(reader, runtime) {
    const { thetaA, etaA } = reader.waarden;
    const pulls = this.#pulls(reader).filter(({ other }) => !this.#overlap(reader, other));
    const before = new Set();
    for (const spectrum of Object.values(reader.spectra)) {
      let best = null;
      let current = -Infinity;
      for (const { other, at } of pulls) {
        const value = at[spectrum.naam];
        if (other.naam === spectrum.aim) current = value;
        if (best === null || value > best.value || (value === best.value && other.naam < best.naam)) {
          best = { naam: other.naam, value };
        }
      }
      const held = current < thetaA ? null : spectrum.aim;
      const turns = best !== null && best.naam !== held && best.value > thetaA &&
        (held === null || best.value > current + etaA);
      const aim = turns ? best.naam : held;
      if (aim === spectrum.aim) continue;
      before.add(spectrum.aim);
      this.#change(runtime, reader, spectrum, "Zin", spectrum.aim, aim);
      spectrum.aim = aim;
      spectrum.aimHistory.push({ t0: this.#now, naam: aim });
      this.#trim(spectrum.aimHistory);
      this.#stirred.add(reader);
    }
    for (const naam of before) {
      if (naam !== null && !this.#aimsAt(reader, naam)) this.#letLoose(reader, this.#state.get(naam), runtime);
    }
    for (const naam of reader.lidVan) {
      const duo = this.#state.get(naam);
      if (duo.leden.length === 2 && this.#aimsAt(reader, this.#partner(duo, reader.naam).naam)) {
        delete duo.loose[reader.naam];
      }
    }
  }

  // Formal Structure §III, The answer: at a look between two whose aims rest
  // on each other, on whichever Spectra, each as the other last read it, their
  // Relatie forms; where they hold one, they meet in it.
  #answer(state, other, runtime) {
    if (
      other.state !== "live" ||
      !this.#aimsAt(state, other.naam) ||
      !state.read[other.naam]?.aims ||
      !other.read[state.naam]?.aims ||
      this.#overlap(state, other)
    ) {
      return;
    }
    if (this.#pair(state, other)) {
      runtime.emit("meeting", { relatie: state.naam, other: other.naam });
    } else if (this.#octaaf.vorming) {
      this.#form(state, other, runtime);
    } else {
      runtime.halt(
        `The Zins of ${state.naam} and ${other.naam} answered, but SpeelgoedWet cannot form a new Relatie; implement forming in a custom Wet or seed that Duo.`,
        { relatie: state.naam, other: other.naam, code: "UNSUPPORTED_FORMING" }
      );
    }
  }

  #zelfLook(state, runtime) {
    // A look of a Zelf at itself is a Vermenigvuldiging, and so a Vonk: its
    // inside trades with the Medium where it stands.
    this.#trade(state, runtime);
    this.#bent.add(state);
    const stood = this.#each((naam) => state.spectra[naam].trouw);
    const elapsed = Math.max(1e-12, this.#now - state.lastZelfLook);
    state.lastZelfLook = this.#now;
    this.#increment("zelf look");
    // The self-Echo closes on where the Relatie stands, over the time since
    // its Zelf last looked at itself, its Vervorming leaning towards its Rouw.
    for (const spectrum of Object.values(state.spectra)) {
      const x = this.#eigen(state, spectrum);
      const reading =
        x + this.#rouwLean(state, spectrum.naam, x) + state.waarden.ups * this.#noise.normal();
      const before = spectrum.zelfEcho;
      const beforeRate = spectrum.zelfEchoRate;
      const stepped = this.#stepEcho(state, before, beforeRate, reading, 1, state.tijd, elapsed);
      spectrum.zelfEcho = stepped.echo;
      spectrum.zelfEchoRate = stepped.rate;
      this.#change(runtime, state, spectrum, "zelfEcho", before, spectrum.zelfEcho);
      this.#change(runtime, state, spectrum, "zelfEcho rate", beforeRate, spectrum.zelfEchoRate);
      if (state.leden.length !== 2) this.#markTrajectory(state, spectrum, false);
    }
    // Every Diepte it holds fades at the looks its Zelf takes at itself, the
    // more slowly the greater its Greep, each Y₀ of it as much again; a Rouw's
    // never does, and a whole's, which its Leden hold, fades by theirs.
    const held = this.#fading(state);
    if (held.length > 0) {
      const { kz, Y0 } = this.#octaaf.waarden;
      const greep = this.#greep(state);
      for (const kept of held) {
        for (const each of Object.values(kept.spectra)) each.z = fadeDiepte(each.z, kz, greep, 1 / Y0);
      }
      runtime.emit("change", {
        relatie: state.naam,
        what: { quantity: "Diepte", rule: "fade", factor: fadeDiepte(1, kz, greep, 1 / Y0) }
      });
      this.#deepen(state);
    }
    for (const spectrum of Object.values(state.spectra)) {
      this.#wear(state, spectrum, elapsed, runtime);
    }
    this.#after(state, runtime, stood);
    if (state.state !== "live") return;
    if (held.length > 0) this.#reopenBy([state]);
    this.#planZelfLook(state, runtime);
  }

  // Formal Structure §XIII, The Zelf it colours: on each Spectrum the Zelf's
  // Vervorming leans towards where its Rouw stands, by at most the Trouw-
  // weighted mean, its own signal weighed by its Zelf's Trouw.
  #rouwLean(state, spectrumName, x) {
    let numerator = 0;
    let denominator = Math.abs(state.spectra[spectrumName].trouw);
    for (const rouw of state.rouw) {
      const kept = rouw.spectra[spectrumName];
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
  // Quanta carried across are the parts of the look's Vonk, booked inside its
  // Relatie, and a look that carries none fires no Vonk; a wear that is a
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
    const distortion = this.#sigmaOf(state, spectrum);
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
    this.#setTrouw(state, spectrum, proposed);
    const T = this.#bindingEnergieOf(state, spectrum) - energyBefore;
    if (T > this.#insideOf(state.naam)) {
      this.#restore(state, spectrum, kept);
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
    this.#pacedBy(state);
    this.#change(runtime, state, spectrum, "Trouw", before, spectrum.trouw);
    this.#change(runtime, state, spectrum, "Leeg", kept.leeg, spectrum.leeg);
  }

  // ε holds a Relatie's own Trouw where it is joined and every side it binds
  // stands across: a Duo's two Leden, any other's Eigen and Zelf.
  #trouwHeld(state, spectrum) {
    return state.state === "live" &&
      spectrum.joined &&
      this.#bindingPoles(state, spectrum).every((pole) => pole === 1);
  }

  // --- Crossings ----------------------------------------------------------

  // The Binding a Zelf's Eigen travels after: its Trouw, where it reads the
  // Relatie across.
  #zelfBinding(spectrum) {
    return spectrum.trouw * pole(spectrum.zelfEcho, spectrum.motion.th);
  }

  // Formal Structure §VII: a trajectory switch is a crossing of the Relatie
  // itself. Each Drempel crossed is a pole part in its Trouw, and the changed
  // held Trouw is booked through the Relatie's existing Telraam.
  #switch(state, event, runtime) {
    const spectrum = state.spectra[event.spectrum];
    const trajectory = spectrum?.trajectory;
    const pending = trajectory?.pending;
    if (
      !spectrum ||
      !pending ||
      trajectory.version !== event.version ||
      pending.name !== event.payload.name ||
      pending.from !== trajectory.state
    ) {
      return false;
    }
    const next = trajectorySwitch({
      state: trajectory.state,
      previousGap: trajectory.previousGap,
      currentGap: trajectory.gap,
      helling: trajectory.helling,
      previousHelling: trajectory.previousHelling,
      keptSide: trajectory.keptSide,
      frozenGap: trajectory.frozenGap ?? trajectory.gap,
      elapsed: this.#now - trajectory.previousAt,
      awakened: pending.awakened,
      thetaLambda: state.waarden.thetaLambda,
      trouw: spectrum.trouw
    });
    if (!next || next.name !== pending.name) {
      trajectory.version += 1;
      trajectory.pending = next ? {
        ...next,
        awakened: pending.awakened,
        binding: state.naam,
        energie: null,
        waiting: false
      } : null;
      if (next) {
        this.#plan({
          kind: "switch",
          at: this.#now,
          relatie: state.naam,
          spectrum: spectrum.naam,
          version: trajectory.version,
          carries: "trajectory",
          payload: { name: next.name }
        }, runtime);
      }
      return false;
    }
    const stood = this.#each((naam) => state.spectra[naam].trouw);
    const kept = this.#keep(spectrum);
    const energyBefore = this.#bindingEnergieOf(state, spectrum);
    const trajectoryParts = Array.from(
      { length: pending.thresholds },
      () => pending.direction * spectrum.trouw
    );
    this.#trade(state, runtime);
    const proposed = learnTrouw(spectrum.trouw, trajectoryParts, this.#octaaf.waarden.rho, this.#yq);
    if (proposed !== spectrum.trouw) this.#setTrouw(state, spectrum, proposed);
    const energie = this.#bindingEnergieOf(state, spectrum) - energyBefore;
    if (energie > this.#insideOf(state.naam)) {
      this.#restore(state, spectrum, kept);
      pending.waiting = true;
      pending.energie = energie;
      this.#hungry.add(state.naam);
      runtime.emit("wait", {
        relatie: state.naam,
        spectrum: spectrum.naam,
        what: {
          cause: "hunger",
          direction: pending.direction,
          which: "trajectory",
          switch: pending.name,
          needs: [{ binding: state.naam, energie }]
        }
      });
      return false;
    }
    const from = trajectory.state;
    trajectory.state = pending.to;
    trajectory.symbol = this.#trajectorySymbol(trajectory.state);
    trajectory.keptSide = sign(trajectory.gap) || trajectory.keptSide;
    trajectory.waking = false;
    if (trajectory.state === "Dood") {
      trajectory.frozenGap = trajectory.gap;
      trajectory.frozenAt = trajectory.at;
    } else {
      trajectory.frozenGap = null;
      trajectory.frozenAt = null;
    }
    trajectory.pending = null;
    trajectory.version += 1;
    const parts = energie === 0 ? [] : Array.from(
      { length: pending.thresholds },
      () => ({ binding: state.naam, energie: energie / pending.thresholds })
    );
    this.#pacedBy(state);
    runtime.emit("vonk", {
      relatie: state.naam,
      spectrum: spectrum.naam,
      what: {
        switch: pending.name,
        direction: pending.direction,
        parts
      }
    });
    for (const part of parts) this.#bookPart(part.binding, part.energie, runtime);
    if (this.#octaaf.start) {
      for (const part of parts) {
        if (part.energie > 0) this.#bear(this.#state.get(part.binding), spectrum.naam, runtime);
      }
    }
    this.#wakeTrajectories(state, spectrum.naam, false);
    this.#increment("switch");
    this.#change(runtime, state, spectrum, "Trajectory", from, trajectory.state);
    this.#change(runtime, state, spectrum, "Trouw", kept.trouw, spectrum.trouw);
    this.#change(runtime, state, spectrum, "Leeg", kept.leeg, spectrum.leeg);
    this.#after(state, runtime, stood);
    return {
      what: {
        switch: pending.name,
        from,
        to: trajectory.state,
        symbol: trajectory.symbol,
        direction: pending.direction,
        gap: trajectory.gap,
        helling: trajectory.helling,
        parts
      }
    };
  }

  #cross(state, event, runtime) {
    const spectrum = state.spectra[event.spectrum];
    if (!spectrum) return false;
    const which = event.carries;
    const own = which === "motion";
    const motion = own ? spectrum.motion : spectrum.zelf;
    if (motion.version !== event.version) return false;
    if (event.payload.returns) {
      // Its Leden have carried a Relatie that waited back to its own side.
      this.#reread.add(state);
      return false;
    }
    if (motion.wait !== null) return false;
    const direction = motion.n === 0 ? 1 : -1;
    const isDuo = state.leden.length === 2;
    const stood = this.#each((naam) => state.spectra[naam].trouw);

    // Whose Trouw this crossing joins or leaves: the Relatie's own, and for
    // its Eigen, every Duo it is a side of.
    const pairs = own ? this.#duos(state) : [];
    const bindings = [state, ...pairs];
    const before = bindings.map((relation) =>
      this.#bindingEnergieOf(relation, relation.spectra[spectrum.naam])
    );
    const kept = this.#keep(spectrum);
    const keptPairs = pairs.map((pair) => pair.spectra[spectrum.naam].joined);
    this.#bent.add(state);

    const undo = () => {
      this.#restore(state, spectrum, kept);
      pairs.forEach((pair, index) => {
        pair.spectra[spectrum.naam].joined = keptPairs[index];
      });
    };
    const waitAt = (cause, what) => {
      undo();
      Object.assign(motion, {
        wait: cause,
        waitDirection: direction,
        waitNeeds: what.needs ?? [],
        waitBinding: binding(),
        x0: motion.th,
        t0: this.#now,
        version: motion.version + 1
      });
      if (cause === "hunger") this.#hungry.add(state.naam);
      runtime.emit("wait", {
        relatie: state.naam,
        spectrum: spectrum.naam,
        what: { cause, direction, which, ...what }
      });
      return false;
    };

    // Formal Structure §VI, The Drempel: a crossing happens only where the
    // Binding it reads stands past the Drempel it crosses, before its Vonk and
    // with it taken; where it does not, the Eigen waits at its Drempel until
    // an event moves that Binding.
    const binding = () => own ? this.#bindingRead(state, spectrum) : this.#zelfBinding(spectrum);
    const carried = () => direction * (binding() - motion.th) > 0;
    if (!carried()) return waitAt("balans", {});

    // Its pole parts, on the poles and the Trouw as they stood (§VI). One
    // towards Van leaves only what stands joined, save a Duo's own Zelf term,
    // which moves its Trouw either way, wherever its sides stand.
    const moves = (held) => direction > 0 || held.joined ? held.trouw : 0;
    const parts = vonkParts({
      direction,
      eigenTrouw: isDuo ? spectrum.trouw : moves(spectrum),
      eigenZelfPole: own ? spectrum.zelf.n : spectrum.motion.n,
      partners: pairs.map((pair) => ({
        trouw: moves(pair.spectra[spectrum.naam]),
        poleStanding: this.#partner(pair, state.naam).spectra[spectrum.naam].motion.n
      }))
    });
    motion.n += direction;
    this.#setTrouw(state, spectrum, learnTrouw(spectrum.trouw, parts, this.#octaaf.waarden.rho, this.#yq));
    // A Trouw is joined at a crossing towards Naar that leaves both its sides
    // across: a Duo's by its sides alone, any other's by its Eigen or its Zelf.
    if (direction > 0) {
      for (const relation of isDuo ? pairs : bindings) {
        const held = relation.spectra[spectrum.naam];
        if (this.#bindingPoles(relation, held).every((pole) => pole === 1)) held.joined = true;
      }
    }
    const vonk = bindings
      .map((relation, index) => ({
        binding: relation.naam,
        energie: this.#bindingEnergieOf(relation, relation.spectra[spectrum.naam]) - before[index]
      }))
      .filter((part) => part.energie !== 0);
    if (!carried()) return waitAt("balans", {});

    // Formal Structure §VI, Where it stands: at each crossing, before its
    // parts are booked, each inside it moves trades a share g of what stands
    // between it and the Medium where it stands.
    for (const relation of bindings) this.#trade(relation, runtime);

    // A Winst among its parts happens only where the Warmte inside its
    // Relatie can pay it (§VI, The supply).
    const needs = vonk.filter((part) => part.energie > 0);
    if (needs.some((part) => part.energie > this.#insideOf(part.binding))) {
      return waitAt("hunger", { needs });
    }

    motion.x0 = event.payload.met
      ? motion.th
      : own ? this.#eigen(state, spectrum) : eigenValueAt(motion, this.#now);
    motion.t0 = this.#now;
    motion.version += 1;
    this.#pacedBy(state);
    this.#wakeTrajectories(state, spectrum.naam);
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
      own ? "pole" : "Zelf pole",
      motion.n - direction, motion.n
    );
    this.#change(runtime, state, spectrum, "Trouw", kept.trouw, spectrum.trouw);
    this.#change(runtime, state, spectrum, "Leeg", kept.leeg, spectrum.leeg);
    this.#change(runtime, state, spectrum, "joined", kept.joined, spectrum.joined);
    pairs.forEach((pair, index) => {
      const pairSpectrum = pair.spectra[spectrum.naam];
      this.#change(runtime, pair, pairSpectrum, "joined", keptPairs[index], pairSpectrum.joined);
    });
    this.#after(state, runtime, stood);
    return { what };
  }

  // What a Vonk of one leaves to be done at that moment: a wear that waited is
  // taken where its Warmte came, the books of every Relatie it moved close, a
  // Relatie it leaves unable to hold ends, and a parting both have let go to
  // ends once what it lacks can be given. What it moved is read again once all
  // of it stands (#settle).
  #after(origin, runtime, stood) {
    if (this.#wearWaiting.size > 0) this.#retryWear(runtime);
    this.#assertTelraam([origin.naam, ...origin.leden, ...origin.lidVan, ...this.#moved]);
    if (origin.state === "live" && this.#cannotHold(origin)) this.#einde(origin, "einde", runtime, { stood });
    for (const naam of [...this.#parting]) {
      const duo = this.#state.get(naam);
      if (duo?.state !== "live" || !duo.leden.every((lid) => lid in duo.loose)) this.#parting.delete(naam);
      else this.#einde(duo, "scheiding", runtime, { quiet: true });
    }
    this.#letGo(runtime);
  }

  #waitsOnWarmte(state) {
    return Object.values(state.spectra).some((spectrum) =>
      spectrum.motion.wait === "hunger" ||
      spectrum.zelf.wait === "hunger" ||
      spectrum.trajectory?.pending?.waiting
    );
  }

  #retryWear(runtime) {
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
        this.#setTrouw(state, spectrum, wait.proposed);
        const actual = this.#bindingEnergieOf(state, spectrum) - energyBefore;
        const scale = Math.max(1, Math.abs(wait.energie));
        if (Math.abs(actual - wait.energie) > ARITHMETIC_EPSILON * scale) {
          this.#restore(state, spectrum, kept);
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
        this.#pacedBy(state);
        this.#change(runtime, state, spectrum, "Trouw", wait.before, spectrum.trouw);
      }
    }
  }

  // A wait is a state, never a poll: one on a Binding stands until that
  // Binding or its Drempel has moved, one on Warmte while what carries it leads
  // on across and the Warmte cannot pay.
  #stillWaits(motion, binding, leads) {
    if (motion.wait === null) return null;
    if (motion.wait === "balans") {
      return motion.waitBinding === binding && motion.x0 === motion.th ? "balans" : null;
    }
    if (!leads) return null;
    // A part asked of a Relatie that has since ended no longer stands.
    const needs = (motion.waitNeeds ?? []).filter(
      (need) => this.#state.get(need.binding)?.state === "live"
    );
    return needs.every((need) => this.#insideOf(need.binding) >= need.energie) ? null : motion.wait;
  }

  // --- Forming, Einde, Scheiding and Rouw ------------------------------------

  // A side as a first reading leaves it (§III, The answer): its Echo at what
  // was read, its Gewenning and Diepte at what that reading added, or at
  // nothing where the look between them read nothing new on it. A Relatie of
  // Leden keeps those two in its Leden.
  #firstSide(reader, echo, reach, signOf) {
    const { gZ, gz } = this.#octaaf.waarden;
    const solo = reader.leden.length === 0;
    return {
      lastLook: this.#now,
      spectra: this.#each((name) => ({
        echo: echo[name],
        rate: 0,
        Z: solo ? growGewenning({ gewenning: 0, gain: gZ, signTrouw: signOf(name), reach: reach[name], near: 1 }) : 0,
        z: solo ? growDiepte({ diepte: 0, gain: gz, signTrouw: signOf(name), reach: reach[name], near: 1, gewenning: 0 }) : 0
      }))
    };
  }

  // A side nothing has been read on yet: it reads no pole there, its Echo
  // standing short of one until a look reads it.
  #unreadSide() {
    return {
      unread: true,
      lastLook: this.#now,
      spectra: this.#each((name) => ({ echo: -1 - 2 * Math.abs(this.#octaaf.vorming.drempel), rate: 0, Z: 0, z: 0 }))
    };
  }

  // A Relatie that comes to stand between Leden that stand, with its Octaaf's
  // values: what it opens at on each Spectrum, and each side's own of what it
  // reads there.
  #bond(leden, opensAt, sideOf, runtime) {
    const { drempel, leeg, waarden } = this.#octaaf.vorming;
    const names = leden.map((lid) => lid.naam);
    const naam = this.#nameOf(names);
    const kind = names.length === 2 ? "Duo" : "Relatie";
    const state = this.#stand({ naam, kind, octaaf: leden[0].octaaf, leden: names, waarden, comes: this.#now });
    for (const name of this.#octaaf.spectra) {
      state.spectra[name] = this.#spectrum({
        naam: name, eigen: 0, drempel, leeg, zelfEigen: 0, zelfPole: 0, ...opensAt(name)
      });
    }
    leden.forEach((lid, k) => {
      state.sides[lid.naam] = names.length === 2 ? sideOf(lid, leden[1 - k]) : this.#unreadSide();
      lid.lidVan.push(naam);
    });
    this.#state.set(naam, state);
    this.#byLeden.set(keyOf(names), naam);
    this.#regroup();
    runtime.declare({ naam, kind, leden: names });
    return state;
  }

  // Formal Structure §III, How a Relatie of Leden forms: a newcomer to a whole
  // joins, at its own scale, the Relatie of all that whole's Leden and itself,
  // which forms beside it, its Trouw at y⁰, unless it stands already.
  #bondOfAll(whole, newcomer, runtime) {
    if (whole.leden.length === 0 || this.#byLeden.has(keyOf([...whole.leden, newcomer.naam]))) return [];
    const leden = [...whole.leden.map((naam) => this.#state.get(naam)), newcomer];
    return [this.#bond(leden, () => ({ trouw: this.#octaaf.vorming.y0 }), null, runtime)];
  }

  // What has formed stands: its Leden read together from the start, it is
  // heard of where it reaches, and it hears of all its Leden answer. Each of
  // three or more, its Leden read as well, beside one another.
  #stands(formed, runtime) {
    for (const state of formed) {
      this.#readLeden(state);
      for (const spectrum of Object.values(state.spectra)) {
        spectrum.zelfEcho = spectrum.motion.x0;
        spectrum.zelfEchoRate = 0;
      }
      this.#openTrajectory(state);
      state.due = this.#now + this.#step(state);
      this.#enter(state);
      for (const naam of state.leden) {
        const lid = this.#state.get(naam);
        this.#acquaint(lid, state.leden.length === 2 ? this.#partner(state, naam) : state);
        for (const name in lid.read) {
          const other = this.#state.get(name);
          if (Object.values(lid.read[name].answers).some(Boolean) && !this.#overlap(state, other)) {
            this.#heard.get(name)?.add(state);
            this.#hear(state, other);
          }
        }
        this.#reread.add(lid);
        this.#bent.add(lid);
      }
      this.#bent.add(state);
      this.#stirred.add(state);
      this.#pacedBy(state);
      this.#planZelfLook(state, runtime);
    }
  }

  // Formal Structure §III, The answer: where two aims answer, their Duo forms,
  // its Trouw at y⁰ and joined to nothing yet; and to each of the two that is
  // a Relatie of Leden the other is a newcomer. All that forms stands, then
  // each takes in what its forming keeps of the Medium's Warmte, and with it
  // its share of every retained Solo Zelf-Rouw resting there.
  #form(a, b, runtime) {
    const { y0 } = this.#octaaf.vorming;
    const nothing = this.#each(() => 0);
    const formed = [
      this.#bond([a, b], () => ({ trouw: y0 }), (reader, other) => {
        const { at, echo, reach } = reader.read[other.naam];
        return this.#firstSide(reader, echo, at === this.#now ? reach : nothing, () => sign(y0));
      }, runtime),
      ...this.#bondOfAll(a, b, runtime),
      ...this.#bondOfAll(b, a, runtime)
    ];
    this.#stands(formed, runtime);
    for (const state of formed) this.#takesIn(state, runtime);
    for (const naam of [...a.solos, ...b.solos]) this.#deepen(this.#state.get(naam));
  }

  #takesIn(state, runtime, what = {}) {
    const { taken, bound } = this.#takeIn(state);
    runtime.emit("forming", {
      relatie: state.naam,
      what: { leden: [...state.leden], trouw: this.#octaaf.vorming.y0, warmte: taken, zelfRouw: bound, ...what }
    });
  }

  // Formal Structure §XIII, Reïncarnatie, within the retained Solo subset: a
  // forming binds each aggregate Zelf-Rouw by the Warmte share it took, one
  // Rouw of each sign, and no Gewenning comes with it.
  #bindZelfRouw(state, cell, share) {
    if (!(share > 0)) return [];
    const bound = [];
    for (const signName of ["positive", "negative"]) {
      const resting = cell.rest[signName];
      if (!resting) continue;
      const part = { of: "Zelf-Rouw", endedAt: this.#now, until: this.#now, lastLook: this.#now, spectra: Object.create(null) };
      for (const [name, kept] of Object.entries(resting.spectra)) {
        part.spectra[name] = { trouw: kept.trouw * share, Z: 0, z: kept.z * share, echo: kept.echo, rate: kept.rate, signal: kept.signal };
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

  // What a parting lacks: its books at its forming less its books now, and
  // nothing where they differ by no more than arithmetic loses.
  #lack(state) {
    const books = this.#booksOf(state.naam);
    const lack = books - (this.#bindingTotal(state) + this.#insideOf(state.naam));
    return lack > ARITHMETIC_EPSILON * Math.max(1, Math.abs(books)) ? lack : 0;
  }

  // Formal Structure §XII, A Lid leaves so too: in a larger Relatie the rest
  // of it, read as one, is each Lid's Partner. The answer that brings a
  // newcomer forms their Duo and the Relatie of them all, and the parting that
  // lets one go ends both: these, held with the Duo of the two that part.
  #heldWith(duo) {
    const [a, b] = duo.leden.map((naam) => this.#state.get(naam));
    return [[a, b], [b, a]]
      .filter(([rest]) => rest.leden.length > 0)
      .map(([rest, lid]) => this.#byLeden.get(keyOf([...rest.leden, lid.naam])))
      .filter((naam) => naam !== undefined)
      .map((naam) => this.#state.get(naam));
  }

  // An ending, an Einde or a Scheiding. Where a Lid ends, every Relatie it
  // stands in ends with it, at every level, and the rest go on. Each it ends
  // books what ε held of it, each part its own, inside its own Relatie; leaves
  // every sum it stood in; stays in its Leden as Rouw; and its Warmte goes to
  // its Leden that live on, alike, or, a Solo's, into the Medium where it
  // ended. What stood is its Trouw as it was before the Vonk that ends it.
  #einde(state, cause, runtime, { stood = null, quiet = false } = {}) {
    const solo = state.leden.length === 0;
    const parting = cause === "scheiding" ? [state, ...this.#heldWith(state)] : [state];
    const ending = [...new Set(parting.flatMap((relation) => [relation, ...this.#above(relation)]))];
    const partsOf = () => ending.flatMap((relation) => Object.values(relation.spectra)
      .map((spectrum) => ({ binding: relation.naam, energie: -this.#bindingEnergieOf(relation, spectrum) }))
      .filter((part) => part.energie !== 0));
    // A part of it that is a Winst, where what it ends held an enmity, is paid
    // by the Warmte inside that Relatie, or the ending waits.
    const costs = new Map();
    for (const { binding, energie } of partsOf()) costs.set(binding, (costs.get(binding) ?? 0) + Math.max(0, energie));
    if ([...costs].some(([binding, energie]) => energie > this.#insideOf(binding))) return false;
    // Formal Structure §XII, What it takes: a parting that leaves its Leden
    // standing apart takes what it lacks from the Relaties that meet it from
    // outside, what holds it and the bonds its Leden hold with others, its
    // newborns' among them; where they cannot give all of it, it waits, bound.
    const lack = solo ? 0 : parting.reduce((sum, relation) => sum + this.#lack(relation), 0);
    if (lack > 0 && !this.#payLack(parting, runtime)) {
      if (!quiet) runtime.emit("wait", { relatie: state.naam, what: { cause: "lack", lack, ending: cause } });
      return false;
    }
    const now = this.#now;
    const names = new Set(ending.map((relation) => relation.naam));

    // Each Lid that lives on keeps its Rouw of every Relatie that ends, as it
    // stood before the Vonk that ended it: of a Duo its Partner, of a larger
    // Relatie that one itself.
    const keepers = new Map();
    for (const relation of ending) {
      for (const naam of relation.leden) {
        if (names.has(naam)) continue;
        const keeper = this.#state.get(naam);
        const lost = this.#readIn(relation, naam);
        this.#keepRouw(keeper, lost, relation, relation === state ? stood : null);
        if (!keepers.has(keeper)) keepers.set(keeper, []);
        keepers.get(keeper).push(lost);
      }
    }
    if (solo) this.#restZelfRouw(state, stood);

    const parts = partsOf();
    runtime.emit(cause, {
      relatie: state.naam,
      what: { ended: [...names], parts, ...(lack > 0 ? { paid: lack } : {}) }
    });
    for (const part of parts) this.#bookPart(part.binding, part.energie, runtime);

    for (const relation of ending) {
      relation.state = "ended";
      relation.endedAt = now;
    }
    for (const relation of ending) {
      const warmte = this.#insideOf(relation.naam);
      const leden = relation.leden.map((naam) => this.#state.get(naam));
      const heirs = leden.filter((lid) => lid.state === "live");
      this.#inside.get(relation.naam).add(-warmte);
      for (const heir of heirs) {
        this.#inside.get(heir.naam).add(warmte / heirs.length);
        this.#bindingBase.get(heir.naam).add(warmte / heirs.length);
        this.#moved.add(heir.naam);
      }
      if (heirs.length === 0) this.#giveBack(relation, warmte);
      this.#bindingBase.delete(relation.naam);
      runtime.emit("change", {
        relatie: relation.naam,
        what: { quantity: "Warmte", before: warmte, after: 0, to: heirs.length > 0 ? heirs.map((heir) => heir.naam) : "Medium" }
      });
      // It is heard of a Vertraging later, and reads no one any more.
      this.#leave(relation);
      this.#stirred.add(relation);
      if (leden.length > 0) this.#byLeden.delete(keyOf(relation.leden));
      for (const lid of leden) lid.lidVan = lid.lidVan.filter((naam) => naam !== relation.naam);
      this.#ended.push({ naam: relation.naam, forgetAt: now + 1.25 * this.#maximumDelay + 1e-9 });
    }
    this.#regroup();
    runtime.cancel((event) => names.has(event.relatie));

    for (const relation of this.#solos()) {
      if (relation.carried && (names.has(relation.carried) || names.has(relation.carriedDuo))) {
        this.#release(relation, runtime);
      }
    }
    if (solo) this.#turnIfEmpty(runtime);

    // What the ending moved is read again: every Lid that lives on. A Partner
    // it lost is a Vreemdeling to it from now, known as its form knows it, and
    // from outside it is met on its own again, a Vertraging later.
    for (const [keeper, all] of keepers) {
      for (const lost of all) {
        if (lost.leden.includes(keeper.naam) || !keeper.read[lost.naam]?.within) this.#letPass(keeper, lost.naam);
      }
      keeper.bare = now;
      this.#gatherRouw(keeper);
      this.#deepen(keeper);
      this.#paced.add(keeper);
      this.#bent.add(keeper);
      this.#reread.add(keeper);
      this.#stirred.add(keeper);
    }
    this.#reopenBy([...keepers.keys()]);
    return true;
  }

  // Formal Structure §XIII: a Rouw keeps its keeper's Echo, Gewenning and
  // Diepte of the one it lost, and the Trouw their Relatie held, re-homed to
  // the keeper alone. The lost one's last signal is where it stood then. A
  // Relatie of Leden keeps the Echo and the Trouw, and the rest in its Leden.
  #keepRouw(keeper, lost, relation, stood) {
    const side = this.#side(relation, keeper.naam);
    keeper.rouw.push({
      of: lost.naam,
      endedAt: this.#now,
      until: this.#now + this.#delay(keeper, lost),
      lastLook: side.lastLook,
      spectra: this.#each((name) => {
        const { echo, rate, Z, z } = side.spectra[name];
        const signal = this.#eigen(lost, lost.spectra[name]);
        return { trouw: stood?.[name] ?? relation.spectra[name].trouw, Z, z, echo: side.unread ? signal : echo, rate: side.unread ? 0 : rate, signal };
      })
    });
  }

  // A look that reads something alike with a Rouw looks at the present
  // through it (§XIII, The Echo, and its looking). It takes in nothing of
  // that one: until the last signal of the one it lost has come, it settles
  // towards what has arrived; from then its signal moves by its keeper's
  // Vervorming alone, υᴿ. At every other look it waits.
  #rouwLook(keeper, rouw, reach, pace) {
    const lost = this.#now < rouw.until ? this.#state.get(rouw.of) : null;
    const ways = lost ? this.#ways(keeper, lost) : null;
    const elapsed = this.#now - rouw.lastLook;
    rouw.lastLook = this.#now;
    for (const [name, kept] of Object.entries(rouw.spectra)) {
      if (!lost) kept.signal += keeper.waarden.upsR * this.#noise.normal();
      const reading = lost ? valueOf(this.#arriving(ways, lost, name, this.#now), this.#now) : kept.signal;
      const stepped = this.#stepEcho(keeper, kept.echo, kept.rate, reading, reach[name], pace, elapsed);
      kept.echo = stepped.echo;
      kept.rate = stepped.rate;
    }
  }

  // Formal Structure §XIII, What it reads alike is one: once the last signals
  // of the ones it lost have come, its keeper keeps as one the Rouwen it reads
  // in one Kleur, each sign apart. What each held is added, and their Echo and
  // signal are read together, weighed by their Trouw.
  #gatherRouw(state) {
    if (state.rouw.length < 2) return;
    const alike = (one, other) => this.#kleur(state, one) === this.#kleur(state, other) &&
      Object.entries(one.spectra).every(([name, a]) =>
        ["trouw", "Z", "z"].every((held) => a[held] * other.spectra[name][held] >= 0));
    const settled = [];
    state.rouw = state.rouw.filter((rouw) => {
      if (this.#now < rouw.until) return true;
      const first = settled.find((one) => alike(one, rouw));
      if (!first) return settled.push(rouw) > 0;
      for (const [name, a] of Object.entries(first.spectra)) {
        const b = rouw.spectra[name];
        const weight = Math.abs(a.trouw) + Math.abs(b.trouw);
        const mean = (x, y) => weight > 0 ? (Math.abs(a.trouw) * x + Math.abs(b.trouw) * y) / weight : (x + y) / 2;
        first.spectra[name] = {
          trouw: a.trouw + b.trouw,
          Z: a.Z + b.Z,
          z: a.z + b.z,
          echo: mean(a.echo, b.echo),
          rate: mean(a.rate, b.rate),
          signal: mean(a.signal, b.signal)
        };
      }
      first.of = `${first.of} + ${rouw.of}`;
      first.lastLook = Math.max(first.lastLook, rouw.lastLook);
      return false;
    });
  }

  // This Wet retains the Zelf-Rouw of an ended Solo: its ending Eigen x_R stays
  // separate from its self-Echo E_R, together with rate, Zelf Trouw and Diepte.
  // Relaties of Leden still omit their own Zelf-Rouw (the documented departure).
  #restZelfRouw(state, stood) {
    const cell = this.#cellAt(this.#plaatsOf(state));
    const held = this.#each((name) => stood?.[name] ?? state.spectra[name].trouw);
    const lasts = Object.values(held).some((y) => y > 0) || Object.values(held).every((y) => y === 0) ? "positive" : "negative";
    const signOf = (y) => (y > 0 ? "positive" : y < 0 ? "negative" : lasts);
    for (const signName of new Set(Object.values(held).map(signOf))) {
      const before = cell.rest[signName];
      cell.rest[signName] = {
        spectra: this.#each((name) => {
          const spectrum = state.spectra[name];
          const signal = this.#eigen(state, spectrum);
          const kept = before?.spectra[name] ?? {
            trouw: 0, z: 0, echo: spectrum.zelfEcho, rate: spectrum.zelfEchoRate, signal
          };
          const own = signOf(held[name]) === signName;
          const y = own ? held[name] : 0;
          const weight = Math.abs(kept.trouw) + Math.abs(y);
          const share = weight > 0 ? Math.abs(y) / weight : 0.5;
          return {
            trouw: kept.trouw + y,
            z: kept.z + (own ? this.#depth(state, [name]) : 0),
            echo: kept.echo + share * (spectrum.zelfEcho - kept.echo),
            rate: kept.rate + share * (spectrum.zelfEchoRate - kept.rate),
            signal: kept.signal + share * (signal - kept.signal)
          };
        })
      };
    }
  }

  // Formal Structure §XII, Scheiding: a Partner has let go of the other once
  // its last aim at that one is gone, by itself where it still reads an aim of
  // the other's at it. That stands until it aims there again, or until the
  // other has read it and has let go of nothing itself. Where both stand, they
  // part, or once what their parting lacks can be given.
  #letLoose(state, other, runtime) {
    const pair = other && this.#pair(state, other);
    if (!pair || !state.read[other.naam]?.aims) return;
    pair.loose[state.naam] = this.#now;
    if (other.naam in pair.loose && !this.#einde(pair, "scheiding", runtime)) this.#parting.add(pair.naam);
  }

  // An ended Relatie is let go once no signal of it can still be on its way,
  // no look at it is still to come, and no whole it is read in is kept.
  #letGo(runtime) {
    while (this.#ended.length > 0 && this.#ended[0].forgetAt <= this.#now) {
      const { naam } = this.#ended.shift();
      let referenced = this.#ended.some((each) => this.#state.get(each.naam).leden.includes(naam));
      for (const state of this.#state.values()) {
        if (referenced) break;
        referenced = state.state === "live" &&
          (naam in state.opens || state.rouw.some((rouw) => rouw.of === naam && this.#now < rouw.until));
      }
      if (referenced) {
        this.#ended.push({ naam, forgetAt: this.#now + this.#maximumDelay + 1e-9 });
        break;
      }
      for (const state of this.#state.values()) this.#letPass(state, naam);
      this.#heard.delete(naam);
      // A Relatie born in the Veld is let go whole; one its opening declared
      // stays in the declaration, ended, holding nothing that moves.
      if (runtime.forget(naam)) {
        this.#state.delete(naam);
        this.#inside.delete(naam);
      } else {
        for (const spectrum of Object.values(this.#state.get(naam).spectra)) {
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
    // Each newborn is handed at least one Quantum by each parent.
    const count = Math.min(
      Math.floor(excess / start.thetaNew),
      Math.floor(Math.round(excess / this.#yq) / Math.max(1, parent.leden.length))
    );
    if (!(count >= 1)) return;
    const kept = this.#keep(spectrum);
    // ε = y·Π poles, every pole across: its Trouw falls back to W.
    this.#setTrouw(parent, spectrum, start.W);
    const borne = held - this.#bindingEnergieOf(parent, spectrum);
    parent.bore += borne;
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
    const { nieuw, thetaNew, step } = this.#octaaf.start;
    this.#births += 1;
    // Carried within the parent that binds it by the largest share, and in a
    // Relatie of Leden where the Lid that one holds most stands, down to a
    // Solo: it stands a step from there, the least the Medium carries.
    const carrier = leden[shares.indexOf(Math.max(...shares))];
    let host = carrier;
    while (host.leden.length > 0) {
      const holds = this.#shares(host);
      host = this.#state.get(host.leden[holds.indexOf(Math.max(...holds))]);
    }
    // Named by the one it stands with and the count of births in the Veld.
    const stem = host.naam.replace(/\d+$/, "");
    while (this.#state.has(`${stem}${this.#births}`)) this.#births += 1;
    const naam = `${stem}${this.#births}`;
    const angle = this.#births * 2.399963229728653;
    const from = this.#plaatsOf(host);
    const plaats = Object.fromEntries(this.#octaaf.medium.axes.map((axis, index) => [
      axis,
      from[axis] + step * (index === 0 ? Math.cos(angle) : index === 1 ? Math.sin(angle) : 0)
    ]));
    const state = this.#stand({
      naam, kind: "Solo", octaaf: parent.octaaf, leden: [], waarden: nieuw.waarden, plaats,
      koers: host.koers, massa: host.koers ? 0 : null, comes: this.#now
    });
    state.carried = carrier.naam;
    const begins = (eigenOf) => Object.assign(state.spectra, this.#each((name) => this.#spectrum({
      naam: name, eigen: eigenOf(name), leeg: nieuw.leeg, trouw: nieuw.trouw,
      zelfEigen: nieuw.zelfEigen, zelfPole: 0,
      ...(name === spectrumName ? { drempel: thetaNew, pole: 1 } : { drempel: nieuw.drempel })
    })));
    begins(() => 0);
    this.#state.set(naam, state);
    runtime.declare({ naam, kind: "Solo", leden: [], plaats });
    // It takes in its share of the Medium's Warmte where it is born.
    this.#takeIn(state);
    this.#enter(state);
    // Its Eigen begins between its parents, at its first reading of each that
    // has reached it, weighted by its Trouw with that one; where none has, at
    // where they began.
    const reached = leden.filter((lid) =>
      this.#reaches(state, this.#reach(state, lid)) && this.#standsSince(lid) <= this.#left(state, lid));
    const read = reached.length > 0 ? reached : leden;
    const at = new Map();
    for (const lid of read) this.#takeDown(state, lid, null, at);
    const weight = (lid) => handed[leden.indexOf(lid)];
    const whole = read.reduce((sum, lid) => sum + weight(lid), 0);
    begins((name) => read.reduce((sum, lid) => sum + weight(lid) * state.read[lid.naam].echo[name], 0) / whole);
    this.#openTrajectory(state);

    // Its bond with each parent holds that parent's share of its excess,
    // joined from its first moment, on the Spectrum that bore it, and nothing
    // on any other; each parent reads no pole of it until a look of its own
    // reads it. It joins its parents' Relatie as a newcomer does.
    const bonds = leden.map((lid, index) => this.#bond(
      [lid, state],
      (name) => (name === spectrumName ? { trouw: handed[index], joined: true } : { trouw: 0 }),
      (reader, other) => {
        const reading = reader.read[other.naam];
        if (!reading) return this.#unreadSide();
        return this.#firstSide(reader, reading.echo, reading.reach, (name) =>
          this.#growsBy(name === spectrumName ? handed[index] : 0));
      },
      runtime
    ));
    state.carriedDuo = bonds[leden.indexOf(carrier)].naam;
    const joins = this.#bondOfAll(parent, state, runtime);
    this.#stands([...bonds, ...joins], runtime);
    bonds.forEach((bond, index) => {
      // It holds what it was handed, and takes in nothing beside it: in ε while
      // both its sides stand across, and until then as the Warmte inside it.
      const sum = new CompensatedSum();
      sum.add(handed[index] - this.#bindingTotal(bond));
      this.#inside.set(bond.naam, sum);
      this.#openBooks(bond.naam, handed[index]);
      runtime.emit("forming", {
        relatie: bond.naam,
        what: { leden: [...bond.leden], trouw: handed[index], birth: true }
      });
    });
    for (const relation of joins) this.#takesIn(relation, runtime, { birth: true });
    this.#deepen(state);
    this.#bent.add(state);
    this.#planZelfLook(state, runtime);
    for (const other of this.#near(state)) {
      for (const each of [other, ...this.#above(other)]) this.#hear(state, each);
    }
    this.#reopenBy([state]);
    return naam;
  }

  // A Duo is named by its two and a Relatie of more by all its Leden, sorted,
  // each whole among them in brackets, and one formed again beside an older
  // one's Rouw by its count: A–B, A–B·2, A–B–C, (A–B)–C.
  #nameOf(names) {
    const stem = names
      .map((naam) => (this.#state.get(naam).leden.length > 0 ? `(${naam})` : naam))
      .sort()
      .join("–");
    const { formed } = this.#state.get([...names].sort()[0]);
    let naam;
    do {
      formed[stem] = (formed[stem] ?? 0) + 1;
      naam = `${stem}${formed[stem] > 1 ? `·${formed[stem]}` : ""}`;
    } while (this.#state.has(naam));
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

  // What the Relaties that meet it from outside give, each from what it
  // holds, goes into the Medium inside it, so its Leden stand apart as they
  // stood.
  #payLack(parting, runtime) {
    const yq = this.#yq;
    // The Quanta each bond already gives to another that parts here, by what
    // it holds on a Spectrum: all of them are paid, or none.
    const promised = new Map();
    const plans = [];
    for (const state of parting) {
      const lack = this.#lack(state);
      if (lack === 0) continue;
      // What its Leden hold with one another stands inside it, and gives nothing.
      const meets = new Set([state, ...state.leden.map((naam) => this.#state.get(naam))]
        .flatMap((each) => each.lidVan)
        .map((naam) => this.#state.get(naam)));
      const givers = [];
      for (const pair of meets) {
        if (pair.solos.every((naam) => state.solos.includes(naam))) continue;
        for (const spectrum of Object.values(pair.spectra)) {
          const holds = this.#bindingEnergieOf(pair, spectrum);
          if (holds > 0) givers.push({ pair, spectrum, count: Math.round(holds / yq) - (promised.get(spectrum) ?? 0) });
        }
      }
      // What each bond gives is a step in its Trouw, so it comes in whole Quanta:
      // the lack is met by as many as cover it, each bond giving by its share
      // and none more than it holds.
      const owed = Math.ceil(lack / yq - QUANTUM_HAIR);
      const can = givers.reduce((sum, { count }) => sum + count, 0);
      if (can < owed) return false;
      const ideal = givers.map(({ count }) => owed * count / can);
      const gives = ideal.map((value) => Math.floor(value));
      let left = owed - gives.reduce((sum, count) => sum + count, 0);
      const order = ideal
        .map((value, index) => ({ index, remainder: value - Math.floor(value) }))
        .sort((a, b) => b.remainder - a.remainder || a.index - b.index);
      for (const { index } of order) {
        if (left <= 0) break;
        if (gives[index] < givers[index].count) {
          gives[index] += 1;
          left -= 1;
        }
      }
      givers.forEach(({ spectrum }, index) => promised.set(spectrum, (promised.get(spectrum) ?? 0) + gives[index]));
      plans.push({ state, lack, givers, gives });
    }
    for (const { state, lack, givers, gives } of plans) {
      let given = 0;
      givers.forEach(({ pair, spectrum }, index) => {
        if (gives[index] === 0) return;
        const before = spectrum.trouw;
        const part = gives[index] * yq;
        this.#setTrouw(pair, spectrum, (Math.round(before / yq) - Math.sign(before) * gives[index]) * yq);
        pair.bore += part;
        given += part;
        this.#pacedBy(pair);
        this.#change(runtime, pair, spectrum, "Trouw", before, spectrum.trouw);
      });
      this.#inside.get(state.naam).add(given);
      state.bore -= given;
      runtime.emit("change", {
        relatie: state.naam,
        what: { quantity: "Warmte", before: this.#insideOf(state.naam) - given, after: this.#insideOf(state.naam), lack, given, from: givers.map(({ pair }) => pair.naam) }
      });
    }
    return true;
  }

  // Schrift I §IV.3, The Veld's turning: once no Solo lives, this Wet carries
  // only the net Trouw of the retained Solo Zelf-Rouw. Individual Rouw state
  // and resting Warmte stay behind the turning boundary.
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
          const sum = total[signName].spectra[name] ?? { trouw: 0, z: 0, echo: 0, rate: 0, signal: 0 };
          const weight = Math.abs(sum.trouw) + Math.abs(kept.trouw);
          sum.echo = weight > 0 ? (Math.abs(sum.trouw) * sum.echo + Math.abs(kept.trouw) * kept.echo) / weight : kept.echo;
          sum.rate = weight > 0 ? (Math.abs(sum.trouw) * sum.rate + Math.abs(kept.trouw) * kept.rate) / weight : kept.rate;
          sum.signal = weight > 0 ? (Math.abs(sum.trouw) * sum.signal + Math.abs(kept.trouw) * kept.signal) / weight : kept.signal;
          sum.trouw += kept.trouw;
          sum.z += kept.z;
          total[signName].spectra[name] = sum;
        }
      }
    }
    return total;
  }

  // The temperature where a reader stands: what its stretch holds, read at
  // the capacity of a stretch.
  #temperatureAt(state) {
    if (!this.#fieldOf) return this.#warmteTotal() / Math.max(1, this.#inside.size);
    const sum = this.#places(state).reduce((sum, { plaats, weight }) =>
      sum + weight * this.#warmteNow(this.#cells.get(this.#cellKey(plaats))), 0);
    return sum / this.#fieldOf.capacity;
  }

  // What a Relatie that forms or is born takes in where it stands: as every
  // inside holds at the temperature around it, a stretch's Warmte over its
  // capacity, at each of its Leden by its weight; with it, its share of the
  // retained Solo Zelf-Rouw resting there. A Medium of one stretch gives the even amount, as
  // far as it holds it.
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
      for (const { plaats, weight } of this.#places(state)) {
        const cell = this.#cellAt(plaats);
        const available = cell.sum.value;
        const part = Math.max(0, weight * available / this.#fieldOf.capacity);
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
    this.#openBooks(state.naam, this.#bindingTotal(state) + taken);
    return { taken, bound };
  }

  // What an ending with no Lid to take it leaves goes into the Medium where
  // it ended.
  #giveBack(state, warmte) {
    for (const { plaats, weight } of this.#places(state)) this.#cellAt(plaats).sum.add(warmte * weight);
  }

  // At a crossing, each inside it moves and the Medium where it stands trade
  // a share g of what stands between what the inside holds and what it
  // would hold at their one temperature, before its parts are booked: a
  // Relatie of Leden at each of them, by the weights its Eigen is read by.
  #trade(state, runtime) {
    if (!this.#fieldOf || state.state !== "live") return;
    const { g, capacity } = this.#fieldOf;
    const holds = this.#insideOf(state.naam);
    let moved = 0;
    for (const { plaats, weight } of this.#places(state)) {
      if (weight === 0) continue;
      const cell = this.#cellAt(plaats);
      const inside = holds * weight;
      const settled = (inside + cell.sum.value) * weight / (weight + capacity);
      const moves = g * (settled - inside);
      cell.sum.add(-moves);
      moved += moves;
    }
    if (moved === 0) return;
    this.#inside.get(state.naam).add(moved);
    this.#bindingBase.get(state.naam).add(moved);
    this.#moved.add(state.naam);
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

  #restore(state, spectrum, kept) {
    this.#reweigh(state);
    spectrum.trouw = kept.trouw;
    spectrum.leeg = kept.leeg;
    spectrum.joined = kept.joined;
    Object.assign(spectrum.motion, kept.motion);
    Object.assign(spectrum.zelf, kept.zelf);
  }

  // A Trouw that moves moves the Binding of those that read it, its own and, of
  // a Duo, both its sides', and how every whole weighs those it gives Greep.
  #reweigh(state) {
    this.#greeps.clear();
    this.#weights.clear();
    for (const each of [state, ...state.leden.map((naam) => this.#state.get(naam))]) {
      this.#bent.add(each);
      this.#reread.add(each);
    }
  }

  #setTrouw(state, spectrum, value) {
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
    this.#reweigh(state);
    spectrum.trouw = value;
    spectrum.leeg =
      spectrum.born.leeg -
      (this.#octaaf.waarden.S0 / this.#octaaf.waarden.Y0) *
      (spectrum.trouw - spectrum.born.trouw);
    // The Zelf keeps its side of its Drempel as the Trouw moves.
    spectrum.zelf.x0 = old !== 0
      ? 0.5 * value +
      (eigenValueAt(spectrum.zelf, this.#now) - 0.5 * old) *
      Math.abs(value) / Math.abs(old)
      : 0.5 * value;
    spectrum.zelf.t0 = this.#now;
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

  // A Relatie that has ended and been let go holds no Warmte.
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
    if (state.leden.length !== 2) return [spectrum.motion.n, spectrum.zelf.n];
    return state.leden.map(
      (name) => this.#state.get(name).spectra[spectrum.naam].motion.n
    );
  }

  // Formal Structure §VI: ε(n) = Σᵢ y_ii·nᵢ·n_ii + Σᵢ<ⱼ y_ij·nᵢ·nⱼ, each
  // Trouw once, where it is held: a Duo's as the bond of its two sides, any
  // other's as its Zelf's.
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

  // What a Relatie's books must come to: what it held as it formed, and all
  // that has gone into it or out of it since, its digits kept however long it
  // stands.
  #openBooks(naam, value) {
    const sum = new CompensatedSum();
    sum.add(value);
    this.#bindingBase.set(naam, sum);
  }

  #booksOf(naam) {
    return this.#bindingBase.get(naam).value;
  }

  // Each Relatie's books close at every Vonk, ε + T_◌ the same there before
  // and after it, and so do the Veld's.
  #assertTelraam(names = null) {
    const states = names
      ? [...names].map((name) => this.#state.get(name)).filter(Boolean)
      : [...this.#state.values()];
    for (const state of states) {
      if (state.state !== "live") continue;
      const base = this.#booksOf(state.naam);
      const closure = this.#bindingTotal(state) + this.#insideOf(state.naam) + state.bore - base;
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

  // Formal Structure §II, Tijd: tᵢ = t̄ᵢ · exp( εᵢ / T_t ), t̄ᵢ read from what
  // it stands across in that gives it Greep: its Zelf at t⁰ᵢ, by its Trouw
  // with itself wherever its pole stands, and each Relatie it is a Lid of at
  // that one's own Tijd, by the Trouw that one holds on every Spectrum this
  // Lid stands across on.
  #readTijd(state) {
    const { t0 } = state.waarden;
    let weight = this.#greepZelf(state);
    let sum = weight * t0;
    for (const naam of state.lidVan) {
      const whole = this.#state.get(naam);
      for (const name of this.#octaaf.spectra) {
        const hold = positivePart(whole.spectra[name].trouw) * state.spectra[name].motion.n;
        weight += hold;
        sum += hold * whole.tijd;
      }
    }
    state.tijd = tijd({
      inherited: weight > 0 ? sum / weight : t0,
      positiveTrouw: this.#positiveHeld(state),
      energyPerEfold: this.#octaaf.waarden.Tt
    });
    if (!(state.tijd > 0) || !Number.isFinite(state.tijd)) {
      throw new InvariantViolationError(
        `${state.naam} produced an invalid Tijd: ${String(state.tijd)}.`
      );
    }
  }

  // A Tijd steps at a Vonk on one of the Relaties its holder stands in: what a
  // Vonk of one moved is read by itself, its Partners and its own Leden, and
  // those nested deeper keep theirs until a Vonk of their own.
  #pacedBy(state) {
    this.#paced.add(state);
    for (const naam of state.leden) this.#paced.add(this.#state.get(naam));
    for (const duo of this.#duos(state)) this.#paced.add(this.#partner(duo, state.naam));
  }

  // Each reads its Tijd anew, the outermost first, since a Relatie passes its
  // own on to its Leden.
  #readTijden(runtime) {
    if (this.#paced.size === 0) return;
    for (const state of this.#outward(this.#paced).reverse()) {
      if (state.state !== "live") continue;
      const before = state.tijd;
      this.#readTijd(state);
      if (state.tijd === before) continue;
      this.#bent.add(state);
      this.#repace(state, before, runtime);
      runtime.emit("change", {
        relatie: state.naam,
        what: { quantity: "Tijd", before, after: state.tijd }
      });
    }
    this.#paced.clear();
  }

  // εᵢ = nᵢ · ( y⁺_ii·n_ii + Σⱼ y⁺_ij·nⱼ ), each Trouw only once joined. A
  // Duo's one Trouw quickens its two sides, so read as one it holds only what
  // it holds outside it.
  #positiveHeld(state) {
    let value = 0;
    const duos = this.#duos(state);
    for (const name of this.#octaaf.spectra) {
      const spectrum = state.spectra[name];
      value += energyHeld({
        eigen: spectrum.motion.n,
        trouwZelf: spectrum.joined && state.leden.length !== 2 ? spectrum.trouw : 0,
        poleZelf: spectrum.zelf.n,
        partners: duos.map((duo) => ({
          trouw: duo.spectra[name].joined ? duo.spectra[name].trouw : 0,
          poleOther: this.#partner(duo, state.naam).spectra[name].motion.n
        }))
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

  // Its Binding reads its Duos alone: a larger Relatie it belongs to holds it
  // through its own Trouw, and is no term of it.
  #sidesOf(state, spectrum) {
    return this.#duos(state).map((pair) => {
      const otherSpectrum = this.#partner(pair, state.naam).spectra[spectrum.naam];
      return {
        trouw: pair.spectra[spectrum.naam].trouw,
        poleRead: pole(this.#side(pair, state.naam).spectra[spectrum.naam].echo, otherSpectrum.motion.th),
        poleStanding: otherSpectrum.motion.n
      };
    });
  }

  // Where it is not across, its Marge is how far everything that holds it
  // could still carry it across, Sᵢ + y⁺_ii + Σⱼ y⁺_ij − θᵢ (§II, Wijk).
  #holdAll(state, spectrum) {
    let held = spectrum.leeg + positivePart(spectrum.trouw);
    for (const pair of this.#duos(state)) held += positivePart(pair.spectra[spectrum.naam].trouw);
    return held;
  }

  // Formal Structure §II, Greep: the positive Trouw of every Relatie it stands
  // in, whatever its poles, each counted once.
  #greepZelf(state) {
    return Object.values(state.spectra).reduce((sum, spectrum) => sum + positivePart(spectrum.trouw), 0);
  }

  #greep(state) {
    let greep = this.#greeps.get(state);
    if (greep === undefined) {
      greep = state.lidVan.reduce((sum, name) => sum + this.#greepZelf(this.#state.get(name)), this.#greepZelf(state));
      this.#greeps.set(state, greep);
    }
    return greep;
  }

  // Formal Structure §II, Diepte: zᵢ = Σⱼ z⁺_ij + g_R · Σ_R z⁺_R, over its
  // Partners, the Relaties it belongs to, the Vreemdelingen its form keeps and
  // its Rouwen. A Relatie of Leden keeps it in its Leden, read together as its
  // Eigen is, beside the Rouw its own Zelf bound.
  #depth(state, spectra = this.#octaaf.spectra) {
    const deep = (kept) => spectra.reduce((sum, name) => sum + positivePart(kept.spectra[name].z), 0);
    const own = state.waarden.gR * state.rouw.reduce((sum, kept) => sum + deep(kept), 0);
    if (state.leden.length > 0) {
      const shares = this.#shares(state);
      return state.leden.reduce((sum, naam, k) => sum + shares[k] * this.#depth(this.#state.get(naam), spectra), own);
    }
    return this.#fading(state).reduce((sum, kept) => sum + deep(kept), own);
  }

  // Its Diepte as each way of a look reads it: each Solo at its own
  // Vertraging, by the weight it held in the whole then and by how much reached
  // the reader. A whole's own Rouw belongs to those same arriving ways.
  #depthArriving(state, ways, moment) {
    const received = new Map();
    let whole = 0;
    let depth = 0;
    for (const { at, share, fall, delay } of ways) {
      const left = moment - delay + this.#hair;
      const entry = heldAt(state.spectra[this.#octaaf.spectra[0]].history, left);
      const own = entry.terms ? entry.terms[at].weight : 1;
      const weight = share * fall * own;
      const naam = state.solos[at];
      whole += weight;
      depth += weight * heldAt(this.#state.get(naam).depths, left).z;
      received.set(naam, (received.get(naam) ?? 0) + weight);
    }
    if (!(whole > 0)) return 0;
    const bound = (relation) => {
      if (relation.leden.length === 0) return 0;
      const weight = relation.solos.reduce((sum, naam) =>
        sum + (received.get(naam) ?? 0), 0) / whole;
      const own = relation.rouw.reduce((sum, kept) =>
        sum + Object.values(kept.spectra).reduce((z, each) =>
          z + positivePart(each.z), 0), 0);
      return relation.leden.reduce((sum, naam) =>
        sum + bound(this.#state.get(naam)), weight * relation.waarden.gR * own);
    };
    return depth / whole + bound(state);
  }

  // A Solo's Diepte as others will read it, a Vertraging late.
  #deepen(state) {
    if (state.leden.length > 0) return;
    const z = this.#depth(state);
    if (z === newest(state.depths).z) return;
    state.depths.push({ t0: this.#now, z });
    this.#trim(state.depths);
  }

  // Formal Structure §II, Wijk: ‖υ‖, the Vervorming in the Binding a Relatie
  // reads: each Echo's, its Zelf's among them, as far as a misread of it moves
  // that Binding, by its Trouw, gathered by their squares.
  #sigmaOf(state, spectrum) {
    return Math.hypot(spectrum.trouw * state.waarden.ups, ...this.#duos(state).map((pair) =>
      pair.spectra[spectrum.naam].trouw * this.#distortion(state, this.#partner(pair, state.naam), pair)));
  }

  // The Medium's share of the Vervorming grows with how warm it stands, with
  // how far it carries what is read, and with the age of the Relatie that is
  // read by it: along each way a reading takes, weighed as that way is in it,
  // and gathered by their squares. The Waarneming's share is its reader's own,
  // once.
  #distortion(reader, other, relation, ways = this.#ways(reader, other)) {
    const { kMed, ageMed } = this.#octaaf.waarden;
    const { reach, speed } = this.#octaaf.medium;
    const { terms } = newest(other.spectra[this.#octaaf.spectra[0]].history);
    let square = 0;
    let whole = 0;
    for (const { at, share, fall, delay } of ways) {
      const weight = share * fall * (terms ? terms[at].weight : 1);
      square += weight * weight * delay * speed / reach;
      whole += weight;
    }
    const medium = kMed * this.#temperatureAt(reader) * Math.sqrt(square) / whole *
      (1 + (relation ? this.#now - relation.born : 0) / ageMed);
    return Math.hypot(reader.waarden.ups, medium);
  }

  #distance(a, b) {
    const [from, to] = [this.#plaatsOf(a), this.#plaatsOf(b)];
    return Math.sqrt(this.#octaaf.medium.axes.reduce((sum, axis) => sum + (from[axis] - to[axis]) ** 2, 0));
  }

  // The Vertraging is how long the Medium takes to carry a signal between
  // two: what is a Relatie's own reaches its reader from the nearest of its
  // Leden.
  #delay(reader, other) {
    return this.#between(reader, other).delay;
  }

  // Where a Relatie stands, and how much of it there: a Solo at its Plaats, a
  // Relatie of Leden at each of its Solos, by the weights its Eigen is read by.
  #places(state) {
    if (state.leden.length === 0) return [{ plaats: this.#plaatsOf(state), weight: 1 }];
    return newest(state.spectra[this.#octaaf.spectra[0]].history).terms.map(({ naam, weight }) => ({
      plaats: this.#plaatsOf(this.#state.get(naam)),
      weight
    }));
  }

  // Who stands in what, and what that weighs, is read anew.
  #regroup() {
    for (const kept of [this.#aboves, this.#sides, this.#greeps, this.#weights]) kept.clear();
  }

  // The Duos it is a side of.
  #duos(state) {
    let duos = this.#sides.get(state);
    if (!duos) {
      duos = state.lidVan.map((naam) => this.#state.get(naam)).filter((relation) => relation.leden.length === 2);
      this.#sides.set(state, duos);
    }
    return duos;
  }

  #pair(a, b) {
    return this.#duos(a).find((duo) => duo.leden.includes(b.naam)) ?? null;
  }

  #partner(pair, member) {
    return this.#state.get(pair.leden[0] === member ? pair.leden[1] : pair.leden[0]);
  }

  #side(pair, member) {
    const side = pair.sides[member];
    if (!side) throw new InvariantViolationError(`${pair.naam} has no side for ${member}.`);
    return side;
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
