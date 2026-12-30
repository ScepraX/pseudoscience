import {
  eigenMotion,
  eigenValueAt,
  crossingMoment,
  passingMoment,
  passingOf,
  sideAt,
  sideOf,
  valueOf,
  weightedCrossingMoment,
  positivePart
} from "./math.js";

export function pole(value, threshold) {
  return value > threshold ? 1 : 0;
}

export function bindingRead({ leeg, trouwZelf, poleZelf, sides }) {
  return leeg + trouwZelf * poleZelf +
    sides.reduce((sum, side) => sum + side.trouw * side.poleRead, 0);
}

export function bindingStanding({ leeg, trouwZelf, poleZelf, sides }) {
  return leeg + trouwZelf * poleZelf +
    sides.reduce((sum, side) => sum + side.trouw * side.poleStanding, 0);
}

export function vonkParts({ direction, eigenTrouw, eigenZelfPole, partners }) {
  const self = direction * eigenTrouw * eigenZelfPole;
  return Object.freeze([
    self,
    ...partners.map(
      (partner) => direction * partner.trouw * partner.poleStanding
    )
  ]);
}

// Formal Structure §II, Trouw: ⌊ x ⌋_q = sgn( x ) · y_q · ⌊ | x | / y_q ⌋, a
// step x in whole Quanta of y_q, towards nothing. A step read within a hair of
// a whole number of Quanta is that number: what arithmetic loses is no part.
export const QUANTUM_HAIR = 1e-9;

export function quantaIn(value, yq) {
  return Math.floor(Math.abs(value) / yq + QUANTUM_HAIR);
}

export function inWholeQuanta(step, yq) {
  return Math.sign(step) * quantaIn(step, yq) * yq;
}

// Formal Structure §II, Trouw: y_KK ← y_KK + ⌊ ρ · ( T_KK + Σⱼ T_Kj ) ⌋_q, the
// Trouw held as a whole number of Quanta before and after. Without y_q the
// step is read whole, as the formula stands without its Quanta.
export function learnTrouw(trouw, parts, rho, yq = 0) {
  const step = rho * parts.reduce((sum, part) => sum + part, 0);
  if (!(yq > 0)) return trouw + step;
  const held = Math.round(trouw / yq);
  return (held + Math.sign(step) * quantaIn(step, yq)) * yq;
}

export function tijd({
  inherited,
  positiveTrouw,
  energyPerEfold
}) {
  return inherited * Math.exp(positiveTrouw / energyPerEfold);
}

// Formal Structure §II, Tijd: εᵢ = nᵢ · ( y⁺_ii·n_ii + Σⱼ y⁺_ij·nⱼ ), the
// positive Trouw a Relatie holds in Naar-mode.
export function energyHeld({ eigen, trouwZelf, poleZelf, partners }) {
  return eigen * (
    positivePart(trouwZelf) * poleZelf +
    partners.reduce(
      (sum, partner) =>
        sum + positivePart(partner.trouw) * partner.poleOther,
      0
    )
  );
}

// Formal Structure §VI, The Vonk: what one Relatie holds, its one Trouw once,
// joined, and only where every side it binds stands across. A Solo's own
// Trouw binds its Eigen and its Zelf; a Duo's binds its two sides.
export function bindingEnergie({ trouw, joined, poles }) {
  if (!joined) return 0;
  return trouw * poles.reduce((product, pole) => product * pole, 1);
}

export function marge({ bindingAcross, threshold, trouwZelf }) {
  return Math.min(
    bindingAcross - threshold,
    0.5 * trouwZelf +
    positivePart(bindingAcross - trouwZelf - threshold)
  );
}

// Formal Structure §II, Wijk: L̂ᵢ = L_◌ · exp( −η̂ᵢ / ‖υ‖ ).
export function wijk({ mediumYield, marge, distortion }) {
  if (!(distortion > 0)) return mediumYield;
  return mediumYield * Math.exp(-positivePart(marge) / distortion);
}

// Formal Structure §II, Wijk: L_◌ = 1 − exp( −Δt / (τ_◌·tᵢ) ), how much one
// look of a Zelf at itself can wear where no Marge holds it, Δt the time since
// that Zelf last looked at itself.
export function mediumYield({ elapsed, tauM, tijd }) {
  return -Math.expm1(-elapsed / (tauM * tijd));
}

// Formal Structure §II, Echo: I·E'' + τ·E' = reading − E, with
// I = I⁰·τ². The look advances the exact filter state over the time it read.
export function echoStep({ echo, rate, reading, elapsed, tau, inertia0 }) {
  if (!(elapsed > 0) || !(tau > 0)) return { echo, rate };
  const span = elapsed / tau;
  if (!Number.isFinite(span)) return { echo: reading, rate: 0 };
  const gap = echo - reading;
  const speed = rate * tau;
  if (!(inertia0 > Number.EPSILON)) {
    const decay = Math.exp(-span);
    return {
      echo: reading + gap * decay,
      rate: -gap * decay / tau
    };
  }
  if (inertia0 < 0.25) {
    const discriminant = Math.sqrt(1 - 4 * inertia0);
    const slow = -2 / (1 + discriminant);
    const fast = -(1 + discriminant) / (2 * inertia0);
    const slowPart = (speed - fast * gap) / (slow - fast);
    const fastPart = gap - slowPart;
    const slowAt = slowPart * Math.exp(slow * span);
    const fastAt = fastPart * Math.exp(fast * span);
    return {
      echo: reading + slowAt + fastAt,
      rate: (slow * slowAt + fast * fastAt) / tau
    };
  }
  const decay = 1 / (2 * inertia0);
  if (inertia0 === 0.25) {
    const bend = speed + 2 * gap;
    const curve = gap + bend * span;
    const factor = Math.exp(-2 * span);
    return {
      echo: reading + curve * factor,
      rate: (bend - 2 * curve) * factor / tau
    };
  }
  const frequency = Math.sqrt(4 - 1 / inertia0) / (2 * Math.sqrt(inertia0));
  const swing = (speed + decay * gap) / frequency;
  const cosine = Math.cos(frequency * span);
  const sine = Math.sin(frequency * span);
  const factor = Math.exp(-decay * span);
  const nextGap = factor * (gap * cosine + swing * sine);
  return {
    echo: reading + nextGap,
    rate: factor * (
      speed * cosine - (decay * swing + frequency * gap) * sine
    ) / tau
  };
}

export function growGewenning({
  gewenning,
  gain,
  signTrouw,
  reach,
  near
}) {
  return gewenning + gain * signTrouw * reach * near;
}

export function growDiepte({
  diepte,
  gain,
  signTrouw,
  reach,
  near,
  gewenning
}) {
  return diepte +
    gain *
    signTrouw *
    positivePart(reach * near - Math.abs(gewenning));
}

export function fadeGewenning(value, fade) {
  return (1 - fade) * value;
}

// Formal Structure §II, Gewenning and Diepte: z_ij ← ( 1 − κ_z ) · z_ij, κ_z
// the less the greater its holder's Greep; slowing is by how much less.
export function fadeDiepte(value, fade, greep = 0, slowing = 0) {
  return (1 - fade / (1 + slowing * greep)) * value;
}

// Formal Structure §III, Zin: Dᵢ·π̂ᵢⱼ·ζᵢⱼ, with ζ falling as Ẑ + ẑ grows.
export function zinStrength({ trek, reach, gewenning, diepte, decay }) {
  return trek *
    reach /
    (1 + decay * (Math.abs(gewenning) + Math.abs(diepte)));
}

// Formal Structure §IV, Waarneming: one Spectrum's term of
// χᵢⱼ = Σ_C Dᵢ,C·πᵢⱼ·ζᵢⱼ·wᵢ,C, with Dᵢ,C in full where its Zin aims at j on C;
// wᵢ,C = 1 where it aims at none on C, and J_ii / Jᵢ where it aims at another,
// nothing where its Zelf gives it no Greep.
export function lookClaim({
  trek,
  reach,
  gewenning,
  diepte,
  decay,
  aim,
  greepZelf,
  greep
}) {
  if (aim === "this") return trek * reach;
  const w = aim === "none" ? 1 : greepZelf > 0 ? greepZelf / greep : 0;
  return zinStrength({ trek, reach, gewenning, diepte, decay }) * w;
}

export function gapHelling(previousGap, currentGap, elapsed) {
  if (!(elapsed > 0) || previousGap === 0) return 0;
  return -(currentGap - previousGap) / (elapsed * previousGap);
}

// Formal Structure §VII, Reciprocation trajectories: every switch is decided
// from the Relatie's own gap and Helling, with half its Trouw as the Marge.
export function trajectorySwitch({
  state,
  previousGap,
  currentGap,
  helling,
  previousHelling,
  keptSide,
  frozenGap,
  elapsed,
  awakened = false,
  thetaLambda,
  trouw
}) {
  if (!(elapsed > 0)) return null;
  const margin = 0.5 * Math.abs(trouw);
  const side = Math.sign(currentGap);
  const turned = keptSide !== 0 && side !== 0 && side !== keptSide;
  const pastParity = turned && Math.abs(currentGap) > margin;
  const moving = Math.abs(helling) > thetaLambda;
  const stopped = Math.abs(previousHelling) > thetaLambda && !moving;
  if (state === "Dood") {
    if (!awakened || !moving || Math.abs(currentGap - frozenGap) <= margin) return null;
    return pastParity
      ? { name: "Herrijzenis", from: "Dood", to: "Leven", direction: 1, thresholds: 2 }
      : { name: "Ontdooiing", from: "Dood", to: "Zweven", direction: 1, thresholds: 1 };
  }
  if (state === "Leven") {
    if (stopped) {
      return { name: "Verkwisting", from: "Leven", to: "Dood", direction: -1, thresholds: 2 };
    }
    if (side === keptSide && Math.abs(currentGap) > Math.abs(previousGap)) {
      return { name: "Bezinking", from: "Leven", to: "Zweven", direction: -1, thresholds: 1 };
    }
    return null;
  }
  if (pastParity) {
    return { name: "Ontwaking", from: "Zweven", to: "Leven", direction: 1, thresholds: 1 };
  }
  if (stopped && Math.abs(currentGap) > margin) {
    return { name: "Verstijving", from: "Zweven", to: "Dood", direction: -1, thresholds: 1 };
  }
  return null;
}

export {
  eigenMotion,
  eigenValueAt,
  crossingMoment,
  passingMoment,
  passingOf,
  sideAt,
  sideOf,
  valueOf,
  weightedCrossingMoment,
  positivePart
};

