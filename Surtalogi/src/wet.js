export class Wet {
  get name() {
    return this.constructor.name;
  }

  validateOpening() {
    throw new Error(`${this.name}.validateOpening(octaaf, relaties) is not implemented.`);
  }

  open() {
    throw new Error(`${this.name}.open(runtime) is not implemented.`);
  }

  handle() {
    throw new Error(`${this.name}.handle(event, runtime) is not implemented.`);
  }

  write() {
    throw new Error(`${this.name}.write(schrift, runtime) is not implemented.`);
  }

  covenant() {
    throw new Error(`${this.name}.covenant(command, runtime) is not implemented.`);
  }

  read() {
    throw new Error(`${this.name}.read(relatie, runtime) is not implemented.`);
  }

  snapshot() {
    throw new Error(`${this.name}.snapshot(runtime) is not implemented.`);
  }

  save() {
    throw new Error(`${this.name}.save() is not implemented.`);
  }

  restore() {
    throw new Error(`${this.name}.restore(state, runtime) is not implemented.`);
  }
}

