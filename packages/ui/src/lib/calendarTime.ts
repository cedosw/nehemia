import type { CalendarEvent } from '@repo/ui/lib/calendarEvent'

export const MINUTES_PER_DAY = 24 * 60
const MILLISECONDS_PER_MINUTE = 60_000

export const WEEKDAYS_SHORT = ['Mo.', 'Di.', 'Mi.', 'Do.', 'Fr.', 'Sa.', 'So.']
export const WEEKDAYS_LONG = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag']
export const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember']
const MONTHS_SHORT = ['Jan', 'Feb', 'März', 'Apr', 'Mai', 'Juni', 'Juli', 'Aug', 'Sept', 'Okt', 'Nov', 'Dez']

// Gerechnet wird in UTC, damit keine Zeitumstellung einen Tag kürzer oder länger macht.
function toMinutes(dateTime: string) {
    const [year, month, day, hour = 0, minute = 0] = dateTime.split(/[-T:]/).map(Number)
    return Date.UTC(year, month - 1, day, hour, minute) / MILLISECONDS_PER_MINUTE
}

function toDay(minutes: number) {
    return new Date(minutes * MILLISECONDS_PER_MINUTE).toISOString().slice(0, 10)
}

export const dayOf = (dateTime: string) => dateTime.slice(0, 10)
export const timeOf = (dateTime: string) => dateTime.slice(11, 16)

export function addDays(day: string, count: number) {
    return toDay(toMinutes(day) + count * MINUTES_PER_DAY)
}

export function addMonths(month: string, count: number) {
    const [year, number] = month.split('-').map(Number)
    return new Date(Date.UTC(year, number - 1 + count, 1)).toISOString().slice(0, 7)
}

export function weekdayIndex(day: string) {
    return (new Date(toMinutes(day) * MILLISECONDS_PER_MINUTE).getUTCDay() + 6) % 7
}

export function weekOf(day: string) {
    const monday = addDays(day, -weekdayIndex(day))
    return Array.from({ length: 7 }, (_, index) => addDays(monday, index))
}

export function isoWeekNumber(day: string) {
    const thursday = addDays(day, 3 - weekdayIndex(day))
    const daysSinceNewYear = (toMinutes(thursday) - toMinutes(`${thursday.slice(0, 4)}-01-01`)) / MINUTES_PER_DAY
    return Math.floor(daysSinceNewYear / 7) + 1
}

export const minutesSinceMidnight = (dateTime: string) => toMinutes(dateTime) - toMinutes(dayOf(dateTime))

export function minutesBetween(start: string, end: string) {
    return toMinutes(end) - toMinutes(start)
}

export function daysBetween(from: string, to: string) {
    return minutesBetween(from, to) / MINUTES_PER_DAY
}

export const isMultiDay = (event: CalendarEvent) => minutesBetween(event.start, event.end) >= MINUTES_PER_DAY

export function lastDayOf(event: CalendarEvent) {
    return isMultiDay(event) ? toDay(toMinutes(event.end) - 1) : dayOf(event.start)
}

export const coversDay = (event: CalendarEvent, day: string) => dayOf(event.start) <= day && day <= lastDayOf(event)

export function addMinutes(dateTime: string, minutes: number) {
    return new Date((toMinutes(dateTime) + minutes) * MILLISECONDS_PER_MINUTE).toISOString().slice(0, 16)
}

export const lastDayOfMonth = (month: string) => addDays(`${addMonths(month, 1)}-01`, -1)

export function compareByStart(first: CalendarEvent, second: CalendarEvent) {
    return first.start.localeCompare(second.start) || second.end.localeCompare(first.end)
}

export const dayNumber = (day: string) => Number(day.slice(8, 10))
const monthIndex = (day: string) => Number(day.slice(5, 7)) - 1

export function monthGridDayLabel(day: string) {
    return dayNumber(day) === 1 ? `1. ${MONTHS_SHORT[monthIndex(day)]}` : String(dayNumber(day))
}

export function monthName(month: string) {
    return `${MONTHS[monthIndex(month)]} ${month.slice(0, 4)}`
}

export function longDate(day: string) {
    return `${WEEKDAYS_LONG[weekdayIndex(day)]}, ${dayNumber(day)}. ${MONTHS[monthIndex(day)]} ${day.slice(0, 4)}`
}

export function shortDate(day: string) {
    return `${WEEKDAYS_SHORT[weekdayIndex(day)]}, ${dayNumber(day)}. ${MONTHS[monthIndex(day)]}`
}

export function timeRange(event: CalendarEvent) {
    const until = isMultiDay(event) ? `${shortDate(dayOf(event.end))}, ${timeOf(event.end)}` : timeOf(event.end)
    return `${timeOf(event.start)} bis ${until}`
}

export function shortDayAndMonth(day: string) {
    const index = monthIndex(day)
    const abbreviationMark = MONTHS_SHORT[index] === MONTHS[index] ? '' : '.'
    return `${dayNumber(day)}. ${MONTHS_SHORT[index]}${abbreviationMark}`
}

export function weekTitle(day: string) {
    const [first, last] = [weekOf(day)[0], weekOf(day)[6]]
    const end = `${dayNumber(last)}. ${MONTHS[monthIndex(last)]} ${last.slice(0, 4)}`
    if (first.slice(0, 7) === last.slice(0, 7)) return `${dayNumber(first)}. bis ${end}`
    const startYear = first.slice(0, 4) === last.slice(0, 4) ? '' : ` ${first.slice(0, 4)}`
    return `${dayNumber(first)}. ${MONTHS[monthIndex(first)]}${startYear} bis ${end}`
}

export function eventTimeDescription(event: CalendarEvent) {
    const start = `${longDate(dayOf(event.start))}, ${timeOf(event.start)}`
    return isMultiDay(event)
        ? `${start} Uhr bis ${longDate(dayOf(event.end))}, ${timeOf(event.end)} Uhr`
        : `${start} bis ${timeOf(event.end)} Uhr`
}

export const eventName = (event: CalendarEvent) => `${event.title}, ${eventTimeDescription(event)}`
