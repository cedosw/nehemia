import { fireEvent, render, screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { baseUrl, event, eventType } from '@/test/apiFixtures'
import { server } from '@/test/server'
import VeranstaltungenPage from './page'

vi.mock('@/auth', () => ({ auth: async () => ({ accessToken: 'token' }) }))
vi.mock('next/headers', () => ({ headers: async () => new Headers() }))

vi.stubEnv('API_URL', 'http://api.test')

const running = event('laufend', '2026-02-27T18:00:00', { name: 'Freizeit', endTime: '2026-03-02T12:00:00' })
const upcoming = event('kommend', '2026-03-08T10:00:00', { name: 'Ostern' })
const past = event('vorbei', '2026-02-01T10:00:00', { name: 'Neujahr' })

const rowNames = () => screen.getAllByRole('rowheader').map((header) => header.textContent)

describe('Veranstaltungen', () => {
    beforeEach(() => {
        vi.useFakeTimers({ toFake: ['Date'] })
        vi.setSystemTime(new Date('2026-03-01T12:00:00Z'))
        server.use(
            http.get(`${baseUrl}/event-types`, () => HttpResponse.json([eventType('t-gottesdienst', 'Gottesdienst', { isDefault: true })])),
            http.get(`${baseUrl}/users/current`, () => HttpResponse.json({ mayManageUsers: false })),
            http.get(`${baseUrl}/events`, ({ request }) => {
                const query = new URL(request.url).searchParams
                const period = `${query.get('from')} ${query.get('to')}`
                const eventsByPeriod: Record<string, unknown[]> = {
                    '2026-03-01 2027-03-01': [running, upcoming],
                    '2025-03-01 2026-02-28': [past, running],
                }
                return HttpResponse.json(eventsByPeriod[period] ?? [])
            })
        )
    })

    afterEach(() => vi.useRealTimers())

    it('lädt kommende bis in ein Jahr und vergangene ein Jahr zurück, eine laufende steht nur bei den kommenden', async () => {
        render(await VeranstaltungenPage())

        expect(rowNames()).toEqual(['Freizeit', 'Ostern'])

        fireEvent.click(screen.getByRole('button', { name: 'Vergangene anzeigen' }))

        expect(rowNames()).toEqual(['Neujahr'])
    })
})
