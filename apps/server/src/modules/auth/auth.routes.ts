import type { FastifyInstance } from "fastify";
import * as authController from "./auth.controller"

export const authRoutes = (app: FastifyInstance) => {
    app.post(
        "/",
        async (req, reply) => authController.registerUser(req, reply)
    )

    app.post(
        "/login",
        async (req, reply) => authController.loginUser(req, reply)
    )

    app.post(
        "/logout",
        {
            preHandler: [app.authenticate],
        },
        async (req, reply) => authController.logoutUser(req, reply)
    )

    app.post(
        "/refresh",
        async (req, reply) => authController.refreshUser(req, reply)
    )
}