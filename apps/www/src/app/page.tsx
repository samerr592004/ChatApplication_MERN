import { ArrowRightIcon, ImageIcon, LockIcon, ZapIcon } from "lucide-react"
import Link from "next/link"
import { Wordmark } from "@/components/brand"
import { ThemeToggle } from "@/components/theme-toggle"
import { Button } from "@/components/ui/button"

const features = [
    {
        icon: ZapIcon,
        title: "Instant delivery",
        body: "Messages land the moment you hit enter, with delivery and read receipts you can trust.",
    },
    {
        icon: ImageIcon,
        title: "Share more than words",
        body: "Drop images straight into a thread — previews render inline, originals stay intact.",
    },
    {
        icon: LockIcon,
        title: "Private by default",
        body: "Sessions are protected with rotating refresh tokens and httpOnly cookies.",
    },
]

export default function LandingPage() {
    return (
        <div className="flex min-h-dvh flex-col">
            <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-5">
                <Wordmark />
                <div className="flex items-center gap-2">
                    <ThemeToggle />
                    <Button variant="ghost" size="lg" render={<Link href="/auth/login" />}>
                        Sign in
                    </Button>
                    <Button size="lg" render={<Link href="/auth/register" />}>
                        Get started
                    </Button>
                </div>
            </header>

            <main className="flex-1">
                <section className="relative overflow-hidden">
                    <div
                        aria-hidden
                        className="pointer-events-none absolute inset-x-0 -top-40 mx-auto h-80 max-w-3xl rounded-full bg-primary/20 blur-3xl"
                    />
                    <div className="relative mx-auto max-w-3xl px-6 pt-20 pb-16 text-center sm:pt-28">
                        <span className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-muted-foreground">
                            <span className="size-1.5 rounded-full bg-emerald-500" />
                            Now in early access
                        </span>

                        <h1 className="mt-6 text-4xl font-semibold tracking-tight text-balance sm:text-6xl">
                            Conversations that keep up with you
                        </h1>

                        <p className="mx-auto mt-5 max-w-xl text-base text-pretty text-muted-foreground sm:text-lg">
                            Ping is a clean, fast one-to-one messenger. No noise, no clutter — just the
                            people you actually want to talk to.
                        </p>

                        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                            <Button size="lg" className="h-10 px-5 text-sm" render={<Link href="/auth/register" />}>
                                Create your account
                                <ArrowRightIcon />
                            </Button>
                            <Button
                                size="lg"
                                variant="outline"
                                className="h-10 px-5 text-sm"
                                render={<Link href="/auth/login" />}
                            >
                                I already have one
                            </Button>
                        </div>
                    </div>
                </section>

                <section className="mx-auto grid max-w-5xl gap-4 px-6 pb-24 sm:grid-cols-3">
                    {features.map(({ icon: Icon, title, body }) => (
                        <div key={title} className="rounded-2xl border bg-card p-5">
                            <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                <Icon className="size-4" />
                            </span>
                            <h2 className="mt-4 text-sm font-semibold">{title}</h2>
                            <p className="mt-1.5 text-muted-foreground">{body}</p>
                        </div>
                    ))}
                </section>
            </main>

            <footer className="border-t">
                <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5 text-muted-foreground">
                    <span>© {new Date().getFullYear()} Ping</span>
                    <Link href="/auth/login" className="hover:text-foreground">
                        Sign in
                    </Link>
                </div>
            </footer>
        </div>
    )
}
