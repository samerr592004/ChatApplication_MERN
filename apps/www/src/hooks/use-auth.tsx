"use client"

import { createContext, use, useCallback, useEffect, useMemo, useState } from "react"
import { authApi, userApi } from "@/lib/endpoints"
import type { User } from "@/types/api"
import type { Login, Register } from "@/types/auth"

type AuthState = {
    user: User | null
    /** True until the initial `GET /user/` settles — guards render a spinner on it. */
    loading: boolean
    login: (values: Login) => Promise<void>
    register: (values: Register) => Promise<void>
    logout: () => Promise<void>
    setUser: (user: User) => void
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = useState<User | null>(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        let alive = true

        userApi
            .me()
            .then((me) => alive && setUser(me))
            .catch(() => alive && setUser(null))
            .finally(() => alive && setLoading(false))

        return () => {
            alive = false
        }
    }, [])

    const login = useCallback(async (values: Login) => {
        setUser(await authApi.login(values))
    }, [])

    const register = useCallback(async (values: Register) => {
        setUser(await authApi.register(values))
    }, [])

    const logout = useCallback(async () => {
        try {
            await authApi.logout()
        } finally {
            setUser(null)
        }
    }, [])

    const value = useMemo<AuthState>(
        () => ({ user, loading, login, register, logout, setUser }),
        [user, loading, login, register, logout]
    )

    return <AuthContext value={value}>{children}</AuthContext>
}

export function useAuth() {
    const ctx = use(AuthContext)
    if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>")
    return ctx
}
