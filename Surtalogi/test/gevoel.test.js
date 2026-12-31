import test from "node:test";
import assert from "node:assert/strict";

import { Veld } from "../src/veld.js";
import { SpeelgoedWet } from "../src/wetten/speelgoed.js";
import { shaken } from "../test-support/fixtures.js";
import { veldOfHolders } from "../test-support/holders.js";

// Gevoel and Aandacht, as Formal Structure §VIII has them: a Gevoel is a Lid of
// its holder beside its body, registers what moves what that holder holds, and
// leaves it as it is. These Velden stand still where nothing is said to move,
// their Vervorming too small to turn anything, so that each part, its cause and
// its moment can be told.

const near = (a, b, tolerance = 1e-7) => assert.ok(Math.abs(a - b) <= tolerance, `${a} is not ${b}`);
const VALUES = Object.freeze({
  t0: 1, lam0: 8, I0: 0, ups: 1e-9, upsR: 1e-9, lean: 0, gR: 0.5, thetaA: 1e6, etaA: 0.05, thetaPi: 0.01, thetaLambda: 1e-15
});
const PI0 = 0.8;
const DELTA0 = 0.4;
const GZ = 0.5;
const RHO = 0.5;
const S0 = 0.42;
const Y0 = 2.2;
// One that looks and feels as the rest do, its Zelf twenty times slower.
const SLOW = Object.freeze({ t0: 0.05, lam0: 160, delta0: 0.02 });
// A bond that wears by a quarter at each look at itself.
const WEARS = Object.freeze({ ups: 0.5 });
const body = (naam) => `${naam}·body`;
const gevoel = (naam) => `${naam}·Gevoel`;

// Each opens at `at`, and its Binding, with all that holds it there, at
// `rests`, so one given both alike stays where it is put. A holder is the Duo of
// its body and its Gevoel, whose mood rests at nothing, and stands between the
// two; its Eigen moves only as its body is pushed. One whose `zelf` is false
// holds a Trouw with itself that does not hold it there. What it reads on either
// side of `tells`, its body's own Drempel, it tells apart.
function scene({ feel = {}, solos = {}, bonds = [], wholes = {}, octaaf = () => { }, edit = () => { } }) {
  const all = { ...feel, ...solos };
  const across = (naam) => all[naam].at > (all[naam].theta ?? 0.4);
  const places = Object.keys(all);
  const place = (naam) => ({ x: all[naam].x ?? 0.1 * places.indexOf(naam), y: all[naam].y ?? 0 });
  const relatie = (naam, leden, { delta0, ...waarden }, band, more = {}) => ({
    naam, kind: leden.length === 0 ? "Solo" : leden.length === 2 ? "Duo" : "Relatie", octaaf: "Veld", leden,
    waarden: { ...VALUES, ...waarden }, spectra: { Band: { joined: true, zelfEigen: 0, ...band } }, ...more
  });
  const whole = (naam, leden, waarden, echo, band) => relatie(naam, leden, waarden, {
    zijden: Object.fromEntries(leden.map((lid) => [lid, { echo: echo(lid), Z: 0, z: 0 }])), ...band
  });
  const held = (naam) => bonds.reduce((sum, [a, b, trouw]) =>
    sum + (a === naam && across(b) || b === naam && across(a) ? trouw : 0), 0);
  // What one is given to stand by, and the values it is given beside.
  const stand = (naam, { at, theta = 0.4, trouw = 0.3, rests = at, zelf = at > theta, joined = true, x, y, tells, ...waarden }) => ({
    waarden,
    band: {
      drempel: theta, trouw, joined, leeg: rests - held(naam) - (zelf ? trouw : 0),
      zelfEigen: zelf ? trouw : 0, zelfEcho: zelf || at <= theta ? at : theta - 1
    }
  });
  const relaties = [
    ...Object.entries(feel).flatMap(([naam, given]) => {
      const still = (at, drempel = -5) => ({ eigen: at, zelfEcho: at, drempel, leeg: at - 0.2 - (given.trouw ?? 0.3), trouw: 0.2, zelfEigen: 0.2 });
      const { waarden, band } = stand(naam, given);
      const holder = whole(naam, [body(naam), gevoel(naam)], waarden, (lid) => (lid === body(naam) ? 0 : 2 * given.at), band);
      Object.assign(holder.waarden, { delta0: given.delta0 ?? DELTA0, pi0: PI0, g: 0 });
      return [
        relatie(body(naam), [], { D: 1 }, still(2 * given.at, given.tells), { plaats: place(naam) }),
        relatie(gevoel(naam), [], { D: 1 }, still(0), { kind: "Gevoel" }),
        holder
      ];
    }),
    ...Object.entries(solos).map(([naam, given]) => {
      const { waarden, band } = stand(naam, given);
      return relatie(naam, [], { D: 1, ...waarden }, { eigen: given.at, ...band }, { plaats: place(naam) });
    }),
    // A bond stands far across. One given a Vervorming of its own wears by it:
    // its Marge is then half its Trouw.
    ...bonds.map(([a, b, trouw, waarden = {}]) => whole(`${a}–${b}`, [a, b], { thetaPi: 1, ...waarden },
      (lid) => all[lid === a ? b : a].at,
      { drempel: -5, leeg: waarden.ups ? -5 : 0, trouw, zelfEigen: trouw, zelfEcho: (all[a].at + all[b].at) / 2, joined: across(a) && across(b) })),
    ...Object.entries(wholes).map(([naam, { leden, waarden, ...band }]) => whole(naam, leden, { thetaPi: 1, ...waarden }, () => 2, { zelfEcho: 0, ...band }))
  ];
  const declaration = {
    octaven: [{
      naam: "Veld", wet: SpeelgoedWet, spectra: ["Band"], vervorming: { shape: "normal" },
      waarden: { rho: RHO, gZ: GZ, gz: 0, kZ: 0, kz: 0, zeta: 1, alpha: 1e6, Tt: 3, beta: 0, kMed: 0, ageMed: 100, S0, Y0, yq: 0.001 },
      medium: { axes: ["x", "y"], tauM: 1, speed: 2, reach: 1, warmte: 20 }
    }],
    relaties
  };
  octaaf(declaration.octaven[0]);
  edit(Object.fromEntries(relaties.map((each) => [each.naam, each])), declaration);
  return declaration;
}

function run(declaration, saved = null) {
  const veld = saved ? Veld.load(saved, { wetten: [SpeelgoedWet] }) : Veld.open(declaration);
  const records = [];
  veld.onRecord((record) => records.push(record));
  const of = (kind, relatie = null) => records.filter((record) => record.kind === kind && (relatie === null || record.relatie === relatie));
  return {
    veld,
    records,
    of,
    // A crossing of one's own Eigen.
    crossed: (naam) => of("vonk", naam).filter(({ what }) => what.which === "motion"),
    // All a holder's Gevoel registered, each with the moment of the look that did.
    felt: (naam) => of("look", gevoel(naam)).filter(({ what }) => what.felt)
      .flatMap((record) => record.what.felt.map((part) => ({ ...part, moment: record.moment }))),
    // How many steps of its own Tijd one took between two moments.
    steps: (naam, from, to) => {
      const turns = records.filter(({ kind, relatie, what }) => kind === "change" && relatie === naam && what.quantity === "Tijd");
      let [sum, at, pace] = [0, from, turns.find(({ moment }) => moment > from)?.what.before ?? veld.read(naam).tijd];
      for (const { moment, what } of turns) {
        if (moment <= from || moment >= to) continue;
        sum += (moment - at) * pace;
        [at, pace] = [moment, what.after];
      }
      return sum + (to - at) * pace;
    },
    // When one's reading of another first turned past a level.
    read: (reader, other, level) => records.find(({ kind, relatie, other: of, what }) => kind === "change" && relatie === reader &&
      of === other && what.quantity === "Echo" && (what.before > level) !== (what.after > level))?.moment,
    until: (holds, limit = 60) => {
      const end = veld.moment + limit;
      while (!holds()) {
        assert.ok(veld.moment < end, "it does not come");
        veld.advance(0.01);
      }
    },
    push: (naam, value) => veld.write({ relatie: body(naam), spectrum: "Band", value }),
    band: (naam) => veld.read(naam).spectra.Band,
    trouwen: () => Object.values(veld.read().relaties).map(({ naam, spectra }) => [naam, spectra.Band.trouw, spectra.Band.leeg]),
    books: () => veld.snapshot().octaven.Veld.snapshot,
    closes: () => near(veld.snapshot().octaven.Veld.snapshot.closure, 0, 1e-9)
  };
}

// What is felt of a part of a cause it is used to.
const feels = (size, used = 0) => (PI0 * size) ** 2 / (PI0 * size + used);
const bindings = (parts) => parts.map(({ binding }) => binding);

// One that stands short, held past its Drempel by a friend that stands across
// beside an enemy that does, and a friend away.
const friendAndEnemy = (feeling) => {
  const A = { at: 0.2, trouw: 0.3, rests: 0.6 };
  return scene({
    feel: feeling ? { A } : {},
    solos: { ...(feeling ? {} : { A }), B: { at: 1.6 }, E: { at: 1.7 }, C: { at: 0.1 } },
    bonds: [["A", "B", 0.4], ["A", "E", -0.3], ["A", "C", 0.35]]
  });
};

test("§VIII: a Gevoel registers each part of its holder's Vonk a Vertraging later, a Realisatie and a Schok, and leaves the Vonk as it is", () => {
  const { veld, felt, crossed, until, push, band, trouwen, books, closes } = run(friendAndEnemy(true));
  veld.advanceTo(2);
  assert.equal(band("A").pole, 0);
  assert.equal(felt("A").length, 0, "it stands short, and nothing it holds moves");
  push("A", 3);
  until(() => crossed("A").length > 0);
  const [vonk] = crossed("A");
  // It joins its friend and its enemy across, and what it learns by that.
  assert.deepEqual(bindings(vonk.what.parts), ["A", "A–B", "A–E"]);
  [0.05, 0.4, -0.3].forEach((T, k) => near(vonk.what.parts[k].energie, T));
  const pace = veld.read("A").tijd;
  const [stood, before] = [trouwen(), books()];
  assert.equal(veld.read("A").onItsWay.length, 3);
  for (const part of veld.read("A").onItsWay) near(part.at, vonk.moment + DELTA0 / pace);
  veld.advanceTo(vonk.moment + DELTA0 / pace - 1e-6);
  assert.equal(felt("A").length, 0, "none before the Vertraging through its holder has passed");
  until(() => felt("A").length > 0);
  const parts = felt("A");
  assert.ok(parts.every(({ moment }) => moment === parts[0].moment && moment >= vonk.moment + DELTA0 / pace - 1e-12));
  assert.deepEqual(bindings(parts), ["A", "A–B", "A–E"]);
  // The first of its cause is new to it, and felt in full: all that reaches it;
  // the next beyond what the first left it used to; the Schok, apart from both.
  near(parts[0].felt, feels(0.05));
  near(parts[1].felt, feels(0.4, GZ * PI0 * 0.05));
  near(parts[2].felt, -feels(0.3));
  // Its Trouw and all it held, to the last digit, as the Vonk left them.
  assert.deepEqual(trouwen(), stood);
  assert.deepEqual([books().energie, books().warmte], [before.energie, before.warmte]);
  assert.deepEqual(veld.read("A").onItsWay, []);
  closes();
});

test("§VI: a holder's crossing books the parts a Solo's does in its place, a Gevoel or none", () => {
  const partsOf = (feeling) => {
    const { veld, crossed, push, until } = run(friendAndEnemy(feeling));
    if (feeling) push("A", 3);
    else veld.write({ relatie: "A", spectrum: "Band", value: 3 });
    until(() => crossed("A").length > 0);
    return crossed("A")[0].what.parts.filter(({ binding }) => binding !== "A");
  };
  const parts = partsOf(true);
  assert.deepEqual(bindings(parts), ["A–B", "A–E"]);
  assert.deepEqual(parts, partsOf(false));
});

test("§VIII, Who feels it: a Partner's crossing is felt once its holder has read it, and by none that holds nothing with it", () => {
  const { veld, crossed, read, felt, steps, until, push, band, closes } = run(scene({
    feel: { A: { at: 0.9, tells: 1.1 }, B: { at: 0.7, theta: 0.6, rests: 0.3, trouw: 0.6, zelf: false, ...SLOW }, D: { at: 0.9 } },
    solos: { C: { at: 1.5 } },
    bonds: [["A", "B", 0.4], ["A", "C", 0.5]]
  }));
  veld.advanceTo(1);
  push("B", -0.5);
  until(() => crossed("B").length > 0);
  const [vonk] = crossed("B");
  near(vonk.what.parts.find(({ binding }) => binding === "A–B").energie, -0.4);
  until(() => felt("A").length > 0 && felt("B").length > 0);
  assert.equal(band("A").pole, 1, "A stands where it stood");
  // A holds it from the look at which its Echo of B turned.
  const turned = read("A", "B", 0.6);
  assert.ok(turned >= vonk.moment + 0.05);
  const [schok] = felt("A");
  assert.ok(steps("A", turned, schok.moment) >= DELTA0 - 1e-9);
  assert.deepEqual([schok.binding, schok.cause], ["A–B", "B"]);
  near(schok.felt, -feels(0.4));
  // The one that crossed feels it as its own.
  assert.ok(felt("B").some(({ binding, cause, felt }) => binding === "A–B" && cause === "B" && felt < 0));
  veld.advance(1);
  assert.deepEqual([felt("A").length, felt("D").length], [1, 0]);
  closes();
});

test("§VIII, Who feels it: a crossing taken back before its Partner read it was never read, and is not felt", () => {
  // B's Zelf carries it across and lets it go again, long before word of either
  // reaches A.
  const { veld, crossed, felt, closes } = run(scene({
    feel: { A: { at: 0.9 } },
    solos: { B: { at: 0.55, theta: 0.6, trouw: 0.8, rests: 1.2, zelf: true, t0: 0.05 } },
    bonds: [["A", "B", 0.3]],
    octaaf: ({ medium }) => { medium.speed = 0.02; },
    edit: ({ B }) => { B.spectra.Band.zelfEcho = 0; }
  }));
  veld.advanceTo(8);
  assert.deepEqual(crossed("B").map(({ what }) => what.direction), [1, -1]);
  assert.ok(crossed("B")[1].moment < 1);
  assert.deepEqual(crossed("B").map(({ what }) => Math.sign(what.parts.find(({ binding }) => binding === "A–B").energie)), [1, -1]);
  assert.equal(felt("A").length, 0);
  closes();
});

test("§VIII, Who feels it: one that leaves and ends at one moment is felt at that moment, both parts laid to it", () => {
  // Nothing holds B, so the crossing that takes it back ends it, and A–B with it.
  const { veld, crossed, of, felt, steps, until, closes } = run(scene({
    feel: { A: { at: 0.9 } },
    solos: { B: { at: 0.7, theta: 0.6, rests: 0.2, trouw: 0.1, zelf: false } },
    bonds: [["A", "B", 0.3]],
    edit: ({ B }) => { B.spectra.Band.leeg = -0.2; }
  }));
  until(() => of("einde", "B").length > 0);
  const [einde] = of("einde", "B");
  assert.equal(crossed("B")[0].moment, einde.moment);
  assert.ok(einde.what.ended.includes("A–B"));
  assert.equal(veld.read("A").onItsWay.length, 1);
  until(() => felt("A").length > 0);
  assert.ok(steps("A", einde.moment, felt("A")[0].moment) >= DELTA0 - 1e-9);
  assert.ok(steps("A", einde.moment, felt("A")[0].moment) < DELTA0 + 0.2);
  veld.advance(1);
  assert.deepEqual(felt("A").map(({ binding, cause, energie }) => [binding, cause, energie]), [["A–B", "B", -0.3]]);
  near(felt("A")[0].felt, -feels(0.3));
  closes();
});

test("§VIII, Who feels it: a whole is felt by each of its Leden that stands across in it, its crossing and its end alike", () => {
  // Three hold a whole, C short in it. A push carries the whole across; later C,
  // which nothing holds, ends, and the whole with it.
  const { veld, of, crossed, felt, steps, until, push, closes } = run(scene({
    feel: { A: { at: 0.6 }, B: { at: 0.7 }, C: { at: 0.2, trouw: 0.1, t0: 0.2, lam0: 40, delta0: 0.08 } },
    wholes: { ABC: { leden: ["A", "B", "C"], drempel: 1, leeg: 0.8, trouw: 0.5, zelfEigen: 0.5, zelfEcho: 1.5 } },
    edit: ({ C }) => { C.spectra.Band.leeg = -0.5; }
  }));
  veld.advanceTo(0.5);
  push("A", 4);
  until(() => crossed("ABC").length > 0);
  const [vonk] = crossed("ABC");
  const [joins] = vonk.what.parts;
  assert.ok(joins.energie > 0.5);
  until(() => of("einde").length > 0);
  const [einde] = of("einde");
  assert.deepEqual([...einde.what.ended].sort(), ["ABC", "C", gevoel("C")].sort());
  const left = einde.what.parts.find(({ binding }) => binding === "ABC");
  veld.advance(1);
  for (const naam of ["A", "B"]) {
    const [joy, shock, ...rest] = felt(naam).filter(({ binding }) => binding === "ABC");
    assert.equal(rest.length, 0);
    assert.deepEqual([joy.cause, joy.energie, shock.cause, shock.energie], ["ABC", joins.energie, "C", left.energie]);
    assert.ok(joy.felt > 0 && shock.felt < 0);
    assert.ok(steps(naam, vonk.moment, joy.moment) >= DELTA0 - 1e-9);
    assert.ok(steps(naam, einde.moment, shock.moment) >= DELTA0 - 1e-9);
  }
  assert.equal(felt("C").length, 0, "one that stands short in it registers none");
  closes();
});

test("§VIII, Who feels it: what a whole wears by itself and its own end are laid to that whole", () => {
  // At rest its gap closes slower than its θ_λ: at its Zelf's looks it freezes,
  // wears by that what holds it, and ends.
  const { veld, of, felt, until, closes } = run(scene({
    feel: { A: { at: 0.9 }, B: { at: 0.95 }, C: { at: 0.2 } },
    wholes: { ABC: { leden: ["A", "B", "C"], waarden: { thetaLambda: 0.5 }, drempel: 0.4, leeg: 0, trouw: 0.5, zelfEigen: 0.5, zelfEcho: 0.6 } }
  }));
  until(() => of("einde", "ABC").length > 0);
  const [vonk] = of("vonk", "ABC");
  const [einde] = of("einde", "ABC");
  assert.equal(einde.moment, vonk.moment);
  veld.advance(1);
  for (const naam of ["A", "B"]) {
    assert.deepEqual(felt(naam).map(({ binding, cause, energie }) => [binding, cause, energie]), [
      ["ABC", "ABC", vonk.what.parts.reduce((sum, { energie }) => sum + energie, 0)],
      ["ABC", "ABC", einde.what.parts[0].energie]
    ]);
  }
  assert.equal(felt("C").length, 0);
  closes();
});

// A friend that holds one, and leaves it as it is pushed.
const friend = (theta) => ({ at: theta + 0.1, theta, rests: theta - 0.05, trouw: 0.6, zelf: false, ...SLOW });

// One that stands across and stays there, however its Binding falls, until it is
// pushed: B holds it by 0.3; D by 0.4, their Relatie wearing at its own looks;
// and C, away, holds it by nothing, though it could.
const held = () => scene({
  feel: { A: { at: 0.9, theta: 0.5, rests: 0.6, trouw: 0.05, joined: false, tells: 1.1 }, B: friend(0.6) },
  solos: { D: { at: 1.5 }, C: { at: 0.1 } },
  bonds: [["A", "B", 0.3], ["A", "D", 0.4, WEARS], ["A", "C", 0.35]]
});

test("§VIII, The cause: a crossing, made or read ahead, is laid to the friend that left, not to a bond's wear after it, and to that bond where its wear carried it below", () => {
  for (const [leaves, cause] of [[true, "B"], [false, "A–D"]]) {
    const { veld, of, crossed, felt, band, until, push, closes } = run(held());
    const wears = () => of("vonk", "A–D").filter(({ what }) => what.wear);
    veld.advanceTo(0.4);
    if (leaves) push("B", -0.6);
    until(() => band("A").bindingRead < 0.5);
    const below = veld.moment;
    until(() => wears().length > 0 && wears().at(-1).moment > below + 1);
    assert.equal(crossed("A").length, 0);
    push("A", -1.5);
    until(() => crossed("A").length > 0);
    const [vonk] = crossed("A");
    assert.deepEqual([vonk.what.direction, vonk.what.cause], [-1, cause]);
    veld.advance(1);
    const parts = felt("A").filter(({ binding, ahead }) => binding === "A–D" && !ahead);
    const left = parts.find(({ energie }) => energie === vonk.what.parts.find(({ binding }) => binding === "A–D").energie);
    assert.equal(left.cause, cause);
    // What it read ahead since is laid to the same.
    const ahead = felt("A").filter(({ ahead }) => ahead);
    assert.ok(ahead.length > 0);
    assert.deepEqual([...new Set(ahead.map((part) => part.cause))], [cause]);
    assert.deepEqual([...new Set(ahead.map((part) => part.binding))].sort(), leaves ? ["A–D"] : ["A–B", "A–D"]);
    // And each wear, felt as it came, to the Relatie that wore.
    assert.ok(parts.filter((part) => part !== left).every((part) => part.cause === "A–D"));
    closes();
  }
});

test("§VIII, The cause: of two friends that come, a crossing is laid to the one that carried it past by more than its own Vonk takes back", () => {
  // Crossing on both, its Vonk lowers its Leeg by S₀ / Y₀ · ρ · 0.7 = 0.067. The
  // first friend brings its Binding past its Drempel by less than that, or more.
  for (const [past, waits, cause] of [[0.02, true, "D"], [0.02, false, "D"], [0.1, false, "B"]]) {
    const { veld, crossed, read, until, push, band } = run(scene({
      feel: {
        A: { at: 0.2, theta: 0.5, rests: 0.1 + past, trouw: 0.6 },
        B: { at: 0.1, theta: 0.2, rests: 0.4 },
        D: { at: 0.7, theta: 1.3, rests: 1.5 }
      },
      bonds: [["A", "B", 0.4], ["A", "D", 0.3]]
    }));
    veld.advanceTo(0.5);
    push("B", 0.6);
    until(() => read("A", "B", 0.2) !== undefined);
    near(band("A").bindingRead, 0.5 + past);
    if (waits) push("A", 2);
    veld.advance(0.3);
    assert.equal(crossed("A").length, 0);
    assert.equal(band("A").wait, waits ? "balans" : null);
    push("D", 2.5);
    until(() => read("A", "D", 1.3) !== undefined);
    if (!waits) push("A", 2);
    until(() => crossed("A").length > 0, 0.5);
    assert.equal(crossed("A")[0].what.cause, cause);
  }
});

test("§VIII, Kleur: a stranger read in a known cause's Kleur is felt as that cause's next part, one read apart from it in full", () => {
  // B leaves, then D: A's own Drempel, at 0.4, tells the two apart or not.
  for (const [theta, alike] of [[0.8, true], [0.35, false]]) {
    const { veld, felt, push, until, closes } = run(scene({
      feel: { A: { at: 1.6 }, B: friend(0.8), D: friend(theta) },
      bonds: [["A", "B", 0.3, { t0: 0.05 }], ["A", "D", 0.2, { t0: 0.05 }]]
    }));
    veld.advanceTo(0.5);
    push("B", -0.5);
    until(() => felt("A").length > 0);
    push("D", -0.4);
    until(() => felt("A").length > 1);
    veld.advance(1);
    const [first, second, ...rest] = felt("A");
    assert.deepEqual([first.cause, second.cause, rest.length], ["B", "D", 0]);
    near(first.felt, -feels(0.3));
    near(second.felt, -feels(0.2, alike ? GZ * PI0 * 0.3 : 0));
    assert.equal(veld.read(gevoel("A")).knows.length, alike ? 1 : 2);
    closes();
  }
});

test("§VIII, Kleur: a bond's wear is a cause apart from the Partner in it where its holder's Drempels tell the two from that one alone", () => {
  // Read as one, A and D stand past A's Drempel, with D past it too or short.
  for (const [theta, alike] of [[0.8, true], [0.35, false]]) {
    const { veld, crossed, felt, push, until } = run(scene({
      feel: { A: { at: 1.6 }, D: friend(theta) },
      bonds: [["A", "D", 0.4, WEARS]]
    }));
    veld.advanceTo(1.5);
    push("D", -0.4);
    until(() => felt("A").some(({ cause }) => cause === "D"));
    const [part] = crossed("D")[0].what.parts.filter(({ binding }) => binding === "A–D");
    const parts = felt("A");
    const left = parts.find(({ cause }) => cause === "D");
    assert.equal(left.energie, part.energie);
    const worn = parts.filter(({ cause }) => cause === "A–D").reduce((sum, { energie }) => sum - energie, 0);
    assert.ok(worn > 0.03);
    near(left.felt, -feels(-left.energie, alike ? GZ * PI0 * worn : 0));
  }
});

// One that stands across on what barely holds it, its Vervorming enough to carry
// it back in time: its Wijk brings some of that crossing before its next look.
// It stands so far across, and so far from both its Partners, that no misreading
// takes it for short of its Drempel, where its Zelf would cross, or carries a gap
// between them past parity.
const loose = (given, bonds) => scene({
  feel: { A: { trouw: 0.4, joined: false, ups: 0.2, ...given } },
  solos: { B: { at: 2.5 }, E: { at: 2.6 } },
  bonds
});

test("§VIII, Angst and Liefde: what its Wijk will bring is felt at each look of its Zelf, part by part, and booked nowhere", () => {
  const { veld, records, of, felt, trouwen, books, closes } = run(loose(
    { at: 1.5, theta: 0.5, rests: 0.6 }, [["A", "B", 0.4], ["A", "E", -0.3]]
  ));
  const [stood, { energie }] = [trouwen(), books()];
  veld.advanceTo(4);
  const looks = of("zelf look", "A");
  const parts = felt("A");
  assert.ok(looks.length >= 3 && parts.length >= 2 * (looks.length - 1));
  assert.ok(parts.every(({ ahead }) => ahead));
  looks.slice(0, -1).forEach(({ moment }, k) => {
    // T_L = ( ε_L − ε ) · ( 1 − exp( −L̂ᵢ · Δtᵢ ) ) in each Relatie it would leave.
    const wijk = records.find((record) => record.kind === "change" && record.relatie === "A" && record.moment === moment && record.what.quantity === "Wijk").what;
    const share = 1 - Math.exp(-wijk.after / wijk.tijd);
    assert.ok(share > 0.01 && share < 0.99);
    const [angst, liefde] = parts.slice(2 * k, 2 * k + 2);
    assert.deepEqual([angst.binding, liefde.binding], ["A–B", "A–E"]);
    near(angst.energie, -0.4 * share);
    near(liefde.energie, 0.3 * share);
    assert.ok(angst.felt < 0 && liefde.felt > 0);
    assert.ok(angst.moment >= moment + DELTA0 / wijk.tijd - 1e-9);
    assert.equal(angst.cause, "A", "nothing moved its Binding, so its own Zelf's");
  });
  assert.equal(of("vonk", "A").length, 0);
  assert.deepEqual(trouwen(), stood);
  near(books().energie, energie, 1e-12);
  closes();
});

test("§VIII, Angst and Liefde: an enmity's leaving is loved, what its Zelf still holds feared, and one that stands short feels nothing ahead", () => {
  const ahead = (given, bonds) => {
    const { veld, felt } = run(loose(given, bonds));
    veld.advanceTo(2.5);
    return new Set(felt("A").map(({ binding, felt }) => `${binding} ${felt > 0 ? "Liefde" : "Angst"}`));
  };
  const enemy = [["A", "E", -0.3]];
  const across = { at: 1.5, theta: 0.5, rests: 0.6 };
  assert.deepEqual([...ahead(across, enemy)], ["A–E Liefde"]);
  assert.ok(ahead({ ...across, joined: true, trouw: 0.5 }, enemy).has("A Angst"));
  assert.equal(ahead({ at: 0.2, theta: 0.5, rests: 0.6 }, [["A", "B", 0.4], ["A", "E", -0.3]]).size, 0);
});

// Three that watch what stands at the middle, and are watched by none.
const watchers = (given = {}) => Object.fromEntries([[0.6, 0], [-0.25, 0.5], [-0.25, -0.5]].map(([x, y], k) =>
  [`W${k + 1}`, { at: 0.2, thetaA: 0.2, x, y, ...given }]));
const aandacht = (octaaf) => { octaaf.aandacht = { theta: 1.5, gain: 1 }; };

test("§VIII, Aandacht: what one registers under it grows by g, and a watcher's aim let go is felt once read, as far as g falls, with no Vonk", () => {
  const { veld, records, of, crossed, felt, until, push, closes } = run(scene({
    feel: { A: { at: 0.2, rests: 0.6, zelf: true }, Z: { at: 0.9, x: 50 } }, solos: watchers(), octaaf: aandacht,
    // It knows itself across, so its Zelf holds it past its Drempel once it is pushed.
    edit: ({ A }) => { A.spectra.Band.zelfEcho = 2; }
  }));
  const watched = () => veld.read("A").aandacht.Band;
  until(() => watched().attention === 3);
  near(watched().gain, 2.5);
  push("A", 3);
  until(() => felt("A").length > 0);
  const [part] = crossed("A")[0].what.parts;
  assert.ok(part.energie > 0.1);
  near(felt("A")[0].felt, 2.5 * feels(part.energie));
  veld.advance(1);
  const holds = () => [veld.read("A").warmte, veld.read("A").spectra.Band.energie, of("vonk", "A").length];
  const [seen, held] = [felt("A").length, holds()];
  // One turns away where it still stands within reach, the next goes out of it.
  let gain = 2.5;
  for (const [naam, x] of [["W1", 2.2], ["W2", 40]]) {
    const turned = veld.moment;
    veld.write({ relatie: naam, value: { plaats: { x, y: 0 } } });
    const before = felt("A").length;
    until(() => felt("A").length > before);
    const silent = felt("A").at(-1);
    assert.deepEqual([silent.cause, silent.binding, silent.silent], [naam, null, true]);
    near(silent.energie, watched().gain - gain);
    assert.ok(silent.energie < -0.4 && silent.felt < 0);
    gain = watched().gain;
    // A reads it a Vertraging after it turned, and its Gevoel one later.
    const letGo = records.find(({ kind, relatie, moment, what }) => kind === "look" && relatie === "A" && what.at === naam && moment > turned);
    assert.ok(letGo.moment > turned && silent.moment >= letGo.moment + 0.1);
  }
  assert.equal(watched().attention, 1);
  assert.deepEqual([felt("A").length, felt("Z").length], [seen + 2, 0]);
  assert.deepEqual(holds(), held);
  closes();
});

test("§VIII, Aandacht: a whole that is watched is felt so by its Leden, what it wears and a watcher that turns away alike", () => {
  const { veld, of, felt, until, closes } = run(scene({
    feel: { A: { at: 0.9, x: 0.05, thetaA: 0.01 }, B: { at: 0.95, x: -0.05, thetaA: 0.01 } },
    solos: watchers(),
    bonds: [["A", "B", 0.4, { ...WEARS, thetaPi: 0.01 }]],
    octaaf: aandacht
  }));
  const watched = () => veld.read("A–B").aandacht.Band;
  until(() => watched().attention === 3, 0.9);
  assert.ok(veld.read("A").aandacht.Band.attention <= 2, "its Leden are watched by one another at most");
  until(() => felt("A").length > 0 && felt("B").length > 0);
  const [wear] = of("vonk", "A–B").filter(({ what }) => what.wear);
  for (const naam of ["A", "B"]) near(felt(naam)[0].felt, -2.5 * feels(-wear.what.parts[0].energie));
  veld.write({ relatie: "W1", value: { plaats: { x: 40, y: 0 } } });
  until(() => ["A", "B"].every((naam) => felt(naam).some(({ silent }) => silent)));
  for (const naam of ["A", "B"]) {
    const [silent] = felt(naam).filter((part) => part.silent);
    assert.equal(silent.cause, "W1");
    near(silent.energie, -1);
  }
  closes();
});

test("§VIII.1, Held: read from Greep as it stands, as one with those it holds in a bond; of two held alike with none, now one, now the other", () => {
  const heldIn = (bond, more = 0) => {
    const { veld } = run(scene({
      solos: { A: { at: 0.9 }, B: { at: 0.8 }, C: { at: 0.7, trouw: 0.2 } },
      bonds: [["A", "B", bond], ["A", "C", -0.1], ["B", "C", 0.1]],
      wholes: { ABC: { leden: ["A", "B", "C"], drempel: 0.4, leeg: 0, trouw: 0.5, zelfEigen: 0.5, zelfEcho: 0.8 } },
      edit: ({ A }) => { A.spectra.Band.trouw += more; }
    }));
    return veld.read("ABC").held.map((focus) => [...focus]);
  };
  // B and C stand in a bond too, so C joins them only where it does with both.
  assert.deepEqual(heldIn(0.3, 0.2), [["A", "B"]]);
  assert.deepEqual(heldIn(-0.3, 0.2), [["A"]]);
  // With an enmity B holds C beside it and stands ahead by that bond alone.
  assert.deepEqual(heldIn(-0.3), [["B", "C"]]);
  assert.deepEqual(heldIn(-0.3, 0.1), [["A"], ["B", "C"]]);
});

test("§VIII: a holder holds one Gevoel, which stands in it alone beside one body, and none stands by itself", () => {
  const refused = (edit, code) => {
    const declaration = scene({ feel: { A: { at: 0.9 } }, solos: { B: { at: 1.6 } }, bonds: [["A", "B", 0.4]], edit });
    assert.throws(() => Veld.open(declaration), (error) => error.code === code || assert.fail(`${error.code}: ${error.message}`));
  };
  const second = (all) => ({ ...structuredClone(all[gevoel("A")]), naam: "second" });
  refused((all, d) => {
    d.relaties.push(second(all));
    all.A.leden.push("second");
    all.A.kind = "Relatie";
    all.A.spectra.Band.zijden.second = { echo: 0, Z: 0, z: 0 };
  }, "SECOND_GEVOEL");
  refused((all, d) => { d.relaties.push(second(all)); }, "UNHELD_GEVOEL");
  refused(({ "A–B": bond }) => {
    bond.leden = [body("A"), "B"];
    bond.spectra.Band.zijden = { [body("A")]: { echo: 0, Z: 0, z: 0 }, B: { echo: 0, Z: 0, z: 0 } };
  }, "WITHIN_HOLDER");
});

test("§III: a Gevoel ends with its holder, and that one with its body; a body whose holder ended goes on, met on its own", () => {
  // Nothing holds A's body, or nothing A itself: at its Zelf's first look it ends.
  for (const naam of [body("A"), "A"]) {
    const { veld, of, until, closes } = run(scene({
      feel: { A: { at: 0.9 } }, solos: { B: { at: 1.6 }, D: { at: 0.8 } }, bonds: [["A", "B", 0.4]],
      edit: (all) => { Object.assign(all[naam].spectra.Band, { leeg: -9, zelfEigen: 0 }); }
    }));
    veld.advance(0.5);
    assert.ok(of("look", "D").every(({ what }) => what.at === "A–B"), "what stands in a holder is met as that one");
    until(() => of("einde").length > 0);
    const ended = of("einde")[0].what.ended;
    assert.deepEqual([...ended].sort(), [...(naam === "A" ? [] : [body("A")]), "A", "A–B", gevoel("A")].sort());
    veld.advance(2);
    if (naam === "A") {
      const lives = veld.read(body("A"));
      assert.deepEqual([lives.state, lives.within, lives.lidVan.length], ["live", null, 0]);
      assert.ok(of("look", "D").some(({ what }) => what.at === body("A")));
      assert.deepEqual(veld.read(gevoel("A")).plaats, lives.plaats, "its Gevoel ended where it stood");
      // What A knew B by, its body knows it by now.
      assert.ok(lives.rouw.some((rouw) => rouw.of === "B"));
    }
    closes();
  }
});

test("§XIII, A Gevoel's Rouw of a cause: none while that one lives, however quiet; one at its end, once the last it set off arrived; and what is foreseen of it after is kept beside, and fades", () => {
  const KZ = 0.1;
  for (const ends of [false, true]) {
    // B leaves at once. Where nothing but its bond with A held it, it ends of that.
    const { veld, of, crossed, felt, until, closes } = run(scene({
      feel: { A: { at: 0.9, theta: 0.5, rests: 0.6, trouw: 0.05, joined: false, tells: 1.1 } },
      solos: { B: { ...friend(0.6), ...(ends ? { t0: 1, lam0: 8, trouw: 0.1 } : {}) }, D: { at: 1.5 }, C: { at: 0.1 } },
      bonds: [["A", "B", 0.3], ["A", "D", 0.4, WEARS], ["A", "C", 0.35]],
      octaaf: ({ waarden }) => { waarden.kZ = KZ; },
      edit: ({ B }) => { if (ends) B.spectra.Band.leeg = -0.2; }
    }));
    const ofB = (which) => veld.read(gevoel("A"))[which].filter((each) => each.of === "B");
    const left = () => felt("A").filter(({ cause, ahead }) => cause === "B" && !ahead);
    if (!ends) veld.write({ relatie: "B", spectrum: "Band", value: -0.6 });
    until(() => ends ? of("einde", "B").length > 0 : crossed("B").length > 0);
    assert.equal(veld.read("B").state, ends ? "ended" : "live");
    assert.deepEqual([left().length, ofB("knows").length, ofB("lost").length], [0, 0, 0], "it is on its way");
    until(() => left().length > 0);
    assert.deepEqual([ofB("knows").length, ofB("lost").length], ends ? [0, 1] : [1, 0]);
    const [{ way, spectra: { Band: { Z } } }] = ofB(ends ? "lost" : "knows");
    assert.equal(way, "-");
    // What it goes on keeping has faded by the look that registered it.
    near(Z, GZ * PI0 * 0.3 * (ends ? 1 : 1 - KZ));
    // It goes on reading ahead the crossing that one's leaving brings nearer.
    until(() => felt("A").some(({ cause, ahead }) => cause === "B" && ahead));
    const [{ energie, felt: feared }] = felt("A").filter(({ ahead }) => ahead);
    assert.equal(ofB("knows").length, 1);
    if (!ends) {
      assert.equal(ofB("lost").length, 0);
      continue;
    }
    // By both together it is used to that one.
    near(feared, -feels(-energie, Z));
    const [beside] = ofB("knows");
    near(beside.spectra.Band.Z, GZ * PI0 * -energie * (1 - KZ));
    const looks = of("look", gevoel("A")).length;
    until(() => of("look", gevoel("A")).length > looks);
    assert.equal(felt("A").at(-1).cause, "A–D");
    assert.ok(ofB("knows")[0].spectra.Band.Z < beside.spectra.Band.Z);
    assert.deepEqual(ofB("lost").map(({ spectra }) => spectra.Band.Z), [Z]);
    closes();
  }
});

test("§XII.1: what a holder's own Leden cross is its travel: its Gevoel registers none of it as a Vonk of its holder", () => {
  const { veld, records, felt, until, push, closes } = run(scene({ feel: { A: { at: 0.9 } } }));
  veld.advanceTo(1);
  push("A", -6);
  until(() => records.some(({ kind, relatie }) => kind === "vonk" && relatie === body("A")));
  veld.advance(2);
  const crossings = records.filter(({ kind, relatie }) => kind === "vonk" && [body("A"), gevoel("A")].includes(relatie));
  assert.ok(crossings.length > 0);
  assert.ok(felt("A").every(({ binding }) => ![body("A"), gevoel("A")].includes(binding)));
  closes();
});

test("a Veld saved while a Gevoel's parts are on their way goes on as it stood", () => {
  const first = run(held());
  first.veld.advanceTo(0.4);
  first.push("B", -0.6);
  first.until(() => first.veld.read("A").onItsWay.length > 0);
  const saved = JSON.parse(JSON.stringify(first.veld.save()));
  const second = run(null, saved);
  assert.deepEqual(second.veld.read(), first.veld.read());
  assert.deepEqual(second.veld.save(), first.veld.save());
  for (const { veld } of [first, second]) veld.advanceTo(3.4);
  const told = ({ felt }) => ["A", "B"].map((naam) => felt(naam).filter(({ ahead }) => !ahead)
    .slice(0, 1).map(({ binding, cause, moment }) => [binding, cause, moment.toFixed(9)]));
  assert.ok(told(first).every(({ length }) => length === 1));
  assert.deepEqual(told(second), told(first));
  second.closes();
  for (const [naam, part] of [["A", "pace"], ["A", "coming"], ["A", "sways"], ["A", "kept"], [gevoel("A"), "lost"], [gevoel("A"), "kept"]]) {
    const damaged = structuredClone(saved);
    delete damaged.wetten.Veld.state.find((state) => state.naam === naam)[part];
    assert.throws(() => run(null, damaged), { code: "INVALID_SAVE" }, `${naam} without its ${part}`);
  }
});

test("§II, Within a holder: what is on its way to a Gevoel comes by its holder's own steps, however that one's Tijd moves meanwhile", () => {
  // A wide holder, across which a part takes two steps: a second friend comes
  // meanwhile, and quickens it.
  const { veld, records, crossed, felt, steps, until, push, closes } = run(scene({
    feel: { A: { at: 0.9, delta0: 2, lam0: 60 }, B: friend(0.8), D: { at: 0.3, theta: 0.6, rests: 1.6 } },
    bonds: [["A", "B", 0.4], ["A", "D", 0.9]],
    edit: (all) => { all[gevoel("A")].waarden.lam0 = 400; }
  }));
  veld.advanceTo(0.5);
  push("B", -0.6);
  until(() => crossed("B").length > 0);
  veld.advance(0.3);
  push("D", 2);
  until(() => felt("A").some(({ cause }) => cause === "D"));
  for (const cause of ["B", "D"]) {
    const part = felt("A").find((each) => each.cause === cause);
    // A holds it from the look at which its Echo of that one turned.
    const theta = cause === "B" ? 0.8 : 0.6;
    const held = records.find(({ kind, relatie, other, what }) => kind === "change" && relatie === "A" && other === cause &&
      what.quantity === "Echo" && (what.before > theta) !== (what.after > theta)).moment;
    const passed = steps("A", held, part.moment);
    assert.ok(passed >= 2 - 1e-9 && passed < 2.02, `${cause}: ${passed}`);
  }
  assert.ok(records.some(({ kind, relatie, what, moment }) => kind === "change" && relatie === "A" && what.quantity === "Tijd" &&
    what.after > 1.1 * what.before && moment > 0.7));
  closes();
});

test("§II.1, Within a holder its own steps are the measure: the Medium outside enters none of what reaches there, and its own Tijd only how late", () => {
  const within = ({ speed = 2, t0 = 1 }) => shaken(() => {
    const { veld, crossed, felt, push, until } = run(scene({
      feel: { A: { at: 0.2, rests: 0.6, t0 } },
      solos: { B: { at: 1.6 } },
      // Its bond runs as it does, since it takes over part of that Tijd.
      bonds: [["A", "B", 0.4, { t0 }]],
      octaaf: ({ waarden, medium }) => {
        Object.assign(waarden, { kMed: 0.01, ageMed: 1e12 });
        medium.speed = speed;
      },
      edit: (all) => { all[gevoel("A")].waarden.lam0 = 400; }
    }));
    const { warmte: inside } = veld.read("A");
    // After as many of its own steps in each.
    veld.advanceTo(0.5 / t0);
    const { echo, reach } = veld.save().wetten.Veld.state.find(({ naam }) => naam === gevoel("A")).read[body("A")];
    push("A", 3);
    until(() => crossed("A").length > 0);
    const { onItsWay: [part], tijd } = veld.read("A");
    until(() => felt("A").length > 0);
    return {
      tijd,
      late: part.at - crossed("A")[0].moment,
      reaches: reach.Band,
      felt: felt("A")[0].felt,
      shakes: echo.Band - 0.4,
      inside
    };
  });
  const stands = within({});
  near(stands.late, DELTA0 / stands.tijd);
  near(stands.reaches, PI0);
  near(stands.shakes, 0.01 * stands.inside * Math.sqrt(-Math.log(PI0)));
  // Four times as fast a Medium round it; and its own Tijd twice as fast, at
  // one temperature.
  for (const [each, late] of [[within({ speed: 8 }), stands.late], [within({ t0: 2 }), stands.late / 2]]) {
    near(each.late, late, 1e-12);
    for (const same of ["reaches", "felt", "shakes", "inside"]) near(each[same], stands[same], 1e-12);
  }
});

test("§XI: where its Octaaf holds a Gevoel a newborn is born with one: met as one with its parents, across from its first moment, and carried", () => {
  // B comes across, and with that A–B holds more than its Vol.
  const own = (at) => ({ drempel: at - 1, leeg: at - 0.4, trouw: 0.2, zelfEigen: 0, waarden: { ...VALUES, D: 1 } });
  const { veld, records, of, felt, push, until, closes } = run(scene({
    feel: { A: { at: 0.9 }, B: { at: 0.3, rests: 1.6, trouw: 0.05 } },
    bonds: [["A", "B", 0.9]],
    octaaf: (octaaf) => {
      octaaf.medium.outside = 100;
      octaaf.vorming = { drempel: -5, leeg: 0, y0: 0.3, waarden: { ...VALUES, thetaPi: 1 } };
      octaaf.start = {
        W: 0.4, thetaNew: 0.3, step: 0.05,
        nieuw: { drempel: 0.4, leeg: 0.5, trouw: 0.2, zelfEigen: 0, waarden: { ...VALUES, delta0: DELTA0, pi0: PI0, g: 0 }, body: own(1), gevoel: own(0) }
      };
    }
  }));
  veld.advanceTo(0.5);
  push("B", 2);
  until(() => of("start").length > 0);
  const [{ moment, what: { newborns, excess } }] = of("start");
  assert.equal(newborns.length, 1);
  near(excess, 0.5);
  const [naam] = newborns;
  const all = veld.read().relaties;
  const child = all[naam];
  assert.deepEqual([child.kind, child.leden, child.body, child.gevoel], ["Duo", [body(naam), gevoel(naam)], body(naam), gevoel(naam)]);
  assert.deepEqual([all[body(naam)].kind, all[gevoel(naam)].kind, all[gevoel(naam)].within], ["Solo", "Gevoel", naam]);
  assert.equal(child.spectra.Band.pole, 1);
  assert.equal(child.spectra.Band.drempel, 0.3);
  assert.ok(["A", "B"].includes(child.carriedBy));
  // Its Duo with each parent and the Relatie of all three, and none with what stands within one.
  assert.deepEqual(of("forming").map(({ what }) => [...what.leden].sort()).sort(), [["A", naam], ["B", naam], ["A", "B", naam]].map((leden) => leden.sort()).sort());
  assert.deepEqual(all[body(naam)].lidVan, [naam]);
  // Every holder that stood across takes the Winst that bore it for a Realisatie.
  until(() => felt("A").length > 0 && felt("B").length > 0);
  assert.ok(felt("A").some(({ binding, felt }) => binding === "A–B" && felt > 0));
  veld.advance(1);
  assert.ok(records.some(({ kind, relatie, moment: at }) => kind === "zelf look" && relatie === gevoel(naam) && at > moment));
  closes();
});

test("a body that goes on without its holder bears as that one did: its newborn is named by it, and takes no name that another has", () => {
  const own = (at) => ({ drempel: at - 1, leeg: at - 0.4, trouw: 0.2, zelfEigen: 0, waarden: { ...VALUES, D: 1 } });
  const { veld, of, push, until, closes } = run(scene({
    solos: { [body("C")]: { at: 0.3, rests: 1.6, trouw: 0.6, zelf: true }, [body("C1")]: { at: 0.9 } },
    octaaf: (octaaf) => {
      octaaf.medium.outside = 100;
      octaaf.vorming = { drempel: -5, leeg: 0, y0: 0.3, waarden: { ...VALUES, thetaPi: 1 } };
      octaaf.start = {
        W: 0.4, thetaNew: 0.3, step: 0.05,
        nieuw: { drempel: 0.4, leeg: 0.5, trouw: 0.2, zelfEigen: 0, waarden: { ...VALUES, delta0: DELTA0, pi0: PI0, g: 0 }, body: own(1), gevoel: own(0) }
      };
    }
  }));
  veld.advanceTo(0.5);
  push("C", 2);
  until(() => of("start").length > 0);
  const all = veld.read().relaties;
  assert.deepEqual(of("start")[0].what.newborns, ["C2"]);
  assert.deepEqual([all.C2.body, all.C2.gevoel], [body("C2"), gevoel("C2")]);
  assert.equal(all[body("C1")].within, null);
  closes();
});

test("a Veld of holders forms, feels, bears and ends for as long as it is asked: each is met as one, each newborn has a Gevoel, and every book closes", () => {
  const counts = { forming: 0, start: 0, einde: 0, felt: 0 };
  let lives = run(veldOfHolders());
  // The holder one stands in as a record comes, or none.
  const gone = new Set();
  const within = (naam) => {
    const [, holder] = /^([^–]+)·(?:body|Gevoel)$/.exec(naam) ?? [];
    return holder === undefined || gone.has(holder) ? null : holder;
  };
  // It goes on until each has come, and through three saves at the least.
  for (let k = 0; k < 3 || k < 40 && Object.values(counts).includes(0); k += 1) {
    const { veld, records, closes } = lives;
    veld.advance(6);
    closes();
    const all = veld.read().relaties;
    for (const { kind, relatie, what } of records) {
      if (kind in counts) counts[kind] += 1;
      for (const naam of what?.ended ?? []) gone.add(naam);
      if (kind === "look") {
        counts.felt += what.felt?.length ?? 0;
        // What stands in a holder reads what else does, and no other reads it.
        if (what.at !== null) assert.equal(within(relatie), within(what.at), `${relatie} looks at ${what.at}`);
      }
      if (kind === "start") for (const naam of what.newborns) assert.ok(!all[naam] || all[naam].gevoel);
    }
    for (const relatie of Object.values(all)) {
      if (relatie.state !== "live") continue;
      if (relatie.kind === "Gevoel") assert.equal(all[relatie.within].state, "live");
      if (relatie.gevoel) {
        assert.deepEqual(relatie.leden, [relatie.body, relatie.gevoel]);
        assert.ok([relatie.body, relatie.gevoel].every((naam) => all[naam].state === "live" && all[naam].lidVan.length === 1));
        // What its Zelf bound as it formed stands apart from what its body keeps
        // for it of those it lost (§II, Diepte).
        assert.ok(relatie.rouw.every(({ of }) => of === "Zelf-Rouw" || !of.includes("Zelf-Rouw")), relatie.naam);
      }
      // Past its Drempel each stands across, or waits there.
      for (const { wait, pole, eigen, drempel } of Object.values(relatie.spectra)) {
        if (wait === null) assert.ok(pole === 1 ? eigen >= drempel - 1e-9 : eigen <= drempel + 1e-9, relatie.naam);
      }
    }
    const saved = JSON.parse(JSON.stringify(veld.save()));
    lives = run(null, saved);
    assert.deepEqual(lives.veld.save(), veld.save());
    // A Veld can die out before all has come: the next then opens.
    if (Object.values(all).some(({ gevoel, state }) => gevoel && state === "live")) continue;
    lives = run(veldOfHolders());
    gone.clear();
  }
  for (const [kind, count] of Object.entries(counts)) assert.ok(count > 0, `no ${kind}`);
});
