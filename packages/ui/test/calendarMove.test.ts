import { describe, expect, it } from 'vitest'
import { moveByDays, moveInTimeGrid } from '@repo/ui/lib/calendarMove'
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
