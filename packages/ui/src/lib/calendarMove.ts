import type { CalendarEvent } from '@repo/ui/lib/calendarEvent'
import { MINUTES_PER_DAY, addMinutes, dayOf, minutesBetween, minutesSinceMidnight } from '@repo/ui/lib/calendarTime'

const SNAP_MINUTES = 15
const MINIMUM_DURATION_MINUTES = SNAP_MINUTES
/** Ab 24 Stunden wäre es kein Block mehr, sondern ein Balken in der Zeile „mehrtägig“. */
const MAXIMUM_TIMED_DURATION_MINUTES = MINUTES_PER_DAY - SNAP_MINUTES

export type CalendarPeriod = Pick<CalendarEvent, 'start' | 'end'>

export type ResizeEdge = 'start' | 'end'

/** Der Tag, in dessen Spalte die Kante liegt: Ein Ende um 0:00 ist die Unterkante des Vortags. */
export const dayOfEdge = (event: CalendarPeriod, edge: ResizeEdge) => dayOf(edge === 'start' ? event.start : addMinutes(event.end, -1))

const snapped = (minute: number) => Math.round(minute / SNAP_MINUTES) * SNAP_MINUTES

// Zeitpunkte als `YYYY-MM-DDTHH:mm` sortieren wie Text.
const clamp = (dateTime: string, earliest: string, latest: string) => (dateTime < earliest ? earliest : dateTime > latest ? latest : dateTime)
const later = (first: string, second: string) => (first > second ? first : second)
const earlier = (first: string, second: string) => (first < second ? first : second)

export function resizeInTimeGrid(event: CalendarPeriod, edge: ResizeEdge, minutes: number): CalendarPeriod {
    const { start, end } = event
    if (snapped(minutes) === 0) return { start, end }
    const midnight = `${dayOfEdge(event, edge)}T00:00`
    const dragged = addMinutes(midnight, snapped(minutesBetween(midnight, event[edge]) + minutes))
    const lastStartOfDay = addMinutes(midnight, MINUTES_PER_DAY - SNAP_MINUTES)
    const endOfDay = addMinutes(midnight, MINUTES_PER_DAY)
    const earliestStart = later(midnight, addMinutes(end, -MAXIMUM_TIMED_DURATION_MINUTES))
    const latestStart = earlier(lastStartOfDay, addMinutes(end, -MINIMUM_DURATION_MINUTES))
    const earliestEnd = later(midnight, addMinutes(start, MINIMUM_DURATION_MINUTES))
    const latestEnd = earlier(endOfDay, addMinutes(start, MAXIMUM_TIMED_DURATION_MINUTES))
    const [earliest, latest] = edge === 'start' ? [earliestStart, latestStart] : [earliestEnd, latestEnd]
    // Eine kürzere Veranstaltung an Mitternacht lässt sich an dieser Kante nicht verlängern, ohne den Tag zu verlassen.
    if (earliest > latest) return { start, end }
    return { start, end, [edge]: clamp(dragged, earliest, latest) }
}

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
    const snappedMinute = snapped(minutes) === 0 ? oldMinute : snapped(oldMinute + minutes)
    return startingAt(event, addMinutes(`${dayOf(event.start)}T00:00`, days * MINUTES_PER_DAY + snappedMinute))
}
