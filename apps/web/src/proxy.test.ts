import { describe, expect, it, vi } from 'vitest'

vi.mock('@/auth', () => ({ auth: (handler: unknown) => handler }))

const { config } = await import('./proxy')

const protectedByProxy = new RegExp(`^${config.matcher[0]}$`)

describe('Matcher des Proxys', () => {
    it.each(['/', '/abfragen', '/personen/42', '/bereiche', '/anmelden/weiter', '/lieder', '/bild.png', '/personen/foto.svg', '/x/favicon.png'])(
        'verlangt Anmeldung für %s',
        (path) => {
            expect(protectedByProxy.test(path)).toBe(true)
        },
    )

    it.each(['/anmelden', '/l/abc', '/l/abc/verfuegbarkeit', '/api/auth/callback/keycloak', '/api/auth/session', '/.well-known/assetlinks.json', '/.well-known/apple-app-site-association', '/_next/static/chunk.js', '/_next/image', '/favicon.ico'])(
        'lässt %s ohne Anmeldung durch',
        (path) => {
            expect(protectedByProxy.test(path)).toBe(false)
        },
    )
})
