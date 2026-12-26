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

export function eigenValueAt(motion, moment) {
  if (motion.wait !== null) return motion.th;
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

  const ratio =
    (motion.x0 - motion.target) / (motion.th - motion.target);
  if (!(ratio > 1)) return null;
  const result = moment + motion.T * Math.log1p(ratio - 1);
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

export function weightedCrossingMoment(terms, threshold, pole, moment) {
  if (terms.length !== 2) {
    throw new TypeError("A weighted Duo crossing needs exactly two terms.");
  }
  const totalWeight = terms.reduce((sum, term) => sum + term.weight, 0);
  const weightedTerms = totalWeight > 0
    ? terms
    : terms.map((term) => ({ ...term, weight: 1 }));
  const weightSum = weightedTerms.reduce(
    (sum, term) => sum + term.weight,
    0
  );
  const normalized = weightedTerms.map((term) => ({
    weight: term.weight / weightSum,
    motion: term.motion
  }));
  const direction = pole === 0 ? 1 : -1;
  const valueAt = (time) => normalized.reduce(
    (sum, term) =>
      sum + term.weight * eigenValueAt(term.motion, time),
    0
  );
  const atStart = direction * (valueAt(moment) - threshold);
  if (atStart > 0) return { moment, met: false };
  if (atStart === 0) return { moment, met: true };

  const components = normalized.map(({ weight, motion }) => {
    if (motion.wait !== null) {
      return {
        constant: weight * motion.th,
        amplitude: 0,
        rate: 0
      };
    }
    const elapsedValue = eigenValueAt(motion, moment);
    return {
      constant: weight * motion.target,
      amplitude: weight * (elapsedValue - motion.target),
      rate: 1 / motion.T
    };
  });
  const valueAfter = (elapsed) =>
    components.reduce(
      (sum, component) =>
        sum +
        component.constant +
        component.amplitude * Math.exp(-component.rate * elapsed),
      0
    ) - threshold;
  const directed = (elapsed) => direction * valueAfter(elapsed);
  const infinity = components.reduce(
    (sum, component) => sum + component.constant,
    0
  ) - threshold;

  const turningPoints = [];
  const [a, b] = components;
  if (a.rate !== b.rate && a.amplitude !== 0 && b.amplitude !== 0) {
    const ratio = -b.amplitude * b.rate / (a.amplitude * a.rate);
    if (ratio > 0) {
      const elapsed = -Math.log(ratio) / (a.rate - b.rate);
      if (elapsed > 0 && Number.isFinite(elapsed)) turningPoints.push(elapsed);
    }
  }
  turningPoints.push(Infinity);

  let left = 0;
  let leftValue = directed(left);
  for (const rawRight of turningPoints) {
    let right = rawRight;
    const rightValue = rawRight === Infinity
      ? direction * infinity
      : directed(rawRight);
    if (rightValue > 0) {
      if (rawRight === Infinity) {
        right = Math.max(
          1 / Math.max(a.rate, b.rate),
          Number.EPSILON
        );
        while (directed(right) <= 0 && right < Number.MAX_VALUE / 2) {
          right *= 2;
        }
        if (!(directed(right) > 0)) return null;
      }
      if (leftValue === 0) return { moment: moment + left, met: true };
      for (let iteration = 0; iteration < 80; iteration += 1) {
        const middle = (left + right) / 2;
        const middleValue = directed(middle);
        if (middleValue > 0) {
          right = middle;
        } else {
          left = middle;
          leftValue = middleValue;
        }
        if (right - left <= Number.EPSILON * Math.max(1, right)) break;
      }
      return {
        moment: moment + (left + right) / 2,
        met: false
      };
    }
    left = right;
    leftValue = rightValue;
  }
  return null;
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

