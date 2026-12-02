import {
  InvariantViolationError,
  PersistenceError,
  HostRefusalError,
  OpeningRefusedError
} from "./errors.js";
import { EventQueue } from "./queue.js";
import { RecordBus } from "./records.js";
import { assertAcyclicMembers, validateOpening } from "./declarations.js";

const SAVE_FORMAT = "surtalogi.veld";
const SAVE_VERSION = 1;
const PULL_CACHE_LIMIT = 8;
const CORE_RECORD_KINDS = new Set([
  "look",
  "zelf look",
  "schrift",
  "wil",
  "covenant",
  "crossing",
  "switch"
]);
const EVENT_PRIORITIES = Object.freeze({
  look: 0,
  "zelf look": 0,
  covenant: 1,
  schrift: 1,
  wil: 1,
  crossing: 2,
  switch: 3
});
const WET_RUNTIME = Object.freeze({
  relaties: Symbol("relaties"),
  relatie: Symbol("relatie"),
  schedule: Symbol("schedule"),
  cancel: Symbol("cancel"),
  emit: Symbol("emit"),
  refuse: Symbol("refuse"),
  halt: Symbol("halt"),
  declare: Symbol("declare"),
  forget: Symbol("forget")
});
const HOST_EVENTS = new Set(["schrift", "covenant"]);

function deepFreeze(value, seen = new WeakSet()) {
  if (value === null || typeof value !== "object" || seen.has(value)) return value;
  seen.add(value);
  for (const child of Object.values(value)) deepFreeze(child, seen);
  return Object.freeze(value);
}

function jsonCopy(value, label) {
  assertJsonValue(value, label, "$", new WeakSet());
  try {
    const json = JSON.stringify(value);
    if (json === undefined) {
      throw new PersistenceError(`${label} is not JSON serialisable.`, {
        code: "NON_SERIALISABLE_STATE"
      });
    }
    return JSON.parse(json);
  } catch (error) {
    if (error instanceof PersistenceError) throw error;
    throw new PersistenceError(`${label} is not JSON serialisable.`, {
      code: "NON_SERIALISABLE_STATE",
      cause: error
    });
  }
}

function assertJsonValue(value, label, path, seen) {
  if (
    value === null ||
    typeof value === "string" ||
    typeof value === "boolean"
  ) {
    return;
  }
  if (typeof value === "number" && Number.isFinite(value)) return;
  if (
    typeof value === "undefined" ||
    typeof value === "function" ||
    typeof value === "symbol" ||
    typeof value === "bigint"
  ) {
    throw new PersistenceError(
      `${label} contains a non-JSON value at ${path}.`,
      { code: "NON_SERIALISABLE_STATE" }
    );
  }
  if (typeof value === "number") {
    throw new PersistenceError(
      `${label} contains a non-finite number at ${path}.`,
      { code: "NON_SERIALISABLE_STATE" }
    );
  }
  if (typeof value !== "object") {
    throw new PersistenceError(
      `${label} contains a non-JSON value at ${path}.`,
      { code: "NON_SERIALISABLE_STATE" }
    );
  }
  if (seen.has(value)) {
    throw new PersistenceError(
      `${label} contains a cycle at ${path}.`,
      { code: "NON_SERIALISABLE_STATE" }
    );
  }
  seen.add(value);
  if (Array.isArray(value)) {
    for (let index = 0; index < value.length; index += 1) {
      assertJsonValue(value[index], label, `${path}[${index}]`, seen);
    }
  } else {
    const prototype = Object.getPrototypeOf(value);
    if (prototype !== Object.prototype && prototype !== null) {
      throw new PersistenceError(
        `${label} contains a non-plain object at ${path}.`,
        { code: "NON_SERIALISABLE_STATE" }
      );
    }
    for (const [key, child] of Object.entries(value)) {
      assertJsonValue(child, label, `${path}.${key}`, seen);
    }
  }
  seen.delete(value);
}

function cloneOpeningDeclaration(declaration) {
  const wetClasses = declaration.octaven.map((octaaf) => octaaf.wet);
  const serialisable = {
    ...declaration,
    octaven: declaration.octaven.map(({ wet, ...octaaf }) => octaaf)
  };
  const clone = jsonCopy(serialisable, "opening declaration");
  clone.octaven = clone.octaven.map((octaaf, index) => ({
    ...octaaf,
    wet: wetClasses[index]
  }));
  return deepFreeze(clone);
}

function relationReference(relatie) {
  return typeof relatie === "string" ? relatie : relatie?.naam ?? null;
}

function setOwn(object, name, value) {
  Object.defineProperty(object, name, {
    value,
    enumerable: true,
    configurable: true,
    writable: true
  });
}

function eventName(event) {
  return [event.relatie, event.spectrum, event.kind].filter(Boolean).join(":");
}

class WetRuntime {
  #veld;
  #octaaf;

  constructor(veld, octaaf) {
    this.#veld = veld;
    this.#octaaf = octaaf;
  }

  get moment() {
    return this.#veld.moment;
  }

  get octaaf() {
    return this.#octaaf;
  }

  relaties() {
    return this.#veld[WET_RUNTIME.relaties](this.#octaaf.naam);
  }

  relatie(name) {
    return this.#veld[WET_RUNTIME.relatie](name);
  }

  medium() {
    return this.#octaaf.medium;
  }

  schedule(event) {
    return this.#veld[WET_RUNTIME.schedule](event, this.#octaaf.naam);
  }

  cancel(predicate) {
    return this.#veld[WET_RUNTIME.cancel](predicate);
  }

  emit(kind, record) {
    return this.#veld[WET_RUNTIME.emit](kind, record);
  }

  refuse(message, record = {}) {
    return this.#veld[WET_RUNTIME.refuse](message, record);
  }

  // A Relatie the Wet formed while the Veld runs: from now it is scheduled,
  // read, recorded and saved as every Relatie is.
  declare(relatie) {
    return this.#veld[WET_RUNTIME.declare](relatie, this.#octaaf.naam);
  }

  // A Relatie that has ended and that nothing can still read: the Veld lets
  // it go, so it keeps no past but what its Relaties hold.
  forget(name) {
    return this.#veld[WET_RUNTIME.forget](name);
  }

  // A path the Wet does not implement: the event in hand completes and is
  // recorded, the refusal is recorded with it, and the Veld then stands still
  // with its books as that event left them. advanceTo throws HostRefusalError.
  halt(message, record = {}) {
    return this.#veld[WET_RUNTIME.halt](message, record);
  }
}

export class Veld {
  #relations = new Map();
  #octaven = new Map();
  #wetten = new Map();
  #queue = new EventQueue();
  #records;
  #recordSequence = 0;
  #processing = false;
  #opened = false;
  #activePriority = null;
  #pending = null;
  #provenance = null;
  #halted = null;
  #born = new Set();
  #snapshotCache = null;
  #readCache = new Map();
  #pullCache = new Map();

  constructor(declaration, options = {}) {
    this.#records = new RecordBus(options.logger ?? null);
    validateOpening(declaration);
    assertAcyclicMembers(declaration.relaties);
    declaration = cloneOpeningDeclaration(declaration);
    this.#moment = declaration.moment ?? 0;

    for (const relatie of declaration.relaties) {
      this.#relations.set(relatie.naam, relatie);
    }
    for (const octaaf of declaration.octaven) {
      this.#octaven.set(octaaf.naam, octaaf);
    }

    const saved = options.saved ?? null;
    for (const relatie of saved?.born ?? []) {
      this.#relations.set(relatie.naam, deepFreeze(jsonCopy(relatie, "born Relatie")));
      this.#born.add(relatie.naam);
    }
    for (const octaaf of declaration.octaven) {
      let wet;
      try {
        wet = new octaaf.wet(octaaf);
      } catch (error) {
        throw this.#openingError(
          `Could not construct Wet ${octaaf.wet.name}.`,
          error
        );
      }
      const runtime = new WetRuntime(this, octaaf);
      const relaties = this.#relatieDeclarationsFor(octaaf.naam)
        .filter((relatie) => !this.#born.has(relatie.naam));
      wet.validateOpening(runtime, relaties);
      this.#wetten.set(octaaf.naam, { instance: wet, runtime });
      if (saved) {
        wet.restore(saved.wetten[octaaf.naam], runtime);
      }
    }

    if (saved) {
      this.#moment = saved.moment;
      this.#recordSequence = saved.recordSequence ?? 0;
      this.#queue = EventQueue.fromState(saved.queue);
      this.#halted = saved.halted ?? null;
    } else {
      // Formal Structure §XVII: the opening is recorded as what it declares,
      // its Vervorming among it, and every value the opening sets is a change
      // made by that entry.
      const opening = this.#emit("opening", {
        what: { declaration: this.#declarationRecord() },
        madeBy: "host"
      });
      this.#provenance = { kind: "opening", sequence: opening.sequence };
      try {
        for (const { instance, runtime } of this.#wetten.values()) {
          instance.open(runtime);
        }
      } finally {
        this.#provenance = null;
      }
    }
    this.#opened = true;
  }

  #moment;

  static open(declaration, options) {
    try {
      return new Veld(declaration, options);
    } catch (error) {
      if (error instanceof OpeningRefusedError && options?.logger) {
        options.logger.record(Object.freeze({
          moment: declaration?.moment ?? 0,
          kind: "refusal",
          sequence: 1,
          relatie: null,
          other: null,
          spectrum: null,
          what: Object.freeze({ reason: error.message }),
          madeBy: "opening"
        }));
      }
      throw error;
    }
  }

  static load(saved, options = {}) {
    if (
      !saved ||
      saved.format !== SAVE_FORMAT ||
      saved.version !== SAVE_VERSION
    ) {
      throw new PersistenceError("Unknown Surtalogi save format.", {
        code: "INVALID_SAVE"
      });
    }
    saved = jsonCopy(saved, "saved Veld");
    if (
      !Number.isFinite(saved.moment) ||
      saved.moment < 0 ||
      !Number.isInteger(saved.recordSequence) ||
      saved.recordSequence < 0 ||
      !saved.declaration ||
      !saved.wetten ||
      !saved.queue
    ) {
      throw new PersistenceError("Saved Veld metadata is incomplete or invalid.", {
        code: "INVALID_SAVE"
      });
    }
    const wetClasses = new Map(
      (options.wetten ?? []).map((WetClass) => [WetClass.id, WetClass])
    );
    const declaration = jsonCopy(saved.declaration, "saved declaration");
    declaration.octaven = declaration.octaven.map((octaaf) => {
      const WetClass = wetClasses.get(octaaf.wet);
      if (WetClass === undefined) {
        throw new PersistenceError(
          `Wet ${octaaf.wet} was not supplied while loading.`,
          { code: "MISSING_WET" }
        );
      }
      return { ...octaaf, wet: WetClass };
    });

    return new Veld(declaration, { logger: options.logger, saved });
  }

  get moment() {
    return this.#moment;
  }

  get isAdvancing() {
    return this.#processing;
  }

  onRecord(listener, kind = "*") {
    return this.#records.on(listener, kind);
  }

  get halted() {
    return this.#halted === null ? null : { ...this.#halted };
  }

  advanceTo(moment) {
    this.#assertOpened();
    this.#assertNotHalted();
    if (this.#processing) {
      throw new HostRefusalError("A Veld cannot be advanced while it is advancing.", {
        code: "REENTRANT_ADVANCE"
      });
    }
    if (!Number.isFinite(moment) || moment < this.#moment) {
      return this.#refuse(
        `Veld.advanceTo requires a finite moment at or after ${this.#moment}.`
      );
    }
    const next = this.#queue.peek();
    if (moment !== this.#moment || (next !== null && next.t <= moment)) {
      this.#invalidateReads();
    }

    this.#processing = true;
    try {
      let event = this.#queue.peek();
      while (event !== null && event.t <= moment) {
        const at = event.t;
        this.#moment = at;
        let progressed = false;
        for (const priority of [0, 1, 2, 3]) {
          this.#activePriority = priority;
          while (
            this.#halted === null &&
            this.#queue.peek()?.t === at &&
            this.#queue.peek()?.prio === priority
          ) {
            progressed = true;
            this.#take(this.#queue.pop());
          }
        }
        if (this.#halted !== null) break;
        if (!progressed && this.#queue.peek()?.t === at) {
          throw new InvariantViolationError(
            `The schedule contains an event at ${at} with an unknown priority.`
          );
        }
        event = this.#queue.peek();
      }
      if (this.#halted === null) this.#moment = moment;
    } finally {
      this.#processing = false;
      this.#activePriority = null;
    }
    this.#assertNotHalted();
    this.#assertSchedule();
    return this;
  }

  advance(duration) {
    if (!Number.isFinite(duration) || duration < 0) {
      return this.#refuse("Veld.advance requires a finite duration at or above zero.");
    }
    return this.advanceTo(this.#moment + duration);
  }

  write(command) {
    this.#assertHostBoundary();
    this.#assertNotHalted();
    if (!command || typeof command !== "object") {
      return this.#refuse("A Schrift must be an object.");
    }
    const at = command.at ?? this.#moment;
    const scheduled = this.#schedule(
      {
        kind: "schrift",
        at,
        relatie: command.relatie,
        spectrum: command.spectrum ?? null,
        carries: jsonCopy(command.value, "Schrift value"),
        payload: jsonCopy(command, "Schrift")
      },
      this.#relationOctaaf(command.relatie)
    );
    if (at === this.#moment) this.advanceTo(this.#moment);
    return scheduled;
  }

  // Several Schriften at one moment, taken as one advance: what one moment
  // writes, it writes as one, each in its order.
  writeMany(commands) {
    this.#assertHostBoundary();
    this.#assertNotHalted();
    if (!Array.isArray(commands)) return this.#refuse("writeMany needs a list of Schriften.");
    const prepared = commands.map((command) => {
      if (!command || typeof command !== "object") {
        return this.#refuse("A Schrift must be an object.");
      }
      return {
        kind: "schrift",
        at: this.#moment,
        relatie: command.relatie,
        spectrum: command.spectrum ?? null,
        carries: jsonCopy(command.value, "Schrift value"),
        payload: jsonCopy(command, "Schrift"),
        octaaf: this.#relationOctaaf(command.relatie)
      };
    });
    const scheduled = [];
    for (const command of prepared) {
      this.#schedule(
        command,
        command.octaaf,
        { quiet: true }
      );
      scheduled.push(command.relatie);
    }
    this.advanceTo(this.#moment);
    return scheduled.length;
  }

  // The Lezing of what each Lid's Trek reaches of the others, where its Wet
  // reads one. A fresh reading: changing it changes nothing in the Veld.
  pulls(names = null) {
    this.#assertHostBoundary();
    if (names !== null && !Array.isArray(names)) {
      return this.#refuse("A Trek reading needs a list of Relatie names, or no list.");
    }
    if (names !== null) {
      for (const name of names) this.#relatieDeclaration(name);
    }
    const key = names === null ? "*" : JSON.stringify(names);
    const cached = this.#pullCache.get(key);
    if (cached !== undefined) {
      this.#pullCache.delete(key);
      this.#pullCache.set(key, cached);
      return cached;
    }
    const out = {};
    for (const { instance, runtime } of this.#wetten.values()) {
      if (typeof instance.pulls !== "function") continue;
      for (const [name, reading] of Object.entries(instance.pulls(runtime, names))) {
        setOwn(out, name, reading);
      }
    }
    const reading = deepFreeze(jsonCopy(out, "Trek read"));
    this.#pullCache.set(key, reading);
    while (this.#pullCache.size > PULL_CACHE_LIMIT) {
      this.#pullCache.delete(this.#pullCache.keys().next().value);
    }
    return reading;
  }

  covenant(command) {
    this.#assertHostBoundary();
    this.#assertNotHalted();
    if (!command || typeof command !== "object") {
      return this.#refuse("A covenant must be an object.");
    }
    const at = command.at ?? this.#moment;
    const octaaf = command.octaaf ?? null;
    if (octaaf !== null && !this.#octaven.has(octaaf)) {
      return this.#refuse(`Covenant names no declared Octaaf: ${octaaf}.`);
    }
    const scheduled = this.#schedule(
      {
        kind: "covenant",
        at,
        relatie: relationReference(command.relatie),
        spectrum: command.spectrum ?? null,
        payload: jsonCopy(command, "covenant")
      },
      octaaf
    );
    if (at === this.#moment) this.advanceTo(this.#moment);
    return scheduled;
  }

  read(name = null, moment = this.#moment) {
    this.#assertHostBoundary();
    if (moment !== this.#moment) {
      return this.#refuse(
        `The Veld can be read only between events at its current moment (${this.#moment}).`
      );
    }
    if (name !== null) {
      if (this.#readCache.has(name)) return this.#readCache.get(name);
      const declaration = this.#relatieDeclaration(name);
      const { instance, runtime } = this.#wetten.get(declaration.octaaf);
      const reading = deepFreeze(jsonCopy(
        instance.read(name, runtime, moment),
        `${name} read model`
      ));
      this.#readCache.set(name, reading);
      return reading;
    }
    return this.snapshot();
  }

  snapshot() {
    this.#assertHostBoundary();
    if (this.#snapshotCache !== null) return this.#snapshotCache;
    const relaties = {};
    const octaven = {};
    for (const [name, octaaf] of this.#octaven) {
      const { instance, runtime } = this.#wetten.get(name);
      setOwn(octaven, name, {
        medium: jsonCopy(octaaf.medium, `${name} Medium`),
        snapshot: jsonCopy(
          instance.snapshot(runtime),
          `${name} snapshot`
        )
      });
    }
    for (const name of this.#relations.keys()) {
      const declaration = this.#relations.get(name);
      const { instance, runtime } = this.#wetten.get(declaration.octaaf);
      const cached = this.#readCache.get(name);
      const reading = cached ?? jsonCopy(
        instance.read(name, runtime, this.#moment),
        `${name} read model`
      );
      setOwn(relaties, name, reading);
    }
    const snapshot = deepFreeze({
      moment: this.#moment,
      octaven,
      relaties
    });
    this.#snapshotCache = snapshot;
    for (const [name, reading] of Object.entries(relaties)) {
      this.#readCache.set(name, snapshot.relaties[name] ?? reading);
    }
    return snapshot;
  }

  save() {
    this.#assertHostBoundary();
    const declaration = jsonCopy(
      {
        moment: 0,
        octaven: [...this.#octaven.values()].map((octaaf) => ({
          ...octaaf,
          wet: octaaf.wet.id
        })),
        relaties: [...this.#relations.values()].filter((relatie) => !this.#born.has(relatie.naam))
      },
      "Veld declaration"
    );
    const born = jsonCopy(
      [...this.#born].map((name) => this.#relations.get(name)),
      "born Relaties"
    );
    const wetten = {};
    for (const [name, { instance }] of this.#wetten) {
      setOwn(wetten, name, jsonCopy(instance.save(), `${name} Wet state`));
    }
    return deepFreeze({
      format: SAVE_FORMAT,
      version: SAVE_VERSION,
      moment: this.#moment,
      recordSequence: this.#recordSequence,
      halted: this.#halted,
      declaration,
      born,
      queue: jsonCopy(this.#queue.save(), "event schedule"),
      wetten
    });
  }

  #take(event) {
    const relatie = event.relatie === null
      ? null
      : this.#relatieDeclaration(event.relatie);
    const octaafName = event.octaaf ??
      (relatie === null ? this.#octaven.keys().next().value : relatie.octaaf);
    const wet = this.#wetten.get(octaafName);
    if (wet === undefined) {
      throw new InvariantViolationError(
        `Scheduled event names unknown Octaaf ${octaafName}.`
      );
    }

    const method = event.kind === "schrift"
      ? wet.instance.write
      : event.kind === "covenant"
        ? wet.instance.covenant
        : wet.instance.handle;
    // Formal Structure §XVII: every change is recorded with the event that
    // made it. What the Wet records during the event is held until the
    // event's own entry is out, and then carries that entry as its maker.
    this.#pending = [];
    let result = false;
    try {
      result = method.call(wet.instance, event, wet.runtime);
    } finally {
      const pending = this.#pending;
      this.#pending = null;
      let maker = { kind: event.kind, taken: false };
      if (result !== false && pending !== null) {
        const entry = this.#emitEventRecord(event, result);
        if (entry) maker = { kind: event.kind, sequence: entry.sequence };
      }
      for (const [kind, record] of pending ?? []) {
        this.#emit(kind, { ...record, madeBy: record.madeBy ?? maker });
      }
    }
  }

  [WET_RUNTIME.relaties](octaaf) {
    return this.#relatieDeclarationsFor(octaaf);
  }

  [WET_RUNTIME.relatie](name) {
    return this.#relatieDeclaration(name);
  }

  // What a Wet plans goes straight into the schedule; it reads no copy back.
  [WET_RUNTIME.schedule](event, octaaf) {
    return this.#schedule(event, octaaf, { quiet: true });
  }

  [WET_RUNTIME.cancel](predicate) {
    return this.#cancel(predicate);
  }

  [WET_RUNTIME.emit](kind, record) {
    return this.#emit(kind, record);
  }

  [WET_RUNTIME.refuse](message, record) {
    return this.#refuse(message, record);
  }

  [WET_RUNTIME.declare](relatie, octaaf) {
    if (!relatie || typeof relatie.naam !== "string" || this.#relations.has(relatie.naam)) {
      throw new InvariantViolationError(`A Wet declared a Relatie without a name of its own: ${relatie?.naam}.`);
    }
    const declared = deepFreeze(jsonCopy({ ...relatie, octaaf }, "born Relatie"));
    this.#relations.set(declared.naam, declared);
    this.#born.add(declared.naam);
    return declared;
  }

  [WET_RUNTIME.forget](name) {
    if (!this.#born.has(name)) return false;
    this.#queue.removeWhere((item) => item.relatie === name);
    this.#relations.delete(name);
    this.#born.delete(name);
    return true;
  }

  [WET_RUNTIME.halt](message, record) {
    if (!this.#processing) {
      throw new InvariantViolationError("A Wet can halt its Veld only during an event.");
    }
    const code = record.code ?? "UNSUPPORTED_PATH";
    this.#emit("refusal", {
      relatie: record.relatie ?? null,
      other: record.other ?? null,
      spectrum: record.spectrum ?? null,
      what: { ...record, code, reason: message }
    });
    if (this.#halted === null) {
      this.#halted = { moment: this.#moment, code, reason: message };
    }
    return false;
  }

  #emitEventRecord(event, result) {
    if (!CORE_RECORD_KINDS.has(event.kind)) return null;
    return this.#emit(event.kind, {
      relatie: event.relatie,
      spectrum: event.spectrum,
      what:
        result && typeof result === "object" && result.what
          ? result.what
          : event.carries ?? event.payload ?? {},
      madeBy: event.madeBy ??
        (HOST_EVENTS.has(event.kind) ? "host" : "schedule")
    });
  }

  #schedule(event, octaafName, { quiet = false } = {}) {
    if (this.#opened && this.#processing === false && (event.at ?? this.#moment) < this.#moment) {
      return this.#refuse("An event cannot be scheduled in the past.");
    }
    const kind = event.kind;
    const priority = EVENT_PRIORITIES[kind];
    if (priority === undefined) {
      throw new HostRefusalError(`Unknown scheduled event kind: ${kind}.`, {
        code: "INVALID_EVENT"
      });
    }
    if (
      this.#processing &&
      event.at === this.#moment &&
      this.#activePriority !== null &&
      priority < this.#activePriority
    ) {
      throw new InvariantViolationError(
        `${kind} was planned at a current moment after priority ${this.#activePriority} had run.`
      );
    }
    if (!Number.isFinite(event.at) || event.at < this.#moment) {
      return this.#refuse("A scheduled event needs a finite future or current moment.");
    }
    if (event.relatie !== null) this.#relatieDeclaration(event.relatie);
    if (octaafName !== null && !this.#octaven.has(octaafName)) {
      return this.#refuse(`No Octaaf named ${octaafName} stands in this Veld.`);
    }
    const scheduled = {
      t: event.at,
      prio: priority,
      rank: event.rank ?? 0,
      name: eventName(event),
      kind,
      octaaf: octaafName,
      relatie: event.relatie ?? null,
      spectrum: event.spectrum ?? null,
      payload: event.payload ?? {}
    };
    if (event.version !== undefined) scheduled.version = event.version;
    if (event.carries !== undefined) scheduled.carries = event.carries;
    if (event.madeBy !== undefined) scheduled.madeBy = event.madeBy;
    const queued = this.#queue.push(scheduled);
    return quiet ? null : deepFreeze(jsonCopy(queued, "scheduled event"));
  }

  #cancel(predicate) {
    return this.#queue.removeWhere(predicate);
  }

  #emit(kind, record = {}) {
    if (this.#pending !== null) {
      this.#pending.push([kind, record]);
      return null;
    }
    this.#recordSequence += 1;
    // An entry no one reads is numbered and handed to no one.
    if (!this.#records.wants(kind)) {
      return { sequence: this.#recordSequence, kind };
    }
    return this.#records.emit({
      moment: this.#moment,
      sequence: this.#recordSequence,
      kind,
      relatie: record.relatie ?? null,
      other: record.other ?? null,
      spectrum: record.spectrum ?? null,
      what: jsonCopy(record.what ?? {}, "record payload"),
      madeBy: record.madeBy ?? this.#provenance ?? "host"
    });
  }

  #refuse(message, record = {}) {
    const pending = this.#pending;
    this.#pending = null;
    for (const [kind, held] of pending ?? []) {
      this.#emit(kind, {
        ...held,
        madeBy: held.madeBy ?? { kind: "refused event", taken: false }
      });
    }
    this.#emit("refusal", {
      relatie: record.relatie ?? null,
      other: record.other ?? null,
      spectrum: record.spectrum ?? null,
      what: {
        ...record,
        reason: message
      }
    });
    throw new HostRefusalError(message, {
      code: record.code ?? "HOST_REFUSAL"
    });
  }

  #relationOctaaf(name) {
    return name === null
      ? this.#octaven.keys().next().value
      : this.#relatieDeclaration(name).octaaf;
  }

  #relatieDeclarationsFor(octaaf) {
    return [...this.#relations.values()].filter(
      (relatie) => relatie.octaaf === octaaf
    );
  }

  #relatieDeclaration(name) {
    const declaration = this.#relations.get(name);
    if (declaration === undefined) {
      throw this.#refuse(`No Relatie named ${name} stands in this Veld.`, {
        relatie: name
      });
    }
    return declaration;
  }

  #assertHostBoundary() {
    this.#assertOpened();
    if (this.#processing) {
      throw new HostRefusalError(
        "A host may read or write the Veld only between events.",
        { code: "HOST_DURING_EVENT" }
      );
    }
  }

  #assertNotHalted() {
    if (this.#halted !== null) {
      throw new HostRefusalError(
        `The Veld stopped at ${this.#halted.moment}: ${this.#halted.reason}`,
        { code: this.#halted.code }
      );
    }
  }

  #declarationRecord() {
    return {
      octaven: [...this.#octaven.values()].map((octaaf) => ({
        ...octaaf,
        wet: octaaf.wet.id ?? octaaf.wet.name
      })),
      relaties: [...this.#relations.values()]
    };
  }

  #assertOpened() {
    if (!this.#opened) {
      throw new InvariantViolationError("The Veld is not open.");
    }
  }

  #assertSchedule() {
    const next = this.#queue.peek();
    if (next && next.t < this.#moment) {
      throw new InvariantViolationError(
        `The schedule holds ${next.kind} in the past at ${next.t}; the Veld stands at ${this.#moment}.`
      );
    }
  }

  #invalidateReads() {
    this.#snapshotCache = null;
    this.#readCache.clear();
    this.#pullCache.clear();
  }

  #openingError(message, cause) {
    return new OpeningRefusedError(message, {
      code: "OPENING_FAILED",
      cause
    });
  }
}

export { SAVE_FORMAT, SAVE_VERSION };

