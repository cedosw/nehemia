'use client'

import type { EventModel, EventTypeModel } from '@repo/api-client'
import { ChevronLeft, ChevronRight, ListFilter, Plus, X } from 'lucide-react'
import { useState } from 'react'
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
import type { CalendarEvent } from '@repo/ui/lib/calendarEvent'
import type { CalendarPeriod } from '@repo/ui/lib/calendarMove'
import { compareByStart, coversDay, dayOf, lastDayOf, longDate } from '@repo/ui/lib/calendarTime'
import type { CalendarNotice } from './calendarNotice'
import { Veranstaltungsartfilter } from './Veranstaltungsartfilter'
import { draftEvent, draftEventId } from './formularwerte'
import { effectiveView, monthPeriod, periodTitle, shiftDate, toCalendarEvent, viewLabels, type CalendarView } from './kalenderZeit'
import { SonntageAnlegen } from './SonntageAnlegen'
import { useKalenderPanel } from './useKalenderPanel'
import { useVeranstaltungsartfilter } from './useVeranstaltungsartfilter'
import { useSchmalesFenster } from './useSchmalesFenster'
import { useZeitraumAendern } from './useZeitraumAendern'
import { VeranstaltungAnsehen } from './VeranstaltungAnsehen'
import { Veranstaltungsformular } from './Veranstaltungsformular'

const narrowViews: CalendarView[] = ['liste', 'tag', 'monat']
const wideViews: CalendarView[] = ['tag', 'woche', 'monat', 'liste']

type Props = {
    view: CalendarView | undefined
    date: string
    today: string
    now: string
    events: EventModel[]
    eventTypes: EventTypeModel[]
    mayManageEventTypes: boolean
}

export function Kalender({ view, date, today, now, events: loadedEvents, eventTypes, mayManageEventTypes }: Props) {
    const isNarrow = useSchmalesFenster()
    const { hiddenTypeIds, setTypeShown } = useVeranstaltungsartfilter()
    const [isFilterOpen, setIsFilterOpen] = useState(false)
    const [shownMonth, setShownMonth] = useState({ date, month: date.slice(0, 7) })
    const [notice, setNotice] = useState<CalendarNotice>()
    const { shownEvents: events, moveEvent, resizeEvent } = useZeitraumAendern(loadedEvents, setNotice)
    const {
        panel,
        selectedEvent,
        isPending,
        explicitDate,
        calendarArea,
        pageHeading,
        triggerElement,
        navigate,
        close,
        finishChange,
        openEvent,
        selectEvent,
        createAt,
        create,
        showMore,
        edit,
        changeValues,
        finishDeletion,
        refresh,
    } = useKalenderPanel({ view, date, today, events, eventTypes, isNarrow, setNotice })

    if (shownMonth.date !== date) {
        setShownMonth({ date, month: date.slice(0, 7) })
    }

    const shownView = effectiveView(view, isNarrow ?? false)
    const editedEvent = panel?.kind === 'formular' ? events.find((event) => event.id === panel.eventId) : undefined

    const filterableTypes = eventTypes.filter((type) => !type.isArchived || events.some((event) => event.type.id === type.id))
    const draft = panel?.kind === 'formular' ? draftEvent(panel.values, panel.eventId ?? draftEventId, eventTypes) : undefined
    const calendarEvents = [
        ...events.filter((event) => !hiddenTypeIds.includes(event.type.id) && event.id !== draft?.id).map(toCalendarEvent),
        ...(draft ? [draft] : []),
    ]

    const changeView = (next: CalendarView) => navigate({ view: next, date: explicitDate })
    const showDate = (next: string | undefined) => navigate({ view, date: next })
    const openDay = (day: string) => navigate({ view: 'tag', date: day })
    const selectUnlessDraft = (event: CalendarEvent, element: HTMLElement) => {
        if (event.id !== draft?.id) selectEvent(event, element)
    }

    // Am Handy gibt es kein Drag & Drop (ADR 0011).
    const unlessNarrow = (change: typeof moveEvent) =>
        isNarrow ? undefined : (event: CalendarEvent, period: CalendarPeriod) => change(event.id, period, refresh)

    const sundays = <SonntageAnlegen eventTypes={eventTypes} className="w-full" onCreated={finishChange} />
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
                    onSelectEvent={selectUnlessDraft}
                    onSelectEmpty={createAt}
                    onOpenDay={openDay}
                    onMoveEvent={unlessNarrow(moveEvent)}
                    onResizeEvent={unlessNarrow(resizeEvent)}
                />
            )
        }
        if (shownView === 'liste') {
            const { from, to } = monthPeriod(date)
            const eventsInMonth = calendarEvents.filter((event) => dayOf(event.start) <= to && lastDayOf(event) >= from)
            return <CalendarList events={eventsInMonth} month={date.slice(0, 7)} emptyText="Keine Veranstaltungen in diesem Monat." onSelectEvent={selectUnlessDraft} onOpenDay={openDay} />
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
                    onSelectEvent={selectUnlessDraft}
                />
            )
        }
        return (
            <CalendarMonth
                month={date.slice(0, 7)}
                today={today}
                events={calendarEvents}
                onSelectEvent={selectUnlessDraft}
                onSelectEmpty={createAt}
                onOpenDay={openDay}
                onShowMore={showMore}
                onMoveEvent={unlessNarrow(moveEvent)}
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
                    onChange={changeValues}
                    onSaved={() => finishChange('Veranstaltung gespeichert')}
                    onCancel={close}
                />
            )
        }
        if (panel?.kind === 'mehr') {
            return (
                <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                        <h2 className="text-xl">{longDate(panel.day)}</h2>
                        <Button variant="ghost" size="icon" aria-label="Schließen" onClick={close}>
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
                    onEdit={() => edit(selectedEvent)}
                    onDeleted={finishDeletion}
                    onClose={close}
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
                            <Button variant={panel?.kind === 'formular' ? 'outline' : 'default'} className="w-full" onClick={(click) => create(click.currentTarget)}>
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
                    {notice && <CalendarNoticeBanner notice={notice} />}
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
                    <FloatingButton label="Veranstaltung anlegen" onClick={(click) => create(click.currentTarget)}>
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
                    onClose={close}
                >
                    {renderPanelContent()}
                </AnchoredPanel>
            )}
        </>
    )
}

function CalendarNoticeBanner({ notice: { text, error, undo } }: { notice: CalendarNotice }) {
    return (
        <>
            {error && <Notice variant="fehler">{error}</Notice>}
            {text && (
                <Notice role="status">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <span>{text}</span>
                        {undo && (
                            <Button variant="outline" onClick={undo}>
                                Rückgängig
                            </Button>
                        )}
                    </div>
                </Notice>
            )}
        </>
    )
}
