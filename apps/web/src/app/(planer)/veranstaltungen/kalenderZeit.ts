import type { EventModel } from '@repo/api-client'
import type { CalendarEvent } from '@repo/ui/lib/calendarEvent'
import { monthWeeks } from '@repo/ui/lib/calendarLayout'
import { MONTHS, addDays, addMonths, dayNumber, dayOf, isMultiDay, longDate, minutesBetween, monthName, timeOf, weekOf } from '@repo/ui/lib/calendarTime'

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
    return { from: `${month}-01`, to: addDays(`${addMonths(month, 1)}-01`, -1) }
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
    const lastDayNumber = dayNumber(monthPeriod(`${month}-01`).to)
    return `${month}-${String(Math.min(dayNumber(date), lastDayNumber)).padStart(2, '0')}`
}

const monthOfDay = (day: string) => MONTHS[Number(day.slice(5, 7)) - 1]

export function periodTitle(view: CalendarView, date: string) {
    if (view === 'tag') return longDate(date)
    if (view !== 'woche') return monthName(date.slice(0, 7))
    const [first, last] = [weekOf(date)[0], weekOf(date)[6]]
    const end = `${dayNumber(last)}. ${monthOfDay(last)} ${last.slice(0, 4)}`
    if (first.slice(0, 7) === last.slice(0, 7)) return `${dayNumber(first)}. bis ${end}`
    const startYear = first.slice(0, 4) === last.slice(0, 4) ? '' : ` ${first.slice(0, 4)}`
    return `${dayNumber(first)}. ${monthOfDay(first)}${startYear} bis ${end}`
}

export function addMinutes(dateTime: string, minutes: number) {
    return new Date(new Date(`${dateTime}:00Z`).getTime() + minutes * 60_000).toISOString().slice(0, 16)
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

export function timeDescription(event: CalendarEvent) {
    const start = `${longDate(dayOf(event.start))}, ${timeOf(event.start)}`
    const crossesDays = isMultiDay(event) && minutesBetween(event.start, event.end) > 0
    return crossesDays ? `${start} Uhr bis ${longDate(dayOf(event.end))}, ${timeOf(event.end)} Uhr` : `${start} bis ${timeOf(event.end)} Uhr`
}
