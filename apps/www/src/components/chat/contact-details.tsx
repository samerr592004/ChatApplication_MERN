"use client"

import { AtSignIcon, CircleDotIcon } from "lucide-react"
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
} from "@/components/ui/sheet"
import { UserAvatar } from "@/components/user-avatar"
import { lastSeen } from "@/lib/format"
import type { User } from "@/types/api"

export function ContactDetails({
    peer,
    open,
    onOpenChange,
}: {
    peer: User
    open: boolean
    onOpenChange: (open: boolean) => void
}) {
    return (
        <Sheet open={open} onOpenChange={onOpenChange}>
            <SheetContent side="right" className="gap-0">
                <SheetHeader className="items-center gap-3 border-b p-6 text-center">
                    <UserAvatar user={peer} className="size-20" showPresence />
                    <SheetTitle className="text-base">{peer.fullName}</SheetTitle>
                    <SheetDescription>{peer.about || "No status yet."}</SheetDescription>
                </SheetHeader>

                <dl className="divide-y">
                    <div className="flex items-center gap-3 px-6 py-4">
                        <AtSignIcon className="size-4 text-muted-foreground" />
                        <div>
                            <dt className="text-muted-foreground">Email</dt>
                            <dd className="text-sm">{peer.email}</dd>
                        </div>
                    </div>
                    <div className="flex items-center gap-3 px-6 py-4">
                        <CircleDotIcon className="size-4 text-muted-foreground" />
                        <div>
                            <dt className="text-muted-foreground">Availability</dt>
                            <dd className="text-sm">{lastSeen(peer)}</dd>
                        </div>
                    </div>
                </dl>
            </SheetContent>
        </Sheet>
    )
}
