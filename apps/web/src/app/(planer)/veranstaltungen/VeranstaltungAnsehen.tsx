'use client'

import type { EventModel } from '@repo/api-client'
import { AlignLeft, CalendarDays, MapPin, Pencil, Trash2, X } from 'lucide-react'
import { useState, useTransition } from 'react'
import { Chip } from '@repo/ui/components/Chip'
import { Notice } from '@repo/ui/components/Notice'
import { Button } from '@repo/ui/components/ui/button'
import { calendarChipVariant, calendarDotClass } from '@repo/ui/lib/calendarColors'
import { cn } from '@repo/ui/lib/utils'
import { deleteEventAction } from './actions'
import { timeDescription, toCalendarEvent } from './kalenderZeit'

export function VeranstaltungAnsehen({ event, onEdit, onDeleted, onClose }: { event: EventModel; onEdit: () => void; onDeleted: () => void; onClose: () => void }) {
    const [isConfirming, setIsConfirming] = useState(false)
    const [errorMessage, setErrorMessage] = useState<string>()
    const [isPending, startTransition] = useTransition()
    const calendarEvent = toCalendarEvent(event)

    const remove = () =>
        startTransition(async () => {
            const result = await deleteEventAction(event.id)
            if (result.ok) {
                onDeleted()
            } else {
                setErrorMessage(result.message)
            }
        })

    return (
        <div className="space-y-3" aria-busy={isPending}>
            <div className="flex justify-end gap-1">
                <Button variant="ghost" size="icon" aria-label="Bearbeiten" onClick={onEdit}>
                    <Pencil aria-hidden="true" />
                </Button>
                {!isConfirming && (
                    <Button variant="ghost" size="icon" aria-label="Löschen" onClick={() => setIsConfirming(true)}>
                        <Trash2 aria-hidden="true" />
                    </Button>
                )}
                <Button variant="ghost" size="icon" aria-label="Schließen" onClick={onClose}>
                    <X aria-hidden="true" />
                </Button>
            </div>
            {errorMessage && <Notice variant="fehler">{errorMessage}</Notice>}
            {isConfirming && (
                <div role="group" aria-label="Löschen bestätigen" className="space-y-2">
                    <p className="font-semibold">Veranstaltung {calendarEvent.title} löschen?</p>
                    <p className="text-muted-foreground">Das lässt sich nicht rückgängig machen.</p>
                    <div className="flex flex-wrap gap-2">
                        <Button variant="destructive" disabled={isPending} onClick={remove}>
                            Löschen
                        </Button>
                        <Button variant="ghost" autoFocus onClick={() => setIsConfirming(false)}>
                            Abbrechen
                        </Button>
                    </div>
                </div>
            )}
            <div className="flex gap-3">
                <span aria-hidden="true" className={cn('mt-2 size-4 shrink-0 rounded-sm', calendarDotClass[calendarEvent.color])} />
                <div className="min-w-0">
                    <h2 className="text-xl hyphens-auto">{calendarEvent.title}</h2>
                    <p>{timeDescription(calendarEvent)}</p>
                </div>
            </div>
            {event.location && (
                <p className="flex gap-3">
                    <MapPin aria-hidden="true" className="mt-1 size-4 shrink-0" />
                    {event.location}
                </p>
            )}
            <p className="flex items-center gap-3">
                <CalendarDays aria-hidden="true" className="size-4 shrink-0" />
                <Chip variant={calendarChipVariant[calendarEvent.color]}>{event.type.name}</Chip>
            </p>
            {event.description && (
                <p className="flex gap-3">
                    <AlignLeft aria-hidden="true" className="mt-1 size-4 shrink-0" />
                    <span className="min-w-0 whitespace-pre-wrap">{event.description}</span>
                </p>
            )}
        </div>
    )
}
