export class Response<T = unknown> {
    readonly success: boolean
    readonly status: number
    readonly data: T
    readonly message: string

    constructor(status: number, data: T, message = "Success") {
        this.success = status < 400
        this.status = status
        this.data = data
        this.message = message
    }
}

/**
 * The error half of the response envelope — a payload, not an exception.
 *
 * It deliberately does not extend `Error`: `reply.send()` treats any `Error` it
 * receives as a thrown failure and hands it to the error handler, which turns
 * every deliberate 4xx into a 500. `Error` also makes `message` non-enumerable,
 * so it would be dropped from the JSON body.
 */
export class AppError {
    readonly success: boolean
    readonly message: string
    readonly error: string | null

    constructor(message = "Something went wrong", err?: unknown) {
        this.success = false
        this.message = message
        this.error = err instanceof Error ? err.message : null
    }
}