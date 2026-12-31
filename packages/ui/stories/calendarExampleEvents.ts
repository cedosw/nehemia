import type { CalendarColor, CalendarEvent } from '@repo/ui/lib/calendarEvent'

function event(
    title: string,
    start: string,
    end: string,
    color: CalendarColor,
    typeName: string,
    location = 'Gemeindesaal',
): CalendarEvent {
    return { id: `${title}-${start}`, title, start, end, color, typeName, location }
}

const sunday = (day: string) => event('Gottesdienst', `${day}T10:00`, `${day}T11:30`, 'SALBEI', 'Gottesdienst')

export const exampleEvents: CalendarEvent[] = [
    event('Jahresschlussgottesdienst', '2026-12-31T18:00', '2026-12-31T19:30', 'HIMMEL', 'Sondergottesdienst'),
    sunday('2027-01-03'),
    sunday('2027-01-10'),
    event('Gebetswoche', '2027-01-11T19:30', '2027-01-16T20:30', 'FLIEDER', 'Gebet'),
    event('Jugendabend', '2027-01-15T20:00', '2027-01-16T01:00', 'ROSE', 'Kinder und Jugend', 'Jugendraum'),
    event('Familiengottesdienst', '2027-01-17T10:00', '2027-01-17T11:30', 'SALBEI', 'Gottesdienst'),
    event('Gemeinsames Mittagessen', '2027-01-17T12:00', '2027-01-17T14:00', 'HONIG', 'Gemeindefest', 'Foyer'),
    event('Gemeindeversammlung', '2027-01-17T14:30', '2027-01-17T16:30', 'STEIN', 'Versammlung'),
    event('Kinderprogramm', '2027-01-17T14:30', '2027-01-17T16:30', 'ROSE', 'Kinder und Jugend', 'Jugendraum'),
    event('Taizé-Abend', '2027-01-17T18:00', '2027-01-17T19:30', 'HIMMEL', 'Sondergottesdienst'),
    event('Lobpreisabend', '2027-01-23T19:00', '2027-01-23T21:00', 'TON', 'Konzert'),
    sunday('2027-01-24'),
    event('Freizeit', '2027-01-29T17:00', '2027-02-02T13:00', 'LAGUNE', 'Freizeit', 'Jugendherberge'),
]

export const sixWeekExampleEvents: CalendarEvent[] = [
    sunday('2027-08-01'),
    event('Sommerfreizeit', '2027-08-09T09:00', '2027-08-13T16:00', 'LAGUNE', 'Freizeit', 'Jugendherberge'),
    sunday('2027-08-15'),
    event('Gemeinsames Mittagessen', '2027-08-15T12:00', '2027-08-15T14:00', 'HONIG', 'Gemeindefest', 'Foyer'),
    event('Gemeindeversammlung', '2027-08-15T14:30', '2027-08-15T16:30', 'STEIN', 'Versammlung'),
    event('Kinderprogramm', '2027-08-15T14:30', '2027-08-15T16:30', 'ROSE', 'Kinder und Jugend', 'Jugendraum'),
    event('Lobpreisabend', '2027-08-15T18:00', '2027-08-15T20:00', 'TON', 'Konzert'),
    event('Gebetsabend', '2027-08-27T19:30', '2027-08-27T21:00', 'FLIEDER', 'Gebet'),
]
