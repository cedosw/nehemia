import { render, screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { server } from '@/test/server'
import UebersichtPage from './page'

vi.mock('next/headers', () => ({ cookies: async () => new Map() }))
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }))
vi.stubEnv('API_URL', 'http://api.test')

const baseUrl = 'http://api.test/api/v1'

function problem(status: number, code: string) {
    return HttpResponse.json({ type: 'about:blank', title: 'Fehler', status, detail: 'Fehler', code }, { status, headers: { 'Content-Type': 'application/problem+json' } })
}

async function renderPage() {
    render(await UebersichtPage({ params: Promise.resolve({ token: 'geheim' }) } as Parameters<typeof UebersichtPage>[0]))
}

afterEach(() => vi.stubEnv('APP_STORE_URL', ''))

describe('Übersicht der Abfragen', () => {
    it('zeigt eine laufende Abfrage mit Stand und führt zur Liste', async () => {
        let authorization: string | null = null
        server.use(
            http.get(`${baseUrl}/me`, () => HttpResponse.json({ firstName: 'Maria', lastName: 'Muster' })),
            http.get(`${baseUrl}/me/availability-requests`, ({ request }) => {
                authorization = request.headers.get('Authorization')
                return HttpResponse.json([{ id: 'a1', title: 'Musik Januar bis März', ministryName: 'Musik', deadline: '2026-12-20T20:00:00', plannerName: 'Anna', eventCount: 11, answeredEventCount: 3 }])
            }),
        )

        await renderPage()

        const link = screen.getByRole('link', { name: /Musik Januar bis März/ })
        expect(link.getAttribute('href')).toBe('/l/geheim/abfrage/a1')
        expect(link.textContent).toContain('bitte bis So., 20. Dezember 2026')
        expect(link.textContent).toContain('3 von 11 beantwortet')
        expect(screen.getByRole('heading', { level: 1, name: 'Hallo Maria' })).toBeTruthy()
        expect(authorization).toBe('Bearer geheim')
    })

    it('zeigt ohne laufende Abfrage den Leer-Text', async () => {
        server.use(
            http.get(`${baseUrl}/me`, () => HttpResponse.json({ firstName: 'Maria', lastName: 'Muster' })),
            http.get(`${baseUrl}/me/availability-requests`, () => HttpResponse.json([])),
        )

        await renderPage()

        expect(screen.getByText('Gerade keine offene Abfrage. Du bekommst Bescheid, sobald es eine neue gibt.')).toBeTruthy()
    })

    it.each([
        [[], 'Keine Abfrage wartet auf deine Antwort.'],
        [[4], 'Eine Abfrage wartet auf deine Antwort.'],
        [[4, 0, 6], 'Zwei Abfragen warten auf deine Antwort.'],
    ])('nennt im Seitenkopf, wie viele Abfragen bei Antwortstand %j warten', async (answeredCounts, sentence) => {
        server.use(
            http.get(`${baseUrl}/me`, () => HttpResponse.json({ firstName: 'Maria', lastName: 'Muster' })),
            http.get(`${baseUrl}/me/availability-requests`, () =>
                HttpResponse.json(
                    answeredCounts.map((answeredEventCount, index) => ({
                        id: `a${index}`,
                        title: `Abfrage ${index}`,
                        ministryName: 'Musik',
                        deadline: '2026-12-20T20:00:00',
                        eventCount: 6,
                        answeredEventCount,
                    })),
                ),
            ),
        )

        await renderPage()

        expect(screen.getByText(sentence)).toBeTruthy()
    })

    it('zeigt bei ungültigem Link die Meldung zu LINK_UNGUELTIG', async () => {
        server.use(http.get(`${baseUrl}/me`, () => problem(401, 'LINK_UNGUELTIG')), http.get(`${baseUrl}/me/availability-requests`, () => problem(401, 'LINK_UNGUELTIG')))

        await renderPage()

        expect(screen.getByText('Dieser Link ist nicht mehr gültig. Frag bei deinem Planer nach einem neuen.')).toBeTruthy()
    })

    it('blendet den App-Hinweis aus, solange keine Store-Links konfiguriert sind, und zeigt sie sonst', async () => {
        server.use(
            http.get(`${baseUrl}/me`, () => HttpResponse.json({ firstName: 'Maria', lastName: 'Muster' })),
            http.get(`${baseUrl}/me/availability-requests`, () => HttpResponse.json([])),
        )
        await renderPage()
        expect(screen.queryByRole('link', { name: 'App Store' })).toBeNull()
        expect(screen.queryByRole('link', { name: 'Google Play' })).toBeNull()

        vi.stubEnv('APP_STORE_URL', 'https://apps.example/nehemia')
        await renderPage()
        expect(screen.getByRole('link', { name: 'App Store' }).getAttribute('href')).toBe('https://apps.example/nehemia')
        expect(screen.queryByRole('link', { name: 'Google Play' })).toBeNull()
    })
})
