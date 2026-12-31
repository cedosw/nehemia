import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { server } from '@/test/server'
import { Veranstaltungsliste } from './Veranstaltungsliste'
import { baseUrl, event, eventType, problem } from '@/test/apiFixtures'

const eventTypes = [eventType('t-gottesdienst', 'Gottesdienst', { isDefault: true })]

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

function monthsWithEvents() {
    return screen.getAllByRole('heading', { level: 2 }).map((heading) => {
        const table = screen.getByRole('table', { name: `Veranstaltungen ${heading.textContent}` })
        return [heading.textContent, within(table).getAllByRole('rowheader').map((header) => header.textContent)]
    })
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
                eventTypes={eventTypes}
                mayManageEventTypes={false}
                today={today}
                initialEvents={[
                    event('e2', '2026-04-14T10:00:00', { name: 'Himmelfahrt', location: 'Gemeindehaus', type: { id: 't-feiertag', name: 'Feiertag', color: 'FLIEDER' } }),
                    event('e1', '2026-04-05T10:00:00'),
                    event('e0', '2026-02-01T10:00:00', { name: 'Alt' }),
                ]}
            />
        )

        const table = screen.getByRole('table', { name: 'Veranstaltungen April 2026' })
        expect(within(table).getAllByRole('columnheader').map((header) => header.textContent)).toEqual(['Datum', 'Uhrzeit', 'Veranstaltung', 'Art', 'Ort', 'Löschen'])
        const [first, second] = within(table).getAllByRole('row').slice(1)
        expect(within(first).getByRole('rowheader').textContent).toBe('Gottesdienst')
        const [date, time, type, location] = within(second).getAllByRole('cell')
        expect(date.textContent).toBe('Di., 14. April 2026')
        expect(time.textContent).toBe('10:00 Uhr')
        expect(within(second).getByRole('link', { name: 'Himmelfahrt' }).getAttribute('href')).toBe('/veranstaltungen/e2')
        expect(type.textContent).toBe('Feiertag')
        expect(location.textContent).toBe('Gemeindehaus')

        fireEvent.click(screen.getByRole('button', { name: 'Vergangene anzeigen' }))

        expect(screen.getAllByRole('rowheader').map((header) => header.textContent)).toEqual(['Alt'])
    })

    it('gruppiert kommende Veranstaltungen nach Monat, auch über den Jahreswechsel', () => {
        render(
            <Veranstaltungsliste
                eventTypes={eventTypes}
                mayManageEventTypes={false}
                today="2026-12-01"
                initialEvents={[
                    event('e3', '2027-01-03T10:00:00', { name: 'Neujahr' }),
                    event('e1', '2026-12-06T10:00:00', { name: 'Advent' }),
                    event('e2', '2026-12-24T16:00:00', { name: 'Heiligabend' }),
                    event('e4', '2027-12-05T10:00:00', { name: 'Advent im Folgejahr' }),
                ]}
            />
        )

        expect(monthsWithEvents()).toEqual([
            ['Dezember 2026', ['Advent', 'Heiligabend']],
            ['Januar 2027', ['Neujahr']],
            ['Dezember 2027', ['Advent im Folgejahr']],
        ])
    })

    it('gruppiert vergangene Veranstaltungen ebenso, neueste zuerst', () => {
        render(
            <Veranstaltungsliste
                eventTypes={eventTypes}
                mayManageEventTypes={false}
                today="2027-02-01"
                initialEvents={[
                    event('e1', '2026-12-06T10:00:00', { name: 'Advent' }),
                    event('e3', '2027-01-03T10:00:00', { name: 'Neujahr' }),
                    event('e2', '2026-12-24T16:00:00', { name: 'Heiligabend' }),
                ]}
            />
        )

        fireEvent.click(screen.getByRole('button', { name: 'Vergangene anzeigen' }))

        expect(monthsWithEvents()).toEqual([
            ['Januar 2027', ['Neujahr']],
            ['Dezember 2026', ['Heiligabend', 'Advent']],
        ])
    })

    it('zeigt die Art in ihrer Farbe', () => {
        render(<Veranstaltungsliste eventTypes={eventTypes} mayManageEventTypes={false} today={today} initialEvents={[event('e1', '2026-04-05T10:00:00', { name: 'Ostern' })]} />)

        expect(screen.getByText('Gottesdienst').className).toContain('bg-veranstaltungsart-salbei')
    })

    it('verlinkt nur für Admins auf die Veranstaltungsarten', () => {
        const { unmount } = render(<Veranstaltungsliste eventTypes={eventTypes} mayManageEventTypes={false} today={today} initialEvents={[]} />)
        expect(screen.queryByRole('button', { name: 'Veranstaltungsarten verwalten' })).toBeNull()
        unmount()

        render(<Veranstaltungsliste eventTypes={eventTypes} mayManageEventTypes today={today} initialEvents={[]} />)
        const link = screen.getByRole('button', { name: 'Veranstaltungsarten verwalten' })
        expect(link.getAttribute('href')).toBe('/veranstaltungsarten')
    })

    it('zeigt ohne Veranstaltungen den leeren Zustand', () => {
        render(<Veranstaltungsliste eventTypes={eventTypes} mayManageEventTypes={false} today={today} initialEvents={[]} />)

        expect(screen.getByText('Keine kommenden Veranstaltungen.')).toBeDefined()
        fireEvent.click(screen.getByRole('button', { name: 'Vergangene anzeigen' }))
        expect(screen.getByText('Keine vergangenen Veranstaltungen.')).toBeDefined()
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
        render(<Veranstaltungsliste eventTypes={eventTypes} mayManageEventTypes={false} today={today} initialEvents={[]} />)

        await submitSundays('2026-04-01', '2026-05-31')

        await screen.findByRole('status')
        expect(screen.getAllByRole('rowheader')).toHaveLength(9)
        expect(seriesRequest).toEqual({
            from: '2026-04-01',
            to: '2026-05-31',
            weekday: 'SUNDAY',
            startTime: '10:00',
            durationMinutes: 90,
            typeId: 't-gottesdienst',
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
        render(<Veranstaltungsliste eventTypes={eventTypes} mayManageEventTypes={false} today={today} initialEvents={[event('x', '2026-04-05T10:00:00')]} />)

        await submitSundays('2026-04-01', '2026-05-31')

        expect((await screen.findByRole('status')).textContent).toBe('8 angelegt, 1 übersprungen')
    })

    it('zeigt bei ZEITRAUM_ZU_LANG eine verständliche Meldung und lässt das Formular offen', async () => {
        server.use(http.post(`${baseUrl}/events/series`, () => problem(400, 'ZEITRAUM_ZU_LANG')))
        render(<Veranstaltungsliste eventTypes={eventTypes} mayManageEventTypes={false} today={today} initialEvents={[]} />)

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
        render(<Veranstaltungsliste eventTypes={eventTypes} mayManageEventTypes={false} today={today} initialEvents={[event('e1', '2026-04-05T10:00:00', { name: 'Ostern' })]} />)

        fireEvent.click(screen.getByRole('button', { name: 'Veranstaltung Ostern am So., 5. April 2026 löschen' }))
        expect(deletedId).toBeUndefined()
        fireEvent.click(screen.getByRole('button', { name: 'Löschen' }))

        await waitFor(() => expect(screen.queryByText('Ostern')).toBeNull())
        expect(deletedId).toBe('e1')
    })

    it('zeigt in der Rückfrage Titel und Datum und löscht bei Abbrechen nichts', () => {
        render(<Veranstaltungsliste eventTypes={eventTypes} mayManageEventTypes={false} today={today} initialEvents={[event('e1', '2026-04-05T10:00:00', { name: 'Ostern' })]} />)

        fireEvent.click(screen.getByRole('button', { name: 'Veranstaltung Ostern am So., 5. April 2026 löschen' }))
        expect(screen.getByRole('alertdialog', { name: 'Veranstaltung Ostern am So., 5. April 2026 löschen?' })).toBeDefined()
        fireEvent.click(screen.getByRole('button', { name: 'Abbrechen' }))

        expect(screen.getByText('Ostern')).toBeDefined()
    })
})

describe('Veranstaltungsliste, Tastaturfokus', () => {
    async function deleteFirstEvent(initialEvents: ReturnType<typeof event>[]) {
        server.use(http.delete(`${baseUrl}/events/:id`, () => new HttpResponse(null, { status: 204 })))
        render(<Veranstaltungsliste eventTypes={eventTypes} mayManageEventTypes={false} today={today} initialEvents={initialEvents} />)
        const rowCount = screen.getAllByRole('rowheader').length
        fireEvent.click(screen.getAllByRole('button', { name: /löschen$/ })[0])
        fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Löschen' }))
        await waitFor(() => expect(screen.queryAllByRole('rowheader')).toHaveLength(rowCount - 1))
    }

    it('geht nach dem Löschen auf die Überschrift des Monats', async () => {
        await deleteFirstEvent([event('e1', '2026-04-05T10:00:00'), event('e2', '2026-04-12T10:00:00')])

        await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('heading', { level: 2, name: 'April 2026' })))
    })

    it('geht auf die Seitenüberschrift, wenn mit der letzten Veranstaltung auch der Monat verschwindet', async () => {
        await deleteFirstEvent([event('e1', '2026-04-05T10:00:00')])

        await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1 })))
    })
})
