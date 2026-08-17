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
import { loginSchema, type Login } from "@/types/auth"

export default function LoginPage() {
    const router = useRouter()
    const { login } = useAuth()

    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
        setError,
    } = useForm<Login>({
        resolver: zodResolver(loginSchema),
        mode: "onTouched",
    })

    const onSubmit = async (values: Login) => {
        try {
            await login(values)
            router.replace("/home")
        } catch (err) {
            setError("root", { message: getApiErrorMessage(err, "Could not sign you in") })
        }
    }

    return (
        <>
            <div className="mb-8">
                <h1 className="text-2xl font-semibold tracking-tight">Welcome back</h1>
                <p className="mt-1.5 text-muted-foreground">
                    Sign in to pick up your conversations.
                </p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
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
                        autoComplete="current-password"
                        placeholder="••••••••"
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
                    {isSubmitting ? "Signing in…" : "Sign in"}
                </Button>
            </form>

            <p className="mt-6 text-center text-muted-foreground">
                New to Ping?{" "}
                <Link href="/auth/register" className="font-medium text-primary hover:underline">
                    Create an account
                </Link>
            </p>
        </>
    )
}
