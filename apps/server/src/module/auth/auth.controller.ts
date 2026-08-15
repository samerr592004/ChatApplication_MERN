import type { FastifyReply, FastifyRequest } from "fastify";
import { loginSchema, registerSchema } from "./auth.types";
import { AppError, Response } from "../../utils/response";
import { eq } from "drizzle-orm";
import { usersTable, type User } from "../../db/schema";
import { issueAndSaveToken } from "../../utils/token";

function formatUser(user: User) {
    return {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        avatar: user.avatar,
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
            .send("User not found")
    }

    const isMatch = await Bun.password.verify(data.password, user.password!)
    if (!isMatch) {
        return reply
            .badRequest()
            .send(new AppError("Invalid credentials"))
    }

    await issueAndSaveToken(req, reply, user)

    return reply.code(200).send(new Response(200, null, "Login successful"))
}