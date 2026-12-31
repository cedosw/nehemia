import type { CalendarEvent } from '@repo/ui/lib/calendarEvent'
import { MINUTES_PER_DAY, addMinutes, dayOf, minutesBetween, minutesSinceMidnight } from '@repo/ui/lib/calendarTime'

const SNAP_MINUTES = 15

export type CalendarPeriod = Pick<CalendarEvent, 'start' | 'end'>

const startingAt = (event: CalendarPeriod, start: string): CalendarPeriod => ({
    start,
    end: addMinutes(start, minutesBetween(event.start, event.end)),
})

export function moveByDays(event: CalendarPeriod, days: number): CalendarPeriod {
    return startingAt(event, addMinutes(event.start, days * MINUTES_PER_DAY))
}

export function moveInTimeGrid(event: CalendarPeriod, days: number, minutes: number): CalendarPeriod {
    const oldMinute = minutesSinceMidnight(event.start)
    // Ein reiner Tageswechsel soll eine Uhrzeit neben dem Raster nicht nebenbei ändern.
    const snappedMinute = Math.round(minutes / SNAP_MINUTES) === 0 ? oldMinute : Math.round((oldMinute + minutes) / SNAP_MINUTES) * SNAP_MINUTES
    return startingAt(event, addMinutes(`${dayOf(event.start)}T00:00`, days * MINUTES_PER_DAY + snappedMinute))
}

export function daysBetween(from: string, to: string) {
    return minutesBetween(from, to) / MINUTES_PER_DAY
}
