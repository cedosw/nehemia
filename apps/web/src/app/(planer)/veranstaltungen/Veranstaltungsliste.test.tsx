import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { server } from '@/test/server'
import { Veranstaltungsliste } from './Veranstaltungsliste'
import { baseUrl, event, problem } from '@/test/apiFixtures'

vi.mock('@/auth', () => ({ auth: async () => ({ accessToken: 'token' }) }))
vi.mock('next/headers', () => ({ headers: async () => new Headers() }))

vi.stubEnv('API_URL', 'http://api.test')

const today = '2026-03-01'

function fillIn(label: string, text: string) {
    fireEvent.change(screen.getByLabelText(label), { target: { value: text } })
}

function sundaysBetween(from: string, to: string) {
    const sundays: string[] = []
    for (let day = new Date(`${from}T00:00:00Z`); day <= new Date(`${to}T00:00:00Z`); day.setUTCDate(day.getUTCDate() + 1)) {
        if (day.getUTCDay() === 0) sundays.push(day.toISOString().slice(0, 10))
    }
    return sundays
}

async function submitSundays(from: string, to: string) {
    fireEvent.click(screen.getByRole('button', { name: 'Sonntage anlegen' }))
    fillIn('Von', from)
    fillIn('Bis', to)
    const form = screen.getByRole('form', { name: 'Sonntage anlegen' })
    fireEvent.click(within(form).getByRole('button', { name: 'Sonntage anlegen' }))
}

describe('Veranstaltungsliste', () => {
    it('zeigt kommende Veranstaltungen nach Datum mit Wochentag, Uhrzeit, Titel, Art und Ort und schaltet auf vergangene um', () => {
        render(
            <Veranstaltungsliste
                today={today}
                initialEvents={[
                    event('e2', '2026-05-14T10:00:00', { name: 'Himmelfahrt', location: 'Gemeindehaus', type: 'Feiertag' }),
                    event('e1', '2026-04-05T10:00:00'),
                    event('e0', '2026-02-01T10:00:00', { name: 'Alt' }),
                ]}
            />
        )

        const rows = within(screen.getByRole('list', { name: 'Veranstaltungen' })).getAllByRole('listitem')
        expect(rows.map((row) => row.textContent)).toEqual([
            expect.stringContaining('So., 5. April 202610:00 UhrGottesdienstGottesdienst'),
            expect.stringContaining('Do., 14. Mai 202610:00 UhrHimmelfahrtFeiertagGemeindehaus'),
        ])

        fireEvent.click(screen.getByRole('button', { name: 'Vergangene anzeigen' }))

        const pastRows = within(screen.getByRole('list', { name: 'Veranstaltungen' })).getAllByRole('listitem')
        expect(pastRows).toHaveLength(1)
        expect(pastRows[0].textContent).toContain('Alt')
    })

    it('legt Sonntage vom 1.4. bis 31.5. an und zeigt danach 9 Sonntage in der Liste', async () => {
        let seriesRequest: unknown
        server.use(
            http.post(`${baseUrl}/events/series`, async ({ request }) => {
                seriesRequest = await request.json()
                const created = sundaysBetween('2026-04-01', '2026-05-31').map((date, index) => event(`s${index}`, `${date}T10:00:00`))
                return HttpResponse.json({ created, skipped: [] })
            })
        )
        render(<Veranstaltungsliste today={today} initialEvents={[]} />)

        await submitSundays('2026-04-01', '2026-05-31')

        await screen.findByRole('status')
        expect(within(screen.getByRole('list', { name: 'Veranstaltungen' })).getAllByRole('listitem')).toHaveLength(9)
        expect(seriesRequest).toEqual({
            from: '2026-04-01',
            to: '2026-05-31',
            weekday: 'SUNDAY',
            startTime: '10:00',
            durationMinutes: 90,
            type: 'Gottesdienst',
            name: null,
            location: null,
        })
    })

    it('nennt angelegte und übersprungene Veranstaltungen', async () => {
        server.use(
            http.post(`${baseUrl}/events/series`, () => {
                const created = sundaysBetween('2026-04-01', '2026-05-31').slice(1).map((date, index) => event(`s${index}`, `${date}T10:00:00`))
                return HttpResponse.json({ created, skipped: [event('x', '2026-04-05T10:00:00')] })
            })
        )
        render(<Veranstaltungsliste today={today} initialEvents={[event('x', '2026-04-05T10:00:00')]} />)

        await submitSundays('2026-04-01', '2026-05-31')

        expect((await screen.findByRole('status')).textContent).toBe('8 angelegt, 1 übersprungen')
    })

    it('zeigt bei ZEITRAUM_ZU_LANG eine verständliche Meldung und lässt das Formular offen', async () => {
        server.use(http.post(`${baseUrl}/events/series`, () => problem(400, 'ZEITRAUM_ZU_LANG')))
        render(<Veranstaltungsliste today={today} initialEvents={[]} />)

        await submitSundays('2026-01-01', '2028-01-01')

        expect((await screen.findByRole('alert')).textContent).toBe('Der Zeitraum darf höchstens ein Jahr lang sein.')
        expect(screen.getByRole('form', { name: 'Sonntage anlegen' })).toBeDefined()
    })

    it('löscht eine Veranstaltung erst nach Rückfrage', async () => {
        let deletedId: string | undefined
        server.use(
            http.delete(`${baseUrl}/events/e1`, () => {
                deletedId = 'e1'
                return HttpResponse.json({ isDeleted: true })
            })
        )
        render(<Veranstaltungsliste today={today} initialEvents={[event('e1', '2026-04-05T10:00:00', { name: 'Ostern' })]} />)

        fireEvent.click(screen.getByRole('button', { name: 'Veranstaltung Ostern am So., 5. April 2026 löschen' }))
        expect(deletedId).toBeUndefined()
        fireEvent.click(screen.getByRole('button', { name: 'Löschen' }))

        await waitFor(() => expect(screen.queryByText('Ostern')).toBeNull())
        expect(deletedId).toBe('e1')
    })

    it('zeigt in der Rückfrage Titel und Datum und löscht bei Abbrechen nichts', () => {
        render(<Veranstaltungsliste today={today} initialEvents={[event('e1', '2026-04-05T10:00:00', { name: 'Ostern' })]} />)

        fireEvent.click(screen.getByRole('button', { name: 'Veranstaltung Ostern am So., 5. April 2026 löschen' }))
        expect(screen.getByRole('alertdialog', { name: 'Veranstaltung Ostern am So., 5. April 2026 löschen?' })).toBeDefined()
        fireEvent.click(screen.getByRole('button', { name: 'Abbrechen' }))

        expect(screen.getByText('Ostern')).toBeDefined()
    })
})
