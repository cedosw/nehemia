import { describe, expect, it } from 'vitest'
import { signInRequestFrom } from './signInRequest'

describe('signInRequestFrom', () => {
    it('meldet still an und kehrt zur Seite zurück', () => {
        const request = signInRequestFrom(new URLSearchParams({ callbackUrl: '/personen' }))

        expect(request).toEqual({ redirectTo: '/personen', authorizationParams: {} })
    })

    it('verlangt nach einem abgelehnten Token das Anmeldeformular, damit keine Schleife entsteht', () => {
        const request = signInRequestFrom(new URLSearchParams({ callbackUrl: '/personen', erneut: '1' }))

        expect(request).toEqual({ redirectTo: '/personen', authorizationParams: { prompt: 'login' } })
    })

    it('ignoriert fremde Rücksprungadressen', () => {
        const request = signInRequestFrom(new URLSearchParams({ callbackUrl: '//boese.example', erneut: '1' }))

        expect(request.redirectTo).toBe('/')
    })
})
