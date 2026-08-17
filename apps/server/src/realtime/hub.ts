import type { WebSocket } from "ws";
import type { ServerEvent } from "./events";

/**
 * Registry of live sockets, keyed by user. One user can hold several sockets
 * (tabs, devices), so every send fans out across the whole set.
 *
 * State lives in this process. Behind more than one instance, swap the fan-out
 * for a Redis pub/sub channel and keep this class as the local delivery leg.
 */
export class RealtimeHub {
    private readonly sockets = new Map<string, Set<WebSocket>>()

    add(userId: string, socket: WebSocket) {
        const existing = this.sockets.get(userId)

        if (existing) {
            existing.add(socket)
            return
        }

        this.sockets.set(userId, new Set([socket]))
    }

    /** Returns true when that was the user's last socket. */
    remove(userId: string, socket: WebSocket): boolean {
        const existing = this.sockets.get(userId)
        if (!existing) return false

        existing.delete(socket)
        if (existing.size > 0) return false

        this.sockets.delete(userId)
        return true
    }

    isConnected(userId: string): boolean {
        return this.sockets.has(userId)
    }

    connectedUserIds(): string[] {
        return [...this.sockets.keys()]
    }

    emitTo(userId: string, event: ServerEvent) {
        const targets = this.sockets.get(userId)
        if (!targets) return

        const payload = JSON.stringify(event)

        for (const socket of targets) {
            // 1 === OPEN; a socket mid-close would throw.
            if (socket.readyState === 1) socket.send(payload)
        }
    }

    emitToMany(userIds: Iterable<string>, event: ServerEvent) {
        for (const userId of userIds) this.emitTo(userId, event)
    }
}
