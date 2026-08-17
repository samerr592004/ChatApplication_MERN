"use client"

import { Loader2Icon } from "lucide-react"
import { useEffect, useLayoutEffect, useRef } from "react"
import { MessageBubble } from "@/components/chat/message-bubble"
import { TypingBubble } from "@/components/chat/typing-indicator"
import { Skeleton } from "@/components/ui/skeleton"
import { UserAvatar } from "@/components/user-avatar"
import { messageDay } from "@/lib/format"
import { cn } from "@/lib/utils"
import type { PendingMessage, User } from "@/types/api"

type Props = {
    messages: PendingMessage[]
    currentUserId: string
    peer: User
    loading: boolean
    loadingMore: boolean
    hasMore: boolean
    typing: boolean
    onLoadMore: () => void
    onDelete: (id: string) => void
}

const GROUP_WINDOW_MS = 5 * 60 * 1000

export function MessageList({
    messages,
    currentUserId,
    peer,
    loading,
    loadingMore,
    hasMore,
    typing,
    onLoadMore,
    onDelete,
}: Props) {
    const scroller = useRef<HTMLDivElement>(null)
    const bottom = useRef<HTMLDivElement>(null)
    const pinned = useRef(true)
    const lastId = messages.at(-1)?.id

    /* Track whether the user is reading history — never yank them to the bottom if so. */
    useEffect(() => {
        const el = scroller.current
        if (!el) return

        const onScroll = () => {
            pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < 120
            if (el.scrollTop < 80 && hasMore && !loadingMore) onLoadMore()
        }

        el.addEventListener("scroll", onScroll, { passive: true })
        return () => el.removeEventListener("scroll", onScroll)
    }, [hasMore, loadingMore, onLoadMore])

    useLayoutEffect(() => {
        if (pinned.current) bottom.current?.scrollIntoView({ block: "end" })
    }, [lastId, loading, typing])

    if (loading) {
        return (
            <div className="flex-1 space-y-4 overflow-hidden p-6">
                {[70, 45, 60, 35, 55].map((width, i) => (
                    <div key={i} className={cn("flex", i % 2 ? "justify-end" : "justify-start")}>
                        <Skeleton className="h-10 rounded-2xl" style={{ width: `${width}%` }} />
                    </div>
                ))}
            </div>
        )
    }

    return (
        <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto px-3 py-4 sm:px-6">
            {loadingMore && (
                <div className="flex justify-center py-3 text-muted-foreground">
                    <Loader2Icon className="size-4 animate-spin" />
                </div>
            )}

            {!hasMore && (
                <div className="mx-auto mb-8 flex max-w-sm flex-col items-center gap-3 pt-6 text-center">
                    <UserAvatar user={peer} className="size-16" />
                    <div>
                        <p className="text-sm font-semibold">{peer.fullName}</p>
                        <p className="text-muted-foreground">{peer.email}</p>
                    </div>
                    <p className="text-muted-foreground">
                        This is the beginning of your conversation. Messages are private between the two
                        of you.
                    </p>
                </div>
            )}

            {messages.map((message, index) => {
                const previous = messages[index - 1]
                const next = messages[index + 1]
                const mine = message.senderId === currentUserId

                const newDay =
                    !previous || messageDay(previous.createdAt) !== messageDay(message.createdAt)

                const tail =
                    !next ||
                    next.senderId !== message.senderId ||
                    messageDay(next.createdAt) !== messageDay(message.createdAt) ||
                    new Date(next.createdAt).getTime() - new Date(message.createdAt).getTime() >
                        GROUP_WINDOW_MS

                return (
                    <div key={message.id}>
                        {newDay && (
                            <div className="my-4 flex items-center gap-3">
                                <span className="h-px flex-1 bg-border" />
                                <span className="rounded-full bg-muted px-2.5 py-1 text-[0.6875rem] font-medium text-muted-foreground">
                                    {messageDay(message.createdAt)}
                                </span>
                                <span className="h-px flex-1 bg-border" />
                            </div>
                        )}
                        <MessageBubble message={message} mine={mine} tail={tail} onDelete={onDelete} />
                    </div>
                )
            })}

            {typing && <TypingBubble />}

            <div ref={bottom} />
        </div>
    )
}
