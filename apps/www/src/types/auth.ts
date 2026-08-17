import z from "zod";

export const registerSchema = z.object({
    fullName: z.string().min(1, "Full name is required"),
    email: z.email(),
    password: z.string().min(6, "Password must be 6 character long")
})

export const loginSchema = z.object({
    email: z.email(),
    password: z.string().min(1, "Password is required")
})

export const updateProfileSchema = z.object({
    fullName: z.string().min(1, "Full name is required").max(255),
    about: z.string().max(160, "Keep it under 160 characters").optional(),
})

export type Register = z.infer<typeof registerSchema>
export type Login = z.infer<typeof loginSchema>
export type UpdateProfile = z.infer<typeof updateProfileSchema>
