import { type KeyboardEvent, useEffect, useRef, useState } from 'react'
import { CalendarBar } from '@repo/ui/components/CalendarBar'
import type { CalendarEvent, OpenDay, SelectEmpty, SelectEvent } from '@repo/ui/lib/calendarEvent'
import { calendarFocusClass, calendarSurfaceClass } from '@repo/ui/lib/calendarColors'
import { type Block, layoutBars, layoutTimedDay, visibleSpan } from '@repo/ui/lib/calendarLayout'
import {
    MINUTES_PER_DAY,
    WEEKDAYS_SHORT,
    dayNumber,
    dayOf,
    eventName,
    isMultiDay,
    isoWeekNumber,
    longDate,
    minutesSinceMidnight,
    shortDate,
    timeOf,
    weekOf,
    weekdayIndex,
} from '@repo/ui/lib/calendarTime'
import { cn } from '@repo/ui/lib/utils'

const PIXELS_PER_HOUR = 48
const SLOT_MINUTES = 30
const SLOTS_PER_DAY = MINUTES_PER_DAY / SLOT_MINUTES
const HOURS = Array.from({ length: 24 }, (_, hour) => hour)
const OPENING_MINUTE = 8.5 * 60
const MINUTES_FOR_ONE_LINE = 45
const MINUTES_FOR_LOCATION = 90
const MINUTES_FOR_WRAPPING_TITLE = 120

// Sonst bleibt ein fokussiertes Ziel hinter dem stehenden Kopf liegen. Als `scroll-padding` am Raster würde der Abstand
// auch für den Kopf selbst gelten und beim Fokus darin nach 0:00 springen.
const belowHeaderClass = 'scroll-mt-(--calendar-header-height)'
// Der Rahmen liegt als eigene Ebene über den Blöcken, ohne dass die halbe Stunde ihnen die Klicks nimmt.
const slotFocusClass =
    'relative outline-none focus-visible:after:pointer-events-none focus-visible:after:absolute focus-visible:after:inset-0 focus-visible:after:z-10 focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-ring'

const pixels = (minutes: number) => (minutes / 60) * PIXELS_PER_HOUR
const twoDigits = (value: number) => String(value).padStart(2, '0')
const slotTime = (slot: number) => `${twoDigits(Math.floor((slot * SLOT_MINUTES) / 60))}:${twoDigits((slot * SLOT_MINUTES) % 60)}`

type SlotPosition = { column: number; slot: number }

const arrowSteps: Record<string, SlotPosition> = {
    ArrowUp: { column: 0, slot: -1 },
    ArrowDown: { column: 0, slot: 1 },
    ArrowLeft: { column: -1, slot: 0 },
    ArrowRight: { column: 1, slot: 0 },
}

export function CalendarTimeGrid({
    view,
    date,
    now,
    events,
    onSelectEvent,
    onSelectEmpty,
    onOpenDay,
    className,
}: {
    view: 'day' | 'week'
    date: string
    now: string
    events: CalendarEvent[]
    onSelectEvent?: SelectEvent
    onSelectEmpty?: SelectEmpty
    onOpenDay?: OpenDay
    className?: string
}) {
    const days = view === 'week' ? weekOf(date) : [date]
    const today = dayOf(now)
    const columns = { gridTemplateColumns: `3.75rem repeat(${days.length}, minmax(0, 1fr))` }
    const multiDayBars = layoutBars(events.filter(isMultiDay), days)
    const scrollArea = useRef<HTMLDivElement>(null)
    const header = useRef<HTMLDivElement>(null)
    const [tabStop, setTabStop] = useState<SlotPosition>({ column: 0, slot: OPENING_MINUTE / SLOT_MINUTES })
    const tabColumn = Math.min(tabStop.column, days.length - 1)

    useEffect(() => {
        scrollArea.current!.scrollTop = pixels(OPENING_MINUTE)
    }, [])

    useEffect(() => {
        scrollArea.current!.style.setProperty('--calendar-header-height', `${header.current!.offsetHeight}px`)
    })

    function moveFocus(keyDown: KeyboardEvent, from: SlotPosition) {
        const step = arrowSteps[keyDown.key]
        if (!step) return
        keyDown.preventDefault()
        const column = Math.min(Math.max(from.column + step.column, 0), days.length - 1)
        const slot = Math.min(Math.max(from.slot + step.slot, 0), SLOTS_PER_DAY - 1)
        scrollArea.current!.querySelector<HTMLElement>(`[data-position="${column}-${slot}"]`)!.focus()
    }

    return (
        <div
            ref={scrollArea}
            data-slot="calendar-time-grid"
            className={cn('h-[40rem] overflow-y-auto rounded-xl border bg-card', className)}
        >
            <div ref={header} className="sticky top-0 z-20 border-b bg-card">
                <div className="grid" style={columns}>
                    <span className="self-end px-2 pb-1 text-sm text-muted-foreground">
                        {view === 'week' && `KW ${isoWeekNumber(days[0])}`}
                    </span>
                    {days.map((day) => (
                        <button
                            key={day}
                            type="button"
                            aria-label={`${longDate(day)} öffnen`}
                            aria-current={day === today ? 'date' : undefined}
                            onClick={() => onOpenDay?.(day)}
                            className={cn('flex flex-col items-center py-2 hover:bg-muted', calendarFocusClass)}
                        >
                            <span className="text-sm font-semibold text-muted-foreground">{WEEKDAYS_SHORT[weekdayIndex(day)]}</span>
                            <span
                                className={cn(
                                    'flex size-8 items-center justify-center rounded-full text-xl font-semibold',
                                    day === today && 'bg-primary text-primary-foreground',
                                )}
                            >
                                {dayNumber(day)}
                            </span>
                        </button>
                    ))}
                </div>
                <div className="grid pb-1" style={columns}>
                    <span className="px-2 text-sm hyphens-manual text-muted-foreground">mehr&shy;tägig</span>
                    <div
                        data-slot="calendar-multi-day"
                        className="grid min-h-6 auto-rows-min gap-y-0.5"
                        style={{ gridColumn: `2 / span ${days.length}`, gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` }}
                    >
                        {multiDayBars.map((bar) => (
                            <CalendarBar key={bar.event.id} bar={bar} onSelectEvent={onSelectEvent} />
                        ))}
                    </div>
                </div>
            </div>
            <div className="grid" style={columns}>
                <div aria-hidden="true" className="relative" style={{ height: pixels(MINUTES_PER_DAY) }}>
                    {HOURS.slice(1).map((hour) => (
                        <span
                            key={hour}
                            className="absolute right-2 -translate-y-1/2 text-sm text-muted-foreground"
                            style={{ top: hour * PIXELS_PER_HOUR }}
                        >
                            {twoDigits(hour)}:00
                        </span>
                    ))}
                </div>
                {days.map((day, column) => (
                    <div key={day} data-slot="calendar-day-column" className="relative border-l">
                        {Array.from({ length: SLOTS_PER_DAY }, (_, slot) => (
                            <button
                                key={slot}
                                type="button"
                                data-position={`${column}-${slot}`}
                                tabIndex={column === tabColumn && slot === tabStop.slot ? 0 : -1}
                                aria-label={`Veranstaltung am ${shortDate(day)} um ${slotTime(slot)} anlegen`}
                                onFocus={() => setTabStop({ column, slot })}
                                onKeyDown={(keyDown) => moveFocus(keyDown, { column, slot })}
                                onClick={(click) => onSelectEmpty?.({ day, time: slotTime(slot) }, click.currentTarget)}
                                className={cn('block w-full hover:bg-muted/50', slot % 2 === 1 && 'border-b', belowHeaderClass, slotFocusClass)}
                                style={{ height: pixels(SLOT_MINUTES) }}
                            />
                        ))}
                        {layoutTimedDay(events, day).map((block) => (
                            <TimeBlock
                                key={block.event.id}
                                block={block}
                                narrow={view === 'week' && block.columnCount > 1}
                                onSelectEvent={onSelectEvent}
                            />
                        ))}
                        {day === today && (
                            <div
                                aria-hidden="true"
                                data-slot="calendar-now"
                                className="pointer-events-none absolute inset-x-0 z-10 h-0.5 -translate-y-1/2 bg-destructive"
                                style={{ top: pixels(minutesSinceMidnight(now)) }}
                            />
                        )}
                    </div>
                ))}
            </div>
        </div>
    )
}

function TimeBlock({ block, narrow, onSelectEvent }: { block: Block; narrow: boolean; onSelectEvent?: SelectEvent }) {
    const { event, startMinute, endMinute, column, columnCount } = block
    const { top, bottom } = visibleSpan({ startMinute, endMinute })
    const minutes = bottom - top
    const oneLine = minutes < MINUTES_FOR_ONE_LINE

    return (
        <button
            type="button"
            data-slot="calendar-block"
            aria-label={eventName(event)}
            onClick={(click) => onSelectEvent?.(event, click.currentTarget)}
            style={{
                top: pixels(top),
                height: pixels(minutes),
                left: `${(column / columnCount) * 100}%`,
                width: `${100 / columnCount}%`,
            }}
            className={cn(
                'absolute flex flex-col overflow-hidden rounded-md border border-card px-1.5 text-left text-sm hyphens-auto hover:brightness-95',
                !oneLine && 'py-0.5',
                calendarSurfaceClass[event.color],
                belowHeaderClass,
                calendarFocusClass,
            )}
        >
            {oneLine ? (
                <span className="w-full truncate leading-4">
                    <span className="font-semibold">{event.title}</span> {timeOf(event.start)}
                </span>
            ) : narrow ? (
                <>
                    <span>{timeOf(event.start)}</span>
                    <span className="font-semibold">{event.title}</span>
                </>
            ) : (
                <>
                    <span className={cn('w-full font-semibold', minutes < MINUTES_FOR_WRAPPING_TITLE && 'truncate')}>
                        {event.title}
                    </span>
                    <span>
                        {timeOf(event.start)} bis {timeOf(event.end)}
                    </span>
                    {event.location && minutes >= MINUTES_FOR_LOCATION && <span>{event.location}</span>}
                </>
            )}
        </button>
    )
}
