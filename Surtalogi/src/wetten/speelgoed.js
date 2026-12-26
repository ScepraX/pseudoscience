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
  passingMoment,
  pole,
  positivePart,
  quantaIn,
  QUANTUM_HAIR,
  sideAt,
  tijd,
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

export class SpeelgoedWet extends Wet {
  static id = "surtalogi.speelgoed";
  static capabilities = Object.freeze({
    spectra: "multiple, each with its own Zin, Echoes, Gewenning and Diepte",
    topology: "seeded Solo/Duo graph",
    looks: "a Solo looks only where Stilte stands open: at one from whom something new has reached it since it last read it; a Duo looks at itself alone",
    warmte: "kept inside each binding; a declared Medium field or outside supply is traded at crossings",
    courses: "a Solo's Plaats held as its course where its Medium carries courses, until a Schrift writes another; this Wet bends none",
    forming: "a Duo forms where two Zins answer, its Trouw at y⁰, where the Octaaf declares vorming; otherwise the Veld halts with a refusal",
    einde: "a Relatie ends at a Vonk of its own that leaves it unable to hold; every Relatie it ends leaves its Rouw",
    scheiding: "a Duo parts where each lets go of its last aim at the other while it still reads an aim of the other's, at the later of the two or once what the parting lacks can be given",
    lack: "a parting takes what it lacks from the bonds its Leden hold outside it, and waits, bound, where they cannot give it",
    start: "a Winst past the Vol pole bears a newborn for each θ_new of its excess, bound to each parent by its share and carried by the one that binds it most; no Relatie of a Duo's Leden and their newborn is formed",
    turning: "where no Solo lives, the Veld turns: it records what Stilte carries, its Zelf-Rouw, for a next Veld to open with as its first Solos' Trouw",
    rouw: "kept by each Partner and never fading; it moves only at the looks that read something alike with it, and past the last signals by its keeper's Vervorming alone; what reads alike is one; it leans its keeper's Zelf",
    zelfRouw: "an ended holder's Zelf-Rouw rests in the Medium's Warmte, one of each sign, and a forming binds of it by the share of that Warmte it takes in",
    nesting: "unsupported by this Wet: others meet a Duo's two Leden one by one, and a Duo aims at none",
    kringen: "unsupported by this Wet: no Medium lays one",
    axes: "read only as where each stands: no aim, Echo or Gewenning of a Plaats is kept",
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
  #plans = 0;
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
  // Where each Solo stands, by stretches of the Medium's reach, the farthest
  // any Waarneming reaches, and for each Solo those that hear of it.
  #index = new Map();
  #widest = 0;
  #heard = new Map();
  // What an event moved: the Solos others may hear of, and those whose next
  // look is planned again.
  #stirred = new Set();
  #waking = new Set();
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

  // One value on each Spectrum.
  #each(read) {
    const out = Object.create(null);
    for (const naam of this.#octaaf.spectra) out[naam] = read(naam);
    return out;
  }

  // What a Relatie holds as it stands, however it came to be.
  #stand({ naam, kind, octaaf, leden, waarden, plaats = null, koers = null, massa = null, comes = null }) {
    const now = this.#now;
    const state = {
      naam,
      kind,
      octaaf,
      leden: [...leden],
      lidVan: [],
      waarden: copy(waarden),
      spectra: Object.create(null),
      state: "live",
      born: now,
      endedAt: null,
      tijd: waarden.t0,
      bore: 0,
      rouw: [],
      lastZelfLook: now,
      nextZelfLook: null,
      zelfLookVersion: 0
    };
    if (leden.length > 0) {
      // Each side's own of the other, and who has let go of whom.
      return Object.assign(state, { sides: Object.create(null), loose: Object.create(null) });
    }
    return Object.assign(state, {
      // Where it stands and, on a Medium that carries courses, how it moves
      // from there since; and when it came to stand there, where the Veld saw
      // it come.
      plaats: { ...plaats },
      koers: koers ? { ...koers } : null,
      since: now,
      comes,
      massa,
      carried: null,
      carriedDuo: null,
      // What it last read of each one in its reach or bound to it, when Stilte
      // opens towards each, and what each is owed of its looks.
      read: Object.create(null),
      opens: Object.create(null),
      owed: Object.create(null),
      // Its readings of Vreemdelingen, one for each Kleur it reads them in.
      kept: Object.create(null),
      depths: [{ t0: now, z: 0 }],
      due: now,
      nextLook: null,
      lookVersion: 0
    });
  }

  #spectrum({
    naam, eigen, drempel, leeg, trouw, joined = false, zelfEigen, zelfEcho = eigen,
    pole: n = pole(eigen, drempel), zelfPole = pole(zelfEigen, 0.5 * trouw)
  }) {
    const motion = { ...eigenMotion(eigen, drempel, n), t0: this.#now };
    return {
      naam,
      motion,
      history: [{ ...motion }],
      zelf: { ...eigenMotion(zelfEigen, 0.5 * trouw, zelfPole), t0: this.#now },
      zelfEcho,
      leeg,
      trouw,
      joined,
      born: { leeg, trouw },
      eta: 0,
      wijk: 0,
      wearWait: null,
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
    for (const relatie of relaties) {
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
        state.sides[lid] = { lastLook: moment, spectra: this.#each((naam) => ({ ...relatie.spectra[naam].zijden[lid] })) };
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
    for (const state of this.#solos()) this.#enter(state);
    if (!Number.isFinite(this.#maximumDelay)) {
      throw new OpeningRefusedError(
        `${this.#octaaf.naam}: the Medium cannot represent the Vertraging between its opening Plaatsen.`,
        { code: "INVALID_MEDIUM" }
      );
    }
    for (const state of this.#state.values()) {
      if (state.leden.length === 2) {
        const [a, b] = state.leden.map((lid) => this.#state.get(lid));
        this.#acquaint(a, b);
        this.#acquaint(b, a);
        this.#readLeden(state);
      } else {
        state.depths = [{ t0: moment, z: this.#depth(state) }];
        this.#readTijd(state);
        state.due = moment + this.#step(state);
      }
    }
    for (const state of this.#state.values()) {
      this.#anchorAll(state, runtime);
      this.#planZelfLook(state, runtime);
      this.#bindingBase.set(state.naam, this.#bindingTotal(state) + this.#insideOf(state.naam));
    }
    this.#settle(runtime);
    this.#base = this.#energy() + this.#warmteTotal() + this.#mediumTotal();
    runtime.emit("change", {
      what: { quantity: "Telraam.base", before: null, after: this.#base }
    });
  }

  handle(event, runtime) {
    this.#now = runtime.moment;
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
    const before = eigenValueAt(spectrum.motion, this.#now);
    spectrum.motion.x0 = before + event.carries;
    spectrum.motion.t0 = this.#now;
    spectrum.motion.version += 1;
    this.#rememberMotion(state, spectrum);
    this.#change(runtime, state, spectrum, "Eigen", before, before + event.carries);
    this.#planCrossing(state, spectrum, runtime);
    // A Schrift moves the Eigen of its Relatie, so every Relatie whose Eigen
    // is read from it moves with it.
    for (const naam of state.lidVan) {
      const duo = this.#state.get(naam);
      this.#anchor(duo, duo.spectra[spectrum.naam], runtime);
    }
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
    const duo = state.leden.length === 2;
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
        ...(duo ? {
          sides: Object.fromEntries(state.leden.map((lid) => [lid, { ...state.sides[lid].spectra[spectrum.naam] }]))
        } : {}),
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
      plaats: duo ? null : this.#plaatsOf(state),
      tijd: state.tijd,
      trek: this.#trek(state),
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
      !saved.bindingBase ||
      !saved.state.every((state) => state.leden.length > 0 ? state.sides : state.read && state.kept)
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
    const spread = (kept) => Object.assign(kept, { spectra: dictionary(kept.spectra) });
    for (const state of this.#state.values()) {
      spread(state);
      for (const rouw of state.rouw) spread(rouw);
      if (state.leden.length === 2) {
        state.sides = dictionary(state.sides);
        for (const side of Object.values(state.sides)) spread(side);
        state.loose = dictionary(state.loose);
        if (state.state === "live") this.#pairByMembers.set([...state.leden].sort().join("\0"), state.naam);
        continue;
      }
      for (const field of ["read", "opens", "owed", "kept"]) state[field] = dictionary(state[field]);
      for (const kept of Object.values(state.kept)) spread(kept);
      for (const read of Object.values(state.read)) {
        for (const field of ["shown", "pull", "echo"]) if (read[field]) read[field] = dictionary(read[field]);
      }
    }
    for (const state of this.#solos()) this.#enter(state);
    this.#hungry = new Set([...this.#state.values()]
      .filter((state) => state.state === "live" && this.#waitsOnWarmte(state)).map((state) => state.naam));
    this.#wearWaiting = new Set([...this.#state.values()]
      .filter((state) => state.state === "live" && Object.values(state.spectra).some((spectrum) => spectrum.wearWait))
      .map((state) => state.naam));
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

  #within(reader, other) {
    return this.#reach(reader, other) > reader.waarden.thetaPi;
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

  // One comes to stand where it stands: who hears of whom is read, both ways.
  // Where no Waarneming reaches another, no one hears of any.
  #enter(state) {
    this.#heard.set(state.naam, new Set());
    this.#widest = Math.max(this.#widest, this.#span(state));
    if (this.#widest === 0) return;
    for (const other of this.#solos()) {
      if (other !== state) this.#maximumDelay = Math.max(this.#maximumDelay, this.#delay(state, other));
    }
    if (!state.koers) {
      const key = this.#stretchOf(state.plaats);
      if (!this.#index.has(key)) this.#index.set(key, new Set());
      this.#index.get(key).add(state);
    } else if (Number.isFinite(this.#widest)) {
      this.#maximumDelay = Math.max(this.#maximumDelay, this.#widest / this.#octaaf.medium.speed);
    }
    const hears = (reader, other) => {
      if (this.#span(reader) > 0 && (reader.koers || this.#within(reader, other))) {
        this.#heard.get(other.naam)?.add(reader);
      }
    };
    for (const other of this.#around(state)) {
      hears(state, other);
      hears(other, state);
    }
  }

  // It stands there no more, and reads no one from there.
  #leave(state) {
    if (!state.koers) this.#index.get(this.#stretchOf(state.plaats))?.delete(state);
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
      refuse(`${state.naam}: no koers reaches the Medium's pace.`, "INVALID_KOERS");
    }
    const before = { plaats: this.#plaatsOf(state), koers: state.koers };
    if (this.#widest > 0) this.#leave(state);
    state.plaats = next.plaats ?? before.plaats;
    state.koers = next.koers ?? before.koers;
    state.since = this.#now;
    if (next.plaats) state.comes = this.#now;
    for (const [quantity, part] of [["Plaats", "plaats"], ["koers", "koers"]]) {
      if (next[part]) runtime.emit("change", { relatie: state.naam, what: { quantity, before: before[part], after: next[part] } });
    }
    if (this.#widest === 0) return;
    this.#enter(state);
    // What is still on its way to it now comes to where it stands, an ending
    // among it.
    for (const other of this.#state.values()) {
      if (other === state || other.leden.length > 0) continue;
      this.#hear(state, other, Boolean(next.plaats));
      if (other.state !== "live") continue;
      this.#hear(other, state, Boolean(next.plaats));
      this.#waking.add(other);
    }
    this.#waking.add(state);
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
  // step to its next look is read at the new pace.
  #repace(state, previousTijd, runtime) {
    const moved = (next) => this.#now + (next - this.#now) * previousTijd / state.tijd;
    if (state.nextZelfLook > this.#now) this.#planZelfLook(state, runtime, moved(state.nextZelfLook));
    if (state.due > this.#now) state.due = moved(state.due);
    this.#waking.add(state);
  }

  // After every event: those who may hear of what it moved read when Stilte
  // opens to them, and each look that moved with it is planned again.
  #settle(runtime) {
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

  #anchorAll(state, runtime) {
    for (const spectrum of Object.values(state.spectra)) this.#anchor(state, spectrum, runtime);
  }

  #anchor(state, spectrum, runtime) {
    const { motion, zelf } = spectrum;
    const T = this.#octaaf.medium.tauM * state.tijd;
    const x0 = this.#relatieEigenValue(state, spectrum, this.#now);
    const binding = this.#bindingRead(state, spectrum);
    Object.assign(motion, {
      x0,
      t0: this.#now,
      target: state.leden.length === 2 ? this.#relatieEigenTarget(state, spectrum) : binding,
      T,
      version: motion.version + 1
    });
    motion.wait = this.#remainingWait(motion, binding);
    this.#rememberMotion(state, spectrum);

    Object.assign(zelf, {
      x0: eigenValueAt(zelf, this.#now),
      t0: this.#now,
      th: 0.5 * spectrum.trouw,
      target: this.#zelfBinding(spectrum),
      T,
      version: zelf.version + 1
    });
    zelf.wait = this.#remainingWait(zelf, zelf.target);
    if (motion.wait === "hunger" || zelf.wait === "hunger") this.#hungry.add(state.naam);
    this.#planCrossing(state, spectrum, runtime);
    this.#planCrossing(state, spectrum, runtime, "zelf");
  }

  // A Solo's motion as others will read it, a Vertraging late.
  #rememberMotion(state, spectrum) {
    if (state.leden.length === 2) return;
    spectrum.history.push({ ...spectrum.motion });
    this.#trim(spectrum.history);
    this.#stirred.add(state);
  }

  // A past is kept only as far back as a signal can still be on its way: one
  // entry as old as the greatest Vertraging, and all since.
  #trim(past) {
    const oldest = this.#now - this.#maximumDelay;
    let gone = 0;
    while (gone + 1 < past.length && past[gone + 1].t0 <= oldest) gone += 1;
    if (gone > 0) past.splice(0, gone);
  }

  #planCrossing(state, spectrum, runtime, which = "motion") {
    const motion = which === "zelf" ? spectrum.zelf : spectrum.motion;
    const planned = which === "motion" && state.leden.length === 2
      ? motion.wait === null && weightedCrossingMoment(
          this.#weightedLeden(state, spectrum),
          motion.th,
          motion.n,
          this.#now
        )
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
      payload: { met: planned.met }
    }, runtime);
  }

  // --- Stilte, and the looks that cross it ------------------------------------

  // The moment what reaches a reader now left the one it reads, its digits
  // kept, so that what turned as it left has turned as it arrives.
  #left(reader, other) {
    return this.#now - this.#delay(reader, other) + this.#hair;
  }

  // Formal Structure §IV, What is new of one: what a reader reads another by,
  // as that one stood at a moment. On each Spectrum: the side of the reader's
  // own Drempel it stood on, its own pole, and whether it aimed at the reader.
  #shown(reader, other, moment) {
    return this.#each((naam) => {
      const { history, aimHistory } = other.spectra[naam];
      const motion = heldAt(history, moment);
      const side = sideAt(motion, moment, reader.spectra[naam].motion.th);
      return `${side}${motion.n}${heldAt(aimHistory, moment).naam === reader.naam ? 1 : 0}`;
    });
  }

  // The first moment something new of another reaches a reader: where what
  // reaches it first differs from what it last read, found on that one's
  // motions and aims as they are written, a Vertraging late; or none.
  #turns(reader, other, shown) {
    const from = this.#left(reader, other);
    let first = Infinity;
    for (const naam of this.#octaaf.spectra) {
      const { history, aimHistory } = other.spectra[naam];
      const level = reader.spectra[naam].motion.th;
      const [side, n, aims] = shown[naam];
      for (let k = indexAt(history, from); k < history.length; k += 1) {
        const motion = history[k];
        const start = Math.max(from, motion.t0);
        if (start >= first) break;
        if (motion.n !== +n || sideAt(motion, start, level) !== +side) {
          first = start;
          break;
        }
        const passing = (motion.target > level ? 1 : 0) === +side ? null : passingMoment(motion, level, start);
        if (passing !== null && passing < (history[k + 1]?.t0 ?? Infinity)) {
          first = Math.min(first, passing);
          break;
        }
      }
      const turned = aimHistory.slice(indexAt(aimHistory, from)).find((entry) => (entry.naam === reader.naam) !== (aims === "1"));
      if (turned) first = Math.min(first, Math.max(from, turned.t0));
    }
    return first + this.#delay(reader, other);
  }

  // Where courses move them: the next moment one passes the edge of the
  // reader's reach, as that reaches it.
  #passes(reader, other) {
    const span = this.#span(reader);
    if (!reader.koers || !Number.isFinite(span)) return Infinity;
    const [a, b] = [this.#plaatsOf(reader), this.#plaatsOf(other)];
    let [square, half, rest] = [0, 0, -span * span];
    for (const axis of this.#octaaf.medium.axes) {
      const [apart, moves] = [b[axis] - a[axis], other.koers[axis] - reader.koers[axis]];
      square += moves * moves;
      half += apart * moves;
      rest += apart * apart;
    }
    const root = half * half - square * rest;
    if (!(square > 0) || root < 0) return Infinity;
    const q = -(half + (half < 0 ? -1 : 1) * Math.sqrt(root));
    const next = Math.min(...[q / square, rest / q].filter((after) => after > 0));
    return this.#now + next + span / this.#octaaf.medium.speed;
  }

  // When Stilte opens from a reader towards another: it stands open from the
  // moment something new has reached it until a look reads it. What is new is
  // read again as either moves, until it has left: from then it is on its way,
  // and only one that is itself set down elsewhere meets it at another moment.
  #hear(reader, other, elsewhere = false) {
    const planned = reader.opens[other.naam];
    if (planned <= this.#now || (!elsewhere && planned - this.#delay(reader, other) <= this.#now)) return;
    const read = reader.read[other.naam];
    const within = other.state === "live" && this.#within(reader, other);
    let opens = this.#passes(reader, other);
    if (within !== Boolean(read?.within)) {
      // It came within reach, or left it, or ended: from one written away,
      // the last of what it sent comes from where its reader read it.
      const since = other.endedAt ?? other.comes;
      const left = !within && other.endedAt === null;
      const way = left ? -Math.log(read.reach) * this.#octaaf.medium.reach / this.#octaaf.medium.speed : this.#delay(reader, other);
      opens = since === null ? this.#now : Math.max(this.#now, since + way);
    } else if (within) {
      opens = Math.min(opens, this.#turns(reader, other, read.shown));
    }
    if (opens === Infinity) delete reader.opens[other.naam];
    else reader.opens[other.naam] = opens;
  }

  // A Partner is held by the Relatie, read or not: until a look reads it, its
  // reader knows it by that Relatie's own side alone.
  #acquaint(reader, other) {
    reader.read[other.naam] ??= { within: false, reach: this.#reach(reader, other), aims: false, kleur: null };
  }

  // A Vreemdeling out of reach is held apart no longer: what its reader's
  // form keeps of it stays, by its Kleur.
  #letPass(reader, naam) {
    for (const held of [reader.read, reader.opens, reader.owed]) delete held[naam];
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
    if (met && other.state === "live" && other.opens[state.naam] <= this.#now && this.#within(other, state)) {
      this.#take(other, state, this.#view(other), runtime);
      this.#increment("answered look");
      this.#waking.add(other);
    }
    // Formal Structure §II: every Gewenning i holds fades at every look it
    // takes, one rule at one event, recorded once.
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
    this.#reopen(state);
    this.#reopen(other);
    return other.naam;
  }

  // Formal Structure §IV, Waarneming: each one towards whom Stilte stands open
  // draws χᵢⱼ / Σₖ χᵢₖ of a look, χᵢⱼ = Σ_C Dᵢ,C·π̂ᵢⱼ·ζᵢⱼ·wᵢ,C, and none draws
  // any beside them.
  #view(reader) {
    const held = this.#held(reader);
    const greep = this.#greep(reader);
    const greepZelf = this.#greepZelf(reader);
    const shares = [];
    let total = 0;
    for (const naam in reader.opens) {
      if (reader.opens[naam] > this.#now) continue;
      const other = this.#state.get(naam);
      const used = this.#used(reader, other, held);
      const reach = this.#reachRead(reader, other);
      let value = 0;
      for (const name of this.#octaaf.spectra) {
        const { aim } = reader.spectra[name];
        value += lookClaim({
          trek: reader.waarden.D,
          reach,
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
    return { held, shares, total };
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
  #take(reader, other, { held, shares, total }, runtime) {
    const { naam } = other;
    const pair = this.#pair(reader, other);
    const left = this.#left(reader, other);
    delete reader.opens[naam];
    if (!this.#within(reader, other) || (other.endedAt ?? Infinity) <= left) {
      // Beyond reach, or ended, too little of it arrives for a Vermenigvuldiging
      // to form: the look takes nothing of it in.
      if (pair) reader.read[naam].within = false;
      else this.#letPass(reader, naam);
      if (other.state === "live") this.#hear(reader, other);
      return false;
    }
    const read = this.#takeDown(reader, other, pair, held);
    // An Echo closes at the pace of all the looks that serve it: the share of
    // its reader's own looks that go to this one and to those it knows alike.
    const alike = shares.reduce((sum, share) =>
      share.other === other || share.kleur === read.kleur ? sum + share.value : sum, 0);
    const pace = total > 0 ? reader.waarden.lam0 * reader.tijd * alike / total : 0;
    this.#serve(reader, other, pair, pace, runtime);
    this.#hear(reader, other);
    this.#deepen(reader);
    // A letting go stands no longer once the other has read it and has none
    // of its own (§XII, Scheiding).
    if (pair && !read.aims && pair.loose[naam] <= left && pair.loose[reader.naam] === undefined) {
      delete pair.loose[naam];
    }
    return true;
  }

  // What a reader holds of another from a look on: its Eigen as it left that
  // one a Vertraging before, coloured by how the two Diepten differ and
  // carrying the Vervorming of this look, in the Kleur it reads that in; what
  // that one showed; and its own pull at that one, on each side of θ_A, as
  // this look finds it.
  #takeDown(reader, other, pair, held) {
    const left = this.#left(reader, other);
    const pull = this.#pull(reader, other, held);
    const colour = this.#octaaf.waarden.beta * (this.#depth(reader) - heldAt(other.depths, left).z);
    const distortion = this.#distortion(reader, other, pair);
    const echo = this.#each((name) =>
      this.#pastEigen(other, name, left) + colour + distortion * this.#noise.normal());
    const shown = this.#shown(reader, other, left);
    reader.read[other.naam] = {
      at: this.#now,
      within: true,
      reach: this.#reach(reader, other),
      aims: Object.values(shown).some((each) => each[2] === "1"),
      kleur: this.#kleurOf(reader, (name) => echo[name]),
      shown,
      pull: this.#each((name) => pull[name] > reader.waarden.thetaA),
      echo
    };
    return reader.read[other.naam];
  }

  // Formal Structure §II, One it knows: a look serves the Relatie it is
  // layered on and everything else its form knows that one by, each Echo there
  // closing and its Gewenning and Diepte growing in the sign of the Relatie it
  // is kept in. Where it serves nothing, its reader keeps the reading in its
  // own form. A Rouw takes in nothing: it looks at the present through it.
  #serve(reader, other, pair, pace, runtime) {
    const { gZ, gz, alpha: width } = this.#octaaf.waarden;
    const { kleur, reach, echo } = reader.read[other.naam];
    const served = [];
    for (const naam of reader.lidVan) {
      const duo = this.#state.get(naam);
      const side = this.#side(duo, reader.naam);
      if (duo === pair || this.#kleur(reader, side) === kleur) served.push([side, duo]);
    }
    if (served.length === 0) {
      reader.kept[kleur] ??= { unread: true, spectra: this.#each((name) => ({ echo: echo[name], Z: 0, z: 0 })) };
    }
    if (reader.kept[kleur]) served.push([reader.kept[kleur], null]);
    for (const [kept, duo] of served) {
      const of = duo ? this.#partner(duo, reader.naam) : other;
      const alpha = kept.unread ? 1 : echoAlpha({ reach, lookPace: pace, elapsed: this.#now - kept.lastLook });
      for (const name of this.#octaaf.spectra) {
        const each = kept.spectra[name];
        const before = { ...each };
        // How near it finds its Echo of that one; at a first reading, as near
        // as can be, since that Echo begins at what it reads.
        const near = kept.unread ? 1 : Math.exp(-((echo[name] - each.echo) ** 2) / (2 * width ** 2));
        const signTrouw = this.#growsBy(duo?.spectra[name].trouw);
        each.echo = kept.unread ? echo[name] : closeEcho({ echo: each.echo, reading: echo[name], alpha });
        each.Z = growGewenning({ gewenning: before.Z, gain: gZ, signTrouw, reach, near });
        each.z = growDiepte({ diepte: before.z, gain: gz, signTrouw, reach, near, gewenning: before.Z });
        const spectrum = reader.spectra[name];
        this.#change(runtime, reader, spectrum, "Echo", kept.unread ? null : before.echo, each.echo, of.naam);
        this.#change(runtime, reader, spectrum, "Gewenning", before.Z, each.Z, of.naam);
        this.#change(runtime, reader, spectrum, "Diepte", before.z, each.z, of.naam);
        const { th } = of.spectra[name].motion;
        if (duo && pole(before.echo, th) !== pole(each.echo, th)) this.#anchor(reader, spectrum, runtime);
      }
      kept.lastLook = this.#now;
      delete kept.unread;
    }
    for (const rouw of reader.rouw) {
      if (this.#kleur(reader, rouw) === kleur) this.#rouwLook(reader, rouw, reach, pace);
    }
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
  // readings of Vreemdelingen. A Rouw's never does.
  #fading(state) {
    return [
      ...state.lidVan.map((naam) => this.#side(this.#state.get(naam), state.naam)),
      ...Object.values(state.kept)
    ];
  }

  // All its form keeps, a Rouw's among it, read together by Kleur.
  #held(reader) {
    const held = new Map();
    for (const kept of [...this.#fading(reader), ...reader.rouw]) {
      const kleur = this.#kleur(reader, kept);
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
  // everything it knows that one by, as its last look at that one read it.
  #used(reader, other, held) {
    const kleur = reader.read[other.naam]?.kleur ?? null;
    const known = kleur === null ? null : held.get(kleur);
    const pair = this.#pair(reader, other);
    const own = pair ? this.#side(pair, reader.naam) : null;
    const apart = own !== null && this.#kleur(reader, own) !== kleur;
    return this.#each((name) => ({
      Z: (known?.[name].Z ?? 0) + (apart ? Math.abs(own.spectra[name].Z) : 0),
      z: (known?.[name].z ?? 0) + (apart ? Math.abs(own.spectra[name].z) : 0)
    }));
  }

  // How much of one reaches it, as it last read that, or as it would arrive
  // where it has read none.
  #reachRead(reader, other) {
    return reader.read[other.naam]?.reach ?? this.#reach(reader, other);
  }

  // Formal Structure §III, Zin: its pull at one on each Spectrum, Dᵢ·π̂ᵢⱼ·ζᵢⱼ.
  #pull(reader, other, held) {
    const used = this.#used(reader, other, held);
    const reach = this.#reachRead(reader, other);
    return this.#each((name) => zinStrength({
      trek: reader.waarden.D,
      reach,
      gewenning: used[name].Z,
      diepte: used[name].z,
      decay: this.#octaaf.waarden.zeta
    }));
  }

  // Its pull at each one a Zin of it can rest on: its Partners, and every
  // Vreemdeling it has read within its reach.
  #pulls(reader) {
    const held = this.#held(reader);
    return Object.keys(reader.read).map((naam) => {
      const other = this.#state.get(naam);
      return { other, at: this.#pull(reader, other, held) };
    });
  }

  // Where what it is used to of one has carried its own pull at that one
  // across θ_A since it last read it, that turn is new to it too.
  #reopen(reader) {
    if (reader.state !== "live") return;
    this.#waking.add(reader);
    for (const { other, at } of this.#pulls(reader)) {
      const { within, pull } = reader.read[other.naam];
      if (within && this.#octaaf.spectra.some((name) => (at[name] > reader.waarden.thetaA) !== pull[name])) {
        reader.opens[other.naam] = Math.min(this.#now, reader.opens[other.naam] ?? Infinity);
      }
    }
  }

  #aimsAt(state, naam) {
    return Object.values(state.spectra).some((spectrum) => spectrum.aim === naam);
  }

  // Formal Structure §III, Zin: on each Spectrum, the aim goes to the one its
  // pull reaches most past what it is used to there, past θ_A, and turns to
  // another only past η_A; it is lost where that pull falls below θ_A, or
  // where the one it rests on is read no more.
  #readAims(reader, runtime) {
    const { thetaA, etaA } = reader.waarden;
    const pulls = this.#pulls(reader);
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
      if (this.#aimsAt(reader, this.#partner(duo, reader.naam).naam)) delete duo.loose[reader.naam];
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
      !other.read[state.naam]?.aims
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
    this.#moved = new Set();
    this.#trade(state, runtime);
    const solo = state.leden.length === 0;
    const stood = this.#each((naam) => state.spectra[naam].trouw);
    const elapsed = Math.max(1e-12, this.#now - state.lastZelfLook);
    state.lastZelfLook = this.#now;
    this.#increment("zelf look");
    // The self-Echo closes on where the Relatie stands, over the time since
    // its Zelf last looked at itself, its Vervorming leaning towards its Rouw.
    for (const spectrum of Object.values(state.spectra)) {
      const x = this.#relatieEigenValue(state, spectrum, this.#now);
      const reading =
        x + this.#rouwLean(state, spectrum.naam, x) + state.waarden.ups * this.#noise.normal();
      const before = spectrum.zelfEcho;
      spectrum.zelfEcho += -Math.expm1(-elapsed * state.tijd) * (reading - before);
      this.#change(runtime, state, spectrum, "zelfEcho", before, spectrum.zelfEcho);
      this.#anchor(state, spectrum, runtime);
    }
    // Every Diepte it holds fades at the looks its Zelf takes at itself, the
    // more slowly the greater its Greep, each Y₀ of it as much again; a Rouw's
    // never does.
    const held = solo ? this.#fading(state) : [];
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
    if (solo) this.#reopen(state);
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

  // The Binding a Zelf's Eigen travels after: its Trouw, where it reads the
  // Relatie across.
  #zelfBinding(spectrum) {
    return spectrum.trouw * pole(spectrum.zelfEcho, spectrum.motion.th);
  }

  #cross(state, event, runtime) {
    const spectrum = state.spectra[event.spectrum];
    if (!spectrum) return false;
    const which = event.carries;
    const motion = which === "zelf" ? spectrum.zelf : spectrum.motion;
    if (motion.version !== event.version || motion.wait !== null) return false;
    this.#moved = new Set();
    const direction = motion.n === 0 ? 1 : -1;
    const isDuo = state.leden.length === 2;
    const stood = this.#each((naam) => state.spectra[naam].trouw);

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

    const undo = () => {
      this.#restore(spectrum, kept);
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
      if (which === "motion") this.#rememberMotion(state, spectrum);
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
    const binding = () => which === "zelf" ? this.#zelfBinding(spectrum) : this.#bindingRead(state, spectrum);
    const carried = () => direction * (binding() - motion.th) > 0;
    if (!carried()) return waitAt("balans", {});

    // Its pole parts, on the poles and the Trouw as they stood (§VI). One
    // towards Van leaves only what stands joined.
    const moves = (held) => direction > 0 || held.joined ? held.trouw : 0;
    const parts = vonkParts({
      direction,
      eigenTrouw: moves(spectrum),
      eigenZelfPole: which === "zelf" ? spectrum.motion.n : spectrum.zelf.n,
      partners: pairs.map((pair) => ({
        trouw: moves(pair.spectra[spectrum.naam]),
        poleStanding: this.#partner(pair, state.naam).spectra[spectrum.naam].motion.n
      }))
    });
    motion.n += direction;
    this.#setTrouw(state, spectrum, learnTrouw(spectrum.trouw, parts, this.#octaaf.waarden.rho, this.#yq));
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
    // binding can pay it (§VI, The supply).
    const needs = vonk.filter((part) => part.energie > 0);
    if (needs.some((part) => part.energie > this.#insideOf(part.binding))) {
      return waitAt("hunger", { needs });
    }

    motion.wait = null;
    motion.x0 = event.payload.met
      ? motion.th
      : which === "motion"
        ? this.#relatieEigenValue(state, spectrum, this.#now)
        : eigenValueAt(motion, this.#now);
    motion.t0 = this.#now;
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
    this.#change(runtime, state, spectrum, "joined", kept.joined, spectrum.joined);
    pairs.forEach((pair, index) => {
      const pairSpectrum = pair.spectra[spectrum.naam];
      this.#change(runtime, pair, pairSpectrum, "joined", keptPairs[index], pairSpectrum.joined);
    });
    this.#after(state, runtime, stood);
    return { what };
  }

  // Formal Structure §I: after every event, the next crossing is read again
  // for each Eigen whose value, Binding, Drempel or Tijd moved, and for each
  // that waits on Warmte where the Warmte moved, and for no other; a look is
  // planned again only where its pace moved. Only what the event could reach
  // is read again: the Relatie it fell to, the Relaties it is read in or reads,
  // and those whose Warmte or Tijd it moved.
  #after(origin, runtime, stood) {
    const touched = new Set([origin.naam, ...origin.lidVan, ...origin.leden]);
    if (this.#wearWaiting.size > 0) {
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
    const repaced = this.#readTijden(scope, runtime);
    for (const [relation] of repaced) touched.add(relation.naam);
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
      if (relation.state === "live") this.#anchorAll(relation, runtime);
    }
    for (const [relation, previous] of repaced) {
      this.#repace(relation, previous, runtime);
    }
    this.#assertTelraam(new Set([...touched, ...this.#moved].filter((name) => this.#state.get(name)?.state === "live")));
    if (origin.state === "live" && this.#cannotHold(origin)) this.#einde(origin, "einde", runtime, { stood });
    // A parting both have let go to, waiting on what it lacks, is asked again
    // where the bonds that could give it moved.
    for (const name of scope) {
      const relation = this.#state.get(name);
      if (relation?.state === "live" && relation.leden.length === 2 && relation.leden.every((lid) => lid in relation.loose)) {
        this.#einde(relation, "scheiding", runtime, { quiet: true });
      }
    }
    this.#letGo(runtime);
  }

  #waitsOnWarmte(state) {
    return Object.values(state.spectra).some((spectrum) =>
      spectrum.motion.wait === "hunger" || spectrum.zelf.wait === "hunger"
    );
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
        this.#setTrouw(state, spectrum, wait.proposed);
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

  // A wait is a state, never a poll: one on a Binding stands until that
  // Binding or its Drempel has moved, one on Warmte until the Warmte can pay.
  #remainingWait(motion, binding) {
    if (motion.wait === null) return null;
    if (motion.wait === "balans") {
      return motion.waitBinding === binding && motion.x0 === motion.th ? "balans" : null;
    }
    if (motion.waitDirection * (motion.target - motion.th) <= 0) return null;
    // A part asked of a binding that has since ended no longer stands.
    const needs = (motion.waitNeeds ?? []).filter(
      (need) => this.#state.get(need.binding)?.state === "live"
    );
    return needs.every((need) => this.#insideOf(need.binding) >= need.energie) ? null : motion.wait;
  }

  // --- Forming, Einde, Scheiding and Rouw ------------------------------------

  // A side as a first reading leaves it (§III, The answer): its Echo at what
  // was read, its Gewenning and Diepte at what that reading added, or at
  // nothing where the look between them read nothing new on it.
  #firstSide(echo, reach, signOf) {
    const { gZ, gz } = this.#octaaf.waarden;
    return {
      lastLook: this.#now,
      spectra: this.#each((name) => ({
        echo: echo[name],
        Z: growGewenning({ gewenning: 0, gain: gZ, signTrouw: signOf(name), reach, near: 1 }),
        z: growDiepte({ diepte: 0, gain: gz, signTrouw: signOf(name), reach, near: 1, gewenning: 0 })
      }))
    };
  }

  // A Duo that comes to stand between two: what it opens at on each Spectrum,
  // and each side's own of the other.
  #duo(a, b, opensAt, sideOf, runtime) {
    const { drempel, leeg, waarden } = this.#octaaf.vorming;
    const leden = [a.naam, b.naam];
    const naam = this.#duoName(...leden);
    const state = this.#stand({ naam, kind: "Duo", octaaf: a.octaaf, leden, waarden });
    for (const name of this.#octaaf.spectra) {
      state.spectra[name] = this.#spectrum({
        naam: name, eigen: 0, drempel, leeg, zelfEigen: 0, zelfPole: 0, ...opensAt(name)
      });
    }
    state.sides[a.naam] = sideOf(a, b);
    state.sides[b.naam] = sideOf(b, a);
    this.#state.set(naam, state);
    this.#pairByMembers.set([...leden].sort().join("\0"), naam);
    a.lidVan.push(naam);
    b.lidVan.push(naam);
    runtime.declare({ naam, kind: "Duo", leden });
    this.#readLeden(state);
    for (const spectrum of Object.values(state.spectra)) spectrum.zelfEcho = spectrum.motion.x0;
    return state;
  }

  // A Duo's Eigen as it comes to stand: its Leden's, read together.
  #readLeden(state) {
    for (const spectrum of Object.values(state.spectra)) {
      const eigen = this.#relatieEigenValue(state, spectrum, this.#now);
      Object.assign(spectrum.motion, { x0: eigen, target: eigen, n: pole(eigen, spectrum.motion.th) });
    }
  }

  // Formal Structure §III, The answer: where two aims answer, their Relatie
  // forms, its Trouw at y⁰ and joined to nothing yet. It takes in what its
  // forming keeps of the Medium's Warmte, and with it its share of every
  // Zelf-Rouw resting there.
  #form(a, b, runtime) {
    const { y0 } = this.#octaaf.vorming;
    const state = this.#duo(a, b, () => ({ trouw: y0 }), (reader, other) => {
      const { at, echo, reach } = reader.read[other.naam];
      return this.#firstSide(echo, at === this.#now ? reach : 0, () => sign(y0));
    }, runtime);
    const { taken, bound } = this.#takeIn(state);
    runtime.emit("forming", {
      relatie: state.naam,
      what: { leden: [...state.leden], trouw: y0, warmte: taken, zelfRouw: bound }
    });
    this.#readTijden([a.naam, b.naam], runtime).forEach(([lid, previous]) => this.#repace(lid, previous, runtime));
    for (const relation of [state, a, b]) this.#anchorAll(relation, runtime);
    this.#planZelfLook(state, runtime);
    this.#deepen(a);
    this.#deepen(b);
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
      const part = { of: "Zelf-Rouw", endedAt: this.#now, until: this.#now, lastLook: this.#now, spectra: Object.create(null) };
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
  // that live on, alike, or, a Solo's, into the Medium where it ended. What
  // stood is its Trouw as it was before the Vonk that ends it.
  #einde(state, cause, runtime, { stood = null, quiet = false } = {}) {
    const duo = state.leden.length === 2;
    const ending = [state, ...state.lidVan.map((name) => this.#state.get(name))];
    // Formal Structure §XII, What it takes: a parting that leaves its Leden
    // standing apart takes what it lacks from the Relaties that meet it from
    // outside, the bonds its Leden hold with others, its newborns' among
    // them; where they cannot give all of it, it waits, bound.
    const owed = duo ? this.#lack(state) : 0;
    const paid = owed > ARITHMETIC_EPSILON * Math.max(1, Math.abs(this.#bindingBase.get(state.naam))) ? owed : 0;
    if (duo && !this.#payLack(state, runtime)) {
      if (!quiet) {
        runtime.emit("wait", {
          relatie: state.naam,
          what: { cause: "lack", lack: this.#lack(state), ending: cause }
        });
      }
      return false;
    }
    const now = this.#now;
    const names = new Set(ending.map((relation) => relation.naam));

    // Each Partner of every Relatie that ends keeps its Rouw, as it stood
    // before the Vonk that ended it.
    const keepers = new Map();
    for (const relation of ending) {
      for (const name of relation.leden) {
        if (names.has(name)) continue;
        const keeper = this.#state.get(name);
        const lost = this.#partner(relation, name);
        this.#keepRouw(keeper, lost, relation, relation === state ? stood : null);
        keepers.set(keeper, lost);
      }
    }
    if (!duo) this.#restZelfRouw(state, stood);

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
      } else {
        // It is heard of a Vertraging later, and reads no one any more.
        this.#leave(relation);
        this.#stirred.add(relation);
      }
      runtime.cancel((event) => event.relatie === relation.naam);
      this.#ended.push({ naam: relation.naam, forgetAt: now + 1.25 * this.#maximumDelay + 1e-9 });
    }

    for (const relation of this.#solos()) {
      if (relation.carried && (names.has(relation.carried) || names.has(relation.carriedDuo))) {
        this.#release(relation, runtime);
      }
    }
    if (!duo) this.#turnIfEmpty(runtime);

    // What the ending moved is read again: every Lid that lives on. The one it
    // lost is a Vreemdeling to it from now, known as its form knows it.
    for (const [keeper, lost] of keepers) {
      if (!keeper.read[lost.naam].within) this.#letPass(keeper, lost.naam);
      this.#gatherRouw(keeper);
      this.#deepen(keeper);
      this.#reopen(keeper);
      this.#readTijden([keeper.naam], runtime).forEach(([lid, previous]) => this.#repace(lid, previous, runtime));
      this.#anchorAll(keeper, runtime);
    }
    return true;
  }

  // Formal Structure §XIII: a Rouw keeps its keeper's Echo, Gewenning and
  // Diepte of the Partner it lost, and the Trouw their Relatie held, re-homed
  // to the keeper alone. The lost one's last signal is where it stood then.
  #keepRouw(keeper, lost, relation, stood) {
    const side = this.#side(relation, keeper.naam);
    keeper.rouw.push({
      of: lost.naam,
      endedAt: this.#now,
      until: this.#now + this.#delay(keeper, lost),
      lastLook: side.lastLook,
      spectra: this.#each((name) => {
        const { echo, Z, z } = side.spectra[name];
        const signal = this.#pastEigen(lost, name, this.#now);
        return { trouw: stood?.[name] ?? relation.spectra[name].trouw, Z, z, echo: side.unread ? signal : echo, signal };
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
    const alpha = echoAlpha({ reach, lookPace: pace, elapsed: this.#now - rouw.lastLook });
    rouw.lastLook = this.#now;
    for (const [name, kept] of Object.entries(rouw.spectra)) {
      if (!lost) kept.signal += keeper.waarden.upsR * this.#noise.normal();
      const reading = lost ? this.#pastEigen(lost, name, this.#left(keeper, lost)) : kept.signal;
      kept.echo = closeEcho({ echo: kept.echo, reading, alpha });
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
          signal: mean(a.signal, b.signal)
        };
      }
      first.of = `${first.of} + ${rouw.of}`;
      first.lastLook = Math.max(first.lastLook, rouw.lastLook);
      return false;
    });
  }

  // Formal Structure §XIII, Reïncarnatie: a Zelf ends when its holder does,
  // and leaves its Zelf-Rouw, its reading of itself as it ended at its Zelf's
  // Trouw, with the Diepte it ended at. It rests in the Medium's Warmte, read
  // as one with every other there of its sign: its reading on every Spectrum,
  // and on each its Trouw and its Diepte in the Rouw of the sign it held there.
  #restZelfRouw(state, stood) {
    const cell = this.#cellAt(this.#plaatsOf(state));
    const held = this.#each((name) => stood?.[name] ?? state.spectra[name].trouw);
    const lasts = Object.values(held).some((y) => y > 0) || Object.values(held).every((y) => y === 0) ? "positive" : "negative";
    const signOf = (y) => (y > 0 ? "positive" : y < 0 ? "negative" : lasts);
    for (const signName of new Set(Object.values(held).map(signOf))) {
      const before = cell.rest[signName];
      cell.rest[signName] = {
        spectra: this.#each((name) => {
          const kept = before?.spectra[name] ?? { trouw: 0, z: 0, echo: state.spectra[name].zelfEcho };
          const own = signOf(held[name]) === signName;
          const y = own ? held[name] : 0;
          const weight = Math.abs(kept.trouw) + Math.abs(y);
          const share = weight > 0 ? Math.abs(y) / weight : 0.5;
          return {
            trouw: kept.trouw + y,
            z: kept.z + (own ? this.#depth(state, [name]) : 0),
            echo: kept.echo + share * (state.spectra[name].zelfEcho - kept.echo)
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
    if (other.naam in pair.loose) this.#einde(pair, "scheiding", runtime);
  }

  // An ended Relatie is let go once no signal of it can still be on its way,
  // and no look at it is still to come.
  #letGo(runtime) {
    while (this.#ended.length > 0 && this.#ended[0].forgetAt <= this.#now) {
      const { naam } = this.#ended.shift();
      const referenced = this.#solos().some((state) =>
        naam in state.opens || state.rouw.some((rouw) => rouw.of === naam && this.#now < rouw.until));
      if (referenced) {
        this.#ended.push({ naam, forgetAt: this.#now + this.#maximumDelay + 1e-9 });
        break;
      }
      for (const state of this.#solos()) this.#letPass(state, naam);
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
    const count = Math.floor(excess / start.thetaNew);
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
    // Carried within the Lid that binds it by the largest share: it stands
    // a step from where that one stands, the least the Medium carries.
    const carrier = leden[shares.indexOf(Math.max(...shares))];
    // Named by the one that carries it and the count of births in the Veld.
    const stem = carrier.naam.replace(/\d+$/, "");
    while (this.#state.has(`${stem}${this.#births}`)) this.#births += 1;
    const naam = `${stem}${this.#births}`;
    const angle = this.#births * 2.399963229728653;
    const from = this.#plaatsOf(carrier);
    const plaats = Object.fromEntries(this.#octaaf.medium.axes.map((axis, index) => [
      axis,
      from[axis] + step * (index === 0 ? Math.cos(angle) : index === 1 ? Math.sin(angle) : 0)
    ]));
    const state = this.#stand({
      naam, kind: "Solo", octaaf: parent.octaaf, leden: [], waarden: nieuw.waarden, plaats,
      koers: carrier.koers, massa: carrier.koers ? 0 : null, comes: this.#now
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
      this.#within(state, lid) && (lid.comes === null || lid.comes <= this.#left(state, lid)));
    const read = reached.length > 0 ? reached : leden;
    const held = this.#held(state);
    for (const lid of read) this.#takeDown(state, lid, null, held);
    const weight = (lid) => handed[leden.indexOf(lid)];
    const whole = read.reduce((sum, lid) => sum + weight(lid), 0);
    begins((name) => read.reduce((sum, lid) => sum + weight(lid) * state.read[lid.naam].echo[name], 0) / whole);

    // Its bond with each parent holds that parent's share of its excess,
    // joined from its first moment. Each parent reads no pole of it until a
    // look of its own reads it.
    leden.forEach((lid, index) => {
      const duo = this.#bindNewborn(lid, state, spectrumName, handed[index], runtime);
      if (lid === carrier) state.carriedDuo = duo;
    });
    const moved = this.#readTijden([naam, ...leden.map((lid) => lid.naam)], runtime);
    for (const [lid, previous] of moved) if (lid !== state) this.#repace(lid, previous, runtime);
    state.due = this.#now + this.#step(state);
    this.#deepen(state);
    const bonds = state.lidVan.map((name) => this.#state.get(name));
    for (const relation of [state, ...leden, ...bonds]) this.#anchorAll(relation, runtime);
    for (const relation of [state, ...bonds]) this.#planZelfLook(relation, runtime);
    for (const other of this.#around(state)) this.#hear(state, other);
    this.#reopen(state);
    return naam;
  }

  // A newborn's bond holds the excess it was handed, on the Spectrum that
  // excess bore it on, and nothing on any other.
  #bindNewborn(parent, newborn, spectrumName, trouw, runtime) {
    const opensAt = (name) => (name === spectrumName ? { trouw, joined: true } : { trouw: 0 });
    const state = this.#duo(parent, newborn, opensAt, (reader, other) => {
      const read = reader.read[other.naam];
      if (read) return this.#firstSide(read.echo, read.reach, (name) => this.#growsBy(opensAt(name).trouw));
      // Nothing of that one has reached it yet, so it reads no pole of it: its
      // Echo stands short of it until a look reads it.
      this.#acquaint(reader, other);
      return {
        unread: true,
        lastLook: this.#now,
        spectra: this.#each((name) => ({ echo: -1 - 2 * Math.abs(other.spectra[name].motion.x0), Z: 0, z: 0 }))
      };
    }, runtime);
    this.#inside.set(state.naam, new CompensatedSum());
    this.#bindingBase.set(state.naam, this.#bindingTotal(state));
    runtime.emit("forming", {
      relatie: state.naam,
      what: { leden: [...state.leden], trouw, birth: true }
    });
    return state.naam;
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
      this.#setTrouw(giver.pair, giver.spectrum, (Math.round(before / yq) - Math.sign(before) * gives[index]) * yq);
      giver.pair.bore += part;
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

  // The temperature where a reader stands: what its stretch holds, read at
  // the capacity of a stretch.
  #temperatureAt(state) {
    if (!this.#fieldOf) return this.#warmteTotal() / Math.max(1, this.#inside.size);
    const places = this.#places(state);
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
      const places = this.#places(state);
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
    const places = this.#places(state);
    for (const plaats of places) this.#cellAt(plaats).sum.add(warmte / places.length);
  }

  // At a crossing, each inside it moves and the Medium where it stands trade
  // a share g of what stands between what the inside holds and what it
  // would hold at their one temperature, before its parts are booked.
  #trade(state, runtime) {
    if (!this.#fieldOf || state.state !== "live") return;
    const g = this.#fieldOf.g;
    const capacity = this.#fieldOf.capacity;
    const places = this.#places(state);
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
  // with itself wherever its pole stands, and each Duo it is a side of, by the
  // bond that Duo holds on every Spectrum this side stands across on. A Duo's
  // one Trouw quickens its two sides, so the Duo read as one, which holds
  // nothing outside it under this Wet, keeps its own t⁰.
  #readTijd(state) {
    const { t0 } = state.waarden;
    let weight = this.#greepZelf(state);
    let sum = weight * t0;
    for (const pairName of state.lidVan) {
      const pair = this.#state.get(pairName);
      for (const name of this.#octaaf.spectra) {
        const hold = positivePart(pair.spectra[name].trouw) * state.spectra[name].motion.n;
        weight += hold;
        sum += hold * pair.tijd;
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

  // The Solos among these read their Tijd anew; those whose pace moved are
  // given back with the pace they had.
  #readTijden(names, runtime) {
    const moved = [];
    for (const name of names) {
      const state = this.#state.get(name);
      if (state.leden.length !== 0) continue;
      const before = state.tijd;
      this.#readTijd(state);
      if (state.tijd === before) continue;
      moved.push([state, before]);
      runtime.emit("change", {
        relatie: state.naam,
        what: { quantity: "Tijd", before, after: state.tijd }
      });
    }
    return moved;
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
    return state.lidVan.map((pairName) => {
      const pair = this.#state.get(pairName);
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
    for (const pairName of state.lidVan) {
      held += positivePart(this.#state.get(pairName).spectra[spectrum.naam].trouw);
    }
    return held;
  }

  // Formal Structure §II, Greep: the positive Trouw of every Relatie it stands
  // in, whatever its poles, each counted once.
  #greepZelf(state) {
    return Object.values(state.spectra).reduce((sum, spectrum) => sum + positivePart(spectrum.trouw), 0);
  }

  #greep(state) {
    return state.lidVan.reduce((sum, name) => sum + this.#greepZelf(this.#state.get(name)), this.#greepZelf(state));
  }

  // Formal Structure §II, Diepte: zᵢ = Σⱼ z⁺_ij + g_R · Σ_R z⁺_R, over its
  // Partners, the Vreemdelingen its form keeps and its Rouwen.
  #depth(state, spectra = this.#octaaf.spectra) {
    const deep = (kept) => spectra.reduce((sum, name) => sum + positivePart(kept.spectra[name].z), 0);
    const reads = state.leden.length === 0 ? this.#fading(state) : [];
    return reads.reduce((sum, kept) => sum + deep(kept), 0) +
      state.waarden.gR * state.rouw.reduce((sum, kept) => sum + deep(kept), 0);
  }

  // Its Diepte as others will read it, a Vertraging late.
  #deepen(state) {
    const z = this.#depth(state);
    if (z === state.depths[state.depths.length - 1].z) return;
    state.depths.push({ t0: this.#now, z });
    this.#trim(state.depths);
  }

  // Formal Structure §II, Wijk: ‖υ‖, the Vervorming in the Binding a Relatie
  // reads: each Echo's, its Zelf's among them, as far as a misread of it moves
  // that Binding, by its Trouw, gathered by their squares.
  #sigmaOf(state, spectrum) {
    return Math.hypot(spectrum.trouw * state.waarden.ups, ...state.lidVan.map((pairName) => {
      const pair = this.#state.get(pairName);
      return pair.spectra[spectrum.naam].trouw *
        this.#distortion(state, this.#partner(pair, state.naam), pair);
    }));
  }

  // The Medium's share of the Vervorming grows with how warm it stands, read
  // as the mean Warmte its bindings hold.
  #distortion(reader, other, pair) {
    const medium =
      this.#octaaf.waarden.kMed *
      this.#temperatureAt(reader) *
      Math.sqrt(this.#distance(reader, other) / this.#octaaf.medium.reach) *
      (1 + (pair ? this.#now - pair.born : 0) / this.#octaaf.waarden.ageMed);
    return Math.hypot(reader.waarden.ups, medium);
  }

  #trek(state) {
    return state.leden.length === 0
      ? state.waarden.D
      : state.leden.reduce((sum, name) => sum + this.#trek(this.#state.get(name)), 0);
  }

  #distance(a, b) {
    const [from, to] = [this.#plaatsOf(a), this.#plaatsOf(b)];
    return Math.sqrt(this.#octaaf.medium.axes.reduce((sum, axis) => sum + (from[axis] - to[axis]) ** 2, 0));
  }

  // How much of one reaches another, falling with their distance.
  #reach(a, b) {
    return Math.exp(-this.#distance(a, b) / this.#octaaf.medium.reach);
  }

  // The Vertraging is how long the Medium takes to carry a signal between
  // two Plaatsen.
  #delay(from, to) {
    return this.#distance(from, to) / this.#octaaf.medium.speed;
  }

  // Where a Relatie stands: a Solo at its Plaats, a Duo at each of its Leden.
  #places(state) {
    return state.leden.length === 0
      ? [this.#plaatsOf(state)]
      : state.leden.map((name) => this.#plaatsOf(this.#state.get(name)));
  }

  #pair(a, b) {
    const name = this.#pairByMembers.get([a.naam, b.naam].sort().join("\0"));
    return name ? this.#state.get(name) : null;
  }

  #partner(pair, member) {
    return this.#state.get(pair.leden[0] === member ? pair.leden[1] : pair.leden[0]);
  }

  #side(pair, member) {
    const side = pair.sides[member];
    if (!side) throw new InvariantViolationError(`${pair.naam} has no side for ${member}.`);
    return side;
  }

  // Where a Solo's Eigen stood on a Spectrum at a moment gone by.
  #pastEigen(state, name, moment) {
    const motion = heldAt(state.spectra[name].history, moment);
    return eigenValueAt(motion, Math.max(moment, motion.t0));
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
