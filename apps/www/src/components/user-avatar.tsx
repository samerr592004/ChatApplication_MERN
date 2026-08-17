import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { initials } from "@/lib/format"
import { cn } from "@/lib/utils"
import type { User } from "@/types/api"

type Props = {
    user: Pick<User, "fullName" | "avatar"> & { isOnline?: boolean }
    size?: "sm" | "default" | "lg"
    showPresence?: boolean
    className?: string
}

export function UserAvatar({ user, size = "default", showPresence = false, className }: Props) {
    return (
        <span className="relative inline-flex shrink-0">
            <Avatar size={size} className={cn(className)}>
                {user.avatar ? <AvatarImage src={user.avatar} alt={user.fullName} /> : null}
                <AvatarFallback className="bg-primary/10 font-medium text-primary">
                    {initials(user.fullName)}
                </AvatarFallback>
            </Avatar>
            {showPresence && (
                <span
                    aria-hidden
                    className={cn(
                        "absolute right-0 bottom-0 size-2.5 rounded-full ring-2 ring-background",
                        user.isOnline ? "bg-emerald-500" : "bg-muted-foreground/40"
                    )}
                />
            )}
        </span>
    )
}
