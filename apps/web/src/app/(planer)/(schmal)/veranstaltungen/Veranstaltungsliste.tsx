'use client'

import type { EventModel } from '@repo/api-client'
import Link from 'next/link'
import { useState, useTransition } from 'react'
import { Alert, AlertDescription } from '@repo/ui/components/ui/alert'
import { Button } from '@repo/ui/components/ui/button'
import { formatDateWithWeekday, formatTime } from '@/lib/formatDate'
import { deleteEventAction } from './actions'
import { eventSubject } from './eventSubject'
import { DeleteWithConfirm } from '@repo/ui/components/DeleteWithConfirm'
import { SonntageAnlegen } from './SonntageAnlegen'
import { PageContent } from '@repo/ui/components/PageContent'
import { PageHeader } from '@repo/ui/components/PageHeader'

function byStartTime(first: EventModel, second: EventModel) {
    return first.startTime.localeCompare(second.startTime)
}

function EventRow({ event, onDelete }: { event: EventModel; onDelete: () => void }) {
    const title = event.name ?? event.type
    return (
        <li className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
            <span className="min-w-44 font-medium">{formatDateWithWeekday(event.startTime)}</span>
            <span className="min-w-20">{formatTime(event.startTime)}</span>
            <Link href={`/veranstaltungen/${event.id}`} className="min-w-40 font-medium text-primary underline-offset-4 hover:underline">
                {title}
            </Link>
            <span className="min-w-28 text-sm text-muted-foreground">{event.type}</span>
            <span className="text-sm text-muted-foreground">{event.location}</span>
            <span className="ml-auto">
                <DeleteWithConfirm subject={eventSubject(event)} onConfirm={onDelete} />
            </span>
        </li>
    )
}

export function Veranstaltungsliste({ initialEvents, today }: { initialEvents: EventModel[]; today: string }) {
    const [events, setEvents] = useState(initialEvents)
    const [showPast, setShowPast] = useState(false)
    const [errorMessage, setErrorMessage] = useState<string>()
    const [isPending, startTransition] = useTransition()

    const isUpcoming = (event: EventModel) => event.startTime.slice(0, 10) >= today
    const shown = showPast ? events.filter((event) => !isUpcoming(event)).sort((a, b) => byStartTime(b, a)) : events.filter(isUpcoming).sort(byStartTime)

    const remove = (id: string) =>
        startTransition(async () => {
            const result = await deleteEventAction(id)
            if (result.ok) {
                setErrorMessage(undefined)
                setEvents((current) => current.filter((event) => event.id !== id))
            } else {
                setErrorMessage(result.message)
            }
        })

    return (
        <>
            <PageHeader
                title={showPast ? 'Vergangene Veranstaltungen' : 'Kommende Veranstaltungen'}
                actions={
                    <Button nativeButton={false} render={<Link href="/veranstaltungen/neu" />}>
                        Veranstaltung anlegen
                    </Button>
                }
            />
            <PageContent className="space-y-4" aria-busy={isPending}>
                <SonntageAnlegen onCreated={(created) => setEvents((current) => [...current, ...created])} />
                {errorMessage && (
                    <Alert variant="destructive">
                        <AlertDescription>{errorMessage}</AlertDescription>
                    </Alert>
                )}
                <Button variant="ghost" onClick={() => setShowPast((current) => !current)}>
                    {showPast ? 'Kommende anzeigen' : 'Vergangene anzeigen'}
                </Button>
                {shown.length === 0 ? (
                    <p className="text-muted-foreground">{showPast ? 'Keine vergangenen Veranstaltungen.' : 'Keine kommenden Veranstaltungen.'}</p>
                ) : (
                    <ul className="divide-y divide-border rounded-lg border border-border bg-card px-4" aria-label="Veranstaltungen">
                        {shown.map((event) => (
                            <EventRow key={event.id} event={event} onDelete={() => remove(event.id)} />
                        ))}
                    </ul>
                )}
            </PageContent>
        </>
    )
}
