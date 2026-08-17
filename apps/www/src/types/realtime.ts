import type { Message } from "@/types/api"

/**
 * The websocket contract. Every field is absolute — an event never says "the
 * other person", it names both user ids — so a handler can place the event in a
 * thread without knowing which side it is on.
 *
 * Mirrored on the server in `apps/server/src/realtime/events.ts`; change both.
 */

export type ServerEvent =
    | { type: "message:new"; message: Message }
    | { type: "message:read"; readerId: string; peerId: string; readAt: string }
    | { type: "message:delivered"; recipientId: string; peerId: string; deliveredAt: string }
    | { type: "message:deleted"; id: string; senderId: string; receiverId: string }
    | { type: "typing"; userId: string; isTyping: boolean }
    | { type: "presence"; userId: string; isOnline: boolean; lastSeenAt: string }
    | { type: "ready"; userId: string }

export type ClientEvent =
    | { type: "typing"; to: string; isTyping: boolean }
    | { type: "ping" }
