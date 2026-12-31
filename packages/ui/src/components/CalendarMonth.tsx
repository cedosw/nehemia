import { DndContext, useDroppable } from '@dnd-kit/core'
import { CalendarBar } from '@repo/ui/components/CalendarBar'
import { CalendarMovePreview } from '@repo/ui/components/CalendarMovePreview'
import { type ChangeEventPeriod, useCalendarDrag, useDraggableEvent } from '@repo/ui/hooks/useCalendarDrag'
import type { CalendarEvent, OpenDay, SelectEmpty, SelectEvent } from '@repo/ui/lib/calendarEvent'
import { calendarFocusClass, filledFocusClass } from '@repo/ui/lib/calendarColors'
import { type Bar, layoutBars, limitRows, monthWeeks } from '@repo/ui/lib/calendarLayout'
import { moveByDays } from '@repo/ui/lib/calendarMove'
import { WEEKDAYS_SHORT, daysBetween, longDate, monthGridDayLabel, shortDate } from '@repo/ui/lib/calendarTime'
import { cn } from '@repo/ui/lib/utils'

const ROWS_IN_SHORT_MONTH = 4
const ROWS_IN_SIX_WEEK_MONTH = 3

export function CalendarMonth({
    month,
    today,
    events,
    onSelectEvent,
    onSelectEmpty,
    onOpenDay,
    onShowMore,
    onMoveEvent,
}: {
    month: string
    today: string
    events: CalendarEvent[]
    onSelectEvent?: SelectEvent
    onSelectEmpty?: SelectEmpty
    onOpenDay?: OpenDay
    onShowMore?: (day: string, element: HTMLElement) => void
    onMoveEvent?: ChangeEventPeriod
}) {
    const weeks = monthWeeks(month)
    const rows = weeks.length > 5 ? ROWS_IN_SIX_WEEK_MONTH : ROWS_IN_SHORT_MONTH

    const { context, preview, draggedId, isMovable } = useCalendarDrag({
        onMoveEvent,
        periodFor: ({ event, grabbedDay, targetDay }) => moveByDays(event, daysBetween(grabbedDay, targetDay)),
    })

    return (
        <DndContext {...context}>
            <div data-slot="calendar-month" className="overflow-hidden rounded-xl border bg-card">
                <div className="grid grid-cols-7 text-center text-sm font-semibold text-muted-foreground">
                    {WEEKDAYS_SHORT.map((weekday) => (
                        <span key={weekday} className="py-2">
                            {weekday}
                        </span>
                    ))}
                </div>
                {weeks.map((week) => {
                    const { visible, hiddenPerColumn } = limitRows(layoutBars(events, week), rows)
                    return (
                        <div key={week[0]} data-slot="calendar-week" className="relative border-t">
                            <div className="absolute inset-0 grid grid-cols-7">
                                {week.map((day) => (
                                    <DayCell key={day} day={day} isOutsideMonth={!day.startsWith(month)} onSelectEmpty={onSelectEmpty} />
                                ))}
                            </div>
                            <div
                                className="pointer-events-none relative grid grid-cols-7 gap-y-0.5 pb-2"
                                style={{ gridTemplateRows: `2.25rem repeat(${rows}, 1.375rem)` }}
                            >
                                {week.map((day, column) => (
                                    <button
                                        key={day}
                                        type="button"
                                        aria-label={`${longDate(day)} öffnen`}
                                        aria-current={day === today ? 'date' : undefined}
                                        onClick={() => onOpenDay?.(day)}
                                        style={{ gridColumn: column + 1, gridRow: 1 }}
                                        className={cn(
                                            'pointer-events-auto m-1 h-7 min-w-7 justify-self-center rounded-full px-1.5 text-sm font-semibold',
                                            !day.startsWith(month) && 'font-normal text-muted-foreground',
                                            day === today ? 'bg-primary font-semibold text-primary-foreground' : 'hover:bg-muted',
                                            calendarFocusClass,
                                            day === today && filledFocusClass,
                                        )}
                                    >
                                        {monthGridDayLabel(day)}
                                    </button>
                                ))}
                                {visible.map((bar) => (
                                    <MonthBar
                                        key={bar.event.id}
                                        bar={bar}
                                        days={week.slice(bar.column, bar.column + bar.span)}
                                        isMovable={isMovable}
                                        isDragged={bar.event.id === draggedId}
                                        onSelectEvent={onSelectEvent}
                                    />
                                ))}
                                {preview &&
                                    layoutBars([preview], week).map((bar) => (
                                        <CalendarMovePreview key="preview">
                                            {(className) => <CalendarBar bar={bar} firstRow={2} className={className} />}
                                        </CalendarMovePreview>
                                    ))}
                                {week.map((day, column) =>
                                    hiddenPerColumn[column] > 0 ? (
                                        <button
                                            key={day}
                                            type="button"
                                            aria-label={`${hiddenPerColumn[column]} weitere am ${shortDate(day)} anzeigen`}
                                            onClick={(click) => onShowMore?.(day, click.currentTarget)}
                                            style={{ gridColumn: column + 1, gridRow: rows + 1 }}
                                            className={cn(
                                                'pointer-events-auto mx-0.5 truncate rounded-sm px-2 text-left text-sm font-semibold hover:bg-muted',
                                                calendarFocusClass,
                                            )}
                                        >
                                            +{hiddenPerColumn[column]} weitere
                                        </button>
                                    ) : null,
                                )}
                            </div>
                        </div>
                    )
                })}
            </div>
        </DndContext>
    )
}

function DayCell({ day, isOutsideMonth, onSelectEmpty }: { day: string; isOutsideMonth: boolean; onSelectEmpty?: SelectEmpty }) {
    const { setNodeRef } = useDroppable({ id: day, data: { day } })

    return (
        <button
            ref={setNodeRef}
            type="button"
            data-slot="calendar-day-cell"
            data-day={day}
            aria-label={`Veranstaltung am ${shortDate(day)} anlegen`}
            onClick={(click) => onSelectEmpty?.({ day }, click.currentTarget)}
            className={cn('border-l first:border-l-0 hover:bg-muted/50', isOutsideMonth && 'bg-background', calendarFocusClass)}
        />
    )
}

function MonthBar({
    bar,
    days,
    isMovable,
    isDragged,
    onSelectEvent,
}: {
    bar: Bar
    days: string[]
    isMovable: boolean
    isDragged: boolean
    onSelectEvent?: SelectEvent
}) {
    const dragProps = useDraggableEvent(bar.event, days, { isMovable, isDragged })

    return <CalendarBar {...dragProps} bar={bar} firstRow={2} onSelectEvent={onSelectEvent} />
}
