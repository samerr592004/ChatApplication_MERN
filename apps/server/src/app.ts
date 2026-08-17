import Fastify, { type FastifyError, type FastifyReply, type FastifyRequest } from "fastify";
import { serializerCompiler, validatorCompiler, type ZodTypeProvider } from "fastify-type-provider-zod";
import db from "./plugin/db";
import fastifySensible from "@fastify/sensible";
import fastifyCookie from "@fastify/cookie";
import fastifyJwt from "@fastify/jwt";
import env from "./env";
import fastifyCors from "@fastify/cors";
import { authRoutes } from "./modules/auth/auth.routes";
import auth from "./plugin/auth";
import { userRoutes } from "./modules/user/user.routes";
import { messageRoutes } from "./modules/message/message.routes";
import fastifyMultipart from "@fastify/multipart";
import { notFoundHandler } from "./utils/not_found";
import { AppError } from "./utils/response";

export default function bootstrap() {
    const app = Fastify({
        trustProxy: true,
        logger: {
            transport: {
                target: "pino-pretty",
                options: {
                    translateTime: "HH:MM:ss Z",
                    ignore: "pid,hostname",
                },
            },
        },
    }).withTypeProvider<ZodTypeProvider>();

    app.setSerializerCompiler(serializerCompiler)
    app.setValidatorCompiler(validatorCompiler)

    app.register(fastifySensible)
    app.register(fastifyCookie)
    app.register(fastifyCors, {
        credentials: true,
        origin: env.NODE_ENV === "development" ? true : env.ORIGIN,
        methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allowedHeaders: ["Content-Type", "Authorization"]
    })
    app.register(fastifyJwt, {
        secret: env.JWT_SECRET
    })
    app.register(fastifyMultipart, {
        limits: {
            fileSize: 5 * 1024 * 1024,
            files: 1
        }
    })

    // plugins
    app.register(db)
    app.register(auth)

    // routes
    app.register(authRoutes, { prefix: "/api/auth" })
    app.register(userRoutes, { prefix: "/api/user" })
    app.register(messageRoutes, { prefix: "/api/message" })

    app.setNotFoundHandler(notFoundHandler)
    app.setErrorHandler((err: FastifyError, _req: FastifyRequest, reply: FastifyReply) => {
        app.log.error(err)

        const status = err.statusCode ?? 500

        // Client errors carry a message worth showing; server errors only do
        // outside production, where the details stay in the logs.
        if (status < 500) {
            return reply.code(status).send(new AppError(err.message))
        }

        return reply
            .code(500)
            .send(new AppError(env.NODE_ENV === "production" ? undefined : err.message))
    })

    return app;
}
