import { listPersons } from '@repo/api-client'
import { render, screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { ApiFailureView } from '@/components/ApiFailureView'
import { server } from '@/test/server'
import { callApi, type ApiOutcome } from './callApi'

vi.mock('next/headers', () => ({ headers: async () => new Headers({ 'x-callback-url': '/personen?seite=2' }) }))

const baseUrl = 'http://api.test'

function problem(status: number, code: string) {
    return HttpResponse.json(
        { type: 'about:blank', title: 'Fehler', status, detail: 'Fehler', code },
        { status, headers: { 'Content-Type': 'application/problem+json' } },
    )
}

async function failureOf(outcome: Promise<ApiOutcome<unknown>>) {
    const result = await outcome
    if (result.ok) {
        throw new Error('Fehler erwartet')
    }
    return result.failure
}

describe('API-Fehler', () => {
    it('zeigt bei 403 KEINE_BERECHTIGUNG die Seite Keine Berechtigung', async () => {
        server.use(http.get(`${baseUrl}/api/v1/persons`, () => problem(403, 'KEINE_BERECHTIGUNG')))

        const failure = await failureOf(callApi(listPersons({ baseUrl })))
        render(<ApiFailureView failure={failure} />)

        expect(screen.getByRole('heading', { name: 'Keine Berechtigung' })).toBeDefined()
    })

    it('zeigt für einen Fehlercode ohne eigenen Text die allgemeine Meldung', async () => {
        server.use(http.get(`${baseUrl}/api/v1/persons`, () => problem(409, 'CODE_OHNE_TEXT')))

        const failure = await failureOf(callApi(listPersons({ baseUrl })))
        render(<ApiFailureView failure={failure} />)

        expect(screen.getByRole('alert').textContent).toBe('Das hat nicht geklappt. Bitte später erneut versuchen.')
    })

    it('zeigt für einen Fehlercode mit eigenem Text diesen Text', async () => {
        server.use(http.get(`${baseUrl}/api/v1/persons`, () => problem(409, 'ROLLE_IN_VERWENDUNG')))

        const failure = await failureOf(callApi(listPersons({ baseUrl })))
        render(<ApiFailureView failure={failure} />)

        expect(screen.getByRole('alert').textContent).toBe('Die Rolle ist Personen oder Diensteinteilungen zugeordnet.')
    })

    it('zeigt die allgemeine Meldung, wenn die Antwort kein Problem Details enthält', async () => {
        server.use(http.get(`${baseUrl}/api/v1/persons`, () => new HttpResponse('Bad Gateway', { status: 502 })))

        const failure = await failureOf(callApi(listPersons({ baseUrl })))
        render(<ApiFailureView failure={failure} />)

        expect(screen.getByRole('alert').textContent).toBe('Das hat nicht geklappt. Bitte später erneut versuchen.')
    })

    it('zeigt die allgemeine Meldung, wenn die API nicht erreichbar ist', async () => {
        server.use(http.get(`${baseUrl}/api/v1/persons`, () => HttpResponse.error()))

        const failure = await failureOf(callApi(listPersons({ baseUrl })))
        render(<ApiFailureView failure={failure} />)

        expect(screen.getByRole('alert').textContent).toBe('Das hat nicht geklappt. Bitte später erneut versuchen.')
    })

    it('leitet bei 401 zur erneuten Anmeldung mit Formular und zurück zur aktuellen Seite', async () => {
        server.use(http.get(`${baseUrl}/api/v1/persons`, () => problem(401, 'NICHT_ANGEMELDET')))

        await expect(callApi(listPersons({ baseUrl }))).rejects.toMatchObject({
            digest: expect.stringContaining('/anmelden?erneut=1&callbackUrl=%2Fpersonen%3Fseite%3D2'),
        })
    })

    it('liefert bei Erfolg die Daten', async () => {
        server.use(http.get(`${baseUrl}/api/v1/persons`, () => HttpResponse.json([])))

        const outcome = await callApi(listPersons({ baseUrl }))

        expect(outcome).toEqual({ ok: true, data: [] })
    })
})
