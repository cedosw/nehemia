import { CalendarBar } from '@repo/ui/components/CalendarBar'
import type { CalendarEvent, OpenDay, SelectEmpty, SelectEvent } from '@repo/ui/lib/calendarEvent'
import { calendarFocusClass, filledFocusClass } from '@repo/ui/lib/calendarColors'
import { layoutBars, limitRows, monthWeeks } from '@repo/ui/lib/calendarLayout'
import { WEEKDAYS_SHORT, longDate, monthGridDayLabel, shortDate } from '@repo/ui/lib/calendarTime'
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
}: {
    month: string
    today: string
    events: CalendarEvent[]
    onSelectEvent?: SelectEvent
    onSelectEmpty?: SelectEmpty
    onOpenDay?: OpenDay
    onShowMore?: (day: string, element: HTMLElement) => void
}) {
    const weeks = monthWeeks(month)
    const rows = weeks.length > 5 ? ROWS_IN_SIX_WEEK_MONTH : ROWS_IN_SHORT_MONTH

    return (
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
                                <button
                                    key={day}
                                    type="button"
                                    aria-label={`Veranstaltung am ${shortDate(day)} anlegen`}
                                    onClick={(click) => onSelectEmpty?.({ day }, click.currentTarget)}
                                    className={cn(
                                        'border-l first:border-l-0 hover:bg-muted/50',
                                        !day.startsWith(month) && 'bg-background',
                                        calendarFocusClass,
                                    )}
                                />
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
                                <CalendarBar key={bar.event.id} bar={bar} firstRow={2} onSelectEvent={onSelectEvent} />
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
    )
}
