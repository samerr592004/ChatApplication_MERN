import { cn } from "@/lib/utils"

/** Three dots that rise in sequence — the usual "still writing" cue. */
export function TypingDots({ className }: { className?: string }) {
    return (
        <span className={cn("inline-flex items-center gap-0.5", className)} aria-hidden>
            {[0, 150, 300].map((delay) => (
                <span
                    key={delay}
                    className="size-1 animate-bounce rounded-full bg-current"
                    style={{ animationDelay: `${delay}ms`, animationDuration: "1s" }}
                />
            ))}
        </span>
    )
}

/** The bubble-shaped version that sits at the end of a thread. */
export function TypingBubble() {
    return (
        <div className="mb-3 flex w-full justify-start px-1">
            <div className="rounded-2xl rounded-bl-md bg-muted px-4 py-3 text-muted-foreground shadow-sm dark:bg-secondary">
                <TypingDots />
            </div>
        </div>
    )
}
