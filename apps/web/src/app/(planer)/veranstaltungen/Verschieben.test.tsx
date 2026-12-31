import { fireEvent, screen, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { baseUrl, problem } from '@/test/apiFixtures'
import { server } from '@/test/server'
import { click, openCalendar, useWindowWidth, waitForTitle } from './kalenderTestHelfer'
import { service, serviceButton, serviceName, untilClicksArriveAgain, setUpDragScenario } from './zieheTestAufbau'
import { PIXELS_PER_HOUR, centerOfDay, drag, startDrag } from './zieheTestHelfer'

vi.mock('next/navigation', () => import('@/test/fakeNavigation'))
vi.mock('@/auth', () => ({ auth: async () => ({ accessToken: 'token' }) }))
vi.mock('next/headers', () => ({ headers: async () => new Headers() }))

vi.stubEnv('API_URL', 'http://api.test')

const backend = setUpDragScenario()

const dragToTuesday = (pointerType?: string) => drag(serviceButton(), centerOfDay('2027-01-17'), centerOfDay('2027-01-19'), pointerType)

describe('Verschieben im Monat', () => {
    it('speichert sofort, ändert nur das Datum und nennt Zeitpunkt und Eingeteilte', async () => {
        await openCalendar()

        dragToTuesday()

        expect(serviceName()).toContain('Dienstag, 19. Januar 2027, 10:00 bis 11:30 Uhr')
        expect(await screen.findByText('Verschoben auf Di., 19. Januar, 10:00 Uhr · 4 Mitarbeiter eingeteilt')).toBeTruthy()
        expect(backend.savedBodies).toEqual([
            {
                name: 'Familiengottesdienst',
                typeId: 't-gottesdienst',
                startTime: '2027-01-19T10:00:00',
                endTime: '2027-01-19T11:30:00',
                location: 'Gemeindesaal',
                description: null,
                sequence: null,
            },
        ])
        expect(screen.queryByRole('dialog')).toBeNull()
    })

    it('nennt ohne Eingeteilte nur den Zeitpunkt', async () => {
        backend.stored = { ...service, assignedPersonCount: 0 }
        await openCalendar()

        dragToTuesday()

        expect(await screen.findByText('Verschoben auf Di., 19. Januar, 10:00 Uhr')).toBeTruthy()
    })

    it('stellt mit „Rückgängig“ Beginn und Ende wieder her', async () => {
        await openCalendar()
        dragToTuesday()
        await screen.findByText(/^Verschoben auf/)
        await untilClicksArriveAgain()

        click('Rückgängig')

        expect(await screen.findByText('Verschieben rückgängig gemacht')).toBeTruthy()
        await waitFor(() => expect(serviceName()).toContain('Sonntag, 17. Januar 2027, 10:00 bis 11:30 Uhr'))
        expect(backend.savedBodies.at(-1)).toMatchObject({ startTime: '2027-01-17T10:00:00', endTime: '2027-01-17T11:30:00' })
        expect(screen.queryByRole('button', { name: 'Rückgängig' })).toBeNull()
    })

    it('setzt die Veranstaltung bei einem Fehler zurück und meldet ihn', async () => {
        server.use(http.put(`${baseUrl}/events/e1`, () => problem(500, 'INTERNER_FEHLER')))
        await openCalendar()

        dragToTuesday()

        expect(await screen.findByRole('alert')).toBeTruthy()
        expect(serviceName()).toContain('Sonntag, 17. Januar 2027')
        expect(screen.queryByRole('button', { name: 'Rückgängig' })).toBeNull()
    })

    it('springt nach zwei gescheiterten Zügen auf den gespeicherten Stand zurück', async () => {
        server.use(http.put(`${baseUrl}/events/e1`, () => problem(500, 'INTERNER_FEHLER')))
        await openCalendar()

        dragToTuesday()
        drag(serviceButton(), centerOfDay('2027-01-19'), centerOfDay('2027-01-21'))
        expect(serviceName()).toContain('21. Januar 2027')

        await waitFor(() => expect(serviceName()).toContain('Sonntag, 17. Januar 2027'))
        expect(screen.getByRole('alert')).toBeTruthy()
    })

    it('macht auch rückgängig, wenn während des Speicherns weitergeblättert wurde', async () => {
        let answer = () => {}
        const answered = new Promise<void>((resolve) => (answer = resolve))
        server.use(
            http.put(`${baseUrl}/events/e1`, async ({ request }) => {
                backend.savedBodies.push(await request.json())
                await answered
                return HttpResponse.json(backend.stored)
            })
        )
        await openCalendar()
        dragToTuesday()
        await untilClicksArriveAgain()

        server.use(http.get(`${baseUrl}/events`, () => HttpResponse.json([])))
        click('Weiter blättern')
        await waitForTitle('Februar 2027')
        answer()
        await screen.findByText(/^Verschoben auf/)
        click('Rückgängig')

        await screen.findByText('Verschieben rückgängig gemacht')
        expect(backend.savedBodies.at(-1)).toMatchObject({ startTime: '2027-01-17T10:00:00' })
    })

    it('zieht einen mehrtägigen Balken von der gegriffenen Stelle aus', async () => {
        backend.stored = { ...service, startTime: '2027-01-18T18:00:00', endTime: '2027-01-20T12:00:00' }
        await openCalendar()
        const onSecondDay = { x: centerOfDay('2027-01-19').x, y: 10 }

        drag(serviceButton(), onSecondDay, centerOfDay('2027-01-21'))

        expect(await screen.findByText(/^Verschoben auf Mi\., 20\. Januar, 18:00 Uhr/)).toBeTruthy()
        expect(backend.savedBodies).toMatchObject([{ startTime: '2027-01-20T18:00:00', endTime: '2027-01-22T12:00:00' }])
    })

    it('zeigt während des Ziehens eine Vorschau an der neuen Stelle', async () => {
        await openCalendar()

        startDrag(serviceButton(), centerOfDay('2027-01-17'), centerOfDay('2027-01-19'))

        const preview = document.querySelector('[data-slot="calendar-move-preview"] button')
        expect(preview?.getAttribute('aria-label')).toContain('19. Januar 2027')
        fireEvent.keyDown(document, { code: 'Escape' })
        expect(document.querySelector('[data-slot="calendar-move-preview"]')).toBeNull()
        expect(backend.savedBodies).toEqual([])
    })

    it('zieht nicht per Touch, ein Tipp öffnet weiter das Popover', async () => {
        await openCalendar()

        dragToTuesday('touch')
        expect(backend.savedBodies).toEqual([])
        expect(serviceName()).toContain('17. Januar 2027')

        click(/^Familiengottesdienst/)
        expect(await screen.findByRole('dialog')).toBeTruthy()
    })
})

describe('Verschieben im Zeitraster', () => {
    const grip = { x: 50, y: 500 }
    const twoDaysLaterAndNinetyFiveMinutes = { x: 250, y: grip.y + (95 / 60) * PIXELS_PER_HOUR }

    it('ändert Tag und Uhrzeit in 15-Minuten-Schritten bei gleicher Dauer', async () => {
        backend.stored = { ...service, startTime: '2027-01-11T10:00:00', endTime: '2027-01-11T11:30:00' }
        await openCalendar('/veranstaltungen?ansicht=woche&datum=2027-01-11')

        drag(serviceButton(), grip, twoDaysLaterAndNinetyFiveMinutes)

        expect(await screen.findByText(/^Verschoben auf Mi\., 13\. Januar, 11:30 Uhr/)).toBeTruthy()
        expect(backend.savedBodies).toMatchObject([{ startTime: '2027-01-13T11:30:00', endTime: '2027-01-13T13:00:00' }])
    })

    it('rechnet ab der gegriffenen Stelle im Block, der Block springt nicht zum Zeiger', async () => {
        await openCalendar('/veranstaltungen?ansicht=tag&datum=2027-01-17')
        const nearTheEndOfTheBlock = { x: 50, y: 11.25 * PIXELS_PER_HOUR }

        drag(serviceButton(), nearTheEndOfTheBlock, { x: 50, y: nearTheEndOfTheBlock.y + PIXELS_PER_HOUR })

        expect(await screen.findByText(/^Verschoben auf So\., 17\. Januar, 11:00 Uhr/)).toBeTruthy()
        expect(backend.savedBodies).toMatchObject([{ startTime: '2027-01-17T11:00:00', endTime: '2027-01-17T12:30:00' }])
    })

    it('zieht in der Zeile „mehrtägig“ nicht', async () => {
        backend.stored = { ...service, startTime: '2027-01-18T18:00:00', endTime: '2027-01-20T12:00:00' }
        await openCalendar('/veranstaltungen?ansicht=woche&datum=2027-01-18')

        drag(serviceButton(), { x: 50, y: 10 }, { x: 350, y: 500 })

        expect(serviceName()).toContain('Montag, 18. Januar 2027, 18:00')
        expect(backend.savedBodies).toEqual([])
    })

    it('legt außerhalb des sichtbaren Rasters nichts ab', async () => {
        await openCalendar('/veranstaltungen?ansicht=tag&datum=2027-01-17')

        drag(serviceButton(), grip, { x: 50, y: 24 * PIXELS_PER_HOUR + 10 })

        expect(backend.savedBodies).toEqual([])
        expect(serviceName()).toContain('10:00 bis 11:30 Uhr')
    })

    it('zieht im schmalen Fenster nicht', async () => {
        useWindowWidth('schmal')
        await openCalendar('/veranstaltungen?ansicht=tag&datum=2027-01-17')

        drag(serviceButton(), grip, { x: 50, y: 700 })

        expect(document.querySelector('[data-slot="calendar-move-preview"]')).toBeNull()
        expect(backend.savedBodies).toEqual([])
        expect(serviceName()).toContain('10:00 bis 11:30 Uhr')
    })
})
