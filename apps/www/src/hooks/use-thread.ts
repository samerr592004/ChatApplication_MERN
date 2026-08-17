"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { messageApi, userApi } from "@/lib/endpoints"
import { getApiErrorMessage } from "@/lib/api"
import { usePoll } from "@/hooks/use-poll"
import { useChat } from "@/hooks/use-chat"
import type { Message, PendingMessage, User } from "@/types/api"

const PAGE_SIZE = 40
const MESSAGE_POLL_MS = 3_000

const byCreatedAt = (a: Message, b: Message) =>
    new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()

/** Server messages win; optimistic ones stay until a real message replaces them. */
const merge = (existing: PendingMessage[], incoming: Message[]): PendingMessage[] => {
    const map = new Map<string, PendingMessage>()
    for (const m of existing) map.set(m.id, m)
    for (const m of incoming) map.set(m.id, m)
    return [...map.values()].sort(byCreatedAt)
}

export function useThread(peerId: string) {
    const { applyMessage, clearUnread, ensureConversation } = useChat()

    const [peer, setPeer] = useState<User | null>(null)
    const [messages, setMessages] = useState<PendingMessage[]>([])
    const [loading, setLoading] = useState(true)
    const [loadingMore, setLoadingMore] = useState(false)
    const [hasMore, setHasMore] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const sending = useRef(0)

    /* peer profile — the view is keyed by peerId, so mounting is the reset */
    useEffect(() => {
        const controller = new AbortController()

        userApi
            .byId(peerId)
            .then((user) => {
                setPeer(user)
                ensureConversation(user)
            })
            .catch((err) => setError(getApiErrorMessage(err, "User not found")))

        return () => controller.abort()
    }, [peerId, ensureConversation])

    /* first page */
    useEffect(() => {
        const controller = new AbortController()

        messageApi
            .thread(peerId, { limit: PAGE_SIZE }, controller.signal)
            .then((page) => {
                setMessages(page.slice().sort(byCreatedAt))
                setHasMore(page.length === PAGE_SIZE)
                setError(null)
            })
            .catch((err) => {
                if (controller.signal.aborted) return
                setError(getApiErrorMessage(err, "Could not load messages"))
            })
            .finally(() => !controller.signal.aborted && setLoading(false))

        return () => controller.abort()
    }, [peerId])

    /* mark the thread read whenever it is open */
    useEffect(() => {
        messageApi.markRead(peerId).then(() => clearUnread(peerId)).catch(() => {})
    }, [peerId, clearUnread, messages.length])

    /* keep it fresh until websockets land */
    usePoll(() => {
        if (sending.current > 0) return
        messageApi
            .thread(peerId, { limit: PAGE_SIZE })
            .then((page) => setMessages((prev) => merge(prev, page)))
            .catch(() => {})
    }, MESSAGE_POLL_MS)

    const loadMore = useCallback(async () => {
        const oldest = messages.find((m) => !m.pending)
        if (!oldest || loadingMore || !hasMore) return

        setLoadingMore(true)
        try {
            const page = await messageApi.thread(peerId, { limit: PAGE_SIZE, before: oldest.createdAt })
            setMessages((prev) => merge(prev, page))
            setHasMore(page.length === PAGE_SIZE)
        } catch {
            /* the next scroll can retry */
        } finally {
            setLoadingMore(false)
        }
    }, [messages, peerId, loadingMore, hasMore])

    const send = useCallback(
        async (draft: { content?: string; attachmentUrl?: string }, currentUserId: string) => {
            const tempId = `temp-${crypto.randomUUID()}`
            const now = new Date().toISOString()

            const optimistic: PendingMessage = {
                id: tempId,
                senderId: currentUserId,
                receiverId: peerId,
                content: draft.content ?? null,
                attachmentUrl: draft.attachmentUrl ?? null,
                readAt: null,
                deliveredAt: null,
                deletedAt: null,
                createdAt: now,
                updatedAt: now,
                pending: true,
            }

            setMessages((prev) => [...prev, optimistic])
            sending.current += 1

            try {
                const saved = await messageApi.send(peerId, draft)
                setMessages((prev) => prev.map((m) => (m.id === tempId ? saved : m)))
                applyMessage(peerId, saved)
                return saved
            } catch (err) {
                setMessages((prev) =>
                    prev.map((m) => (m.id === tempId ? { ...m, pending: false, failed: true } : m))
                )
                throw new Error(getApiErrorMessage(err, "Message not sent"))
            } finally {
                sending.current -= 1
            }
        },
        [peerId, applyMessage]
    )

    const remove = useCallback(async (id: string) => {
        const snapshot = messages
        setMessages((prev) => prev.filter((m) => m.id !== id))
        try {
            await messageApi.remove(id)
        } catch (err) {
            setMessages(snapshot)
            throw new Error(getApiErrorMessage(err, "Could not delete message"))
        }
    }, [messages])

    return { peer, messages, loading, loadingMore, hasMore, error, send, remove, loadMore }
}
