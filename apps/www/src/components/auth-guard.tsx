"use client"

import { Loader2Icon } from "lucide-react"
import { useRouter } from "next/navigation"
import { useEffect } from "react"
import { useAuth } from "@/hooks/use-auth"

/** Client-side gate: the session cookie is httpOnly on the API origin, so only the API can vouch for it. */
export function AuthGuard({ children }: { children: React.ReactNode }) {
    const { user, loading } = useAuth()
    const router = useRouter()

    useEffect(() => {
        if (!loading && !user) router.replace("/auth/login")
    }, [loading, user, router])

    if (loading || !user) {
        return (
            <div className="flex min-h-dvh items-center justify-center">
                <Loader2Icon className="size-5 animate-spin text-muted-foreground" />
                <span className="sr-only">Loading</span>
            </div>
        )
    }

    return <>{children}</>
}
