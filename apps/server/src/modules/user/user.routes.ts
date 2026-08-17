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

    app.patch(
        "/",
        {
            preHandler: [app.authenticate]
        },
        async (req, reply) => userController.updateProfile(req, reply)
    )

    app.get(
        "/search",
        {
            preHandler: [app.authenticate]
        },
        async (req, reply) => userController.searchUsers(req, reply)
    )

    app.get(
        "/:id",
        {
            preHandler: [app.authenticate]
        },
        async (req, reply) => userController.getUserById(req, reply)
    )

    app.post(
        "/upload/avatar",
        {
            preHandler: [app.authenticate]
        },
        async (req, reply) => userController.uploadUserAvatar(req, reply)
    )
}
