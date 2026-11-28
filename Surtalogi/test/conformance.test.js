import test from "node:test";
import assert from "node:assert/strict";

import { Veld } from "../src/veld.js";
import { OpeningRefusedError } from "../src/errors.js";
import { makeDeclaration } from "../test-support/fixtures.js";

function recorded(declaration) {
  const records = [];
  const veld = Veld.open(declaration, {
    logger: { record: (record) => records.push(record) }
  });
  return { veld, records };
}

function wetState(veld, name) {
  return veld.save().wetten.General.state.find((state) => state.naam === name);
}

test("§VI: Energie counts each Trouw once, a Duo's as the bond of its two sides", () => {
  const declaration = makeDeclaration();
  for (const relatie of declaration.relaties.slice(0, 3)) {
    relatie.spectra.Band.eigen = 0.9;
    relatie.spectra.Band.zelfEigen = 0.2;
  }
  const veld = Veld.open(declaration);
  const snapshot = veld.read();
  let expected = 0;
  for (const relatie of declaration.relaties) expected += relatie.spectra.Band.trouw;
  assert.ok(Math.abs(snapshot.octaven.General.snapshot.energie - expected) < 1e-12);
  assert.ok(Math.abs(expected - 1.74) < 1e-12);
  for (const name of ["A", "B", "C", "AB", "BC", "AC"]) {
    const spectrum = snapshot.relaties[name].spectra.Band;
    assert.ok(Math.abs(spectrum.energie - spectrum.trouw) < 1e-15);
  }
});

test("§VI: each part of a Vonk is booked in the binding that holds its Trouw", () => {
  const { veld, records } = recorded(makeDeclaration({ crossings: true }));
  try {
    veld.advanceTo(12);
  } catch (error) {
    assert.equal(error.code, "UNSUPPORTED_EINDE");
  }
  const vonken = records.filter((record) => record.kind === "vonk");
  assert.ok(vonken.length > 0);
  for (const vonk of vonken) {
    for (const part of vonk.what.parts) {
      const warmte = records.find((record) =>
        record.kind === "change" &&
        record.what.quantity === "Warmte" &&
        record.relatie === part.binding &&
        record.sequence > vonk.sequence &&
        record.madeBy.sequence === vonk.madeBy.sequence
      );
      assert.ok(warmte, `no Warmte change for ${part.binding}`);
      assert.ok(
        Math.abs(warmte.what.before - warmte.what.after - part.energie) <= 1e-12
      );
    }
  }
  const lidVonk = vonken.find((vonk) =>
    vonk.relatie === "A" && vonk.what.which === "motion" && !vonk.what.wear
  );
  if (lidVonk) {
    for (const part of lidVonk.what.parts) {
      assert.ok(["A", "AB", "AC"].includes(part.binding));
    }
  }
});

test("§I.1: a crossing replans no look of an unrelated Relatie", () => {
  const declaration = makeDeclaration({ crossings: true });
  declaration.relaties = declaration.relaties.slice(0, 2);
  declaration.relaties[1].plaats = { x: 10, y: 0 };
  // Without Partners, B holds by its own Leeg and Trouw alone, and with a
  // Vervorming far too small to carry its self-Echo across, it has no Vonk
  // of its own, so its Tijd stands still.
  declaration.relaties[1].spectra.Band.leeg = 0.5;
  declaration.relaties[1].waarden.ups = 1e-6;
  const { veld, records } = recorded(declaration);
  veld.advanceTo(6);
  assert.ok(
    records.some((record) => record.kind === "crossing" && record.relatie === "A"),
    "A must cross in this room"
  );
  assert.equal(
    records.some((record) =>
      record.kind === "change" && record.what.quantity === "Tijd" &&
      record.relatie === "B"
    ),
    false
  );
  const b = declaration.relaties[1].waarden;
  for (const [kind, interval] of [
    ["look", 1 / (b.lam0 * b.t0)],
    ["zelf look", 1 / b.t0]
  ]) {
    const moments = records
      .filter((record) => record.kind === kind && record.relatie === "B")
      .map((record) => record.moment);
    assert.ok(moments.length > 2);
    for (let index = 1; index < moments.length; index += 1) {
      assert.ok(Math.abs(moments[index] - moments[index - 1] - interval) < 1e-9);
    }
  }
});

test("§II: every Diepte fades at its holder's looks at itself, and only there", () => {
  const declaration = makeDeclaration();
  declaration.octaven[0].waarden.gz = 0;
  const duo = declaration.relaties.find((relatie) => relatie.naam === "AB");
  duo.spectra.Band.zijden.A.z = 5;
  duo.spectra.Band.zijden.B.z = 5;
  const { veld, records } = recorded(declaration);
  veld.advanceTo(3);
  const kz = declaration.octaven[0].waarden.kz;
  const zelfLooks = (name) => records.filter(
    (record) => record.kind === "zelf look" && record.relatie === name
  ).length;
  const sides = wetState(veld, "AB").spectra.Band.sides;
  assert.ok(zelfLooks("A") > 0);
  assert.ok(Math.abs(sides.A.z - 5 * (1 - kz) ** zelfLooks("A")) < 1e-12);
  assert.ok(Math.abs(sides.B.z - 5 * (1 - kz) ** zelfLooks("B")) < 1e-12);
  const fade = records.find((record) =>
    record.kind === "change" && record.what.quantity === "Diepte" &&
    record.what.rule === "fade"
  );
  assert.equal(fade.madeBy.kind, "zelf look");
});

test("§II: the Wijk reads L_◌ = 1 − exp(−Δt/(τ_◌·tᵢ)) over the time since the last Zelf look", () => {
  const declaration = makeDeclaration({ crossings: true });
  const { veld, records } = recorded(declaration);
  veld.advanceTo(5);
  const tauM = declaration.octaven[0].medium.tauM;
  const wijken = records.filter(
    (record) => record.kind === "change" && record.what.quantity === "Wijk"
  );
  assert.ok(wijken.length > 0);
  const lastLook = new Map();
  const previous = new Map();
  for (const record of records) {
    if (record.kind === "zelf look") {
      previous.set(record.sequence, lastLook.get(record.relatie) ?? 0);
      lastLook.set(record.relatie, record.moment);
    }
  }
  for (const entry of wijken) {
    const look = records.find((record) => record.sequence === entry.madeBy.sequence);
    assert.equal(look.kind, "zelf look");
    assert.ok(Math.abs(entry.what.elapsed - (look.moment - previous.get(look.sequence))) < 1e-12);
    const expected = 1 - Math.exp(-entry.what.elapsed / (tauM * entry.what.tijd));
    assert.ok(Math.abs(entry.what.mediumYield - expected) < 1e-12);
    assert.ok(Math.abs(
      entry.what.after -
        entry.what.mediumYield *
          Math.exp(-entry.what.marge / entry.what.distortion)
    ) < 1e-12);
  }
});

test("§II: a declared medium yield Lm is refused; L_◌ is read, never declared", () => {
  const declaration = makeDeclaration();
  declaration.octaven[0].waarden.Lm = 0.05;
  assert.throws(
    () => Veld.open(declaration),
    (error) => error instanceof OpeningRefusedError && /Lm/.test(error.message)
  );
});

test("§III: each Spectrum holds its own Zin", () => {
  const veld = Veld.open(makeDeclaration({ spectra: ["Band", "Pace"] }));
  veld.advanceTo(2);
  const a = veld.read().relaties.A;
  assert.ok("zin" in a.spectra.Band);
  assert.ok("zin" in a.spectra.Pace);
  assert.equal("zin" in a, false);
  const saved = wetState(veld, "A");
  assert.ok(Array.isArray(saved.spectra.Band.aimHistory));
  assert.ok(Array.isArray(saved.spectra.Pace.aimHistory));
});

test("§XIV: an opening whose θ_A no Zin can fade below is refused", () => {
  const declaration = makeDeclaration();
  declaration.relaties[0].waarden.thetaA = 0;
  const refusals = [];
  assert.throws(
    () => Veld.open(declaration, {
      logger: { record: (record) => refusals.push(record) }
    }),
    (error) => error instanceof OpeningRefusedError && error.code === "UNFADING_ZIN"
  );
  assert.equal(refusals[0].kind, "refusal");
});

test("§XVII: the opening records its declaration, and every change its making event", () => {
  const declaration = makeDeclaration({ crossings: true });
  const { veld, records } = recorded(declaration);
  const opening = records[0];
  assert.equal(opening.kind, "opening");
  assert.deepEqual(
    opening.what.declaration.octaven[0].vervorming,
    declaration.octaven[0].vervorming
  );
  assert.equal(opening.what.declaration.octaven[0].wet, "surtalogi.speelgoed");
  assert.equal(opening.what.declaration.relaties.length, declaration.relaties.length);
  try {
    veld.advanceTo(8);
  } catch (error) {
    assert.equal(error.code, "UNSUPPORTED_EINDE");
  }
  const bySequence = new Map(records.map((record) => [record.sequence, record]));
  const events = new Set(["opening", "look", "zelf look", "schrift", "crossing"]);
  assert.equal("seed" in opening.what.declaration.octaven[0].vervorming, false);
  for (const record of records.slice(1)) {
    if (events.has(record.kind)) continue;
    assert.notEqual(record.madeBy, null);
    if (record.madeBy.taken === false) {
      assert.equal(record.kind === "wait" || record.kind === "refusal", true);
      continue;
    }
    const maker = bySequence.get(record.madeBy.sequence);
    assert.ok(maker, `${record.kind} names no making entry`);
    assert.equal(maker.kind, record.madeBy.kind);
    assert.ok(maker.sequence < record.sequence);
    assert.equal(maker.moment, record.moment);
  }
  const vonken = records.filter((record) => record.kind === "vonk");
  const quantities = ["Echo", "Gewenning", "Diepte", "Wijk"];
  if (vonken.some((vonk) => vonk.what.parts.length > 0)) quantities.push("Warmte");
  if (vonken.some((vonk) => vonk.what.wear)) quantities.push("Trouw");
  for (const quantity of quantities) {
    assert.ok(
      records.some((record) => record.kind === "change" && record.what.quantity === quantity),
      `no ${quantity} change recorded`
    );
  }
  const vonk = records.find((record) => record.kind === "vonk" && !record.what.wear);
  if (vonk) assert.equal(bySequence.get(vonk.madeBy.sequence).kind, "crossing");
});
