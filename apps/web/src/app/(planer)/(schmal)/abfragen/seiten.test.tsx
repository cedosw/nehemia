import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { baseUrl, event } from '@/test/apiFixtures'
import { server } from '@/test/server'
import BearbeiteteAbfragePage from './[id]/bearbeiten/page'
import NeueAbfragePage from './neu/page'

vi.mock('@/auth', () => ({ auth: async () => ({ accessToken: 'token' }) }))
vi.mock('next/headers', () => ({ headers: async () => new Headers() }))
const push = vi.fn()
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }))

vi.stubEnv('API_URL', 'http://api.test')

const chosenPast = event('alt', '2026-02-01T10:00:00')
const chosenFarAhead = event('fern', '2027-06-06T10:00:00')
const upcoming = event('neu', '2026-03-08T10:00:00')
const request = { id: 'q1', ministryId: 'm1', title: 'Musik', deadline: '2026-03-20T20:00:00', createdAt: '2026-03-01T00:00:00', eventIds: ['alt', 'fern'] }

let requestedPeriods: (string | null)[][] = []

const eventCheckboxes = () => screen.getAllByRole('checkbox').map((checkbox) => [checkbox.getAttribute('aria-label'), checkbox.getAttribute('aria-checked')])

describe('Seiten der Verfügbarkeitsabfragen', () => {
    beforeEach(() => {
        vi.useFakeTimers({ toFake: ['Date'] })
        vi.setSystemTime(new Date('2026-03-01T12:00:00Z'))
        requestedPeriods = []
        server.use(
            http.get(`${baseUrl}/events`, ({ request }) => {
                const query = new URL(request.url).searchParams
                requestedPeriods.push([query.get('from'), query.get('to')])
                return HttpResponse.json([upcoming])
            }),
            http.get(`${baseUrl}/availability-requests/q1/planning`, () =>
                HttpResponse.json({ request, events: [chosenPast, chosenFarAhead], persons: [], assignments: [], warnings: [] })
            ),
            http.get(`${baseUrl}/ministries`, () => HttpResponse.json([])),
            http.get(`${baseUrl}/persons`, () => HttpResponse.json([]))
        )
    })

    afterEach(() => vi.useRealTimers())

    it('bietet beim Anlegen die Veranstaltungen von heute bis in ein Jahr an', async () => {
        render(await NeueAbfragePage())

        expect(requestedPeriods).toEqual([['2026-03-01', '2027-03-01']])
        expect(screen.getAllByRole('checkbox')).toHaveLength(1)
    })

    it('behält beim Bearbeiten gewählte Veranstaltungen außerhalb des Zeitraums', async () => {
        let body: unknown
        server.use(
            http.put(`${baseUrl}/availability-requests/q1`, async ({ request: put }) => {
                body = await put.json()
                return HttpResponse.json(request)
            })
        )

        render(await BearbeiteteAbfragePage({ params: Promise.resolve({ id: 'q1' }), searchParams: Promise.resolve({}) }))

        expect(requestedPeriods).toEqual([['2026-03-01', '2027-03-01']])
        expect(eventCheckboxes()).toEqual([
            [expect.stringContaining('1. Februar 2026'), 'true'],
            [expect.stringContaining('8. März 2026'), 'false'],
            [expect.stringContaining('6. Juni 2027'), 'true'],
        ])
        fireEvent.click(screen.getByRole('button', { name: 'Änderungen speichern' }))

        await waitFor(() => expect(push).toHaveBeenCalledWith('/abfragen'))
        expect(body).toEqual({ title: 'Musik', deadline: '2026-03-20T20:00:00', eventIds: ['alt', 'fern'] })
    })
})
