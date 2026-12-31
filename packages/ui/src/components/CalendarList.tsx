import { Chip } from '@repo/ui/components/Chip'
import { EmptyState } from '@repo/ui/components/EmptyState'
import type { CalendarEvent, OpenDay, SelectEvent } from '@repo/ui/lib/calendarEvent'
import { calendarChipVariant, calendarDotClass, calendarFocusClass } from '@repo/ui/lib/calendarColors'
import { WEEKDAYS_SHORT, compareByStart, dayNumber, dayOf, eventName, longDate, shortDayAndMonth, timeRange, weekdayIndex } from '@repo/ui/lib/calendarTime'
import { cn } from '@repo/ui/lib/utils'

export function CalendarList({
    events,
    emptyText,
    month,
    onSelectEvent,
    onOpenDay,
}: {
    events: CalendarEvent[]
    emptyText: string
    month?: string
    onSelectEvent?: SelectEvent
    onOpenDay?: OpenDay
}) {
    const sorted = [...events].sort(compareByStart)
    const days = [...new Set(sorted.map((event) => dayOf(event.start)))]

    return (
        <div data-slot="calendar-list" className="@container overflow-hidden rounded-xl border bg-card">
            {days.length === 0 && <EmptyState>{emptyText}</EmptyState>}
            {days.map((day) => (
                <div key={day} className="flex gap-2 border-t p-2 first:border-t-0">
                    <button
                        type="button"
                        aria-label={`${longDate(day)} öffnen`}
                        onClick={() => onOpenDay?.(day)}
                        className={cn(
                            'flex h-11 w-16 shrink-0 flex-col items-center justify-center rounded-lg hover:bg-muted @2xl:w-24 @2xl:flex-row @2xl:gap-3',
                            calendarFocusClass,
                        )}
                    >
                        {month && !day.startsWith(month) ? (
                            <span className="text-sm font-semibold whitespace-nowrap">{shortDayAndMonth(day)}</span>
                        ) : (
                            <span className="text-xl font-semibold">{dayNumber(day)}</span>
                        )}
                        <span className="text-sm text-muted-foreground">{WEEKDAYS_SHORT[weekdayIndex(day)]}</span>
                    </button>
                    <ul className="min-w-0 flex-1">
                        {sorted
                            .filter((event) => dayOf(event.start) === day)
                            .map((event) => (
                                <li key={event.id}>
                                    <CalendarListEntry event={event} onSelectEvent={onSelectEvent} />
                                </li>
                            ))}
                    </ul>
                </div>
            ))}
        </div>
    )
}

export function CalendarListEntry({ event, onSelectEvent }: { event: CalendarEvent; onSelectEvent?: SelectEvent }) {
    return (
        <button
            type="button"
            data-event-id={event.id}
            aria-label={[eventName(event), event.typeName, event.location].filter(Boolean).join(', ')}
            onClick={(click) => onSelectEvent?.(event, click.currentTarget)}
            className={cn('flex min-h-11 w-full items-center gap-3 rounded-lg px-2 py-1 text-left hover:bg-accent', calendarFocusClass)}
        >
            <span aria-hidden="true" className={cn('size-3 shrink-0 rounded-sm', calendarDotClass[event.color])} />
            <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-1 @2xl:grid @2xl:grid-cols-[11rem_minmax(0,1fr)_13rem_9rem] @2xl:gap-x-3">
                <span className="w-full font-semibold @2xl:col-start-2 @2xl:row-start-1">{event.title}</span>
                <span className="text-sm text-muted-foreground @2xl:col-start-1 @2xl:row-start-1 @2xl:text-base">{timeRange(event)}</span>
                {event.typeName && (
                    <span className="hidden @2xl:col-start-3 @2xl:row-start-1 @2xl:block">
                        <Chip variant={calendarChipVariant[event.color]}>{event.typeName}</Chip>
                    </span>
                )}
                {event.location && (
                    <>
                        <span aria-hidden="true" className="text-sm text-muted-foreground @2xl:hidden">
                            ·
                        </span>
                        <span className="text-sm text-muted-foreground @2xl:col-start-4 @2xl:row-start-1 @2xl:text-base">{event.location}</span>
                    </>
                )}
            </span>
        </button>
    )
}
