import { fireEvent, screen, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { baseUrl, event, problem } from '@/test/apiFixtures'
import { server } from '@/test/server'
import { click, openCalendar, stubApi, useWindowWidth } from './kalenderTestHelfer'
import { PIXELS_PER_HOUR, drag, startDrag, stubLayout } from './zieheTestHelfer'

vi.mock('next/navigation', () => import('@/test/fakeNavigation'))
vi.mock('@/auth', () => ({ auth: async () => ({ accessToken: 'token' }) }))
vi.mock('next/headers', () => ({ headers: async () => new Headers() }))

vi.stubEnv('API_URL', 'http://api.test')

const service = event('e1', '2027-01-17T10:00:00', { name: 'Familiengottesdienst', location: 'Gemeindesaal', assignedPersonCount: 4 })
const dayUrl = '/veranstaltungen?ansicht=tag&datum=2027-01-17'
const serviceButton = () => screen.getByRole('button', { name: /^Familiengottesdienst/ })
const serviceName = () => serviceButton().getAttribute('aria-label')
const handles = () => [...document.querySelectorAll('[data-slot="calendar-resize-handle"]')]
const handle = (edge: 'start' | 'end') => document.querySelector(`[data-slot="calendar-resize-handle"][data-edge="${edge}"]`)!

const grip = { x: 50, y: 500 }
const by = (minutes: number) => ({ x: grip.x, y: grip.y + (minutes / 60) * PIXELS_PER_HOUR })
const dragEdge = (edge: 'start' | 'end', minutes: number, pointerType?: string) => drag(handle(edge), grip, by(minutes), pointerType)

let stored: typeof service
let savedBodies: unknown[]

beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2027-01-10T12:00:00Z'))
    window.localStorage.clear()
    useWindowWidth('breit')
    stubLayout()
    stored = service
    savedBodies = []
    stubApi()
    server.use(
        http.get(`${baseUrl}/events`, () => HttpResponse.json([stored])),
        http.put(`${baseUrl}/events/e1`, async ({ request }) => {
            const body = (await request.json()) as { startTime: string; endTime: string }
            savedBodies.push(body)
            stored = { ...stored, startTime: body.startTime, endTime: body.endTime }
            return HttpResponse.json(stored)
        })
    )
})

afterEach(async () => {
    await untilClicksArriveAgain()
    vi.useRealTimers()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
})

// dnd-kit schluckt Klicks noch 50 ms nach dem Ziehen.
const untilClicksArriveAgain = () => new Promise((resolve) => setTimeout(resolve, 60))

describe('Dauer ziehen', () => {
    it('ändert an der Unterkante das Ende, speichert sofort und nennt Zeit und Eingeteilte', async () => {
        await openCalendar(dayUrl)

        dragEdge('end', 32)

        expect(serviceName()).toContain('10:00 bis 12:00 Uhr')
        expect(await screen.findByText('Geändert auf 10:00 bis 12:00 Uhr · 4 Mitarbeiter eingeteilt')).toBeTruthy()
        expect(savedBodies).toMatchObject([{ startTime: '2027-01-17T10:00:00', endTime: '2027-01-17T12:00:00' }])
        expect(screen.queryByRole('dialog')).toBeNull()
    })

    it('ändert an der Oberkante den Beginn', async () => {
        await openCalendar(dayUrl)

        dragEdge('start', -45)

        expect(await screen.findByText(/^Geändert auf 09:15 bis 11:30 Uhr/)).toBeTruthy()
        expect(savedBodies).toMatchObject([{ startTime: '2027-01-17T09:15:00', endTime: '2027-01-17T11:30:00' }])
    })

    it('zeigt während des Ziehens die neue Zeit, auch in einem niedrigen Block', async () => {
        await openCalendar(dayUrl)

        startDrag(handle('end'), grip, by(-60))

        expect(document.querySelector('[data-slot="calendar-move-preview"] button')?.textContent).toContain('10:00 bis 10:30')
        fireEvent.keyDown(document, { code: 'Escape' })
        expect(document.querySelector('[data-slot="calendar-move-preview"]')).toBeNull()
        expect(savedBodies).toEqual([])
    })

    it('stellt mit „Rückgängig“ Beginn und Ende wieder her', async () => {
        await openCalendar(dayUrl)
        dragEdge('end', 30)
        await screen.findByText(/^Geändert auf/)
        await untilClicksArriveAgain()

        click('Rückgängig')

        expect(await screen.findByText('Änderung rückgängig gemacht')).toBeTruthy()
        await waitFor(() => expect(serviceName()).toContain('10:00 bis 11:30 Uhr'))
        expect(savedBodies.at(-1)).toMatchObject({ startTime: '2027-01-17T10:00:00', endTime: '2027-01-17T11:30:00' })
    })

    it('setzt die Veranstaltung bei einem Fehler zurück und meldet ihn', async () => {
        server.use(http.put(`${baseUrl}/events/e1`, () => problem(500, 'INTERNER_FEHLER')))
        await openCalendar(dayUrl)

        dragEdge('end', 30)

        expect(await screen.findByRole('alert')).toBeTruthy()
        expect(serviceName()).toContain('10:00 bis 11:30 Uhr')
        expect(screen.queryByRole('button', { name: 'Rückgängig' })).toBeNull()
    })

    it('gibt über Mitternacht dem ersten Teil die Oberkante und dem letzten die Unterkante', async () => {
        stored = { ...service, startTime: '2027-01-15T23:00:00', endTime: '2027-01-16T01:00:00' }
        await openCalendar('/veranstaltungen?ansicht=woche&datum=2027-01-15')

        const edgesPerColumn = [...document.querySelectorAll('[data-slot="calendar-day-column"]')].map((column) =>
            [...column.querySelectorAll('[data-slot="calendar-resize-handle"]')].map((element) => element.getAttribute('data-edge'))
        )

        expect(edgesPerColumn.filter((edges) => edges.length > 0)).toEqual([['start'], ['end']])
    })

    it('bietet im schmalen Fenster keine Griffe', async () => {
        useWindowWidth('schmal')
        await openCalendar(dayUrl)

        expect(serviceButton()).toBeTruthy()
        expect(handles()).toEqual([])
    })

    it('blendet die Griffe bei grobem Zeiger aus und zieht per Touch nicht', async () => {
        await openCalendar(dayUrl)

        expect(handles()).toHaveLength(2)
        handles().forEach((element) => expect(element.classList).toContain('pointer-coarse:hidden'))
        dragEdge('end', 60, 'touch')

        expect(document.querySelector('[data-slot="calendar-move-preview"]')).toBeNull()
        expect(savedBodies).toEqual([])
        expect(serviceName()).toContain('10:00 bis 11:30 Uhr')
    })
})
