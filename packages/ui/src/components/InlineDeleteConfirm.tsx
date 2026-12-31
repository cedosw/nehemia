import { Button } from '@repo/ui/components/ui/button'

export function InlineDeleteConfirm({
    subject,
    isPending = false,
    onConfirm,
    onCancel,
}: {
    subject: string
    isPending?: boolean
    onConfirm: () => void
    onCancel: () => void
}) {
    return (
        <div role="group" aria-label="Löschen bestätigen" data-slot="inline-delete-confirm" className="space-y-2">
            <p className="font-semibold">{subject} löschen?</p>
            <p className="text-muted-foreground">Das lässt sich nicht rückgängig machen.</p>
            <div className="flex flex-wrap gap-2">
                <Button variant="destructive" disabled={isPending} onClick={onConfirm}>
                    Löschen
                </Button>
                <Button variant="ghost" autoFocus onClick={onCancel}>
                    Abbrechen
                </Button>
            </div>
        </div>
    )
}
