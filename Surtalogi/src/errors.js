export class SurtalogiError extends Error {
  constructor(message, options = {}) {
    super(message, options.cause === undefined ? undefined : { cause: options.cause });
    this.name = new.target.name;
    this.code = options.code ?? "SURTALOGI_ERROR";
  }
}

export class OpeningRefusedError extends SurtalogiError {
  constructor(message, options = {}) {
    super(message, { ...options, code: options.code ?? "OPENING_REFUSED" });
  }
}

export class HostRefusalError extends SurtalogiError {
  constructor(message, options = {}) {
    super(message, { ...options, code: options.code ?? "HOST_REFUSAL" });
  }
}

export class InvariantViolationError extends SurtalogiError {
  constructor(message, options = {}) {
    super(message, { ...options, code: options.code ?? "INVARIANT_VIOLATION" });
  }
}

export class PersistenceError extends SurtalogiError {
  constructor(message, options = {}) {
    super(message, { ...options, code: options.code ?? "PERSISTENCE_ERROR" });
  }
}

