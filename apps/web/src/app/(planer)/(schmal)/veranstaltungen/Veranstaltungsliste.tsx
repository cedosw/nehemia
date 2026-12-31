'use client'

import type { EventModel, EventTypeModel } from '@repo/api-client'
import { Plus } from 'lucide-react'
import Link from 'next/link'
import { useRef, useState, useTransition, type RefObject } from 'react'
import { Chip } from '@repo/ui/components/Chip'
import { calendarChipVariant } from '@repo/ui/lib/calendarColors'
import { EmptyState } from '@repo/ui/components/EmptyState'
import { Notice } from '@repo/ui/components/Notice'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableRowName } from '@repo/ui/components/Table'
import { Button } from '@repo/ui/components/ui/button'
import { formatDateWithWeekday, formatTime } from '@/lib/formatDate'
import { groupBy } from '@/lib/groupBy'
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

function monthOf(event: EventModel) {
    return monthFormat.format(new Date(`${event.startTime.slice(0, 10)}T00:00:00Z`))
}

function MonthSection({
    month,
    events,
    pageHeading,
    onDelete,
}: {
    month: string
    events: EventModel[]
    pageHeading: RefObject<HTMLHeadingElement | null>
    onDelete: (id: string) => void
}) {
    const monthHeading = useRef<HTMLHeadingElement>(null)
    const headingThatSurvivesDeletion = events.length > 1 ? monthHeading : pageHeading
    return (
        <section className="space-y-3">
            <h2 ref={monthHeading} tabIndex={-1} className="text-xl">
                {month}
            </h2>
            <Table aria-label={`Veranstaltungen ${month}`} className="md:table-fixed">
                <TableHeader>
                    <TableRow>
                        <TableHead className="md:w-32 lg:w-48">Datum</TableHead>
                        <TableHead className="md:w-24 lg:w-28">Uhrzeit</TableHead>
                        <TableHead>Veranstaltung</TableHead>
                        <TableHead className="md:w-36 lg:w-40">Art</TableHead>
                        <TableHead>Ort</TableHead>
                        <TableHead className="md:w-18 lg:w-20">
                            <span className="sr-only">Löschen</span>
                        </TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {events.map((event) => (
                        <TableRow key={event.id}>
                            <TableCell className="font-medium md:hyphens-manual lg:whitespace-nowrap">{formatDateWithWeekday(event.startTime)}</TableCell>
                            <TableCell className="md:whitespace-nowrap">{formatTime(event.startTime)}</TableCell>
                            <TableRowName link={<Link href={`/veranstaltungen/${event.id}`}>{event.name ?? event.type.name}</Link>} />
                            <TableCell>
                                <Chip variant={calendarChipVariant[event.type.color]}>{event.type.name}</Chip>
                            </TableCell>
                            <TableCell className="text-muted-foreground">{event.location}</TableCell>
                            <TableCell className="ml-auto md:text-right">
                                <DeleteWithConfirm subject={eventSubject(event)} iconOnly focusAfterConfirm={headingThatSurvivesDeletion} onConfirm={() => onDelete(event.id)} />
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </section>
    )
}

export function Veranstaltungsliste({
    initialEvents,
    eventTypes,
    mayManageEventTypes,
    today,
}: {
    initialEvents: EventModel[]
    eventTypes: EventTypeModel[]
    mayManageEventTypes: boolean
    today: string
}) {
    const [events, setEvents] = useState(initialEvents)
    const [showPast, setShowPast] = useState(false)
    const [errorMessage, setErrorMessage] = useState<string>()
    const [isPending, startTransition] = useTransition()
    const pageHeading = useRef<HTMLHeadingElement>(null)

    const isUpcoming = (event: EventModel) => event.endTime > `${today}T00:00:00`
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
                titleRef={pageHeading}
                title={showPast ? 'Vergangene Veranstaltungen' : 'Kommende Veranstaltungen'}
                actions={
                    <Button nativeButton={false} render={<Link href="/veranstaltungen/neu" />}>
                        <Plus aria-hidden="true" data-icon="inline-start" />
                        Veranstaltung anlegen
                    </Button>
                }
            />
            <PageContent className="space-y-6" aria-busy={isPending}>
                <SonntageAnlegen eventTypes={eventTypes} onCreated={(created) => setEvents((current) => [...current, ...created])}>
                    <Button variant="ghost" onClick={() => setShowPast((current) => !current)}>
                        {showPast ? 'Kommende anzeigen' : 'Vergangene anzeigen'}
                    </Button>
                    {mayManageEventTypes && (
                        <Button variant="ghost" nativeButton={false} render={<Link href="/veranstaltungsarten" />}>
                            Veranstaltungsarten verwalten
                        </Button>
                    )}
                </SonntageAnlegen>
                {errorMessage && <Notice variant="fehler">{errorMessage}</Notice>}
                {shown.length === 0 ? (
                    <EmptyState>{showPast ? 'Keine vergangenen Veranstaltungen.' : 'Keine kommenden Veranstaltungen.'}</EmptyState>
                ) : (
                    groupBy(shown, monthOf).map(([month, eventsOfMonth]) => <MonthSection key={month} month={month} events={eventsOfMonth} pageHeading={pageHeading} onDelete={remove} />)
                )}
            </PageContent>
        </>
    )
}
