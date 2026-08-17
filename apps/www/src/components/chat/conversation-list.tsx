"use client"

import Link from "next/link"
import { CheckCheckIcon, ImageIcon, MessageSquarePlusIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { UserAvatar } from "@/components/user-avatar"
import { listTime } from "@/lib/format"
import { cn } from "@/lib/utils"
import type { Conversation } from "@/types/api"

type Props = {
    conversations: Conversation[]
    loading: boolean
    activeId?: string
    currentUserId: string
    onNewChat: () => void
    onSelect?: () => void
}

export function ConversationList({
    conversations,
    loading,
    activeId,
    currentUserId,
    onNewChat,
    onSelect,
}: Props) {
    if (loading) {
        return (
            <div className="space-y-1 p-2">
                {Array.from({ length: 7 }).map((_, i) => (
                    <div key={i} className="flex items-center gap-3 rounded-lg p-2">
                        <Skeleton className="size-10 rounded-full" />
                        <div className="flex-1 space-y-2">
                            <Skeleton className="h-3 w-2/5" />
                            <Skeleton className="h-3 w-4/5" />
                        </div>
                    </div>
                ))}
            </div>
        )
    }

    if (conversations.length === 0) {
        return (
            <div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
                <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
                    <MessageSquarePlusIcon className="size-5" />
                </span>
                <div>
                    <p className="text-sm font-medium">No conversations yet</p>
                    <p className="mt-1 text-muted-foreground">
                        Find someone and send the first message.
                    </p>
                </div>
                <Button size="lg" onClick={onNewChat}>
                    Start a chat
                </Button>
            </div>
        )
    }

    return (
        <ul className="space-y-0.5 p-2">
            {conversations.map(({ user, lastMessage, unreadCount }) => {
                const active = user.id === activeId
                const mine = lastMessage?.senderId === currentUserId

                return (
                    <li key={user.id}>
                        <Link
                            href={`/home/${user.id}`}
                            onClick={onSelect}
                            className={cn(
                                "flex items-center gap-3 rounded-lg px-2 py-2 transition-colors",
                                active ? "bg-primary/10" : "hover:bg-muted"
                            )}
                        >
                            <UserAvatar user={user} size="lg" showPresence />

                            <span className="min-w-0 flex-1">
                                <span className="flex items-baseline justify-between gap-2">
                                    <span
                                        className={cn(
                                            "truncate text-sm",
                                            active || unreadCount > 0 ? "font-semibold" : "font-medium"
                                        )}
                                    >
                                        {user.fullName}
                                    </span>
                                    {lastMessage && (
                                        <span className="shrink-0 text-[0.6875rem] text-muted-foreground">
                                            {listTime(lastMessage.createdAt)}
                                        </span>
                                    )}
                                </span>

                                <span className="mt-0.5 flex items-center gap-1.5">
                                    {mine && (
                                        <CheckCheckIcon
                                            className={cn(
                                                "size-3.5 shrink-0",
                                                lastMessage?.readAt ? "text-primary" : "text-muted-foreground"
                                            )}
                                        />
                                    )}
                                    <span
                                        className={cn(
                                            "truncate",
                                            unreadCount > 0 ? "text-foreground" : "text-muted-foreground"
                                        )}
                                    >
                                        {lastMessage
                                            ? lastMessage.content ?? "Photo"
                                            : "Say hello 👋"}
                                    </span>
                                    {!lastMessage?.content && lastMessage?.attachmentUrl && (
                                        <ImageIcon className="size-3.5 shrink-0 text-muted-foreground" />
                                    )}
                                    {unreadCount > 0 && (
                                        <span className="ml-auto flex h-4 min-w-4 shrink-0 items-center justify-center rounded-full bg-primary px-1 text-[0.625rem] font-semibold text-primary-foreground">
                                            {unreadCount > 99 ? "99+" : unreadCount}
                                        </span>
                                    )}
                                </span>
                            </span>
                        </Link>
                    </li>
                )
            })}
        </ul>
    )
}
