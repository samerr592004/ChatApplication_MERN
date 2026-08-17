import type { Message } from "../db/schema";

/**
 * The websocket contract. Every field is absolute — an event never says "the
 * other person", it names both user ids — so a client can place the event in a
 * thread without knowing which side it is on.
 *
 * Mirrored on the client in `apps/www/src/types/realtime.ts`; change both.
 */

export type ServerEvent =
    /** A message was created in a thread the recipient takes part in. */
    | { type: "message:new"; message: Message }
    /** `readerId` read everything `peerId` had sent them. */
    | { type: "message:read"; readerId: string; peerId: string; readAt: string }
    /** `recipientId` came online and received what `peerId` had sent. */
    | { type: "message:delivered"; recipientId: string; peerId: string; deliveredAt: string }
    | { type: "message:deleted"; id: string; senderId: string; receiverId: string }
    | { type: "typing"; userId: string; isTyping: boolean }
    | { type: "presence"; userId: string; isOnline: boolean; lastSeenAt: string }
    /** Sent once on connect so the client knows the socket is live. */
    | { type: "ready"; userId: string }

export type ClientEvent =
    | { type: "typing"; to: string; isTyping: boolean }
    | { type: "ping" }

export const parseClientEvent = (raw: string): ClientEvent | null => {
    try {
        const parsed = JSON.parse(raw) as ClientEvent

        if (parsed?.type === "ping") return parsed
        if (
            parsed?.type === "typing" &&
            typeof parsed.to === "string" &&
            typeof parsed.isTyping === "boolean"
        ) {
            return parsed
        }

        return null
    } catch {
        return null
    }
}
