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

// Formal Structure §VII: the rate at which a gap closes towards parity, over
// the stretch since it last stepped. A step that starts at parity has no gap
// to close, and reads none.
export function gapHelling(previousGap, currentGap, elapsed) {
  if (!(elapsed > 0) || previousGap === 0) return null;
  return -(currentGap - previousGap) / (elapsed * previousGap);
}

// Formal Structure §VII: a gap has passed parity where it stands on the other
// side of it than the one it kept, by more than the Marge, half its own Trouw.
export function passesParity(gap, keptSide, trouw) {
  return gap * keptSide < 0 && Math.abs(gap) > 0.5 * Math.abs(trouw);
}

// Formal Structure §VII, The switches: a Relatie stands on two Drempels of its
// own, θ_λ on its Helling, whose Naar is moving, and parity on its gap, whose
// Naar is its Echoes meeting. The pole it holds on each is its trajectory, so
// it holds no other memory: Zweven moves, Leven moves and has met, Dood does
// neither. `thresholds` counts the Drempels a switch crosses.
const SWITCHES = Object.freeze(Object.fromEntries([
  ["Ontwaking", "Zweven", "Leven", 1, 1],
  ["Herrijzenis", "Dood", "Leven", 1, 2],
  ["Bezinking", "Leven", "Zweven", -1, 1],
  ["Verkwisting", "Leven", "Dood", -1, 2],
  ["Ontdooiing", "Dood", "Zweven", 1, 1],
  ["Verstijving", "Zweven", "Dood", -1, 1]
].map(([name, from, to, direction, thresholds]) =>
  [name, Object.freeze({ name, from, to, direction, thresholds })])));

// The switch a step of its gap brings, or none. What it reads of a Dood one is
// read only where a crossing has moved its Bindingen again since it froze.
export function trajectorySwitch({
  state,
  previousGap,
  currentGap,
  helling,
  keptSide,
  frozenGap = null,
  thetaLambda,
  trouw
}) {
  const moves = helling !== null && Math.abs(helling) > thetaLambda;
  const stops = helling !== null && Math.abs(helling) < thetaLambda;
  const passed = passesParity(currentGap, keptSide, trouw);
  if (state === "Dood") {
    if (!moves || !(Math.abs(currentGap - frozenGap) > 0.5 * Math.abs(trouw))) return null;
    return passed ? SWITCHES.Herrijzenis : SWITCHES.Ontdooiing;
  }
  if (state === "Leven") {
    if (stops) return SWITCHES.Verkwisting;
    const opens = currentGap * keptSide > 0 && Math.abs(currentGap) > Math.abs(previousGap);
    return opens ? SWITCHES.Bezinking : null;
  }
  if (passed) return SWITCHES.Ontwaking;
  return stops ? SWITCHES.Verstijving : null;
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

