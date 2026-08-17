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

export class AppError extends Error {
    readonly success: boolean
    readonly error: Error | null

    constructor(message = "Something went wrong", err?: Error) {
        super(message)
        this.success = false
        this.error = err ? err : null

        // `Error` defines `message` as non-enumerable, so JSON.stringify drops it
        // and the client only ever sees `{ success, error }`. Make it serializable.
        Object.defineProperty(this, "message", {
            value: message,
            enumerable: true,
            writable: true,
            configurable: true,
        })
    }
}