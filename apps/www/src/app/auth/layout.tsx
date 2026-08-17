import Link from "next/link"
import { Wordmark } from "@/components/brand"
import { ThemeToggle } from "@/components/theme-toggle"

const highlights = [
    "One-to-one threads with read receipts",
    "Image sharing with instant previews",
    "Sessions secured by rotating refresh tokens",
]

export default function AuthLayout({ children }: LayoutProps<"/auth">) {
    return (
        <div className="grid min-h-dvh lg:grid-cols-2">
            {/* Form side */}
            <div className="flex flex-col">
                <header className="flex items-center justify-between px-6 py-5">
                    <Link href="/">
                        <Wordmark />
                    </Link>
                    <ThemeToggle />
                </header>

                <main className="flex flex-1 items-center justify-center px-6 pb-12">
                    <div className="w-full max-w-sm">{children}</div>
                </main>
            </div>

            {/* Brand side */}
            <aside className="relative hidden overflow-hidden bg-primary/5 lg:block">
                <div
                    aria-hidden
                    className="pointer-events-none absolute -top-24 -right-16 size-96 rounded-full bg-primary/20 blur-3xl"
                />
                <div className="relative flex h-full flex-col justify-center gap-10 px-14">
                    <blockquote className="max-w-md">
                        <p className="text-3xl font-semibold tracking-tight text-balance">
                            Every conversation, exactly where you left it.
                        </p>
                        <p className="mt-4 text-muted-foreground">
                            Ping keeps your threads in sync across devices so you can pick up mid-sentence.
                        </p>
                    </blockquote>

                    <ul className="space-y-3">
                        {highlights.map((item) => (
                            <li key={item} className="flex items-center gap-3">
                                <span className="flex size-5 items-center justify-center rounded-full bg-primary/15 text-primary">
                                    <svg viewBox="0 0 24 24" fill="none" className="size-3" aria-hidden>
                                        <path
                                            d="m5 13 4 4L19 7"
                                            stroke="currentColor"
                                            strokeWidth="2.5"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                        />
                                    </svg>
                                </span>
                                <span className="text-muted-foreground">{item}</span>
                            </li>
                        ))}
                    </ul>
                </div>
            </aside>
        </div>
    )
}
