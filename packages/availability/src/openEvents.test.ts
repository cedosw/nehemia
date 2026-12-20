import { describe, expect, it } from 'vitest'
import { countOpenEvents, openEventsText } from './openEvents'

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
