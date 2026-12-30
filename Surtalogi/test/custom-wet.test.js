import test from "node:test";
import assert from "node:assert/strict";

import { Veld } from "../src/veld.js";
import { Wet } from "../src/wet.js";

class PulseWet extends Wet {
  static id = "test.pulse";

  #state = new Map();

  constructor(octaaf) {
    super();
    this.octaaf = octaaf;
  }

  validateOpening(runtime, relaties) {
    assert.equal(runtime.octaaf.naam, "Project");
    assert.equal(relaties.length, 2);
  }

  open(runtime) {
    for (const relatie of runtime.relaties()) {
      this.#state.set(relatie.naam, { pulses: 0, value: relatie.value });
    }
    runtime.schedule({
      kind: "look",
      at: 1,
      relatie: "B"
    });
    runtime.schedule({
      kind: "zelf look",
      at: 1,
      relatie: "A"
    });
    runtime.schedule({
      kind: "crossing",
      at: 1,
      relatie: "A",
      rank: 0.4,
      carries: "A"
    });
    runtime.schedule({
      kind: "crossing",
      at: 1,
      relatie: "B",
      rank: 0.8,
      carries: "B"
    });
    runtime.schedule({
      kind: "switch",
      at: 1,
      relatie: "A"
    });
  }

  handle(event, runtime) {
    const state = this.#state.get(event.relatie);
    state.pulses += 1;
    if (event.kind === "switch") {
      runtime.schedule({
        kind: "crossing",
        at: runtime.moment,
        relatie: event.relatie,
        carries: "after switch"
      });
    }
    runtime.emit("change", {
      relatie: event.relatie,
      what: { event: event.kind }
    });
    return true;
  }

  write(event, runtime) {
    this.#state.get(event.relatie).value += event.carries;
    return true;
  }

  covenant() {
    return false;
  }

  read(name) {
    return { naam: name, ...this.#state.get(name) };
  }

  snapshot() {
    return {
      custom: true, pulseCount: [...this.#state.values()]
        .reduce((sum, state) => sum + state.pulses, 0)
    };
  }

  save() {
    return { id: PulseWet.id, state: Object.fromEntries(this.#state) };
  }

  restore(saved) {
    this.#state = new Map(Object.entries(saved.state));
  }
}

function declaration() {
  return {
    octaven: [
      {
        naam: "Project",
        wet: PulseWet,
        medium: { naam: "Project Medium", axes: ["axis"] }
      }
    ],
    relaties: [
      {
        naam: "A",
        kind: "Anything",
        octaaf: "Project",
        leden: [],
        value: 2
      },
      {
        naam: "B",
        kind: "SomethingElse",
        octaaf: "Project",
        leden: [],
        value: 5
      }
    ]
  };
}

test("a project can supply its own Wet without any animation declarations", () => {
  const records = [];
  const veld = Veld.open(declaration(), {
    logger: { record: (record) => records.push(record) }
  });
  veld.advanceTo(1);
  const atOne = records.filter((record) => record.moment === 1);
  assert.deepEqual(
    atOne.filter((record) => record.kind !== "change").map(
      (record) => record.kind
    ),
    ["zelf look", "look", "crossing", "crossing", "switch", "crossing"]
  );
  const pulseEvents = atOne
    .filter((record) => record.kind === "change")
    .map((record) => record.what.event);
  assert.deepEqual(pulseEvents, [
    "zelf look",
    "look",
    "crossing",
    "crossing",
    "switch",
    "crossing"
  ]);
  assert.deepEqual(
    atOne
      .filter(
        (record) =>
          record.kind === "change" &&
          record.what.event === "crossing"
      )
      .map((record) => record.relatie),
    ["B", "A", "A"]
  );
  assert.equal(veld.read("A").pulses, 4);
  assert.equal(veld.read("B").pulses, 2);
});

test("custom Wet state saves and loads through the generic Veld", () => {
  const veld = Veld.open(declaration());
  veld.write({ relatie: "A", value: 4 });
  const loaded = Veld.load(veld.save(), { wetten: [PulseWet] });
  assert.equal(loaded.read("A").value, 6);
});

