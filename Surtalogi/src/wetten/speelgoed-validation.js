import { OpeningRefusedError } from "../errors.js";

// Formal Structure §VIII: the kind of a Relatie made to register what moves its
// holder, a Lid of it beside its body.
export const GEVOEL = "Gevoel";

const REQUIRED_OCTAAF_VALUES = Object.freeze([
  "rho",
  "gZ",
  "gz",
  "kZ",
  "kz",
  "zeta",
  "alpha",
  "Tt",
  "beta",
  "kMed",
  "ageMed",
  "S0",
  "Y0",
  "yq"
]);

const REQUIRED_LID_VALUES = Object.freeze([
  "D",
  "t0",
  "lam0",
  "I0",
  "ups",
  "upsR",
  "lean",
  "gR",
  "thetaA",
  "etaA",
  "thetaPi",
  "thetaLambda"
]);

// What a whole holds of a Lid's values: its Trek is its Leden's read together.
const REQUIRED_WHOLE_VALUES = Object.freeze(REQUIRED_LID_VALUES.filter((key) => key !== "D"));

// And what a holder of a Gevoel gives beside them, as the Medium of what stands
// within it: δ⁰, the steps of its own Tijd a signal takes between two of them;
// how much of the one reaches the other; and g, the share its own Leden give
// back of the Warmte between an inside within it and one temperature.
const REQUIRED_HOLDER_VALUES = Object.freeze([...REQUIRED_WHOLE_VALUES, "delta0", "pi0", "g"]);

const REQUIRED_MEDIUM_VALUES = Object.freeze([
  "tauM",
  "speed",
  "reach",
  "warmte"
]);

const REQUIRED_SPECTRUM_VALUES = Object.freeze([
  "drempel",
  "leeg",
  "trouw",
  "zelfEigen",
  "zelfEcho",
  "joined"
]);

function finite(path, value, { min = -Infinity, max = Infinity } = {}) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new OpeningRefusedError(`${path} must be a finite number.`, {
      code: "INVALID_SPEELGOED_VALUE"
    });
  }
  if (value < min || value > max) {
    throw new OpeningRefusedError(
      `${path} must be in [${min}, ${max}].`,
      { code: "INVALID_SPEELGOED_VALUE" }
    );
  }
  return value;
}

// Formal Structure, Axioms (The Quantum): what a Relatie opens at, is
// handed or is given comes in whole Quanta of its Octaaf's y_q, at least one.
function wholeQuanta(path, value, yq) {
  const count = Math.abs(value) / yq;
  if (Math.abs(count - Math.round(count)) > 1e-9 * Math.max(1, count) || Math.round(count) < 1) {
    throw new OpeningRefusedError(
      `${path} must be a whole number of Quanta of yq (${yq}), at least one: it is ${count} of them.`,
      { code: "INVALID_SPEELGOED_VALUE" }
    );
  }
}

function requireObject(path, value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new OpeningRefusedError(`${path} must be an object.`, {
      code: "INVALID_SPEELGOED_VALUE"
    });
  }
  return value;
}

function requireKeys(path, value, keys) {
  for (const key of keys) {
    if (!Object.prototype.hasOwnProperty.call(value, key)) {
      throw new OpeningRefusedError(`${path}.${key} is missing.`, {
        code: "INVALID_SPEELGOED_VALUE"
      });
    }
  }
}

function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.keys(value).sort().map((key) => [key, canonical(value[key])])
  );
}

function rejectUnknownKeys(path, value, keys) {
  const unknown = Object.keys(value).filter((key) => !keys.includes(key));
  if (unknown.length > 0) {
    throw new OpeningRefusedError(
      `${path} has undeclared value${unknown.length === 1 ? "" : "s"}: ${unknown.join(", ")}.`,
      { code: "INVALID_SPEELGOED_VALUE" }
    );
  }
}

function validateSideValues(path, spectrum, members) {
  const sides = requireObject(`${path}.zijden`, spectrum.zijden);
  rejectUnknownKeys(`${path}.zijden`, sides, members);
  for (const reader of members) {
    const side = requireObject(`${path}.zijden.${reader}`, sides[reader]);
    requireKeys(`${path}.zijden.${reader}`, side, ["echo", "Z", "z"]);
    rejectUnknownKeys(`${path}.zijden.${reader}`, side, ["echo", "rate", "Z", "z"]);
    for (const key of ["echo", "rate", "Z", "z"]) {
      if (key !== "rate" || side.rate !== undefined) {
        finite(`${path}.zijden.${reader}.${key}`, side[key]);
      }
    }
  }
}

function validateHolderValues(path, values) {
  finite(`${path}.delta0`, values.delta0, { min: Number.MIN_VALUE });
  finite(`${path}.pi0`, values.pi0, { min: Number.MIN_VALUE, max: 1 });
  finite(`${path}.g`, values.g, { min: 0, max: 1 });
}

// Formal Structure §II.2 and §VIII: a holder that feels is the Duo of its body
// and its Gevoel, which stand in no other Relatie: what is outside it meets it
// as one. Who holds whom, by the name of each of the two.
function validateHolders(relaties, byName) {
  const held = new Map();
  const refuse = (message, code) => { throw new OpeningRefusedError(message, { code }); };
  for (const relatie of relaties) {
    const gevoelens = relatie.leden.filter((lid) => byName.get(lid)?.kind === GEVOEL);
    if (relatie.kind === GEVOEL && relatie.leden.length > 0) {
      refuse(`${relatie.naam}: this Wet runs a Gevoel read as one, never by Leden of its own.`, "UNSUPPORTED_GEVOEL");
    }
    if (gevoelens.length === 0) continue;
    if (gevoelens.length > 1) {
      refuse(`${relatie.naam} holds a second Gevoel: the first already registers each Vonk that moves what it holds.`, "SECOND_GEVOEL");
    }
    const body = relatie.leden.find((lid) => lid !== gevoelens[0]);
    if (relatie.leden.length !== 2 || byName.get(body)?.leden.length !== 0) {
      refuse(`${relatie.naam}: this Wet holds a Gevoel beside one body, a Solo.`, "UNSUPPORTED_GEVOEL");
    }
    if (held.has(body) || held.has(gevoelens[0])) {
      refuse(`${body} already stands in a holder with a Gevoel: a second would register each Vonk again.`, "SECOND_GEVOEL");
    }
    held.set(body, relatie);
    held.set(gevoelens[0], relatie);
  }
  for (const relatie of relaties) {
    if (relatie.kind === GEVOEL && !held.has(relatie.naam)) {
      refuse(`${relatie.naam}: a Gevoel is a Lid of its holder, beside that one's body.`, "UNHELD_GEVOEL");
    }
    for (const lid of relatie.leden) {
      if (held.has(lid) && held.get(lid) !== relatie) {
        refuse(`${relatie.naam}: ${lid} stands within ${held.get(lid).naam}, and is met from outside as that one.`, "WITHIN_HOLDER");
      }
    }
  }
  return held;
}

export function validateSpeelgoedOpening(octaaf, relaties) {
  rejectUnknownKeys(`${octaaf.naam}`, octaaf, [
    "naam",
    "wet",
    "waarden",
    "vervorming",
    "vorming",
    "start",
    "aandacht",
    "stilte",
    "god",
    "godin",
    "spectra",
    "medium"
  ]);
  // Formal Structure §XI: where its Relaties bear, the Octaaf names its Vol
  // pole W, θ_new, the step at which a newborn stands from its carrier, and
  // what a newborn opens with.
  if (octaaf.start !== undefined) {
    if (!octaaf.vorming) {
      throw new OpeningRefusedError(
        `${octaaf.naam}.start needs vorming: a newborn's bond with each parent opens as every Relatie does.`,
        { code: "INVALID_SPEELGOED_VALUE" }
      );
    }
    const start = requireObject(`${octaaf.naam}.start`, octaaf.start);
    requireKeys(`${octaaf.naam}.start`, start, ["W", "thetaNew", "step", "nieuw"]);
    rejectUnknownKeys(`${octaaf.naam}.start`, start, ["W", "thetaNew", "step", "nieuw"]);
    finite(`${octaaf.naam}.start.W`, start.W);
    finite(`${octaaf.naam}.start.thetaNew`, start.thetaNew, { min: Number.MIN_VALUE });
    finite(`${octaaf.naam}.start.step`, start.step, { min: Number.MIN_VALUE });
    const opens = ["drempel", "leeg", "trouw", "zelfEigen", "waarden"];
    const born = (path, nieuw, keys, required, more = []) => {
      requireKeys(path, requireObject(path, nieuw), keys);
      rejectUnknownKeys(path, nieuw, [...keys, ...more]);
      for (const key of ["drempel", "leeg", "trouw", "zelfEigen"]) finite(`${path}.${key}`, nieuw[key]);
      const values = requireObject(`${path}.waarden`, nieuw.waarden);
      requireKeys(`${path}.waarden`, values, required);
      rejectUnknownKeys(`${path}.waarden`, values, required);
      for (const key of required) finite(`${path}.waarden.${key}`, values[key], { min: key === "I0" ? 0 : -Infinity });
    };
    const path = `${octaaf.naam}.start.nieuw`;
    // §XI: where its Octaaf holds a Gevoel, a newborn is born with one: what it
    // opens with is then its holder's, beside its body's and its Gevoel's.
    if (requireObject(path, start.nieuw).gevoel === undefined) {
      born(path, start.nieuw, opens, REQUIRED_LID_VALUES);
    } else {
      born(path, start.nieuw, [...opens, "body", "gevoel"], REQUIRED_HOLDER_VALUES);
      validateHolderValues(`${path}.waarden`, start.nieuw.waarden);
      for (const lid of ["body", "gevoel"]) born(`${path}.${lid}`, start.nieuw[lid], opens, REQUIRED_LID_VALUES);
    }
  }
  // Formal Structure §VIII, Aandacht: θ_𝒜 and the gain past it, which those
  // that aim at one hold together, one for all in this Octaaf.
  if (octaaf.aandacht !== undefined) {
    const aandacht = requireObject(`${octaaf.naam}.aandacht`, octaaf.aandacht);
    requireKeys(`${octaaf.naam}.aandacht`, aandacht, ["theta", "gain"]);
    rejectUnknownKeys(`${octaaf.naam}.aandacht`, aandacht, ["theta", "gain"]);
    for (const key of ["theta", "gain"]) finite(`${octaaf.naam}.aandacht.${key}`, aandacht[key], { min: 0 });
  }
  // Schrift I §IV.3: a Veld that opens from a turning names what Stilte
  // carried across, the old Veld's Rouw, on each Spectrum.
  if (octaaf.stilte !== undefined) {
    const stilte = requireObject(`${octaaf.naam}.stilte`, octaaf.stilte);
    for (const [name, value] of Object.entries(stilte)) finite(`${octaaf.naam}.stilte.${name}`, value);
  }
  // Formal Structure §III, The answer, and §XIV: what a Relatie that forms
  // opens with is its Octaaf's: its Trouw at y⁰, and the Leeg, Drempel and
  // values of a new Relatie, named as the Veld opens.
  if (octaaf.vorming !== undefined) {
    const vorming = requireObject(`${octaaf.naam}.vorming`, octaaf.vorming);
    requireKeys(`${octaaf.naam}.vorming`, vorming, ["y0", "drempel", "leeg", "waarden"]);
    rejectUnknownKeys(`${octaaf.naam}.vorming`, vorming, ["y0", "drempel", "leeg", "waarden"]);
    finite(`${octaaf.naam}.vorming.y0`, vorming.y0);
    finite(`${octaaf.naam}.vorming.drempel`, vorming.drempel);
    finite(`${octaaf.naam}.vorming.leeg`, vorming.leeg);
    const values = requireObject(`${octaaf.naam}.vorming.waarden`, vorming.waarden);
    const keys = REQUIRED_WHOLE_VALUES;
    requireKeys(`${octaaf.naam}.vorming.waarden`, values, keys);
    rejectUnknownKeys(`${octaaf.naam}.vorming.waarden`, values, keys);
    for (const key of keys) finite(`${octaaf.naam}.vorming.waarden.${key}`, values[key], { min: key === "lean" || key === "gR" || key === "etaA" || key === "thetaPi" || key === "I0" ? 0 : Number.MIN_VALUE });
  }
  requireObject(`${octaaf.naam}.waarden`, octaaf.waarden);
  requireKeys(`${octaaf.naam}.waarden`, octaaf.waarden, REQUIRED_OCTAAF_VALUES);
  rejectUnknownKeys(
    `${octaaf.naam}.waarden`,
    octaaf.waarden,
    REQUIRED_OCTAAF_VALUES
  );
  finite(`${octaaf.naam}.waarden.rho`, octaaf.waarden.rho, {
    min: 0,
    max: 1
  });
  for (const key of REQUIRED_OCTAAF_VALUES) {
    const lower =
      key === "Tt" || key === "alpha" || key === "ageMed" || key === "Y0" || key === "yq"
        ? Number.MIN_VALUE
        : 0;
    const upper = ["kZ", "kz"].includes(key) ? 1 : Infinity;
    finite(`${octaaf.naam}.waarden.${key}`, octaaf.waarden[key], {
      min: lower,
      max: upper
    });
  }
  if (octaaf.waarden.gZ === 0 && octaaf.waarden.gz === 0) {
    throw new OpeningRefusedError(
      `${octaaf.naam}.waarden: gZ and gz cannot both be zero because a held Zin must be able to fade.`,
      { code: "UNFADING_ZIN" }
    );
  }
  finite(`${octaaf.naam}.waarden.zeta`, octaaf.waarden.zeta, {
    min: Number.MIN_VALUE
  });
  // Formal Structure, Axioms (The Quantum): the Trouw this Octaaf opens a
  // Relatie at, the Vol pole a birth leaves its parent at and the Trouw a
  // newborn holds with itself come in whole Quanta; and each θ_new of excess
  // hands a newborn at least one Quantum from each of a Duo's two Leden.
  const yq = octaaf.waarden.yq;
  if (octaaf.vorming !== undefined) wholeQuanta(`${octaaf.naam}.vorming.y0`, octaaf.vorming.y0, yq);
  if (octaaf.start !== undefined) {
    wholeQuanta(`${octaaf.naam}.start.W`, octaaf.start.W, yq);
    const { nieuw } = octaaf.start;
    wholeQuanta(`${octaaf.naam}.start.nieuw.trouw`, nieuw.trouw, yq);
    for (const lid of ["body", "gevoel"]) if (nieuw[lid]) wholeQuanta(`${octaaf.naam}.start.nieuw.${lid}.trouw`, nieuw[lid].trouw, yq);
    if (octaaf.start.thetaNew < 2 * yq * (1 - 1e-9)) {
      throw new OpeningRefusedError(
        `${octaaf.naam}.start.thetaNew must be at least two Quanta of yq: each θ_new of excess hands its newborn at least one Quantum from each parent.`,
        { code: "INVALID_SPEELGOED_VALUE" }
      );
    }
  }

  requireKeys(
    `${octaaf.naam}.medium`,
    octaaf.medium,
    REQUIRED_MEDIUM_VALUES
  );
  rejectUnknownKeys(
    `${octaaf.naam}.medium`,
    octaaf.medium,
    ["naam", "axes", "course", "outside", "field", ...REQUIRED_MEDIUM_VALUES]
  );
  // The Warmte the Medium keeps outside every Relatie as the Veld opens.
  if (octaaf.medium.outside !== undefined) {
    finite(`${octaaf.naam}.medium.outside`, octaaf.medium.outside, { min: 0 });
  }
  // Formal Structure §VI, Where it stands: a Medium that keeps its Warmte
  // stretch by stretch names the size of a stretch, the extent its Leden
  // cover, the Warmte each holds as the Veld opens, a stretch's capacity
  // against an inside's, and g, the share of their difference a crossing
  // trades. A stretch holds at least as much as one inside at its temperature,
  // or it could not give what forms there its share. Its Warmte comes from
  // what the God it relies on gives, and leaves towards its Godin.
  if (octaaf.medium.field !== undefined) {
    const field = requireObject(`${octaaf.naam}.medium.field`, octaaf.medium.field);
    requireKeys(`${octaaf.naam}.medium.field`, field, ["size", "extent", "even", "capacity", "g"]);
    rejectUnknownKeys(`${octaaf.naam}.medium.field`, field, ["size", "extent", "even", "capacity", "g"]);
    finite(`${octaaf.naam}.medium.field.size`, field.size, { min: Number.MIN_VALUE });
    finite(`${octaaf.naam}.medium.field.even`, field.even, { min: 0 });
    finite(`${octaaf.naam}.medium.field.capacity`, field.capacity, { min: 1 });
    finite(`${octaaf.naam}.medium.field.g`, field.g, { min: 0, max: 1 });
    const extent = requireObject(`${octaaf.naam}.medium.field.extent`, field.extent);
    requireKeys(`${octaaf.naam}.medium.field.extent`, extent, octaaf.medium.axes);
    rejectUnknownKeys(`${octaaf.naam}.medium.field.extent`, extent, octaaf.medium.axes);
    for (const axis of octaaf.medium.axes) {
      const range = extent[axis];
      if (!Array.isArray(range) || range.length !== 2 || !(range[1] > range[0])) {
        throw new OpeningRefusedError(`${octaaf.naam}.medium.field.extent.${axis} must be [low, high].`, { code: "INVALID_MEDIUM" });
      }
    }
    if (octaaf.medium.outside !== undefined) {
      throw new OpeningRefusedError(`${octaaf.naam}.medium: a field keeps its Warmte stretch by stretch; it takes no outside.`, { code: "INVALID_MEDIUM" });
    }
    const god = requireObject(`${octaaf.naam}.god`, octaaf.god);
    requireKeys(`${octaaf.naam}.god`, god, ["gift"]);
    rejectUnknownKeys(`${octaaf.naam}.god`, god, ["gift"]);
    finite(`${octaaf.naam}.god.gift`, god.gift, { min: 0 });
    const godin = requireObject(`${octaaf.naam}.godin`, octaaf.godin);
    requireKeys(`${octaaf.naam}.godin`, godin, ["takeUp"]);
    rejectUnknownKeys(`${octaaf.naam}.godin`, godin, ["takeUp"]);
    finite(`${octaaf.naam}.godin.takeUp`, godin.takeUp, { min: Number.MIN_VALUE });
  } else if (octaaf.god !== undefined || octaaf.godin !== undefined) {
    throw new OpeningRefusedError(`${octaaf.naam}: a God's gift and a Godin's take-up reach a Medium that keeps a field.`, { code: "INVALID_MEDIUM" });
  }
  // Formal Structure, State variables (Distance): where a Medium carries
  // courses, each Solo opens with how it moves and what it is made of, and
  // keeps that course until a Schrift writes another.
  const course = octaaf.medium.course ?? false;
  if (typeof course !== "boolean") {
    throw new OpeningRefusedError(
      `${octaaf.naam}.medium.course says whether the Medium carries courses, true or false: no Trek of this Wet bends one, and what does is its host's to write.`,
      { code: "INVALID_MEDIUM" }
    );
  }
  finite(`${octaaf.naam}.medium.tauM`, octaaf.medium.tauM, {
    min: Number.MIN_VALUE
  });
  finite(`${octaaf.naam}.medium.speed`, octaaf.medium.speed, {
    min: Number.MIN_VALUE
  });
  finite(`${octaaf.naam}.medium.reach`, octaaf.medium.reach, {
    min: Number.MIN_VALUE
  });
  finite(`${octaaf.naam}.medium.warmte`, octaaf.medium.warmte, { min: 0 });

  if (!Array.isArray(octaaf.spectra) || octaaf.spectra.length === 0) {
    throw new OpeningRefusedError(
      `${octaaf.naam}.spectra must list at least one Spectrum.`,
      { code: "INVALID_SPEELGOED_VALUE" }
    );
  }
  if (new Set(octaaf.spectra).size !== octaaf.spectra.length) {
    throw new OpeningRefusedError(
      `${octaaf.naam}.spectra contains a duplicate.`,
      { code: "INVALID_SPEELGOED_VALUE" }
    );
  }
  // Formal Structure §I.1: no Veld is made to repeat, so a Vervorming names
  // its shape and keeps no seed, key or draw to run a Veld again.
  requireObject(`${octaaf.naam}.vervorming`, octaaf.vervorming);
  if (Object.prototype.hasOwnProperty.call(octaaf.vervorming, "seed")) {
    throw new OpeningRefusedError(
      `${octaaf.naam}.vervorming.seed is refused: a seed would make the Veld repeat, and no Veld is made to repeat (Formal Structure, Running a Veld).`,
      { code: "REPEATING_VERVORMING" }
    );
  }
  requireKeys(`${octaaf.naam}.vervorming`, octaaf.vervorming, ["shape"]);
  rejectUnknownKeys(`${octaaf.naam}.vervorming`, octaaf.vervorming, ["shape"]);
  if (octaaf.vervorming.shape !== "normal") {
    throw new OpeningRefusedError(
      `${octaaf.naam}.vervorming.shape must be "normal"; this Wet draws no other shape.`,
      { code: "INVALID_VERVORMING" }
    );
  }

  const byName = new Map(relaties.map((relatie) => [relatie.naam, relatie]));
  const holders = validateHolders(relaties, byName);
  const solosOf = (relatie) => (relatie.leden.length === 0
    ? [relatie.naam]
    : relatie.leden.flatMap((lid) => solosOf(byName.get(lid))));
  const byLeden = new Set();
  const signatures = new Set();
  for (const relatie of relaties) {
    rejectUnknownKeys(relatie.naam, relatie, [
      "naam",
      "kind",
      "octaaf",
      "leden",
      "plaats",
      "koers",
      "massa",
      "waarden",
      "spectra"
    ]);
    // Formal Structure, Composition: this Wet runs one Octaaf at a time.
    // Cross-Octaaf meetings need the not-yet-implemented walk and union.
    const foreign = relatie.leden.filter((lid) => !byName.has(lid));
    if (foreign.length > 0) {
      throw new OpeningRefusedError(
        `${relatie.naam} holds Leden from another Octaaf (${foreign.join(", ")}); this Wet does not implement cross-Octaaf meetings.`,
        { code: "CROSS_OCTAAF_RELATIE" }
      );
    }
    // Relaties that share no Lid, each read as one, can hold a Relatie of all
    // of them, two or more, at every level; and the same Leden hold one.
    if (relatie.leden.length === 1) {
      throw new OpeningRefusedError(
        `${relatie.naam}: a Relatie of Leden holds two or more; one alone is itself.`,
        { code: "UNSUPPORTED_RELATIE" }
      );
    }
    if (relatie.leden.length > 1) {
      const solos = solosOf(relatie);
      if (new Set(solos).size !== solos.length) {
        throw new OpeningRefusedError(
          `${relatie.naam}: its Leden share a Lid, at some level; what overlaps is related through that Lid, and holds no Relatie of its own.`,
          { code: "OVERLAPPING_LEDEN" }
        );
      }
      const key = [...relatie.leden].sort().join("\0");
      if (byLeden.has(key)) {
        throw new OpeningRefusedError(
          `${relatie.naam}: the same Leden already hold a Relatie of all of them.`,
          { code: "DUPLICATE_RELATIE" }
        );
      }
      byLeden.add(key);
    }

    requireObject(`${relatie.naam}.waarden`, relatie.waarden);
    const holds = relatie.leden.some((lid) => holders.get(lid) === relatie);
    const lidValues = relatie.leden.length === 0
      ? REQUIRED_LID_VALUES
      : holds ? REQUIRED_HOLDER_VALUES : REQUIRED_WHOLE_VALUES;
    requireKeys(
      `${relatie.naam}.waarden`,
      relatie.waarden,
      lidValues
    );
    rejectUnknownKeys(
      `${relatie.naam}.waarden`,
      relatie.waarden,
      lidValues
    );
    if (relatie.leden.length === 0) {
      finite(`${relatie.naam}.waarden.D`, relatie.waarden.D, {
        min: Number.MIN_VALUE
      });
    }
    if (holds) validateHolderValues(`${relatie.naam}.waarden`, relatie.waarden);
    finite(`${relatie.naam}.waarden.t0`, relatie.waarden.t0, {
      min: Number.MIN_VALUE
    });
    finite(`${relatie.naam}.waarden.lam0`, relatie.waarden.lam0, {
      min: Number.MIN_VALUE
    });
    finite(`${relatie.naam}.waarden.I0`, relatie.waarden.I0, { min: 0 });
    finite(`${relatie.naam}.waarden.ups`, relatie.waarden.ups, {
      min: Number.MIN_VALUE
    });
    finite(`${relatie.naam}.waarden.upsR`, relatie.waarden.upsR, {
      min: Number.MIN_VALUE
    });
    finite(`${relatie.naam}.waarden.lean`, relatie.waarden.lean, {
      min: 0,
      max: 1
    });
    finite(`${relatie.naam}.waarden.gR`, relatie.waarden.gR, { min: 0 });
    // Formal Structure §XIV, A held want can fall: a Zin's pull is never
    // zero, so a θ_A at or below zero is one no held Zin can fade below.
    finite(`${relatie.naam}.waarden.thetaA`, relatie.waarden.thetaA, {
      min: 0
    });
    if (!(relatie.waarden.thetaA > 0)) {
      throw new OpeningRefusedError(
        `${relatie.naam}.waarden.thetaA must be above zero: a held Zin's pull never reaches zero, so it could never fade below this Drempel.`,
        { code: "UNFADING_ZIN" }
      );
    }
    finite(`${relatie.naam}.waarden.etaA`, relatie.waarden.etaA, {
      min: 0
    });
    finite(`${relatie.naam}.waarden.thetaPi`, relatie.waarden.thetaPi, {
      min: 0,
      max: 1
    });
    finite(`${relatie.naam}.waarden.thetaLambda`, relatie.waarden.thetaLambda, {
      min: Number.MIN_VALUE
    });

    const spectrumValues = requireObject(
      `${relatie.naam}.spectra`,
      relatie.spectra
    );
    for (const spectrum of octaaf.spectra) {
      const values = requireObject(
        `${relatie.naam}.spectra.${spectrum}`,
        spectrumValues[spectrum]
      );
      const required = relatie.leden.length === 0
        ? ["eigen", ...REQUIRED_SPECTRUM_VALUES]
        : REQUIRED_SPECTRUM_VALUES;
      requireKeys(
        `${relatie.naam}.spectra.${spectrum}`,
        values,
        required
      );
      rejectUnknownKeys(
        `${relatie.naam}.spectra.${spectrum}`,
        values,
        relatie.leden.length === 0
          ? [...required, "zelfEchoRate"]
          : [...required, "zijden", "eigen", "zelfEchoRate"]
      );
      for (const key of required) {
        if (key !== "joined") finite(
          `${relatie.naam}.spectra.${spectrum}.${key}`,
          values[key]
        );
      }
      if (values.zelfEchoRate !== undefined) {
        finite(`${relatie.naam}.spectra.${spectrum}.zelfEchoRate`, values.zelfEchoRate);
      }
      wholeQuanta(`${relatie.naam}.spectra.${spectrum}.trouw`, values.trouw, octaaf.waarden.yq);
      if (typeof values.joined !== "boolean") {
        throw new OpeningRefusedError(
          `${relatie.naam}.spectra.${spectrum}.joined must be boolean.`,
          { code: "INVALID_SPEELGOED_VALUE" }
        );
      }
      if (relatie.leden.length > 0) {
        validateSideValues(
          `${relatie.naam}.spectra.${spectrum}`,
          values,
          relatie.leden
        );
      }
      if (
        relatie.leden.length > 0 &&
        Object.prototype.hasOwnProperty.call(values, "eigen")
      ) {
        throw new OpeningRefusedError(
          `${relatie.naam}.spectra.${spectrum}.eigen is read from its Leden and must not be copied beside them.`,
          { code: "DUPLICATE_EIGEN" }
        );
      }
    }
    const extraSpectra = Object.keys(spectrumValues).filter(
      (name) => !octaaf.spectra.includes(name)
    );
    if (extraSpectra.length > 0) {
      throw new OpeningRefusedError(
        `${relatie.naam} declares undeclared Spectra: ${extraSpectra.join(", ")}.`,
        { code: "INVALID_SPECTRUM" }
      );
    }

    if (relatie.kind === GEVOEL) {
      if (relatie.plaats !== undefined || relatie.koers !== undefined || relatie.massa !== undefined) {
        throw new OpeningRefusedError(
          `${relatie.naam}: a Gevoel stands where its holder's body stands, and is made of nothing of its own.`,
          { code: "INVALID_MEDIUM" }
        );
      }
    } else if (relatie.leden.length === 0) {
      const plaats = requireObject(`${relatie.naam}.plaats`, relatie.plaats);
      for (const axis of octaaf.medium.axes) {
        finite(`${relatie.naam}.plaats.${axis}`, plaats[axis]);
      }
      for (const axis of Object.keys(plaats)) {
        if (!octaaf.medium.axes.includes(axis)) {
          throw new OpeningRefusedError(
            `${relatie.naam}.plaats has undeclared axis ${axis}.`,
            { code: "INVALID_MEDIUM" }
          );
        }
      }
      if (course) {
        const koers = requireObject(`${relatie.naam}.koers`, relatie.koers);
        requireKeys(`${relatie.naam}.koers`, koers, octaaf.medium.axes);
        rejectUnknownKeys(`${relatie.naam}.koers`, koers, octaaf.medium.axes);
        for (const axis of octaaf.medium.axes) finite(`${relatie.naam}.koers.${axis}`, koers[axis]);
        if (!(Math.hypot(...octaaf.medium.axes.map((axis) => koers[axis])) < octaaf.medium.speed)) {
          throw new OpeningRefusedError(
            `${relatie.naam}.koers must stay below the Medium's speed, ${octaaf.medium.speed}.`,
            { code: "INVALID_KOERS" }
          );
        }
        // What it is made of: a Lid given what it is made of holds its own,
        // and all the Energie within it is its Massa (What the Medium adds).
        finite(`${relatie.naam}.massa`, relatie.massa, { min: Number.MIN_VALUE });
      } else if (relatie.koers !== undefined || relatie.massa !== undefined) {
        throw new OpeningRefusedError(
          `${relatie.naam}: a koers and a massa are held only where the Medium carries courses.`,
          { code: "INVALID_MEDIUM" }
        );
      }
    } else if (relatie.koers !== undefined || relatie.massa !== undefined) {
      throw new OpeningRefusedError(
        `${relatie.naam}: a Relatie of Leden stands at its Leden; it holds no course of its own.`,
        { code: "INVALID_MEDIUM" }
      );
    } else if (relatie.plaats !== undefined) {
      throw new OpeningRefusedError(
        `${relatie.naam}: a Relatie of Leden stands at its Leden and cannot declare its own Plaats.`,
        { code: "INVALID_MEDIUM" }
      );
    }

    // Two Gevoelens alike stand apart where their holders do.
    const { naam: relationName, ...declared } = relatie;
    const signature = JSON.stringify(canonical({ ...declared, within: holders.get(relationName)?.naam ?? null }));
    if (signatures.has(signature)) {
      throw new OpeningRefusedError(
        `${relationName} is seeded alike to another Relatie.`,
        { code: "ALIKE_RELATIES" }
      );
    }
    signatures.add(signature);
  }
}

