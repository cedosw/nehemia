'use client'

import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from '@repo/ui/components/ui/alert-dialog'
import { Button } from '@repo/ui/components/ui/button'

export function DeleteWithConfirm({ subject, onConfirm }: { subject: string; onConfirm: () => void }) {
    return (
        <AlertDialog>
            <AlertDialogTrigger render={<Button variant="ghost" className="text-destructive" aria-label={`${subject} löschen`} />}>Löschen</AlertDialogTrigger>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>{subject} löschen?</AlertDialogTitle>
                    <AlertDialogDescription>Das lässt sich nicht rückgängig machen.</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>Abbrechen</AlertDialogCancel>
                    <AlertDialogAction variant="destructive" onClick={onConfirm}>
                        Löschen
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    )
}
