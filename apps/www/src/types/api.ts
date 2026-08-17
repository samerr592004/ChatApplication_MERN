export type User = {
    id: string
    fullName: string
    email: string
    avatar: string
    about?: string | null
    lastSeenAt?: string | null
    isOnline?: boolean
}

export type Message = {
    id: string
    senderId: string
    receiverId: string
    content: string | null
    attachmentUrl: string | null
    readAt: string | null
    deliveredAt: string | null
    deletedAt: string | null
    createdAt: string
    updatedAt: string
}

export type Conversation = {
    /** The other participant in the 1:1 thread. */
    user: User
    lastMessage: Message | null
    unreadCount: number
}

/** A message that exists only on the client until the server confirms it. */
export type PendingMessage = Message & {
    pending?: boolean
    failed?: boolean
}
