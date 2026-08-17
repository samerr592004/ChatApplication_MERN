/** How recently a user must have been seen to count as online. */
export const ONLINE_WINDOW_MS = 2 * 60 * 1000

/** Minimum gap between two `last_seen_at` writes for the same user. */
const TOUCH_INTERVAL_MS = 60 * 1000

const lastWriteAt = new Map<string, number>()

/**
 * Returns true when this request should persist a new `last_seen_at`.
 *
 * The map is per-process — with several server instances each one writes at
 * most once a minute per user, which is still cheap. Move it to Redis if the
 * write volume ever matters.
 */
export const touchPresence = (userId: string): boolean => {
    const now = Date.now()
    const previous = lastWriteAt.get(userId)

    if (previous && now - previous < TOUCH_INTERVAL_MS) return false

    lastWriteAt.set(userId, now)
    return true
}

export const isOnline = (lastSeenAt: Date | null | undefined): boolean =>
    !!lastSeenAt && Date.now() - lastSeenAt.getTime() < ONLINE_WINDOW_MS
