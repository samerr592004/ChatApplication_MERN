import type { FastifyReply, FastifyRequest } from "fastify";
import type { AuthorizedUser } from "../../plugin/auth";
import { and, eq, ilike, ne, or } from "drizzle-orm";
import { usersTable } from "../../db/schema";
import { AppError, Response } from "../../utils/response";
import { formatUser } from "../auth/auth.controller";
import { uploadImage } from "../../utils/cloudinary";
import { searchQuerySchema, updateProfileSchema } from "./user.types";

const SEARCH_LIMIT = 20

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

export const searchUsers = async (req: FastifyRequest, reply: FastifyReply) => {
    const db = req.server.db
    const { id } = req.user as AuthorizedUser

    const { data, success } = searchQuerySchema.safeParse(req.query)
    if (!success || !data) {
        return reply.badRequest().send(new AppError("A search term is required"))
    }

    // Escape the LIKE wildcards so a literal "%" searches for "%".
    const term = `%${data.q.trim().replace(/[%_\\]/g, (char) => `\\${char}`)}%`

    const users = await db.query.usersTable.findMany({
        where: and(
            ne(usersTable.id, id),
            or(ilike(usersTable.fullName, term), ilike(usersTable.email, term))
        ),
        limit: SEARCH_LIMIT,
    })

    return reply.code(200).send(
        new Response(200, users.map(formatUser), "Search results")
    )
}

export const updateProfile = async (req: FastifyRequest, reply: FastifyReply) => {
    const db = req.server.db
    const { id } = req.user as AuthorizedUser

    const { data, success, error } = updateProfileSchema.safeParse(req.body)
    if (!success || !data) {
        return reply
            .unprocessableEntity()
            .send(new AppError(error?.issues[0]?.message ?? "Validation failed"))
    }

    const [updatedUser] = await db.update(usersTable)
        .set({ fullName: data.fullName, about: data.about?.trim() || null })
        .where(eq(usersTable.id, id))
        .returning()

    if (!updatedUser) {
        return reply.notFound().send(new AppError("User not found"))
    }

    return reply.code(200).send(new Response(200, formatUser(updatedUser), "Profile updated"))
}

export const uploadUserAvatar = async (req: FastifyRequest, reply: FastifyReply) => {
    const db = req.server.db
    const { id } = req.user as AuthorizedUser
    const data = await req.file();

    if (!data) {
        return reply
            .badRequest()
            .send(new AppError("No file uploaded"))
    }

    if (!data.mimetype.startsWith("image/")) {
        return reply
            .badRequest()
            .send(new AppError("Only image files are allowed"));
    }

    const buffer = await data.toBuffer()

    let uploaded
    try {
        uploaded = await uploadImage(buffer, {
            folder: "ping/avatars",
            public_id: id,
            overwrite: true,
            invalidate: true,
            transformation: [{ width: 512, height: 512, crop: "fill", gravity: "face" }]
        })
    } catch (error) {
        req.log.error({ error }, "avatar upload to cloudinary failed")
        return reply
            .internalServerError()
            .send(new AppError("Avatar upload failed"))
    }

    const [updatedUser] = await db.update(usersTable)
        .set({ avatar: uploaded.secure_url })
        .where(eq(usersTable.id, id))
        .returning()

    if (!updatedUser) {
        return reply
            .notFound()
            .send(new AppError("User not found"))
    }

    return reply.code(200).send(
        new Response(200, formatUser(updatedUser), "Avatar updated")
    )
} 