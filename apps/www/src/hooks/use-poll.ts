"use client"

import { useEffect, useRef } from "react"

type Options = {
    /** Run `fn` once as soon as the hook mounts, instead of waiting a full interval. */
    immediate?: boolean
    enabled?: boolean
}

/**
 * Calls `fn` on an interval, but only while the tab is visible.
 *
 * This is the stand-in for a realtime transport: once the server exposes a
 * websocket (`/ws`), replace the `usePoll` calls with socket subscriptions and
 * the rest of the UI keeps working unchanged.
 */
export function usePoll(fn: () => void, intervalMs: number, options: Options = {}) {
    const { immediate = false, enabled = true } = options
    const saved = useRef(fn)

    useEffect(() => {
        saved.current = fn
    })

    useEffect(() => {
        if (!enabled) return

        let timer: ReturnType<typeof setInterval> | null = null

        const stop = () => {
            if (timer) clearInterval(timer)
            timer = null
        }

        const start = () => {
            stop()
            timer = setInterval(() => saved.current(), intervalMs)
        }

        const onVisibility = () => {
            if (document.visibilityState === "visible") {
                saved.current()
                start()
            } else {
                stop()
            }
        }

        if (document.visibilityState === "visible") {
            if (immediate) saved.current()
            start()
        }
        document.addEventListener("visibilitychange", onVisibility)

        return () => {
            stop()
            document.removeEventListener("visibilitychange", onVisibility)
        }
    }, [intervalMs, enabled, immediate])
}
