"use client"

import { createContext, use, useCallback, useEffect, useMemo, useRef, useState } from "react"
import { RealtimeSocket } from "@/lib/socket"
import { useAuth } from "@/hooks/use-auth"
import type { ClientEvent, ServerEvent } from "@/types/realtime"

type SocketState = {
    connected: boolean
    subscribe: (listener: (event: ServerEvent) => void) => () => void
    send: (event: ClientEvent) => void
}

const SocketContext = createContext<SocketState | null>(null)

export function SocketProvider({ children }: { children: React.ReactNode }) {
    const { user } = useAuth()
    const [socket] = useState(() => new RealtimeSocket())
    const [connected, setConnected] = useState(false)

    /* One socket per signed-in session; signing out tears it down. */
    useEffect(() => {
        if (!user) return

        const unsubscribe = socket.onStatusChange(setConnected)
        socket.connect()

        // A tab woken from the background may have missed the close event.
        const onVisible = () => {
            if (document.visibilityState === "visible") socket.connect()
        }

        document.addEventListener("visibilitychange", onVisible)
        window.addEventListener("online", onVisible)

        return () => {
            document.removeEventListener("visibilitychange", onVisible)
            window.removeEventListener("online", onVisible)
            unsubscribe()
            socket.disconnect()
        }
    }, [user, socket])

    const subscribe = useCallback(
        (listener: (event: ServerEvent) => void) => socket.subscribe(listener),
        [socket]
    )

    const send = useCallback((event: ClientEvent) => socket.send(event), [socket])

    const value = useMemo<SocketState>(
        () => ({ connected, subscribe, send }),
        [connected, subscribe, send]
    )

    return <SocketContext value={value}>{children}</SocketContext>
}

export function useSocket() {
    const ctx = use(SocketContext)
    if (!ctx) throw new Error("useSocket must be used inside <SocketProvider>")
    return ctx
}

/** Subscribe to server events for as long as the component is mounted. */
export function useSocketEvent(handler: (event: ServerEvent) => void) {
    const { subscribe } = useSocket()
    const saved = useRef(handler)

    useEffect(() => {
        saved.current = handler
    })

    useEffect(() => subscribe((event) => saved.current(event)), [subscribe])
}
