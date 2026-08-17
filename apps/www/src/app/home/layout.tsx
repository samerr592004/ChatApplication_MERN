'use client'

import { usePathname } from "next/navigation"
import { AuthGuard } from "@/components/auth-guard"
import { ChatSidebar } from "@/components/chat/chat-sidebar"
import { ChatProvider } from "@/hooks/use-chat"
import { cn } from "@/lib/utils"

export default function HomeLayout({ children }: { children: React.ReactNode }) {
    const pathname = usePathname()
    const activeId = pathname.split("/")[2]

    return (
        <AuthGuard>
            <ChatProvider>
                <div className="flex h-dvh overflow-hidden">
                    {/* On mobile the list and the thread are separate screens. */}
                    <aside
                        className={cn(
                            "w-full shrink-0 border-r md:w-80 lg:w-96",
                            activeId ? "hidden md:block" : "block"
                        )}
                    >
                        <ChatSidebar activeId={activeId} />
                    </aside>

                    <main className={cn("min-w-0 flex-1", activeId ? "flex" : "hidden md:flex")}>
                        {children}
                    </main>
                </div>
            </ChatProvider>
        </AuthGuard>
    )
}
