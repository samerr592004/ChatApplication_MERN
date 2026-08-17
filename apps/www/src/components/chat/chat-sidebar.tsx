"use client"

import { LogOutIcon, PenSquareIcon, SearchIcon, SettingsIcon } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useMemo, useState } from "react"
import { toast } from "sonner"
import { Wordmark } from "@/components/brand"
import { ConversationList } from "@/components/chat/conversation-list"
import { NewChatDialog } from "@/components/chat/new-chat-dialog"
import { ThemeToggle } from "@/components/theme-toggle"
import { UserAvatar } from "@/components/user-avatar"
import { Button } from "@/components/ui/button"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { useAuth } from "@/hooks/use-auth"
import { useChat } from "@/hooks/use-chat"

export function ChatSidebar({
    activeId,
    onNavigate,
}: {
    activeId?: string
    onNavigate?: () => void
}) {
    const router = useRouter()
    const { user, logout } = useAuth()
    const { conversations, loading, error, live } = useChat()

    const [filter, setFilter] = useState("")
    const [newChatOpen, setNewChatOpen] = useState(false)

    const visible = useMemo(() => {
        const term = filter.trim().toLowerCase()
        if (!term) return conversations
        return conversations.filter(
            (c) =>
                c.user.fullName.toLowerCase().includes(term) ||
                c.user.email.toLowerCase().includes(term)
        )
    }, [conversations, filter])

    const handleLogout = async () => {
        await logout()
        toast.success("Signed out")
        router.replace("/auth/login")
    }

    return (
        <div className="flex h-full flex-col bg-sidebar">
            <header className="flex items-center justify-between gap-2 px-4 py-3.5">
                <Wordmark />
                <div className="flex items-center gap-0.5">
                    {!live && (
                        <span
                            title="Reconnecting — messages may be delayed"
                            className="mr-1 flex items-center gap-1.5 rounded-full bg-muted px-2 py-1 text-[0.6875rem] text-muted-foreground"
                        >
                            <span className="size-1.5 animate-pulse rounded-full bg-amber-500" />
                            Reconnecting
                        </span>
                    )}
                    <ThemeToggle />
                    <Button
                        variant="ghost"
                        size="icon-lg"
                        aria-label="New conversation"
                        onClick={() => setNewChatOpen(true)}
                    >
                        <PenSquareIcon />
                    </Button>
                </div>
            </header>

            <div className="px-3 pb-3">
                <div className="relative">
                    <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        value={filter}
                        onChange={(e) => setFilter(e.target.value)}
                        placeholder="Search conversations"
                        className="h-9 rounded-lg bg-background pl-9"
                    />
                </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto">
                {error && (
                    <p className="px-4 py-3 text-destructive">{error}</p>
                )}
                <ConversationList
                    conversations={visible}
                    loading={loading}
                    activeId={activeId}
                    currentUserId={user?.id ?? ""}
                    onNewChat={() => setNewChatOpen(true)}
                    onSelect={onNavigate}
                />
            </div>

            {user && (
                <footer className="border-t p-2">
                    <DropdownMenu>
                        <DropdownMenuTrigger
                            render={
                                <button
                                    type="button"
                                    className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition-colors hover:bg-muted"
                                />
                            }
                        >
                            <UserAvatar user={{ ...user, isOnline: true }} size="lg" showPresence />
                            <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm font-medium">{user.fullName}</span>
                                <span className="block truncate text-muted-foreground">{user.email}</span>
                            </span>
                        </DropdownMenuTrigger>

                        <DropdownMenuContent align="start" side="top" className="w-56">
                            <DropdownMenuItem render={<Link href="/settings" />}>
                                <SettingsIcon />
                                Profile & settings
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem variant="destructive" onClick={handleLogout}>
                                <LogOutIcon />
                                Sign out
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </footer>
            )}

            <NewChatDialog open={newChatOpen} onOpenChange={setNewChatOpen} />
        </div>
    )
}
