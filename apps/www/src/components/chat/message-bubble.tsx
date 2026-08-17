"use client"

import { AlertCircleIcon, CheckCheckIcon, CheckIcon, ClockIcon, Trash2Icon } from "lucide-react"
import Image from "next/image"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { messageTime } from "@/lib/format"
import { cn } from "@/lib/utils"
import type { PendingMessage } from "@/types/api"

type Props = {
    message: PendingMessage
    mine: boolean
    /** Last bubble of a same-sender run — gets the timestamp and the squared corner. */
    tail: boolean
    onDelete: (id: string) => void
}

export function MessageBubble({ message, mine, tail, onDelete }: Props) {
    const body = (
        <div
            className={cn(
                "group/bubble relative max-w-[min(34rem,78%)] rounded-2xl px-3 py-2 text-sm leading-relaxed shadow-sm transition-opacity",
                mine
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-foreground dark:bg-secondary",
                mine && tail && "rounded-br-md",
                !mine && tail && "rounded-bl-md",
                message.pending && "opacity-70",
                message.failed && "ring-1 ring-destructive"
            )}
        >
            {message.attachmentUrl && (
                <a
                    href={message.attachmentUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mb-1 block overflow-hidden rounded-xl"
                >
                    <Image
                        src={message.attachmentUrl}
                        alt="Attachment"
                        width={480}
                        height={480}
                        unoptimized
                        className="h-auto max-h-80 w-full max-w-80 object-cover"
                    />
                </a>
            )}

            {message.content && <p className="break-words whitespace-pre-wrap">{message.content}</p>}

            <span
                className={cn(
                    "mt-1 flex items-center justify-end gap-1 text-[0.625rem]",
                    mine ? "text-primary-foreground/70" : "text-muted-foreground"
                )}
            >
                {messageTime(message.createdAt)}
                {mine &&
                    (message.failed ? (
                        <AlertCircleIcon className="size-3 text-destructive" />
                    ) : message.pending ? (
                        <ClockIcon className="size-3" />
                    ) : message.readAt ? (
                        <CheckCheckIcon className="size-3" />
                    ) : (
                        <CheckIcon className="size-3" />
                    ))}
            </span>
        </div>
    )

    return (
        <div
            className={cn(
                "flex w-full items-end gap-2 px-1",
                mine ? "justify-end" : "justify-start",
                tail ? "mb-3" : "mb-0.5"
            )}
        >
            {mine && !message.pending ? (
                <DropdownMenu>
                    <DropdownMenuTrigger
                        render={<button type="button" className="contents text-left" />}
                    >
                        {body}
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-40">
                        <DropdownMenuItem variant="destructive" onClick={() => onDelete(message.id)}>
                            <Trash2Icon />
                            Delete message
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            ) : (
                body
            )}
        </div>
    )
}
