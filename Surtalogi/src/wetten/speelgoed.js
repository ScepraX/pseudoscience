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
  passesParity,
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
import { GEVOEL, validateSpeelgoedOpening } from "./speelgoed-validation.js";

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

// What holds one value under each Spectrum's name, and nothing of its own: so
// any name may stand in it, and all of one form are read alike, and fast.
const BARE = Object.freeze(Object.create(null));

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

// Formal Structure §III, Zin: whether one acts as one Lid. A Solo does, and so
// does a holder, whose body alone reads: it is met, and reads, as that one.
function one(state) {
  return state.leden.length === 0 || state.body !== null;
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

// Formal Structure §VI, The supply: whether a crossing of it waits on Warmte,
// its Eigen's, its Zelf's or a switch.
function crossingHungers({ motion, zelf, trajectory }) {
  return motion.wait === "hunger" || zelf.wait === "hunger" || Boolean(trajectory.pending?.waiting);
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

// What a Rouw no Partner kept is named by, once a forming has bound it.
const ZELF_ROUW = "Zelf-Rouw";

// How each trajectory is written.
const TRAJECTORIES = Object.freeze({ Zweven: "'", Leven: "?", Dood: "!" });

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
  const holds = state.body === null || (Boolean(state.kept) && Object.values(state.kept).every(validEchoHolder) &&
    Array.isArray(state.pace) && state.pace.length > 0 && Array.isArray(state.coming) && Boolean(state.sways));
  return holds && Number.isFinite(state.waarden?.I0) &&
    state.waarden.I0 >= 0 &&
    Object.values(state.spectra).every((spectrum) =>
      Number.isFinite(spectrum.zelfEchoRate) &&
      validTrajectory(spectrum.trajectory)
    ) &&
    Array.isArray(state.rouw) &&
    state.rouw.every(validRouwHolder) &&
    Boolean(holders) &&
    Object.values(holders).every(validEchoHolder);
}

function validTrajectory(trajectory) {
  const numbers = (holder, names) => Boolean(holder) && names.every((name) => Number.isFinite(holder[name]));
  const { state, read, keptSide, frozen, pending } = trajectory ?? {};
  return Object.hasOwn(TRAJECTORIES, state) &&
    numbers(trajectory, ["gap", "at", "before", "since"]) &&
    numbers(read, ["gap", "at"]) &&
    (read.helling === null || Number.isFinite(read.helling)) &&
    [-1, 0, 1].includes(keptSide) &&
    typeof trajectory.waking === "boolean" &&
    Number.isInteger(trajectory.version) &&
    (state === "Dood" ? numbers(frozen, ["gap", "at"]) : frozen === null) &&
    (pending === null || (typeof pending?.name === "string" && typeof pending.waiting === "boolean"));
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
    nesting: "at every level by one structural rule, with the documented look and Echo simplifications: a Relatie of Leden is read, looks, aims, answers, crosses, bears and ends as one; between two wholes each way from a Solo of the one to a Solo of the other counts by what both weigh in them and by how much arrives along it",
    kringen: "unsupported by this Wet: no Medium lays one",
    axes: "read only as where each stands: no aim, Echo or Gewenning of a Plaats is kept, and no look of a Zelf at itself moves how far it reads another",
    reinkarnatie: "an ended Solo leaves Zelf-Rouw in the Medium, and a later forming binds its share; ended Relaties of Leden are not retained",
    departures: "one Octaaf's SpeelgoedWet does not implement cross-Octaaf meetings; Vreemdelingen are read separately; novelty ignores the colour/Vervorming of a look; Plaats has no aim/Echo state and one speed serves every Spectrum; whole looks close Solo Echoes at each Solo's Tijd; Rouw merging and Zelf-Rouw provenance are simplified, and turning carries net Trouw only; Massa/composition is tracked only for course-bearing Solos; courses stay below the Medium speed; newborn and unread-Rouw starting states are simplified; a Gevoel stands beside one body, a Solo, and has no Leden of its own, and nothing within a holder bears; the Vertraging within a holder is one for every Spectrum and way, and θ_𝒜 and g one for the Octaaf; no Voorspelling runs, so Angst and Liefde come by the Wijk alone",
    gevoelen: "a holder is the Duo of its body, a Solo, and its Gevoel, met, reading and read as one, each newborn too where its Octaaf bears them so; the Gevoel registers, a Vertraging through its holder later, each part of its holder's Vonken, the part of a Partner's crossing or ending in what the two hold together, and what every whole its holder stands across in crosses, wears, switches and ends, each by its cause, its Kleur, its Spectrum and its way; and at each look of its holder's Zelf what its Wijk will bring, ahead",
    aandacht: "the aims at one, as it last read them, scale what is registered of it past θ_𝒜, and a watcher's aim let go is a silent Verlies",
    held: "read from Greep and the bonds among a Relatie's Leden, and kept nowhere",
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
  // any Waarneming reaches, the most Solos a whole has held, and for each
  // Relatie those that may hear of it.
  #index = new Map();
  #widest = 0;
  #most = 1;
  #heard = new Map();
  // What an event moved, read again once it is done: the Relaties whose Warmte
  // it moved; those whose Binding, Trouw or Tijd it moved, which travel anew;
  // those a whole reads otherwise from now; those whose Tijd it reads anew;
  // those whose pull at others it moved; those others may hear of; those whose
  // next look is planned again; and each Spectrum its gap stepped on.
  #moved = new Set();
  #bent = new Set();
  #reread = new Set();
  #paced = new Set();
  #pulled = new Set();
  #stirred = new Set();
  #waking = new Set();
  #stepped = new Map();
  // Lezingen kept until what they are read from moves: each one's Greep, how it
  // weighs its Leden and whom it holds most, until a Trouw moves; what each is
  // used to of the others, until its form moves; the Relaties each stands in,
  // until one forms or ends; what the Medium sets between two that stand still,
  // and the ways from one to the other, until one is set down elsewhere; what a
  // kept past of a whole ran between, until it is read again; and where each
  // Solo stands in a whole of wholes, for good.
  #greeps = new Map();
  #weights = new Map();
  #focus = new Map();
  #uses = new Map();
  #aboves = new Map();
  #sides = new Map();
  #gaps = new WeakMap();
  #paths = new WeakMap();
  #ranges = new WeakMap();
  #levels = new WeakMap();
  #overlaps = new WeakMap();
  #cuts = new WeakMap();
  #gift = 0;
  #giftIn = new CompensatedSum();
  #takenUp = new CompensatedSum();
  #ended = [];
  #births = 0;
  #turned = null;
  // How many Gevoelens live in it: where none does, no Vonk is told on.
  #feeling = 0;
  // What one is used to of another it knows by nothing.
  #nothing;

  constructor(octaaf) {
    super();
    this.#octaaf = octaaf;
    this.#nothing = this.#each(() => Object.freeze({ Z: 0, z: 0 }));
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
    const out = Object.create(BARE);
    for (const naam of this.#octaaf.spectra) out[naam] = read(naam);
    return out;
  }

  // What a Relatie holds as it stands, however it came to be: one form for
  // every kind, at every level (Formal Structure §II.1, What a Relatie holds).
  #stand({ naam, kind, octaaf, leden, waarden, plaats = null, koers = null, massa = null, comes = null }) {
    const now = this.#now;
    const lids = leden.map((lid) => this.#state.get(lid));
    const gevoel = lids.find((lid) => lid.kind === GEVOEL) ?? null;
    if (gevoel) for (const lid of lids) lid.within = naam;
    const state = {
      naam,
      kind,
      octaaf,
      leden: [...leden],
      lidVan: [],
      // The Solos it is made of, through every level, and how many levels deep
      // it nests: its Leden never change, so neither do these.
      solos: lids.length === 0 ? [naam] : lids.flatMap((lid) => lid.solos),
      // Those it is met by from outside, each acting as one; the holder it
      // stands within; and of a holder, its body and its Gevoel.
      stands: lids.length === 0 || gevoel ? [naam] : lids.flatMap((lid) => lid.stands),
      within: null,
      body: gevoel ? leden.find((lid) => lid !== gevoel.naam) : null,
      gevoel: gevoel?.naam ?? null,
      level: lids.reduce((level, lid) => Math.max(level, lid.level + 1), 0),
      waarden: copy(waarden),
      spectra: Object.create(BARE),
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
      // Each side's own of what it reads there, and who has let go of whom; and
      // what a holder keeps of the Vreemdelingen it reads, as a Solo does.
      Object.assign(state, { sides: Object.create(null), loose: Object.create(null) });
      // And of a holder, the run of its own Tijd, which is its inside's; what is
      // on its way in it to its Gevoel; and what moved its Binding, by whom.
      return gevoel ? Object.assign(state, {
        kept: Object.create(null),
        pace: [{ t0: now, steps: 0, tijd: waarden.t0 }],
        coming: [],
        sways: Object.create(BARE)
      }) : state;
    }
    if (kind === GEVOEL) {
      this.#feeling += 1;
      state.lost = Object.create(null);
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
    const solos = relaties.filter((relatie) => relatie.leden.length === 0 && relatie.kind !== GEVOEL).length;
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
        const share = solo && relatie.kind !== GEVOEL ? (this.#octaaf.stilte?.[naam] ?? 0) / solos : 0;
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
    for (const state of this.#solos()) state.depths = [{ t0: moment, z: this.#formDepth(state) }];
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
        const read = this.#look(state, runtime);
        return read === null ? false : { what: { draws: this.#noise.takeCount(), ...read } };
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
    const plaats = event.carries !== null && typeof event.carries === "object";
    if (state.leden.length > 0 && !(plaats && one(state))) {
      return runtime.refuse(
        "A Schrift cannot replace the Eigen of a Relatie of Leden; its Eigen is read from its Leden.",
        { relatie: state.naam, code: "UNSUPPORTED_DUO_SCHRIFT" }
      );
    }
    if (plaats) {
      if (state.kind === GEVOEL) {
        return runtime.refuse("A Gevoel stands where its holder's body stands.", { relatie: state.naam, code: "INVALID_SCHRIFT" });
      }
      this.#writePlaats(this.#ground(state), event.carries, runtime);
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

  // What is read or saved here the Veld copies, so it is handed as it stands.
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
        trajectory: this.#trajectoryView(state, spectrum),
        energie: this.#bindingEnergieOf(state, spectrum),
        // What its Eigen waits on at its Drempel, and its Zelf at its own; and
        // whether anything of it waits on Warmte, a switch and a wear among it.
        wait: spectrum.motion.wait,
        zelfWait: spectrum.zelf.wait,
        hungers: crossingHungers(spectrum) || Boolean(spectrum.wearWait)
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
      plaats: one(state) ? this.#plaatsOf(state) : null,
      tijd: state.tijd,
      traagheid: state.waarden.I0,
      trek: state.waarden.D,
      greep: this.#greep(state),
      diepte: this.#depth(state),
      warmte: this.#insideOf(state.naam),
      bore: state.bore,
      carriedBy: state.carried ?? null,
      temperature: this.#temperatureAt(state),
      within: state.within,
      ...(whole && state.state === "live" ? { held: this.#held(state) } : {}),
      ...(this.#octaaf.aandacht ? {
        aandacht: Object.fromEntries(this.#octaaf.spectra.map((naam) => [naam, this.#aandacht(state, naam)]))
      } : {}),
      ...(state.gevoel === null ? {} : {
        body: state.body,
        gevoel: state.gevoel,
        onItsWay: state.coming.map(({ step, reading, ...part }) => ({ at: this.#atStep(state, step), ...part }))
      }),
      ...(state.kind === GEVOEL ? {
        knows: Object.values(state.kept).map(({ of, way, reading, spectra: held }) => ({ of, way, reading, spectra: held })),
        lost: Object.values(state.lost).map(({ of, way, reading, spectra: held }) => ({ of, way, reading, spectra: held }))
      } : {}),
      ...(state.koers ? { koers: { ...state.koers }, massa: this.#massa(state) } : {}),
      spectra,
      rouw: state.rouw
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
      turned: this.#turned,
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
        Array.isArray(state.stands) &&
        Array.isArray(state.leden) &&
        state.read &&
        Number.isFinite(state.waarden?.thetaLambda) &&
        state.waarden.thetaLambda > 0 &&
        state.spectra &&
        validTraagheidState(state) &&
        (state.leden.length > 0 ? state.sides : state.kept) &&
        (state.kind !== GEVOEL || state.lost)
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
      for (const field of ["kept", "lost"]) {
        if (!state[field]) continue;
        state[field] = dictionary(state[field]);
        for (const kept of Object.values(state[field])) spread(kept);
      }
      if (state.kind === GEVOEL && state.state === "live") this.#feeling += 1;
      if (state.leden.length === 0) continue;
      state.sides = dictionary(state.sides);
      for (const side of Object.values(state.sides)) {
        spread(side);
        if (side.told) side.told = dictionary(side.told);
      }
      if (state.body !== null) {
        state.sways = dictionary(state.sways);
        for (const sway of Object.values(state.sways)) sway.terms = dictionary(sway.terms);
        for (const part of state.coming) part.reading = dictionary(part.reading);
      }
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

  // The Solos that live, in the book's order; and those met on their own from
  // outside, a holder in the place of its body.
  #solos() {
    return [...this.#state.values()].filter((state) => state.leden.length === 0 && state.state === "live");
  }

  #singles() {
    return [...this.#state.values()].filter((state) => one(state) && state.within === null && state.state === "live");
  }

  // The one a Solo is met as from outside: the holder it stands within, or itself.
  #metAs(solo) {
    return solo.within === null ? solo : this.#state.get(solo.within);
  }

  // The Solo at whose Plaats one stands: a holder and its Gevoel at their
  // body's (§II, Who carries what), every other Solo at its own.
  #ground(state) {
    const holder = state.kind === GEVOEL ? this.#metAs(state) : state;
    return holder.body === null ? state : this.#state.get(holder.body);
  }

  // Formal Structure §II, Distance: a Plaats is held as its course, and
  // between Vonken it keeps that course until a Schrift writes another.
  #plaatsOf(state) {
    const { plaats, koers, since } = this.#ground(state);
    if (!koers) return { ...plaats };
    const elapsed = this.#now - since;
    return Object.fromEntries(this.#octaaf.medium.axes.map((axis) => [
      axis,
      plaats[axis] + koers[axis] * elapsed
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

  // How long one step of its Medium's Tijd takes, τ_◌: within a holder one step
  // of that holder's own (§II, Within a holder).
  #tauOf(state) {
    return state.within === null ? this.#octaaf.medium.tauM : 1 / this.#state.get(state.within).tijd;
  }

  // Formal Structure §II, Within a holder: what passes within it passes at the
  // steps of its own Tijd, and where that Tijd moves, the steps still to come go
  // at its new pace. So a holder keeps its own clock as far back as a signal can
  // still be on its way in it.
  #keepPace(holder) {
    const { pace, tijd } = holder;
    const last = newest(pace);
    if (last.tijd === tijd) return;
    if (last.t0 === this.#now) last.tijd = tijd;
    else pace.push({ t0: this.#now, steps: this.#steps(holder), tijd });
    this.#maximumDelay = Math.max(this.#maximumDelay, holder.waarden.delta0 / tijd);
  }

  // The steps a holder's own clock had taken by a moment.
  #steps({ pace }, moment = this.#now) {
    const { t0, steps, tijd } = heldAt(pace, moment);
    return steps + (moment - t0) * tijd;
  }

  // The moment that clock comes, or came, to a step.
  #atStep({ pace }, step) {
    let k = pace.length - 1;
    while (k > 0 && pace[k].steps > step) k -= 1;
    return pace[k].t0 + (step - pace[k].steps) / pace[k].tijd;
  }

  // What one within a holder sent, as it comes to another there: each stretch of
  // its course at the pace the holder ran at then, read at the pace it runs at.
  #asItComes(holder, past) {
    const { pace, waarden: { delta0 } } = holder;
    const comes = (moment) => this.#atStep(holder, this.#steps(holder, moment) + delta0);
    return past.flatMap((entry, k) => {
      if (entry.T === undefined) return [{ ...entry, t0: comes(entry.t0) }];
      const until = past[k + 1]?.t0 ?? Infinity;
      return [entry.t0, ...pace.map(({ t0 }) => t0).filter((t0) => t0 > entry.t0 && t0 < until)].map((from) => ({
        ...entry,
        x0: eigenValueAt(entry, from),
        t0: comes(from),
        T: entry.T * heldAt(pace, from).tijd / newest(pace).tijd
      }));
    });
  }

  // Formal Structure §XIX, Reach bounds the reading: those that may stand
  // within reach of one, or it of them, are found through the index; all are
  // walked only where courses move them, or where the stretches to look
  // through are more than those anyone stands in.
  #around(state, wide) {
    const { plaats, koers } = this.#ground(state);
    const ranges = this.#octaaf.medium.axes.map((axis) => [
      this.#stretch(plaats[axis] - wide),
      this.#stretch(plaats[axis] + wide)
    ]);
    const stretches = ranges.reduce((count, [low, high]) => count * (high - low + 1), 1);
    if (koers || !(stretches <= this.#index.size) || !ranges.flat().every(Number.isSafeInteger)) {
      return this.#singles().filter((other) => other !== state);
    }
    const keys = ranges.reduce(
      (found, [low, high]) => found.flatMap((key) =>
        Array.from({ length: high - low + 1 }, (_, k) => [...key, low + k])),
      [[]]
    );
    return keys.flatMap((key) => [...(this.#index.get(key.join(",")) ?? [])])
      .filter((other) => other !== state && other.state === "live");
  }

  // Those met on their own that may stand within reach of any one is made of,
  // or it of them, its own apart. What reaches of a whole adds up over them, so
  // n of them reach ln n of the Medium's reach further than one.
  #near(state) {
    const near = new Set();
    const count = one(state) ? this.#most : state.stands.length;
    const wide = this.#widest + Math.log(count) * this.#octaaf.medium.reach;
    for (const naam of state.stands) {
      for (const other of this.#around(this.#state.get(naam), wide)) near.add(other);
    }
    for (const naam of state.stands) near.delete(this.#state.get(naam));
    return near;
  }

  // One comes to stand where it stands: who may hear of whom is read, both
  // ways. A Relatie of Leden hears only by its Leden, so it joins as they come
  // to answer (#answered). Where no Waarneming reaches another, no one hears
  // of any. What stands within a holder hears of what else does, and of no
  // one outside it.
  #enter(state) {
    this.#heard.set(state.naam, new Set());
    if (state.within !== null) return;
    if (state.body !== null) {
      const [body, gevoel] = [state.body, state.gevoel].map((naam) => this.#state.get(naam));
      this.#heard.get(body.naam).add(gevoel);
      this.#heard.get(gevoel.naam).add(body);
      this.#maximumDelay = Math.max(this.#maximumDelay, this.#between(body, gevoel).delay);
    }
    const single = one(state);
    if (single) this.#widest = Math.max(this.#widest, this.#span(state));
    this.#most = Math.max(this.#most, state.stands.length);
    if (this.#widest === 0) return;
    if (single) {
      for (const other of this.#singles()) {
        if (other !== state) this.#maximumDelay = Math.max(this.#maximumDelay, this.#between(state, other).delay);
      }
      const { plaats, koers } = this.#ground(state);
      if (!koers) {
        const key = this.#stretchOf(plaats);
        if (!this.#index.has(key)) this.#index.set(key, new Set());
        this.#index.get(key).add(state);
      } else if (Number.isFinite(this.#widest)) {
        this.#maximumDelay = Math.max(this.#maximumDelay, this.#widest / this.#octaaf.medium.speed);
      }
    }
    for (const other of this.#near(state)) {
      this.#mayHear(other, state);
      if (!single) continue;
      this.#mayHear(state, other);
      for (const whole of this.#above(other)) this.#mayHear(state, whole);
    }
    if (state.leden.length > 2) {
      for (const naam of state.stands) this.#mayHear(this.#state.get(naam), state);
    }
  }

  #mayHear(solo, other) {
    if (this.#span(solo) === 0) return;
    if (solo.koers || this.#reaches(solo, this.#reach(solo, other))) this.#heard.get(other.naam)?.add(solo);
  }

  // It stands there no more, and reads no one from there.
  #leave(state) {
    if (one(state) && state.within === null && !state.koers) {
      this.#index.get(this.#stretchOf(this.#ground(state).plaats))?.delete(state);
    }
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
    this.#paths = new WeakMap();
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
    const reader = this.#metAs(state);
    for (const whole of this.#above(reader)) this.#hear(reader, whole, true);
    for (const naam in reader.read) {
      const reach = this.#reach(reader, this.#state.get(naam));
      if (reader.read[naam].within && this.#reaches(reader, reach)) reader.read[naam].reach = reach;
    }
    this.#inure(reader);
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
    const bound = this.#octaaf.spectra.every((name) => state.spectra[name].aim !== null) &&
      !(this.#greepZelf(state) > 0);
    let opens = state.kind === GEVOEL ? this.#arrives(this.#state.get(state.within)) : Infinity;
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
    if (state.body === null) return;
    // A holder's pace is its inside's: how fast each there moves, and when what
    // is on its way in it arrives.
    for (const lid of state.leden.map((naam) => this.#state.get(naam))) {
      for (const naam in lid.opens) if (lid.opens[naam] > this.#now) lid.opens[naam] = moved(lid.opens[naam]);
      this.#bent.add(lid);
      this.#waking.add(lid);
    }
  }

  // After every event, once: each Eigen and Zelf it bent travels anew from
  // where it stands; each Relatie of Leden read from what it moved is read
  // again, the innermost first (§II.1, A reading of many at one moment is one
  // reading); those who may hear of any of these read when Stilte opens to
  // them; and each look that moved with it is planned again.
  #settle(runtime) {
    this.#readTijden(runtime);
    if (this.#moved.size > 0) this.#feed(runtime);
    if (this.#stepped.size > 0) {
      for (const [spectrum, state] of this.#stepped) if (state.state === "live") this.#stepGap(state, spectrum, runtime);
      this.#stepped.clear();
    }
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
    if (this.#pulled.size > 0) {
      // A whole pulls by those of its Leden that answer, so they are read first.
      for (const reader of this.#outward(this.#pulled)) this.#reopen(reader);
      this.#pulled.clear();
    }
    for (const state of this.#stirred) {
      for (const reader of this.#heard.get(state.naam) ?? []) this.#hear(reader, state);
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
        const { pending } = spectrum.trajectory;
        if (!pending?.waiting || !this.#moved.has(naam)) continue;
        // Its Trouw may have moved since its last step, and its Marge with it.
        const next = this.#switchRead(state, spectrum);
        if (next?.name !== pending.name) this.#intend(state, spectrum, next, runtime);
        else if (this.#switchMoves(state, spectrum, next).energie <= this.#insideOf(naam)) this.#planSwitch(state, spectrum, runtime);
      }
      const fed = ({ wait, waitNeeds }) => wait === "hunger" && waitNeeds.some((need) => this.#moved.has(need.binding));
      if (Object.values(state.spectra).some(({ motion, zelf }) => fed(motion) || fed(zelf))) this.#bent.add(state);
    }
  }

  // What an event bent travels anew from where it stands: a Solo's Eigen after
  // the Binding it reads, every Zelf after its Trouw, each at its own Tijd. One
  // that nothing moved keeps its course, and its plan with it.
  #bend(state, runtime) {
    if (state.gevoel !== null) this.#sway(state);
    const T = this.#tauOf(state) * state.tijd;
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
      history.push(this.#readTogether(state, motion, terms));
      this.#trim(history);
      this.#stirred.add(state);
      this.#planCrossing(state, spectrum, runtime);
    }
  }

  #readTogether(state, { n, th, wait, version }, terms) {
    const spans = terms.map(({ motion }) => runs(motion));
    const between = [Math.min(...spans.map(([low]) => low)), Math.max(...spans.map(([, high]) => high))];
    return { t0: this.#now, n, th, wait, version, terms, shares: this.#shares(state), between };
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
      spectrum.history = [{ ...this.#readTogether(state, motion, terms), version: null }];
    }
  }

  // Where a Relatie stands on a Spectrum now.
  #eigen(state, { motion, history }) {
    return state.leden.length === 0 || motion.wait !== null
      ? eigenValueAt(motion, this.#now)
      : valueOf(newest(history).terms, this.#now);
  }

  // --- Reciprocation trajectories (Formal Structure §VII) ---------------------

  // A Duo's gap lies between its two sides, their Echoes of each other; every
  // other Relatie's inside it, between its Eigen and its Zelf's Echo of it.
  #gapOf(state, spectrum) {
    if (state.leden.length === 2) {
      const [left, right] = state.leden;
      return state.sides[left].spectra[spectrum.naam].echo - state.sides[right].spectra[spectrum.naam].echo;
    }
    return this.#eigen(state, spectrum) - spectrum.zelfEcho;
  }

  // Every Relatie opens in Zweven, on the side of parity of its first gap.
  // What it holds: its gap and Helling as it last read them; its gap as it last
  // stepped, read or not, and as it stood before the steps of that moment and
  // since when, which its Helling is read over; the side its gap kept; where it
  // froze, and whether a crossing has moved its Bindingen again since; and the
  // switch it waits on.
  #openTrajectory(state) {
    const at = this.#now;
    for (const spectrum of Object.values(state.spectra)) {
      const gap = this.#gapOf(state, spectrum);
      spectrum.trajectory = {
        state: "Zweven",
        read: { gap, helling: null, at },
        gap,
        at,
        before: gap,
        since: at,
        keptSide: sign(gap),
        frozen: null,
        waking: false,
        pending: null,
        version: 0
      };
    }
  }

  #trajectoryView(state, { trajectory }) {
    return {
      state: trajectory.state,
      symbol: TRAJECTORIES[trajectory.state],
      ...trajectory.read,
      thetaLambda: state.waarden.thetaLambda,
      keptSide: trajectory.keptSide,
      frozenGap: trajectory.frozen?.gap ?? null,
      frozenAt: trajectory.frozen?.at ?? null
    };
  }

  // An Echo moves only at its looks, so a gap steps there alone, the steps of
  // one moment read as one: looks a few hairs apart are one moment, and no rate
  // can be read between them. One in Dood steps on unread, until a crossing has
  // woken it.
  #stepGap(state, spectrum, runtime) {
    const { trajectory } = spectrum;
    if (this.#now - trajectory.at > 1024 * this.#hair) {
      // In Leven it stands across at parity, so a gap that ran past parity
      // again, by more than its Marge, keeps the side it ran to.
      if (trajectory.state === "Leven") this.#keepSide(spectrum);
      trajectory.before = trajectory.gap;
      trajectory.since = trajectory.at;
      trajectory.at = this.#now;
    }
    const { before, since, at } = trajectory;
    const gap = trajectory.gap = this.#gapOf(state, spectrum);
    trajectory.keptSide ||= sign(gap);
    if (trajectory.state === "Dood" && !trajectory.waking) return;
    trajectory.read = { gap, helling: gapHelling(before, gap, at - since), at };
    this.#intend(state, spectrum, this.#switchRead(state, spectrum), runtime);
  }

  #keepSide({ trajectory, trouw }) {
    const { gap } = trajectory.read;
    if (passesParity(gap, trajectory.keptSide, trouw)) trajectory.keptSide = sign(gap);
  }

  // The switch its last step brings, as its Trouw and that step stand now.
  #switchRead(state, { trajectory, trouw }) {
    return trajectorySwitch({
      state: trajectory.state,
      previousGap: trajectory.before,
      currentGap: trajectory.read.gap,
      helling: trajectory.read.helling,
      keptSide: trajectory.keptSide,
      frozenGap: trajectory.frozen?.gap,
      thetaLambda: state.waarden.thetaLambda,
      trouw
    });
  }

  // A switch is planned at the moment of the step that brings it, after its
  // crossings. One that waits on Warmte stands while its gap still brings it.
  #intend(state, spectrum, next, runtime) {
    const { trajectory } = spectrum;
    if ((next?.name ?? null) === (trajectory.pending?.name ?? null)) return;
    trajectory.version += 1;
    trajectory.pending = next && { name: next.name, waiting: false };
    if (next) this.#planSwitch(state, spectrum, runtime);
  }

  #planSwitch(state, spectrum, runtime) {
    this.#plan({
      kind: "switch",
      at: this.#now,
      relatie: state.naam,
      spectrum: spectrum.naam,
      version: spectrum.trajectory.version,
      carries: "trajectory"
    }, runtime);
  }

  // Each Drempel a switch crosses is a pole part in its Relatie's own Trouw,
  // and its Energie what the Trouw it moves changes of ε.
  #switchMoves(state, spectrum, { direction, thresholds }) {
    const parts = new Array(thresholds).fill(direction * spectrum.trouw);
    const trouw = learnTrouw(spectrum.trouw, parts, this.#octaaf.waarden.rho, this.#yq);
    return { trouw, energie: this.#trouwHeld(state, spectrum) ? trouw - spectrum.trouw : 0 };
  }

  // A crossing moves the Bindingen of each Relatie the one that crossed is a
  // Lid of, and of each other one its Leden hold; a Solo's one Lid is itself.
  // One of these that froze reads its gap again at its looks from then on.
  #wake(state, name) {
    const wakes = (naam) => {
      const { trajectory } = this.#state.get(naam).spectra[name];
      if (trajectory.state === "Dood") trajectory.waking = true;
    };
    const solo = state.leden.length === 0;
    state.lidVan.forEach(wakes);
    if (solo) wakes(state.naam);
    for (const naam of state.leden) {
      const lid = this.#state.get(naam);
      if (lid.leden.length === 0) wakes(naam);
      for (const held of lid.lidVan) if (held !== state.naam) wakes(held);
    }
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
  // reads by itself and its Partner. What stands within a holder relates within
  // it, and is met from outside as that holder (§XI, One rule at every edge).
  #perceives(reader, other) {
    if (reader.within !== other.within) return false;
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

  // The Solos a reader reads of one: all it is made of, and of a whole it is a
  // Lid of the rest of it, since no Medium lies between a Lid and itself (§II,
  // As one of its own Leden reads it).
  #restOf(reader, other, of = "solos") {
    const [own, all] = [reader[of], other[of]];
    return all.includes(own[0]) ? all.filter((naam) => !own.includes(naam)) : all;
  }

  // What the Medium sets between two: the least Vertraging between those they are
  // met by, of what comes to the one now and of what the other sends it now, and
  // the greatest; all of the one that the Medium carries to the other; and how
  // far they stand apart by its reach. A Relatie of Leden stands where its Leden
  // stand. Within a holder the Medium is that holder, δᵢⱼ = δ⁰ᵢⱼ / t_K.
  #between(reader, other) {
    if (reader.within !== null && reader.within === other.within) {
      const holder = this.#state.get(reader.within);
      const { pace, tijd, waarden: { delta0, pi0 } } = holder;
      const left = this.#steps(holder) - delta0;
      while (pace.length > 1 && pace[1].steps <= left) pace.shift();
      const delay = this.#now - this.#atStep(holder, left);
      return { delay, sends: delta0 / tijd, longest: delay, falls: pi0, far: -Math.log(pi0) };
    }
    const { speed, reach, course } = this.#octaaf.medium;
    let row = this.#gaps.get(reader);
    const known = row?.get(other);
    if (known) return known;
    let least = Infinity;
    let most = 0;
    let falls = 0;
    const rest = this.#restOf(reader, other, "stands");
    for (const from of reader.stands) {
      for (const to of rest) {
        const apart = this.#distance(this.#state.get(from), this.#state.get(to));
        least = Math.min(least, apart);
        most = Math.max(most, apart);
        falls += Math.exp(-apart / reach);
      }
    }
    const between = { delay: least / speed, sends: least / speed, longest: most / speed, falls, far: least / reach };
    if (!course) {
      if (!row) this.#gaps.set(reader, row = new WeakMap());
      row.set(other, between);
    }
    return between;
  }

  // Formal Structure §III, Zin: how much of one reaches its reader on each
  // Spectrum, π̂ᵢⱼ. What acts as one takes in all that reaches it of each that one
  // is met by, so many that each stand past its reach can stand within it
  // together; a Relatie of Leden the share of its Leden that answer it, each by
  // its own Zin, at its own scale.
  #reach(reader, other) {
    if (one(reader)) {
      const { falls } = this.#between(reader, other);
      return this.#each(() => falls);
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
    if (read && one(reader)) return read.reach;
    const reach = this.#reach(reader, other);
    return read && !this.#octaaf.spectra.some((name) => reach[name] > 0) ? read.reach : reach;
  }

  // Those one reads by: what acts as one by itself, a Relatie of Leden by each
  // of its own that reads, by its weight in the whole.
  #readsBy(reader) {
    if (one(reader)) return [[reader, 1]];
    const weights = new Map();
    for (const { naam, weight } of newest(reader.spectra[this.#octaaf.spectra[0]].history).terms) {
      const met = this.#metAs(this.#state.get(naam));
      weights.set(met, (weights.get(met) ?? 0) + weight);
    }
    return [...weights];
  }

  // The ways a reading of one crosses: between each that reads it and each Solo
  // it is made of, each at its own Vertraging (§XIX, What a reading of a whole
  // costs). Each weighs by what the one that reads weighs in its own whole and
  // by how much arrives; only how they compare counts, so that is told from the
  // nearest. Where none of the Leden it reads holds Greep, they weigh alike.
  // Through the Medium, to what reads another as one from outside it, they stay
  // as they are while both stand still.
  #ways(reader, other) {
    const known = this.#paths.get(reader)?.get(other);
    if (known) return known;
    const { terms } = newest(other.spectra[this.#octaaf.spectra[0]].history);
    const rest = this.#restOf(reader, other);
    const alike = terms !== undefined && rest !== other.solos &&
      !terms.some(({ naam, weight }) => weight > 0 && rest.includes(naam));
    const read = rest.map((naam) => {
      const solo = this.#state.get(naam);
      const at = other.solos.indexOf(naam);
      return { solo, at, since: solo.comes ?? -Infinity, levels: this.#levelsRead(reader, other, at) };
    });
    const ways = [];
    let nearest = Infinity;
    for (const [by, share] of this.#readsBy(reader)) {
      for (const { solo, at, since, levels } of read) {
        const { delay, far } = this.#between(by, solo);
        nearest = Math.min(nearest, far);
        ways.push({ by, at, weight: share, delay, far, alike, since, levels });
      }
    }
    if (ways.length > 1) {
      for (const way of ways) way.weight *= Math.exp(nearest - way.far);
    }
    if (one(reader) && reader.within === null && rest === other.solos && !this.#octaaf.medium.course) {
      if (!this.#paths.has(reader)) this.#paths.set(reader, new WeakMap());
      this.#paths.get(reader).set(other, ways);
    }
    return ways;
  }

  // Where each Solo of a whole stands in it, from the outside in: every whole on
  // the way to it, and which of its Leden leads there. One that is a Lid of the
  // whole itself needs none of this. Leden never change, and neither does it.
  #levelsOf(other) {
    let levels = this.#levels.get(other);
    if (levels === undefined) {
      levels = other.solos.map((naam) => {
        const found = [];
        for (let within = other; within.leden.length > 0;) {
          const leden = within.leden.map((each) => this.#state.get(each));
          const k = leden.findIndex(({ solos }) => solos.includes(naam));
          found.push({ within, k, lid: leden[k] });
          within = leden[k];
        }
        return found.length > 1 ? found : null;
      });
      this.#levels.set(other, levels);
    }
    return levels;
  }

  // Formal Structure §II.1, Standing apart: what a whole weighs in a larger one
  // is its own, so each of its Leden brings it, and all of them count by the
  // newest that has reached the reader from any. What the Solo itself weighs
  // comes as its Eigen does, along its own way.
  #levelsRead(reader, other, at) {
    return this.#levelsOf(other)[at]?.map(({ within, k, lid }) => ({
      past: within.spectra[this.#octaaf.spectra[0]].history,
      k,
      delay: lid.leden.length > 0 ? this.#between(reader, lid).delay : null
    })) ?? null;
  }

  // What reaches a reader along those ways at a moment: each Solo on the
  // course it ran, by the weight it held and by how much of it arrives; and
  // where nothing that has arrived holds Greep, all of it alike.
  #arriving(ways, other, name, moment) {
    const { history } = other.spectra[name];
    const parts = ways.map((way) => this.#partOf(heldAt(history, moment - way.delay + this.#hair), way, moment));
    return parts.some(({ weight }) => weight > 0) ? parts : parts.map((part) => ({ ...part, weight: 1 }));
  }

  // What one of the Solos another is made of brings along a way at a moment: a
  // Solo its own course, one of a whole's the course it runs there, by the
  // weight it holds.
  #partOf(entry, way, moment) {
    const motion = entry.terms && entry.wait === null ? entry.terms[way.at].motion : entry;
    return { weight: this.#weighs(entry, way, moment), motion, delay: way.delay, from: moment };
  }

  // What a Solo weighs in what arrives at a moment; and nothing before its first
  // signal has come, where it began since the Veld opened (§II.1, The first
  // motion kept stands for all before it).
  #weighs({ terms }, { at, weight, delay, alike, since, levels }, moment) {
    const left = moment + this.#hair;
    if (since > left - delay) return 0;
    if (!terms || alike) return weight;
    if (levels === null) return weight * terms[at].weight;
    let weighs = weight;
    for (const { past, k, delay: late } of levels) weighs *= heldAt(past, left - (late ?? delay)).shares[k];
    return weighs;
  }

  // When what comes along a way between two moments turns: as each bend of the
  // one read arrives; as a weight moved at a level that comes sooner does; and
  // as the first signal of one that began does.
  #turnsAlong(history, { delay, since, levels }, begins, before) {
    const turns = [begins];
    const arrives = (moment) => {
      if (moment > begins + this.#hair && moment < before) turns.push(moment);
    };
    for (let k = indexAt(history, begins - delay + this.#hair); k < history.length && history[k].t0 + delay < before; k += 1) {
      arrives(history[k].t0 + delay);
    }
    const own = turns.length;
    arrives(since + delay);
    for (const { past, delay: late } of levels ?? []) {
      if (late === null || late === delay) continue;
      for (let k = past.length - 1; k > 0 && past[k].t0 + late > begins; k -= 1) {
        const { shares } = past[k - 1];
        if (past[k].shares.some((share, lid) => share !== shares[lid])) arrives(past[k].t0 + late);
      }
    }
    return turns.length > own ? turns.sort((a, b) => a - b) : turns;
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
  // What had left that one when its reader last heard of it was searched then,
  // so a Solo that stands still searches only what leaves it from now on.
  #turns(reader, other, read) {
    const { shown } = read;
    const { sends, longest } = this.#between(reader, other);
    // Within a holder whose own Tijd moved since, each stretch of what comes is
    // read as it comes.
    const within = reader.within === null ? null : this.#state.get(reader.within);
    const holder = within?.pace.length > 1 ? within : null;
    const comes = (past) => (holder ? this.#asItComes(holder, past) : past);
    const delay = holder ? 0 : sends;
    const from = this.#now - delay + this.#hair;
    const still = one(reader) && !reader.koers && !other.koers;
    const begins = read.heard && still ? this.#now + sends : this.#now;
    const oldest = begins - (holder ? 0 : longest);
    read.heard = true;
    let ways = null;
    let first = Infinity;
    const turned = (past, turns) => {
      for (let k = indexAt(past, from); k < past.length; k += 1) {
        if (turns(past[k])) return Math.max(from, past[k].t0) + delay;
      }
      return Infinity;
    };
    for (const name of this.#octaaf.spectra) {
      const history = comes(other.spectra[name].history);
      const [side, n, aims] = shown[name];
      first = Math.min(
        first,
        turned(history, (entry) => entry.n !== +n),
        turned(comes(other.spectra[name].aimHistory), (entry) => (entry.naam === reader.naam) !== (aims === "1"))
      );
      const { th } = reader.spectra[name].motion;
      const stays = this.#staysOn(history, th, oldest);
      if (stays === null) {
        ways ??= holder ? [{ at: 0, weight: 1, delay: 0, since: -Infinity, levels: null }] : this.#ways(reader, other);
        first = Math.min(first, this.#passesDrempel(history, th, +side, ways, begins, first));
      } else if (stays !== +side) {
        first = Math.min(first, begins);
      }
    }
    return first;
  }

  // The side of the reader's own Drempel that all that reaches it of another
  // from a moment on stands on, whichever way it comes; or none, where it runs
  // across it.
  #staysOn(history, th, oldest) {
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

  // What a kept past of a whole ran between from a moment on: each Solo of it on
  // its course, and what each of them, and each of its own Leden, weighed. Read
  // from the newest back, and no further than any reader of it asks.
  #rangeOf(past, since) {
    let range = this.#ranges.get(newest(past));
    if (range?.past !== past) {
      const { terms, shares } = newest(past);
      const none = () => [Infinity, -Infinity];
      range = { past, from: past.length, courses: terms.map(none), weights: terms.map(none), shares: shares.map(none) };
      this.#ranges.set(newest(past), range);
    }
    const widen = (span, low, high) => {
      if (low < span[0]) span[0] = low;
      if (high > span[1]) span[1] = high;
    };
    while (range.from > 0 && !(past[range.from]?.t0 <= since)) {
      range.from -= 1;
      const entry = past[range.from];
      const { terms, shares } = entry;
      for (let k = 0; k < terms.length; k += 1) {
        const [low, high] = runs(entry.wait === null ? terms[k].motion : entry);
        widen(range.courses[k], low, high);
        widen(range.weights[k], terms[k].weight, terms[k].weight);
      }
      for (let k = 0; k < shares.length; k += 1) widen(range.shares[k], shares[k], shares[k]);
    }
    return range;
  }

  // Whether what reaches a reader of a whole from a moment on falls short of the
  // other side of a level, though each Solo of it came at the end of its course
  // and by the weight that bring it furthest there. So most of what never passes
  // is told from what has to be walked.
  #fallsShort(history, level, side, ways, begins) {
    if (newest(history).terms === undefined) return false;
    const from = begins + this.#hair;
    const since = from - ways.reduce((most, { delay }) => Math.max(most, delay), 0);
    const { courses, weights } = this.#rangeOf(history, since);
    let most = 0;
    let whole = 0;
    for (const { at, weight, delay, alike, since: began, levels } of ways) {
      let [least, greatest] = alike ? [1, 1] : weights[at];
      if (!alike && levels !== null) {
        [least, greatest] = [1, 1];
        for (const { past, k } of levels) {
          const [low, high] = this.#rangeOf(past, since).shares[k];
          least *= low;
          greatest *= high;
        }
      }
      const across = side === 1 ? level - courses[at][0] : courses[at][1] - level;
      // What has not come yet weighs nothing.
      if (across > 0) most += weight * greatest * across;
      else if (began <= from - delay) most += weight * least * across;
      whole += weight * greatest;
    }
    return most <= -2e-9 * whole * Math.max(1, Math.abs(level));
  }

  // The first moment, between two given, at which what reaches a reader of
  // another passes the reader's own Drempel on a Spectrum. What comes along
  // each way runs one course from one moment to the next that moved it; a
  // stretch over which all of it together cannot come across holds no
  // passing, and any other is halved, the nearer half first, so each way is
  // walked once.
  #passesDrempel(history, level, side, ways, begins, before) {
    if (!(begins < before)) return Infinity;
    if (ways.length > 1 && this.#fallsShort(history, level, side, ways, begins)) return Infinity;
    const moments = [begins];
    const comes = ways.map((way) => {
      const { delay } = way;
      const parts = [];
      let k = indexAt(history, begins - delay + this.#hair);
      for (const from of this.#turnsAlong(history, way, begins, before)) {
        const left = from - delay + this.#hair;
        while (k + 1 < history.length && history[k + 1].t0 <= left) k += 1;
        const part = this.#partOf(history[k], way, from);
        const last = parts[parts.length - 1];
        if (last && last.motion === part.motion && last.weight === part.weight) continue;
        // One that came to stand after what reaches its reader now left it is
        // read as it came to stand, and moves from when that arrives.
        const { motion } = part;
        if (motion.wait === null && motion.t0 > left) part.motion = { ...motion, target: motion.x0 };
        moments.push(from);
        parts.push(part);
      }
      return { parts, at: 0 };
    });
    if (!this.#mayCross(comes, level, side, begins, before)) return Infinity;
    const starts = Float64Array.from(moments).sort().filter((at, k, all) => k === 0 || at !== all[k - 1]);
    const ranges = [starts.length, 0];
    while (ranges.length > 0) {
      const first = ranges.pop();
      const last = ranges.pop();
      const start = starts[first];
      const end = starts[last] ?? before;
      if (!this.#mayCross(comes, level, side, start, end)) continue;
      if (last - first > 1) {
        const middle = (first + last) >> 1;
        ranges.push(last, middle, middle, first);
        continue;
      }
      const terms = comes.map(({ parts, at }) => parts[at]);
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
    for (const come of comes) {
      const { parts } = come;
      while (come.at + 1 < parts.length && parts[come.at + 1].from <= start) come.at += 1;
      let best = -Infinity;
      let heaviest = 0;
      for (let k = come.at; k < parts.length; k += 1) {
        const { from, weight, motion, delay } = parts[k];
        if (k > come.at && from >= end) break;
        const until = k + 1 < parts.length ? Math.min(end, parts[k + 1].from) : end;
        const one = eigenValueAt(motion, Math.max(start - delay, from - delay, motion.t0));
        const two = eigenValueAt(motion, Math.max(until - delay, motion.t0));
        best = Math.max(best, weight * towards * ((towards * one > towards * two ? one : two) - level));
        if (weight > heaviest) heaviest = weight;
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
      const beside = this.#pull(reader, other, this.#each(() => 1));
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
    const delay = this.#between(reader, other).sends;
    if (!elsewhere && planned - delay <= this.#now) return;
    const read = reader.read[naam];
    const live = other.state === "live";
    const perceives = live && this.#perceives(reader, other);
    if (live && !perceives && read?.within) {
      // It stands in a whole now, which its reader reads as one from its first
      // look at that whole, and until then reads this one as it knew it. Where
      // it reads that whole already, this one is read apart no more.
      const reads = [...this.#above(other)].some((whole) => whole.naam in reader.read);
      this.#opensAt(reader, naam, reads ? this.#now : Infinity);
      read.heard = false;
      return;
    }
    const reach = perceives ? this.#reach(reader, other) : null;
    const within = perceives && this.#reaches(reader, reach);
    const whole = !one(reader);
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
      // Its pull is read again after every event that moves what it is used to,
      // so here only where the other moved, or stood hidden in a whole.
      const moved = elsewhere || reader.koers || read.heard === false;
      const turned = (whole && this.#octaaf.spectra.some((name) => reach[name] !== read.reach[name])) ||
        (moved && this.#pullTurned(reader, read, this.#pull(reader, other, reach)));
      if (turned) opens = Math.min(opens, comes(delay));
      if (opens > this.#now) opens = Math.min(opens, this.#turns(reader, other, read));
    }
    this.#opensAt(reader, naam, opens);
  }

  // Stilte opens towards one at a moment, or not at all: where that moves, its
  // reader's next look is planned again.
  #opensAt(reader, naam, opens) {
    if ((reader.opens[naam] ?? Infinity) === opens) return;
    if (opens === Infinity) delete reader.opens[naam];
    else reader.opens[naam] = opens;
    this.#waking.add(reader);
  }

  // One it holds a Relatie with is held by that Relatie, read or not: until a
  // look reads it, its reader knows it by that Relatie's own side alone.
  #acquaint(reader, other) {
    reader.read[other.naam] ??= {
      within: false,
      reach: this.#reach(reader, other),
      way: this.#between(reader, other).sends,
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
    this.#inure(reader);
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
    const felt = state.kind === GEVOEL ? this.#register(state, runtime) : [];
    const view = this.#view(state);
    const other = this.#owedLook(state, view);
    state.due = this.#now + this.#step(state);
    if (other === null && felt.length === 0) return null;
    const met = other !== null && this.#take(state, other, view, runtime);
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
      this.#inure(state);
      runtime.emit("change", {
        relatie: state.naam,
        what: { quantity: "Gewenning", rule: "fade", factor: 1 - kZ }
      });
    }
    this.#gatherRouw(state);
    this.#readAims(state, runtime);
    if (met) this.#answer(state, other, runtime);
    return { at: other?.naam ?? null, ...(felt.length > 0 ? { felt } : {}) };
  }

  // Formal Structure §IV, Waarneming: each one towards whom Stilte stands open
  // draws χᵢⱼ / Σₖ χᵢₖ of a look, χᵢⱼ = Σ_C Dᵢ,C·π̂ᵢⱼ·ζᵢⱼ·wᵢ,C, and none draws
  // any beside them.
  #view(reader) {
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
        if (reader.read[naam]) reader.read[naam].heard = false;
        continue;
      }
      const used = this.#used(reader, other);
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
    return { shares, total };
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
  #take(reader, other, { shares, total }, runtime) {
    const { naam } = other;
    const left = this.#left(reader, other);
    this.#opensAt(reader, naam, Infinity);
    this.#waking.add(reader);
    const reach = this.#reach(reader, other);
    const watched = this.#feeling > 0 && this.#octaaf.aandacht ? this.#each((name) => this.#aandacht(reader, name).gain) : null;
    if (
      (other.endedAt ?? Infinity) <= left ||
      (other.state === "live" && !this.#perceives(reader, other)) ||
      !this.#reaches(reader, reach)
    ) {
      // Beyond reach, or ended, too little of it arrives for a Vermenigvuldiging
      // to form: the look takes nothing of it in.
      this.#loses(reader, other);
      if (watched) this.#unwatched(reader, other, watched);
      if (other.state === "live") this.#hear(reader, other);
      return false;
    }
    const first = reader.read[naam] === undefined;
    const relation = this.#relation(reader, other);
    // A whole reads by its Leden: each of them reads that one here too, at its
    // own Vertraging, as at a look of its own (§II, One it knows).
    if (!one(reader)) {
      for (const [met] of this.#readsBy(reader)) {
        this.#take(met, other, { shares: [{ other, value: 1, kleur: null }], total: 1 }, runtime);
      }
    }
    const read = this.#takeDown(reader, other, relation, reach);
    if (watched) this.#unwatched(reader, other, watched);
    // An Echo closes at the pace of all the looks that serve it: the share of
    // its reader's own looks that go to this one and to those it knows alike.
    const alike = shares.reduce((sum, share) =>
      share.other === other || share.kleur === read.kleur ? sum + share.value : sum, 0);
    const pace = total > 0 ? reader.waarden.lam0 * reader.tijd * alike / total : 0;
    this.#serve(reader, other, relation, pace, runtime);
    this.#inure(reader);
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
  #takeDown(reader, other, relation, reach = this.#reach(reader, other)) {
    const pull = this.#pull(reader, other, reach);
    const ways = this.#ways(reader, other);
    const arrives = this.#each((name) => this.#arriving(ways, other, name, this.#now));
    const parts = arrives[this.#octaaf.spectra[0]];
    const colour = this.#octaaf.waarden.beta *
      (this.#depth(reader) - this.#depthArriving(other, ways, parts, this.#now));
    const distortion = this.#distortion(reader, other, relation, ways, parts);
    const echo = this.#each((name) =>
      valueOf(arrives[name], this.#now) + colour + distortion * this.#noise.normal());
    const shown = this.#shown(reader, other, arrives);
    reader.read[other.naam] = {
      at: this.#now,
      within: true,
      reach,
      way: this.#between(reader, other).sends,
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
    const solo = one(reader);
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
        if (holds?.leden.length === 2) {
          this.#stepped.set(holds.spectra[name], holds);
          if (pole(before.echo, th) !== pole(each.echo, th)) this.#bent.add(reader);
        }
      }
      kept.lastLook = this.#now;
      delete kept.unread;
      if (kept.told) this.#holdsTold(reader, kept, of, holds.naam);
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

  // The Drempels one reads by on each Spectrum: its own, and its Leden's at
  // every level (§VI, Kleur).
  #cutsOf(reader) {
    let cuts = this.#cuts.get(reader);
    if (!cuts) {
      const leden = reader.leden.map((naam) => this.#cutsOf(this.#state.get(naam)));
      cuts = this.#each((name) => [reader.spectra[name].motion.th, ...leden.flatMap((lid) => lid[name])]);
      this.#cuts.set(reader, cuts);
    }
    return cuts;
  }

  // The Kleur a reader reads a thing in, how many of those Drempels it stands
  // past on each Spectrum, all together; what it has not read has none.
  #kleurOf(reader, at) {
    const cuts = this.#cutsOf(reader);
    let kleur = "";
    for (const name of this.#octaaf.spectra) {
      const value = at(name);
      let past = 0;
      for (const th of cuts[name]) if (value > th) past += 1;
      kleur += kleur === "" ? past : `.${past}`;
    }
    return kleur;
  }

  #kleur(reader, kept) {
    return kept.unread ? null : this.#kleurOf(reader, (name) => kept.spectra[name].echo);
  }

  // All its form keeps that fades: its own side of each Relatie, and its
  // readings of Vreemdelingen, or, a Gevoel's, of each cause it knows. A
  // Rouw's never does, and a Relatie of Leden keeps none of its own beside its
  // Leden's; what a holder keeps, its body keeps as that one.
  #fading(state) {
    if (!one(state)) return [];
    return [...this.#sidesHeld(state), ...Object.values(state.kept)];
  }

  #sidesHeld(state) {
    return state.lidVan.map((naam) => this.#side(this.#state.get(naam), state.naam));
  }

  // All its form keeps of those it reads, a Rouw's among it, read together by
  // Kleur. What a Gevoel knows its causes by is no reading of its Partner.
  #heldOf(solo) {
    const held = new Map();
    const form = solo.kind === GEVOEL ? this.#sidesHeld(solo) : this.#fading(solo);
    for (const kept of [...form, ...solo.rouw]) {
      const kleur = this.#kleur(solo, kept);
      if (kleur === null) continue;
      let sum = held.get(kleur);
      if (!sum) held.set(kleur, sum = this.#each(() => ({ Z: 0, z: 0 })));
      for (const name of this.#octaaf.spectra) {
        sum[name].Z += Math.abs(kept.spectra[name].Z);
        sum[name].z += Math.abs(kept.spectra[name].z);
      }
    }
    return held;
  }

  // What it is used to of one, Ẑᵢⱼ and ẑᵢⱼ: over the Relatie between them and
  // everything it knows that one by, as its last look at that one read it; of
  // a Relatie of Leden, its Leden's read together, as its Eigen is. It is read
  // once, and kept until its form moves.
  #used(reader, other) {
    let row = this.#uses.get(reader);
    if (!row) this.#uses.set(reader, row = new Map());
    let used = row.get(other);
    if (!used) row.set(other, used = this.#usedTo(reader, other, row));
    return used;
  }

  #usedTo(reader, other, row) {
    if (!one(reader)) {
      const shares = this.#shares(reader);
      const sum = this.#each(() => ({ Z: 0, z: 0 }));
      reader.leden.forEach((naam, k) => {
        const used = this.#used(this.#state.get(naam), other);
        for (const name of this.#octaaf.spectra) {
          sum[name].Z += shares[k] * used[name].Z;
          sum[name].z += shares[k] * used[name].z;
        }
      });
      return sum;
    }
    let held = row.get(reader);
    if (!held) row.set(reader, held = this.#heldOf(reader));
    const kleur = reader.read[other.naam]?.kleur ?? null;
    const known = held.get(kleur) ?? this.#nothing;
    const relation = this.#relation(reader, other);
    if (relation === null) return known;
    const own = this.#side(relation, reader.naam);
    if (this.#kleur(reader, own) === kleur) return known;
    return this.#each((name) => ({
      Z: known[name].Z + Math.abs(own.spectra[name].Z),
      z: known[name].z + Math.abs(own.spectra[name].z)
    }));
  }

  // Formal Structure §III, Zin: its pull at one on each Spectrum, Dᵢ·π̂ᵢⱼ·ζᵢⱼ.
  #pull(reader, other, reach = this.#reachRead(reader, other)) {
    const used = this.#used(reader, other);
    return this.#each((name) => zinStrength({
      trek: reader.waarden.D,
      reach: reach[name],
      gewenning: used[name].Z,
      diepte: used[name].z,
      decay: this.#octaaf.waarden.zeta
    }));
  }

  // What one is used to has moved, and with it what each whole that reads by it
  // is used to: each reads its own pulls again once the event is done.
  #inure(state) {
    for (const each of [state, ...this.#above(state)]) {
      this.#uses.delete(each);
      this.#pulled.add(each);
    }
  }

  // Where its own pull at one, as it holds that one, has passed θ_A since it
  // last read it, that turn is new to it too, and to each whole that reads by
  // it (§IV, What is new of one). One that stands hidden in a whole shows it
  // once it has come out. Of one that moves, or was set down elsewhere since,
  // how far apart it passes moves with what its reader is used to, and is read
  // again.
  #reopen(reader) {
    if (reader.state !== "live") return;
    for (const naam in reader.read) {
      const read = reader.read[naam];
      const other = this.#state.get(naam);
      const at = this.#pull(reader, other);
      if (read.within && this.#pullTurned(reader, read, at)) {
        if (other.state === "live" && !this.#perceives(reader, other)) read.heard = false;
        else this.#opensAt(reader, naam, Math.min(this.#now, reader.opens[naam] ?? Infinity));
      } else if (
        read.within && one(reader) && this.#perceives(reader, other) &&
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
    const answers = (name) => read.within && at[name] > reader.waarden.thetaA;
    if (this.#octaaf.spectra.every((name) => answers(name) === read.answers[name])) return;
    read.answers = this.#each(answers);
    this.#answered(reader, other);
  }

  #answered(lid, other) {
    for (const naam of lid.lidVan) {
      const whole = this.#state.get(naam);
      if (whole.state !== "live" || whole === other) continue;
      if (!(other.naam in whole.read) && !(other.state === "live" && this.#perceives(whole, other))) continue;
      this.#heard.get(other.naam)?.add(whole);
      this.#hear(whole, other);
      if (whole.read[other.naam]) this.#answersBy(whole, other, this.#pull(whole, other));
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
    const pulls = Object.keys(reader.read)
      .map((naam) => this.#state.get(naam))
      .filter((other) => !this.#overlap(reader, other))
      .map((other) => ({ other, at: this.#pull(reader, other) }));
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
      if (state.leden.length !== 2) this.#stepped.set(spectrum, state);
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
      this.#inure(state);
    }
    for (const spectrum of Object.values(state.spectra)) {
      this.#wear(state, spectrum, elapsed, runtime);
    }
    if (state.gevoel !== null) {
      this.#sway(state);
      for (const spectrum of Object.values(state.spectra)) this.#foresee(state, spectrum);
    }
    this.#after(state, runtime, stood);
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
      tauM: this.#tauOf(state),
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
    this.#feel(state, spectrum.naam, [{ binding: state.naam, energie: T }]);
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

  // Formal Structure §VII, The switches: a switch is a crossing of the
  // Relatie itself, at θ_λ, at parity or at both, and its Vonk its own. Where
  // its Warmte cannot pay a Winst it waits, its poles as they stood, and goes
  // on reading its gap at its looks.
  #switch(state, event, runtime) {
    const spectrum = state.spectra[event.spectrum];
    const { trajectory } = spectrum;
    if (trajectory.version !== event.version) return false;
    const next = this.#switchRead(state, spectrum);
    if (next?.name !== trajectory.pending?.name) {
      // A crossing taken before it at this moment moved its Marge.
      this.#intend(state, spectrum, next, runtime);
      return false;
    }
    if (!next) return false;
    this.#trade(state, runtime);
    const { trouw, energie } = this.#switchMoves(state, spectrum, next);
    const { name, from, to, direction, thresholds } = next;
    if (energie > this.#insideOf(state.naam)) {
      this.#hungry.add(state.naam);
      if (trajectory.pending.waiting) return false;
      trajectory.pending.waiting = true;
      runtime.emit("wait", {
        relatie: state.naam,
        spectrum: spectrum.naam,
        what: {
          cause: "hunger", direction, which: "trajectory", switch: name,
          needs: [{ binding: state.naam, energie }]
        }
      });
      return false;
    }
    const stood = this.#each((naam) => state.spectra[naam].trouw);
    const before = { trouw: spectrum.trouw, leeg: spectrum.leeg };
    const parts = energie === 0
      ? []
      : Array.from({ length: thresholds }, () => ({ binding: state.naam, energie: energie / thresholds }));
    this.#wake(state, spectrum.naam);
    this.#keepSide(spectrum);
    const { gap, helling, at } = trajectory.read;
    // The step that brought it brings no other.
    Object.assign(trajectory, {
      state: to,
      before: gap,
      since: at,
      frozen: to === "Dood" ? { gap, at } : null,
      waking: false,
      pending: null,
      version: trajectory.version + 1
    });
    if (trouw !== before.trouw) this.#setTrouw(state, spectrum, trouw);
    this.#pacedBy(state);
    runtime.emit("vonk", {
      relatie: state.naam,
      spectrum: spectrum.naam,
      what: { switch: name, direction, parts }
    });
    for (const part of parts) this.#bookPart(part.binding, part.energie, runtime);
    this.#feel(state, spectrum.naam, [{ binding: state.naam, energie }]);
    if (energie > 0 && this.#octaaf.start) this.#bear(state, spectrum.naam, runtime);
    this.#increment("switch");
    this.#change(runtime, state, spectrum, "Trajectory", from, to);
    this.#change(runtime, state, spectrum, "Trouw", before.trouw, spectrum.trouw);
    this.#change(runtime, state, spectrum, "Leeg", before.leeg, spectrum.leeg);
    this.#after(state, runtime, stood);
    return {
      what: { switch: name, from, to, symbol: TRAJECTORIES[to], direction, gap, helling, parts }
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
    const carries = (value) => direction * (value - motion.th) > 0;
    const stands = binding();
    if (!carries(stands)) return waitAt("balans", {});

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
    const taken = binding();
    if (!carries(taken)) return waitAt("balans", {});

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
    this.#wake(state, spectrum.naam);
    const what = { direction, which, parts: vonk };
    if (this.#feeling > 0 && state.within === null) {
      const cause = own && state.gevoel !== null ? this.#causeOf(state, spectrum, direction, taken - stands) : { who: state.naam };
      if (state.gevoel !== null) what.cause = cause.who;
      this.#feel(state, spectrum.naam, vonk, cause);
      for (const pair of pairs) this.#tell(pair, state, spectrum.naam, vonk);
    }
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
    return Object.values(state.spectra).some(crossingHungers);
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
        this.#feel(state, spectrum.naam, [{ binding: wait.binding, energie: actual }]);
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
    const solo = one(reader);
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
  // which forms beside it, its Trouw at y⁰, unless it stands already. A holder
  // is met as one, so none joins its body and its Gevoel.
  #bondOfAll(whole, newcomer, runtime) {
    if (one(whole) || this.#byLeden.has(keyOf([...whole.leden, newcomer.naam]))) return [];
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
        this.#inure(lid);
      }
      this.#bent.add(state);
      this.#stirred.add(state);
      this.#waking.add(state);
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
      const part = { of: ZELF_ROUW, endedAt: this.#now, until: this.#now, lastLook: this.#now, spectra: Object.create(null) };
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
  // nothing where they differ by no more than arithmetic loses. A holder's
  // Gevoel ends with it, so none of its Leden is left standing apart.
  #lack(state) {
    if (state.gevoel !== null) return 0;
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
      .filter(([rest]) => !one(rest))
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
    // A Gevoel holds only through its holder, so it ends with that one (§III).
    const ending = [...new Set(parting.flatMap((relation) => [relation, ...this.#above(relation)])
      .flatMap((relation) => (relation.gevoel === null ? [relation] : [this.#state.get(relation.gevoel), relation])))];
    const partsOf = () => ending.flatMap((relation) => Object.values(relation.spectra)
      .map((spectrum) => ({ binding: relation.naam, spectrum: spectrum.naam, energie: -this.#bindingEnergieOf(relation, spectrum) }))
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
    // Relatie that one itself. What a holder kept, its body kept for it, and
    // where that one lives on it keeps it still (§II, Gewenning and Diepte).
    const keepers = new Map();
    for (const relation of ending) {
      for (const naam of relation.leden) {
        const lid = this.#state.get(naam);
        const keeper = names.has(naam) && lid.body !== null ? this.#state.get(lid.body) : lid;
        if (names.has(keeper.naam)) continue;
        const lost = this.#readIn(relation, naam);
        this.#keepRouw(keeper, lid, lost, relation, relation === state ? stood : null);
        if (!keepers.has(keeper)) keepers.set(keeper, []);
        keepers.get(keeper).push(lost);
      }
    }
    for (const relation of ending) {
      if (relation.leden.length === 0) this.#restZelfRouw(relation, relation === state ? stood : null);
    }

    const parts = partsOf();
    runtime.emit(cause, {
      relatie: state.naam,
      what: { ended: [...names], parts, ...(lack > 0 ? { paid: lack } : {}) }
    });
    for (const part of parts) this.#bookPart(part.binding, part.energie, runtime);

    for (const relation of ending) {
      relation.state = "ended";
      relation.endedAt = now;
      if (relation.kind === GEVOEL) this.#feeling -= 1;
    }
    if (this.#feeling > 0) {
      this.#feelEnding(parts, names);
      this.#mourn(names);
    }
    for (const relation of ending) {
      const warmte = this.#insideOf(relation.naam);
      const leden = relation.leden.map((naam) => this.#state.get(naam));
      const heirs = leden.filter((lid) => lid.state === "live");
      this.#inside.get(relation.naam).add(-warmte);
      for (const heir of heirs) {
        this.#takesWarmte(heir.naam, warmte / heirs.length);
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
    for (const relation of ending) {
      if (relation.body === null) continue;
      const [body, gevoel] = [relation.body, relation.gevoel].map((naam) => this.#state.get(naam));
      // What stood in it stands in it no more, its Gevoel where it ended.
      gevoel.plaats = this.#plaatsOf(gevoel);
      body.within = gevoel.within = null;
      if (body.state === "live") this.#standsAlone(body, relation);
    }

    for (const relation of this.#singles()) {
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
      this.#inure(keeper);
    }
    return true;
  }

  // A body whose holder has ended goes on by itself, met on its own from now, and
  // keeps what it read and lost for that one, by its own Kleur.
  #standsAlone(body, holder) {
    this.#cuts.delete(body);
    for (const kept of Object.values(holder.kept)) {
      const kleur = this.#kleur(body, kept);
      if (kleur !== null) this.#keepAs(body.kept, kleur, kept);
    }
    body.rouw.push(...holder.rouw.filter(({ of }) => of !== ZELF_ROUW));
    this.#enter(body);
    for (const other of this.#near(body)) {
      for (const each of [other, ...this.#above(other)]) this.#hear(body, each);
    }
  }

  // Formal Structure §XIII: a Rouw keeps its keeper's Echo, Gewenning and
  // Diepte of the one it lost, and the Trouw their Relatie held, re-homed to
  // the keeper alone. The lost one's last signal is where it stood then. A
  // Relatie of Leden keeps the Echo and the Trouw, and the rest in its Leden.
  #keepRouw(keeper, lid, lost, relation, stood) {
    const side = this.#side(relation, lid.naam);
    keeper.rouw.push({
      of: lost.naam,
      endedAt: this.#now,
      until: this.#now + this.#between(lid, lost).sends,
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
  // signal are read together, weighed by their Trouw. What a holder's Zelf bound
  // as it formed that Zelf keeps, and every other its body: two keepers (§II,
  // Diepte).
  #gatherRouw(state) {
    if (state.rouw.length < 2) return;
    const alike = (one, other) => this.#kleur(state, one) === this.#kleur(state, other) &&
      (state.body === null || (one.of === ZELF_ROUW) === (other.of === ZELF_ROUW)) &&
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
      if (first.of !== rouw.of) first.of = `${first.of} + ${rouw.of}`;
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
            z: kept.z + (own ? this.#formDepth(state, [name]) : 0),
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

  // --- Gevoel and Aandacht (Formal Structure §VIII) ----------------------------

  // Who feels it: what one would register is felt by its own Gevoel or, where it
  // holds none, by each of its Leden that stands across there, at every level.
  #feelers(state, name, found = []) {
    if (state.gevoel !== null) {
      if (state.state === "live") found.push(state);
      return found;
    }
    for (const naam of state.leden) {
      const lid = this.#state.get(naam);
      if (lid.spectra[name].motion.n === 1) this.#feelers(lid, name, found);
    }
    return found;
  }

  // Each part of a Vonk of one is held at once by those that feel by it: by a
  // holder that crossed, as its own, laid to what carried it across; by one that
  // stands across in a whole that crossed, wore or switched, laid to that whole.
  // What a holder's own Leden cross is its travel, and felt by none.
  #feel(state, name, parts, { who, reading } = { who: state.naam }) {
    if (this.#feeling === 0 || state.within !== null) return;
    for (const holder of this.#feelers(state, name)) {
      for (const { binding, energie } of parts) {
        if (energie !== 0) this.#carry(holder, state, { spectrum: name, binding, energie, cause: holder === state ? who : state.naam }, reading);
      }
    }
  }

  // Another's crossing its Partner holds from the look that read it: until then
  // it stands told on that one's side. Where it crossed back before, neither
  // crossing was ever read.
  #tell(duo, state, name, vonk) {
    const side = this.#side(duo, this.#partner(duo, state.naam).naam);
    const { n } = state.spectra[name].motion;
    side.told ??= Object.create(null);
    if (name in side.told && side.told[name].n !== n) delete side.told[name];
    else side.told[name] = { n, at: this.#now, energie: vonk.find(({ binding }) => binding === duo.naam)?.energie ?? 0 };
  }

  // By its Echo of that one's pole it knows it has read that crossing; where
  // their Relatie ends first, that leaves its Binding at once.
  #holdsTold(reader, side, other, binding, ends = false) {
    for (const [name, { n, at, energie }] of Object.entries(side.told)) {
      const read = at <= this.#left(reader, other) && pole(side.spectra[name].echo, other.spectra[name].motion.th) === n;
      if (!read && !ends) continue;
      delete side.told[name];
      if (energie === 0) continue;
      for (const holder of this.#feelers(reader, name)) this.#carry(holder, reader, { spectrum: name, binding, energie, cause: other.naam });
    }
    if (Object.keys(side.told).length === 0) delete side.told;
  }

  // An ending leaves every sum it stood in at once, so each that stood across in
  // what ends holds it from that moment: laid to the Lid that ended, or to that
  // Relatie where it ended or parted by itself.
  #feelEnding(parts, names) {
    for (const naam of names) {
      const { leden, sides } = this.#state.get(naam);
      for (const lid of leden) {
        if (sides[lid].told) this.#holdsTold(this.#state.get(lid), sides[lid], this.#readIn(this.#state.get(naam), lid), naam, true);
      }
    }
    for (const { binding, spectrum, energie } of parts) {
      const relation = this.#state.get(binding);
      if (relation.leden.length === 0 || relation.gevoel !== null) continue;
      const cause = relation.leden.find((naam) => names.has(naam)) ?? binding;
      for (const holder of this.#feelers(relation, spectrum)) this.#carry(holder, relation, { spectrum, binding, energie, cause });
    }
  }

  // What a holder holds of a Vonk goes to its Gevoel through that holder, its
  // Medium, in steps of that one's own Tijd: with where it reads the cause then,
  // or last read it, where that one is gone, and by how much the Aandacht on the
  // one that would register it makes it grow.
  #carry(holder, focal, part, last = null) {
    const cause = this.#state.get(part.cause);
    holder.coming.push({
      ...part,
      gain: this.#aandacht(focal, part.spectrum).gain,
      reading: this.#each((name) =>
        (cause && this.#readsAs(holder, cause, name)) ?? last?.[name] ?? holder.spectra[name].zelfEcho),
      step: this.#steps(holder) + holder.waarden.delta0
    });
    this.#waking.add(this.#state.get(holder.gevoel));
  }

  // When the first of what is on its way to its Gevoel arrives.
  #arrives(holder) {
    return holder.coming.length > 0 ? this.#atStep(holder, holder.coming[0].step) : Infinity;
  }

  // Where one reads a cause: itself by its self-Echo; a whole it is a Lid of as
  // one, by that and its Echo of the rest together, each by the Greep it gives
  // (§II, As one of its own Leden reads it); a Partner by its Echo of it, any
  // other by its last reading; and what it reads by none of these, as a whole it
  // is a Lid of reads it.
  #readsAs(state, cause, name, duo = this.#pair(state, cause)) {
    const own = state.spectra[name].zelfEcho;
    if (cause === state) return own;
    if (cause.leden.includes(state.naam)) {
      const side = this.#side(cause, state.naam);
      if (side.unread) return own;
      const [greep, ...rest] = [state.naam, ...cause.leden.filter((naam) => naam !== state.naam)]
        .map((naam) => this.#greep(this.#state.get(naam)));
      const all = rest.reduce((sum, each) => sum + each, greep);
      const share = all > 0 ? greep / all : 1 / cause.leden.length;
      return share * own + (1 - share) * side.spectra[name].echo;
    }
    const side = duo && this.#side(duo, state.naam);
    if (side && !side.unread) return side.spectra[name].echo;
    const read = state.read[cause.naam]?.echo?.[name];
    if (read !== undefined) return read;
    for (const naam of state.lidVan) {
      const reads = this.#readsAs(this.#state.get(naam), cause, name);
      if (reads !== null) return reads;
    }
    return null;
  }

  // At its first look after they came, a Gevoel registers each part its holder
  // carried to it, one by one.
  #register(gevoel, runtime) {
    const holder = this.#state.get(gevoel.within);
    const by = this.#steps(holder);
    const reached = by + 1024 * Number.EPSILON * Math.max(1, Math.abs(by));
    const felt = [];
    while (holder.coming.length > 0 && holder.coming[0].step <= reached) {
      const part = holder.coming.shift();
      felt.push(this.#feels(gevoel, holder, part, runtime));
      if (part.last) this.#lose(gevoel, part.cause);
    }
    if (felt.length > 0) {
      this.#bent.add(gevoel);
      this.#deepen(gevoel);
      this.#inure(gevoel);
    }
    return felt;
  }

  // What is felt of a part is what the look at it brings beyond what the Gevoel
  // is used to of its cause, on that Spectrum and that way: felt = π·ν(π), π what
  // its Waarneming takes in of the part, its size as this look reads it, by how
  // much reaches it and how near it finds its Echo; the more where Aandacht
  // stands past θ_𝒜. Read as a Winst it lifts its Eigen, a Realisatie, as a
  // Verlies it lowers it, a Schok, and the Vonk stays as it was. A look can
  // misread a slight part's direction, as any look can a pole. It knows that
  // cause by the Kleur its holder read it in.
  #feels(gevoel, holder, { spectrum: name, binding, energie, cause, reading, gain, ahead, silent }, runtime) {
    const { gZ, gz, alpha: width } = this.#octaaf.waarden;
    const body = this.#state.get(holder.body);
    const reads = energie + this.#distortion(gevoel, body, holder) * this.#noise.normal();
    const read = Math.abs(reads);
    const way = reads > 0 ? "+" : "-";
    const kleur = this.#kleurOf(holder, (each) => reading[each]) + way;
    const side = gevoel.kept[kleur] ??= {
      way, spectra: this.#each(() => ({ echo: 0, rate: 0, Z: 0, z: 0, at: null }))
    };
    Object.assign(side, { of: cause, reading });
    const kept = side.spectra[name];
    const before = { ...kept };
    const reach = this.#between(gevoel, body).falls;
    const near = kept.at === null ? 1 : Math.exp(-((read - kept.echo) ** 2) / (2 * width ** 2));
    const takes = reach * near * read;
    const lost = gevoel.lost[kleur]?.spectra[name];
    const used = Math.abs(kept.Z) + Math.abs(kept.z) + (lost ? Math.abs(lost.Z) + Math.abs(lost.z) : 0);
    const felt = Math.sign(reads) * (takes > 0 ? takes * takes / (takes + used) : 0) * gain;
    const signTrouw = this.#growsBy(holder.spectra[name].trouw);
    const stepped = kept.at === null
      ? { echo: read, rate: 0 }
      : this.#stepEcho(gevoel, kept.echo, kept.rate, read, reach, gevoel.waarden.lam0 * gevoel.tijd, this.#now - kept.at);
    Object.assign(kept, stepped, {
      Z: growGewenning({ gewenning: before.Z, gain: gZ, signTrouw, reach: reach * read, near }),
      z: growDiepte({ diepte: before.z, gain: gz, signTrouw, reach: reach * read, near, gewenning: before.Z }),
      at: this.#now
    });
    const spectrum = gevoel.spectra[name];
    const { motion } = spectrum;
    const stood = eigenValueAt(motion, this.#now);
    Object.assign(motion, { x0: stood + felt, t0: this.#now, wait: null, version: motion.version + 1 });
    this.#increment("registration");
    this.#change(runtime, gevoel, spectrum, "Eigen", stood, stood + felt, cause);
    this.#change(runtime, gevoel, spectrum, "Echo", before.at === null ? null : before.echo, kept.echo, cause);
    this.#change(runtime, gevoel, spectrum, "Gewenning", before.Z, kept.Z, cause);
    this.#change(runtime, gevoel, spectrum, "Diepte", before.z, kept.z, cause);
    return { spectrum: name, binding, energie, cause, felt, ...(ahead ? { ahead } : {}), ...(silent ? { silent } : {}) };
  }

  // Aandacht: 𝒜ᵢ = Σₖ Aₖᵢ·Dₖ over the aims at one as it last read them, and g,
  // one below θ_𝒜 and rising past it.
  #aandacht(state, name) {
    const { theta, gain } = this.#octaaf.aandacht ?? { theta: Infinity, gain: 0 };
    let sum = 0;
    if (gain > 0) {
      for (const naam in state.read) {
        const { within, shown } = state.read[naam];
        if (within && shown?.[name][2] === "1") sum += this.#state.get(naam).waarden.D;
      }
    }
    return { attention: sum, gain: gain > 0 ? 1 + gain * positivePart(sum - theta) : 1 };
  }

  // A watcher's aim let go is felt at the look that reads it so, as far as g
  // falls: a silent Verlies, with no Vonk and no Energie.
  #unwatched(state, watcher, before) {
    for (const name of this.#octaaf.spectra) {
      const fall = before[name] - this.#aandacht(state, name).gain;
      if (!(fall > 0)) continue;
      for (const holder of this.#feelers(state, name)) {
        this.#carry(holder, state, { spectrum: name, binding: null, energie: -fall, cause: watcher.naam, silent: true });
      }
    }
  }

  // The cause: a Binding moves only where a term in it changes, so whose change
  // it was is told by which did. A pole it reads of another that turned, or that
  // one's end, is that one's; a Trouw between them that moved, or their Relatie
  // forming or parting, that Relatie's; its Leeg, or what it holds itself by, its
  // own Zelf's. Of two at one moment, the larger. It keeps the last that moved it
  // each way and, on the far side of its Drempel, of each step that way the one
  // no later fall took back.
  #sway(holder) {
    for (const { naam: name, leeg, trouw, zelf, motion } of Object.values(holder.spectra)) {
      const own = leeg + trouw * zelf.n;
      const terms = Object.create(null);
      let binding = own;
      for (const duo of this.#duos(holder)) {
        const partner = this.#partner(duo, holder.naam);
        const y = duo.spectra[name].trouw;
        const n = pole(this.#side(duo, holder.naam).spectra[name].echo, partner.spectra[name].motion.th);
        terms[duo.naam] = { y, n, partner: partner.naam };
        binding += y * n;
      }
      const kept = holder.sways[name];
      holder.sways[name] = { own, terms, binding, run: kept?.run ?? [], last: kept?.last ?? [null, null] };
      if (!kept) continue;
      const most = [null, null];
      const sizes = [0, 0];
      const moves = (who, size, reading = null) => {
        const way = size > 0 ? 1 : 0;
        if (!(Math.abs(size) > sizes[way])) return;
        sizes[way] = Math.abs(size);
        most[way] = { who, reading };
      };
      moves(holder.naam, own - kept.own);
      for (const naam in terms) {
        const { y, n, partner } = terms[naam];
        const was = kept.terms[naam] ?? { y: 0, n };
        moves(partner, was.y * (n - was.n));
        moves(naam, (y - was.y) * n);
      }
      for (const naam in kept.terms) {
        if (naam in terms) continue;
        // One that has ended it can come to read no more: what it read last stands.
        const { y, n, partner } = kept.terms[naam];
        const duo = this.#state.get(naam);
        const other = this.#state.get(partner);
        const cause = other.state === "live" ? duo : other;
        moves(cause.naam, -y * n, this.#each((each) => this.#readsAs(holder, cause, each, duo)));
      }
      const { run, last } = holder.sways[name];
      const heads = motion.n === 0 ? 1 : -1;
      most.forEach((change, way) => { if (change) last[way] = change; });
      if (heads * (binding - motion.th) <= 0) {
        run.length = 0;
        continue;
      }
      while (run.length > 0 && heads * (newest(run).from - binding) >= 0) run.pop();
      const carries = most[heads > 0 ? 1 : 0];
      if (carries && heads * (binding - kept.binding) > 0) run.push({ from: kept.binding, ...carries });
    }
  }

  // The cause of a crossing: the last change that carried its Binding far enough
  // to cross, before its Vonk and with it taken; where none did, the last that
  // moved it that way; its own Zelf where none did.
  #causeOf(holder, { naam: name, motion: { th } }, direction, moves) {
    const { binding, run, last } = holder.sways[name];
    const far = (value) => direction * (value - th) > 0 && direction * (value + moves - th) > 0;
    const carried = far(binding) ? run.findLast(({ from }) => !far(from)) : null;
    return carried ?? last[direction > 0 ? 1 : 0] ?? { who: holder.naam };
  }

  // Angst and Liefde: at each look of its Zelf at itself a holder reads ahead the
  // crossing towards Van its Wijk will bring, part by part, at the Vonk it would
  // fire as read, by the share its Wijk brings before its next:
  // T_L = ( ε_L − ε ) · ( 1 − exp( −L̂ᵢ·Δtᵢ ) ). Nothing is booked.
  #foresee(holder, spectrum) {
    if (spectrum.motion.n !== 1) return;
    const { rho, S0, Y0 } = this.#octaaf.waarden;
    const share = -Math.expm1(-spectrum.wijk / holder.tijd);
    if (!(share > 0)) return;
    const { naam: name, trouw, zelf } = spectrum;
    const { terms } = holder.sways[name];
    const leaves = this.#duos(holder).map((duo) => {
      const { joined, trouw: y } = duo.spectra[name];
      return { binding: duo.naam, trouw: joined ? y : 0, n: terms[duo.naam]?.n ?? 0 };
    });
    const parts = vonkParts({
      direction: -1,
      eigenTrouw: trouw,
      eigenZelfPole: zelf.n,
      partners: leaves.map(({ trouw: y, n }) => ({ trouw: y, poleStanding: n }))
    });
    const moved = learnTrouw(trouw, parts, rho, this.#yq) - trouw;
    const { who: cause, reading } = this.#causeOf(holder, spectrum, -1, moved * (zelf.n - S0 / Y0));
    const ahead = [
      { binding: holder.naam, energie: this.#trouwHeld(holder, spectrum) ? moved : 0 },
      ...leaves.map(({ binding, trouw: y, n }) => ({ binding, energie: -y * n }))
    ];
    for (const { binding, energie } of ahead) {
      const T = energie * share;
      if (Math.abs(T) > QUANTUM_HAIR * this.#yq) this.#carry(holder, holder, { spectrum: name, binding, energie: T, cause, ahead: true }, reading);
    }
  }

  // Held: the Lid a Relatie holds most, read from Greep as it stands, as one with
  // those it holds in a bond, in the order of their Greep as far as their Relatie
  // stands as a bond. Where the Echo they are read through cannot tell which
  // stands clear, the reading falls now to one, now to another: each it can fall to.
  #held(state) {
    const known = this.#focus.get(state);
    if (known) return known;
    const greeps = new Map(state.leden.map((naam) => [naam, this.#greep(this.#state.get(naam))]));
    const most = Math.max(...greeps.values());
    const bond = (leden) => {
      const whole = this.#state.get(this.#byLeden.get(keyOf(leden)));
      return whole !== undefined && Object.values(whole.spectra).reduce((sum, { trouw }) => sum + trouw, 0) > 0;
    };
    const held = new Map();
    for (const [naam, greep] of greeps) {
      if (greep < most && most - greep >= state.waarden.ups) continue;
      const focus = [naam];
      const bound = state.leden.filter((other) => other !== naam && bond([naam, other]));
      for (const other of bound.sort((a, b) => greeps.get(b) - greeps.get(a))) {
        if (!bond([...focus, other])) break;
        focus.push(other);
      }
      held.set(keyOf(focus), focus);
    }
    const all = [...held.values()];
    this.#focus.set(state, all);
    return all;
  }

  // Formal Structure §XIII, A Gevoel's Rouw of a cause: what it knew one that
  // ended by, once the last that one had set off has reached it. It takes in
  // nothing more and never fades, and two alike that went one way are one. What
  // the Gevoel registers of that one after, it keeps beside, as of every cause.
  #mourn(names) {
    for (const holder of this.#state.values()) {
      if (holder.gevoel === null || holder.state !== "live") continue;
      for (const naam of names) {
        const last = holder.coming.findLast(({ cause, ahead }) => cause === naam && !ahead);
        if (last) last.last = true;
        else this.#lose(this.#state.get(holder.gevoel), naam);
      }
    }
  }

  #lose(gevoel, naam) {
    for (const [kleur, side] of Object.entries(gevoel.kept)) {
      if (side.of !== naam) continue;
      delete gevoel.kept[kleur];
      this.#keepAs(gevoel.lost, kleur, side);
    }
    this.#deepen(gevoel);
  }

  // What a form keeps of two it knows by one Kleur is one.
  #keepAs(form, kleur, kept) {
    const known = form[kleur];
    if (!known) {
      form[kleur] = kept;
      return;
    }
    for (const name of this.#octaaf.spectra) {
      known.spectra[name].Z += kept.spectra[name].Z;
      known.spectra[name].z += kept.spectra[name].z;
    }
  }

  // --- Start, and the Veld's turning ------------------------------------------

  // Formal Structure §XI: a Relatie holds ε up to its Vol pole W, where the
  // God of its Octaaf stands; past it, it holds the excess only until it
  // exceeds θ_new, and there bears one newborn for each θ_new it carries. Its
  // Trouw falls back until it stands within its Vol again, and the excess
  // becomes its newborns' Trouw with each of its Leden.
  // What stands within a holder bears nothing of its own (capabilities).
  #bear(parent, spectrumName, runtime) {
    if (!parent || parent.state !== "live" || parent.within !== null) return;
    const start = this.#octaaf.start;
    const spectrum = parent.spectra[spectrumName];
    const held = this.#bindingEnergieOf(parent, spectrum);
    const excess = held - start.W;
    // Each newborn is handed at least one Quantum by each parent.
    const count = Math.min(
      Math.floor(excess / start.thetaNew),
      Math.floor(Math.round(excess / this.#yq) / (one(parent) ? 1 : parent.leden.length))
    );
    if (!(count >= 1)) return;
    const kept = this.#keep(spectrum);
    // ε = y·Π poles, every pole across: its Trouw falls back to W.
    this.#setTrouw(parent, spectrum, start.W);
    const borne = held - this.#bindingEnergieOf(parent, spectrum);
    parent.bore += borne;
    this.#change(runtime, parent, spectrum, "Trouw", kept.trouw, spectrum.trouw);
    const leden = one(parent) ? [parent] : parent.leden.map((name) => this.#state.get(name));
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

  #bornOf(parent, parents, shares, spectrumName, handed, runtime) {
    const { nieuw, thetaNew, step } = this.#octaaf.start;
    this.#births += 1;
    // Carried within the parent that binds it by the largest share, and in a
    // Relatie of Leden where the Lid that one holds most stands, down to a
    // Solo: it stands a step from there, the least the Medium carries.
    const carrier = parents[shares.indexOf(Math.max(...shares))];
    let host = carrier;
    while (!one(host)) {
      const holds = this.#shares(host);
      host = this.#state.get(host.leden[holds.indexOf(Math.max(...holds))]);
    }
    // Named by the one it stands with, a body on its own by the holder it stood
    // in, and the count of births in the Veld, where none has that name.
    const stem = host.naam.replace(/\d*(·body)?$/, "");
    const named = (naam) => [naam, `${naam}·body`, `${naam}·Gevoel`].some((each) => this.#state.has(each));
    while (named(`${stem}${this.#births}`)) this.#births += 1;
    const naam = `${stem}${this.#births}`;
    const angle = this.#births * 2.399963229728653;
    const from = this.#plaatsOf(host);
    const plaats = Object.fromEntries(this.#octaaf.medium.axes.map((axis, index) => [
      axis,
      from[axis] + step * (index === 0 ? Math.cos(angle) : index === 1 ? Math.sin(angle) : 0)
    ]));
    const { octaaf } = parent;
    const { koers = null } = this.#ground(host);
    const stand = (own, kind, { waarden }, rest = {}) =>
      this.#stand({ naam: own, kind, octaaf, leden: [], waarden, comes: this.#now, ...rest });
    const place = { plaats, koers, massa: koers ? 0 : null };
    // Where its Octaaf holds a Gevoel it is born with one: it is then the Duo of
    // its body and its Gevoel, met as one, and what it opens with is its own.
    const lids = nieuw.gevoel === undefined ? [] : [
      [stand(`${naam}·body`, "Solo", nieuw.body, place), nieuw.body],
      [stand(`${naam}·Gevoel`, GEVOEL, nieuw.gevoel), nieuw.gevoel]
    ];
    const leden = lids.map(([lid]) => lid.naam);
    for (const [lid] of lids) this.#state.set(lid.naam, lid);
    const state = lids.length === 0
      ? stand(naam, "Solo", nieuw, place)
      : stand(naam, "Duo", nieuw, { leden });
    state.carried = carrier.naam;
    const begins = (eigenOf) => {
      for (const [each, { drempel, leeg, trouw, zelfEigen }] of [...lids, [state, nieuw]]) {
        Object.assign(each.spectra, this.#each((name) => this.#spectrum({
          naam: name, eigen: eigenOf(name), leeg, trouw, zelfEigen, zelfPole: 0,
          ...(each === state && name === spectrumName ? { drempel: thetaNew, pole: 1 } : { drempel })
        })));
      }
    };
    begins(() => 0);
    this.#state.set(naam, state);
    for (const [lid] of lids) {
      runtime.declare({ naam: lid.naam, kind: lid.kind, leden: [], ...(lid.kind === GEVOEL ? {} : { plaats }) });
      lid.lidVan.push(naam);
      state.sides[lid.naam] = this.#unreadSide();
    }
    if (lids.length > 0) this.#byLeden.set(keyOf(leden), naam);
    runtime.declare(lids.length === 0 ? { naam, kind: "Solo", leden: [], plaats } : { naam, kind: "Duo", leden });
    // It takes in its share of the Medium's Warmte where it is born, its body
    // too, and its Gevoel a share of what it then holds.
    this.#takeIn(state);
    for (const [lid] of lids) this.#takeIn(lid);
    this.#deepen(state);
    for (const [lid] of lids) this.#enter(lid);
    this.#enter(state);
    // Its Eigen begins between its parents, at its first reading of each that
    // has reached it, weighted by its Trouw with that one; where none has, at
    // where they began.
    const reached = parents.filter((lid) =>
      this.#reaches(state, this.#reach(state, lid)) && this.#standsSince(lid) <= this.#left(state, lid));
    const read = reached.length > 0 ? reached : parents;
    for (const lid of read) this.#takeDown(state, lid, null);
    const weight = (lid) => handed[parents.indexOf(lid)];
    const whole = read.reduce((sum, lid) => sum + weight(lid), 0);
    begins((name) => read.reduce((sum, lid) => sum + weight(lid) * state.read[lid.naam].echo[name], 0) / whole);
    if (lids.length > 0) {
      // Its Eigen is its Leden's read together, and it is born across.
      this.#readLeden(state);
      const { motion, history } = state.spectra[spectrumName];
      motion.n = newest(history).n = 1;
      lids.forEach(([lid], k) => {
        this.#openTrajectory(lid);
        this.#acquaint(lid, lids[1 - k][0]);
        this.#paced.add(lid);
        this.#bent.add(lid);
        this.#stirred.add(lid);
        this.#waking.add(lid);
        this.#planZelfLook(lid, runtime);
      });
      this.#reread.add(state);
    }
    this.#openTrajectory(state);

    // Its bond with each parent holds that parent's share of its excess,
    // joined from its first moment, on the Spectrum that bore it, and nothing
    // on any other; each parent reads no pole of it until a look of its own
    // reads it. It joins its parents' Relatie as a newcomer does.
    const bonds = parents.map((lid, index) => this.#bond(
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
    state.carriedDuo = bonds[parents.indexOf(carrier)].naam;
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
    this.#inure(state);
    this.#waking.add(state);
    return naam;
  }

  // A Duo is named by its two and a Relatie of more by all its Leden, sorted,
  // each whole among them in brackets, and one formed again beside an older
  // one's Rouw by its count: A–B, A–B·2, A–B–C, (A–B)–C.
  #nameOf(names) {
    const stem = names
      .map((naam) => (one(this.#state.get(naam)) ? naam : `(${naam})`))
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
  // the capacity of a stretch; within a holder, what that one's inside holds.
  #temperatureAt(state) {
    if (state.within !== null) return this.#insideOf(state.within);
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
    if (state.kind === GEVOEL) {
      // Within its holder, half of what that one then holds: as it holds itself.
      taken = this.#insideOf(state.within) / 2;
      this.#takesWarmte(state.within, -taken);
    } else if (!this.#fieldOf) {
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
  // it ended, within a holder into that one's inside.
  #giveBack(state, warmte) {
    if (state.within !== null) {
      this.#inside.get(state.within).add(warmte);
      return;
    }
    for (const { plaats, weight } of this.#places(state)) this.#cellAt(plaats).sum.add(warmte * weight);
  }

  // At a crossing, each inside it moves and the Medium where it stands trade
  // a share g of what stands between what the inside holds and what it
  // would hold at their one temperature, before its parts are booked: a
  // Relatie of Leden at each of them, by the weights its Eigen is read by. What
  // stands within a holder trades so with that one's inside, by its own g.
  #trade(state, runtime) {
    if (state.state !== "live") return;
    if (state.within !== null) {
      const around = this.#insideOf(state.within);
      const part = this.#state.get(state.within).waarden.g * (around - this.#insideOf(state.naam)) / 2;
      this.#takesWarmte(state.within, -part);
      this.#takesWarmte(state.naam, part);
      return;
    }
    if (!this.#fieldOf) return;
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
    this.#takesWarmte(state.naam, moved);
  }

  // Warmte that comes into an inside, or leaves it, moves with it what its
  // books must come to.
  #takesWarmte(naam, warmte) {
    if (warmte === 0) return;
    this.#inside.get(naam).add(warmte);
    this.#bindingBase.get(naam).add(warmte);
    this.#moved.add(naam);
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
    for (const kept of [this.#greeps, this.#weights, this.#focus]) kept.clear();
    this.#waking.add(state);
    for (const each of [state, ...state.leden.map((naam) => this.#state.get(naam))]) {
      this.#bent.add(each);
      this.#reread.add(each);
      for (const whole of this.#above(each)) this.#inure(whole);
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
    if (state.body !== null) this.#keepPace(state);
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
  // Eigen is, beside the Rouw its own Zelf bound; a Solo's stands as its form
  // last moved it (#deepen).
  #depth(state) {
    if (state.leden.length === 0) return newest(state.depths).z;
    const shares = this.#shares(state);
    return state.leden.reduce(
      (sum, naam, k) => sum + shares[k] * this.#depth(this.#state.get(naam)),
      this.#rouwDepth(state, this.#octaaf.spectra)
    );
  }

  #depthIn(kept, spectra) {
    let sum = 0;
    for (const name of spectra) sum += positivePart(kept.spectra[name].z);
    return sum;
  }

  // A holder's own is what its Zelf bound as it formed: every other Rouw it
  // keeps, its body keeps for it.
  #rouwDepth(state, spectra) {
    const own = state.body === null ? state.rouw : state.rouw.filter(({ of }) => of === ZELF_ROUW);
    return this.#depthOf(state, state.lost ? [...own, ...Object.values(state.lost)] : own, spectra);
  }

  #depthOf({ waarden: { gR } }, rouw, spectra) {
    return gR * rouw.reduce((sum, kept) => sum + this.#depthIn(kept, spectra), 0);
  }

  // All a Solo's form keeps, read together on the Spectra asked: for itself and,
  // where it is a holder's body, for that one too.
  #formDepth(solo, spectra = this.#octaaf.spectra) {
    const holder = solo.within === null ? null : this.#state.get(solo.within);
    const depth = this.#fading(solo).reduce((sum, kept) => sum + this.#depthIn(kept, spectra), this.#rouwDepth(solo, spectra));
    if (holder?.body !== solo.naam) return depth;
    return this.#fading(holder).reduce((sum, kept) => sum + this.#depthIn(kept, spectra),
      depth + this.#depthOf(solo, holder.rouw.filter(({ of }) => of !== ZELF_ROUW), spectra));
  }

  // Its Diepte as each way of a look reads it: each Solo at its own
  // Vertraging, as much of it as that Solo counts in what the look reads. A
  // whole's own Rouw belongs to those same arriving ways.
  #depthArriving(state, ways, parts, moment) {
    const received = new Map();
    let whole = 0;
    let depth = 0;
    ways.forEach(({ at, delay }, k) => {
      const { weight } = parts[k];
      const naam = state.solos[at];
      whole += weight;
      depth += weight * heldAt(this.#state.get(naam).depths, moment - delay + this.#hair).z;
      received.set(naam, (received.get(naam) ?? 0) + weight);
    });
    const bound = (relation) => {
      if (relation.leden.length === 0) return 0;
      const weight = relation.solos.reduce((sum, naam) =>
        sum + (received.get(naam) ?? 0), 0) / whole;
      return relation.leden.reduce((sum, naam) =>
        sum + bound(this.#state.get(naam)), weight * this.#rouwDepth(relation, this.#octaaf.spectra));
    };
    return depth / whole + bound(state);
  }

  // A Solo's Diepte as others will read it, a Vertraging late.
  #deepen(state) {
    if (state.body !== null) state = this.#state.get(state.body);
    if (state.leden.length > 0) return;
    const z = this.#formDepth(state);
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

  // Formal Structure §VI, What the Medium adds: what shakes a look, gathered by
  // its squares, each part first weighed as it counts in what the look reads.
  // The Medium's share grows with how warm it stands by the one that reads, with
  // how far it carries what is read and with the age of the Relatie read by it,
  // along each way. The Waarneming's is each one's own, once: the reader's, and
  // at every level within it that of each of its Leden that reads for it.
  #distortion(
    reader, other, relation,
    ways = this.#ways(reader, other),
    parts = this.#arriving(ways, other, this.#octaaf.spectra[0], this.#now)
  ) {
    const { kMed, ageMed } = this.#octaaf.waarden;
    const counts = new Map();
    const warm = new Map();
    let whole = 0;
    let square = 0;
    ways.forEach(({ by, far }, k) => {
      const { weight } = parts[k];
      if (!warm.has(by)) warm.set(by, this.#temperatureAt(by));
      counts.set(by, (counts.get(by) ?? 0) + weight);
      whole += weight;
      square += (weight * warm.get(by)) ** 2 * far;
    });
    let own = 0;
    const read = (state) => {
      const count = one(state) ? counts.get(state) : state.leden.reduce((sum, naam) => sum + read(this.#state.get(naam)), 0);
      own += (count * state.waarden.ups) ** 2;
      return count;
    };
    read(reader);
    const medium = kMed * Math.sqrt(square) * (1 + (relation ? this.#now - relation.born : 0) / ageMed);
    return Math.hypot(Math.sqrt(own), medium) / whole;
  }

  #distance(a, b) {
    const [from, to] = [this.#plaatsOf(a), this.#plaatsOf(b)];
    return Math.sqrt(this.#octaaf.medium.axes.reduce((sum, axis) => sum + (from[axis] - to[axis]) ** 2, 0));
  }

  // The Vertraging is how long the Medium took to carry what comes to a reader
  // now: what is a Relatie's own reaches it from the nearest of its Leden.
  #delay(reader, other) {
    return this.#between(reader, other).delay;
  }

  // Where a Relatie stands, and how much of it there: what acts as one at its
  // Plaats, a Relatie of Leden at each of its Solos, by the weights its Eigen
  // is read by.
  #places(state) {
    if (one(state)) return [{ plaats: this.#plaatsOf(state), weight: 1 }];
    return newest(state.spectra[this.#octaaf.spectra[0]].history).terms.map(({ naam, weight }) => ({
      plaats: this.#plaatsOf(this.#state.get(naam)),
      weight
    }));
  }

  // Who stands in what, and what that weighs, is read anew.
  #regroup() {
    for (const kept of [this.#aboves, this.#sides, this.#greeps, this.#weights, this.#focus, this.#uses]) kept.clear();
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
