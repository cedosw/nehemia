import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { baseUrl, event, problem } from '@/test/apiFixtures'
import { server } from '@/test/server'
import { address, click, fillIn, loadedPeriods, openCalendar, stubApi, title, useWindowWidth, waitForTitle } from './calendarTestHelpers'

vi.mock('next/navigation', () => import('@/test/fakeNavigation'))
vi.mock('@/auth', () => ({ auth: async () => ({ accessToken: 'token' }) }))
vi.mock('next/headers', () => ({ headers: async () => new Headers() }))

vi.stubEnv('API_URL', 'http://api.test')

const concert = { id: 't-konzert', name: 'Konzert', color: 'TON' }
const worshipService = event('e1', '2027-01-17T10:00:00', { name: 'Familiengottesdienst', location: 'Gemeindesaal', description: 'Mit Kinderchor' })
const concertEvening = event('e2', '2027-01-23T19:00:00', { name: 'Lobpreisabend', type: concert, endTime: '2027-01-23T20:30:00' })

const eventButton = /^Familiengottesdienst, Sonntag, 17\. Januar 2027/

const popover = () => screen.getByRole('dialog')

beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2027-01-10T12:00:00Z'))
    window.localStorage.clear()
    useWindowWidth('wide')
    stubApi({ events: [worshipService, concertEvening] })
})

afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
})

describe('Adresse und Zeitraum', () => {
    it('zeigt ohne Angaben im breiten Fenster den Monat von heute und lädt das sichtbare Raster', async () => {
        await openCalendar()

        expect(title()).toBe('Januar 2027')
        expect(screen.getByRole('button', { name: 'Monat' }).getAttribute('aria-pressed')).toBe('true')
        expect(loadedPeriods).toEqual(['2026-12-28 2027-01-31'])
    })

    it('zeigt ohne Angaben im schmalen Fenster die Liste', async () => {
        useWindowWidth('narrow')

        await openCalendar()

        expect(screen.getByRole('button', { name: 'Liste' }).getAttribute('aria-pressed')).toBe('true')
        expect(screen.getByRole('button', { name: eventButton })).toBeTruthy()
    })

    it.each([
        ['tag', 'Sonntag, 17. Januar 2027', '2027-01-17 2027-01-17'],
        ['woche', '11. bis 17. Januar 2027', '2027-01-11 2027-01-17'],
        ['monat', 'Januar 2027', '2026-12-28 2027-01-31'],
        ['liste', 'Januar 2027', '2027-01-01 2027-01-31'],
    ])('liest Ansicht %s und Datum aus der Adresse und lädt nur diesen Zeitraum', async (view, expectedTitle, period) => {
        await openCalendar(`/veranstaltungen?ansicht=${view}&datum=2027-01-17`)

        expect(title()).toBe(expectedTitle)
        expect(loadedPeriods).toEqual([period])
    })

    it('nennt bei einer Woche über den Jahreswechsel beide Jahre', async () => {
        await openCalendar('/veranstaltungen?ansicht=woche&datum=2027-01-01')

        expect(title()).toBe('28. Dezember 2026 bis 3. Januar 2027')
    })

    it('legt Ansicht, Blättern und Heute in der Adresse ab', async () => {
        await openCalendar()

        click('Woche')
        await waitForTitle('4. bis 10. Januar 2027')
        expect(address()).toBe('/veranstaltungen?ansicht=woche')

        click('Weiter blättern')
        await waitForTitle('11. bis 17. Januar 2027')
        expect(address()).toBe('/veranstaltungen?ansicht=woche&datum=2027-01-17')

        click('Heute')
        await waitForTitle('4. bis 10. Januar 2027')
        expect(address()).toBe('/veranstaltungen?ansicht=woche')
    })

    it('öffnet über einen Tageskopf den Tag', async () => {
        await openCalendar('/veranstaltungen?ansicht=woche&datum=2027-01-17')

        click('Sonntag, 17. Januar 2027 öffnen')

        await waitForTitle('Sonntag, 17. Januar 2027')
        expect(address()).toBe('/veranstaltungen?ansicht=tag&datum=2027-01-17')
    })

    it('legt die geöffnete Veranstaltung in der Adresse ab und nimmt sie beim Schließen heraus', async () => {
        await openCalendar()

        click(eventButton)
        await waitFor(() => expect(popover()).toBeTruthy())
        expect(address()).toBe('/veranstaltungen?datum=2027-01-10&veranstaltung=e1')

        click('Schließen')
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
        await waitFor(() => expect(address()).toBe('/veranstaltungen'))
    })

    it('schließt das Popover mit „Zurück“ und bleibt in der Ansicht', async () => {
        await openCalendar('/veranstaltungen?ansicht=woche&datum=2027-01-17')
        click(eventButton)
        await screen.findByRole('dialog')

        window.history.back()

        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
        expect(address()).toBe('/veranstaltungen?ansicht=woche&datum=2027-01-17')
    })

    it('geht beim Schließen per Knopf im Verlauf zurück, statt einen Eintrag zu setzen', async () => {
        await openCalendar()
        click(eventButton)
        await screen.findByRole('dialog')

        click('Schließen')

        await waitFor(() => expect(address()).toBe('/veranstaltungen'))
        window.history.forward()

        expect(await screen.findByRole('dialog')).toBeTruthy()
    })

    it('öffnet nach dem Schließen sofort eine andere Veranstaltung', async () => {
        await openCalendar()
        click(eventButton)
        await screen.findByRole('dialog')

        click('Schließen')
        click(/^Lobpreisabend/)

        expect(await screen.findByRole('heading', { name: 'Lobpreisabend' })).toBeTruthy()
        expect(address()).toBe('/veranstaltungen?datum=2027-01-10&veranstaltung=e2')
    })

    it('schließt nach „Bearbeiten“ aus einem geteilten Link mit „Zurück“ nur das Formular', async () => {
        await openCalendar('/veranstaltungen?datum=2027-01-17&veranstaltung=e2')
        await screen.findByRole('dialog')

        click('Bearbeiten')
        await screen.findByRole('form', { name: 'Veranstaltung bearbeiten' })
        window.history.back()

        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
        expect(address()).toBe('/veranstaltungen?datum=2027-01-17')
    })

    it('öffnet das Popover zu der Veranstaltung aus der Adresse', async () => {
        await openCalendar('/veranstaltungen?datum=2027-01-17&veranstaltung=e2')

        expect(within(await screen.findByRole('dialog')).getByRole('heading', { name: 'Lobpreisabend' })).toBeTruthy()
    })
})

describe('Filter der Arten', () => {
    it('bietet nicht archivierte Arten und archivierte mit Veranstaltungen im Zeitraum an', async () => {
        stubApi({ events: [event('e3', '2027-01-09T10:00:00', { type: { id: 't-alt', name: 'Freizeit', color: 'SALBEI' } })] })

        await openCalendar()

        const names = within(screen.getByRole('region', { name: 'Arten' })).getAllByRole('checkbox').map((box) => box.closest('label')!.textContent)
        expect(names).toEqual(['Gottesdienst', 'Konzert', 'Freizeit'])
    })

    it('blendet eine Art aus und merkt sich das über das Neuladen', async () => {
        const first = await openCalendar()

        fireEvent.click(screen.getByRole('checkbox', { name: 'Konzert' }))
        expect(screen.queryByRole('button', { name: /^Lobpreisabend/ })).toBeNull()
        expect(screen.getByRole('button', { name: eventButton })).toBeTruthy()

        first.unmount()
        await openCalendar()

        expect(screen.getByRole('checkbox', { name: 'Konzert' }).getAttribute('aria-checked')).toBe('false')
        expect(screen.queryByRole('button', { name: /^Lobpreisabend/ })).toBeNull()
    })

    it('zeigt den Link zu den Veranstaltungsarten nur Admins', async () => {
        const planner = await openCalendar()
        expect(screen.queryByRole('link', { name: 'Veranstaltungsarten verwalten' })).toBeNull()
        planner.unmount()

        stubApi({ mayManageUsers: true })
        await openCalendar()

        expect(screen.getByRole('link', { name: 'Veranstaltungsarten verwalten' }).getAttribute('href')).toBe('/veranstaltungsarten')
    })
})

describe('Ansehen', () => {
    it('zeigt alle Angaben', async () => {
        await openCalendar()

        click(eventButton)

        const shown = within(await screen.findByRole('dialog'))
        expect(shown.getByRole('heading', { name: 'Familiengottesdienst' })).toBeTruthy()
        expect(shown.getByText('Sonntag, 17. Januar 2027, 10:00 bis 11:30 Uhr')).toBeTruthy()
        expect(shown.getByText('Gemeindesaal')).toBeTruthy()
        expect(shown.getByText('Gottesdienst')).toBeTruthy()
        expect(shown.getByText('Mit Kinderchor')).toBeTruthy()
    })

    it('schließt mit Escape und gibt den Fokus an die Veranstaltung zurück', async () => {
        await openCalendar()
        const trigger = screen.getByRole('button', { name: eventButton })
        trigger.focus()

        fireEvent.click(trigger)
        const shown = await screen.findByRole('dialog')
        await waitFor(() => expect(shown.contains(document.activeElement)).toBe(true))
        fireEvent.keyDown(document.activeElement!, { key: 'Escape' })

        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
        await waitFor(() => expect(document.activeElement).toBe(trigger))
    })

    it('löscht erst nach der Rückfrage im Popover', async () => {
        const deleted: string[] = []
        server.use(
            http.delete(`${baseUrl}/events/e1`, () => {
                deleted.push('e1')
                return HttpResponse.json({ isDeleted: true })
            })
        )
        await openCalendar()
        click(eventButton)
        await screen.findByRole('dialog')

        click('Löschen')
        expect(within(popover()).getByText('Veranstaltung Familiengottesdienst löschen?')).toBeTruthy()
        expect(deleted).toEqual([])

        stubApi({ events: [concertEvening] })
        click('Löschen')

        expect((await screen.findByRole('status')).textContent).toContain('Veranstaltung gelöscht')
        expect(screen.queryByRole('dialog')).toBeNull()
        expect(deleted).toEqual(['e1'])
        await waitFor(() => expect(screen.queryByRole('button', { name: eventButton })).toBeNull())
        await waitFor(() => expect(address()).toBe('/veranstaltungen'))
    })

    it('zeigt bei „+n weitere“ die Veranstaltungen des Tages', async () => {
        const many = Array.from({ length: 6 }, (_, index) => event(`m${index}`, `2027-01-17T1${index}:00:00`, { name: `Treffen ${index}`, endTime: `2027-01-17T1${index}:30:00` }))
        stubApi({ events: many })
        await openCalendar()

        click(/weitere am So\., 17\. Januar anzeigen/)

        const shown = within(await screen.findByRole('dialog'))
        expect(shown.getAllByRole('button', { name: /^Treffen/ })).toHaveLength(6)
        fireEvent.click(shown.getByRole('button', { name: /^Treffen 5/ }))
        expect(await screen.findByRole('heading', { name: 'Treffen 5' })).toBeTruthy()
    })
})

describe('Anlegen und Bearbeiten', () => {
    const inputValue = (label: string) => screen.getByLabelText<HTMLInputElement>(label).value

    it('übernimmt beim Klick in eine leere Zeit diese Zeit, 90 Minuten Dauer und die Standard-Art', async () => {
        let createRequest: unknown
        server.use(
            http.post(`${baseUrl}/events`, async ({ request }) => {
                createRequest = await request.json()
                return HttpResponse.json(event('neu', '2027-01-21T14:30:00'))
            })
        )
        await openCalendar('/veranstaltungen?ansicht=woche&datum=2027-01-21')

        click('Veranstaltung am Do., 21. Januar um 14:30 anlegen')

        await screen.findByRole('form', { name: 'Neue Veranstaltung' })
        expect([inputValue('Beginn Datum'), inputValue('Beginn Uhrzeit'), inputValue('Ende Datum'), inputValue('Ende Uhrzeit')]).toEqual(['2027-01-21', '14:30', '2027-01-21', '16:00'])
        expect(screen.getByRole('combobox', { name: 'Art' }).textContent).toContain('Gottesdienst')
        expect(screen.getByRole('button', { name: /^\(Ohne Titel\), Donnerstag, 21\. Januar 2027, 14:30/ })).toBeTruthy()

        fillIn('Titel', 'Bibelstunde')
        expect(screen.getByRole('button', { name: /^Bibelstunde, Donnerstag/ })).toBeTruthy()
        click('Veranstaltung speichern')

        expect((await screen.findByRole('status')).textContent).toContain('Veranstaltung gespeichert')
        expect(createRequest).toEqual({
            name: 'Bibelstunde',
            typeId: 't-gottesdienst',
            startTime: '2027-01-21T14:30:00',
            endTime: '2027-01-21T16:00:00',
            location: null,
            description: null,
        })
        await waitFor(() => expect(loadedPeriods).toHaveLength(2))
    })

    it('zeigt den Entwurf auch an einem vollen Tag', async () => {
        const many = Array.from({ length: 6 }, (_, index) => event(`m${index}`, `2027-01-21T0${index}:00:00`, { name: `Treffen ${index}`, endTime: `2027-01-21T0${index}:30:00` }))
        stubApi({ events: many })
        await openCalendar()

        click('Veranstaltung am Do., 21. Januar anlegen')

        expect(await screen.findByRole('button', { name: /^\(Ohne Titel\), Donnerstag, 21\. Januar/ })).toBeTruthy()
    })

    it('nimmt im Monat 10:00 Uhr an', async () => {
        await openCalendar()

        click('Veranstaltung am Do., 21. Januar anlegen')

        await screen.findByRole('form', { name: 'Neue Veranstaltung' })
        expect([inputValue('Beginn Uhrzeit'), inputValue('Ende Uhrzeit')]).toEqual(['10:00', '11:30'])
    })

    it('verschiebt mit dem Beginn das Ende, die Dauer bleibt', async () => {
        await openCalendar()
        click('Veranstaltung anlegen')
        await screen.findByRole('form', { name: 'Neue Veranstaltung' })

        fillIn('Beginn Uhrzeit', '23:00')
        expect([inputValue('Ende Datum'), inputValue('Ende Uhrzeit')]).toEqual(['2027-01-11', '00:30'])

        fillIn('Beginn Datum', '2027-02-01')
        expect([inputValue('Ende Datum'), inputValue('Ende Uhrzeit')]).toEqual(['2027-02-02', '00:30'])
    })

    it('weist ein Ende vor dem Beginn am Formular ab', async () => {
        await openCalendar()
        click('Veranstaltung anlegen')
        await screen.findByRole('form', { name: 'Neue Veranstaltung' })

        fillIn('Ende Uhrzeit', '09:00')
        click('Veranstaltung speichern')

        expect(screen.getByRole('alert').textContent).toBe('Das Ende muss nach dem Beginn liegen.')
    })

    it('zeigt Fehler der API am Formular', async () => {
        server.use(http.post(`${baseUrl}/events`, () => problem(422, 'VERANSTALTUNGSART_ARCHIVIERT')))
        await openCalendar()
        click('Veranstaltung anlegen')
        await screen.findByRole('form', { name: 'Neue Veranstaltung' })

        click('Veranstaltung speichern')

        expect((await screen.findByRole('alert')).textContent).toBe('Diese Veranstaltungsart ist archiviert. Wähle eine andere.')
    })

    it('behält beim Bearbeiten den Ablauf', async () => {
        let updateRequest: unknown
        stubApi({ events: [{ ...worshipService, sequence: { items: ['Predigt'] } }] })
        server.use(
            http.put(`${baseUrl}/events/e1`, async ({ request }) => {
                updateRequest = await request.json()
                return HttpResponse.json(worshipService)
            })
        )
        await openCalendar()
        click(eventButton)
        await screen.findByRole('dialog')

        click('Bearbeiten')
        await screen.findByRole('form', { name: 'Veranstaltung bearbeiten' })
        fillIn('Ort', 'Foyer')
        click('Veranstaltung speichern')

        expect((await screen.findByRole('status')).textContent).toContain('Veranstaltung gespeichert')
        expect(updateRequest).toEqual({
            name: 'Familiengottesdienst',
            typeId: 't-gottesdienst',
            startTime: '2027-01-17T10:00:00',
            endTime: '2027-01-17T11:30:00',
            location: 'Foyer',
            description: 'Mit Kinderchor',
            sequence: { items: ['Predigt'] },
        })
    })

    it('lässt beim späten Speichern die inzwischen gewählte Ansicht stehen', async () => {
        let answer = () => {}
        server.use(
            http.put(`${baseUrl}/events/e1`, async () => {
                await new Promise<void>((resolve) => (answer = resolve))
                return HttpResponse.json(worshipService)
            })
        )
        await openCalendar()
        click(eventButton)
        await screen.findByRole('dialog')
        click('Bearbeiten')
        await screen.findByRole('form', { name: 'Veranstaltung bearbeiten' })

        click('Veranstaltung speichern')
        click('Schließen')
        await waitFor(() => expect(address()).toBe('/veranstaltungen'))
        click('Weiter blättern')
        await waitForTitle('Februar 2027')
        answer()

        expect((await screen.findByRole('status')).textContent).toContain('Veranstaltung gespeichert')
        expect(title()).toBe('Februar 2027')
        expect(address()).toBe('/veranstaltungen?datum=2027-02-10')
    })

    it('legt Sonntage mit Art an und meldet das Ergebnis', async () => {
        let seriesRequest: unknown
        server.use(
            http.post(`${baseUrl}/events/series`, async ({ request }) => {
                seriesRequest = await request.json()
                return HttpResponse.json({ created: [worshipService, concertEvening], skipped: [worshipService] })
            })
        )
        await openCalendar()

        click('Sonntage anlegen')
        await screen.findByRole('form', { name: 'Sonntage anlegen' })
        fillIn('Von', '2027-02-01')
        fillIn('Bis', '2027-02-28')
        fireEvent.submit(screen.getByRole('form', { name: 'Sonntage anlegen' }))

        expect((await screen.findByRole('status')).textContent).toContain('2 angelegt, 1 übersprungen')
        expect(seriesRequest).toMatchObject({ from: '2027-02-01', to: '2027-02-28', startTime: '10:00', durationMinutes: 90, typeId: 't-gottesdienst', weekday: 'SUNDAY' })
    })
})

describe('Schmales Fenster', () => {
    beforeEach(() => useWindowWidth('narrow'))

    it('bietet Liste, Tag und Monat an, eine Woche wird zum Tag', async () => {
        await openCalendar('/veranstaltungen?ansicht=woche&datum=2027-01-17')

        const views = within(screen.getByRole('group', { name: 'Ansicht' })).getAllByRole('button')
        expect(views.map((view) => view.textContent)).toEqual(['Liste', 'Tag', 'Monat'])
        expect(title()).toBe('Sonntag, 17. Januar 2027')
        expect(screen.queryByRole('region', { name: 'Arten' })).toBeNull()
    })

    it('filtert in einem Dialog, auch mit dem Link für Admins', async () => {
        stubApi({ events: [concertEvening], mayManageUsers: true })
        await openCalendar()

        click('Filter')
        const filter = within(await screen.findByRole('dialog'))
        expect(filter.getByRole('link', { name: 'Veranstaltungsarten verwalten' })).toBeTruthy()
        fireEvent.click(filter.getByRole('checkbox', { name: 'Konzert' }))

        expect(screen.getByText('Keine Veranstaltungen in diesem Monat.')).toBeTruthy()
    })

    it('schließt das Blatt mit „Zurück“', async () => {
        await openCalendar()
        click('Veranstaltung anlegen')
        await screen.findByRole('dialog')

        window.history.back()

        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
        expect(title()).toBe('Januar 2027')
    })

    it('nennt in der Liste bei Tagen außerhalb des Monats den Monat', async () => {
        stubApi({ events: [event('f', '2027-01-29T16:00:00', { name: 'Freizeit', endTime: '2027-02-02T12:00:00' })] })

        await openCalendar('/veranstaltungen?ansicht=liste&datum=2027-02-10')

        expect(screen.getByRole('button', { name: 'Freitag, 29. Januar 2027 öffnen' }).textContent).toBe('29. Jan.Fr.')
    })

    it('öffnet über den schwebenden Knopf das Formular als Blatt', async () => {
        await openCalendar()

        click('Veranstaltung anlegen')

        expect(within(await screen.findByRole('dialog')).getByRole('form', { name: 'Neue Veranstaltung' })).toBeTruthy()
        expect(screen.getByRole('button', { name: 'Sonntage anlegen', hidden: true })).toBeTruthy()
    })

    it('wählt im Monat einen Tag aus und legt ihn in der Adresse ab', async () => {
        await openCalendar('/veranstaltungen?ansicht=monat')

        click('Sonntag, 17. Januar 2027, 1 Veranstaltung')

        await waitFor(() => expect(address()).toBe('/veranstaltungen?ansicht=monat&datum=2027-01-17'))
        await waitFor(() => expect(screen.getByRole('heading', { level: 2, name: 'Sonntag, 17. Januar 2027' })).toBeTruthy())
    })
})
