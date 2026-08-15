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
}