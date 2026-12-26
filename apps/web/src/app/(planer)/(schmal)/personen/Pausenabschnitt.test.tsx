import type { PersonModel } from '@repo/api-client'
import { fireEvent, render, screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { baseUrl, person } from '@/test/apiFixtures'
import { server } from '@/test/server'
import { Pausenabschnitt } from './Pausenabschnitt'

vi.mock('@/auth', () => ({ auth: async () => ({ accessToken: 'token' }) }))
vi.mock('next/headers', () => ({ headers: async () => new Headers() }))

vi.stubEnv('API_URL', 'http://api.test')

describe('Pausenabschnitt', () => {
    it('pausiert mit „bis“-Datum', async () => {
        let pauseRequest: unknown
        server.use(
            http.put(`${baseUrl}/persons/p1/pause`, async ({ request }) => {
                pauseRequest = await request.json()
                return HttpResponse.json(person('p1', 'Anna', 'Muster', { pause: { until: '2026-12-24' } }))
            })
        )
        render(<Pausenabschnitt person={person('p1', 'Anna', 'Muster') as unknown as PersonModel} />)

        fireEvent.change(screen.getByLabelText('Pausiert bis (optional)'), { target: { value: '2026-12-24' } })
        fireEvent.click(screen.getByRole('button', { name: 'Pausieren' }))

        expect(await screen.findByText('Pausiert bis Do., 24. Dezember 2026')).toBeTruthy()
        expect(pauseRequest).toEqual({ until: '2026-12-24' })
    })

    it('pausiert ohne Datum', async () => {
        let pauseRequest: unknown
        server.use(
            http.put(`${baseUrl}/persons/p1/pause`, async ({ request }) => {
                pauseRequest = await request.json()
                return HttpResponse.json(person('p1', 'Anna', 'Muster', { pause: { until: null } }))
            })
        )
        render(<Pausenabschnitt person={person('p1', 'Anna', 'Muster') as unknown as PersonModel} />)

        fireEvent.click(screen.getByRole('button', { name: 'Pausieren' }))

        expect(await screen.findByText('Pausiert')).toBeTruthy()
        expect(pauseRequest).toEqual({ until: null })
    })

    it('beendet die Pause', async () => {
        server.use(http.delete(`${baseUrl}/persons/p1/pause`, () => HttpResponse.json(person('p1', 'Anna', 'Muster'))))
        render(<Pausenabschnitt person={person('p1', 'Anna', 'Muster', { pause: { until: null } }) as unknown as PersonModel} />)

        fireEvent.click(screen.getByRole('button', { name: 'Pause beenden' }))

        expect(await screen.findByRole('button', { name: 'Pausieren' })).toBeTruthy()
    })
})
