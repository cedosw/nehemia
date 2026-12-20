import { describe, expect, it } from 'vitest'
import { formatDateWithWeekday, formatTime } from './formatDate'

describe('formatDate', () => {
    it('schreibt das Datum mit Wochentag', () => {
        expect(formatDateWithWeekday('2026-05-03T10:00:00')).toBe('So., 3. Mai 2026')
    })

    it('schreibt die Uhrzeit mit Uhr', () => {
        expect(formatTime('2026-05-03T10:00:00')).toBe('10:00 Uhr')
    })
})
