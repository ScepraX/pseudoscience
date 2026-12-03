// Formal Structure §I.1: indeterminism enters only through the Vervorming of
// a look, and no Veld is made to repeat. This source keeps no seed, no key and
// no draw: each value is drawn by chance for the look that asks for it, and
// nothing in a save or a record can draw it again.

// Chance is fetched from the platform in batches; each word is used once,
// by the draw that asks for it, and nothing of a batch is saved or recorded.
const BATCH = 4096;
const words = new Uint32Array(BATCH);
let next = BATCH;

function chanceUnit() {
  const crypto = globalThis.crypto;
  if (crypto && typeof crypto.getRandomValues === "function") {
    if (next + 2 > BATCH) {
      crypto.getRandomValues(words);
      next = 0;
    }
    const high = words[next++];
    const low = words[next++];
    // 53 random bits, strictly inside (0, 1).
    return ((high >>> 5) * 67_108_864 + (low >>> 6) + 0.5) /
      9_007_199_254_740_992;
  }
  let value = 0;
  while (value === 0) value = Math.random();
  return value;
}

export class Vervorming {
  #draws = 0;

  // How many draws were taken since the count was last read, so each look can
  // name the draws it served.
  takeCount() {
    const count = this.#draws;
    this.#draws = 0;
    return count;
  }

  // One standard normal value, for one reading of one look. Both values of a
  // pair are never kept for a later look.
  normal() {
    this.#draws += 1;
    const radius = Math.sqrt(-2 * Math.log(chanceUnit()));
    return radius * Math.cos(2 * Math.PI * chanceUnit());
  }

  // How many of n alike, each read on its own, a look carries over where it
  // carries each with chance p: n readings, one for each. Where they are
  // few, each is drawn, the waits between those carried over drawn by
  // chance; where they are too many to count, the share they make is read
  // as one, the shape their crossings take together, and drawn as that shape.
  carried(n, p) {
    if (!(n > 0) || !(p > 0)) return 0;
    if (p >= 1) return n;
    if (p > 0.5) return n - this.carried(n, 1 - p);
    const spread = n * p * (1 - p);
    if (spread > MANY) {
      const count = Math.round(n * p + Math.sqrt(spread) * this.normal());
      return Math.min(n, Math.max(0, count));
    }
    const fall = Math.log1p(-p);
    let count = 0;
    let at = 0;
    for (;;) {
      this.#draws += 1;
      at += Math.floor(Math.log(chanceUnit()) / fall) + 1;
      if (at > n) return count;
      count += 1;
    }
  }
}

// Past this spread, a binomial count reads as its normal shape to within
// what a count of whole ones can tell apart.
const MANY = 400;
