import type { FastifyInstance } from "fastify";
import * as userController from "./user.controller"

export const userRoutes = (app: FastifyInstance) => {
    app.get(
        '/',
        {
            preHandler: [app.authenticate]
        },
        async (req, reply) => userController.getMe(req, reply)
    )

    app.get(
        "/:id",
        {
            preHandler: [app.authenticate]
        },
        async (req, reply) => userController.getUserById(req, reply)
    )
}