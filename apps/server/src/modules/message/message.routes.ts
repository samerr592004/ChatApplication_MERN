import type { FastifyInstance } from "fastify";
import * as messageController from "./message.controller"

/**
 * Thread-scoped routes live under `/thread/:userId` so that message-scoped ones
 * can keep the bare `/:id` slot — a router cannot hold two different parameter
 * names in the same position.
 */
export const messageRoutes = (app: FastifyInstance) => {
    app.addHook("preHandler", app.authenticate)

    app.get(
        "/conversations",
        async (req, reply) => messageController.getConversations(req, reply)
    )

    app.post(
        "/upload/attachment",
        async (req, reply) => messageController.uploadAttachment(req, reply)
    )

    app.get(
        "/thread/:userId",
        async (req, reply) => messageController.getThread(req, reply)
    )

    app.post(
        "/thread/:userId",
        async (req, reply) => messageController.sendMessage(req, reply)
    )

    app.patch(
        "/thread/:userId/read",
        async (req, reply) => messageController.markThreadRead(req, reply)
    )

    app.delete(
        "/:id",
        async (req, reply) => messageController.deleteMessage(req, reply)
    )
}
