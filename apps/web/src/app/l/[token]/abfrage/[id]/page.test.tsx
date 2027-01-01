import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { server } from '@/test/server'
import AvailabilityPage from './page'

vi.stubEnv('API_URL', 'http://api.test')

const baseUrl = 'http://api.test/api/v1'

type EventFixture = { eventId: string; name: string; startTime: string; answer?: string | null; comment?: string | null; description?: string }

function event(eventId: string, name: string, startTime: string, rest: Partial<EventFixture> = {}): EventFixture {
    return { eventId, name, startTime, ...rest }
}

function requestBody(events: EventFixture[], rest: Record<string, unknown> = {}) {
    return {
        id: 'a1',
        title: 'Musik Januar',
        deadline: '2026-12-20T20:00:00',
        ministryName: 'Musik',
        plannerName: 'Anna',
        events: events.map((fixture) => ({ type: 'Gottesdienst', endTime: fixture.startTime, ...fixture })),
        ...rest,
    }
}

function problem(status: number, code: string) {
    return HttpResponse.json({ type: 'about:blank', title: 'Fehler', status, detail: 'Fehler', code }, { status, headers: { 'Content-Type': 'application/problem+json' } })
}

function stubRequest(body: ReturnType<typeof requestBody>) {
    server.use(http.get(`${baseUrl}/me/availability-requests/a1`, () => HttpResponse.json(body)))
}

type SavedAvailability = { eventId: string; body: { answer: string; comment: string | null } }

const authorizations: (string | null)[] = []

function recordAvailabilitySaves(saved: SavedAvailability[], respond: (eventId: string) => Response = () => HttpResponse.json({})) {
    server.use(
        http.put(`${baseUrl}/me/availabilities/:eventId`, async ({ request, params }) => {
            authorizations.push(request.headers.get('Authorization'))
            const body = (await request.json()) as SavedAvailability['body']
            saved.push({ eventId: params.eventId as string, body })
            if (respond(params.eventId as string).status !== 200) {
                return respond(params.eventId as string)
            }
            return HttpResponse.json({ eventId: params.eventId, type: 'Gottesdienst', startTime: '2026-12-27T10:00:00', endTime: '2026-12-27T11:00:00', answer: body.answer, comment: body.comment })
        }),
    )
}

async function renderPage() {
    render(await AvailabilityPage({ params: Promise.resolve({ token: 'geheim', id: 'a1' }) } as Parameters<typeof AvailabilityPage>[0]))
}

const startOfFourthAdvent = 'So., 20. Dezember 2026, 10:00 Uhr'

function answerButton(eventName: string, label: string) {
    return within(screen.getByRole('group', { name: new RegExp(`^Verfügbarkeit für ${eventName}, `) })).getByRole('button', { name: label })
}

const twoEvents = [event('e1', '4. Advent', '2026-12-20T10:00:00'), event('e2', 'Heiligabend', '2026-12-24T17:00:00', { description: 'Feiertag' })]

describe('Abfrage beantworten', () => {
    beforeEach(() => {
        authorizations.length = 0
    })

    it('zeigt Kopf, alle Termine mit Wochentag und die Leiste mit den offenen Terminen', async () => {
        stubRequest(requestBody(twoEvents))

        await renderPage()

        expect(screen.getByRole('heading', { level: 1, name: 'Musik Januar' })).toBeTruthy()
        expect(screen.getByText('Wann kannst du im Bereich Musik dabei sein? Frage von Anna, bitte bis So., 20. Dezember 2026.')).toBeTruthy()
        expect(screen.getByText('So., 20. Dezember 2026, 10:00 Uhr')).toBeTruthy()
        expect(screen.getByText('Feiertag')).toBeTruthy()
        expect(screen.getByText('Noch 2 Termine offen')).toBeTruthy()
    })

    it('speichert „Wenn nötig“ sofort, die Leiste zählt herunter', async () => {
        stubRequest(requestBody(twoEvents))
        const saved: SavedAvailability[] = []
        recordAvailabilitySaves(saved)
        await renderPage()

        fireEvent.click(answerButton('4. Advent', 'Wenn nötig'))

        await waitFor(() => expect(saved).toEqual([{ eventId: 'e1', body: { answer: 'IF_NEEDED', comment: null } }]))
        expect(authorizations).toEqual(['Bearer geheim'])
        expect(screen.getByText('Noch 1 Termin offen')).toBeTruthy()
        expect(answerButton('4. Advent', 'Wenn nötig').getAttribute('aria-pressed')).toBe('true')
    })

    it('nennt einen Termin ohne Titel nach seiner Veranstaltungsart', async () => {
        stubRequest(requestBody([], { events: [{ eventId: 'e1', name: null, type: 'Gemeindefest', startTime: '2026-12-20T10:00:00', endTime: '2026-12-20T12:00:00' }] }))

        await renderPage()

        expect(screen.getByRole('group', { name: /^Verfügbarkeit für Gemeindefest, / })).toBeTruthy()
    })

    it('führt mit „Zurück“ zur Übersicht', async () => {
        stubRequest(requestBody(twoEvents))

        await renderPage()

        expect(screen.getByRole('link', { name: 'Zurück' }).getAttribute('href')).toBe('/l/geheim')
    })

    it('bietet auf der Fehlerseite einen Rückweg, solange der Link selbst gilt', async () => {
        server.use(http.get(`${baseUrl}/me/availability-requests/a1`, () => problem(404, 'NICHT_GEFUNDEN')))

        await renderPage()

        expect(screen.getByRole('link', { name: 'Zurück' }).getAttribute('href')).toBe('/l/geheim')
    })

    it('markiert offene Termine mit „noch offen“, bis sie beantwortet sind', async () => {
        stubRequest(requestBody(twoEvents))
        recordAvailabilitySaves([])
        await renderPage()
        expect(screen.getAllByText('noch offen')).toHaveLength(2)
        expect(screen.getByRole('status').textContent).toContain('Noch 2 Termine offen')
        expect(screen.getByRole('status').getAttribute('data-variant')).toBe('offen')

        fireEvent.click(answerButton('4. Advent', 'Ja'))

        await waitFor(() => expect(screen.getAllByText('noch offen')).toHaveLength(1))
        fireEvent.click(answerButton('Heiligabend', 'Nein'))
        await waitFor(() => expect(screen.queryByText('noch offen')).toBeNull())
        expect(screen.getByRole('status').textContent).toContain('Fertig, alles beantwortet')
        expect(screen.getByRole('status').getAttribute('data-variant')).toBe('erledigt')
    })

    it('setzt mit „Alle auf Ja“ alle Termine, danach verschwindet die Abkürzung', async () => {
        stubRequest(requestBody(twoEvents))
        const saved: SavedAvailability[] = []
        recordAvailabilitySaves(saved)
        await renderPage()

        fireEvent.click(screen.getByRole('button', { name: 'Alle auf Ja' }))

        await waitFor(() => expect(saved.map((entry) => `${entry.eventId}:${entry.body.answer}`).sort()).toEqual(['e1:YES', 'e2:YES']))
        expect(screen.getByText('Fertig, alles beantwortet ✓')).toBeTruthy()
        expect(screen.queryByRole('button', { name: 'Alle auf Ja' })).toBeNull()
        expect(screen.queryByRole('button', { name: 'Alle auf Nein' })).toBeNull()
    })

    it('speichert eine Anmerkung verzögert zusammen mit der Antwort', async () => {
        stubRequest(requestBody([event('e1', '4. Advent', '2026-12-20T10:00:00', { answer: 'YES' })]))
        const saved: SavedAvailability[] = []
        recordAvailabilitySaves(saved)
        await renderPage()

        fireEvent.click(screen.getByRole('button', { name: `＋ Anmerkung zu 4. Advent, ${startOfFourthAdvent}` }))
        fireEvent.change(screen.getByRole('textbox', { name: `Anmerkung zu 4. Advent, ${startOfFourthAdvent}` }), { target: { value: 'Bin erst ab 10:30 da' } })

        expect(saved).toEqual([])
        await waitFor(() => expect(saved).toEqual([{ eventId: 'e1', body: { answer: 'YES', comment: 'Bin erst ab 10:30 da' } }]), { timeout: 3000 })
    })

    it('speichert den allgemeinen Kommentar', async () => {
        stubRequest(requestBody(twoEvents))
        let savedComment: unknown
        server.use(
            http.put(`${baseUrl}/me/availability-requests/a1/comment`, async ({ request }) => {
                savedComment = await request.json()
                return HttpResponse.json(requestBody(twoEvents))
            }),
        )
        await renderPage()

        fireEvent.change(screen.getByLabelText('Noch etwas für Anna? (freiwillig)'), { target: { value: 'Im Februar im Urlaub' } })

        await waitFor(() => expect(savedComment).toEqual({ comment: 'Im Februar im Urlaub' }), { timeout: 3000 })
    })

    it('zeigt einen Speicherfehler sichtbar und speichert beim erneuten Versuch', async () => {
        stubRequest(requestBody(twoEvents))
        const saved: SavedAvailability[] = []
        let fails = true
        recordAvailabilitySaves(saved, () => (fails ? problem(500, 'INTERNAL') : HttpResponse.json({})))
        await renderPage()

        fireEvent.click(answerButton('4. Advent', 'Nein'))
        const alert = await screen.findByRole('alert')
        expect(alert.textContent).toContain('Nicht gespeichert')

        fails = false
        fireEvent.click(within(alert).getByRole('button', { name: 'Erneut versuchen' }))

        await waitFor(() => expect(screen.queryByRole('alert')).toBeNull())
        expect(saved.map((entry) => entry.body.answer)).toEqual(['NO', 'NO'])
    })

    it('nennt bei einer abgeschlossenen Abfrage den Grund', async () => {
        stubRequest(requestBody(twoEvents))
        recordAvailabilitySaves([], () => problem(409, 'ABFRAGE_ABGESCHLOSSEN'))
        await renderPage()

        fireEvent.click(answerButton('4. Advent', 'Ja'))

        const alert = await screen.findByRole('alert')
        expect(alert.textContent).toContain('Nicht gespeichert: Diese Abfrage ist abgeschlossen. Deine Antworten lassen sich nicht mehr ändern.')
    })

    it('zeigt bei ungültigem Link die Meldung zu LINK_UNGUELTIG', async () => {
        server.use(http.get(`${baseUrl}/me/availability-requests/a1`, () => problem(401, 'LINK_UNGUELTIG')))

        await renderPage()

        expect(screen.getByText('Dieser Link gilt nicht mehr. Frag den Planer nach einem neuen Link.')).toBeTruthy()
        expect(screen.queryByRole('link', { name: 'Zurück' })).toBeNull()
    })

    it.each([
        ['NUTZER_GESPERRT', 'Dein Zugang ist gesperrt. Melde dich beim Planer.'],
        ['NICHT_GEFUNDEN', 'Das hat nicht geklappt. Versuch es später noch einmal.'],
        ['ABFRAGE_ABGESCHLOSSEN', 'Diese Abfrage ist abgeschlossen. Deine Antworten lassen sich nicht mehr ändern.'],
    ])('zeigt beim Öffnen und Speichern zu %s den Text für Mitarbeiter', async (code, message) => {
        server.use(http.get(`${baseUrl}/me/availability-requests/a1`, () => problem(409, code)))

        await renderPage()

        expect(screen.getByRole('alert').textContent).toBe(message)
        cleanup()

        stubRequest(requestBody(twoEvents))
        recordAvailabilitySaves([], () => problem(409, code))
        await renderPage()
        fireEvent.click(answerButton('4. Advent', 'Ja'))

        expect((await screen.findByRole('alert')).textContent).toContain(`Nicht gespeichert: ${message}`)
    })
})

describe('Gleichnamige Veranstaltungen', () => {
    it('haben unterscheidbare Namen für Antwortknöpfe, „＋ Anmerkung“ und Anmerkungsfeld', async () => {
        stubRequest(requestBody([event('e1', 'Gottesdienst', '2026-12-20T10:00:00'), event('e2', 'Gottesdienst', '2026-12-27T10:00:00')]))

        await renderPage()

        for (const start of [startOfFourthAdvent, 'So., 27. Dezember 2026, 10:00 Uhr']) {
            expect(screen.getByRole('group', { name: `Verfügbarkeit für Gottesdienst, ${start}` })).toBeTruthy()
            fireEvent.click(screen.getByRole('button', { name: `＋ Anmerkung zu Gottesdienst, ${start}` }))
            expect(screen.getByRole('textbox', { name: `Anmerkung zu Gottesdienst, ${start}` })).toBeTruthy()
        }
    })
})

describe('Tastaturfokus', () => {
    const cardName = `4. Advent, ${startOfFourthAdvent}`

    it('lässt den Fokus beim Laden mit schon geöffneter Anmerkung, wo er ist', async () => {
        stubRequest(requestBody([event('e1', '4. Advent', '2026-12-20T10:00:00', { comment: 'Komme später' })]))

        await renderPage()

        expect(screen.getByRole('textbox', { name: `Anmerkung zu ${cardName}` })).toBeTruthy()
        expect(document.activeElement).toBe(document.body)
    })

    it('geht nach „＋ Anmerkung“ in das geöffnete Feld', async () => {
        stubRequest(requestBody(twoEvents))
        await renderPage()

        fireEvent.click(screen.getByRole('button', { name: `＋ Anmerkung zu ${cardName}` }))

        expect(document.activeElement).toBe(screen.getByRole('textbox', { name: `Anmerkung zu ${cardName}` }))
    })

    it.each(['Alle auf Ja', 'Alle auf Nein'])('geht nach „%s“ auf die Statusleiste', async (label) => {
        stubRequest(requestBody(twoEvents))
        recordAvailabilitySaves([])
        await renderPage()

        fireEvent.click(screen.getByRole('button', { name: label }))

        expect(screen.queryByRole('button', { name: label })).toBeNull()
        expect(document.activeElement).toBe(screen.getByRole('status'))
    })

    it.each([
        ['gelingt', false],
        ['wieder scheitert', true],
    ])('bleibt bei der Karte, wenn der erneute Versuch %s', async (_, failsAgain) => {
        stubRequest(requestBody(twoEvents))
        const saved: SavedAvailability[] = []
        let fails = true
        recordAvailabilitySaves(saved, () => (fails ? problem(500, 'INTERNAL') : HttpResponse.json({})))
        await renderPage()
        fireEvent.click(answerButton('4. Advent', 'Nein'))
        const alert = await screen.findByRole('alert')
        const focusCard = vi.spyOn(screen.getByRole('group', { name: cardName }), 'focus')

        fails = failsAgain
        fireEvent.click(within(alert).getByRole('button', { name: 'Erneut versuchen' }))

        expect(focusCard.mock.calls).toEqual([[{ preventScroll: true }]])
        await waitFor(() => expect(saved).toHaveLength(2))
        if (failsAgain) {
            await screen.findByRole('alert')
        } else {
            await waitFor(() => expect(screen.queryByRole('alert')).toBeNull())
        }
        expect(document.activeElement).toBe(screen.getByRole('group', { name: cardName }))
    })

    it.each([
        ['gelingt', false],
        ['wieder scheitert', true],
    ])('bleibt beim allgemeinen Kommentar, wenn der erneute Versuch %s', async (_, failsAgain) => {
        stubRequest(requestBody(twoEvents))
        let fails = true
        let attempts = 0
        server.use(
            http.put(`${baseUrl}/me/availability-requests/a1/comment`, () => {
                attempts += 1
                return fails ? problem(500, 'INTERNAL') : HttpResponse.json(requestBody(twoEvents))
            }),
        )
        await renderPage()
        const field = screen.getByLabelText('Noch etwas für Anna? (freiwillig)')
        fireEvent.change(field, { target: { value: 'Urlaub' } })
        const alert = await screen.findByRole('alert', {}, { timeout: 3000 })
        const focusField = vi.spyOn(field, 'focus')

        fails = failsAgain
        fireEvent.click(within(alert).getByRole('button', { name: 'Erneut versuchen' }))

        expect(focusField.mock.calls).toEqual([[{ preventScroll: true }]])
        await waitFor(() => expect(attempts).toBe(2))
        if (failsAgain) {
            await screen.findByRole('alert')
        } else {
            await waitFor(() => expect(screen.queryByRole('alert')).toBeNull())
        }
        expect(document.activeElement).toBe(field)
    })
})
