// @vitest-environment node
import { NextRequest } from 'next/server'
import { describe, expect, it } from 'vitest'
import { GET } from './route'

const host = 'devbox:3000'

function failedSignIn(cookies: Record<string, string> = {}, headers: Record<string, string> = {}) {
    const cookie = Object.entries(cookies)
        .map(([name, value]) => `${name}=${encodeURIComponent(value)}`)
        .join('; ')
    return new NextRequest('http://localhost:3000/anmeldung-wiederholen?error=Configuration', { headers: { host, cookie, ...headers } })
}

const redirectOf = (response: Response) => new URL(response.headers.get('location')!)

const targetAfterRetry = (cookies: Record<string, string>) => redirectOf(GET(failedSignIn(cookies))).searchParams.get('callbackUrl')

describe('Anmeldung wiederholen', () => {
    it('leitet nach dem ersten Fehlschlag auf die Anmeldung mit dem ursprünglichen Ziel', () => {
        const response = GET(failedSignIn({ 'authjs.callback-url': `http://${host}/personen?seite=2` }))

        const redirect = redirectOf(response)
        expect(redirect.origin + redirect.pathname).toBe(`http://${host}/anmelden`)
        expect(redirect.searchParams.get('callbackUrl')).toBe('/personen?seite=2')
        expect(response.headers.get('set-cookie')).toMatch(/^nehemia\.anmeldung-wiederholt=1;.*Max-Age=300;.*HttpOnly;.*SameSite=lax/i)
    })

    it('findet das Ziel auch unter HTTPS und setzt das Cookie dann als sicher', () => {
        const request = failedSignIn({ '__Secure-authjs.callback-url': `https://${host}/lieder` }, { 'x-forwarded-proto': 'https' })

        const response = GET(request)

        expect(redirectOf(response).searchParams.get('callbackUrl')).toBe('/lieder')
        expect(response.headers.get('set-cookie')).toContain('Secure')
    })

    it('zeigt nach einem zweiten Fehlschlag die Fehlerseite, ohne erneut anzumelden', () => {
        const response = GET(failedSignIn({ 'nehemia.anmeldung-wiederholt': '1' }))

        expect(response.headers.get('location')).toBe(`http://${host}/anmeldung-fehlgeschlagen`)
    })

    it.each([
        ['eine fremde Seite', 'https://boese.example/personen'],
        ['eine Adresse ohne Schema', `http://${host}//boese.example`],
        ['etwas, das keine Adresse ist', 'kaputt'],
    ])('übernimmt als Ziel nicht %s', (_case, callbackUrl) => {
        expect(targetAfterRetry({ 'authjs.callback-url': callbackUrl })).toBe('/')
    })

    it('führt ohne gemerktes Ziel zur Startseite', () => {
        expect(targetAfterRetry({})).toBe('/')
    })
})
