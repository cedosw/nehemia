import { describe, expect, it } from 'vitest'
import { todayInBerlin } from './todayInBerlin'

describe('todayInBerlin', () => {
    it('gibt in der Sommerzeit nach 22 Uhr UTC schon den nächsten Tag zurück', () => {
        expect(todayInBerlin(new Date('2026-07-14T22:30:00Z'))).toBe('2026-07-15')
    })

    it('gibt in der Winterzeit nach 23 Uhr UTC schon den nächsten Tag zurück', () => {
        expect(todayInBerlin(new Date('2026-12-20T23:30:00Z'))).toBe('2026-12-21')
    })

    it('bleibt am selben Tag, solange es in Berlin noch nicht Mitternacht ist', () => {
        expect(todayInBerlin(new Date('2026-07-14T21:59:00Z'))).toBe('2026-07-14')
    })
})
