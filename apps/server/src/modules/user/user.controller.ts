import type { FastifyReply, FastifyRequest } from "fastify";
import type { AuthorizedUser } from "../../plugin/auth";
import { eq } from "drizzle-orm";
import { usersTable } from "../../db/schema";
import { AppError, Response } from "../../utils/response";
import { formatUser } from "../auth/auth.controller";

export const getMe = async (req: FastifyRequest, reply: FastifyReply) => {
    const db = req.server.db
    const { id } = req.user as AuthorizedUser
    const user = await db.query.usersTable.findFirst({
        where: eq(usersTable.id, id)
    })
    if (!user) {
        return reply.notFound()
        .send(new AppError("User not found"))
    }
    return reply.code(200).send(
        new Response(200, formatUser(user), "User data")
    )
}

export const getUserById = async (req: FastifyRequest, reply: FastifyReply) => {
    const db = req.server.db
    const { id } = req.params as { id: string }
    if (!id) {
        return reply.badRequest().send(new AppError("User id are required"))
    }
    const user = await db.query.usersTable.findFirst({
        where: eq(usersTable.id, id)
    })
    if (!user) {
        return reply.notFound().send(new AppError("User not found"))
    }
    return reply.code(200).send(new Response(200, formatUser(user), "User details"))
}