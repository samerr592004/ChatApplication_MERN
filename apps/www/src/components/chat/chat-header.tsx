"use client"

import { ArrowLeftIcon, InfoIcon } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { UserAvatar } from "@/components/user-avatar"
import { lastSeen } from "@/lib/format"
import type { User } from "@/types/api"

export function ChatHeader({ peer, onOpenDetails }: { peer: User; onOpenDetails: () => void }) {
    return (
        <header className="flex h-16 shrink-0 items-center gap-3 border-b bg-background/80 px-3 backdrop-blur-sm sm:px-4">
            <Button
                variant="ghost"
                size="icon-lg"
                aria-label="Back to conversations"
                className="md:hidden"
                render={<Link href="/home" />}
            >
                <ArrowLeftIcon />
            </Button>

            <button
                type="button"
                onClick={onOpenDetails}
                className="flex min-w-0 flex-1 items-center gap-3 rounded-lg py-1 text-left"
            >
                <UserAvatar user={peer} className="size-10" showPresence />
                <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold">{peer.fullName}</span>
                    <span className="block truncate text-muted-foreground">{lastSeen(peer)}</span>
                </span>
            </button>

            <Button variant="ghost" size="icon-lg" aria-label="Contact details" onClick={onOpenDetails}>
                <InfoIcon />
            </Button>
        </header>
    )
}
