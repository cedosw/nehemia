'use client'

import type { ReactNode } from 'react'
import { Dialog, DialogContent } from '@repo/ui/components/ui/dialog'
import { Popover, PopoverContent } from '@repo/ui/components/ui/popover'

type ElementLookup = () => HTMLElement | null

export function AnchoredPanel({
    label,
    asSheet,
    anchor,
    returnFocusTo,
    onClose,
    children,
}: {
    label: string
    /** Im schmalen Fenster ein Blatt von unten statt eines Popovers neben dem Anker. */
    asSheet: boolean
    anchor: ElementLookup
    returnFocusTo: ElementLookup
    onClose: () => void
    children: ReactNode
}) {
    const onOpenChange = (open: boolean) => {
        if (!open) onClose()
    }
    const finalFocus = () => returnFocusTo() ?? true

    if (asSheet) {
        return (
            <Dialog open onOpenChange={onOpenChange}>
                <DialogContent
                    aria-label={label}
                    finalFocus={finalFocus}
                    showCloseButton={false}
                    className="top-auto bottom-0 left-0 max-h-[85dvh] max-w-full translate-x-0 translate-y-0 rounded-b-none text-base sm:max-w-full"
                >
                    {children}
                </DialogContent>
            </Dialog>
        )
    }
    return (
        <Popover open onOpenChange={onOpenChange}>
            <PopoverContent
                aria-label={label}
                anchor={anchor}
                finalFocus={finalFocus}
                side="right"
                align="start"
                sideOffset={8}
                className="max-h-(--available-height) w-100 max-w-[calc(100vw-2rem)] gap-4 overflow-y-auto rounded-xl p-4 text-base"
            >
                {children}
            </PopoverContent>
        </Popover>
    )
}
