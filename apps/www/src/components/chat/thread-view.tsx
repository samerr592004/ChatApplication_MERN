"use client"

import { AlertCircleIcon, Loader2Icon } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"
import { ChatHeader } from "@/components/chat/chat-header"
import { ContactDetails } from "@/components/chat/contact-details"
import { MessageInput } from "@/components/chat/message-input"
import { MessageList } from "@/components/chat/message-list"
import { useAuth } from "@/hooks/use-auth"
import { useThread } from "@/hooks/use-thread"

/** Mount this with `key={peerId}` — switching conversations resets the thread state. */
export function ThreadView({ peerId }: { peerId: string }) {
    const { user } = useAuth()
    const [detailsOpen, setDetailsOpen] = useState(false)

    const {
        peer,
        messages,
        loading,
        loadingMore,
        hasMore,
        error,
        peerTyping,
        send,
        remove,
        loadMore,
        notifyTyping,
    } = useThread(peerId)

    if (error && !peer) {
        return (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 px-8 text-center">
                <AlertCircleIcon className="size-6 text-destructive" />
                <p className="text-sm font-medium">{error}</p>
            </div>
        )
    }

    if (!peer || !user) {
        return (
            <div className="flex flex-1 items-center justify-center">
                <Loader2Icon className="size-5 animate-spin text-muted-foreground" />
                <span className="sr-only">Loading conversation</span>
            </div>
        )
    }

    return (
        <div className="flex h-dvh min-w-0 flex-1 flex-col">
            <ChatHeader peer={peer} typing={peerTyping} onOpenDetails={() => setDetailsOpen(true)} />

            <MessageList
                messages={messages}
                currentUserId={user.id}
                peer={peer}
                loading={loading}
                loadingMore={loadingMore}
                hasMore={hasMore}
                typing={peerTyping}
                onLoadMore={loadMore}
                onDelete={(id) => void remove(id).catch((err: Error) => toast.error(err.message))}
            />

            <MessageInput
                peerName={peer.fullName}
                onSend={(draft) => send(draft, user.id)}
                onTyping={notifyTyping}
            />

            <ContactDetails peer={peer} open={detailsOpen} onOpenChange={setDetailsOpen} />
        </div>
    )
}
