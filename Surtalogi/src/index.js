import { Veld } from "./veld.js";
import { SpeelgoedWet } from "./wetten/speelgoed.js";

export { Veld } from "./veld.js";
export { Wet } from "./wet.js";
export { SpeelgoedWet } from "./wetten/speelgoed.js";
export { Vervorming } from "./vervorming.js";
export { EventQueue } from "./queue.js";
export { ARITHMETIC_EPSILON } from "./math.js";
export { RecordBus, RECORD_KINDS, consoleLogger } from "./records.js";
export {
  SurtalogiError,
  OpeningRefusedError,
  HostRefusalError,
  InvariantViolationError,
  PersistenceError
} from "./errors.js";
export * from "./formulas.js";

export const VERSION = "1.0.0";

export function open(declaration, options = {}) {
  return Veld.open(declaration, options);
}

export function load(saved, options = {}) {
  const wetten = options.wetten ?? [SpeelgoedWet];
  return Veld.load(saved, { ...options, wetten });
}

