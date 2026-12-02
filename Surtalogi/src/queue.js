import { PersistenceError } from "./errors.js";

function compareEvents(left, right) {
  if (left.t !== right.t) return left.t < right.t ? -1 : 1;
  if (left.prio !== right.prio) return left.prio < right.prio ? -1 : 1;
  const leftRank = left.rank ?? 0;
  const rightRank = right.rank ?? 0;
  if (leftRank !== rightRank) return leftRank > rightRank ? -1 : 1;
  if (left.name !== right.name) {
    if (left.name < right.name) return -1;
    if (left.name > right.name) return 1;
  }
  return left.sequence - right.sequence;
}

export class EventQueue {
  #items = [];
  #nextSequence = 0;

  static fromState(state) {
    if (
      !state ||
      typeof state !== "object" ||
      state.kind !== "EventQueue" ||
      state.version !== 1 ||
      !Array.isArray(state.items)
    ) {
      throw new PersistenceError("Invalid event queue state.", {
        code: "INVALID_EVENT_QUEUE"
      });
    }
    if (
      !Number.isInteger(state.nextSequence) ||
      state.nextSequence < 0
    ) {
      throw new PersistenceError("Invalid event queue sequence.", {
        code: "INVALID_EVENT_QUEUE"
      });
    }
    const queue = new EventQueue();
    const sequences = new Set();
    for (const item of state.items) {
      if (
        !Number.isFinite(item.t) ||
        !Number.isInteger(item.prio) ||
        !Number.isInteger(item.sequence) ||
        !Number.isFinite(item.rank ?? 0) ||
        typeof item.name !== "string" ||
        typeof item.kind !== "string" ||
        sequences.has(item.sequence)
      ) {
        throw new PersistenceError("Invalid event queue entry.", {
          code: "INVALID_EVENT_QUEUE"
        });
      }
      sequences.add(item.sequence);
      queue.#items.push({ ...item, rank: item.rank ?? 0 });
    }
    queue.#nextSequence = queue.#items.reduce(
      (next, item) => Math.max(next, item.sequence + 1),
      state.nextSequence
    );
    queue.#rebuild();
    return queue;
  }

  get size() {
    return this.#items.length;
  }

  push(event, sequence = this.#nextSequence++) {
    if (
      !Number.isFinite(event.t) ||
      !Number.isInteger(event.prio) ||
      !Number.isFinite(event.rank ?? 0) ||
      typeof event.name !== "string" ||
      typeof event.kind !== "string" ||
      !Number.isInteger(sequence)
    ) {
      throw new TypeError("An event needs a finite moment, integer priority, finite rank, name, kind and sequence.");
    }
    const item = { ...event, rank: event.rank ?? 0, sequence };

    const items = this.#items;
    let index = items.length;
    items.push(item);
    while (index > 0) {
      const parent = (index - 1) >> 1;
      if (compareEvents(items[parent], items[index]) <= 0) break;
      [items[index], items[parent]] = [items[parent], items[index]];
      index = parent;
    }
    if (sequence >= this.#nextSequence) this.#nextSequence = sequence + 1;
    return item;
  }

  peek() {
    return this.#items[0] ?? null;
  }

  pop() {
    const items = this.#items;
    const first = items[0];
    if (first === undefined) return null;
    const last = items.pop();
    if (items.length > 0) {
      items[0] = last;
      this.#siftDown(0);
    }
    return first;
  }

  takeAt(moment, priority) {
    const matches = [];
    const retained = [];
    for (const item of this.#items) {
      if (item.t === moment && item.prio === priority) matches.push(item);
      else retained.push(item);
    }
    this.#items = retained;
    this.#rebuild();
    matches.sort(compareEvents);
    return matches;
  }

  // Removes every planned event the predicate names, and keeps the rest in
  // order. The predicate only reads what it is shown.
  removeWhere(predicate) {
    const retained = [];
    let removed = 0;
    for (const item of this.#items) {
      if (predicate(item)) removed += 1;
      else retained.push(item);
    }
    if (removed > 0) {
      this.#items = retained;
      this.#rebuild();
    }
    return removed;
  }

  save() {
    const items = this.#items.map((item) => ({ ...item }));
    return {
      kind: "EventQueue",
      version: 1,
      nextSequence: this.#nextSequence,
      items
    };
  }

  #rebuild() {
    for (let index = (this.#items.length >> 1) - 1; index >= 0; index -= 1) {
      this.#siftDown(index);
    }
  }

  #siftDown(index) {
    const items = this.#items;
    for (;;) {
      const left = index * 2 + 1;
      const right = left + 1;
      let smallest = index;
      if (left < items.length && compareEvents(items[left], items[smallest]) < 0) {
        smallest = left;
      }
      if (right < items.length && compareEvents(items[right], items[smallest]) < 0) {
        smallest = right;
      }
      if (smallest === index) return;
      [items[index], items[smallest]] = [items[smallest], items[index]];
      index = smallest;
    }
  }
}

