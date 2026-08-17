'use client'

import { ArrowLeftIcon, CameraIcon, Loader2Icon, LogOutIcon } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { toast } from "sonner"
import { AuthGuard } from "@/components/auth-guard"
import { Field } from "@/components/auth/field"
import { ThemeToggle } from "@/components/theme-toggle"
import { UserAvatar } from "@/components/user-avatar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { useAuth } from "@/hooks/use-auth"
import { getApiErrorMessage } from "@/lib/api"
import { userApi } from "@/lib/endpoints"
import { updateProfileSchema, type UpdateProfile } from "@/types/auth"

const MAX_AVATAR_BYTES = 5 * 1024 * 1024

function SettingsForm() {
    const router = useRouter()
    const { user, setUser, logout } = useAuth()
    const fileInput = useRef<HTMLInputElement>(null)
    const [uploading, setUploading] = useState(false)

    const {
        register,
        handleSubmit,
        reset,
        formState: { errors, isSubmitting, isDirty },
    } = useForm<UpdateProfile>({
        resolver: zodResolver(updateProfileSchema),
        mode: "onTouched",
        defaultValues: { fullName: user?.fullName ?? "", about: user?.about ?? "" },
    })

    useEffect(() => {
        if (user) reset({ fullName: user.fullName, about: user.about ?? "" })
    }, [user, reset])

    if (!user) return null

    const onSubmit = async (values: UpdateProfile) => {
        try {
            setUser(await userApi.updateProfile(values))
            toast.success("Profile updated")
        } catch (err) {
            toast.error(getApiErrorMessage(err, "Could not save your profile"))
        }
    }

    const onPickAvatar = async (file: File | undefined) => {
        if (!file) return

        if (!file.type.startsWith("image/")) return toast.error("Choose an image file")
        if (file.size > MAX_AVATAR_BYTES) return toast.error("Images must be 5 MB or smaller")

        setUploading(true)
        try {
            setUser(await userApi.uploadAvatar(file))
            toast.success("Photo updated")
        } catch (err) {
            toast.error(getApiErrorMessage(err, "Upload failed"))
        } finally {
            setUploading(false)
            if (fileInput.current) fileInput.current.value = ""
        }
    }

    const handleLogout = async () => {
        await logout()
        router.replace("/auth/login")
    }

    return (
        <div className="mx-auto min-h-dvh w-full max-w-2xl px-6 py-8">
            <header className="mb-8 flex items-center justify-between">
                <Button variant="ghost" size="lg" render={<Link href="/home" />}>
                    <ArrowLeftIcon />
                    Back to chats
                </Button>
                <ThemeToggle />
            </header>

            <h1 className="text-2xl font-semibold tracking-tight">Profile & settings</h1>
            <p className="mt-1.5 text-muted-foreground">
                This is what other people see when you message them.
            </p>

            <section className="mt-8 flex items-center gap-5 rounded-2xl border bg-card p-5">
                <div className="relative">
                    <UserAvatar user={user} className="size-20" />
                    <input
                        ref={fileInput}
                        type="file"
                        accept="image/*"
                        hidden
                        onChange={(e) => onPickAvatar(e.target.files?.[0])}
                    />
                    <Button
                        size="icon-sm"
                        aria-label="Change photo"
                        className="absolute -right-1 -bottom-1 rounded-full"
                        disabled={uploading}
                        onClick={() => fileInput.current?.click()}
                    >
                        {uploading ? <Loader2Icon className="animate-spin" /> : <CameraIcon />}
                    </Button>
                </div>
                <div>
                    <p className="text-sm font-medium">{user.fullName}</p>
                    <p className="text-muted-foreground">{user.email}</p>
                    <p className="mt-2 text-muted-foreground">JPG, PNG or GIF — up to 5 MB.</p>
                </div>
            </section>

            <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
                <Field label="Full name" htmlFor="fullName" error={errors.fullName?.message}>
                    <Input id="fullName" className="h-10" aria-invalid={!!errors.fullName} {...register("fullName")} />
                </Field>

                <Field label="About" htmlFor="about" error={errors.about?.message}>
                    <Textarea
                        id="about"
                        rows={3}
                        placeholder="Tell people what you're up to"
                        aria-invalid={!!errors.about}
                        {...register("about")}
                    />
                </Field>

                <Button type="submit" size="lg" className="h-10 text-sm" disabled={isSubmitting || !isDirty}>
                    {isSubmitting && <Loader2Icon className="animate-spin" />}
                    Save changes
                </Button>
            </form>

            <section className="mt-10 flex items-center justify-between rounded-2xl border p-5">
                <div>
                    <p className="text-sm font-medium">Sign out</p>
                    <p className="text-muted-foreground">Ends this session on this device.</p>
                </div>
                <Button variant="destructive" size="lg" onClick={handleLogout}>
                    <LogOutIcon />
                    Sign out
                </Button>
            </section>
        </div>
    )
}

export default function SettingsPage() {
    return (
        <AuthGuard>
            <SettingsForm />
        </AuthGuard>
    )
}
