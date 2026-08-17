import type { FastifyReply, FastifyRequest } from "fastify";
import { and, desc, eq, isNull, lt, or, sql } from "drizzle-orm";
import type { AuthorizedUser } from "../../plugin/auth";
import { messageTable, usersTable } from "../../db/schema";
import { AppError, Response } from "../../utils/response";
import { uploadImage } from "../../utils/cloudinary";
import { isOnline } from "../../utils/presence";
import {
    messageIdParamsSchema,
    peerParamsSchema,
    sendMessageSchema,
    threadQuerySchema,
} from "./message.types";

/** Both directions of a single 1:1 thread. */
const betweenUsers = (a: string, b: string) =>
    or(
        and(eq(messageTable.senderId, a), eq(messageTable.receiverId, b)),
        and(eq(messageTable.senderId, b), eq(messageTable.receiverId, a))
    )

/** `db.execute` bypasses drizzle's column mapping, so timestamps arrive raw. */
const toDate = (value: Date | string | null): Date | null => {
    if (value === null) return null
    return value instanceof Date ? value : new Date(value)
}

type ConversationRow = {
    id: string
    full_name: string
    email: string
    avatar: string
    about: string | null
    last_seen_at: Date | string
    message_id: string | null
    sender_id: string | null
    receiver_id: string | null
    content: string | null
    attachment_url: string | null
    read_at: Date | string | null
    delivered_at: Date | string | null
    created_at: Date | string | null
    updated_at: Date | string | null
    unread_count: number
}

/**
 * One row per person the caller has exchanged messages with: their profile, the
 * newest message in that thread, and how many of their messages are still unread.
 */
export const getConversations = async (req: FastifyRequest, reply: FastifyReply) => {
    const db = req.server.db
    const { id: me } = req.user as AuthorizedUser

    // Opening the list is proof the recipient is reachable — mark their inbound
    // messages delivered so the sender's single tick becomes meaningful.
    await db.update(messageTable)
        .set({ deliveredAt: new Date() })
        .where(
            and(
                eq(messageTable.receiverId, me),
                isNull(messageTable.deliveredAt),
                isNull(messageTable.deletedAt)
            )
        )

    const { rows } = await db.execute<ConversationRow>(sql`
        WITH threads AS (
            SELECT
                m.*,
                CASE WHEN m.sender_id = ${me} THEN m.receiver_id ELSE m.sender_id END AS partner_id
            FROM messages m
            WHERE (m.sender_id = ${me} OR m.receiver_id = ${me})
              AND m.deleted_at IS NULL
        ),
        latest AS (
            SELECT DISTINCT ON (partner_id) *
            FROM threads
            ORDER BY partner_id, created_at DESC
        ),
        unread AS (
            SELECT sender_id AS partner_id, COUNT(*)::int AS unread_count
            FROM messages
            WHERE receiver_id = ${me}
              AND read_at IS NULL
              AND deleted_at IS NULL
            GROUP BY sender_id
        )
        SELECT
            u.id, u.full_name, u.email, u.avatar, u.about, u.last_seen_at,
            l.id AS message_id, l.sender_id, l.receiver_id, l.content, l.attachment_url,
            l.read_at, l.delivered_at, l.created_at, l.updated_at,
            COALESCE(unread.unread_count, 0) AS unread_count
        FROM latest l
        JOIN users u ON u.id = l.partner_id
        LEFT JOIN unread ON unread.partner_id = l.partner_id
        ORDER BY l.created_at DESC
    `)

    const conversations = rows.map((row) => {
        const lastSeenAt = toDate(row.last_seen_at)

        return {
            user: {
                id: row.id,
                fullName: row.full_name,
                email: row.email,
                avatar: row.avatar,
                about: row.about,
                lastSeenAt,
                isOnline: isOnline(lastSeenAt),
            },
            lastMessage: row.message_id
                ? {
                    id: row.message_id,
                    senderId: row.sender_id,
                    receiverId: row.receiver_id,
                    content: row.content,
                    attachmentUrl: row.attachment_url,
                    readAt: toDate(row.read_at),
                    deliveredAt: toDate(row.delivered_at),
                    deletedAt: null,
                    createdAt: toDate(row.created_at),
                    updatedAt: toDate(row.updated_at),
                }
                : null,
            unreadCount: Number(row.unread_count),
        }
    })

    return reply.code(200).send(new Response(200, conversations, "Conversations"))
}

/** Newest-first page of a thread; `before` pages backwards through history. */
export const getThread = async (req: FastifyRequest, reply: FastifyReply) => {
    const db = req.server.db
    const { id: me } = req.user as AuthorizedUser

    const params = peerParamsSchema.safeParse(req.params)
    if (!params.success) {
        return reply.code(400).send(new AppError("A valid user id is required"))
    }

    const query = threadQuerySchema.safeParse(req.query)
    if (!query.success) {
        return reply.code(400).send(new AppError("Invalid pagination parameters"))
    }

    const { limit, before } = query.data

    const messages = await db.query.messageTable.findMany({
        where: and(
            betweenUsers(me, params.data.userId),
            isNull(messageTable.deletedAt),
            before ? lt(messageTable.createdAt, before) : undefined
        ),
        orderBy: desc(messageTable.createdAt),
        limit,
    })

    return reply.code(200).send(new Response(200, messages, "Messages"))
}

export const sendMessage = async (req: FastifyRequest, reply: FastifyReply) => {
    const db = req.server.db
    const { id: me } = req.user as AuthorizedUser

    const params = peerParamsSchema.safeParse(req.params)
    if (!params.success) {
        return reply.code(400).send(new AppError("A valid user id is required"))
    }

    const body = sendMessageSchema.safeParse(req.body)
    if (!body.success) {
        return reply
            .code(422)
            .send(new AppError(body.error.issues[0]?.message ?? "Validation failed"))
    }

    const receiver = await db.query.usersTable.findFirst({
        where: eq(usersTable.id, params.data.userId),
        columns: { id: true, lastSeenAt: true },
    })

    if (!receiver) {
        return reply.code(404).send(new AppError("Recipient not found"))
    }

    const realtime = req.server.realtime

    const [message] = await db.insert(messageTable).values({
        senderId: me,
        receiverId: receiver.id,
        content: body.data.content ?? null,
        attachmentUrl: body.data.attachmentUrl ?? null,
        // A recipient holding a live socket has it the moment we reply.
        deliveredAt: realtime.isConnected(receiver.id) ? new Date() : null,
    }).returning()

    if (!message) {
        return reply.code(500).send(new AppError("Message could not be sent"))
    }

    // The recipient gets the message; the sender's other tabs get it too.
    realtime.emitTo(receiver.id, { type: "message:new", message })
    realtime.emitTo(me, { type: "message:new", message })

    return reply.code(201).send(new Response(201, message, "Message sent"))
}

export const markThreadRead = async (req: FastifyRequest, reply: FastifyReply) => {
    const db = req.server.db
    const { id: me } = req.user as AuthorizedUser

    const params = peerParamsSchema.safeParse(req.params)
    if (!params.success) {
        return reply.code(400).send(new AppError("A valid user id is required"))
    }

    const now = new Date()

    const updated = await db.update(messageTable)
        .set({ readAt: now, deliveredAt: sql`COALESCE(${messageTable.deliveredAt}, ${now})` })
        .where(
            and(
                eq(messageTable.senderId, params.data.userId),
                eq(messageTable.receiverId, me),
                isNull(messageTable.readAt),
                isNull(messageTable.deletedAt)
            )
        )
        .returning({ id: messageTable.id })

    if (updated.length > 0) {
        const event = {
            type: "message:read" as const,
            readerId: me,
            peerId: params.data.userId,
            readAt: now.toISOString(),
        }

        // The sender turns their ticks blue; the reader's other tabs drop the badge.
        req.server.realtime.emitTo(params.data.userId, event)
        req.server.realtime.emitTo(me, event)
    }

    return reply.code(200).send(new Response(200, null, "Thread marked as read"))
}

export const deleteMessage = async (req: FastifyRequest, reply: FastifyReply) => {
    const db = req.server.db
    const { id: me } = req.user as AuthorizedUser

    const params = messageIdParamsSchema.safeParse(req.params)
    if (!params.success) {
        return reply.code(400).send(new AppError("A valid message id is required"))
    }

    const [deleted] = await db.update(messageTable)
        .set({ deletedAt: new Date() })
        .where(
            and(
                eq(messageTable.id, params.data.id),
                eq(messageTable.senderId, me),
                isNull(messageTable.deletedAt)
            )
        )
        .returning({ id: messageTable.id, receiverId: messageTable.receiverId })

    if (!deleted) {
        return reply.code(404).send(new AppError("Message not found"))
    }

    const event = {
        type: "message:deleted" as const,
        id: deleted.id,
        senderId: me,
        receiverId: deleted.receiverId,
    }

    req.server.realtime.emitTo(deleted.receiverId, event)
    req.server.realtime.emitTo(me, event)

    return reply.code(200).send(new Response(200, null, "Message deleted"))
}

export const uploadAttachment = async (req: FastifyRequest, reply: FastifyReply) => {
    const { id: me } = req.user as AuthorizedUser
    const data = await req.file()

    if (!data) {
        return reply.code(400).send(new AppError("No file uploaded"))
    }

    if (!data.mimetype.startsWith("image/")) {
        return reply.code(400).send(new AppError("Only image files are allowed"))
    }

    const buffer = await data.toBuffer()

    try {
        const uploaded = await uploadImage(buffer, {
            folder: `ping/attachments/${me}`,
            transformation: [{ width: 1600, height: 1600, crop: "limit" }],
        })

        return reply.code(201).send(
            new Response(201, { url: uploaded.secure_url }, "Attachment uploaded")
        )
    } catch (error) {
        req.log.error({ error }, "attachment upload to cloudinary failed")
        return reply.code(500).send(new AppError("Attachment upload failed"))
    }
}
