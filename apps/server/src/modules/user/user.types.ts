import z from "zod";

export const searchQuerySchema = z.object({
    q: z.string().min(1, "A search term is required").max(255),
})

export const updateProfileSchema = z.object({
    fullName: z.string().min(1, "Full name is required").max(255),
    about: z.string().max(160, "Keep it under 160 characters").optional(),
})

export type SearchQuery = z.infer<typeof searchQuerySchema>
export type UpdateProfile = z.infer<typeof updateProfileSchema>
