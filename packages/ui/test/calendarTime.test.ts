import { describe, expect, it } from 'vitest'
import { addMinutes, lastDayOfMonth, shortDayAndMonth, weekTitle } from '@repo/ui/lib/calendarTime'

describe('calendarTime', () => {
    it('zählt Minuten auch über Mitternacht', () => {
        expect(addMinutes('2027-01-31T23:00', 90)).toBe('2027-02-01T00:30')
    })

    it('kennt den Monatsletzten', () => {
        expect([lastDayOfMonth('2027-02'), lastDayOfMonth('2028-02'), lastDayOfMonth('2027-12')]).toEqual(['2027-02-28', '2028-02-29', '2027-12-31'])
    })

    it('kürzt den Monat nur mit Punkt ab, wenn er gekürzt ist', () => {
        expect([shortDayAndMonth('2027-01-29'), shortDayAndMonth('2027-05-03')]).toEqual(['29. Jan.', '3. Mai'])
    })

    it.each([
        ['2027-01-13', '11. bis 17. Januar 2027'],
        ['2027-02-01', '1. bis 7. Februar 2027'],
        ['2027-03-30', '29. März bis 4. April 2027'],
        ['2027-01-01', '28. Dezember 2026 bis 3. Januar 2027'],
    ])('benennt die Woche von %s', (day, title) => {
        expect(weekTitle(day)).toBe(title)
    })
})
