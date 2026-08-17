import { Label } from "@/components/ui/label"

export function Field({
    label,
    htmlFor,
    error,
    children,
}: {
    label: string
    htmlFor: string
    error?: string
    children: React.ReactNode
}) {
    return (
        <div className="space-y-1.5">
            <Label htmlFor={htmlFor} className="text-xs font-medium">
                {label}
            </Label>
            {children}
            {error && (
                <p role="alert" className="text-destructive">
                    {error}
                </p>
            )}
        </div>
    )
}
