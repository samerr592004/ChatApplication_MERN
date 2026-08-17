"use client"

import { Loader2Icon, SearchIcon } from "lucide-react"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { UserAvatar } from "@/components/user-avatar"
import { useChat } from "@/hooks/use-chat"
import { userApi } from "@/lib/endpoints"
import type { User } from "@/types/api"

export function NewChatDialog({
    open,
    onOpenChange,
}: {
    open: boolean
    onOpenChange: (open: boolean) => void
}) {
    const router = useRouter()
    const { ensureConversation } = useChat()

    const [query, setQuery] = useState("")
    const [results, setResults] = useState<User[]>([])
    const [searching, setSearching] = useState(false)
    const [failed, setFailed] = useState(false)

    const term = query.trim()

    /* Debounced search; an empty box shows nothing rather than stale hits. */
    useEffect(() => {
        if (!open || !term) return

        const controller = new AbortController()

        const timer = setTimeout(() => {
            setSearching(true)
            userApi
                .search(term, controller.signal)
                .then((users) => {
                    setResults(users)
                    setFailed(false)
                })
                .catch(() => !controller.signal.aborted && setFailed(true))
                .finally(() => !controller.signal.aborted && setSearching(false))
        }, 250)

        return () => {
            controller.abort()
            clearTimeout(timer)
        }
    }, [term, open])

    const handleOpenChange = (next: boolean) => {
        if (!next) {
            setQuery("")
            setResults([])
            setFailed(false)
            setSearching(false)
        }
        onOpenChange(next)
    }

    const openThread = (user: User) => {
        ensureConversation(user)
        handleOpenChange(false)
        router.push(`/home/${user.id}`)
    }

    const visible = term ? results : []

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle className="text-sm">New conversation</DialogTitle>
                    <DialogDescription>Search people by name or email address.</DialogDescription>
                </DialogHeader>

                <div className="relative">
                    <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        autoFocus
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search people…"
                        className="h-10 pl-9"
                    />
                </div>

                <div className="max-h-72 min-h-24 overflow-y-auto">
                    {searching && (
                        <div className="flex items-center justify-center gap-2 py-8 text-muted-foreground">
                            <Loader2Icon className="size-4 animate-spin" /> Searching…
                        </div>
                    )}

                    {!searching && failed && (
                        <p className="py-8 text-center text-destructive">Search failed. Try again.</p>
                    )}

                    {!searching && !failed && term && visible.length === 0 && (
                        <p className="py-8 text-center text-muted-foreground">
                            No people match “{term}”.
                        </p>
                    )}

                    {!searching &&
                        visible.map((user) => (
                            <button
                                key={user.id}
                                type="button"
                                onClick={() => openThread(user)}
                                className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition-colors hover:bg-muted"
                            >
                                <UserAvatar user={user} size="lg" showPresence />
                                <span className="min-w-0">
                                    <span className="block truncate text-sm font-medium">{user.fullName}</span>
                                    <span className="block truncate text-muted-foreground">{user.email}</span>
                                </span>
                            </button>
                        ))}
                </div>
            </DialogContent>
        </Dialog>
    )
}
