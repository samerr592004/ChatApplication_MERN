"use client"

import { MoonIcon, SunIcon } from "lucide-react"
import { useTheme } from "next-themes"
import { Button } from "@/components/ui/button"

/**
 * The icons swap with CSS rather than with mount state, so the button renders
 * identically on the server and the client — no hydration flash, no effect.
 */
export function ThemeToggle({ className }: { className?: string }) {
    const { resolvedTheme, setTheme } = useTheme()

    return (
        <Button
            variant="ghost"
            size="icon-lg"
            className={className}
            aria-label="Toggle theme"
            onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
        >
            <SunIcon className="hidden dark:block" />
            <MoonIcon className="block dark:hidden" />
        </Button>
    )
}
