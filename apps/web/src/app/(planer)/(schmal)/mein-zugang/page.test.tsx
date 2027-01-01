import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { baseUrl, problem } from '@/test/apiFixtures'
import { server } from '@/test/server'
import MyAccessPage from './page'

vi.mock('@/auth', () => ({ auth: async () => ({ accessToken: 'token', user: { name: 'Anna Muster', email: 'anna@example.org' } }) }))
vi.mock('next/headers', () => ({ headers: async () => new Headers() }))

vi.stubEnv('API_URL', 'http://api.test')

const credentialId = '0b9a3c1e-5f2d-4a7b-9c10-2e8d6f4a1b35'

const subscriptionUrl = 'https://nehemia.example.org/api/v1/calendar/alt.ics'
const newSubscriptionUrl = 'https://nehemia.example.org/api/v1/calendar/neu.ics'

async function renderPage({ secondFactors = [], searchParams = {} }: { secondFactors?: object[]; searchParams?: Record<string, string> } = {}) {
    server.use(http.get(`${baseUrl}/users/current/second-factors`, () => HttpResponse.json(secondFactors)))
    await renderWith(searchParams)
}

const subscriptionPath = `${baseUrl}/users/current/calendar-subscription`
const calendarSection = () => within(screen.getByRole('region', { name: 'Kalender abonnieren' }))

function serveSubscription(url?: string) {
    server.use(http.get(subscriptionPath, () => (url ? HttpResponse.json({ url }) : problem(404, 'NICHT_GEFUNDEN'))))
}

async function renderWith(searchParams: Record<string, string>) {
    render(await MyAccessPage({ params: Promise.resolve({}), searchParams: Promise.resolve(searchParams) } as Parameters<typeof MyAccessPage>[0]))
}

const linkTarget = (name: string) => screen.getByRole('link', { name }).getAttribute('href')

describe('Mein Zugang', () => {
    beforeEach(() => serveSubscription())

    it('zeigt Name und E-Mail-Adresse und bietet das Ändern des Passworts an', async () => {
        await renderPage()

        expect(screen.getByText('Anna Muster')).toBeTruthy()
        expect(screen.getByText('anna@example.org')).toBeTruthy()
        expect(linkTarget('Passwort ändern')).toBe('/anmelden?aktion=UPDATE_PASSWORD')
    })

    it('erklärt ohne eingerichtete App den zweiten Faktor und bietet die Einrichtung an', async () => {
        await renderPage()

        expect(screen.getByText(/genügt dein Passwort allein nicht/)).toBeTruthy()
        expect(linkTarget('Zweiten Faktor einrichten')).toBe('/anmelden?aktion=CONFIGURE_TOTP')
        expect(screen.queryByRole('list', { name: 'Authenticator-Apps' })).toBeNull()
    })

    it('listet die Apps mit Datum und bietet Entfernen und ein weiteres Gerät an', async () => {
        await renderPage({
            secondFactors: [
                { id: credentialId, label: 'Altes Handy', createdAt: '2026-05-03T08:00:00Z' },
                { id: 'ffffffff-5f2d-4a7b-9c10-2e8d6f4a1b35', label: null, createdAt: '2026-12-31T23:30:00Z' },
            ],
        })

        const entries = within(screen.getByRole('list', { name: 'Authenticator-Apps' })).getAllByRole('listitem')
        expect(entries.map((entry) => entry.textContent)).toEqual([
            'Altes HandyEingerichtet: So., 3. Mai 2026Entfernen',
            'Authenticator-AppEingerichtet: Fr., 1. Januar 2027Entfernen',
        ])
        expect(linkTarget('Entfernen: Altes Handy')).toBe(`/anmelden?${new URLSearchParams({ aktion: `delete_credential:${credentialId}` })}`)
        expect(linkTarget('Weiteres Gerät einrichten')).toBe('/anmelden?aktion=CONFIGURE_TOTP')
        expect(screen.getByText(/Richte erst das neue Gerät ein/)).toBeTruthy()
    })

    it('zeigt einen Fehler der API nur beim zweiten Faktor und lässt „Passwort ändern“ nutzbar', async () => {
        server.use(http.get(`${baseUrl}/users/current/second-factors`, () => problem(503, 'ANMELDEDIENST_NICHT_ERREICHBAR')))

        await renderWith({})

        const section = within(screen.getByRole('region', { name: 'Zweiter Faktor' }))
        expect(section.getByRole('alert').textContent).toContain('Der Anmeldedienst ist nicht erreichbar.')
        expect(section.queryByRole('link')).toBeNull()
        expect(linkTarget('Passwort ändern')).toBe('/anmelden?aktion=UPDATE_PASSWORD')
    })

    it.each([
        ['UPDATE_PASSWORD', 'success', 'status', 'Dein Passwort wurde geändert.'],
        ['UPDATE_PASSWORD', 'error', 'alert', 'Dein Passwort konnte nicht geändert werden.'],
        ['CONFIGURE_TOTP', 'success', 'status', 'Der zweite Faktor ist eingerichtet.'],
        ['CONFIGURE_TOTP', 'error', 'alert', 'Der zweite Faktor konnte nicht eingerichtet werden.'],
        ['delete_credential', 'success', 'status', 'Die Authenticator-App wurde entfernt.'],
        ['delete_credential', 'error', 'alert', 'Die Authenticator-App konnte nicht entfernt werden.'],
    ])('meldet nach %s das Ergebnis %s', async (action, status, role, message) => {
        await renderPage({ searchParams: { aktion: action, kc_action_status: status } })

        expect(screen.getByRole(role).textContent).toBe(message)
    })

    it.each<Record<string, string>>([
        { aktion: 'UPDATE_PASSWORD', kc_action_status: 'cancelled' },
        { aktion: 'UPDATE_PASSWORD' },
        { kc_action_status: 'success' },
        { aktion: 'toString', kc_action_status: 'success' },
    ])('zeigt keinen Hinweis bei %j', async (searchParams) => {
        await renderPage({ searchParams })

        expect(screen.queryByRole('status')).toBeNull()
        expect(screen.queryByRole('alert')).toBeNull()
    })
})

describe('Mein Zugang, Kalender abonnieren', () => {
    beforeEach(() => {
        server.use(http.post(subscriptionPath, () => HttpResponse.json({ url: newSubscriptionUrl })))
    })

    afterEach(() => {
        vi.unstubAllGlobals()
        vi.stubEnv('API_URL', 'http://api.test')
    })

    const shownLink = () => (calendarSection().getByRole('textbox', { name: 'Dein Link' }) as HTMLInputElement).value

    it('bietet ohne Abo nur den Satz und „Link erzeugen“ an und zeigt danach den Link', async () => {
        serveSubscription()
        await renderPage()

        expect(calendarSection().getByText(/alle Veranstaltungen aus Nehemia an/)).toBeTruthy()
        expect(calendarSection().queryByRole('textbox')).toBeNull()
        expect(calendarSection().getAllByRole('button')).toHaveLength(1)
        fireEvent.click(calendarSection().getByRole('button', { name: 'Link erzeugen' }))

        await waitFor(() => expect(shownLink()).toBe(newSubscriptionUrl))
    })

    it('zeigt mit Abo den Link schreibgeschützt mit Warnung und Anleitung', async () => {
        serveSubscription(subscriptionUrl)
        await renderPage()

        expect(shownLink()).toBe(subscriptionUrl)
        expect((calendarSection().getByRole('textbox') as HTMLInputElement).readOnly).toBe(true)
        expect(calendarSection().getByText('Gib den Link nicht weiter: Wer ihn kennt, sieht alle Veranstaltungen.')).toBeTruthy()
        expect(calendarSection().getByText('So abonnierst du den Kalender in Google Kalender')).toBeTruthy()
        expect(calendarSection().getByText(/nur alle paar Stunden ab/)).toBeTruthy()
    })

    it('kopiert den Link und meldet das', async () => {
        const writeText = vi.fn().mockResolvedValue(undefined)
        vi.stubGlobal('navigator', { clipboard: { writeText } })
        serveSubscription(subscriptionUrl)
        await renderPage()

        fireEvent.click(calendarSection().getByRole('button', { name: 'Link kopieren' }))

        await waitFor(() => expect(writeText).toHaveBeenCalledWith(subscriptionUrl))
        expect((await calendarSection().findByRole('status')).textContent).toBe('Link kopiert')
    })

    it('fragt vor dem Neuerzeugen nach und behält bei Abbrechen den Link', async () => {
        serveSubscription(subscriptionUrl)
        await renderPage()

        fireEvent.click(calendarSection().getByRole('button', { name: 'Neuen Link erzeugen' }))

        expect(calendarSection().getByRole('group', { name: 'Neuen Link erzeugen?' }).textContent).toContain('Der bisherige Link funktioniert danach nicht mehr.')
        fireEvent.click(calendarSection().getByRole('button', { name: 'Abbrechen' }))
        expect(calendarSection().queryByRole('group', { name: 'Neuen Link erzeugen?' })).toBeNull()
        expect(shownLink()).toBe(subscriptionUrl)
    })

    it('erzeugt nach der Rückfrage einen neuen Link', async () => {
        serveSubscription(subscriptionUrl)
        await renderPage()

        fireEvent.click(calendarSection().getByRole('button', { name: 'Neuen Link erzeugen' }))
        fireEvent.click(within(calendarSection().getByRole('group', { name: 'Neuen Link erzeugen?' })).getByRole('button', { name: 'Neuen Link erzeugen' }))

        await waitFor(() => expect(shownLink()).toBe(newSubscriptionUrl))
        expect(calendarSection().getByRole('status').textContent).toContain('Neuer Link erzeugt.')
        expect(document.activeElement).toBe(screen.getByRole('region', { name: 'Kalender abonnieren' }))
    })

    it('zeigt einen Fehler der API nur in diesem Abschnitt', async () => {
        server.use(http.get(subscriptionPath, () => problem(500, 'INTERNER_FEHLER')))
        await renderPage()

        expect(calendarSection().getByRole('alert').textContent).toContain('Das hat nicht geklappt.')
        expect(calendarSection().queryByRole('button')).toBeNull()
        expect(linkTarget('Passwort ändern')).toBe('/anmelden?aktion=UPDATE_PASSWORD')
    })
})
