import { MessagesSquareIcon } from "lucide-react"

export default function HomePage() {
    return (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 px-8 text-center">
            <span className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <MessagesSquareIcon className="size-6" />
            </span>
            <div className="max-w-sm">
                <h1 className="text-lg font-semibold tracking-tight">Your messages</h1>
                <p className="mt-1.5 text-muted-foreground">
                    Pick a conversation from the list, or start a new one to send your first message.
                </p>
            </div>
        </div>
    )
}
