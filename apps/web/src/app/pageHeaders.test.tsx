import { render, screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { baseUrl, event, person, problem } from '@/test/apiFixtures'
import { server } from '@/test/server'
import EditedRequestPage from './(planer)/(schmal)/abfragen/[id]/bearbeiten/page'
import NewRequestPage from './(planer)/(schmal)/abfragen/neu/page'
import AvailabilityRequestsPage from './(planer)/(schmal)/abfragen/page'
import MinistriesPage from './(planer)/(schmal)/bereiche/page'
import MyAccessPage from './(planer)/(schmal)/mein-zugang/page'
import EditPersonPage from './(planer)/(schmal)/personen/[id]/page'
import CreatePersonPage from './(planer)/(schmal)/personen/neu/page'
import PersonsPage from './(planer)/(schmal)/personen/page'
import EventPage from './(planer)/veranstaltungen/[id]/page'
import EventTypesPage from './(planer)/(schmal)/veranstaltungsarten/page'
import EventsPage from './(planer)/veranstaltungen/page'
import AssignmentPage from './(planer)/abfragen/[id]/page'
import AnswerPage from './l/[token]/abfrage/[id]/page'
import OverviewPage from './l/[token]/page'

vi.mock('next/navigation', async (importOriginal) => ({ ...(await importOriginal<typeof import('next/navigation')>()), useRouter: () => ({ push: vi.fn() }), useSearchParams: () => new URLSearchParams() }))
vi.mock('@/auth', () => ({ auth: async () => ({ accessToken: 'token' }) }))
vi.mock('next/headers', () => ({ headers: async () => new Headers(), cookies: async () => new Map() }))

vi.stubEnv('API_URL', 'http://api.test')
vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-15T12:00:00Z') })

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
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }))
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

const linkToOverview: [string, string] = ['nehemia, zurück zur Übersicht', '/l/geheim']

const pages: Expectation[] = [
    ['/abfragen', () => AvailabilityRequestsPage(), 'Verfügbarkeitsabfragen'],
    ['/abfragen/neu', () => NewRequestPage(), 'Neue Verfügbarkeitsabfrage', overviewLink('Abfragen')],
    ['/abfragen/[id]', () => AssignmentPage(pageParams as Parameters<typeof AssignmentPage>[0]), 'Musik Januar', overviewLink('Abfragen')],
    ['/abfragen/[id]/bearbeiten', () => EditedRequestPage(pageParams as Parameters<typeof EditedRequestPage>[0]), 'Abfrage bearbeiten', overviewLink('Abfragen')],
    ['/bereiche', () => MinistriesPage(), 'Bereiche und Rollen'],
    ['/mein-zugang', () => MyAccessPage(pageParams as Parameters<typeof MyAccessPage>[0]), 'Mein Zugang'],
    ['/personen', () => PersonsPage(), 'Personen'],
    ['/personen/neu', () => CreatePersonPage(), 'Person anlegen', overviewLink('Personen')],
    ['/personen/[id]', () => EditPersonPage(personParams as Parameters<typeof EditPersonPage>[0]), 'Anna Muster', overviewLink('Personen')],
    ['/veranstaltungen', () => EventsPage(pageParams as Parameters<typeof EventsPage>[0]), 'Dezember 2026'],
    ['/l/[token]', () => OverviewPage(pageParams as Parameters<typeof OverviewPage>[0]), 'Hallo Maria'],
    ['/l/[token]/abfrage/[id]', () => AnswerPage(pageParams as Parameters<typeof AnswerPage>[0]), 'Musik Januar', linkToOverview],
]

const headings = () => screen.getAllByRole('heading', { level: 1 })
const headingTexts = () => headings().map((heading) => heading.textContent)

type SubpageFailure = [route: string, page: Page, failingPath: string, backLink: [label: string, href: string]]

const linkToRequests = overviewLink('Abfragen')

const subpageFailures: SubpageFailure[] = [
    ['/abfragen/neu', () => NewRequestPage(), '/ministries', linkToRequests],
    ['/abfragen/[id]', () => AssignmentPage(pageParams as Parameters<typeof AssignmentPage>[0]), '/availability-requests/a1/planning', linkToRequests],
    ['/abfragen/[id]/bearbeiten', () => EditedRequestPage(pageParams as Parameters<typeof EditedRequestPage>[0]), '/availability-requests/a1/planning', linkToRequests],
    ['/personen/neu', () => CreatePersonPage(), '/ministries', overviewLink('Personen')],
    ['/personen/[id]', () => EditPersonPage(personParams as Parameters<typeof EditPersonPage>[0]), '/persons/p1', overviewLink('Personen')],
    ['/veranstaltungen/[id]', () => EventPage(pageParams as Parameters<typeof EventPage>[0]), '/events/a1', overviewLink('Veranstaltungen')],
    ['/l/[token]/abfrage/[id]', () => AnswerPage(pageParams as Parameters<typeof AnswerPage>[0]), '/me/availability-requests/a1', linkToOverview],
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

        render(await EventTypesPage())

        expect(headingTexts()).toEqual(['Veranstaltungsarten'])
        expect(screen.getByRole('link', { name: 'Kalender' }).getAttribute('href')).toBe('/veranstaltungen')
    })

    it('zeigt auch bei einer abgeschlossenen Abfrage genau eine h1', async () => {
        stubAvailabilityRequest({ closedAt: '2026-12-21T10:00:00' })

        render(await EditedRequestPage(pageParams as Parameters<typeof EditedRequestPage>[0]))

        expect(headingTexts()).toEqual(['Musik Januar'])
    })

    it.each([
        ['KEINE_BERECHTIGUNG', 403, 'Keine Berechtigung'],
        ['UNBEKANNT', 500, 'Seite nicht geladen'],
    ])('zeigt beim Fehler %s genau eine h1', async (code, status, title) => {
        server.use(http.get(`${baseUrl}/persons`, () => problem(status, code)))

        render(await PersonsPage())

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

        render(await AnswerPage(pageParams as Parameters<typeof AnswerPage>[0]))

        expect(screen.queryByRole('link')).toBeNull()
    })

    it('zeigt bei ungültigem persönlichem Link genau eine h1', async () => {
        server.use(http.get(`${baseUrl}/me`, () => problem(401, 'LINK_UNGUELTIG')))

        render(await OverviewPage(pageParams as Parameters<typeof OverviewPage>[0]))

        expect(headingTexts()).toEqual(['Deine Verfügbarkeit'])
    })

    it('nennt auf der Personenseite die Rollen nach Bereich unter dem Namen', async () => {
        const music = { id: 'm1', name: 'Musik' }
        const roles = [
            { id: 'r1', name: 'Piano', ministry: music },
            { id: 'r2', name: 'Gesang', ministry: music },
        ]
        server.use(http.get(`${baseUrl}/persons/p1`, () => HttpResponse.json(person('p1', 'Anna', 'Muster', { roles }))))

        render(await EditPersonPage(personParams as Parameters<typeof EditPersonPage>[0]))

        expect(screen.getByText('Musik: Piano, Gesang')).toBeTruthy()
    })
})
