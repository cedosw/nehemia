import { type KeyboardEvent, type PointerEvent, type ReactNode, type Ref, useEffect, useRef, useState } from 'react'
import { DndContext, useDroppable } from '@dnd-kit/core'
import { CalendarBar } from '@repo/ui/components/CalendarBar'
import { CalendarBlock } from '@repo/ui/components/CalendarBlock'
import { CalendarMovePreview } from '@repo/ui/components/CalendarMovePreview'
import { CalendarResizeHandle } from '@repo/ui/components/CalendarResizeHandle'
import { type ChangeEventPeriod, useCalendarDrag, useDraggableEvent, useResizeHandle } from '@repo/ui/hooks/useCalendarDrag'
import type { CalendarEvent, OpenDay, SelectEmpty, SelectEvent } from '@repo/ui/lib/calendarEvent'
import { calendarFocusClass } from '@repo/ui/lib/calendarColors'
import { type Block, layoutBars, layoutTimedDay, visibleSpan } from '@repo/ui/lib/calendarLayout'
import { type ResizeEdge, dayOfEdge, moveInTimeGrid, resizeInTimeGrid } from '@repo/ui/lib/calendarMove'
import {
    MINUTES_PER_DAY,
    WEEKDAYS_SHORT,
    dayNumber,
    dayOf,
    daysBetween,
    isMultiDay,
    isoWeekNumber,
    longDate,
    minutesSinceMidnight,
    shortDate,
    weekOf,
    weekdayIndex,
} from '@repo/ui/lib/calendarTime'
import { cn } from '@repo/ui/lib/utils'

const PIXELS_PER_HOUR = 48
const SLOT_MINUTES = 30
const SLOTS_PER_DAY = MINUTES_PER_DAY / SLOT_MINUTES
const HOURS = Array.from({ length: 24 }, (_, hour) => hour)
const OPENING_MINUTE = 8.5 * 60

// Sonst bleibt ein fokussiertes Ziel hinter dem stehenden Kopf liegen. Als `scroll-padding` am Raster würde der Abstand
// auch für den Kopf selbst gelten und beim Fokus darin nach 0:00 springen.
const belowHeaderClass = 'scroll-mt-(--calendar-header-height)'
// Der Rahmen liegt als eigene Ebene über den Blöcken, ohne dass die halbe Stunde ihnen die Klicks nimmt.
const slotFocusClass =
    'relative outline-none focus-visible:after:pointer-events-none focus-visible:after:absolute focus-visible:after:inset-0 focus-visible:after:z-10 focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-ring'

const pixels = (minutes: number) => (minutes / 60) * PIXELS_PER_HOUR
const minutesFor = (distance: number) => (distance / PIXELS_PER_HOUR) * 60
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
    onMoveEvent,
    onResizeEvent,
    className,
}: {
    view: 'day' | 'week'
    date: string
    now: string
    events: CalendarEvent[]
    onSelectEvent?: SelectEvent
    onSelectEmpty?: SelectEmpty
    onOpenDay?: OpenDay
    onMoveEvent?: ChangeEventPeriod
    onResizeEvent?: ChangeEventPeriod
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

    const { context, preview, draggedId, isResizing, isMovable, isResizable } = useCalendarDrag({
        onMoveEvent,
        resizing: onResizeEvent && {
            onResizeEvent,
            periodFor: (event, edge, distanceY) => resizeInTimeGrid(event, edge, minutesFor(distanceY)),
        },
        periodFor: ({ event, grabbedDay, targetDay, distanceY }) =>
            moveInTimeGrid(event, daysBetween(grabbedDay, targetDay), minutesFor(distanceY)),
        isVisible: ({ x, y }) => {
            const area = scrollArea.current!.getBoundingClientRect()
            return x >= area.left && x <= area.right && y >= header.current!.getBoundingClientRect().bottom && y <= area.bottom
        },
    })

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
        <DndContext {...context}>
            <div
                ref={scrollArea}
                data-slot="calendar-time-grid"
                className={cn('h-[40rem] overflow-y-auto rounded-xl border bg-card', isResizing && 'cursor-ns-resize **:cursor-ns-resize', className)}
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
                        <DayColumn key={day} day={day}>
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
                                <DraggableTimeBlock
                                    key={block.event.id}
                                    block={block}
                                    day={day}
                                    narrow={view === 'week' && block.columnCount > 1}
                                    isMovable={isMovable}
                                    isResizable={isResizable}
                                    isDragged={block.event.id === draggedId}
                                    onSelectEvent={onSelectEvent}
                                />
                            ))}
                            {preview &&
                                layoutTimedDay([preview], day).map((block) => (
                                    <CalendarMovePreview key="preview">
                                        {(className) => <TimeBlock block={block} narrow={false} showEndInOneLine={isResizing} className={cn('z-10', className)} />}
                                    </CalendarMovePreview>
                                ))}
                            {day === today && (
                                <div
                                    aria-hidden="true"
                                    data-slot="calendar-now"
                                    className="pointer-events-none absolute inset-x-0 z-10 h-0.5 -translate-y-1/2 bg-destructive"
                                    style={{ top: pixels(minutesSinceMidnight(now)) }}
                                />
                            )}
                        </DayColumn>
                    ))}
                </div>
            </div>
        </DndContext>
    )
}

function DayColumn({ day, children }: { day: string; children: ReactNode }) {
    const { setNodeRef } = useDroppable({ id: day, data: { day } })

    return (
        <div ref={setNodeRef} data-slot="calendar-day-column" data-day={day} className="relative border-l">
            {children}
        </div>
    )
}

function DraggableTimeBlock({
    day,
    isMovable,
    isResizable,
    isDragged,
    ...props
}: {
    block: Block
    day: string
    narrow: boolean
    isMovable: boolean
    isResizable: boolean
    isDragged: boolean
    onSelectEvent?: SelectEvent
}) {
    const { event } = props.block
    const dragProps = useDraggableEvent(event, [day], { isMovable, isDragged })
    const resizeHandleFor = (edge: ResizeEdge) =>
        isResizable && !event.isDraft && dayOfEdge(event, edge) === day && <ResizeHandle event={event} edge={edge} day={day} />

    return (
        <TimeBlock {...props} {...dragProps}>
            {resizeHandleFor('start')}
            {resizeHandleFor('end')}
        </TimeBlock>
    )
}

function ResizeHandle({ event, edge, day }: { event: CalendarEvent; edge: ResizeEdge; day: string }) {
    return <CalendarResizeHandle edge={edge} {...useResizeHandle(event, edge, day)} />
}

function TimeBlock({
    block,
    narrow,
    onSelectEvent,
    className,
    ref,
    onPointerDown,
    showEndInOneLine,
    children,
}: {
    block: Block
    narrow: boolean
    onSelectEvent?: SelectEvent
    className?: string
    ref?: Ref<HTMLButtonElement>
    onPointerDown?: (event: PointerEvent) => void
    showEndInOneLine?: boolean
    children?: ReactNode
}) {
    const { event, startMinute, endMinute, column, columnCount } = block
    const { top, bottom } = visibleSpan({ startMinute, endMinute })
    const minutes = bottom - top

    return (
        <CalendarBlock
            ref={ref}
            onPointerDown={onPointerDown}
            event={event}
            minutes={minutes}
            narrow={narrow}
            onSelectEvent={onSelectEvent}
            showEndInOneLine={showEndInOneLine}
            className={cn('group absolute', belowHeaderClass, className)}
            style={{
                top: pixels(top),
                height: pixels(minutes),
                left: `${(column / columnCount) * 100}%`,
                width: `${100 / columnCount}%`,
            }}
        >
            {children}
        </CalendarBlock>
    )
}
