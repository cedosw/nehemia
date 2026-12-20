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
})
