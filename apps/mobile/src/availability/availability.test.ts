import { commentOrNull, countOpenEvents, eventTitle, openEventsText } from './availability'
import { formatDateWithWeekday, formatTime } from './formatDate'

describe('Zählen offener Termine', () => {
    it('zählt nur Termine ohne Antwort', () => {
        expect(countOpenEvents(['YES', null, 'NO', null])).toBe(2)
    })

    it('formuliert Einzahl, Mehrzahl und Fertig', () => {
        expect(openEventsText(1)).toBe('Noch 1 Termin offen')
        expect(openEventsText(3)).toBe('Noch 3 Termine offen')
        expect(openEventsText(0)).toBe('Fertig, alles beantwortet ✓')
    })
})

describe('Anmerkungen und Titel', () => {
    it('macht leere Anmerkungen zu null und schneidet Leerraum ab', () => {
        expect(commentOrNull('   ')).toBeNull()
        expect(commentOrNull(' bis 11 Uhr ')).toBe('bis 11 Uhr')
    })

    it('nimmt ohne Namen die Art als Titel', () => {
        expect(eventTitle({ name: null, type: 'Gottesdienst' })).toBe('Gottesdienst')
        expect(eventTitle({ name: 'Ostern', type: 'Gottesdienst' })).toBe('Ostern')
    })
})

describe('Datum', () => {
    it('zeigt Wochentag und Uhrzeit', () => {
        expect(formatDateWithWeekday('2026-05-03T10:00:00')).toBe('So., 3. Mai 2026')
        expect(formatTime('2026-05-03T10:00:00')).toBe('10:00 Uhr')
    })
})
