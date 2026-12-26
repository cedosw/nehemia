import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library'
import { AccessibilityInfo } from 'react-native'
import '@/test/preloadRoutes'
import { problem, requests, respondTo } from '@/test/fakeApi'
import { saveStoredDevice } from '@/binding/storedDevice'

const device = { deviceToken: 'device.anna', firstName: 'Anna', lastName: 'Muster' }

const summary = { id: 'r1', title: 'Gottesdienste im Mai', ministryName: 'Musik', deadline: '2026-04-26T12:00:00', plannerName: 'Petra', eventCount: 2, answeredEventCount: 1 }

function eventModel(eventId: string, name: string, startTime: string, answer?: 'YES' | 'IF_NEEDED' | 'NO') {
    return { eventId, name, type: 'Gottesdienst', startTime, endTime: startTime, description: null, answer, comment: null }
}

function detail(answers: { e1?: 'YES' | 'IF_NEEDED' | 'NO'; e2?: 'YES' | 'IF_NEEDED' | 'NO' } = {}) {
    return {
        id: 'r1',
        title: 'Gottesdienste im Mai',
        deadline: '2026-04-26T12:00:00',
        ministryName: 'Musik',
        plannerName: 'Petra',
        generalComment: null,
        events: [eventModel('e1', 'Gottesdienst 3. Mai', '2026-05-03T10:00:00', answers.e1), eventModel('e2', 'Gottesdienst 10. Mai', '2026-05-10T10:00:00', answers.e2)],
    }
}

function renderApp(initialUrl = '/') {
    return renderRouter('./src/app', { initialUrl })
}

function savedAnswers() {
    return requests.filter((request) => request.method === 'PUT' && request.path.startsWith('/api/v1/me/availabilities/'))
}

beforeEach(async () => {
    await saveStoredDevice(device)
    respondTo('GET', '/api/v1/me', { status: 200, body: { firstName: 'Anna', lastName: 'Muster' } })
})

describe('Startansicht', () => {
    it('zeigt eine laufende Abfrage mit Titel, Frist und Stand', async () => {
        respondTo('GET', '/api/v1/me/availability-requests', { status: 200, body: [summary] })

        await renderApp()

        expect(await screen.findByText('Gottesdienste im Mai')).toBeOnTheScreen()
        expect(screen.getByText('bitte bis So., 26. April 2026')).toBeOnTheScreen()
        expect(screen.getByText('1 von 2 beantwortet')).toBeOnTheScreen()
        const listing = requests.find((request) => request.path === '/api/v1/me/availability-requests')
        expect(listing?.bearerToken).toBe('device.anna')
    })

    it.each([
        [0, 'Keine Abfrage wartet auf deine Antwort.'],
        [1, 'Eine Abfrage wartet auf deine Antwort.'],
        [3, 'Drei Abfragen warten auf deine Antwort.'],
    ])('nennt bei %s wartenden Abfragen den passenden Satz', async (waitingCount, sentence) => {
        const answered = { ...summary, id: 'fertig', title: 'Beantwortete Abfrage', answeredEventCount: summary.eventCount }
        const waiting = Array.from({ length: waitingCount }, (_, index) => ({ ...summary, id: `offen-${index}`, title: `Offene Abfrage ${index}` }))
        respondTo('GET', '/api/v1/me/availability-requests', { status: 200, body: [answered, ...waiting] })

        await renderApp()
        await screen.findByText('Beantwortete Abfrage')

        expect(screen.getByText(sentence)).toBeOnTheScreen()
    })

    it('sagt, dass gerade keine Abfrage offen ist', async () => {
        respondTo('GET', '/api/v1/me/availability-requests', { status: 200, body: [] })

        await renderApp()

        expect(await screen.findByText(/Gerade keine offene Abfrage/)).toBeOnTheScreen()
    })

    it('lässt eine abgeschlossene Abfrage beim Aktualisieren verschwinden', async () => {
        respondTo('GET', '/api/v1/me/availability-requests', { status: 200, body: [summary] })
        await renderApp()
        await screen.findByText('Gottesdienste im Mai')

        respondTo('GET', '/api/v1/me/availability-requests', { status: 200, body: [] })
        await act(async () => {
            await screen.getByTestId('startansicht').props.refreshControl.props.onRefresh()
        })

        expect(await screen.findByText(/Gerade keine offene Abfrage/)).toBeOnTheScreen()
        expect(screen.queryByText('Gottesdienste im Mai')).not.toBeOnTheScreen()
    })

    it('zeigt ohne Netz einen Fehler und lädt auf Wunsch erneut', async () => {
        respondTo('GET', '/api/v1/me/availability-requests', () => {
            throw new Error('offline')
        })
        await renderApp()

        expect(await screen.findByText(/Keine Verbindung zum Server/)).toBeOnTheScreen()

        respondTo('GET', '/api/v1/me/availability-requests', { status: 200, body: [summary] })
        await fireEvent.press(screen.getByText('Erneut versuchen'))

        expect(await screen.findByText('Gottesdienste im Mai')).toBeOnTheScreen()
    })

    it('sagt den Fehler erneut an, wenn auch der neue Versuch scheitert', async () => {
        respondTo('GET', '/api/v1/me/availability-requests', () => {
            throw new TypeError('Network request failed')
        })
        const announce = jest.mocked(AccessibilityInfo.announceForAccessibility)
        announce.mockClear()
        await renderApp()
        await waitFor(() => expect(announce).toHaveBeenCalledTimes(1))

        await fireEvent.press(screen.getByText('Erneut versuchen'))

        await waitFor(() => expect(announce).toHaveBeenCalledTimes(2))
    })
})

describe('Abfrage-Bildschirm', () => {
    beforeEach(() => {
        respondTo('GET', '/api/v1/me/availability-requests', { status: 200, body: [summary] })
    })

    it('öffnet die Abfrage aus der Startansicht mit Terminen und offenem Stand', async () => {
        respondTo('GET', '/api/v1/me/availability-requests/r1', { status: 200, body: detail({ e1: 'YES' }) })
        await renderApp()

        await fireEvent.press(await screen.findByText('Gottesdienste im Mai'))

        expect(await screen.findByText('Noch 1 Termin offen')).toBeOnTheScreen()
        expect(screen.getByText('So., 3. Mai 2026, 10:00 Uhr')).toBeOnTheScreen()
        expect(screen.getByText('Gottesdienst 10. Mai')).toBeOnTheScreen()
        expect(screen.queryByText('Alle auf Ja')).not.toBeOnTheScreen()
    })

    it('speichert eine Antwort sofort und zählt herunter', async () => {
        respondTo('GET', '/api/v1/me/availability-requests/r1', { status: 200, body: detail() })
        respondTo('PUT', '/api/v1/me/availabilities/e1', { status: 200, body: eventModel('e1', 'Gottesdienst 3. Mai', '2026-05-03T10:00:00', 'IF_NEEDED') })
        await renderApp('/abfrage/r1')
        expect(await screen.findByText('Noch 2 Termine offen')).toBeOnTheScreen()

        await fireEvent.press(screen.getByLabelText('Wenn nötig, Gottesdienst 3. Mai, So., 3. Mai 2026, 10:00 Uhr'))

        expect(await screen.findByText('Noch 1 Termin offen')).toBeOnTheScreen()
        await waitFor(() => expect(savedAnswers()).toHaveLength(1))
        expect(savedAnswers()[0]).toMatchObject({ path: '/api/v1/me/availabilities/e1', bearerToken: 'device.anna', body: { answer: 'IF_NEEDED', comment: null } })
        expect(screen.getByLabelText('Wenn nötig, Gottesdienst 3. Mai, So., 3. Mai 2026, 10:00 Uhr')).toBeChecked()
    })

    it('kennzeichnet einen Termin als „noch offen“, bis er beantwortet ist', async () => {
        respondTo('GET', '/api/v1/me/availability-requests/r1', { status: 200, body: detail({ e2: 'YES' }) })
        respondTo('PUT', '/api/v1/me/availabilities/e1', { status: 200, body: eventModel('e1', 'Gottesdienst 3. Mai', '2026-05-03T10:00:00', 'YES') })
        await renderApp('/abfrage/r1')
        expect(await screen.findByText('noch offen')).toBeOnTheScreen()

        await fireEvent.press(screen.getByLabelText('Ja, Gottesdienst 3. Mai, So., 3. Mai 2026, 10:00 Uhr'))

        expect(screen.queryByText('noch offen')).not.toBeOnTheScreen()
    })

    it('beantwortet mit der Abkürzung alle Termine auf Ja', async () => {
        respondTo('GET', '/api/v1/me/availability-requests/r1', { status: 200, body: detail() })
        respondTo('PUT', '/api/v1/me/availabilities/e1', { status: 200, body: eventModel('e1', 'Gottesdienst', '2026-05-03T10:00:00', 'YES') })
        respondTo('PUT', '/api/v1/me/availabilities/e2', { status: 200, body: eventModel('e1', 'Gottesdienst', '2026-05-03T10:00:00', 'YES') })
        await renderApp('/abfrage/r1')

        await fireEvent.press(await screen.findByText('Alle auf Ja'))

        expect(await screen.findByText('Fertig, alles beantwortet ✓')).toBeOnTheScreen()
        await waitFor(() => expect(savedAnswers()).toHaveLength(2))
        expect(savedAnswers().map((request) => request.body)).toEqual([
            { answer: 'YES', comment: null },
            { answer: 'YES', comment: null },
        ])
    })

    it('speichert Anmerkung zusammen mit der Antwort', async () => {
        respondTo('GET', '/api/v1/me/availability-requests/r1', { status: 200, body: detail({ e1: 'YES' }) })
        respondTo('PUT', '/api/v1/me/availabilities/e1', { status: 200, body: eventModel('e1', 'Gottesdienst', '2026-05-03T10:00:00', 'YES') })
        await renderApp('/abfrage/r1')
        await screen.findByText('Noch 1 Termin offen')

        await fireEvent.press(screen.getAllByText('＋ Anmerkung')[0])
        await fireEvent.changeText(screen.getByLabelText('Anmerkung zu Gottesdienst 3. Mai, So., 3. Mai 2026, 10:00 Uhr'), 'komme später')

        await waitFor(() => expect(savedAnswers()).toHaveLength(1))
        expect(savedAnswers()[0].body).toEqual({ answer: 'YES', comment: 'komme später' })
    })

    it('speichert den allgemeinen Kommentar', async () => {
        respondTo('GET', '/api/v1/me/availability-requests/r1', { status: 200, body: detail() })
        respondTo('PUT', '/api/v1/me/availability-requests/r1/comment', { status: 200, body: detail() })
        await renderApp('/abfrage/r1')

        await fireEvent.changeText(await screen.findByLabelText('Allgemeiner Kommentar'), 'Im Urlaub vom 17. bis 24.')

        await waitFor(() => expect(requests.some((request) => request.path.endsWith('/comment'))).toBe(true))
        expect(requests.find((request) => request.path.endsWith('/comment'))?.body).toEqual({ comment: 'Im Urlaub vom 17. bis 24.' })
    })

    it('nennt ABFRAGE_ABGESCHLOSSEN beim Speichern ohne erneuten Versuch', async () => {
        respondTo('GET', '/api/v1/me/availability-requests/r1', { status: 200, body: detail() })
        respondTo('PUT', '/api/v1/me/availabilities/e1', problem(409, 'ABFRAGE_ABGESCHLOSSEN'))
        await renderApp('/abfrage/r1')

        await fireEvent.press(await screen.findByLabelText('Ja, Gottesdienst 3. Mai, So., 3. Mai 2026, 10:00 Uhr'))

        expect(await screen.findByText(/Nicht gespeichert: Diese Abfrage ist abgeschlossen/)).toBeOnTheScreen()
        expect(screen.queryByText('Erneut versuchen')).not.toBeOnTheScreen()
    })

    it('nennt ABFRAGE_ABGESCHLOSSEN beim Öffnen', async () => {
        respondTo('GET', '/api/v1/me/availability-requests/r1', problem(409, 'ABFRAGE_ABGESCHLOSSEN'))

        await renderApp('/abfrage/r1')

        expect(await screen.findByText(/Diese Abfrage ist abgeschlossen/)).toBeOnTheScreen()
    })

    it('wiederholt ein Speichern ohne Netz auf Knopfdruck', async () => {
        respondTo('GET', '/api/v1/me/availability-requests/r1', { status: 200, body: detail() })
        respondTo('PUT', '/api/v1/me/availabilities/e1', () => {
            throw new Error('offline')
        })
        await renderApp('/abfrage/r1')

        await fireEvent.press(await screen.findByLabelText('Nein, Gottesdienst 3. Mai, So., 3. Mai 2026, 10:00 Uhr'))
        expect(await screen.findByText(/Keine Verbindung zum Server/)).toBeOnTheScreen()

        respondTo('PUT', '/api/v1/me/availabilities/e1', { status: 200, body: eventModel('e1', 'Gottesdienst 3. Mai', '2026-05-03T10:00:00', 'NO') })
        await fireEvent.press(screen.getByText('Erneut versuchen'))

        await waitFor(() => expect(savedAnswers().length).toBeGreaterThan(1))
        await waitFor(() => expect(screen.queryByText(/Nicht gespeichert/)).not.toBeOnTheScreen())
        expect(savedAnswers().at(-1)?.body).toEqual({ answer: 'NO', comment: null })
    })

    it('zeigt ohne Netz beim Öffnen einen Fehler mit erneutem Versuch', async () => {
        respondTo('GET', '/api/v1/me/availability-requests/r1', () => {
            throw new Error('offline')
        })
        await renderApp('/abfrage/r1')
        expect(await screen.findByText(/Keine Verbindung zum Server/)).toBeOnTheScreen()

        respondTo('GET', '/api/v1/me/availability-requests/r1', { status: 200, body: detail() })
        await fireEvent.press(screen.getByText('Erneut versuchen'))

        expect(await screen.findByText('Noch 2 Termine offen')).toBeOnTheScreen()
    })

    it.each([
        ['LINK_UNGUELTIG', 'Dieser Link gilt nicht mehr. Frag den Planer nach einem neuen Link.'],
        ['ABFRAGE_ABGESCHLOSSEN', 'Diese Abfrage ist abgeschlossen. Deine Antworten lassen sich nicht mehr ändern.'],
        ['NUTZER_GESPERRT', 'Dein Zugang ist gesperrt. Melde dich beim Planer.'],
        ['NICHT_GEFUNDEN', 'Das hat nicht geklappt. Versuch es später noch einmal.'],
    ])('zeigt zu %s den gemeinsamen Text für Mitarbeiter', async (code, message) => {
        respondTo('GET', '/api/v1/me/availability-requests/r1', problem(409, code))

        await renderApp('/abfrage/r1')

        expect(await screen.findByText(message)).toBeOnTheScreen()
    })

    it('unterscheidet gleichnamige Veranstaltungen in den Namen', async () => {
        const sameName = [eventModel('e1', 'Gottesdienst', '2026-05-03T10:00:00'), eventModel('e2', 'Gottesdienst', '2026-05-10T10:00:00')]
        respondTo('GET', '/api/v1/me/availability-requests/r1', { status: 200, body: { ...detail(), events: sameName } })
        await renderApp('/abfrage/r1')
        await screen.findByText('Noch 2 Termine offen')

        for (const start of ['So., 3. Mai 2026, 10:00 Uhr', 'So., 10. Mai 2026, 10:00 Uhr']) {
            expect(screen.getByLabelText(`Verfügbarkeit für Gottesdienst, ${start}`)).toBeOnTheScreen()
            expect(screen.getByLabelText(`Ja, Gottesdienst, ${start}`)).toBeOnTheScreen()
            await fireEvent.press(screen.getByLabelText(`＋ Anmerkung zu Gottesdienst, ${start}`))
            expect(screen.getByLabelText(`Anmerkung zu Gottesdienst, ${start}`)).toBeOnTheScreen()
        }
    })
})
