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
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'

export function Rueckfrage({
    triggerLabel,
    title,
    description,
    confirmLabel,
    destructive = false,
    onConfirm,
    onOpenChange,
}: {
    triggerLabel: string
    title: string
    description: ReactNode
    confirmLabel: string
    destructive?: boolean
    onConfirm: () => void
    onOpenChange?: (isOpen: boolean) => void
}) {
    return (
        <AlertDialog onOpenChange={onOpenChange}>
            <AlertDialogTrigger render={<Button variant={destructive ? 'ghost' : 'outline'} className={destructive ? 'text-destructive' : undefined} />}>
                {triggerLabel}
            </AlertDialogTrigger>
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
