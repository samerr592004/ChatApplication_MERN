'use client'

import { useParams } from "next/navigation"
import { ThreadView } from "@/components/chat/thread-view"

export default function ThreadPage() {
    const { userId } = useParams<{ userId: string }>()

    return <ThreadView key={userId} peerId={userId} />
}
