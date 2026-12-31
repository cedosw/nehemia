// @vitest-environment node
import { decode } from 'next-auth/jwt'
import { NextRequest } from 'next/server'
import { http, HttpResponse } from 'msw'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { server } from '@/test/server'
import { handlers } from './auth'

const issuer = 'http://keycloak.test/realms/nehemia'
const web = 'http://web.test'
const secret = 'geheim-geheim-geheim-geheim-geheim'

vi.stubEnv('KEYCLOAK_ISSUER', issuer)
vi.stubEnv('KEYCLOAK_CLIENT_ID', 'nehemia-web')
vi.stubEnv('AUTH_SECRET', secret)

function stubKeycloak() {
    server.use(
        http.get(`${issuer}/.well-known/openid-configuration`, () =>
            HttpResponse.json({
                issuer,
                authorization_endpoint: `${issuer}/auth`,
                token_endpoint: `${issuer}/token`,
                jwks_uri: `${issuer}/certs`,
                code_challenge_methods_supported: ['S256'],
            })
        )
    )
}

async function startSignIn() {
    const csrfResponse = await handlers.GET(new NextRequest(`${web}/api/auth/csrf`))
    const { csrfToken } = await csrfResponse.json()
    const csrfCookie = csrfResponse.headers.getSetCookie().find((cookie) => cookie.startsWith('authjs.csrf-token='))!
    return handlers.POST(
        new NextRequest(`${web}/api/auth/signin/keycloak`, {
            method: 'POST',
            headers: { cookie: csrfCookie.split(';')[0], 'content-type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({ csrfToken }).toString(),
        })
    )
}

describe('Check-Cookies der Anmeldung', () => {
    afterEach(() => {
        vi.useRealTimers()
    })

    it('leben samt Inhalt so lange, wie die Anmeldeseite von Keycloak offen bleibt', async () => {
        stubKeycloak()

        const response = await startSignIn()

        const name = 'authjs.pkce.code_verifier'
        const cookie = response.headers.getSetCookie().find((candidate) => candidate.startsWith(`${name}=`))!
        expect(cookie).toContain('Max-Age=1800')

        vi.useFakeTimers({ toFake: ['Date'], now: Date.now() + 29 * 60 * 1000 })
        const token = cookie.split(';')[0].slice(name.length + 1)
        await expect(decode({ token, secret, salt: name })).resolves.toHaveProperty('value')
    })

    it('lenkt einen Rücksprung ohne PKCE-Cookie auf die eigene Route', async () => {
        stubKeycloak()

        const response = await handlers.GET(new NextRequest(`${web}/api/auth/callback/keycloak?code=abc`))

        expect(response.headers.get('location')).toBe(`${web}/anmeldung-wiederholen?error=Configuration`)
    })
})
