import type { PointerEvent, Ref } from 'react'
import type { Bar } from '@repo/ui/lib/calendarLayout'
import type { SelectEvent } from '@repo/ui/lib/calendarEvent'
import { calendarFocusClass, calendarSurfaceClass } from '@repo/ui/lib/calendarColors'
import { eventName, isMultiDay, timeOf } from '@repo/ui/lib/calendarTime'
import { cn } from '@repo/ui/lib/utils'

/** Ein Balken im Raster mit 7 oder weniger Tagesspalten, `firstRow` ist die Rasterzeile der obersten Balkenzeile. */
export function CalendarBar({
    bar,
    firstRow = 1,
    onSelectEvent,
    className,
    ref,
    onPointerDown,
}: {
    bar: Bar
    firstRow?: number
    onSelectEvent?: SelectEvent
    className?: string
    ref?: Ref<HTMLButtonElement>
    onPointerDown?: (event: PointerEvent) => void
}) {
    const { event, column, span, lane, continuesBefore, continuesAfter } = bar

    return (
        <button
            ref={ref}
            onPointerDown={onPointerDown}
            type="button"
            data-slot="calendar-bar"
            data-event-id={event.id}
            data-continues-before={continuesBefore || undefined}
            data-continues-after={continuesAfter || undefined}
            aria-label={eventName(event)}
            onClick={(click) => onSelectEvent?.(event, click.currentTarget)}
            style={{ gridColumn: `${column + 1} / span ${span}`, gridRow: lane + firstRow }}
            className={cn(
                'pointer-events-auto mx-0.5 flex h-[1.375rem] min-w-0 items-center gap-1 rounded-sm px-2 text-left text-sm hover:brightness-95',
                calendarSurfaceClass[event.color],
                calendarFocusClass,
                continuesBefore && 'ml-0 rounded-l-none',
                continuesAfter && 'mr-0 rounded-r-none',
                className,
            )}
        >
            <span className="min-w-0 flex-1 truncate">
                {!continuesBefore && <span>{timeOf(event.start)} </span>}
                <span className="font-semibold">{event.title}</span>
            </span>
            {isMultiDay(event) && !continuesAfter && <span className="shrink-0">bis {timeOf(event.end)}</span>}
        </button>
    )
}
