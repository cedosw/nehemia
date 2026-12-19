import { describe, expect, it } from 'vitest'
import { safeRedirectTarget } from './redirectTarget'

describe('safeRedirectTarget', () => {
    it('übernimmt Pfade dieser Seite samt Suchparametern', () => {
        expect(safeRedirectTarget('/abfragen?seite=2')).toBe('/abfragen?seite=2')
    })

    it.each([null, '', 'https://boese.example', '//boese.example', '/\\boese.example', '/\t/boese.example', '/\n/boese.example', 'abfragen'])(
        'fällt bei %j auf die Startseite zurück',
        (callbackUrl) => {
            expect(safeRedirectTarget(callbackUrl)).toBe('/')
        },
    )
})
