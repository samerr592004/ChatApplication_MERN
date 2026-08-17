import api from "@/lib/api"
import type { ClientEvent, ServerEvent } from "@/types/realtime"

const WS_URL = `${process.env.NEXT_PUBLIC_API_URL ?? ""}/ws`.replace(/^http/, "ws")

const BASE_BACKOFF_MS = 1_000
const MAX_BACKOFF_MS = 30_000

type Listener = (event: ServerEvent) => void
type StatusListener = (connected: boolean) => void

/**
 * A single websocket to the API with automatic reconnection.
 *
 * The handshake authenticates with the session cookie. If the socket closes
 * before it ever opened, the access token has probably expired, so we spend the
 * refresh token once before backing off — that turns a 15-minute token into an
 * uninterrupted connection.
 */
export class RealtimeSocket {
    private socket: WebSocket | null = null
    private listeners = new Set<Listener>()
    private statusListeners = new Set<StatusListener>()
    private attempts = 0
    private retryTimer: ReturnType<typeof setTimeout> | null = null
    private refreshing = false
    private closedByUs = false

    connect() {
        if (typeof window === "undefined") return
        if (this.socket && this.socket.readyState <= WebSocket.OPEN) return

        this.closedByUs = false

        let opened = false
        const socket = new WebSocket(WS_URL)
        this.socket = socket

        socket.onopen = () => {
            opened = true
            this.attempts = 0
            this.emitStatus(true)
        }

        socket.onmessage = (raw) => {
            let event: ServerEvent
            try {
                event = JSON.parse(raw.data as string) as ServerEvent
            } catch {
                return
            }
            for (const listener of this.listeners) listener(event)
        }

        socket.onerror = () => socket.close()

        socket.onclose = () => {
            this.socket = null
            this.emitStatus(false)

            if (this.closedByUs) return

            // Never opened: most likely the handshake was rejected as unauthorized.
            if (!opened && !this.refreshing) {
                this.refreshing = true
                api.post("/auth/refresh")
                    .catch(() => undefined)
                    .finally(() => {
                        this.refreshing = false
                        this.scheduleReconnect()
                    })
                return
            }

            this.scheduleReconnect()
        }
    }

    disconnect() {
        this.closedByUs = true

        if (this.retryTimer) {
            clearTimeout(this.retryTimer)
            this.retryTimer = null
        }

        this.socket?.close()
        this.socket = null
        this.attempts = 0
    }

    send(event: ClientEvent) {
        if (this.socket?.readyState !== WebSocket.OPEN) return
        this.socket.send(JSON.stringify(event))
    }

    subscribe(listener: Listener) {
        this.listeners.add(listener)
        return () => this.listeners.delete(listener)
    }

    onStatusChange(listener: StatusListener) {
        this.statusListeners.add(listener)
        return () => this.statusListeners.delete(listener)
    }

    get connected() {
        return this.socket?.readyState === WebSocket.OPEN
    }

    private scheduleReconnect() {
        if (this.retryTimer || this.closedByUs) return

        // Exponential backoff with jitter, so a server restart does not bring
        // every client back in the same millisecond.
        const delay = Math.min(BASE_BACKOFF_MS * 2 ** this.attempts, MAX_BACKOFF_MS)
        const jittered = delay * (0.5 + Math.random() * 0.5)
        this.attempts += 1

        this.retryTimer = setTimeout(() => {
            this.retryTimer = null
            this.connect()
        }, jittered)
    }

    private emitStatus(connected: boolean) {
        for (const listener of this.statusListeners) listener(connected)
    }
}
