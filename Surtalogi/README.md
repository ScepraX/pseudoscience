# Surtalogi

Surtalogi is a dependency-free JavaScript library for event-driven simulations
of a Veld from the
[PseudoScience Speelgoed](https://pseudoscience.earth/). It is deliberately
independent of a canvas, DOM, animation loop, scene, asset, game engine, or
particular set of open quantities.

The package has two layers:

1. `Veld` owns the host boundary, declarations, priority schedule, immutable
   record stream, save format, and the Speelgoed event order.
2. A `Wet` owns the meaning of a particular Octaaf. `SpeelgoedWet` is the
   bundled implementation of the Solo/Duo relational mechanism; another
   project can supply its own `Wet` subclass without changing the Veld core.

The bundled Wet is not named for, or coupled to, any one page. A project
provides every open value in its declaration.

Three pages run on it. [`Veld/`](../Veld/) is the Veld in Motion: Solos whose
Zins reach for each other, Duos that form, bear newborns at a Start, and are
held or part, Rouw, and the Veld's turning, in a Medium whose Warmte the viewer
gives as its sun (`Veld/veld-surtalogi.js` declares it and reads it).
[`ParticlePhysics/`](../ParticlePhysics/) is a custom `QuantumWet`: a
phase-bearing Eigen, entangled Duos, scattering, apparatus crossings,
decoherence records, and charged pair production, still scheduled and recorded
by the Surtalogi Veld. [`SolarSystem/`](../SolarSystem/) runs Solos on courses
bent by Trek. Serve the repository and open any of them.

## Formal traceability

The reusable formulas live in [`src/formulas.js`](src/formulas.js) and are
tested by identity in [`test/formulas.test.js`](test/formulas.test.js).
`SpeelgoedWet` computes through these same functions, so an identity test
checks the formula the Wet runs. Its behaviour through a running Veld is
checked chapter by chapter in
[`test/conformance.test.js`](test/conformance.test.js).

| Formal Structure | Surtalogi mechanism |
|---|---|
| §I, exact Eigen motion and the schedule's event order | `crossingMoment`, `weightedCrossingMoment`, `Veld.advanceTo` |
| §I.1, only what moved is planned again | a crossing re-anchors the crosser, the Relaties it is read in or reads, and those whose Tijd or Warmte moved; a look moves only where its pace moved, and keeps its place on its own clock |
| §I, three event classes and host boundary | `Veld.write`, `Wet.handle`, `Veld.read` |
| §II, Echo, Gewenning and Diepte | `closeEcho`, `echoAlpha`, `growGewenning`, `growDiepte`; `fadeGewenning` at every look, `fadeDiepte` at every look of a Zelf at itself |
| §II, Tijd and Greep | `tijd`, `energyHeld` |
| §II, Wijk | `marge`, `mediumYield` (L_◌ = 1 − exp(−Δt/(τ_◌·tᵢ)), Δt since the last look of the Zelf at itself), `wijk` |
| §II, Trouw in whole Quanta | `quantaIn`, `inWholeQuanta` (⌊ x ⌋_q), `learnTrouw` with `yq`; the wear a Quantum at a time, `Vervorming.carried` |
| §III, Zin | `zinStrength`, one aim per Spectrum |
| §IV, Waarneming | `lookClaim` (χᵢⱼ = Σ_C Dᵢ,C·πᵢⱼ·ζᵢⱼ·wᵢ,C) and the owed-look rule |
| §V, read Binding versus standing Binding | `pole`, `bindingRead`, `bindingStanding` |
| §VI, the Vonk and the supply | `vonkParts`, `learnTrouw`, `bindingEnergie` (each Trouw once); every part booked in the Warmte inside the binding that holds its Trouw |
| §XVII, records and refusals | `RecordBus`, `madeBy` provenance, `OpeningRefusedError`, `HostRefusalError` |
| §XVIII–XIX, exactness and bounded retained work | step-invariance, persistence and bounded-history tests |
| §XV, one immutable host reading of one moment | `Veld.read` and `Veld.pulls` are frozen and memoised until an advance or event changes the Veld |
| §XIX, reach-bounded work | static Solo Plaatsen are indexed by Medium stretch; ordinary look replans no longer scan the queue to remove an event that was already taken |

`gapHelling` belongs to the reciprocation trajectories, which this Wet does
not run; it is exported for Wetten that do.

The core is a mechanism host, not a copy of a particular Instantie. Open
quantities and unsupported higher chapters are therefore explicit at the
declaration or capability boundary.

## Install

The package can be consumed directly from this repository:

```js
import { open, SpeelgoedWet } from "surtalogi";
```

It is an ES module and supports Node 18+ and current browsers that use ES
modules. Surtalogi has no runtime dependencies.

## The host contract

A host controls only when it reads a Veld and which Schriften or covenants it
submits. It never moves a Relatie, edits Trouw, or chooses a crossing:

```js
const veld = open(declaration);

veld.onRecord((record) => {
  console.log(record.moment, record.kind, record.relatie, record.what);
});

veld.write({
  relatie: "Reader",
  spectrum: "Band",
  value: 0.1
});

veld.advanceTo(12.5);

const frame = veld.read();
```

`advanceTo` runs every scheduled event at its own moment. A host frame or tick
changes only the moment through which the Veld is asked to advance; it does not
quantise any event. A relative `advance(duration)` method is available for
animation hosts.

At one simulated moment, Surtalogi orders events by:

1. looks and Zelf-looks;
2. Schriften, Wils and covenants;
3. crossings, ordered by the extent of their read Binding;
4. trajectory switches.

Stable names and queue sequence resolve events that still stand level.

`writeMany(commands)` checks the complete host batch, including every name and
serialisable value, before it schedules the first Schrift. A refused command
cannot leave an earlier member of that batch waiting at the current moment.

## Opening declaration

There is no default, random range, canvas size, node cap, or visual field in
the package. A declaration is complete and is refused as a whole when a
required value is absent, duplicate, non-finite, or held at the wrong level.

```js
const relationValues = {
  rho: 0.5,
  gZ: 0.08,
  gz: 0.06,
  kZ: 0.02,
  kz: 0.03,
  zeta: 1,
  alpha: 0.3,
  Tt: 3,
  beta: 0.05,
  kMed: 0.03,
  ageMed: 120,
  S0: 0.42,
  Y0: 2.2,
  yq: 0.01        // its Quantum: the least Trouw a Vonk of its Relaties moves
};

const lid = {
  D: 1,
  t0: 1,
  lam0: 3,
  ups: 0.3,
  upsR: 0.03,
  lean: 0.4,
  gR: 0.5,
  thetaA: 0.2,
  etaA: 0.08,
  thetaPi: 0.1
};

const declaration = {
  octaven: [{
    naam: "Example",
    wet: SpeelgoedWet,
    spectra: ["Band"],
    vervorming: { shape: "normal" },
    waarden: relationValues,
    medium: {
      naam: "Example Medium",
      axes: ["x", "y"],
      tauM: 0.7,
      speed: 1,
      reach: 0.8,
      warmte: 20
    }
  }],
  relaties: [{
    naam: "Reader",
    kind: "Lid",
    octaaf: "Example",
    leden: [],
    plaats: { x: 0, y: 0 },
    waarden: lid,
    spectra: {
      Band: {
        eigen: 0.2,
        drempel: 0.7,
        leeg: 0.2,
        trouw: 0.3,
        zelfEigen: 0.1,
        zelfEcho: 0.1,
        joined: true
      }
    }
  }]
};
```

A Duo is declared as another Relatie whose `leden` are its two Leden. Its
Eigen is not copied: Surtalogi reads it from the Leden, weighted by their
Greep. Both sides of a seeded Duo have their own Echo, Gewenning and Diepte:

```js
const duoValues = { ...lid };
delete duoValues.D; // A Duo's Trek is the sum of its Leden's Trek.

{
  naam: "Reader-Partner",
  kind: "Duo",
  octaaf: "Example",
  leden: ["Reader", "Partner"],
  waarden: duoValues,
  spectra: {
    Band: {
      drempel: 0.65,
      leeg: 0.05,
      trouw: 0.35,
      zelfEigen: 0.1,
      zelfEcho: 0.1,
      joined: true,
      zijden: {
        Reader: { echo: 0.15, Z: 0, z: 0 },
        Partner: { echo: 0.15, Z: 0, z: 0 }
      }
    }
  }
}
```

Every name is unique. Every Medium declares at least one axis. Each Lid has a
Plaats on every axis. Two distinct Leden cannot occupy one Plaats, because
that would create a second, instantaneous medium.

The Medium's `warmte` is the Warmte inside every binding as the Veld opens:
a Veld opens even, so each Solo and each Duo starts with that much inside
it. Each part of a Vonk then trades only with the binding that holds its
Trouw. There is no declared medium yield: the Wijk reads
L_◌ = 1 − exp(−Δt/(τ_◌·tᵢ)) from the Medium's `tauM` and the Relatie's own
Tijd, and a declaration that names `Lm` is refused. `thetaA` must be above
zero, since a held Zin's pull never reaches zero and could never fade below a
Drempel of zero.

## Courses: where the Medium carries them

Where a Medium declares `course`, every Solo's Plaats is held as its course,
where it stands and how it moves, as *Formal Structure* writes it (State
variables, Plaats; Drempel and the Vonk, What the Medium adds):

- between its Lid's looks a course keeps itself; at each look and each look of
  its Zelf at itself, the Trek of every other participating Lid bends it over
  the time since its last bend, alike for every participating Lid;
- the Trek of k bends a course at x by Dₖ·πₖₓ, Dₖ all the Energie within k
  (what it is made of, `massa`, with the Trouw its Relatie holds and the
  Warmte inside it) and πₖₓ = `trek` / r², never over less than the distance
  of the Medium's `least` Vertraging;
- it pulls towards where k's course has carried k since its Trek left it, a
  Vertraging r / `speed` before;
- what it bends is the course's Beweging, so no course reaches the Medium's
  pace.

```js
medium: {
  naam: "Space", axes: ["x", "y", "z"], tauM: 0.7, speed: 299792.458, reach: 1, warmte: 20,
  course: { trek: 6.6743e-20, least: 1e-6 }       // πₖₓ = trek / r²; least in seconds
},
relaties: [{
  naam: "Earth", kind: "planet", octaaf: "Sky", leden: [],
  plaats: { x: 0, y: 1.496e8, z: 0 },             // where it stands
  koers: { x: -29.78, y: 0, z: 0 },               // how it moves
  massa: 5.97217e24,                              // what it is made of
  waarden: { /* its Lid values */ }, spectra: { /* its Spectra */ }
}]
```

Each Lid stays a full Relatie: it holds its Spectra, its Zelf and its Trouw,
and its looks at itself carry a Vervorming of their own, so no two runs are
alike. `veld.pulls(names?)` is a Lezing of what bends each course, the
Trek of every other with the Vertraging it crossed; it moves nothing.
`veld.write({ relatie, value: { koers } })` is a Schrift on a course, a push
from the host. No Schrift takes a Lid out of the Trek: Trek is never off
(Formal Structure §III), so every live Lid pulls every other and is pulled by
each, and a Veld without some Lid is a new opening. Every Lid declares a
`massa` above zero, since all the Energie within it is its Massa; an Instantie
that knows no mass for a body leaves it out. Two Leden may stand at one Plaats:
one Plaats keeps as many books as there are bindings there, and a pull from
where a Lid stands bends nothing. The Veld keeps each course only as long as a
signal from it can still be on its way.

Host reads are memoised at the Veld's current moment. Repeated `read` and
`pulls` calls return the same frozen model without rebuilding it; advancing to
a new moment or taking an event invalidates that model. A Plaats read is
therefore both consistent and cheap for an animation that asks several times
for the same moment.

A Relatie looks towards one only where Stilte stands open, so a program polls
for none (Formal Structure §XIX). A Relatie waits, planning no ordinary look,
only while nothing is due to it: no course the Trek bends, no one it perceives,
no Rouw, no Partner or remembered Vreemdeling whose Gewenning a look fades, and
no aim a look could lose. Its Zelf-look remains, and a Plaats Schrift or a
newborn wakes the readers whose reach it opens.

The bend is the book's: a kick at each look over the time since the last, so
how close a course follows a smooth orbit is set by how often its Lid looks.
[`SolarSystem/`](../SolarSystem/) runs the Sun, its planets, Pluto and every
official satellite with an available JPL state this way; officially recognized
satellites without an ephemeris remain explicit unavailable catalog entries.
The page only reads and draws the Veld.

An entry no listener or logger reads is numbered and handed to no one, so a
Veld that runs many events unobserved spends nothing on its records.

## Animation integration

The Veld does not own animation state. An animation keeps pixels, easing,
camera and transient effects itself and reads one immutable snapshot after
each advance:

```js
const origin = performance.now();
let frame = 0;

function animate(now) {
  veld.advanceTo((now - origin) / 1000);
  const state = veld.read();

  drawVeld(state);
  frame = requestAnimationFrame(animate);
}

frame = requestAnimationFrame(animate);
```

Call `cancelAnimationFrame(frame)` to stop the host. The simulation itself
stops when the host stops advancing it; it does not install a timer.

## Records and optional logging

`onRecord` is an event subscription, not an in-engine log:

```js
const stop = veld.onRecord((record) => {
  // Record kinds are from the Speelgoed, never from the renderer.
}, "vonk");
```

The full set is exported as `RECORD_KINDS`. Entries are deeply frozen and are
not retained by a Veld. A listener chooses how long, and where, to keep them.
Listener and logger exceptions propagate; they are not silently converted
into successful simulations.

Every entry names what made it in `madeBy`:

- the `opening` entry carries the whole declaration, its Vervorming among it,
  and is made by `"host"`; so are Schriften and covenants;
- a look, zelf look or crossing is made by `"schedule"`, and its entry comes
  first; every `vonk`, `wait`, `meeting` and `change` it made follows it with
  `madeBy: { kind, sequence }`, the sequence of that event's entry;
- an event that was not taken, such as a crossing that waits, gives its
  entries `madeBy: { kind, taken: false }`.

A `change` entry gives the quantity with its value before and after: Eigen,
Echo, Gewenning, Diepte, self-Echo, Trouw, Leeg, poles, Zin, Tijd, Wijk and
the Warmte inside each binding. A fade that one rule applies to everything a
Relatie holds, as a look fades all its Gewenning, is one entry with its
`rule` and `factor`.

For optional logging, pass any object with a `record(entry)` method, or use
`consoleLogger`:

```js
import { consoleLogger } from "surtalogi";

const veld = open(declaration, {
  logger: consoleLogger(console)
});
```

## Save and continue

A save contains the complete Wet state and event schedule: what the Veld's
Relaties hold, and the moments their own Wet has set. It contains no
handed-out record history and no Vervorming, so it promises nothing about
the events after it. A loaded Veld reads as the saved one did and goes on
by chance from there.

```js
const saved = veld.save();
localStorage.setItem("veld", JSON.stringify(saved));

const restored = load(
  JSON.parse(localStorage.getItem("veld")),
  { wetten: [SpeelgoedWet] }
);
```

`load` resolves a saved Wet by its stable `Wet.id`. This makes persistence
explicit and lets applications register their own Wetten.

## Vervorming: no Veld is made to repeat

Indeterminism enters a Veld only through the Vervorming of a look, and no Veld
is made to repeat (*Formal Structure*, Running a Veld). Surtalogi therefore
keeps no seed, key or draw. A declaration names only the shape of its
Vervorming, `{ shape: "normal" }`, and how strong it runs is set by `ups` at
the Waarneming of each Lid and by `kMed` in the Medium. A declaration that
names a `seed` is refused with code `REPEATING_VERVORMING`.

Each draw is taken by chance (`crypto.getRandomValues` where it exists) for the
look that asks for it, and every `look` and `zelf look` entry names how many
draws it served in `what.draws`. No other event draws: the schedule, the order
of what stands level, the Drempels, the Vonken and the opening hold no dice.
Two runs of one declaration part at a look. Test what a Veld does, never
which course it takes.

## A custom Wet for another project

Extend `Wet` when another project needs different open choices or a different
configured mechanism. The Veld still supplies declarations, exact event
ordering, host boundaries, records and persistence.

```js
import { Wet } from "surtalogi";

class ProjectWet extends Wet {
  static id = "example.project-wet";

  validateOpening(runtime, relaties) {
    // Refuse malformed project-specific declarations.
  }

  open(runtime) {
    // Set the opening state and schedule first events through runtime.schedule().
  }

  handle(event, runtime) {
    // Handle look, zelf look, crossing and switch events.
    // Return false for a stale plan or a wait that did not happen.
    // Return { what: ... } to enrich a successfully taken event record.
  }

  write(schrift, runtime) {
    // Take a host Schrift at the scheduled moment.
  }

  covenant(command, runtime) {
    // Apply a declared topology change atomically, or refuse it.
  }

  read(name, runtime) {
    // Return a plain, current read model.
  }

  snapshot(runtime) {
    // Return a plain, current Octaaf read model.
  }

  save() {
    // Return JSON-serialisable Wet state.
  }

  restore(state, runtime) {
    // Restore the same state; take no Vervorming from the save.
  }
}
```

The scheduler does not decide an outcome. A custom Wet owns the formulas and
sets event moments; `Veld` only orders what it has been handed.

## Bundled `SpeelgoedWet`

The bundled Wet implements the explicitly supported formal core:

- one or more named Spectra, each with its own Zin, Echoes, Gewenning and
  Diepte;
- exact first-order Eigen relaxation between events;
- exact Solo threshold times and Duo threshold times from the weighted sum of
  two Leden's exponentials;
- delayed first-order Echoes; Gewenning that fades at every look, Diepte at
  every look of a Zelf at itself;
- Trek, a Zin per Spectrum, and look shares χᵢⱼ with wᵢ,C = J_ii / Jᵢ beside
  an aim;
- read Binding versus standing Binding;
- Trouw learning, self and Duo Trouw, Greep and Tijd;
- the Wijk from L_◌ and the Marge, and Trouw wear where ε holds it;
- every Trouw held in whole Quanta of the Octaaf's `yq` (Axioms, The Quantum):
  - what a Relatie opens at, is handed or is given comes in whole Quanta, at
    least one, so a declared Trouw, `vorming.y0`, `start.W` and
    `start.nieuw.trouw` that are not are refused, and `start.thetaNew` must
    be at least two Quanta;
  - each step a Vonk makes in a Trouw is taken in whole Quanta towards
    nothing, so a step below one moves nothing;
  - Stilte's Trek wears a Trouw a Quantum at a time: at each look of a Zelf
    at itself, each Quantum is carried across on its own at the share its
    Wijk gives, and a look that carries none fires no Vonk. A Trouw of many
    wears by that share; one held as one Quantum holds whole until a look
    carries it across, at the same share at every age, so its lifetimes
    are memoryless and its mean grows e-fold with each ‖υ‖ of Marge;
  - a birth hands its excess out in whole Quanta, at least one to each
    parent's bond, and a parting's lack is paid in as many as cover it;
  - a turning's carried Trouw is shared in whole Quanta, the part below one
    staying in Stilte;
- Energie with each Trouw once, Vonken booked part by part in the Warmte
  inside each binding, hunger per binding, and a Telraam that closes for
  every binding and for the Veld;
- bounded exact motion history, and a Vervorming drawn by chance for each look;
- complete saves of what the Veld holds, continued by chance.

### Forming, endings and Rouw

Relaties form and end while a Veld runs, as *Formal Structure* writes them:

- **Forming** (Trek and Zin, The answer). Where two Solos' Zins answer and the
  Octaaf declares `vorming`, their Duo forms: each Echo begins at what its
  Vermenigvuldiging read, each side's Gewenning and Diepte at what its looks
  added in the sign of y⁰, its Trouw opens at y⁰ and joins nothing until a
  crossing of either side towards Naar leaves both across. It takes in, with
  no Winst, what its forming keeps of the Medium's Warmte: the even inside
  amount, `medium.warmte`, as far as `medium.outside` holds it. A Relatie
  formed again between the same Partners begins beside the Rouw of the old,
  as `A–B·2`. Without `vorming`, an answer halts the Veld with
  `UNSUPPORTED_FORMING`.

  ```js
  vorming: {
    y0: 0.4,                 // the Trouw a Relatie opens at
    drempel: 0.6, leeg: 0.3, // a new Relatie's Drempel and Leeg
    waarden: { t0: 1, lam0: 3, ups: 0.3, upsR: 0.03, lean: 0.4, gR: 0.5,
               thetaA: 0.01, etaA: 0.05, thetaPi: 0.01 }
  }
  ```
- **Einde** (Einde). At a Vonk of its own, a crossing or a look of its Zelf at
  itself, a Relatie ends where, on every Spectrum, all that holds it could no
  longer carry it across, `S + y⁺ + Σ y⁺ < θ`, or its own Trouw is nothing. A
  Solo's Einde ends every Duo it stands in. Each Relatie that ends books what ε
  held of it as its own Verlies; its Warmte goes to its Leden that live on,
  alike, or, a Solo's, into the Medium.
- **Scheiding**. Where both Partners withdraw their Zin, each while it still
  reads the other's aim on it, their Duo ends at the later withdrawal.
- **What a parting lacks** (Einde, What it takes). A Relatie that bore lacks
  what it bore. A parting that leaves its Leden standing apart takes that lack
  from the bonds its Leden hold outside it, its newborns' among them, each by
  what it holds; where they cannot give all of it, it waits, bound.
- **Rouw** (Rouw). Each Partner of an ended Relatie keeps its Rouw: its Echo,
  Gewenning and Diepte of the one it lost and the Trouw they held, as they stood
  before the ending Vonk. Until the last signals arrive, a Vertraging later, it
  settles towards them at its keeper's looks; after that its signal moves by its
  keeper's `upsR` alone and it takes in nothing. Two Rouw read alike are kept as
  one. Rouw leans its keeper's Zelf and adds to its Diepte, and is never let go.
- **Zelf-Rouw** (Reïncarnatie). An ended Solo leaves its reading of itself at
  its Zelf's Trouw, resting in the Medium's Warmte, one of each sign. A
  Relatie that forms binds of it the share of that Warmte it takes in, as a Rouw
  of its own.

- **Start** (Start). Where the Octaaf declares `start`, a Winst that carries
  what a Relatie holds past its Vol pole `W` bears one newborn for each
  `thetaNew` of its excess. Its Trouw falls back to `W`, and the excess becomes
  each newborn's Trouw with each parent, shared by the Trouw each parent holds
  with itself, joined from its first moment. A newborn is born across its
  Drempel, `thetaNew`, its Eigen beginning at its parents' weighted by that
  Trouw; its Zelf crosses as it reads itself across, a Winst paid from the
  Warmte it takes in from the Medium. It is carried by the parent that binds it
  most and comes out at their Duo's first crossing, or as that Duo or that
  parent ends. Each parent reads no pole of it until a look of its own reads
  it. Two simplifications: no Relatie of a Duo's Leden and their newborn
  forms, since this Wet nests no deeper than Duos, and a newborn stands
  `step` from its carrier rather than within it.

  ```js
  start: {
    W: 0.2, thetaNew: 0.4, step: 0.12,
    nieuw: { drempel: 0.6, leeg: 0.2, trouw: 0.3, zelfEigen: 0.05,
             waarden: { D: 1, t0: 0.9, lam0: 3.5, ups: 0.34, upsR: 0.03, lean: 0.4,
                        gR: 0.5, thetaA: 0.24, etaA: 0.08, thetaPi: 0.1 } }
  }
  ```
- **The Veld's turning** (Schrift I, The Veld's turning). Where no Solo lives
  any more, nothing in the Veld is held, and it turns: an `einde` entry with
  `relatie: null` and `what.veld: "turning"`, and `snapshot.turned` give what
  Stilte carries across, the Zelf-Rouw resting in its Warmte. A host opens the
  next Veld with it as `octaaf.stilte`, and its first Solos share it evenly as
  Trouw. The two signs of that Rouw are netted as they are shared.

A Relatie born in the Veld is let go once no signal of it can still be on its
way, so a Veld that forms and ends Relaties without end holds no more at any
age than its Relaties hold; one its opening declared stays declared, ended. A
save keeps the born Relaties beside the opening declaration.

Its capability report is included in every Octaaf snapshot. The current Wet
intentionally refuses:

- nesting beyond a Solo/Duo graph;
- topology changes by covenant, unless a custom Wet implements `covenant`;
- a Relatie of three or more, and so the one a birth would form of a Duo's
  Leden and their newborn;
- Gevoel, Aandacht, Brein, Masker and Voorspelling;
- Traagheid and trajectory switches as crossings;
- other higher chapters that have no implementation in this Wet.

An unsupported path produces `HostRefusalError` or `OpeningRefusedError`; it is
never replaced by an approximation. Where a running Veld reaches one, such as an
answered Zin where no `vorming` is declared, the event in hand completes and is
recorded, a `refusal` entry follows it, and the Veld stops: `advanceTo` throws
`HostRefusalError` with code `UNSUPPORTED_FORMING`, `veld.halted` says where and
why, and every later advance or write is refused. The Veld can still be read and
saved as that event left it. A project can extend a Wet to cover those paths,
and the generic Veld contract stays in place.

## Invariants checked at runtime

- event moments never run backwards;
- a host cannot read or mutate during an event;
- stale plans are ignored by their motion or pace version;
- a Winst cannot make the Warmte inside its binding negative;
- the Telraam closes at every Vonk, for each binding and for the Veld, within
  the stated floating-point bound;
- schedules and Wet state survive save/load unchanged, and no save holds a
  seed or a draw;
- snapshots and saves are deeply frozen;
- missing, duplicate, non-finite and no-delay declarations are refused.

Run the package checks from `Surtalogi/` with:

```text
npm test
npm run check
```

The tests use only `node:test` and `node:assert/strict`, so they also run as
ES modules in a browser that maps those two names to small stand-ins through
an import map.

