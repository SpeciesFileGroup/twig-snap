export class NetworkError extends Error {
  readonly name = 'NetworkError'
}

/** A request to an http:// address while unencrypted HTTP is off in Settings. Nothing was sent. */
export class InsecureConnectionError extends Error {
  readonly name = 'InsecureConnectionError'
}

export class HttpError extends Error {
  readonly name: string = 'HttpError'
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message)
  }
}

export class TaskTokenRejectedError extends HttpError {
  readonly name: string = 'TaskTokenRejectedError'
}
