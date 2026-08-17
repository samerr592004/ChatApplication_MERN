import type { FastifyReply, FastifyRequest } from "fastify";
import { loginSchema, registerSchema } from "./auth.types";
import { AppError, Response } from "../../utils/response";
import { and, eq, gt, isNull } from "drizzle-orm";
import { tokensTable, usersTable, type User } from "../../db/schema";
import { clearCookies, hashRefreshToken, issueAndSaveToken, readRefreshCookie } from "../../utils/token";
import type { AuthorizedUser } from "../../plugin/auth";
import { isOnline } from "../../utils/presence";

export function formatUser(user: User) {
    return {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        avatar: user.avatar,
        about: user.about,
        lastSeenAt: user.lastSeenAt,
        isOnline: isOnline(user.lastSeenAt),
    }
}

export const registerUser = async (req: FastifyRequest, reply: FastifyReply) => {
    const db = req.server.db

    const { data, success } = registerSchema.safeParse(req.body)
    if (!success || !data) {
        return reply
            .unprocessableEntity()
            .send(new AppError("Validation failed"))
    }

    const existingUser = await db.query.usersTable.findFirst({
        where: eq(usersTable.email, data.email)
    })
    if (existingUser) {
        return reply
            .conflict()
            .send(new AppError("Email is taken"))
    }

    const hashedPassword = await Bun.password.hash(data.password, {
        algorithm: "bcrypt",
        cost: 12
    })

    const [createdUser] = await db.insert(usersTable).values({
        email: data.email.toLowerCase(),
        fullName: data.fullName,
        password: hashedPassword,
    }).returning()

    if (!createdUser) {
        return reply
            .internalServerError()
            .send(new AppError("User creation failed"))
    }

    await issueAndSaveToken(req, reply, createdUser)

    return reply
        .code(201)
        .send(new Response(201, formatUser(createdUser), "Account created"))
};

export const loginUser = async (req: FastifyRequest, reply: FastifyReply) => {
    const db = req.server.db

    const { data, success } = loginSchema.safeParse(req.body)
    if (!success || !data) {
        return reply
            .unprocessableEntity()
            .send(new AppError("Validation failed"))
    }

    const user = await db.query.usersTable.findFirst({
        where: eq(usersTable.email, data.email)
    })
    if (!user) {
        return reply
            .notFound()
            .send(new AppError("Invalid credentials"))
    }

    const isMatch = await Bun.password.verify(data.password, user.password!)
    if (!isMatch) {
        return reply
            .badRequest()
            .send(new AppError("Invalid credentials"))
    }

    await issueAndSaveToken(req, reply, user)

    return reply.code(200).send(new Response(200, formatUser(user), "Login successful"))
}

export const logoutUser = async (req: FastifyRequest, reply: FastifyReply) => {
    const db = req.server.db
    const { id } = req.user as AuthorizedUser

    const refreshToken = readRefreshCookie(req, reply)
    if (!refreshToken) {
        return reply.unauthorized().send(new AppError("Login is required"))
    }
    const hashedRefreshToken = hashRefreshToken(refreshToken)

    await db.update(tokensTable)
        .set({
            revokedAt: new Date(Date.now())
        })
        .where(
            and(
                eq(tokensTable.userId, id),
                eq(tokensTable.refreshToken, hashedRefreshToken)
            )
        )

    clearCookies(reply)

    return reply.code(200).send(new Response(200, null, "Logout successful"))
}

export const refreshUser = async (req: FastifyRequest, reply: FastifyReply) => {
    const db = req.server.db
    const refreshToken = readRefreshCookie(req, reply)
    if (!refreshToken) {
        return reply.unauthorized().send(new AppError("Unauthorized"))
    }
    const hashedRefreshToken = hashRefreshToken(refreshToken)

    const now = new Date(Date.now())

    const [updatedRow] = await db
        .update(tokensTable)
        .set({
            revokedAt: now
        })
        .where(
            and(
                eq(tokensTable.refreshToken, hashedRefreshToken),
                isNull(tokensTable.revokedAt),
                gt(tokensTable.expiresAt, now),
            )
        ).returning({
            id: tokensTable.id,
            userId: tokensTable.userId
        })

    if (!updatedRow) {
        await clearCookies(reply)
        return reply
            .unauthorized()
            .send(new AppError("Invalid or expired refresh token"))
    }

    const user = await db.query.usersTable.findFirst({
        where: eq(usersTable.id, updatedRow.userId)
    })

    if (!user) {
        return reply
            .notFound()
            .send(new AppError("User not found"))
    }

    await issueAndSaveToken(req, reply, user)

    return reply.code(200).send(new Response(200, null, "Tokens refreshed"))
}