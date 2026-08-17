"use client"

import { createContext, use, useCallback, useMemo, useState } from "react"
import { messageApi } from "@/lib/endpoints"
import { usePoll } from "@/hooks/use-poll"
import { useSocket, useSocketEvent } from "@/hooks/use-socket"
import { useAuth } from "@/hooks/use-auth"
import type { Conversation, Message, User } from "@/types/api"

type ChatState = {
    conversations: Conversation[]
    loading: boolean
    error: string | null
    /** True while the websocket is live; false means the list is on its fallback poll. */
    live: boolean
    refresh: () => Promise<void>
    /** Move a peer to the top of the list (used when a thread is opened from search). */
    ensureConversation: (user: User) => void
    applyMessage: (peerId: string, message: Message) => void
    clearUnread: (peerId: string) => void
}

const ChatContext = createContext<ChatState | null>(null)

/** Only used when the socket is down — otherwise the server pushes every change. */
const FALLBACK_POLL_MS = 15_000

export function ChatProvider({ children }: { children: React.ReactNode }) {
    const { user } = useAuth()
    const { connected } = useSocket()

    const [conversations, setConversations] = useState<Conversation[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    const refresh = useCallback(async () => {
        try {
            setConversations(await messageApi.conversations())
            setError(null)
        } catch {
            setError("Could not load conversations")
        } finally {
            setLoading(false)
        }
    }, [])

    // Loads once on mount, then keeps polling only while the socket is down.
    usePoll(() => void refresh(), FALLBACK_POLL_MS, { immediate: true, enabled: !connected })

    // A reconnect may have missed events, so resync when the socket comes back.
    useSocketEvent(
        useCallback(
            (event) => {
                if (!user) return

                switch (event.type) {
                    case "ready":
                        void refresh()
                        break

                    case "message:new": {
                        const { message } = event
                        const peerId = message.senderId === user.id ? message.receiverId : message.senderId
                        const incoming = message.receiverId === user.id

                        // First message from someone new — fetch the row rather than invent it.
                        if (!conversations.some((c) => c.user.id === peerId)) {
                            void refresh()
                            break
                        }

                        setConversations((prev) => {
                            const index = prev.findIndex((c) => c.user.id === peerId)
                            if (index === -1) return prev

                            const current = prev[index]!
                            const updated: Conversation = {
                                ...current,
                                lastMessage: message,
                                unreadCount: incoming ? current.unreadCount + 1 : current.unreadCount,
                            }

                            return [updated, ...prev.filter((_, i) => i !== index)]
                        })
                        break
                    }

                    case "message:read": {
                        // My own read clears the badge; the peer's read updates my ticks.
                        const peerId = event.readerId === user.id ? event.peerId : event.readerId

                        setConversations((prev) =>
                            prev.map((c) => {
                                if (c.user.id !== peerId) return c

                                const mineWasRead =
                                    event.readerId !== user.id && c.lastMessage?.senderId === user.id

                                return {
                                    ...c,
                                    unreadCount: event.readerId === user.id ? 0 : c.unreadCount,
                                    lastMessage:
                                        mineWasRead && c.lastMessage
                                            ? { ...c.lastMessage, readAt: event.readAt }
                                            : c.lastMessage,
                                }
                            })
                        )
                        break
                    }

                    case "message:delivered": {
                        setConversations((prev) =>
                            prev.map((c) =>
                                c.user.id === event.recipientId && c.lastMessage?.senderId === user.id
                                    ? {
                                        ...c,
                                        lastMessage: { ...c.lastMessage, deliveredAt: event.deliveredAt },
                                    }
                                    : c
                            )
                        )
                        break
                    }

                    case "message:deleted": {
                        const peerId = event.senderId === user.id ? event.receiverId : event.senderId
                        const affected = conversations.find((c) => c.user.id === peerId)

                        // The row's preview just vanished; ask for the one behind it.
                        if (affected?.lastMessage?.id === event.id) void refresh()
                        break
                    }

                    case "presence": {
                        setConversations((prev) =>
                            prev.map((c) =>
                                c.user.id === event.userId
                                    ? {
                                        ...c,
                                        user: {
                                            ...c.user,
                                            isOnline: event.isOnline,
                                            lastSeenAt: event.lastSeenAt,
                                        },
                                    }
                                    : c
                            )
                        )
                        break
                    }
                }
            },
            [user, refresh, conversations]
        )
    )

    const ensureConversation = useCallback((user: User) => {
        setConversations((prev) =>
            prev.some((c) => c.user.id === user.id)
                ? prev
                : [{ user, lastMessage: null, unreadCount: 0 }, ...prev]
        )
    }, [])

    /** Fallback for when the socket is down: reflect a sent message locally. */
    const applyMessage = useCallback((peerId: string, message: Message) => {
        setConversations((prev) => {
            const index = prev.findIndex((c) => c.user.id === peerId)
            if (index === -1) return prev

            const updated = { ...prev[index]!, lastMessage: message }
            return [updated, ...prev.filter((_, i) => i !== index)]
        })
    }, [])

    const clearUnread = useCallback((peerId: string) => {
        setConversations((prev) =>
            prev.map((c) => (c.user.id === peerId ? { ...c, unreadCount: 0 } : c))
        )
    }, [])

    const value = useMemo<ChatState>(
        () => ({
            conversations,
            loading,
            error,
            live: connected,
            refresh,
            ensureConversation,
            applyMessage,
            clearUnread,
        }),
        [
            conversations,
            loading,
            error,
            connected,
            refresh,
            ensureConversation,
            applyMessage,
            clearUnread,
        ]
    )

    return <ChatContext value={value}>{children}</ChatContext>
}

export function useChat() {
    const ctx = use(ChatContext)
    if (!ctx) throw new Error("useChat must be used inside <ChatProvider>")
    return ctx
}
