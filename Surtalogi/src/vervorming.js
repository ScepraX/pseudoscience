// Formal Structure §I.1: indeterminism enters only through the Vervorming of
// a look, and no Veld is made to repeat. This source keeps no seed, no key and
// no draw: each value is drawn by chance for the look that asks for it, and
// nothing in a save or a record can draw it again.

function chanceUnit() {
  const crypto = globalThis.crypto;
  if (crypto && typeof crypto.getRandomValues === "function") {
    const words = new Uint32Array(2);
    crypto.getRandomValues(words);
    // 53 random bits, strictly inside (0, 1).
    return ((words[0] >>> 5) * 67_108_864 + (words[1] >>> 6) + 0.5) /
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
}
