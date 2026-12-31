import { describe, expect, it } from 'vitest'
import { moveByDays, moveInTimeGrid, resizeInTimeGrid } from '@repo/ui/lib/calendarMove'
import { daysBetween } from '@repo/ui/lib/calendarTime'

const service = { start: '2027-01-17T10:00', end: '2027-01-17T11:30' }

describe('Verschieben im Monat', () => {
    it('ändert nur das Datum, auch über Monat und Zeitumstellung', () => {
        expect(moveByDays(service, 3)).toEqual({ start: '2027-01-20T10:00', end: '2027-01-20T11:30' })
        expect(moveByDays(service, daysBetween('2027-01-17', '2027-03-29'))).toEqual({ start: '2027-03-29T10:00', end: '2027-03-29T11:30' })
    })

    it('behält bei mehrtägigen Veranstaltungen die Dauer', () => {
        expect(moveByDays({ start: '2027-01-23T18:00', end: '2027-01-26T12:00' }, -7)).toEqual({ start: '2027-01-16T18:00', end: '2027-01-19T12:00' })
    })
})

describe('Verschieben im Zeitraster', () => {
    it.each([
        [0, 7, '2027-01-17T10:00', '2027-01-17T11:30'],
        [0, 8, '2027-01-17T10:15', '2027-01-17T11:45'],
        [0, -52, '2027-01-17T09:15', '2027-01-17T10:45'],
        [2, 95, '2027-01-19T11:30', '2027-01-19T13:00'],
        [-1, 0, '2027-01-16T10:00', '2027-01-16T11:30'],
    ])('rastet bei %i Tagen und %i Minuten auf 15 Minuten ein und behält die Dauer', (days, minutes, start, end) => {
        expect(moveInTimeGrid(service, days, minutes)).toEqual({ start, end })
    })

    it('behält bei einem reinen Tageswechsel eine Uhrzeit neben dem Raster', () => {
        expect(moveInTimeGrid({ start: '2027-01-17T10:10', end: '2027-01-17T10:50' }, 1, 3)).toEqual({ start: '2027-01-18T10:10', end: '2027-01-18T10:50' })
    })

    it('rastet auf das Raster der Uhr ein, nicht auf Schritte ab dem alten Beginn', () => {
        expect(moveInTimeGrid({ start: '2027-01-17T10:10', end: '2027-01-17T10:50' }, 0, 30)).toEqual({ start: '2027-01-17T10:45', end: '2027-01-17T11:25' })
    })
})

describe('Dauer ziehen', () => {
    it.each([
        ['end', 7, '2027-01-17T10:00', '2027-01-17T11:30'],
        ['end', 8, '2027-01-17T10:00', '2027-01-17T11:45'],
        ['end', -52, '2027-01-17T10:00', '2027-01-17T10:45'],
        ['start', -52, '2027-01-17T09:15', '2027-01-17T11:30'],
        ['start', 30, '2027-01-17T10:30', '2027-01-17T11:30'],
    ] as const)('rastet an der Kante „%s“ bei %i Minuten auf 15 Minuten ein', (edge, minutes, start, end) => {
        expect(resizeInTimeGrid(service, edge, minutes)).toEqual({ start, end })
    })

    it('rastet auf das Raster der Uhr ein und lässt die andere Kante, wie sie ist', () => {
        expect(resizeInTimeGrid({ start: '2027-01-17T10:10', end: '2027-01-17T10:50' }, 'end', 30)).toEqual({ start: '2027-01-17T10:10', end: '2027-01-17T11:15' })
    })

    it('behält mindestens 15 Minuten Dauer', () => {
        expect(resizeInTimeGrid(service, 'end', -600)).toEqual({ start: '2027-01-17T10:00', end: '2027-01-17T10:15' })
        expect(resizeInTimeGrid(service, 'start', 600)).toEqual({ start: '2027-01-17T11:15', end: '2027-01-17T11:30' })
    })

    it('geht nicht über den Tag hinaus', () => {
        expect(resizeInTimeGrid(service, 'start', -2000)).toEqual({ start: '2027-01-17T00:00', end: '2027-01-17T11:30' })
        expect(resizeInTimeGrid(service, 'end', 2000)).toEqual({ start: '2027-01-17T10:00', end: '2027-01-18T00:00' })
    })

    it('zieht über Mitternacht jede Kante innerhalb ihres Tages', () => {
        const overnight = { start: '2027-01-16T22:00', end: '2027-01-17T02:00' }
        expect(resizeInTimeGrid(overnight, 'start', 600)).toEqual({ start: '2027-01-16T23:45', end: '2027-01-17T02:00' })
        expect(resizeInTimeGrid(overnight, 'end', -600)).toEqual({ start: '2027-01-16T22:00', end: '2027-01-17T00:00' })
    })

    it('behandelt ein Ende um 0:00 als Unterkante des Vortags', () => {
        const untilMidnight = { start: '2027-01-17T22:00', end: '2027-01-18T00:00' }
        expect(resizeInTimeGrid(untilMidnight, 'end', -30)).toEqual({ start: '2027-01-17T22:00', end: '2027-01-17T23:30' })
    })

    it('macht aus einem Block keine mehrtägige Veranstaltung', () => {
        const nearlyOneDay = { start: '2027-01-16T12:00', end: '2027-01-17T11:00' }
        expect(resizeInTimeGrid(nearlyOneDay, 'end', 300)).toEqual({ start: '2027-01-16T12:00', end: '2027-01-17T11:45' })
    })

    it('lässt eine kurze Veranstaltung an Mitternacht lieber unverändert, als den Tag zu verlassen', () => {
        const beforeMidnight = { start: '2027-01-17T23:50', end: '2027-01-18T00:00' }
        expect(resizeInTimeGrid(beforeMidnight, 'end', -60)).toEqual(beforeMidnight)
        const afterMidnight = { start: '2027-01-17T00:00', end: '2027-01-17T00:10' }
        expect(resizeInTimeGrid(afterMidnight, 'start', 60)).toEqual(afterMidnight)
    })

    it('ändert bei weniger als einem halben Schritt nichts', () => {
        const short = { start: '2027-01-17T10:10', end: '2027-01-17T10:20' }
        expect(resizeInTimeGrid(short, 'end', 5)).toEqual(short)
    })
})
