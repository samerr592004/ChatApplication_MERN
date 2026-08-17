import { cn } from "@/lib/utils"

/** The Ping mark: a chat bubble with a signal dot. */
export function Logo({ className }: { className?: string }) {
    return (
        <span
            className={cn(
                "relative inline-flex size-8 items-center justify-center rounded-[0.7rem] bg-primary text-primary-foreground shadow-sm",
                className
            )}
        >
            <svg viewBox="0 0 24 24" fill="none" className="size-1/2" aria-hidden>
                <path
                    d="M12 3c4.97 0 9 3.36 9 7.5S16.97 18 12 18a10.6 10.6 0 0 1-2.6-.32L4.5 19.5l1.13-3.4C4 14.76 3 12.75 3 10.5 3 6.36 7.03 3 12 3Z"
                    fill="currentColor"
                />
            </svg>
        </span>
    )
}

export function Wordmark({ className }: { className?: string }) {
    return (
        <span className={cn("flex items-center gap-2", className)}>
            <Logo />
            <span className="text-base font-semibold tracking-tight">Ping</span>
        </span>
    )
}
