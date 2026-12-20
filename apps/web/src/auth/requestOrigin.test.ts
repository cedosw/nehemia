import { describe, expect, it } from 'vitest'
import { NextRequest } from 'next/server'
import { requestOrigin, urlOnRequestHost, withRequestHost } from './requestOrigin'

const devServerUrl = new URL('http://localhost:3000/personen')

describe('requestOrigin', () => {
    it('nimmt den Host der Anfrage statt des gebundenen Hosts', () => {
        expect(requestOrigin(new Headers({ host: 'devbox:3000' }), devServerUrl)).toBe('http://devbox:3000')
    })

    it('bevorzugt den weitergeleiteten Host samt Protokoll', () => {
        const headers = new Headers({ host: 'intern:3000', 'x-forwarded-host': 'devbox', 'x-forwarded-proto': 'https' })

        expect(requestOrigin(headers, devServerUrl)).toBe('https://devbox')
    })

    it('nimmt ohne weitergeleitetes Protokoll das des gebundenen Hosts', () => {
        expect(requestOrigin(new Headers({ host: 'devbox:3000' }), new URL('https://localhost:3000/'))).toBe('https://devbox:3000')
    })

    it('fällt ohne Host auf den gebundenen Host zurück', () => {
        expect(requestOrigin(new Headers(), devServerUrl)).toBe('http://localhost:3000')
    })
})

describe('urlOnRequestHost', () => {
    it('bildet die URL auf dem Host der Anfrage', () => {
        const url = urlOnRequestHost({ headers: new Headers({ host: 'devbox:3000' }), nextUrl: devServerUrl }, '/anmelden?callbackUrl=%2F')

        expect(url.href).toBe('http://devbox:3000/anmelden?callbackUrl=%2F')
    })
})

describe('withRequestHost', () => {
    it('setzt Host, Pfad und Suche der Anfrage in die URL', () => {
        const request = new NextRequest('http://localhost:3000/api/auth/callback/keycloak?code=abc', {
            headers: { host: 'devbox:3000' },
        })

        expect(withRequestHost(request).nextUrl.href).toBe('http://devbox:3000/api/auth/callback/keycloak?code=abc')
    })
})
