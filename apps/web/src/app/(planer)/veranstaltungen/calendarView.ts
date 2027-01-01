import type { EventModel } from '@repo/api-client'
import type { CalendarEvent } from '@repo/ui/lib/calendarEvent'
import { monthWeeks } from '@repo/ui/lib/calendarLayout'
import { addDays, addMonths, dayNumber, lastDayOfMonth, longDate, monthName, weekOf, weekTitle } from '@repo/ui/lib/calendarTime'

export const calendarViews = ['tag', 'woche', 'monat', 'liste'] as const
export type CalendarView = (typeof calendarViews)[number]

export const viewLabels: Record<CalendarView, string> = { tag: 'Tag', woche: 'Woche', monat: 'Monat', liste: 'Liste' }

type Parameter = string | string[] | undefined | null

export function parseView(value: Parameter): CalendarView | undefined {
    return calendarViews.find((view) => view === value)
}

export function parseDate(value: Parameter) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined
    const parsed = new Date(`${value}T00:00:00Z`)
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(value) ? value : undefined
}

export function calendarUrl({ view, date, eventId }: { view?: CalendarView; date?: string; eventId?: string }) {
    const query = new URLSearchParams()
    if (view) query.set('ansicht', view)
    if (date) query.set('datum', date)
    if (eventId) query.set('veranstaltung', eventId)
    const text = query.toString()
    return text ? `/veranstaltungen?${text}` : '/veranstaltungen'
}

export function effectiveView(view: CalendarView | undefined, isNarrow: boolean): CalendarView {
    if (!view) return isNarrow ? 'liste' : 'monat'
    return isNarrow && view === 'woche' ? 'tag' : view
}

export function monthPeriod(date: string) {
    const month = date.slice(0, 7)
    return { from: `${month}-01`, to: lastDayOfMonth(month) }
}

/** Ohne Ansicht kennt der Server die Fensterbreite nicht, das Monatsraster schließt die Liste des Monats ein. */
export function loadedPeriod(view: CalendarView | undefined, date: string) {
    if (view === 'tag') return { from: date, to: date }
    if (view === 'woche') return { from: weekOf(date)[0], to: weekOf(date)[6] }
    if (view === 'liste') return monthPeriod(date)
    const days = monthWeeks(date.slice(0, 7)).flat()
    return { from: days[0], to: days[days.length - 1] }
}

export function shiftDate(view: CalendarView, date: string, step: 1 | -1) {
    if (view === 'tag') return addDays(date, step)
    if (view === 'woche') return addDays(date, 7 * step)
    const month = addMonths(date.slice(0, 7), step)
    const lastDayNumber = dayNumber(lastDayOfMonth(month))
    return `${month}-${String(Math.min(dayNumber(date), lastDayNumber)).padStart(2, '0')}`
}

export function periodTitle(view: CalendarView, date: string) {
    if (view === 'tag') return longDate(date)
    return view === 'woche' ? weekTitle(date) : monthName(date.slice(0, 7))
}

export function toCalendarEvent(event: EventModel): CalendarEvent {
    return {
        id: event.id,
        title: event.name ?? event.type.name,
        start: event.startTime.slice(0, 16),
        end: event.endTime.slice(0, 16),
        location: event.location ?? undefined,
        color: event.type.color,
        typeName: event.type.name,
    }
}
