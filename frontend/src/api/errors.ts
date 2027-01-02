/** The server did not answer in time. */
export class TimeLimitError extends Error {
  constructor() {
    super("The API did not answer in time");
    this.name = "TimeLimitError";
  }
}

/** A non-2xx API response. */
export class ApiError extends Error {
  readonly status: number;

  constructor(status: number) {
    super(`API request failed with status ${status}`);
    this.name = "ApiError";
    this.status = status;
  }
}
