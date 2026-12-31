import { render, screen } from '@testing-library/react'
import { existsSync } from 'node:fs'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { baseUrl, event, problem } from '@/test/apiFixtures'
import { server } from '@/test/server'
import VeranstaltungPage from './page'

vi.mock('next/navigation', () => import('@/test/fakeNavigation'))
vi.mock('@/auth', () => ({ auth: async () => ({ accessToken: 'token' }) }))
vi.mock('next/headers', () => ({ headers: async () => new Headers() }))

vi.stubEnv('API_URL', 'http://api.test')

const pageProps = { params: Promise.resolve({ id: 'e1' }), searchParams: Promise.resolve({}) } as PageProps<'/veranstaltungen/[id]'>

describe('/veranstaltungen/[id]', () => {
    it('leitet mit dem Datum der Veranstaltung und geöffnetem Popover auf den Kalender um', async () => {
        server.use(http.get(`${baseUrl}/events/e1`, () => HttpResponse.json(event('e1', '2027-03-28T10:00:00'))))

        await expect(VeranstaltungPage(pageProps)).rejects.toThrow('redirect /veranstaltungen?datum=2027-03-28&veranstaltung=e1')
    })

    it('zeigt für eine unbekannte Veranstaltung den Fehler mit Rückweg', async () => {
        server.use(http.get(`${baseUrl}/events/e1`, () => problem(404, 'NICHT_GEFUNDEN')))

        render(await VeranstaltungPage(pageProps))

        expect(screen.getByRole('link', { name: 'Veranstaltungen' }).getAttribute('href')).toBe('/veranstaltungen')
    })

    it('hat keine Seite zum Anlegen mehr', () => {
        expect(existsSync(new URL('../neu/page.tsx', import.meta.url))).toBe(false)
    })
})
