import { NextRequest } from 'next/server'
import { describe, expect, it, vi } from 'vitest'
import { GET, POST } from './route'

const handlers = vi.hoisted(() => ({ GET: vi.fn(() => new Response()), POST: vi.fn(() => new Response()) }))
vi.mock('@/auth', () => ({ handlers }))

describe('Auth-Route', () => {
    it('gibt dem Callback den Host zurück, über den die Anmeldung lief', async () => {
        const request = new NextRequest('http://localhost:3000/api/auth/callback/keycloak?code=abc', {
            headers: { host: 'devbox:3000' },
        })

        await GET(request)

        expect(handlers.GET.mock.calls[0]).toEqual([expect.objectContaining({ url: 'http://devbox:3000/api/auth/callback/keycloak?code=abc' })])
    })

    it('verwendet den Host der Anfrage auch bei POST', async () => {
        const request = new NextRequest('http://localhost:3000/api/auth/signin/keycloak', {
            method: 'POST',
            headers: { host: 'devbox:3000' },
        })

        await POST(request)

        expect(handlers.POST.mock.calls[0]).toEqual([expect.objectContaining({ url: 'http://devbox:3000/api/auth/signin/keycloak' })])
    })

    it('sperrt die Sitzung weiterhin', async () => {
        const response = await GET(new NextRequest('http://devbox:3000/api/auth/session'))

        expect(response.status).toBe(404)
    })

    describe('Status einer Aktion', () => {
        const callback = (status: string) => new NextRequest(`http://devbox:3000/api/auth/callback/keycloak?code=abc&kc_action_status=${status}`)

        function redirectsTo(location: string) {
            const headers = new Headers({ location })
            headers.append('set-cookie', 'authjs.session-token=neu; Path=/; HttpOnly')
            headers.append('set-cookie', 'authjs.pkce.code_verifier=; Max-Age=0; Path=/')
            handlers.GET.mockReturnValueOnce(new Response(null, { status: 302, headers }))
        }

        it.each(['success', 'cancelled', 'error'])('reicht %s an „Mein Zugang“ weiter und behält alle Cookies', async (status) => {
            redirectsTo('http://devbox:3000/mein-zugang?aktion=UPDATE_PASSWORD')

            const response = await GET(callback(status))

            expect(response.status).toBe(302)
            expect(response.headers.get('location')).toBe(`http://devbox:3000/mein-zugang?aktion=UPDATE_PASSWORD&kc_action_status=${status}`)
            expect(response.headers.getSetCookie()).toEqual([
                'authjs.session-token=neu; Path=/; HttpOnly',
                'authjs.pkce.code_verifier=; Max-Age=0; Path=/',
            ])
        })

        it.each([
            ['unbekannte Werte', 'boese', 'http://devbox:3000/mein-zugang'],
            ['andere Seiten', 'success', 'http://devbox:3000/personen'],
            ['Seiten darunter', 'success', 'http://devbox:3000/mein-zugang/x'],
            ['fremde Hosts', 'success', 'http://boese.example/mein-zugang'],
        ])('lässt die Weiterleitung für %s unverändert', async (_case, status, location) => {
            redirectsTo(location)

            const response = await GET(callback(status))

            expect(response.headers.get('location')).toBe(location)
        })
    })

    describe('gemerkter zweiter Versuch', () => {
        const callback = new NextRequest('http://devbox:3000/api/auth/callback/keycloak?code=abc', { headers: { cookie: 'nehemia.anmeldung-wiederholt=1' } })

        function answersWith(...cookies: string[]) {
            const headers = new Headers({ location: 'http://devbox:3000/personen' })
            cookies.forEach((cookie) => headers.append('set-cookie', cookie))
            handlers.GET.mockReturnValueOnce(new Response(null, { status: 302, headers }))
        }

        it.each(['authjs.session-token=neu', '__Secure-authjs.session-token.0=neu'])('wird nach erfolgreicher Anmeldung vergessen (%s)', async (session) => {
            answersWith(`${session}; Path=/; HttpOnly`)

            const response = await GET(callback)

            expect(response.headers.getSetCookie()).toEqual([`${session}; Path=/; HttpOnly`, 'nehemia.anmeldung-wiederholt=; Path=/; Max-Age=0'])
        })

        it('bleibt nach einem Fehlschlag bestehen', async () => {
            answersWith('authjs.session-token=; Max-Age=0; Path=/', 'authjs.pkce.code_verifier=; Max-Age=0; Path=/')

            const response = await GET(callback)

            expect(response.headers.getSetCookie().join()).not.toContain('nehemia.anmeldung-wiederholt')
        })
    })
})
