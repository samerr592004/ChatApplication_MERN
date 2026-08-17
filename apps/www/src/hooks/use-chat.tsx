"use client"

import { createContext, use, useCallback, useMemo, useState } from "react"
import { messageApi } from "@/lib/endpoints"
import { usePoll } from "@/hooks/use-poll"
import type { Conversation, Message, User } from "@/types/api"

type ChatState = {
    conversations: Conversation[]
    loading: boolean
    error: string | null
    refresh: () => Promise<void>
    /** Move a peer to the top of the list (used when a thread is opened from search). */
    ensureConversation: (user: User) => void
    /** Reflect a just-sent/received message in the sidebar without waiting for a poll. */
    applyMessage: (peerId: string, message: Message) => void
    clearUnread: (peerId: string) => void
}

const ChatContext = createContext<ChatState | null>(null)

const CONVERSATION_POLL_MS = 5_000

export function ChatProvider({ children }: { children: React.ReactNode }) {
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

    usePoll(() => void refresh(), CONVERSATION_POLL_MS, { immediate: true })

    const ensureConversation = useCallback((user: User) => {
        setConversations((prev) =>
            prev.some((c) => c.user.id === user.id)
                ? prev
                : [{ user, lastMessage: null, unreadCount: 0 }, ...prev]
        )
    }, [])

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
        () => ({ conversations, loading, error, refresh, ensureConversation, applyMessage, clearUnread }),
        [conversations, loading, error, refresh, ensureConversation, applyMessage, clearUnread]
    )

    return <ChatContext value={value}>{children}</ChatContext>
}

export function useChat() {
    const ctx = use(ChatContext)
    if (!ctx) throw new Error("useChat must be used inside <ChatProvider>")
    return ctx
}
