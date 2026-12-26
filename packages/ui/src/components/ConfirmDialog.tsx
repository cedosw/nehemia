'use client'

import type { ReactNode, RefObject } from 'react'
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

export function ConfirmDialog({
    triggerLabel,
    title,
    description,
    confirmLabel,
    destructive = false,
    onConfirm,
    onOpenChange,
    open,
    focusAfterConfirm,
}: {
    title: string
    description: ReactNode
    confirmLabel: string
    destructive?: boolean
    onConfirm: () => void
    onOpenChange?: (isOpen: boolean) => void
    focusAfterConfirm?: RefObject<HTMLElement | null>
} & ({ triggerLabel: string; open?: never } | { triggerLabel?: never; open: boolean })) {
    const { markConfirmed, focusProps } = useFocusAfterConfirm(focusAfterConfirm)
    const confirm = () => {
        markConfirmed()
        onConfirm()
    }
    return (
        <AlertDialog open={open} onOpenChange={onOpenChange}>
            {triggerLabel && (
                <AlertDialogTrigger render={<Button variant={destructive ? 'ghost' : 'outline'} className={destructive ? 'text-destructive' : undefined} />}>{triggerLabel}</AlertDialogTrigger>
            )}
            <AlertDialogContent {...focusProps}>
                <AlertDialogHeader>
                    <AlertDialogTitle>{title}</AlertDialogTitle>
                    <AlertDialogDescription>{description}</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>Abbrechen</AlertDialogCancel>
                    <AlertDialogAction variant={destructive ? 'destructive' : 'default'} onClick={confirm}>
                        {confirmLabel}
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    )
}
