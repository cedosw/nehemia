'use client'

import type { EventModel, EventTypeModel } from '@repo/api-client'
import { ChevronLeft, ChevronRight, ListFilter, Plus, X } from 'lucide-react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useRef, useState, useTransition } from 'react'
import { AnchoredPanel } from '@repo/ui/components/AnchoredPanel'
import { CalendarList, CalendarListEntry } from '@repo/ui/components/CalendarList'
import { CalendarMiniMonth } from '@repo/ui/components/CalendarMiniMonth'
import { CalendarMonth } from '@repo/ui/components/CalendarMonth'
import { CalendarMonthCompact } from '@repo/ui/components/CalendarMonthCompact'
import { CalendarTimeGrid } from '@repo/ui/components/CalendarTimeGrid'
import { FloatingButton } from '@repo/ui/components/FloatingButton'
import { LoadingState } from '@repo/ui/components/LoadingState'
import { Notice } from '@repo/ui/components/Notice'
import { PageContent } from '@repo/ui/components/PageContent'
import { PageHeader } from '@repo/ui/components/PageHeader'
import { SegmentedControl } from '@repo/ui/components/SegmentedControl'
import { Button } from '@repo/ui/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@repo/ui/components/ui/dialog'
import type { CalendarEvent, CalendarSlot } from '@repo/ui/lib/calendarEvent'
import { compareByStart, coversDay, dayOf, eventName, lastDayOf, longDate } from '@repo/ui/lib/calendarTime'
import { Veranstaltungsartfilter } from './Veranstaltungsartfilter'
import { draftEvent, draftEventId, formStateOf, newFormState, type FormState } from './formularwerte'
import { calendarUrl, effectiveView, monthPeriod, parseDate, periodTitle, shiftDate, toCalendarEvent, viewLabels, type CalendarView } from './kalenderZeit'
import { SonntageAnlegen } from './SonntageAnlegen'
import { useVeranstaltungsartfilter } from './useVeranstaltungsartfilter'
import { useSchmalesFenster } from './useSchmalesFenster'
import { VeranstaltungAnsehen } from './VeranstaltungAnsehen'
import { Veranstaltungsformular } from './Veranstaltungsformular'

const narrowViews: CalendarView[] = ['liste', 'tag', 'monat']
const wideViews: CalendarView[] = ['tag', 'woche', 'monat', 'liste']

type Panel = { kind: 'formular'; eventId?: string; values: FormState; key: string } | { kind: 'mehr'; day: string }

type Props = {
    view: CalendarView | undefined
    date: string
    today: string
    now: string
    events: EventModel[]
    eventTypes: EventTypeModel[]
    mayManageEventTypes: boolean
}

export function Kalender({ view, date, today, now, events, eventTypes, mayManageEventTypes }: Props) {
    const router = useRouter()
    const searchParams = useSearchParams()
    const isNarrow = useSchmalesFenster()
    const { hiddenTypeIds, setTypeShown } = useVeranstaltungsartfilter()
    const [panel, setPanel] = useState<Panel>()
    const [dismissedId, setDismissedId] = useState<string>()
    const [notice, setNotice] = useState<string>()
    const [isFilterOpen, setIsFilterOpen] = useState(false)
    const [isPending, startTransition] = useTransition()
    const [shownMonth, setShownMonth] = useState({ date, month: date.slice(0, 7) })
    const [shownPeriod, setShownPeriod] = useState(`${view} ${date}`)
    const anchorElement = useRef<HTMLElement | null>(null)
    const calendarArea = useRef<HTMLDivElement>(null)
    const pageHeading = useRef<HTMLHeadingElement>(null)

    if (shownPeriod !== `${view} ${date}`) {
        setShownPeriod(`${view} ${date}`)
        setPanel(undefined)
    }
    if (shownMonth.date !== date) {
        setShownMonth({ date, month: date.slice(0, 7) })
    }

    const shownView = effectiveView(view, isNarrow ?? false)
    const explicitDate = parseDate(searchParams.get('datum'))
    const selectedId = searchParams.get('veranstaltung')
    if (dismissedId && selectedId !== dismissedId) {
        setDismissedId(undefined)
    }
    const selectedEvent = panel || selectedId === dismissedId ? undefined : events.find((event) => event.id === selectedId)
    const editedEvent = panel?.kind === 'formular' ? events.find((event) => event.id === panel.eventId) : undefined

    const filterableTypes = eventTypes.filter((type) => !type.isArchived || events.some((event) => event.type.id === type.id))
    const draft = panel?.kind === 'formular' ? draftEvent(panel.values, panel.eventId ?? draftEventId, eventTypes) : undefined
    const calendarEvents = [
        ...events.filter((event) => !hiddenTypeIds.includes(event.type.id) && event.id !== draft?.id).map(toCalendarEvent),
        ...(draft ? [draft] : []),
    ]

    const navigate = (target: { view?: CalendarView; date?: string }) => {
        setPanel(undefined)
        setNotice(undefined)
        startTransition(() => router.push(calendarUrl(target)))
    }
    const changeView = (next: CalendarView) => navigate({ view: next, date: explicitDate })
    const showDate = (next: string | undefined) => navigate({ view, date: next })
    const openDay = (day: string) => navigate({ view: 'tag', date: day })

    // Das Öffnen schreibt auch heute als Datum in die Adresse, ohne offene Veranstaltung soll wieder „heute“ gelten.
    const closedUrl = () => calendarUrl({ view, date: explicitDate === today ? undefined : explicitDate })
    const replaceUrl = (eventId?: string) => window.history.replaceState(null, '', eventId ? calendarUrl({ view, date, eventId }) : closedUrl())

    const openEvent = (eventId: string) => {
        setPanel(undefined)
        setNotice(undefined)
        setDismissedId(undefined)
        replaceUrl(eventId)
    }
    const selectEvent = (event: CalendarEvent, element: HTMLElement) => {
        if (event.id === draft?.id) return
        anchorElement.current = element
        openEvent(event.id)
    }
    const closePanel = () => {
        setPanel(undefined)
        if (selectedId) replaceUrl()
    }

    const openForm = (values: FormState, element: HTMLElement, key: string, eventId?: string) => {
        anchorElement.current = element
        setNotice(undefined)
        setPanel({ kind: 'formular', values, key, eventId })
        if (selectedId) replaceUrl()
    }
    const createAt = ({ day, time }: CalendarSlot, element: HTMLElement) => openForm(newFormState(eventTypes, day, time), element, `neu ${day} ${time}`)
    const showMore = (day: string, element: HTMLElement) => {
        anchorElement.current = element
        setPanel({ kind: 'mehr', day })
        if (selectedId) replaceUrl()
    }

    const finishChange = (message: string) => {
        setPanel(undefined)
        setNotice(message)
        // Ein `replaceState` vor `refresh` stellt den alten Stand der Seite wieder her, deshalb lädt hier eine Navigation neu.
        if (selectedId) {
            // Die Adresse ändert sich erst mit der Antwort des Servers, so lange bliebe die Veranstaltung sonst offen.
            setDismissedId(selectedId)
            router.replace(closedUrl(), { scroll: false })
        }
        router.refresh()
    }

    const elementOfSelectedEvent = () => {
        if (!selectedEvent) return null
        const name = eventName(toCalendarEvent(selectedEvent))
        const buttons = calendarArea.current?.querySelectorAll<HTMLElement>('button[aria-label]') ?? []
        return [...buttons].find((button) => button.getAttribute('aria-label')!.startsWith(name)) ?? null
    }
    const triggerElement = () => (anchorElement.current?.isConnected ? anchorElement.current : elementOfSelectedEvent())

    // Ein geteilter Link kann eine Veranstaltung außerhalb des sichtbaren Teils vom Zeitraster öffnen.
    useEffect(() => {
        // Erst im nächsten Bild, sonst setzt das Zeitraster seine Anfangsposition danach.
        const frame = requestAnimationFrame(() => {
            if (!anchorElement.current) elementOfSelectedEvent()?.scrollIntoView?.({ block: 'nearest' })
        })
        return () => cancelAnimationFrame(frame)
        // eslint-disable-next-line react-hooks/exhaustive-deps -- nur beim ersten Anzeigen der Ansicht
    }, [isNarrow])

    const createButton = (element: HTMLElement) => openForm(newFormState(eventTypes, explicitDate ?? today), element, 'neu')
    const sundays = <SonntageAnlegen eventTypes={eventTypes} className="w-full" onCreated={(message) => finishChange(message)} />
    const filter = (
        <Veranstaltungsartfilter eventTypes={filterableTypes} hiddenTypeIds={hiddenTypeIds} mayManageEventTypes={mayManageEventTypes} onTypeShownChange={setTypeShown} />
    )

    const todayButton = (
        <Button variant="outline" onClick={() => showDate(undefined)}>
            Heute
        </Button>
    )
    const arrows = (
        <div className="flex">
            <Button variant="ghost" size="icon" aria-label="Zurück blättern" onClick={() => showDate(shiftDate(shownView, date, -1))}>
                <ChevronLeft aria-hidden="true" />
            </Button>
            <Button variant="ghost" size="icon" aria-label="Weiter blättern" onClick={() => showDate(shiftDate(shownView, date, 1))}>
                <ChevronRight aria-hidden="true" />
            </Button>
        </div>
    )
    const viewSwitch = (
        <SegmentedControl
            label="Ansicht"
            value={isNarrow === undefined ? undefined : shownView}
            options={(isNarrow ? narrowViews : wideViews).map((value) => ({ value, label: viewLabels[value] }))}
            onChange={changeView}
        />
    )

    const renderCalendar = () => {
        if (shownView === 'tag' || shownView === 'woche') {
            return (
                <CalendarTimeGrid
                    view={shownView === 'tag' ? 'day' : 'week'}
                    date={date}
                    now={now}
                    events={calendarEvents}
                    onSelectEvent={selectEvent}
                    onSelectEmpty={createAt}
                    onOpenDay={openDay}
                />
            )
        }
        if (shownView === 'liste') {
            const { from, to } = monthPeriod(date)
            const eventsInMonth = calendarEvents.filter((event) => dayOf(event.start) <= to && lastDayOf(event) >= from)
            return <CalendarList events={eventsInMonth} emptyText="Keine Veranstaltungen in diesem Monat." onSelectEvent={selectEvent} onOpenDay={openDay} />
        }
        if (isNarrow) {
            return (
                <CalendarMonthCompact
                    month={date.slice(0, 7)}
                    today={today}
                    selected={date}
                    events={calendarEvents}
                    emptyText="Keine Veranstaltungen an diesem Tag."
                    headingLevel={2}
                    onSelectDay={showDate}
                    onSelectEvent={selectEvent}
                />
            )
        }
        return (
            <CalendarMonth
                month={date.slice(0, 7)}
                today={today}
                events={calendarEvents}
                onSelectEvent={selectEvent}
                onSelectEmpty={createAt}
                onOpenDay={openDay}
                onShowMore={showMore}
            />
        )
    }

    const renderPanelContent = () => {
        if (panel?.kind === 'formular') {
            return (
                <Veranstaltungsformular
                    key={panel.key}
                    event={editedEvent}
                    eventTypes={eventTypes}
                    values={panel.values}
                    onChange={(values) => setPanel({ ...panel, values })}
                    onSaved={() => finishChange('Veranstaltung gespeichert')}
                    onCancel={closePanel}
                />
            )
        }
        if (panel?.kind === 'mehr') {
            return (
                <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                        <h2 className="text-xl">{longDate(panel.day)}</h2>
                        <Button variant="ghost" size="icon" aria-label="Schließen" onClick={closePanel}>
                            <X aria-hidden="true" />
                        </Button>
                    </div>
                    <ul>
                        {calendarEvents
                            .filter((event) => coversDay(event, panel.day))
                            .sort(compareByStart)
                            .map((event) => (
                                <li key={event.id}>
                                    <CalendarListEntry event={event} onSelectEvent={() => openEvent(event.id)} />
                                </li>
                            ))}
                    </ul>
                </div>
            )
        }
        return (
            selectedEvent && (
                <VeranstaltungAnsehen
                    key={selectedEvent.id}
                    event={selectedEvent}
                    onEdit={() => setPanel({ kind: 'formular', values: formStateOf(selectedEvent), key: selectedEvent.id, eventId: selectedEvent.id })}
                    onDeleted={() => {
                        anchorElement.current = pageHeading.current
                        finishChange('Veranstaltung gelöscht')
                    }}
                    onClose={closePanel}
                />
            )
        )
    }

    const panelLabel = () => {
        if (panel?.kind === 'formular') return panel.eventId ? 'Veranstaltung bearbeiten' : 'Neue Veranstaltung'
        if (panel?.kind === 'mehr') return longDate(panel.day)
        return selectedEvent ? toCalendarEvent(selectedEvent).title : ''
    }

    return (
        <>
            <PageHeader
                titleRef={pageHeading}
                title={periodTitle(shownView, date)}
                toolbar={{
                    leading: (
                        <>
                            {!isNarrow && todayButton}
                            {arrows}
                        </>
                    ),
                    trailing: (
                        <>
                            {viewSwitch}
                            {isNarrow && (
                                <div className="flex items-center gap-1">
                                    {todayButton}
                                    <Button variant="ghost" size="icon" aria-label="Filter" onClick={() => setIsFilterOpen(true)}>
                                        <ListFilter aria-hidden="true" />
                                    </Button>
                                </div>
                            )}
                        </>
                    ),
                }}
            />
            <PageContent className="flex items-start gap-6 md:px-6" aria-busy={isPending}>
                {isNarrow === false && (
                    <aside className="w-60 shrink-0 space-y-6">
                        <div className="space-y-2">
                            <Button className="w-full" onClick={(click) => createButton(click.currentTarget)}>
                                <Plus aria-hidden="true" data-icon="inline-start" />
                                Veranstaltung anlegen
                            </Button>
                            {sundays}
                        </div>
                        <CalendarMiniMonth
                            month={shownMonth.month}
                            today={today}
                            selected={date}
                            onMonthChange={(month) => setShownMonth({ date, month })}
                            onSelectDay={showDate}
                        />
                        {filter}
                    </aside>
                )}
                <div ref={calendarArea} className="min-w-0 flex-1 space-y-4">
                    {notice && <Notice role="status">{notice}</Notice>}
                    {isNarrow === undefined ? <LoadingState /> : renderCalendar()}
                    {isNarrow && (
                        <div className="pb-16">
                            {sundays}
                        </div>
                    )}
                </div>
            </PageContent>
            {isNarrow && (
                <>
                    <FloatingButton label="Veranstaltung anlegen" onClick={(click) => createButton(click.currentTarget)}>
                        <Plus aria-hidden="true" />
                    </FloatingButton>
                    <Dialog open={isFilterOpen} onOpenChange={setIsFilterOpen}>
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>Filter</DialogTitle>
                            </DialogHeader>
                            {filter}
                        </DialogContent>
                    </Dialog>
                </>
            )}
            {isNarrow !== undefined && (panel || selectedEvent) && (
                <AnchoredPanel
                    key={panel?.kind === 'mehr' ? `mehr ${panel.day}` : (panel?.key ?? selectedEvent?.id)}
                    label={panelLabel()}
                    asSheet={isNarrow}
                    anchor={() => triggerElement() ?? calendarArea.current}
                    returnFocusTo={triggerElement}
                    onClose={closePanel}
                >
                    {renderPanelContent()}
                </AnchoredPanel>
            )}
        </>
    )
}
