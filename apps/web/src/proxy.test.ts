import { NextRequest } from 'next/server'
import { describe, expect, it, vi } from 'vitest'

vi.mock('@/auth', () => ({
    auth: (handler: (request: unknown, event: unknown) => unknown) =>
        Promise.resolve((request: object, event: unknown) => handler(Object.assign(request, { auth: null }), event)),
}))

const { config, proxy } = await import('./proxy')

const event = { waitUntil: vi.fn() } as unknown as Parameters<typeof proxy>[1]

const protectedByProxy = new RegExp(`^${config.matcher[0]}$`)

describe('Matcher des Proxys', () => {
    it.each(['/', '/anmeldung-fehlgeschlagen/weiter', '/abfragen', '/personen/42', '/bereiche', '/anmelden/weiter', '/lieder', '/bild.png', '/icon.svgz', '/personen/icon.svg', '/personen/foto.svg', '/x/favicon.png'])(
        'verlangt Anmeldung für %s',
        (path) => {
            expect(protectedByProxy.test(path)).toBe(true)
        },
    )

    it.each(['/anmelden', '/anmeldung-wiederholen', '/anmeldung-fehlgeschlagen', '/l/abc', '/l/abc/verfuegbarkeit', '/api/auth/callback/keycloak', '/api/auth/session', '/.well-known/assetlinks.json', '/.well-known/apple-app-site-association', '/_next/static/chunk.js', '/_next/image', '/favicon.ico', '/icon.svg'])(
        'lässt %s ohne Anmeldung durch',
        (path) => {
            expect(protectedByProxy.test(path)).toBe(false)
        },
    )
})

describe('proxy', () => {
    it('leitet ohne Anmeldung auf den Host der Anfrage um', async () => {
        const request = new NextRequest('http://localhost:3000/personen?seite=2', { headers: { host: 'devbox:3000' } })

        const response = await proxy(request, event)

        expect(response?.status).toBe(307)
        expect(response?.headers.get('location')).toBe('http://devbox:3000/anmelden?callbackUrl=%2Fpersonen%3Fseite%3D2')
    })
})
