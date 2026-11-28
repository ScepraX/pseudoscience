import { OpeningRefusedError } from "./errors.js";
import { Wet } from "./wet.js";

function requirePlainObject(value, path) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new OpeningRefusedError(`${path} must be an object.`, {
      code: "INVALID_DECLARATION"
    });
  }
  return value;
}

function requireName(value, path) {
  if (typeof value !== "string" || value.trim() === "") {
    throw new OpeningRefusedError(`${path} must be a non-empty name.`, {
      code: "INVALID_DECLARATION"
    });
  }
  return value;
}

export function validateOpening(declaration) {
  requirePlainObject(declaration, "declaration");
  if (Object.prototype.hasOwnProperty.call(declaration, "moment")) {
    if (!Number.isFinite(declaration.moment) || declaration.moment < 0) {
      throw new OpeningRefusedError(
        "declaration.moment must be a finite number at or above zero.",
        { code: "INVALID_MOMENT" }
      );
    }
  }
  if (!Array.isArray(declaration.octaven) || declaration.octaven.length === 0) {
    throw new OpeningRefusedError(
      "declaration.octaven must declare at least one Octaaf.",
      { code: "INVALID_OCTAAF" }
    );
  }
  if (!Array.isArray(declaration.relaties) || declaration.relaties.length === 0) {
    throw new OpeningRefusedError(
      "declaration.relaties must declare at least one Relatie.",
      { code: "INVALID_RELATIE" }
    );
  }

  const octaafNames = new Set();
  for (let index = 0; index < declaration.octaven.length; index += 1) {
    const octaaf = requirePlainObject(
      declaration.octaven[index],
      `declaration.octaven[${index}]`
    );
    const name = requireName(octaaf.naam, `declaration.octaven[${index}].naam`);
    if (octaafNames.has(name)) {
      throw new OpeningRefusedError(`Octaaf name is not unique: ${name}.`, {
        code: "DUPLICATE_OCTAAF"
      });
    }
    octaafNames.add(name);
    if (
      typeof octaaf.wet !== "function" ||
      typeof octaaf.wet.id !== "string" ||
      octaaf.wet.id.trim() === "" ||
      typeof octaaf.wet.prototype?.validateOpening !== "function"
    ) {
      throw new OpeningRefusedError(
        `declaration.octaven[${index}].wet must extend Wet and declare a stable id.`,
        { code: "INVALID_WET" }
      );
    }
    if (octaaf.wet.prototype instanceof Wet === false) {
      throw new OpeningRefusedError(
        `declaration.octaven[${index}].wet must extend Wet.`,
        { code: "INVALID_WET" }
      );
    }
    requirePlainObject(octaaf.medium, `${name}.medium`);
    if (!Array.isArray(octaaf.medium.axes) || octaaf.medium.axes.length === 0) {
      throw new OpeningRefusedError(
        `${name}.medium.axes must declare at least one Medium axis.`,
        { code: "INVALID_MEDIUM" }
      );
    }
    const axes = new Set();
    for (const axis of octaaf.medium.axes) {
      requireName(axis, `${name}.medium.axes`);
      if (axes.has(axis)) {
        throw new OpeningRefusedError(
          `${name}.medium.axes repeats ${axis}.`,
          { code: "INVALID_MEDIUM" }
        );
      }
      axes.add(axis);
    }
  }

  const relationNames = new Set();
  for (let index = 0; index < declaration.relaties.length; index += 1) {
    const relatie = requirePlainObject(
      declaration.relaties[index],
      `declaration.relaties[${index}]`
    );
    const name = requireName(
      relatie.naam,
      `declaration.relaties[${index}].naam`
    );
    if (relationNames.has(name)) {
      throw new OpeningRefusedError(`Relatie name is not unique: ${name}.`, {
        code: "DUPLICATE_RELATIE"
      });
    }
    relationNames.add(name);
    requireName(relatie.kind, `${name}.kind`);
    if (!octaafNames.has(relatie.octaaf)) {
      throw new OpeningRefusedError(
        `${name}.octaaf names no declared Octaaf: ${relatie.octaaf}.`,
        { code: "UNKNOWN_OCTAAF" }
      );
    }
    if (!Array.isArray(relatie.leden)) {
      throw new OpeningRefusedError(`${name}.leden must be an array.`, {
        code: "INVALID_RELATIE"
      });
    }
    if (new Set(relatie.leden).size !== relatie.leden.length) {
      throw new OpeningRefusedError(`${name}.leden contains a duplicate.`, {
        code: "INVALID_RELATIE"
      });
    }
    for (const lid of relatie.leden) requireName(lid, `${name}.leden`);
  }

  for (const relatie of declaration.relaties) {
    for (const lid of relatie.leden) {
      if (!relationNames.has(lid)) {
        throw new OpeningRefusedError(
          `${relatie.naam}.leden names no declared Relatie: ${lid}.`,
          { code: "UNKNOWN_LID" }
        );
      }
      if (lid === relatie.naam) {
        throw new OpeningRefusedError(
          `${relatie.naam} cannot hold itself as a direct Lid.`,
          { code: "SELF_LID" }
        );
      }
    }
  }
  return declaration;
}

export function assertAcyclicMembers(relaties) {
  const byName = new Map(relaties.map((relatie) => [relatie.naam, relatie]));
  const visiting = new Set();
  const visited = new Set();

  function visit(name) {
    if (visiting.has(name)) {
      throw new OpeningRefusedError(
        `Relatie membership is cyclic at ${name}.`,
        { code: "CYCLIC_RELATIES" }
      );
    }
    if (visited.has(name)) return;
    visiting.add(name);
    for (const lid of byName.get(name).leden) visit(lid);
    visiting.delete(name);
    visited.add(name);
  }

  for (const relatie of relaties) visit(relatie.naam);
}

