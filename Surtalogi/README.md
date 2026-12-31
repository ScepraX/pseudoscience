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
   bundled implementation of the relational mechanism: Solos, Relaties of any
   count of Leden, nested to any depth by one rule, and holders that feel what
   they gain and lose, each by its own Gevoel. Another project can supply its
   own `Wet` subclass without changing the Veld core.

The bundled Wet is not named for, or coupled to, any one page. A project
provides every exposed open value in its declaration. Choices fixed by this Wet
itself, such as its normal Vervorming, exponential Waarneming fall-off and
scalar Euclidean Medium, are listed under Specification status below.

Two pages run on it. [`Veld/`](../Veld/) is the Veld in Motion: Solos and
Relaties whose Zins reach for each other, Relaties that form between them at
every level, bear newborns at a Start, and are held or part, Rouw, and the
Veld's turning, in a Medium whose Warmte the viewer gives as its sun, and, at
the press of a button, a Gevoel in each (`Veld/veld-surtalogi.js` declares it
and reads it).
[`SolarSystem/`](../SolarSystem/) runs Solos on courses, which its page bends
by gravity. Serve the repository and open any of them.

## Formal traceability

The reusable formulas live in [`src/formulas.js`](src/formulas.js) and are
tested by identity in [`test/formulas.test.js`](test/formulas.test.js).
`SpeelgoedWet` computes through these same functions, so an identity test
checks the formula the Wet runs. Its behaviour through a running Veld is
checked chapter by chapter in
[`test/conformance.test.js`](test/conformance.test.js), that of Relaties
within Relaties in [`test/nesting.test.js`](test/nesting.test.js), of the
trajectories in [`test/trajectories.test.js`](test/trajectories.test.js) and of
Gevoel in [`test/gevoel.test.js`](test/gevoel.test.js). It follows
the *Formal Structure* as it stood on 31 December 2026, including the rule
that the first motion kept stands for all before it, while of one that began
since the Veld opened nothing is read before its first signal arrives.

| Formal Structure | Surtalogi mechanism |
|---|---|
| §I, exact Eigen motion and the schedule's event order | `crossingMoment`, `weightedCrossingMoment`, `Veld.advanceTo` |
| §I.1, only what moved is planned again | a crossing re-anchors the crosser, the Relaties it is read in or reads, and those whose Tijd or Warmte moved; a look moves only where the pace of its reader's Tijd moved, keeping its place on its own clock, or where Stilte opens at another moment; one planned on an older motion is stale, and passed over |
| §I, three event classes and host boundary | `Veld.write`, `Wet.handle`, `Veld.read` |
| §II, A Relatie of Leden read as one | its Eigen is its Leden's read together, each by its Greep, through every level down to its Solos, each on its own course: `valueOf`, `sideOf`. It moves only as they move, and is read again once after every event, the innermost first; its crossing is solved on that weighted sum of exponentials, `weightedCrossingMoment` and `passingOf`, which rule out whole every stretch that holds none |
| §II, As a reader across a Medium reads it | each way between a Solo that reads and one that is read weighs by what each holds in its own whole and by the Medium's fall along that way; Eigen, Diepte and Vervorming are read by those same weights, and what reaches of a whole is all that reaches of each. A whole that looks reads so by each of its Leden that reads, answered or not |
| §II.1, Standing apart | each Solo is read at its own Vertraging; what a whole weighs in a larger one counts for all its Leden at once, by the newest that has arrived from any of them |
| §II, As one of its own Leden reads it | a Lid reads the rest of its whole, itself left out |
| §II, Within a holder | what passes between a holder's body and its Gevoel passes by the steps of that holder's own Tijd, as that Tijd ran and runs: δᵢⱼ = δ⁰ / t_K; its inside is their Medium, whose Warmte they trade with. How much of one reaches the other, and how strongly that way shakes a look, is given by those steps too, whatever the Medium outside |
| §II, Echo, Gewenning and Diepte | `echoStep`, with the retained Echo rate and its Lid's `I0`; `growGewenning`, `growDiepte`; `fadeGewenning` at every look, `fadeDiepte` at every look of a Zelf at itself, the more slowly the greater its Greep |
| §II, Tijd and Greep | `tijd`, `energyHeld` |
| §II, Wijk | `marge`, `mediumYield` (L_◌ = 1 − exp(−Δt/(τ_◌·tᵢ)), Δt since the last look of the Zelf at itself), `wijk` |
| §II, Trouw in whole Quanta | `quantaIn`, `inWholeQuanta` (⌊ x ⌋_q), `learnTrouw` with `yq`; the wear a Quantum at a time, `Vervorming.carried` |
| §III, Zin | `zinStrength`, one aim per Spectrum; a Relatie of Leden reaches one by the share of its Leden that answer that one |
| §III, How a Relatie of Leden forms | where two Zins answer each other, the Duo of those two forms; to each of them that is a Relatie of Leden the other is a newcomer, and the Relatie of all those Leden and that newcomer forms beside |
| §IV, Waarneming | `lookClaim` (χᵢⱼ = Σ_C Dᵢ,C·πᵢⱼ·ζᵢⱼ·wᵢ,C) and the owed-look rule, over those towards whom Stilte stands open |
| §IV, What is new of one | `passingOf` and `sideOf`: when something new reaches a reader is solved from the motions and the Plaatsen as they are written, a Vertraging late |
| §V, read Binding versus standing Binding | `pole`, `bindingRead`, `bindingStanding` |
| §VI, At a Drempel | `crossingMoment`, `weightedCrossingMoment`, `sideOf`: what turns back at a Drempel, or comes to rest on it, stands on the side it came from, and what has no side yet stands short of it |
| §VI, the Vonk and the supply | `vonkParts`, `learnTrouw`, `bindingEnergie` (each Trouw once); every part booked in the Warmte inside the Relatie that holds its Trouw |
| §VI, Kleur | how many Drempels a reading stands past on each Spectrum, the reader's own and its Leden's at every level |
| §VI, What the Medium adds | what shakes a look comes together by its squares: the Medium's share along each way, by the temperature where that way is read, and the Waarneming's of the one that looks, once. In a whole that looks each of its Leden brings its own, weighed as it counts in the reading |
| §VII, reciprocation trajectories | `gapHelling` and `trajectorySwitch`: a Relatie stands on two Drempels of its own, θ_λ on its Helling and parity on its gap, and its two poles there are its trajectory. The looks of one moment step a gap once; a gap that starts at parity reads no Helling; each of the six named switches is a `switch` event that books its Vonk for each Drempel it crosses, and one its Warmte cannot pay waits |
| §VIII, Gevoel and Aandacht | who feels a part, whose doing it was and by which Kleur it is known, felt = π·ν(π) beyond what the Gevoel is used to of that cause, a Vertraging through its holder late; `vonkParts` of the crossing the Wijk will bring, for Angst and Liefde |
| §XIII, Rouw and Reïncarnatie | Rouw keeps Echo, rate and signal apart; an ended Solo's Zelf-Rouw retains its ending Eigen `x_R` separately from its self-Echo `E_R` and binds by the Warmte share |
| §XVII, records and refusals | `RecordBus`, `madeBy` provenance, `OpeningRefusedError`, `HostRefusalError` |
| §XVIII–XIX, exactness and bounded retained work | step-invariance, persistence and bounded-history tests |
| §XV, one immutable host reading of one moment | `Veld.read` is frozen and memoised until an advance or event changes the Veld |
| §XIX, What a reading of a whole costs | a reading takes a Vertraging between each Solo it reads by and each Solo it reads; what many readings ask of one moment is read once |
| §XIX, reach-bounded work | static Solo Plaatsen are indexed by Medium stretch, a look waits where nothing new is on its way, and what a whole can bring to a reader is bounded before it is walked |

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

`writeMany(commands)` takes several Schriften in one writing, each at its own
`at` or now. It checks the complete batch, every name, moment and serialisable
value, before it schedules the first, so a refused command cannot leave an
earlier member of that batch waiting.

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
  I0: 0.32,
  ups: 0.3,
  upsR: 0.03,
  lean: 0.4,
  gR: 0.5,
  thetaA: 0.2,
  etaA: 0.08,
  thetaPi: 0.1,
  thetaLambda: 0.12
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

A Relatie of Leden is declared as another Relatie whose `leden` name them: two
for a Duo, any count for a larger one, each a Solo or a Relatie of Leden
itself. Its Eigen is not copied: Surtalogi reads it from its Leden, weighted by
their Greep. Each Lid of a seeded one has its own side of it in `zijden`, its
Echo, Gewenning and Diepte: in a Duo of its Partner, in a larger Relatie of the
whole. An opening may seed a side's `rate` and a Zelf's `zelfEchoRate`; when
omitted, each starts at rest. A Lid that is a Relatie of Leden keeps the last two
in its own Leden, so its side declares them at 0:

```js
const duoValues = { ...lid };
delete duoValues.D; // Its Trek is the sum of its Leden's Trek.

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

A Relatie of those two and a third would name `leden: ["Reader", "Partner",
"Third"]`, and a Duo of the first Duo and that third `leden:
["Reader-Partner", "Third"]`. Both can stand beside each other. The Leden of one
Relatie share no Solo (`OVERLAPPING_LEDEN`), and no two Relaties have the same
Leden (`DUPLICATE_RELATIE`).

Every name is unique. Every Medium declares at least one axis. Each Lid has a
Plaats on every axis. Distinct Leden may occupy one Plaats and keep separate
books. Two Solos are refused there only when every other declared value is
alike: one name would otherwise identify the same state twice.

The Medium's `warmte` is the Warmte inside every Relatie as the Veld opens:
a Veld opens even, so each Relatie, Solo or not, starts with that much inside
it. Each part of a Vonk then trades only with the Relatie that holds its
Trouw. There is no declared medium yield: the Wijk reads
L_◌ = 1 − exp(−Δt/(τ_◌·tᵢ)) from the Medium's `tauM` and the Relatie's own
Tijd, and a declaration that names `Lm` is refused. `thetaA` must be above
zero, since a held Zin's pull never reaches zero and could never fade below a
Drempel of zero.

## Gevoel: a holder that feels

A Relatie that feels is declared as the Duo of its body, a Solo, and its
Gevoel. Outsiders meet that holder as one, where its body stands; its body and
its Gevoel relate within it alone, and no name but the holder's is used from
outside. An opening that gives a holder a second Gevoel is refused with
`SECOND_GEVOEL`, one whose Gevoel no holder holds with `UNHELD_GEVOEL`, and one
that names from outside what stands within a holder with `WITHIN_HOLDER`:

```js
{ naam: "Ada·body", kind: "Solo", octaaf: "Example", leden: [],
  plaats: { x: 0, y: 0 }, waarden: lid, spectra: { /* as every Solo's */ } },
{ naam: "Ada·Gevoel", kind: "Gevoel", octaaf: "Example", leden: [],
  waarden: lid, spectra: { /* as every Solo's; it stands where the body stands */ } },
{ naam: "Ada", kind: "Duo", octaaf: "Example", leden: ["Ada·body", "Ada·Gevoel"],
  waarden: {
    ...duoValues,
    delta0: 0.5,   // the Vertraging between the two, in steps of Ada's own Tijd
    pi0: 0.6,      // how much of the one reaches the other
    g: 0.25        // the share of Warmte each trades with Ada's inside at a crossing
  },
  spectra: { /* as every Duo's */ } }
```

Its Gevoel registers, a Vertraging through its holder later, every part of its
holder's own Vonken; of a Partner's crossing or ending, once its holder has read
it, the part in what the two hold together; and what every whole its holder
stands across in crosses, wears, switches and ends. It registers each part once,
moves nothing by it but its own Eigen, and grows used to it, cause by cause, on
each Spectrum and each way a part goes. A cause it knows by the Kleur its holder
reads it in, so a stranger read alike is no stranger to it. At each look of its
holder's Zelf it registers ahead what its Wijk will bring.

The `look` entry of a Gevoel lists what that look registered:

```js
veld.onRecord((record) => {
  for (const { felt, cause, binding, energie, ahead, silent } of record.what.felt ?? []) {
    // felt > 0: a Realisatie, or ahead of its crossing a Liefde.
    // felt < 0: a Schok, or ahead of it an Angst; silent, a watcher's aim let go.
    // energie: that part as the Vonk booked it, in the Relatie `binding`,
    // laid to `cause`. Ahead or silent, it booked nothing.
  }
}, "look");
```

Its `what.at` is `null` where that look read no one beside. A holder's own
`crossing` and `vonk` entries name the `cause` that carried it across.

| Read | Of | What it is |
|---|---|---|
| `body`, `gevoel` | a holder | the names of its two Leden |
| `onItsWay` | a holder | each part on its way to its Gevoel, with the moment `at` which it arrives |
| `spectra[C].eigen` | a Gevoel | where its mood stands: a Realisatie lifts it, a Schok lowers it, and Stilte's Trek draws it back |
| `knows`, `lost` | a Gevoel | each cause it knows, by its last reading and its way, with what it is used to of it; and its Rouw of those that ended |
| `within` | a body, a Gevoel | the holder it stands in |
| `held` | every Relatie of Leden | whom it holds most, one Lid or those it holds in a bond read as one; several where the reading can fall to each |
| `aandacht[C]` | every Relatie, where the Octaaf declares it | `{ attention, gain }`: the Trek of the aims at it, as it last read them, and g |

Where an Octaaf declares `aandacht: { theta, gain }`, what is registered of one
grows by g = 1 + gain · (𝒜 − theta) while the Aandacht on it stands past theta.
Where its `start.nieuw` names a `body` and a `gevoel`, each as `nieuw` itself is
written, every newborn is born a holder: `nieuw` is then the holder's own, with
`delta0`, `pi0` and `g` and without a `D`.

Six values decide whether such a Veld lives, and how:

- **Where the two rest.** A holder's Eigen is its Leden's read together, so a
  Partner that crosses carries it only as far as its Gevoel feels that. Where
  body and Gevoel rest far past its Drempel or far short of it, no feeling
  carries it across, and the Veld stands still.
- **What a body does alone.** A Gevoel can end before its body does, and that
  body then goes on as a Solo. One that could hold itself comes to rest at Van
  with its Leeg short of its Drempel, and crosses again only where its Zelf
  misreads itself that far, while what it lost leans that reading. Where its Leeg
  lies too far short for its Vervorming, or its Rouw leans it too far down, it
  rests there for hours, and a Veld of which it is the last rests with it. So a
  body stands as near its own Drempel as a Solo does, and misreads as one.
- **How deep a body holds itself.** Its holder ends with it. One that holds as
  deep as a newborn Solo keeps its Veld alive as Solos do, but its holder crosses
  and feels a quarter as often, and one in four goes on without its Gevoel. One
  that holds itself by little lets what is felt carry its holder, and its Veld
  dies out sooner.
- **How far a Gevoel stands past its own Drempel.** The nearer it stands, the
  more of its Trouw each look at itself wears away. One that stands close past it
  is worn through within seconds, and its holder ends with it.
- **Their `thetaA`.** Each holds an aim at the other only while its pull passes
  it. Where both let go, the holder parts as every Duo does.
- **The gain of Aandacht.** A whole watches with the Trek of all its Leden, so in
  a Veld of large wholes a small gain is felt much.

[`Veld/`](../Veld/) opens such a Veld where its Gevoel button is on, from the
values it calls `FELT`, and
[`test-support/holders.js`](test-support/holders.js) opens one from the same
values for the tests. What a holder holds of itself lifts its two Leden to about
its Drempel: there a Realisatie carries it across, and a Schok back. In four runs
of the page's field, 18.5 hours of the Veld together, and in 4,440 small ones run
to their end, none locked, and the longest stretch in which nothing crossed,
formed or ended was 300 seconds. Up to 73 holders stood at once.

Half of these fields die out within 16 minutes. That is not the feelings' doing:
of 64 fields with them half had died after 977 seconds, and of 63 with every
feeling set to nothing after 822, a difference within chance (log-rank,
p = 0.11). It is the body's, by which nine of ten holders end (471 of 527
counted). Where it holds itself by 0.25, as here, 51 fields died in 18.5 hours;
by 0.5, 12 in 9.0; and by 0.95, as a newborn Solo does, none in 2.7. The same
bodies opened as Solos, with no Gevoel, had half their fields dead after 108
seconds.

Run for four minutes at 60 frames a second and read at each, a frame took 1 to
2 ms, and under 12 in 99 of 100.

## When a look comes

A Relatie looks only where Stilte stands open, at one from whom something new
has reached it since it last read it (*Formal Structure* §IV, What is new of
one). That is, on any Spectrum and a Vertraging late:

- that one's Eigen passed the reader's own Drempel, or its own pole turned;
- its aim turned to the reader, or from it;
- it came within the reader's reach, left it, or ended;

and, on the reader's own side, where its pull at that one passed θ_A: as what it
is used to of that one grew or faded, or as either of the two came to stand
nearer or further. Its own move a reader notices at once; another's, a
Vertraging later, and until it looks it holds that one as far off as it last
read it.

Each of these moments is solved from the motions as they are written, so
nothing polls: one that stands as it was last read draws no look, however fast
its reader's Tijd. The one looked at reads the one looking by the same steps,
where something new of it has reached it. It takes no look by that, so none of
its Gewenning fades and its Zin reads nothing again. So a quiet Veld runs
little but the looks each Zelf takes at itself.

A Relatie of Leden looks and is looked at as one. It reads by each of its Solos
that reads, answered or not, by what that Solo weighs in the whole and by how
much arrives at it, each across its own Vertraging. So its reading leaps nowhere
as one of them goes, and many together are shaken less than one alone. Its look
closes their own Echoes of that one as well.
From outside it is met as one, and none of its Leden is met beside it, save by
a reader that holds a Relatie with that Lid, or belongs with it to a Relatie of
them both.

## Courses: where the Medium carries them

Where a Medium declares `course: true`, every Solo's Plaats is held as its
course, where it stands and how it moves, and keeps that course until a Schrift
writes another (*Formal Structure* §II, Distance):

```js
medium: {
  naam: "Space", axes: ["x", "y", "z"], tauM: 0.7, speed: 299792.458, reach: 1, warmte: 20,
  course: true
},
relaties: [{
  naam: "Earth", kind: "planet", octaaf: "Sky", leden: [],
  plaats: { x: 0, y: 1.496e8, z: 0 },             // where it stands
  koers: { x: -29.78, y: 0, z: 0 },               // how it moves
  massa: 5.97217e24,                              // what it is made of
  waarden: { /* its Lid values */ }, spectra: { /* its Spectra */ }
}]

veld.write({ relatie: "Earth", at: 3600, value: { koers: { x: -29.78, y: -0.02, z: 0 } } });
```

- This Wet bends no course. A Lid's Trek runs its Zin and its looks, and "a
  host that runs physics writes that reading into the courses it gives"
  (*Mensen en Parasieten* §XI.5).
- A koers stays strictly below the Medium's one speed. The Formal Structure
  bounds it by the Veld, not by that signal speed; this is the documented
  course simplification.
- `read(name).massa` is all the Energie within a Lid: what it is made of, the
  Trouw its Relatie holds and the Warmte inside it. Every Lid declares a
  `massa` above zero, so an Instantie that knows no mass for a body leaves it
  out.
- Two whose courses carry them within reach or apart again, or past where the
  pull of one at the other passes its θ_A, hear of it a Vertraging later. A
  `plaats` in a Schrift sets a Lid down elsewhere.
- Two Leden may stand at one Plaats: one Plaats keeps as many books as there
  are Relaties there.

[`SolarSystem/`](../SolarSystem/) runs the Sun, its planets, Pluto and every
official satellite with an available JPL state this way; officially recognized
satellites without an ephemeris remain explicit unavailable catalog entries.
Its `gravity.js` holds the physics, G·m/r² read a Vertraging late, and the page
writes each bend as a Schrift.

## Reading and running cheaply

Host reads are memoised at the Veld's current moment. Repeated `read` calls
return the same frozen model without rebuilding it; advancing to a new moment
or taking an event invalidates that model. A Plaats read is therefore both
consistent and cheap for an animation that asks several times for the same
moment. Of each Relatie it gives its `leden`, the Relaties it is a Lid of as
`lidVan`, and every Solo within it, through every level, as `solos`. On each
Spectrum it gives what its Eigen waits on at its Drempel as `wait` and what its
Zelf waits on at its own as `zelfWait`: `"hunger"` for Warmte, `"balans"` where
its Binding would not hold it past there, and `null` where it does not wait.
`hungers` tells whether anything of it there waits for Warmte.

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
Echo and Echo rate, Gewenning, Diepte, self-Echo and self-Echo rate, Trouw, Leeg,
poles, Zin, Tijd, Wijk and the Warmte inside each Relatie. A fade that one rule
applies to everything a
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
explicit and lets applications register their own Wetten. Saves currently use
`surtalogi.veld` version 4. Older ones are refused rather than guessed: versions
1 and 2 lack `thetaLambda`, retained Echo rates and the separate Zelf-Rouw
signal of trajectories, Traagheid and Reïncarnatie, which are an Instantie's open
quantities; version 3 does not say who is met as one, and kept what a Relatie of
Leden reads by its own Drempel alone.

## Vervorming: no Veld is made to repeat

Indeterminism enters a Veld only through the Vervorming of a look, and no Veld
is made to repeat (*Formal Structure*, Running a Veld). Surtalogi therefore
keeps no seed, key or Vervorming. A declaration names only the shape of its
Vervorming, `{ shape: "normal" }`, and how strong it runs is set by `ups` at
the Waarneming of each Lid and by `kMed` in the Medium. A declaration that
names a `seed` is refused with code `REPEATING_VERVORMING`.

Each Vervorming is given by chance (`crypto.getRandomValues` where it exists)
to the look that asks for it, and every `look` and `zelf look` entry names how
many it took in `what.draws`. No other event takes one: the schedule, the order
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
- exact threshold times at every level: a Solo's from its own exponential, a
  Relatie of Leden's from the weighted sum of its Solos', however many they are
  and however deep they nest;
- looks that come only where Stilte stands open, their shares χᵢⱼ carried from
  look to look, with wᵢ,C = J_ii / Jᵢ beside an aim; Trek, and a Zin per
  Spectrum;
- delayed Echoes, coloured by how the two Diepten differ, with Traagheid's
  exact second-order filter and retained rate (`I0 = 0` is the first-order
  limit, `I0 > 1/4` carries past and settles); Gewenning fades at every look,
  Diepte at every look of a Zelf at itself, the more slowly the greater its
  Greep;
- reciprocation trajectories on each Spectrum: a gap sampled at its looks and
  its Helling over the stretch since its last step, with Zweven, Leven and Dood
  entered through the six named switches, each a recorded Vonk;
- Gevoel, and with it Aandacht, Held, and Angst and Liefde by the Wijk (Gevoel: a
  holder that feels, above);
- what a form keeps of Vreemdelingen, one reading for each Kleur its Drempels
  read them in, its own and its Leden's;
- read Binding versus standing Binding, and a crossing only where that Binding
  stands past the Drempel before its Vonk and with it taken; where it does not,
  the Eigen waits there until an event moves that Binding;
- Trouw learning, Greep and Tijd: every positive Trouw gives Greep, whatever its
  pole; a Relatie passes the pace of its Tijd on to its Leden; a Duo's one Trouw
  quickens its two Leden, while read as one the Duo is quickened by what it
  holds outside it alone, and a larger Relatie by its own Trouw as well;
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
  inside each Relatie, hunger per Relatie, and a Telraam that closes for
  every Relatie and for the Veld;
- bounded exact motion history, with the oldest motion kept standing at its
  opening value for every moment before it, save of one that began since the
  Veld opened, of which nothing is read before its first signal arrives; and a
  Vervorming given by chance to each look;
- complete saves of what the Veld holds, continued by chance.

### Forming, endings and Rouw

Relaties form and end while a Veld runs, as *Formal Structure* writes them:

- **Forming** (Trek and Zin, The answer; How a Relatie of Leden forms). Where
  the Zins of two Relaties answer, Solos or not, and the Octaaf declares
  `vorming`, their Duo forms: each Echo begins at what its Vermenigvuldiging
  read, each side's Gewenning and Diepte at what that reading added in the sign
  of y⁰, its Trouw opens at y⁰ and joins nothing until a crossing of either side
  towards Naar leaves both across. Where one of the two is a Relatie of Leden,
  the other is a newcomer to it: the Relatie of all those Leden and that
  newcomer forms beside their Duo, unless it stands already, its Trouw at y⁰
  too, and each Lid reads nothing of it until a look does. Where both are, one
  forms from each side. Each takes in, with no Winst, what its forming keeps of
  the Medium's Warmte: the even inside amount, `medium.warmte`, as far as
  `medium.outside` holds it. A Relatie formed again between the same Leden
  begins beside the Rouw of the old, as `A–B·2`. Without `vorming`, an answer
  halts the Veld with `UNSUPPORTED_FORMING`.

  ```js
  vorming: {
    y0: 0.4,                 // the Trouw a Relatie opens at
    drempel: 0.6, leeg: 0.3, // a new Relatie's Drempel and Leeg
    waarden: { t0: 1, lam0: 3, I0: 0.32, ups: 0.3, upsR: 0.03, lean: 0.4, gR: 0.5,
               thetaA: 0.01, etaA: 0.05, thetaPi: 0.01, thetaLambda: 0.12 }
  }
  ```
- **Einde** (Einde). At a Vonk of its own, a crossing or a look of its Zelf at
  itself, a Relatie ends where, on every Spectrum, all that holds it could no
  longer carry it across, `S + y⁺ + Σ y⁺ < θ`, or its own Trouw is nothing.
  Every Relatie it stands in ends with it, at every level, and the Relaties
  among the rest go on. Each Relatie that ends books what ε held of it as its
  own Verlies; its Warmte goes to its Leden that live on, alike, or, a Solo's,
  into the Medium.
- **Scheiding** (Einde, Scheiding). A Partner lets go where its last aim at the
  other is gone while it still reads an aim of the other's at it. That stands
  until it aims there again, or until the other has read it and has let go of
  nothing itself. Where both stand, their Duo ends at the later of the two. A
  Lid leaves a larger Relatie so too, for the rest of it, read as one, is its
  Partner: where those two part, the Relatie of them all ends with their Duo.
  The Relaties among the rest go on, and so does every one that Lid still holds
  with any of them by itself.
- **What a parting lacks** (Einde, What it takes). A Relatie that bore lacks
  what it bore. A parting that leaves its Leden standing apart takes that lack
  from the bonds its Leden hold outside it, its newborns' among them, each by
  what it holds; where they cannot give all of it, it waits, bound. Where a Lid
  leaves a larger Relatie, each of the two that end takes its own.
- **Rouw** (Rouw). Each Partner of an ended Duo, and each Lid of a larger
  Relatie that ended, keeps its Rouw: its Echo, Gewenning and Diepte of the one
  it lost, or of that whole, and the Trouw they held, as they stood before the
  ending Vonk. It never fades and takes in nothing of the present.
  Only a look that reads something alike with it moves it: until the last
  signals arrive, a Vertraging after the ending, it settles towards them, and
  from then its signal moves by its keeper's `upsR` alone. At every other look
  it waits. Rouwen read alike are kept as one. Rouw leans its keeper's Zelf and
  adds to its Diepte, and is never let go. A Gevoel keeps a Rouw of each cause
  that ended, from the moment the last that one had set off reaches it: what it
  knew that cause by and is used to of it.
- **Zelf-Rouw** (Reïncarnatie). An ended Solo leaves its reading of itself, on
  every Spectrum and at its Zelf's Trouw, resting in the Medium's Warmte, one of
  each sign. A Relatie that forms binds of it the share of that Warmte it takes
  in, as a Rouw of its own. The Formal Structure requires this for every ended
  Relatie of Leden too; this Wet currently omits those Zelf-Rouwen and their
  per-ending Warmte provenance.

- **Start** (Start). Where the Octaaf declares `start`, a Winst that carries
  what a Relatie holds past its Vol pole `W` bears one newborn for each
  `thetaNew` of its excess. Its Trouw falls back to `W`, and the excess becomes
  each newborn's Trouw with each parent, shared by the Trouw each parent holds
  with itself, joined from its first moment and held on the Spectrum that bore
  it alone. A newborn is born across its Drempel, `thetaNew`, its Eigen
  beginning at its own first reading of its parents, weighted by that Trouw; its
  Zelf crosses as it reads itself across, a Winst paid from the Warmte it takes
  in from the Medium. It is carried by the parent that binds it most and comes
  out at their Duo's first crossing, or as that Duo or that parent ends. Each
  parent reads no pole of it until a look of its own reads it. Its parents are
  the Leden of the Relatie that bore it, or the Solo that did, and it joins the
  Relatie of all of them, as any newcomer does. It is named by the one it stands
  with and the count of births in the Veld: `E7` beside `E`, `E2` or `E2·body`.
  One simplification: a newborn stands `step` from its carrier rather than within
  it.

  ```js
  start: {
    W: 0.2, thetaNew: 0.4, step: 0.12,
    nieuw: { drempel: 0.6, leeg: 0.2, trouw: 0.3, zelfEigen: 0.05,
             waarden: { D: 1, t0: 0.9, lam0: 3.5, I0: 0.32, ups: 0.34, upsR: 0.03, lean: 0.4,
                        gR: 0.5, thetaA: 0.24, etaA: 0.08, thetaPi: 0.1, thetaLambda: 0.12 } }
  }
  ```
- **The Veld's turning** (Schrift I, The Veld's turning). Where no Solo lives
  any more, nothing in the Veld is held, and it turns: an `einde` entry with
  `relatie: null` and `what.veld: "turning"`, and `snapshot.turned` give what
  Stilte carries across: the net Trouw of the retained Solo Zelf-Rouw. A host
  opens the next Veld with it as `octaaf.stilte`, and its first Solos share it
  evenly as Trouw. The two signs, individual Rouw state and resting Warmte are
  not carried across this boundary.

A Relatie born in the Veld is let go once no signal of it can still be on its
way, so a Veld that forms and ends Relaties without end holds no more at any
age than its Relaties hold; one its opening declared stays declared, ended. A
save keeps the born Relaties beside the opening declaration.

### Specification status

Its capability report is included in every Octaaf snapshot. `departures`
summarises the implemented differences; these are the exact boundaries.

| Status | Formal Structure rule | Surtalogi behaviour |
|---|---|---|
| Fixed | Two alike Leden at one Plaats are refused; unlike Leden may share it | The signature compares every declared value except the name, including `koers`, `massa` and `leden`. |
| Fixed | Zelf-Rouw keeps both its ending Eigen and its self-Echo | `signal` (`x_R`) and `echo` (`E_R`) are retained separately through save, rest, merge and binding. |
| Refused | Meetings and unions can cross Octaven | A Relatie holding a Lid from another Octaaf is refused with `CROSS_OCTAAF_RELATIE`; independent Octaven may run beside one another. |
| Refused | Kringen hold a Relatie apart on Medium axes | `kringen` is unsupported; no Medium lays one. |
| Refused | A covenant may change topology | Covenant changes are unsupported unless a custom Wet implements `covenant`. |
| Refused | Brein, Masker and Voorspelling run as nested Relaties, and a Relatie rests | These are unsupported, so predictions do not suppress or anticipate looks, Angst and Liefde come by the Wijk alone, and nothing is woven in at a rest. |
| Refused | A Gevoel can hold Leden of its own, and stand beside a body of many | It is read as one and stands beside one body, a Solo; any other is refused with `UNSUPPORTED_GEVOEL`. |
| Simplified | Within a holder every rule runs as outside it | Nothing within a holder bears, and its Vertraging and what of one reaches the other are one value for both ways and every Spectrum. |
| Simplified | θ_𝒜 and g are held by the watchers of each Relatie together | They are one value for the Octaaf, and g rises linearly past θ_𝒜. |
| Simplified | A look serves all Vreemdelingen and Rouwen read alike as one | Each Vreemdeling is read separately; kept Vreemdeling state is not gathered into a Rouw by a matching read. |
| Simplified | Newness is judged after colour, Vervorming and a carried Voorspelling | Newness is judged on the arriving Eigen before colour and Vervorming; without Voorspelling, every such change is new. |
| Simplified | Medium axes can carry direction-, distance- and Spectrum-specific delay and state | This Wet uses one symmetric Euclidean distance and one scalar speed for every Spectrum. Plaats holds no aim, Echo or Gewenning, and a standing edge draws no later look. |
| Simplified | A Relatie of Leden and each Solo take the looks and Echoes the formal rule assigns | A whole closes the Echoes of its Solos at each Solo's Tijd; when it loses one, the Solos' own readings continue by their Kleur and fade at their looks. Where a Lid looks at the others of its whole, none of them answers. |
| Simplified | Every ended Relatie leaves Zelf-Rouw where its Warmte goes | Only an ended Solo leaves Zelf-Rouw. Ended Relaties of Leden leave Partner Rouw but no own Zelf-Rouw; Warmte provenance is aggregated by sign, not kept per ending. |
| Simplified | A Veld's next opening retains every Zelf-Rouw and all ending Warmte | Turning carries only the net retained Solo Zelf-Rouw as Trouw. Individual Rouw state and resting Warmte do not cross. |
| Simplified | A course is bounded by the Veld, not by the Medium's signal speed, and can outrun a signal | A koers is refused at or above the Medium's one speed, so no Lid outruns a signal or reads one backwards. |
| Simplified | Every Lid carries what it is made of as Massa, and every Relatie keeps its part of it | `massa` is implemented only for Solos in a course-bearing Medium. Non-course composition and the material carried through endings are omitted. |
| Simplified | Newborn placement and unread Partner/Rouw initial state come from the full placement and signal rules | A newborn starts `step` from its carrier; one whose parent has sent no arriving signal starts where its parents began; unread Rouw begins at the last signal. |
| Fixed choice | The Instantie chooses open function shapes and distribution statistics | This Wet fixes normal Vervorming, linear Diepte colouring, exponential Waarneming fall-off, and a scalar Euclidean Medium. A custom Wet supplies another shape. |

A refused path produces `HostRefusalError` or `OpeningRefusedError`; it is
never run as something else. Where a running Veld reaches one, such as an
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
- a Winst cannot make the Warmte inside its Relatie negative;
- the Telraam closes at every Vonk, for each Relatie and for the Veld, within
  the stated floating-point bound;
- schedules and Wet state survive save/load unchanged, and no save holds a
  seed or a Vervorming;
- snapshots and saves are deeply frozen;
- missing, duplicate, non-finite and no-delay declarations are refused.

Run the package checks from `Surtalogi/` with:

```text
npm test
npm run check
npm run repeat
```

Every Veld runs by chance, so one pass says little: `npm run repeat` runs each
test by itself, over and over, and says how often it failed. All of them take 90
seconds on a machine of 16 threads; `npm run repeat -- 30 Gevoel` gives thirty
seconds to each test named so. It needs Node 22.15 or later.

The tests use only `node:test` and `node:assert/strict`, so they also run as
ES modules in a browser that maps those two names to small stand-ins through
an import map.

