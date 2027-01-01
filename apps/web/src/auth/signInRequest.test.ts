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

    it.each(['UPDATE_PASSWORD', 'CONFIGURE_TOTP'])('gibt die Aktion %s an Keycloak weiter und kehrt zu „Mein Zugang“ zurück', (action) => {
        const request = signInRequestFrom(new URLSearchParams({ aktion: action, callbackUrl: '/personen' }))

        expect(request).toEqual({ redirectTo: `/mein-zugang?aktion=${action}`, authorizationParams: { kc_action: action } })
    })

    it('gibt das Entfernen mit der Kennung weiter', () => {
        const action = 'delete_credential:0b9a3c1e-5f2d-4a7b-9c10-2e8d6f4a1b35'

        const request = signInRequestFrom(new URLSearchParams({ aktion: action }))

        expect(request).toEqual({ redirectTo: '/mein-zugang?aktion=delete_credential', authorizationParams: { kc_action: action } })
    })

    it.each([
        'UPDATE_EMAIL',
        'delete_account',
        'update_password',
        'delete_credential',
        'delete_credential:',
        'delete_credential:abc',
        'delete_credential:0b9a3c1e-5f2d-4a7b-9c10-2e8d6f4a1b35 UPDATE_EMAIL',
        'UPDATE_PASSWORD:x',
    ])('ignoriert die unbekannte Aktion %s', (action) => {
        const request = signInRequestFrom(new URLSearchParams({ aktion: action, callbackUrl: '/personen' }))

        expect(request).toEqual({ redirectTo: '/personen', authorizationParams: {} })
    })
})
