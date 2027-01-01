import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { server } from '@/test/server'
import { baseUrl, event } from '@/test/apiFixtures'
import { AvailabilityRequestForm } from './AvailabilityRequestForm'

vi.mock('@/auth', () => ({ auth: async () => ({ accessToken: 'token' }) }))
vi.mock('next/headers', () => ({ headers: async () => new Headers() }))
const push = vi.fn()
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }))

vi.stubEnv('API_URL', 'http://api.test')

const today = '2026-03-01'
const timestamps = { createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z' }
const music = { id: 'm1', name: 'Musik', ...timestamps }
const events = [
    event('e-mar', '2026-03-15T10:00:00'),
    event('e-apr1', '2026-04-05T10:00:00'),
    event('e-apr2', '2026-04-12T10:00:00'),
    event('e-mai', '2026-05-10T10:00:00'),
    event('e-jun', '2026-06-07T10:00:00'),
    event('e-alt', '2026-02-01T10:00:00'),
]

function person(id: string, emailAddresses: string[], ministryId = 'm1', paused = false) {
    return {
        id,
        pause: paused ? { until: null } : null,
        isMember: true,
        firstName: id,
        lastName: 'Test',
        emailAddresses,
        phoneNumbers: [],
        attributes: {},
        roles: [{ id: 'r1', name: 'Piano', ministry: { id: ministryId, name: 'x' } }],
        ...timestamps,
    }
}

const persons = [person('a', ['a@test.de']), person('b', ['b@test.de']), person('c', []), person('d', ['d@test.de'], 'm2'), person('e', ['e@test.de'], 'm1', true)]

function fillIn(label: string, text: string) {
    fireEvent.change(screen.getByLabelText(label), { target: { value: text } })
}

function checkedEventLabels() {
    return screen
        .getAllByRole('checkbox')
        .filter((checkbox) => checkbox.getAttribute('aria-checked') === 'true')
        .map((checkbox) => checkbox.getAttribute('aria-label'))
}

function startButton() {
    return screen.getByRole('button', { name: 'Abfrage starten' }) as HTMLButtonElement
}

function renderNew() {
    render(<AvailabilityRequestForm ministries={[music]} events={events} persons={persons} today={today} />)
}

describe('Abfrageformular', () => {
    beforeEach(() => push.mockClear())

    it('wählt bei Zeitraum April bis Mai die Veranstaltungen darin vor und lässt einzelne abwählen', () => {
        renderNew()

        expect(screen.getAllByRole('checkbox')).toHaveLength(5)
        fillIn('Zeitraum von', '2026-04-01')
        fillIn('Zeitraum bis', '2026-05-31')

        expect(checkedEventLabels()).toEqual([expect.stringContaining('5. April'), expect.stringContaining('12. April'), expect.stringContaining('10. Mai')])

        fireEvent.click(screen.getByRole('checkbox', { name: /12\. April/ }))

        expect(checkedEventLabels()).toEqual([expect.stringContaining('5. April'), expect.stringContaining('10. Mai')])
    })

    it('erlaubt den Start nicht ohne Veranstaltung oder ohne Frist', () => {
        renderNew()
        fillIn('Titel', 'Musik April')
        fillIn('Frist', '2026-03-20T20:00')

        expect(startButton().disabled).toBe(true)

        fireEvent.click(screen.getByRole('checkbox', { name: /5\. April/ }))
        expect(startButton().disabled).toBe(false)

        fillIn('Frist', '')
        expect(startButton().disabled).toBe(true)
    })

    it('fragt vor dem Start nach Empfängern und Personen ohne Kanal und startet dann die Abfrage mit dem einzigen Bereich', async () => {
        let body: unknown
        server.use(
            http.post(`${baseUrl}/availability-requests`, async ({ request }) => {
                body = await request.json()
                return HttpResponse.json({ id: 'q1', ministryId: 'm1', title: 'Musik April', deadline: '2026-03-20T20:00:00', createdAt: '2026-03-01T00:00:00', eventIds: ['e-apr1'] })
            })
        )
        renderNew()
        fillIn('Titel', 'Musik April')
        fillIn('Frist', '2026-03-20T20:00')
        fireEvent.click(screen.getByRole('checkbox', { name: /5\. April/ }))
        fireEvent.click(screen.getByRole('button', { name: 'Abfrage starten' }))

        const dialog = await screen.findByRole('alertdialog')
        expect(within(dialog).getByText('Es bekommen 2 Personen eine E-Mail, 1 hat keinen Kanal.')).toBeTruthy()
        fireEvent.click(within(dialog).getByRole('button', { name: 'Abfrage starten' }))

        await waitFor(() => expect(push).toHaveBeenCalledWith('/abfragen'))
        expect(body).toEqual({ ministryId: 'm1', title: 'Musik April', deadline: '2026-03-20T20:00:00', eventIds: ['e-apr1'] })
    })

    it('verlangt bei mehreren Bereichen eine Auswahl', async () => {
        render(<AvailabilityRequestForm ministries={[music, { ...music, id: 'm2', name: 'Technik' }]} events={events} persons={persons} today={today} />)
        fillIn('Titel', 'x')
        fillIn('Frist', '2026-03-20T20:00')
        fireEvent.click(screen.getByRole('checkbox', { name: /5\. April/ }))

        expect(startButton().disabled).toBe(true)

        fireEvent.click(screen.getByRole('combobox', { name: 'Bereich' }))
        const option = await screen.findByRole('option', { name: 'Technik' })
        fireEvent.pointerDown(option)
        fireEvent.pointerUp(option)
        fireEvent.click(option)
        await waitFor(() => expect(startButton().disabled).toBe(false))
    })

    it('ändert Titel, Frist und Veranstaltungen einer laufenden Abfrage und zeigt dabei schon enthaltene vergangene Veranstaltungen', async () => {
        let body: unknown
        server.use(
            http.put(`${baseUrl}/availability-requests/q1`, async ({ request }) => {
                body = await request.json()
                return HttpResponse.json({ id: 'q1', ministryId: 'm1', title: 'Neu', deadline: '2026-03-25T18:00:00', createdAt: '2026-03-01T00:00:00', eventIds: ['e-alt', 'e-apr2'] })
            })
        )
        const request = { id: 'q1', ministryId: 'm1', title: 'Alt', deadline: '2026-03-20T20:00:00', createdAt: '2026-03-01T00:00:00', eventIds: ['e-alt', 'e-apr1'] }
        render(<AvailabilityRequestForm request={request} events={events} today={today} />)

        expect(screen.getAllByRole('checkbox')).toHaveLength(6)
        fillIn('Titel', 'Neu')
        fillIn('Frist', '2026-03-25T18:00')
        fireEvent.click(screen.getByRole('checkbox', { name: /5\. April/ }))
        fireEvent.click(screen.getByRole('checkbox', { name: /12\. April/ }))
        fireEvent.click(screen.getByRole('button', { name: 'Änderungen speichern' }))

        await waitFor(() => expect(push).toHaveBeenCalledWith('/abfragen'))
        expect(body).toEqual({ title: 'Neu', deadline: '2026-03-25T18:00:00', eventIds: ['e-alt', 'e-apr2'] })
    })

    it('löscht eine laufende Abfrage nach Rückfrage', async () => {
        server.use(http.delete(`${baseUrl}/availability-requests/q1`, () => HttpResponse.json({ isDeleted: true })))
        const request = { id: 'q1', ministryId: 'm1', title: 'Alt', deadline: '2026-03-20T20:00:00', createdAt: '2026-03-01T00:00:00', eventIds: ['e-apr1'] }
        render(<AvailabilityRequestForm request={request} events={events} today={today} />)

        fireEvent.click(screen.getByRole('button', { name: 'Abfrage Alt löschen' }))
        const dialog = await screen.findByRole('alertdialog')
        fireEvent.click(within(dialog).getByRole('button', { name: 'Löschen' }))

        await waitFor(() => expect(push).toHaveBeenCalledWith('/abfragen'))
    })
})

describe('Abfrageformular, Tastaturfokus', () => {
    it('geht nach „Abfrage starten“ auf das Formular, weil der Knopf gesperrt ist', async () => {
        server.use(http.post(`${baseUrl}/ministries/m1/availability-requests`, () => new Promise<never>(() => {})))
        renderNew()
        fillIn('Titel', 'Musik April')
        fillIn('Frist', '2026-03-20T18:00')
        fillIn('Zeitraum von', '2026-04-01')
        fillIn('Zeitraum bis', '2026-05-31')

        fireEvent.click(startButton())
        fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Abfrage starten' }))

        await waitFor(() => expect(startButton().disabled).toBe(true))
        await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('form', { name: 'Abfrage' })))
    })
})
