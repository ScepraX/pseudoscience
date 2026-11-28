import { SurtalogiError } from "./errors.js";

export const RECORD_KINDS = Object.freeze([
  "opening",
  "covenant",
  "look",
  "zelf look",
  "schrift",
  "wil",
  "crossing",
  "switch",
  "meeting",
  "vonk",
  "wait",
  "forming",
  "scheiding",
  "einde",
  "start",
  "change",
  "refusal"
]);

const RECORD_KIND_SET = new Set(RECORD_KINDS);

function deepFreeze(value, seen = new WeakSet()) {
  if (value === null || typeof value !== "object" || seen.has(value)) return value;
  seen.add(value);
  for (const child of Object.values(value)) deepFreeze(child, seen);
  return Object.freeze(value);
}

function freezeRecord(record) {
  return deepFreeze(record);
}

export class RecordBus {
  #listeners = new Map();
  #all = new Set();
  #logger = null;

  constructor(logger = null) {
    if (
      logger !== null &&
      (typeof logger !== "object" || typeof logger.record !== "function")
    ) {
      throw new TypeError("A logger must provide a record(record) method.");
    }
    this.#logger = logger;
  }

  on(listener, kind = "*") {
    if (typeof listener !== "function") {
      throw new TypeError("A record listener must be a function.");
    }
    if (kind !== "*" && !RECORD_KIND_SET.has(kind)) {
      throw new SurtalogiError(`Unknown record kind: ${kind}.`, {
        code: "INVALID_RECORD_KIND"
      });
    }
    const target = kind === "*" ? this.#all : this.#listeners;
    if (kind === "*") {
      target.add(listener);
    } else {
      if (!target.has(kind)) target.set(kind, new Set());
      target.get(kind).add(listener);
    }
    let active = true;
    return () => {
      if (!active) return;
      active = false;
      if (kind === "*") target.delete(listener);
      else {
        target.get(kind)?.delete(listener);
        if (target.get(kind)?.size === 0) target.delete(kind);
      }
    };
  }

  wants(kind) {
    return this.#logger !== null || this.#all.size > 0 ||
      (this.#listeners.get(kind)?.size ?? 0) > 0;
  }

  emit(record) {
    if (!RECORD_KIND_SET.has(record.kind)) {
      throw new SurtalogiError(`Unknown record kind: ${record.kind}.`, {
        code: "INVALID_RECORD_KIND"
      });
    }
    const entry = freezeRecord({
      moment: record.moment,
      kind: record.kind,
      sequence: record.sequence,
      relatie: record.relatie ?? null,
      other: record.other ?? null,
      spectrum: record.spectrum,
      what: record.what ?? {},
      madeBy: record.madeBy ?? null
    });
    if (this.#logger) this.#logger.record(entry);
    for (const listener of [...this.#all]) listener(entry);
    for (const listener of [...(this.#listeners.get(entry.kind) ?? [])]) {
      listener(entry);
    }
    return entry;
  }
}

export function consoleLogger(consoleLike = console) {
  return Object.freeze({
    record(record) {
      consoleLike.debug("[Surtalogi]", record);
    }
  });
}

