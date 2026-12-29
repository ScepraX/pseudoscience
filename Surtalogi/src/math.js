export const ARITHMETIC_EPSILON = 256 * Number.EPSILON;

export function positivePart(value) {
  return value > 0 ? value : 0;
}

export function interpolate(range, unit) {
  return range[0] + (range[1] - range[0]) * unit;
}

export function eigenMotion(x, threshold, pole = 0) {
  return {
    x0: x,
    t0: 0,
    target: x,
    T: 1,
    th: threshold,
    n: pole,
    wait: null,
    version: 0
  };
}

// Formal Structure §II, A course is kept as it ran: the first motion kept
// stands at its opening value for every moment before it began.
export function eigenValueAt(motion, moment) {
  if (motion.wait !== null) return motion.th;
  if (moment <= motion.t0) return motion.x0;
  return motion.target +
    (motion.x0 - motion.target) *
    Math.exp(-(moment - motion.t0) / motion.T);
}

export function crossingMoment(motion, moment) {
  if (motion.wait !== null) return null;

  const distanceFromThreshold = motion.x0 - motion.th;
  const targetFromThreshold = motion.target - motion.th;
  if (motion.n === 0) {
    if (
      distanceFromThreshold > 0 ||
      (distanceFromThreshold === 0 && targetFromThreshold > 0)
    ) {
      return { moment, met: distanceFromThreshold === 0 };
    }
    if (targetFromThreshold <= 0) return null;
  } else {
    if (
      distanceFromThreshold < 0 ||
      (distanceFromThreshold === 0 && targetFromThreshold < 0)
    ) {
      return { moment, met: distanceFromThreshold === 0 };
    }
    if (targetFromThreshold >= 0) return null;
  }

  // Solved in the form that keeps its digits, so one that stands a hair short
  // of its Drempel on its way past it crosses it too.
  const result = moment +
    motion.T * Math.log1p(-distanceFromThreshold / targetFromThreshold);
  return Number.isFinite(result)
    ? { moment: result, met: false }
    : null;
}

// The moment a motion passes a level on its way, after `from`, or null where
// it does not: solved from the motion, in the form that keeps its digits.
export function passingMoment(motion, level, from) {
  if (motion.wait !== null) return null;
  const start = Math.max(from, motion.t0);
  const x = eigenValueAt(motion, start);
  if (!((x - level) * (motion.target - level) < 0)) return null;
  return start + motion.T * Math.log1p((x - level) / (level - motion.target));
}

// Which side of a level a motion stands on at a moment. At the level itself it
// is the side it is heading for, and one that waits there keeps its pole.
export function sideAt(motion, moment, level) {
  const x = eigenValueAt(motion, Math.max(moment, motion.t0));
  if (Math.abs(x - level) > 1e-12 * Math.max(1, Math.abs(level))) return x > level ? 1 : 0;
  if (motion.wait !== null || motion.target === level) return motion.n;
  return motion.target > level ? 1 : 0;
}

// Where what several motions come to together stands against a level, each by
// its weight and as it stood its delay before, and how far it goes on from
// there: how fast that moves, over the quickest course among them. What only
// comes to rest at the level goes no further than it still stands from it.
function together(terms, moment, level) {
  let above = 0;
  let slope = 0;
  let whole = 0;
  let quickest = Infinity;
  for (const { weight, motion, delay = 0 } of terms) {
    const x = eigenValueAt(motion, Math.max(moment - delay, motion.t0));
    above += weight * (x - level);
    whole += weight;
    if (motion.wait !== null) continue;
    slope += weight * (motion.target - x) / motion.T;
    quickest = Math.min(quickest, motion.T);
  }
  return { above: above / whole, goes: quickest < Infinity ? slope * quickest / whole : 0 };
}

// What several motions come to together at a moment.
export function valueOf(terms, moment) {
  return together(terms, moment, 0).above;
}

// A hair of a level: what stands nearer to it stands at it.
const atLevel = (level) => 1e-12 * Math.max(1, Math.abs(level));

// Formal Structure §VI, At a Drempel: which side of a level they stand on
// together. At the level itself it is the side they go on to, and where they
// only come to rest there, the side they came from, given as their pole.
export function sideOf(terms, moment, level, pole) {
  const { above, goes } = together(terms, moment, level);
  const hair = atLevel(level);
  if (Math.abs(above) > hair) return above > 0 ? 1 : 0;
  return Math.abs(goes) > hair ? (goes > 0 ? 1 : 0) : pole;
}

// Where a sum c + Σ aₖ·e^(−rₖ·τ) that only rises between two moments passes
// nothing there.
function passingBetween(rest, rates, parts, left, right) {
  let at = (left + right) / 2;
  for (let step = 0; step < 200; step += 1) {
    let value = rest;
    let slope = 0;
    for (let k = 0; k < rates.length; k += 1) {
      const part = parts[k] * Math.exp(-rates[k] * at);
      value += part;
      slope -= rates[k] * part;
    }
    if (value > 0) right = at;
    else left = at;
    const near = at - value / slope;
    // Every third step halves what is left, however slowly the others close.
    const next = step % 3 < 2 && near > left && near < right ? near : (left + right) / 2;
    if (Math.abs(next - at) <= 2 * Number.EPSILON * Math.max(1, at)) return next;
    at = next;
  }
  return at;
}

// The first moment from `from` on, and before `until`, at which several motions
// together pass a level, away from the side they stand on, or null where they
// do not. What they come to is c + Σ aₖ·e^(−rₖ·τ), read here above nothing once
// it has passed. Over a stretch each part lies between what it is at its two
// ends, so the sum and its slope do as well: a stretch over which it cannot
// come above nothing, or only falls, holds no passing; one over which it only
// rises holds one at most; and any other is halved, the nearer half first.
export function passingOf(terms, level, side, from, until = Infinity) {
  if (terms.length === 1) {
    const [{ motion, delay = 0 }] = terms;
    const at = passingMoment(motion, level, from - delay);
    if (at === null || (motion.target > level ? 1 : 0) === side) return null;
    return at + delay < until ? at + delay : null;
  }
  const direction = side === 1 ? -1 : 1;
  const rates = [];
  const parts = [];
  let rest = 0;
  let above = 0;
  let below = 0;
  let slowest = Infinity;
  for (const { weight, motion, delay = 0 } of terms) {
    const x = eigenValueAt(motion, Math.max(from - delay, motion.t0));
    const target = motion.wait === null ? motion.target : x;
    const part = direction * weight * (x - target);
    rest += direction * weight * (target - level);
    if (part === 0) continue;
    rates.push(1 / motion.T);
    parts.push(part);
    slowest = Math.min(slowest, 1 / motion.T);
    if (part > 0) above += part;
    else below -= part;
  }
  if (!(rest + above > 0) || parts.length === 0) return null;
  // Past here it stands on one side for good. Where one part alone still
  // moves it passes exactly there, so the end lies a hair further.
  const settled = rest < 0 ? Math.log(above / -rest) : rest > 0 ? Math.log(below / rest) : 700;
  const end = Math.min(until - from, (Math.max(0, settled) + 1e-9) / slowest);
  const stretches = [end, 0];
  while (stretches.length > 0) {
    const left = stretches.pop();
    const right = stretches.pop();
    let most = rest;
    let last = rest;
    let fastest = 0;
    let least = 0;
    for (let k = 0; k < rates.length; k += 1) {
      const before = parts[k] * Math.exp(-rates[k] * left);
      const after = parts[k] * Math.exp(-rates[k] * right);
      last += after;
      most += Math.max(before, after);
      fastest -= rates[k] * Math.min(before, after);
      least -= rates[k] * Math.max(before, after);
    }
    if (!(most > 0) || !(fastest > 0)) continue;
    const middle = (left + right) / 2;
    const whole = !(middle > left && middle < right) || right - left <= 4 * Number.EPSILON * Math.max(1, from + right);
    if (least >= 0 || whole) {
      if (last > 0) return from + (whole ? right : passingBetween(rest, rates, parts, left, right));
      continue;
    }
    stretches.push(right, middle, middle, left);
  }
  return null;
}

// The moment a Relatie of Leden crosses: where its Leden's Eigens, read
// together, reach its Drempel from the side its pole stands on.
export function weightedCrossingMoment(terms, threshold, pole, moment) {
  const weighed = terms.some((term) => term.weight > 0)
    ? terms
    : terms.map((term) => ({ ...term, weight: 1 }));
  const direction = pole === 0 ? 1 : -1;
  const { above, goes } = together(weighed, moment, threshold);
  const hair = atLevel(threshold);
  if (Math.abs(above) > hair) {
    if (direction * above > 0) return { moment, met: false };
  } else if (direction * goes > hair) {
    return { moment, met: true };
  }
  const at = passingOf(weighed, threshold, pole, moment);
  return at === null ? null : { moment: at, met: false };
}

export class CompensatedSum {
  #sum = 0;
  #correction = 0;

  add(value) {
    const next = this.#sum + value;
    this.#correction += Math.abs(this.#sum) >= Math.abs(value)
      ? (this.#sum - next) + value
      : (value - next) + this.#sum;
    this.#sum = next;
    return this.value;
  }

  get value() {
    return this.#sum + this.#correction;
  }

  save() {
    return { sum: this.#sum, correction: this.#correction };
  }

  restore(state) {
    if (
      !state ||
      !Number.isFinite(state.sum) ||
      !Number.isFinite(state.correction)
    ) {
      throw new TypeError("Invalid compensated-sum state.");
    }
    this.#sum = state.sum;
    this.#correction = state.correction;
  }
}

