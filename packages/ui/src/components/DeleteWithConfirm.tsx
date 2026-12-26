'use client'

import { Trash2 } from 'lucide-react'
import type { RefObject } from 'react'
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
import { useFocusAfterConfirm } from '@repo/ui/hooks/useFocusAfterConfirm'

export function DeleteWithConfirm({
    subject,
    iconOnly = false,
    onConfirm,
    focusAfterConfirm,
}: {
    subject: string
    iconOnly?: boolean
    onConfirm: () => void
    focusAfterConfirm?: RefObject<HTMLElement | null>
}) {
    const { markConfirmed, focusProps } = useFocusAfterConfirm(focusAfterConfirm)
    const confirm = () => {
        markConfirmed()
        onConfirm()
    }
    return (
        <AlertDialog>
            <AlertDialogTrigger render={<Button variant="ghost" size={iconOnly ? 'icon' : 'default'} className="text-destructive" aria-label={`${subject} löschen`} />}>
                {iconOnly ? <Trash2 aria-hidden="true" /> : 'Löschen'}
            </AlertDialogTrigger>
            <AlertDialogContent {...focusProps}>
                <AlertDialogHeader>
                    <AlertDialogTitle>{subject} löschen?</AlertDialogTitle>
                    <AlertDialogDescription>Das lässt sich nicht rückgängig machen.</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>Abbrechen</AlertDialogCancel>
                    <AlertDialogAction variant="destructive" onClick={confirm}>
                        Löschen
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    )
}
