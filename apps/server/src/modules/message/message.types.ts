import z from "zod";

export const peerParamsSchema = z.object({
    userId: z.uuid("A valid user id is required"),
})

export const messageIdParamsSchema = z.object({
    id: z.uuid("A valid message id is required"),
})

export const threadQuerySchema = z.object({
    limit: z.coerce.number().int().min(1).max(100).default(40),
    /** Keyset cursor: return messages created strictly before this instant. */
    before: z.coerce.date().optional(),
})

export const sendMessageSchema = z.object({
    content: z.string().trim().min(1).max(4000).optional(),
    attachmentUrl: z.url().optional(),
}).refine(
    (body) => !!body.content || !!body.attachmentUrl,
    "A message needs text or an attachment"
)

export type ThreadQuery = z.infer<typeof threadQuerySchema>
export type SendMessage = z.infer<typeof sendMessageSchema>
