import type { CSSProperties, PointerEvent, ReactNode, Ref } from 'react'
import type { CalendarEvent, SelectEvent } from '@repo/ui/lib/calendarEvent'
import { calendarFocusClass, calendarSurfaceClass } from '@repo/ui/lib/calendarColors'
import { eventName, timeOf } from '@repo/ui/lib/calendarTime'
import { cn } from '@repo/ui/lib/utils'

const MINUTES_FOR_ONE_LINE = 45
const MINUTES_FOR_LOCATION = 90
const MINUTES_FOR_WRAPPING_TITLE = 120

/** `minutes` ist die sichtbare Dauer und bestimmt, was hineinpasst, Lage und Größe kommen von außen. */
export function CalendarBlock({
    event,
    minutes,
    narrow = false,
    onSelectEvent,
    className,
    style,
    ref,
    onPointerDown,
    showEndInOneLine = false,
    children,
}: {
    event: CalendarEvent
    minutes: number
    narrow?: boolean
    onSelectEvent?: SelectEvent
    className?: string
    style?: CSSProperties
    ref?: Ref<HTMLButtonElement>
    onPointerDown?: (event: PointerEvent) => void
    showEndInOneLine?: boolean
    children?: ReactNode
}) {
    const oneLine = minutes < MINUTES_FOR_ONE_LINE

    return (
        <button
            ref={ref}
            onPointerDown={onPointerDown}
            type="button"
            data-slot="calendar-block"
            data-event-id={event.id}
            aria-label={eventName(event)}
            onClick={(click) => onSelectEvent?.(event, click.currentTarget)}
            style={style}
            className={cn(
                'flex flex-col overflow-hidden rounded-md border border-card px-1.5 text-left text-sm hyphens-auto hover:brightness-95',
                !oneLine && 'py-0.5',
                calendarSurfaceClass[event.color],
                calendarFocusClass,
                className,
            )}
        >
            {oneLine ? (
                <span className="w-full truncate leading-4">
                    {showEndInOneLine ? (
                        <>
                            {timeOf(event.start)} bis {timeOf(event.end)} <span className="font-semibold">{event.title}</span>
                        </>
                    ) : (
                        <>
                            <span className="font-semibold">{event.title}</span> {timeOf(event.start)}
                        </>
                    )}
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
            {children}
        </button>
    )
}
