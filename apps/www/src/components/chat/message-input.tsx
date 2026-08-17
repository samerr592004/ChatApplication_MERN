"use client"

import { ImagePlusIcon, Loader2Icon, SendHorizontalIcon, XIcon } from "lucide-react"
import Image from "next/image"
import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { messageApi } from "@/lib/endpoints"

const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024

type Props = {
    peerName: string
    onSend: (draft: { content?: string; attachmentUrl?: string }) => Promise<unknown>
    onTyping: (isTyping: boolean) => void
}

export function MessageInput({ peerName, onSend, onTyping }: Props) {
    const [text, setText] = useState("")
    const [attachment, setAttachment] = useState<{ url: string; preview: string } | null>(null)
    const [uploading, setUploading] = useState(false)
    const [sending, setSending] = useState(false)

    const textarea = useRef<HTMLTextAreaElement>(null)
    const fileInput = useRef<HTMLInputElement>(null)
    const typingIdle = useRef<ReturnType<typeof setTimeout> | null>(null)

    /* Grow with the content, up to ~6 lines. */
    useEffect(() => {
        const el = textarea.current
        if (!el) return
        el.style.height = "auto"
        el.style.height = `${Math.min(el.scrollHeight, 160)}px`
    }, [text])

    /* Signal typing on input, and withdraw it once the keyboard goes quiet. */
    const handleChange = (value: string) => {
        setText(value)
        onTyping(value.length > 0)

        if (typingIdle.current) clearTimeout(typingIdle.current)
        typingIdle.current = setTimeout(() => onTyping(false), 2_000)
    }

    useEffect(() => {
        return () => {
            if (typingIdle.current) clearTimeout(typingIdle.current)
        }
    }, [])

    const pickFile = async (file: File | undefined) => {
        if (!file) return

        if (!file.type.startsWith("image/")) {
            toast.error("Only images can be attached")
            return
        }
        if (file.size > MAX_ATTACHMENT_BYTES) {
            toast.error("Images must be 5 MB or smaller")
            return
        }

        setUploading(true)
        try {
            const { url } = await messageApi.uploadAttachment(file)
            setAttachment({ url, preview: URL.createObjectURL(file) })
        } catch {
            toast.error("Upload failed")
        } finally {
            setUploading(false)
            if (fileInput.current) fileInput.current.value = ""
        }
    }

    const submit = async () => {
        const content = text.trim()
        if ((!content && !attachment) || sending || uploading) return

        setSending(true)
        try {
            await onSend({ content: content || undefined, attachmentUrl: attachment?.url })
            setText("")
            setAttachment(null)
        } catch (err) {
            toast.error(err instanceof Error ? err.message : "Message not sent")
        } finally {
            setSending(false)
            textarea.current?.focus()
        }
    }

    return (
        <div className="shrink-0 border-t bg-background px-3 py-3 sm:px-4">
            {attachment && (
                <div className="relative mb-2 inline-block">
                    <Image
                        src={attachment.preview}
                        alt="Attachment preview"
                        width={96}
                        height={96}
                        unoptimized
                        className="size-24 rounded-lg border object-cover"
                    />
                    <Button
                        size="icon-xs"
                        variant="secondary"
                        aria-label="Remove attachment"
                        className="absolute -top-1.5 -right-1.5 rounded-full"
                        onClick={() => setAttachment(null)}
                    >
                        <XIcon />
                    </Button>
                </div>
            )}

            <div className="flex items-end gap-2 rounded-2xl border bg-card p-1.5 focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/20">
                <input
                    ref={fileInput}
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={(e) => pickFile(e.target.files?.[0])}
                />

                <Button
                    variant="ghost"
                    size="icon-lg"
                    aria-label="Attach image"
                    disabled={uploading}
                    onClick={() => fileInput.current?.click()}
                >
                    {uploading ? <Loader2Icon className="animate-spin" /> : <ImagePlusIcon />}
                </Button>

                <textarea
                    ref={textarea}
                    rows={1}
                    value={text}
                    onChange={(e) => handleChange(e.target.value)}
                    onBlur={() => onTyping(false)}
                    onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                            e.preventDefault()
                            void submit()
                        }
                    }}
                    placeholder={`Message ${peerName}`}
                    className="max-h-40 min-h-8 flex-1 resize-none bg-transparent py-1.5 text-sm leading-relaxed outline-none placeholder:text-muted-foreground"
                />

                <Button
                    size="icon-lg"
                    aria-label="Send message"
                    className="rounded-xl"
                    disabled={sending || uploading || (!text.trim() && !attachment)}
                    onClick={() => void submit()}
                >
                    {sending ? <Loader2Icon className="animate-spin" /> : <SendHorizontalIcon />}
                </Button>
            </div>

            <p className="mt-1.5 px-1 text-[0.6875rem] text-muted-foreground">
                Enter to send · Shift + Enter for a new line
            </p>
        </div>
    )
}
