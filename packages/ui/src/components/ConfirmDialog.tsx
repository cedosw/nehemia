'use client'

import type { ReactNode } from 'react'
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

export function ConfirmDialog({
    triggerLabel,
    title,
    description,
    confirmLabel,
    destructive = false,
    onConfirm,
    onOpenChange,
    open,
}: {
    title: string
    description: ReactNode
    confirmLabel: string
    destructive?: boolean
    onConfirm: () => void
    onOpenChange?: (isOpen: boolean) => void
} & ({ triggerLabel: string; open?: never } | { triggerLabel?: never; open: boolean })) {
    return (
        <AlertDialog open={open} onOpenChange={onOpenChange}>
            {triggerLabel && (
                <AlertDialogTrigger render={<Button variant={destructive ? 'ghost' : 'outline'} className={destructive ? 'text-destructive' : undefined} />}>{triggerLabel}</AlertDialogTrigger>
            )}
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>{title}</AlertDialogTitle>
                    <AlertDialogDescription>{description}</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>Abbrechen</AlertDialogCancel>
                    <AlertDialogAction variant={destructive ? 'destructive' : 'default'} onClick={onConfirm}>
                        {confirmLabel}
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    )
}
