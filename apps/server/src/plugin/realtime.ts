import type { FastifyInstance, FastifyPluginAsync, FastifyReply, FastifyRequest } from "fastify";
import fp from "fastify-plugin";
import fastifyWebsocket from "@fastify/websocket";
import type { WebSocket } from "ws";
import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import { messageTable, usersTable } from "../db/schema";
import type { AuthorizedUser } from "./auth";
import { RealtimeHub } from "../realtime/hub";
import { parseClientEvent } from "../realtime/events";
import env from "../env";
import { AppError } from "../utils/response";

declare module "fastify" {
    interface FastifyInstance {
        realtime: RealtimeHub
    }
}

/** Ping every socket on this cadence and drop the ones that stop answering. */
const HEARTBEAT_MS = 30_000

type LiveSocket = WebSocket & { isAlive?: boolean }

/** Everyone the user has ever exchanged a message with — the audience for presence. */
const conversationPartners = async (app: FastifyInstance, userId: string): Promise<string[]> => {
    const { rows } = await app.db.execute<{ partner_id: string }>(sql`
        SELECT DISTINCT
            CASE WHEN sender_id = ${userId} THEN receiver_id ELSE sender_id END AS partner_id
        FROM messages
        WHERE sender_id = ${userId} OR receiver_id = ${userId}
    `)

    return rows.map((row) => row.partner_id)
}

const publishPresence = async (app: FastifyInstance, userId: string, isOnline: boolean) => {
    const lastSeenAt = new Date()

    await app.db.update(usersTable)
        .set({ lastSeenAt })
        .where(eq(usersTable.id, userId))

    const partners = await conversationPartners(app, userId)

    app.realtime.emitToMany(partners, {
        type: "presence",
        userId,
        isOnline,
        lastSeenAt: lastSeenAt.toISOString(),
    })
}

/** Anything sent while the recipient was away is delivered the moment they connect. */
const flushDeliveries = async (app: FastifyInstance, userId: string) => {
    const deliveredAt = new Date()

    const delivered = await app.db.update(messageTable)
        .set({ deliveredAt })
        .where(
            and(
                eq(messageTable.receiverId, userId),
                isNull(messageTable.deliveredAt),
                isNull(messageTable.deletedAt)
            )
        )
        .returning({ senderId: messageTable.senderId })

    const senders = new Set(delivered.map((row) => row.senderId))

    for (const senderId of senders) {
        app.realtime.emitTo(senderId, {
            type: "message:delivered",
            recipientId: userId,
            peerId: senderId,
            deliveredAt: deliveredAt.toISOString(),
        })
    }
}

const realtimePlugin: FastifyPluginAsync = async (app: FastifyInstance) => {
    await app.register(fastifyWebsocket, {
        options: { maxPayload: 16 * 1024 },
    })

    const hub = new RealtimeHub()
    app.decorate("realtime", hub)

    /**
     * The handshake carries cookies but is exempt from CORS, so the origin has
     * to be checked here or any site could open an authenticated socket.
     */
    const verifyOrigin = async (req: FastifyRequest, reply: FastifyReply) => {
        if (env.NODE_ENV !== "production") return

        const origin = req.headers.origin
        if (origin && origin === env.ORIGIN) return

        return reply.code(403).send(new AppError("Origin not allowed"))
    }

    app.get("/ws", { websocket: true, preValidation: [verifyOrigin, app.authenticate] }, (socket, req) => {
        const { id: userId } = req.user as AuthorizedUser
        const live = socket as LiveSocket

        hub.add(userId, socket)
        live.isAlive = true

        socket.send(JSON.stringify({ type: "ready", userId }))

        // Listeners are attached before any await so nothing arrives unheard.
        socket.on("message", (raw) => {
            const event = parseClientEvent(raw.toString())
            if (!event || event.type !== "typing") return

            hub.emitTo(event.to, { type: "typing", userId, isTyping: event.isTyping })
        })

        socket.on("pong", () => {
            live.isAlive = true
        })

        socket.on("close", () => {
            const wasLast = hub.remove(userId, socket)
            if (!wasLast) return

            publishPresence(app, userId, false)
                .catch((error) => app.log.warn({ error }, "presence offline broadcast failed"))
        })

        socket.on("error", (error) => app.log.warn({ error }, "websocket error"))

        Promise.all([publishPresence(app, userId, true), flushDeliveries(app, userId)])
            .catch((error) => app.log.warn({ error }, "connect fan-out failed"))
    })

    const heartbeat = setInterval(() => {
        for (const socket of app.websocketServer.clients) {
            const live = socket as LiveSocket

            if (live.isAlive === false) {
                socket.terminate()
                continue
            }

            live.isAlive = false
            socket.ping()
        }

        // Connected users keep a fresh `last_seen_at`, so the REST responses
        // agree with the socket about who is online.
        const connected = hub.connectedUserIds()
        if (connected.length === 0) return

        app.db.update(usersTable)
            .set({ lastSeenAt: new Date() })
            .where(inArray(usersTable.id, connected))
            .catch((error: unknown) => app.log.warn({ error }, "presence heartbeat failed"))
    }, HEARTBEAT_MS)

    app.addHook("onClose", async () => {
        clearInterval(heartbeat)
    })
}

export default fp(realtimePlugin, { name: "realtime", dependencies: ["authenticate", "database"] })
