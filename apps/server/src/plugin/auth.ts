import type { FastifyInstance, FastifyPluginAsync, FastifyReply, FastifyRequest } from "fastify";
import fp from "fastify-plugin";
import { eq } from "drizzle-orm";
import { AppError } from "../utils/response";
import { ACCESS_COOKIE_NAME } from "../utils/token";
import { usersTable } from "../db/schema";
import { touchPresence } from "../utils/presence";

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

        let user: AuthorizedUser
        try {
            user = req.server.jwt.verify<AuthorizedUser>(token)
        } catch {
            // A 401 here is what tells the client to spend its refresh token.
            return reply.unauthorized().send(new AppError("Invalid or expired session"))
        }

        req.user = user

        // Presence: throttled so a chatty client costs at most one write a minute.
        if (touchPresence(user.id)) {
            req.server.db
                .update(usersTable)
                .set({ lastSeenAt: new Date() })
                .where(eq(usersTable.id, user.id))
                .catch((error) => req.log.warn({ error }, "presence update failed"))
        }
    });
};

export default fp(authPlugin, { name: "authenticate" });
