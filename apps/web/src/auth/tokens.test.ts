import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { server } from '@/test/server'
import { endKeycloakSession, refreshTokenSet, renewIfExpired, type StoredTokens, type TokenSet } from './tokens'

const issuer = 'http://keycloak.test/realms/nehemia'
const now = new Date('2026-01-01T10:00:00Z')
const nowInSeconds = now.getTime() / 1000

const renewed: TokenSet = { accessToken: 'neu', refreshToken: 'neuer-refresh', expiresAt: nowInSeconds + 300 }

describe('refreshTokenSet', () => {
    it('tauscht das Refresh-Token am Token-Endpunkt von Keycloak gegen neue Token', async () => {
        let received: URLSearchParams | undefined
        server.use(
            http.post(`${issuer}/protocol/openid-connect/token`, async ({ request }) => {
                received = new URLSearchParams(await request.text())
                return HttpResponse.json({ access_token: 'neu', refresh_token: 'neuer-refresh', id_token: 'id', expires_in: 300 })
            }),
        )

        const result = await refreshTokenSet(issuer, 'nehemia-web', 'alter-refresh', now)

        expect(result).toEqual({ accessToken: 'neu', refreshToken: 'neuer-refresh', idToken: 'id', expiresAt: nowInSeconds + 300 })
        expect(received?.get('grant_type')).toBe('refresh_token')
        expect(received?.get('client_id')).toBe('nehemia-web')
        expect(received?.get('refresh_token')).toBe('alter-refresh')
    })

    it('wirft, wenn Keycloak das Refresh-Token ablehnt', async () => {
        server.use(http.post(`${issuer}/protocol/openid-connect/token`, () => HttpResponse.json({ error: 'invalid_grant' }, { status: 400 })))

        await expect(refreshTokenSet(issuer, 'nehemia-web', 'alter-refresh', now)).rejects.toThrow()
    })
})

describe('renewIfExpired', () => {
    const stillValid: StoredTokens = { accessToken: 'alt', refreshToken: 'refresh', expiresAt: nowInSeconds + 300 }
    const expired: StoredTokens = { accessToken: 'alt', refreshToken: 'refresh', expiresAt: nowInSeconds - 1 }

    it('lässt ein noch gültiges Token unverändert', async () => {
        const result = await renewIfExpired(stillValid, () => Promise.reject(new Error('nicht erwartet')), now)

        expect(result).toBe(stillValid)
    })

    it('erneuert ein abgelaufenes Token', async () => {
        const result = await renewIfExpired(expired, () => Promise.resolve(renewed), now)

        expect(result).toEqual(renewed)
    })

    it('behält das ID-Token, wenn die Erneuerung keines liefert', async () => {
        const withIdToken: StoredTokens = { ...expired, idToken: 'alte-id' }

        const result = await renewIfExpired(withIdToken, () => Promise.resolve(renewed), now)

        expect(result).toEqual({ ...renewed, idToken: 'alte-id' })
    })

    it('übernimmt ein neues ID-Token aus der Erneuerung', async () => {
        const withIdToken: StoredTokens = { ...expired, idToken: 'alte-id' }

        const result = await renewIfExpired(withIdToken, () => Promise.resolve({ ...renewed, idToken: 'neue-id' }), now)

        expect(result.idToken).toBe('neue-id')
    })

    it('erneuert ein Token kurz vor Ablauf', async () => {
        const almostExpired = { ...stillValid, expiresAt: nowInSeconds + 10 }

        const result = await renewIfExpired(almostExpired, () => Promise.resolve(renewed), now)

        expect(result).toEqual(renewed)
    })

    it('markiert die Sitzung als fehlerhaft, wenn die Erneuerung scheitert', async () => {
        const result = await renewIfExpired(expired, () => Promise.reject(new Error('abgelehnt')), now)

        expect(result).toEqual({ ...expired, error: 'RefreshTokenError' })
    })

    it('versucht nach einem Fehler nicht erneut zu erneuern', async () => {
        const failed: StoredTokens = { ...expired, error: 'RefreshTokenError' }

        const result = await renewIfExpired(failed, () => Promise.reject(new Error('nicht erwartet')), now)

        expect(result).toBe(failed)
    })
})

describe('endKeycloakSession', () => {
    it('beendet die Sitzung bei Keycloak mit dem ID-Token', async () => {
        let received: URL | undefined
        server.use(
            http.get(`${issuer}/protocol/openid-connect/logout`, ({ request }) => {
                received = new URL(request.url)
                return new HttpResponse(null, { status: 204 })
            }),
        )

        await endKeycloakSession(issuer, 'nehemia-web', 'id-token')

        expect(received?.searchParams.get('id_token_hint')).toBe('id-token')
        expect(received?.searchParams.get('client_id')).toBe('nehemia-web')
    })

    it('wirft nicht, wenn Keycloak nicht erreichbar ist', async () => {
        server.use(http.get(`${issuer}/protocol/openid-connect/logout`, () => HttpResponse.error()))

        await endKeycloakSession(issuer, 'nehemia-web', 'id-token')
    })

    it('ruft Keycloak nicht auf, wenn es kein ID-Token gibt', async () => {
        await endKeycloakSession(issuer, 'nehemia-web', undefined)
    })
})
