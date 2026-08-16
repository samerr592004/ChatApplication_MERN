import type { FastifyReply, FastifyRequest } from "fastify";
import { tokensTable, type User } from "../db/schema";
import crypto from "node:crypto";
import env from "../env";
import { AppError } from "./response";

export const ACCESS_COOKIE_NAME = "ping_access_token";
export const REFRESH_COOKIE_NAME = "ping_refresh_token";

export const issueAndSaveToken = async (req: FastifyRequest, reply: FastifyReply, user: User) => {
    const db = req.server.db

    const accessToken = req.server.jwt.sign(
        {
            id: user.id,
            email: user.email,
            role: user.role
        },
        {
            expiresIn: env.ACCESS_TOKEN_TTL
        }
    )

    const refreshToken = generateRefeshToken()
    const hashedRefreshToken = hashRefreshToken(refreshToken)

    const ipAddr = req.ip
    const userAgent = req.headers["user-agent"] ?? "unknown"

    await db.insert(tokensTable).values({
        userId: user.id,
        refreshToken: hashedRefreshToken,
        expiresAt: new Date(Date.now() + env.REFRESH_TOKEN_TTL * 1000),
        ipAddr,
        userAgent
    })

    reply
        .cookie(ACCESS_COOKIE_NAME, accessToken, { maxAge: env.ACCESS_TOKEN_TTL, httpOnly: true, sameSite: "lax", secure: env.NODE_ENV === "production", path: "/" })
        .cookie(REFRESH_COOKIE_NAME, refreshToken, { maxAge: env.REFRESH_TOKEN_TTL, httpOnly: true, sameSite: "lax", secure: env.NODE_ENV === "production", path: "/" })
}

export const readRefreshCookie = async (req: FastifyRequest, reply: FastifyReply): Promise<string> => {
    const refreshToken = req.cookies[REFRESH_COOKIE_NAME]
    if (!refreshToken) {
        return reply.unauthorized().send(new AppError("Unauthorized request"))
    }
    return refreshToken
}

export const clearCookies = async (reply: FastifyReply)  => {
    reply.clearCookie(ACCESS_COOKIE_NAME)
    reply.clearCookie(REFRESH_COOKIE_NAME)
}

function generateRefeshToken(): string {
    return crypto.randomBytes(128).toString("hex")
}

export function hashRefreshToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest("hex")
}