export const initials = (name: string) =>
    name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? "")
        .join("") || "?"

const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate())

const dayDiff = (date: Date) =>
    Math.round((startOfDay(new Date()).getTime() - startOfDay(date).getTime()) / 86_400_000)

/** `14:32` — the timestamp shown under a bubble. */
export const messageTime = (iso: string) =>
    new Date(iso).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })

/** `Today` / `Yesterday` / `Mon, 12 May` — the divider between message groups. */
export const messageDay = (iso: string) => {
    const date = new Date(iso)
    const diff = dayDiff(date)

    if (diff === 0) return "Today"
    if (diff === 1) return "Yesterday"
    if (diff < 7) return date.toLocaleDateString(undefined, { weekday: "long" })

    return date.toLocaleDateString(undefined, {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: date.getFullYear() === new Date().getFullYear() ? undefined : "numeric",
    })
}

/** Compact stamp for the conversation list: `14:32`, `Yesterday`, `12/05/25`. */
export const listTime = (iso: string) => {
    const date = new Date(iso)
    const diff = dayDiff(date)

    if (diff === 0) return messageTime(iso)
    if (diff === 1) return "Yesterday"
    if (diff < 7) return date.toLocaleDateString(undefined, { weekday: "short" })

    return date.toLocaleDateString(undefined, { day: "2-digit", month: "2-digit", year: "2-digit" })
}

export const lastSeen = (user: { isOnline?: boolean; lastSeenAt?: string | null }) => {
    if (user.isOnline) return "Online"
    if (!user.lastSeenAt) return "Offline"
    return `Last seen ${listTime(user.lastSeenAt).toLowerCase()}`
}

/** Two user ids ordered the same way regardless of who is looking — a stable thread key. */
export const threadKey = (a: string, b: string) => [a, b].sort().join(":")
