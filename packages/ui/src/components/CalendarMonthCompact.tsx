import { CalendarListEntry } from '@repo/ui/components/CalendarList'
import { EmptyState } from '@repo/ui/components/EmptyState'
import type { CalendarEvent, OpenDay, SelectEvent } from '@repo/ui/lib/calendarEvent'
import { calendarDotClass, calendarFocusClass } from '@repo/ui/lib/calendarColors'
import { monthWeeks } from '@repo/ui/lib/calendarLayout'
import { WEEKDAYS_SHORT, compareByStart, coversDay, dayNumber, longDate } from '@repo/ui/lib/calendarTime'
import { cn } from '@repo/ui/lib/utils'

const MAXIMUM_DOTS = 3

export function CalendarMonthCompact({
    month,
    today,
    selected,
    events,
    emptyText,
    headingLevel,
    onSelectDay,
    onSelectEvent,
}: {
    month: string
    today: string
    selected: string
    events: CalendarEvent[]
    emptyText: string
    headingLevel: 2 | 3
    onSelectDay: OpenDay
    onSelectEvent?: SelectEvent
}) {
    const sorted = [...events].sort(compareByStart)
    const eventsOn = (day: string) => sorted.filter((event) => coversDay(event, day))
    const selectedEvents = eventsOn(selected)
    const DayHeading = `h${headingLevel}` as const

    return (
        <div data-slot="calendar-month-compact" className="flex flex-col gap-4">
            <div className="rounded-xl border bg-card p-1">
                <div className="grid grid-cols-7 text-center text-sm font-semibold text-muted-foreground">
                    {WEEKDAYS_SHORT.map((weekday) => (
                        <span key={weekday} className="py-1">
                            {weekday}
                        </span>
                    ))}
                </div>
                <div className="grid grid-cols-7">
                    {monthWeeks(month)
                        .flat()
                        .map((day) => {
                            const onThisDay = eventsOn(day)
                            const count = onThisDay.length === 1 ? '1 Veranstaltung' : `${onThisDay.length} Veranstaltungen`
                            return (
                                <button
                                    key={day}
                                    type="button"
                                    aria-label={`${longDate(day)}, ${count}`}
                                    aria-current={day === today ? 'date' : undefined}
                                    aria-pressed={day === selected}
                                    onClick={() => onSelectDay(day)}
                                    className={cn(
                                        'flex h-13 flex-col items-center gap-1 rounded-lg pt-1',
                                        day === selected ? 'bg-saarwasser' : 'hover:bg-muted',
                                        calendarFocusClass,
                                    )}
                                >
                                    <span
                                        className={cn(
                                            'flex size-7 items-center justify-center rounded-full font-semibold',
                                            !day.startsWith(month) && 'font-normal text-muted-foreground',
                                            day === today && 'bg-primary font-semibold text-primary-foreground',
                                        )}
                                    >
                                        {dayNumber(day)}
                                    </span>
                                    <span aria-hidden="true" className="flex gap-0.5">
                                        {onThisDay.slice(0, MAXIMUM_DOTS).map((event) => (
                                            <span
                                                key={event.id}
                                                data-slot="calendar-dot"
                                                className={cn('size-1.5 rounded-full', calendarDotClass[event.color])}
                                            />
                                        ))}
                                    </span>
                                </button>
                            )
                        })}
                </div>
            </div>
            <DayHeading className="font-heading text-xl font-semibold">{longDate(selected)}</DayHeading>
            <div className="@container rounded-xl border bg-card p-2">
                {selectedEvents.length === 0 ? (
                    <EmptyState>{emptyText}</EmptyState>
                ) : (
                    <ul>
                        {selectedEvents.map((event) => (
                            <li key={event.id}>
                                <CalendarListEntry event={event} onSelectEvent={onSelectEvent} />
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </div>
    )
}
