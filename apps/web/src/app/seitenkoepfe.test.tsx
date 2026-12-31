import { render, screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { baseUrl, event, person, problem } from '@/test/apiFixtures'
import { server } from '@/test/server'
import BearbeiteteAbfragePage from './(planer)/(schmal)/abfragen/[id]/bearbeiten/page'
import NeueAbfragePage from './(planer)/(schmal)/abfragen/neu/page'
import AbfragenPage from './(planer)/(schmal)/abfragen/page'
import BereichePage from './(planer)/(schmal)/bereiche/page'
import MeinZugangPage from './(planer)/(schmal)/mein-zugang/page'
import PersonBearbeitenPage from './(planer)/(schmal)/personen/[id]/page'
import PersonAnlegenPage from './(planer)/(schmal)/personen/neu/page'
import PersonenPage from './(planer)/(schmal)/personen/page'
import VeranstaltungBearbeitenPage from './(planer)/(schmal)/veranstaltungen/[id]/page'
import VeranstaltungsartenPage from './(planer)/(schmal)/veranstaltungsarten/page'
import NeueVeranstaltungPage from './(planer)/(schmal)/veranstaltungen/neu/page'
import VeranstaltungenPage from './(planer)/(schmal)/veranstaltungen/page'
import EinteilungPage from './(planer)/abfragen/[id]/page'
import BeantwortenPage from './l/[token]/abfrage/[id]/page'
import UebersichtPage from './l/[token]/page'

vi.mock('next/navigation', async (importOriginal) => ({ ...(await importOriginal<typeof import('next/navigation')>()), useRouter: () => ({ push: vi.fn() }) }))
vi.mock('@/auth', () => ({ auth: async () => ({ accessToken: 'token' }) }))
vi.mock('next/headers', () => ({ headers: async () => new Headers(), cookies: async () => new Map() }))

vi.stubEnv('API_URL', 'http://api.test')

const availabilityRequest = { id: 'a1', ministryId: 'm1', title: 'Musik Januar', deadline: '2026-12-20T20:00:00', createdAt: '2026-12-01T10:00:00', eventIds: ['e1'] }
const sunday = event('e1', '2026-12-27T10:00:00')

const pageParams = { params: Promise.resolve({ id: 'a1', token: 'geheim' }), searchParams: Promise.resolve({}) }
const personParams = { params: Promise.resolve({ id: 'p1' }), searchParams: Promise.resolve({}) }

function stubAvailabilityRequest(overrides: Record<string, unknown> = {}) {
    const request = { ...availabilityRequest, ...overrides }
    server.use(
        http.get(`${baseUrl}/availability-requests/a1`, () => HttpResponse.json(request)),
        http.get(`${baseUrl}/availability-requests/a1/planning`, () => HttpResponse.json({ request, events: [sunday], persons: [], assignments: [], warnings: [] }))
    )
}

beforeEach(() => {
    stubAvailabilityRequest()
    server.use(
        http.get(`${baseUrl}/availability-requests`, () => HttpResponse.json([])),
        http.get(`${baseUrl}/ministries`, () => HttpResponse.json([])),
        http.get(`${baseUrl}/ministries/m1/roles`, () => HttpResponse.json([])),
        http.get(`${baseUrl}/persons`, () => HttpResponse.json([])),
        http.get(`${baseUrl}/persons/p1`, () => HttpResponse.json(person('p1', 'Anna', 'Muster'))),
        http.get(`${baseUrl}/persons/p1/personal-link`, () => problem(404, 'NICHT_GEFUNDEN')),
        http.get(`${baseUrl}/persons/p1/devices`, () => HttpResponse.json([])),
        http.get(`${baseUrl}/users/current`, () => HttpResponse.json({ mayManageUsers: false })),
        http.get(`${baseUrl}/users/current/second-factors`, () => HttpResponse.json([])),
        http.get(`${baseUrl}/event-types`, () => HttpResponse.json([])),
        http.get(`${baseUrl}/events`, () => HttpResponse.json([sunday])),
        http.get(`${baseUrl}/events/a1`, () => HttpResponse.json(sunday)),
        http.get(`${baseUrl}/me`, () => HttpResponse.json({ firstName: 'Maria', lastName: 'Muster' })),
        http.get(`${baseUrl}/me/availability-requests`, () => HttpResponse.json([])),
        http.get(`${baseUrl}/me/availability-requests/a1`, () =>
            HttpResponse.json({ id: 'a1', title: 'Musik Januar', deadline: '2026-12-20T20:00:00', ministryName: 'Musik', events: [] })
        )
    )
})

type Page = () => ReactNode | Promise<ReactNode>
type Expectation = [route: string, page: Page, title: string, backLink?: [label: string, href: string]]

const overviewLink = (label: string): [string, string] => [label, `/${label.toLowerCase()}`]

const linkToUebersicht: [string, string] = ['nehemia, zurück zur Übersicht', '/l/geheim']

const pages: Expectation[] = [
    ['/abfragen', () => AbfragenPage(), 'Verfügbarkeitsabfragen'],
    ['/abfragen/neu', () => NeueAbfragePage(), 'Neue Verfügbarkeitsabfrage', overviewLink('Abfragen')],
    ['/abfragen/[id]', () => EinteilungPage(pageParams as Parameters<typeof EinteilungPage>[0]), 'Musik Januar', overviewLink('Abfragen')],
    ['/abfragen/[id]/bearbeiten', () => BearbeiteteAbfragePage(pageParams as Parameters<typeof BearbeiteteAbfragePage>[0]), 'Abfrage bearbeiten', overviewLink('Abfragen')],
    ['/bereiche', () => BereichePage(), 'Bereiche und Rollen'],
    ['/mein-zugang', () => MeinZugangPage(pageParams as Parameters<typeof MeinZugangPage>[0]), 'Mein Zugang'],
    ['/personen', () => PersonenPage(), 'Personen'],
    ['/personen/neu', () => PersonAnlegenPage(), 'Person anlegen', overviewLink('Personen')],
    ['/personen/[id]', () => PersonBearbeitenPage(personParams as Parameters<typeof PersonBearbeitenPage>[0]), 'Anna Muster', overviewLink('Personen')],
    ['/veranstaltungen', () => VeranstaltungenPage(), 'Kommende Veranstaltungen'],
    ['/veranstaltungen/neu', () => NeueVeranstaltungPage(), 'Neue Veranstaltung', overviewLink('Veranstaltungen')],
    ['/veranstaltungen/[id]', () => VeranstaltungBearbeitenPage(pageParams as Parameters<typeof VeranstaltungBearbeitenPage>[0]), 'Veranstaltung bearbeiten', overviewLink('Veranstaltungen')],
    ['/l/[token]', () => UebersichtPage(pageParams as Parameters<typeof UebersichtPage>[0]), 'Hallo Maria'],
    ['/l/[token]/abfrage/[id]', () => BeantwortenPage(pageParams as Parameters<typeof BeantwortenPage>[0]), 'Musik Januar', linkToUebersicht],
]

const headings = () => screen.getAllByRole('heading', { level: 1 })
const headingTexts = () => headings().map((heading) => heading.textContent)

type SubpageFailure = [route: string, page: Page, failingPath: string, backLink: [label: string, href: string]]

const linkToAbfragen = overviewLink('Abfragen')

const subpageFailures: SubpageFailure[] = [
    ['/abfragen/neu', () => NeueAbfragePage(), '/ministries', linkToAbfragen],
    ['/abfragen/[id]', () => EinteilungPage(pageParams as Parameters<typeof EinteilungPage>[0]), '/availability-requests/a1/planning', linkToAbfragen],
    ['/abfragen/[id]/bearbeiten', () => BearbeiteteAbfragePage(pageParams as Parameters<typeof BearbeiteteAbfragePage>[0]), '/availability-requests/a1/planning', linkToAbfragen],
    ['/personen/neu', () => PersonAnlegenPage(), '/ministries', overviewLink('Personen')],
    ['/personen/[id]', () => PersonBearbeitenPage(personParams as Parameters<typeof PersonBearbeitenPage>[0]), '/persons/p1', overviewLink('Personen')],
    ['/veranstaltungen/[id]', () => VeranstaltungBearbeitenPage(pageParams as Parameters<typeof VeranstaltungBearbeitenPage>[0]), '/events/a1', overviewLink('Veranstaltungen')],
    ['/l/[token]/abfrage/[id]', () => BeantwortenPage(pageParams as Parameters<typeof BeantwortenPage>[0]), '/me/availability-requests/a1', linkToUebersicht],
]

describe('Seitenköpfe', () => {
    it.each(pages)('%s hat genau eine h1 und den passenden Rücklink', async (_route, page, title, backLink) => {
        render(await page())

        expect(headingTexts()).toEqual([title])
        expect(headings()[0].closest('[data-slot="page-header"]')).not.toBeNull()
        if (backLink) {
            const [name, href] = backLink
            expect(screen.getByRole('link', { name }).getAttribute('href')).toBe(href)
        }
    })

    it('führt von den Veranstaltungsarten zurück zum Kalender', async () => {
        server.use(http.get(`${baseUrl}/users/current`, () => HttpResponse.json({ mayManageUsers: true })))

        render(await VeranstaltungsartenPage())

        expect(headingTexts()).toEqual(['Veranstaltungsarten'])
        expect(screen.getByRole('link', { name: 'Kalender' }).getAttribute('href')).toBe('/veranstaltungen')
    })

    it('zeigt auch bei einer abgeschlossenen Abfrage genau eine h1', async () => {
        stubAvailabilityRequest({ closedAt: '2026-12-21T10:00:00' })

        render(await BearbeiteteAbfragePage(pageParams as Parameters<typeof BearbeiteteAbfragePage>[0]))

        expect(headingTexts()).toEqual(['Musik Januar'])
    })

    it.each([
        ['KEINE_BERECHTIGUNG', 403, 'Keine Berechtigung'],
        ['UNBEKANNT', 500, 'Seite nicht geladen'],
    ])('zeigt beim Fehler %s genau eine h1', async (code, status, title) => {
        server.use(http.get(`${baseUrl}/persons`, () => problem(status, code)))

        render(await PersonenPage())

        expect(headingTexts()).toEqual([title])
    })

    describe.each([
        ['KEINE_BERECHTIGUNG', 403],
        ['UNBEKANNT', 500],
    ])('Fehlerseite bei %s', (code, status) => {
        it.each(subpageFailures)('führt von %s zurück', async (_route, page, failingPath, [name, href]) => {
            server.use(http.get(`${baseUrl}${failingPath}`, () => problem(status, code)))

            render(await page())

            expect(screen.getByRole('link', { name }).getAttribute('href')).toBe(href)
        })
    })

    it.each(['LINK_UNGUELTIG', 'NUTZER_GESPERRT'])('verweist bei %s nicht auf die Übersicht, weil sie ebenso scheitert', async (code) => {
        server.use(http.get(`${baseUrl}/me/availability-requests/a1`, () => problem(401, code)))

        render(await BeantwortenPage(pageParams as Parameters<typeof BeantwortenPage>[0]))

        expect(screen.queryByRole('link')).toBeNull()
    })

    it('zeigt bei ungültigem persönlichem Link genau eine h1', async () => {
        server.use(http.get(`${baseUrl}/me`, () => problem(401, 'LINK_UNGUELTIG')))

        render(await UebersichtPage(pageParams as Parameters<typeof UebersichtPage>[0]))

        expect(headingTexts()).toEqual(['Deine Verfügbarkeit'])
    })

    it('nennt auf der Personenseite die Rollen nach Bereich unter dem Namen', async () => {
        const music = { id: 'm1', name: 'Musik' }
        const roles = [
            { id: 'r1', name: 'Piano', ministry: music },
            { id: 'r2', name: 'Gesang', ministry: music },
        ]
        server.use(http.get(`${baseUrl}/persons/p1`, () => HttpResponse.json(person('p1', 'Anna', 'Muster', { roles }))))

        render(await PersonBearbeitenPage(personParams as Parameters<typeof PersonBearbeitenPage>[0]))

        expect(screen.getByText('Musik: Piano, Gesang')).toBeTruthy()
    })
})
