'use client'

import type { EventModel } from '@repo/api-client'
import { Plus } from 'lucide-react'
import Link from 'next/link'
import { useState, useTransition } from 'react'
import { Chip } from '@repo/ui/components/Chip'
import { EmptyState } from '@repo/ui/components/EmptyState'
import { Notice } from '@repo/ui/components/Notice'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableRowName } from '@repo/ui/components/Table'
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

const monthFormat = new Intl.DateTimeFormat('de-DE', { month: 'long', year: 'numeric', timeZone: 'UTC' })

function groupByMonth(events: EventModel[]) {
    const eventsOfMonth = new Map<string, EventModel[]>()
    for (const event of events) {
        const month = monthFormat.format(new Date(`${event.startTime.slice(0, 10)}T00:00:00Z`))
        eventsOfMonth.set(month, [...(eventsOfMonth.get(month) ?? []), event])
    }
    return [...eventsOfMonth]
}

function MonthSection({ month, events, onDelete }: { month: string; events: EventModel[]; onDelete: (id: string) => void }) {
    return (
        <section className="space-y-3">
            <h2 className="text-xl">{month}</h2>
            <Table aria-label={`Veranstaltungen ${month}`}>
                <TableHeader>
                    <TableRow>
                        <TableHead>Datum</TableHead>
                        <TableHead>Uhrzeit</TableHead>
                        <TableHead>Veranstaltung</TableHead>
                        <TableHead>Art</TableHead>
                        <TableHead>Ort</TableHead>
                        <TableHead>
                            <span className="sr-only">Löschen</span>
                        </TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {events.map((event) => (
                        <TableRow key={event.id}>
                            <TableCell className="font-medium md:hyphens-manual lg:whitespace-nowrap">{formatDateWithWeekday(event.startTime)}</TableCell>
                            <TableCell className="md:whitespace-nowrap">{formatTime(event.startTime)}</TableCell>
                            <TableRowName link={<Link href={`/veranstaltungen/${event.id}`}>{event.name ?? event.type}</Link>} />
                            <TableCell>
                                <Chip variant="rolle">{event.type}</Chip>
                            </TableCell>
                            <TableCell className="text-muted-foreground">{event.location}</TableCell>
                            <TableCell className="ml-auto md:text-right">
                                <DeleteWithConfirm subject={eventSubject(event)} iconOnly onConfirm={() => onDelete(event.id)} />
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </section>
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
                        <Plus aria-hidden="true" data-icon="inline-start" />
                        Veranstaltung anlegen
                    </Button>
                }
            />
            <PageContent className="space-y-6" aria-busy={isPending}>
                <SonntageAnlegen onCreated={(created) => setEvents((current) => [...current, ...created])}>
                    <Button variant="ghost" onClick={() => setShowPast((current) => !current)}>
                        {showPast ? 'Kommende anzeigen' : 'Vergangene anzeigen'}
                    </Button>
                </SonntageAnlegen>
                {errorMessage && <Notice variant="fehler">{errorMessage}</Notice>}
                {shown.length === 0 ? (
                    <EmptyState>{showPast ? 'Keine vergangenen Veranstaltungen.' : 'Keine kommenden Veranstaltungen.'}</EmptyState>
                ) : (
                    groupByMonth(shown).map(([month, eventsOfMonth]) => <MonthSection key={month} month={month} events={eventsOfMonth} onDelete={remove} />)
                )}
            </PageContent>
        </>
    )
}
