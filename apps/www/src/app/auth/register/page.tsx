'use client'

import { AlertCircleIcon, Loader2Icon } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Field } from "@/components/auth/field"
import { PasswordInput } from "@/components/auth/password-input"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useAuth } from "@/hooks/use-auth"
import { getApiErrorMessage } from "@/lib/api"
import { registerSchema, type Register } from "@/types/auth"

export default function RegisterPage() {
    const router = useRouter()
    const { register: signUp } = useAuth()

    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
        setError,
    } = useForm<Register>({
        resolver: zodResolver(registerSchema),
        mode: "onTouched",
    })

    const onSubmit = async (values: Register) => {
        try {
            await signUp(values)
            router.replace("/home")
        } catch (err) {
            setError("root", { message: getApiErrorMessage(err, "Could not create your account") })
        }
    }

    return (
        <>
            <div className="mb-8">
                <h1 className="text-2xl font-semibold tracking-tight">Create your account</h1>
                <p className="mt-1.5 text-muted-foreground">
                    It takes less than a minute to get started.
                </p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
                <Field label="Full name" htmlFor="fullName" error={errors.fullName?.message}>
                    <Input
                        id="fullName"
                        autoComplete="name"
                        placeholder="Ada Lovelace"
                        className="h-10"
                        aria-invalid={!!errors.fullName}
                        {...register("fullName")}
                    />
                </Field>

                <Field label="Email" htmlFor="email" error={errors.email?.message}>
                    <Input
                        id="email"
                        type="email"
                        autoComplete="email"
                        placeholder="you@example.com"
                        className="h-10"
                        aria-invalid={!!errors.email}
                        {...register("email")}
                    />
                </Field>

                <Field label="Password" htmlFor="password" error={errors.password?.message}>
                    <PasswordInput
                        id="password"
                        autoComplete="new-password"
                        placeholder="At least 6 characters"
                        aria-invalid={!!errors.password}
                        {...register("password")}
                    />
                </Field>

                {errors.root && (
                    <p
                        role="alert"
                        className="flex items-center gap-2 rounded-lg bg-destructive/10 px-3 py-2 text-destructive"
                    >
                        <AlertCircleIcon className="size-4 shrink-0" />
                        {errors.root.message}
                    </p>
                )}

                <Button type="submit" size="lg" className="h-10 w-full text-sm" disabled={isSubmitting}>
                    {isSubmitting && <Loader2Icon className="animate-spin" />}
                    {isSubmitting ? "Creating account…" : "Create account"}
                </Button>
            </form>

            <p className="mt-6 text-center text-muted-foreground">
                Already have an account?{" "}
                <Link href="/auth/login" className="font-medium text-primary hover:underline">
                    Sign in
                </Link>
            </p>
        </>
    )
}
