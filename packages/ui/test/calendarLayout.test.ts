// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { layoutBars, layoutTimedDay, limitRows, monthWeeks, visibleSpan } from '@repo/ui/lib/calendarLayout'
import type { CalendarEvent } from '@repo/ui/lib/calendarEvent'

function event(id: string, start: string, end: string): CalendarEvent {
    return { id, title: id, start, end, color: 'SALBEI' }
}

const week = ['2027-01-11', '2027-01-12', '2027-01-13', '2027-01-14', '2027-01-15', '2027-01-16', '2027-01-17']
const nextWeek = ['2027-01-18', '2027-01-19', '2027-01-20', '2027-01-21', '2027-01-22', '2027-01-23', '2027-01-24']

function bars(events: CalendarEvent[], days = week) {
    return layoutBars(events, days).map(({ event, column, span, lane, continuesBefore, continuesAfter }) => ({
        id: event.id, column, span, lane, continuesBefore, continuesAfter,
    }))
}

describe('Wochen eines Monats', () => {
    it('hat 5 Wochen ab Montag', () => {
        const weeks = monthWeeks('2027-01')

        expect(weeks).toHaveLength(5)
        expect(weeks[0][0]).toBe('2026-12-28')
        expect(weeks[4][6]).toBe('2027-01-31')
    })

    it('hat 6 Wochen, wenn der Monat es braucht', () => {
        expect(monthWeeks('2027-08')).toHaveLength(6)
    })

    it('hat auch dann 5 Wochen, wenn 4 reichen würden', () => {
        expect(monthWeeks('2027-02')).toHaveLength(5)
    })
})

describe('Balken einer Woche', () => {
    it('teilt einen Balken an der Wochengrenze', () => {
        const retreat = event('freizeit', '2027-01-16T18:00', '2027-01-19T12:00')

        expect(bars([retreat])).toEqual([
            { id: 'freizeit', column: 5, span: 2, lane: 0, continuesBefore: false, continuesAfter: true },
        ])
        expect(bars([retreat], nextWeek)).toEqual([
            { id: 'freizeit', column: 0, span: 2, lane: 0, continuesBefore: true, continuesAfter: false },
        ])
    })

    it('legt mehrtägige Balken über eintägige und füllt freie Zeilen', () => {
        const result = bars([
            event('frueh', '2027-01-12T08:00', '2027-01-12T09:00'),
            event('woche', '2027-01-11T19:30', '2027-01-13T20:30'),
            event('spaet', '2027-01-14T20:00', '2027-01-14T21:00'),
        ])

        expect(result.map(({ id, lane }) => [id, lane])).toEqual([['woche', 0], ['frueh', 1], ['spaet', 0]])
    })

    it('zeigt unter 24 Stunden über Mitternacht nur am ersten Tag', () => {
        expect(bars([event('jugend', '2027-01-15T20:00', '2027-01-16T01:00')])).toMatchObject([{ column: 4, span: 1 }])
    })

    it('belegt ab 24 Stunden mehrere Tage, ein Ende um 0:00 ohne den Folgetag', () => {
        expect(bars([event('lager', '2027-01-12T00:00', '2027-01-14T00:00')])).toMatchObject([{ column: 1, span: 2 }])
    })

    it('lässt Termine außerhalb der Woche weg', () => {
        expect(bars([event('davor', '2027-01-10T10:00', '2027-01-10T11:00')])).toEqual([])
    })
})

describe('+n weitere', () => {
    const sunday = (count: number) =>
        Array.from({ length: count }, (_, index) => event(`t${index}`, `2027-01-17T1${index}:00`, `2027-01-17T1${index}:30`))

    it('zeigt alle Balken, wenn sie in die Zeilen passen', () => {
        const result = limitRows(layoutBars(sunday(4), week), 4)

        expect(result.visible).toHaveLength(4)
        expect(result.hiddenPerColumn).toEqual([0, 0, 0, 0, 0, 0, 0])
    })

    it('braucht sonst die letzte Zeile für „+n weitere“', () => {
        const result = limitRows(layoutBars(sunday(5), week), 4)

        expect(result.visible.map((bar) => bar.event.id)).toEqual(['t0', 't1', 't2'])
        expect(result.hiddenPerColumn[6]).toBe(2)
    })

    it('zählt einen ausgeblendeten mehrtägigen Balken an jedem seiner Tage', () => {
        const long = (id: string, hour: number) => event(id, `2027-01-16T0${hour}:00`, '2027-01-17T12:00')
        const result = limitRows(
            layoutBars([long('a', 1), long('b', 2), long('c', 3), event('d', '2027-01-16T10:00', '2027-01-16T11:00')], week),
            3,
        )

        expect(result.visible.map((bar) => bar.event.id)).toEqual(['a', 'b'])
        expect(result.hiddenPerColumn).toEqual([0, 0, 0, 0, 0, 2, 1])
    })
})

describe('Zeitraster', () => {
    const columns = (events: CalendarEvent[], day = '2027-01-17') =>
        layoutTimedDay(events, day).map(({ event, column, columnCount }) => [event.id, column, columnCount])

    it('stellt überschneidende Termine in Spalten nebeneinander', () => {
        expect(
            columns([
                event('versammlung', '2027-01-17T14:30', '2027-01-17T16:30'),
                event('kinder', '2027-01-17T14:30', '2027-01-17T16:30'),
                event('abend', '2027-01-17T18:00', '2027-01-17T19:30'),
            ]),
        ).toEqual([['versammlung', 0, 2], ['kinder', 1, 2], ['abend', 0, 1]])
    })

    it('nutzt eine frei gewordene Spalte wieder', () => {
        expect(
            columns([
                event('lang', '2027-01-17T10:00', '2027-01-17T13:00'),
                event('erst', '2027-01-17T10:00', '2027-01-17T11:00'),
                event('dann', '2027-01-17T11:00', '2027-01-17T12:00'),
            ]),
        ).toEqual([['lang', 0, 2], ['erst', 1, 2], ['dann', 1, 2]])
    })

    it('rechnet mit der Mindesthöhe von 25 Minuten', () => {
        expect(
            columns([event('kurz', '2027-01-17T10:00', '2027-01-17T10:05'), event('danach', '2027-01-17T10:10', '2027-01-17T11:00')]),
        ).toEqual([['kurz', 0, 2], ['danach', 1, 2]])
    })

    it('hält die Mindesthöhe kurz vor Mitternacht innerhalb des Tages', () => {
        const [block] = layoutTimedDay([event('spaet', '2027-01-17T23:50', '2027-01-18T00:00')], '2027-01-17')

        expect(visibleSpan(block)).toEqual({ top: 1415, bottom: 1440 })
    })

    it('teilt einen Termin über Mitternacht auf zwei Tage', () => {
        const night = [event('jugend', '2027-01-15T20:00', '2027-01-16T01:00')]

        expect(layoutTimedDay(night, '2027-01-15')).toMatchObject([{ startMinute: 1200, endMinute: 1440 }])
        expect(layoutTimedDay(night, '2027-01-16')).toMatchObject([{ startMinute: 0, endMinute: 60 }])
    })

    it('belegt bei Ende um 0:00 den Folgetag nicht', () => {
        expect(layoutTimedDay([event('abend', '2027-01-15T20:00', '2027-01-16T00:00')], '2027-01-16')).toEqual([])
    })

    it('lässt mehrtägige Termine weg', () => {
        expect(layoutTimedDay([event('lager', '2027-01-15T10:00', '2027-01-16T10:00')], '2027-01-15')).toEqual([])
    })
})
