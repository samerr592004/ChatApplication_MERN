import type { FastifyReply, FastifyRequest } from "fastify";
import { AppError } from "./response";

export const notFoundHandler = async (req: FastifyRequest, reply: FastifyReply) => {
    return reply
        .code(404)
        .send(new AppError(`Route ${req.method} ${req.url} not found`))
}
