import type { FastifyInstance, FastifyPluginAsync, FastifyReply, FastifyRequest } from "fastify";
import fp from "fastify-plugin";
import { AppError } from "../utils/response";
import { ACCESS_COOKIE_NAME } from "../utils/token";

export interface AuthorizedUser {
    id: string,
    email: string,
    role: "USER" | "PLATFORM"
}

declare module "fastify" {
    interface FastifyInstance {
        authenticate: (req: FastifyRequest, reply: FastifyReply) => Promise<void>;
    }
}

function readBearerToken(header?: string): string | undefined {
    if (!header) return undefined
    const [scheme, token] = header.split(" ")
    if (scheme?.toLowerCase() !== "bearer") return undefined
    return token || undefined
}

const authPlugin: FastifyPluginAsync = async (app: FastifyInstance) => {
    app.decorate("authenticate", async (req: FastifyRequest, reply: FastifyReply) => {
        const token = readBearerToken(req.headers.authorization) ?? req.cookies[ACCESS_COOKIE_NAME]
        if (!token) {
            return reply.unauthorized().send(new AppError("Unauthorized request"))
        }

        try {
            req.user = req.server.jwt.verify<AuthorizedUser>(token)
        } catch {
            return reply.unauthorized().send(new AppError("Unauthorized request"))
        }
    });
};

export default fp(authPlugin, { name: "authenticate" });