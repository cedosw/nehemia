import { render, screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { baseUrl, problem } from '@/test/apiFixtures'
import { server } from '@/test/server'
import MeinZugangPage from './page'

vi.mock('@/auth', () => ({ auth: async () => ({ accessToken: 'token', user: { name: 'Anna Muster', email: 'anna@example.org' } }) }))
vi.mock('next/headers', () => ({ headers: async () => new Headers() }))

vi.stubEnv('API_URL', 'http://api.test')

const credentialId = '0b9a3c1e-5f2d-4a7b-9c10-2e8d6f4a1b35'

async function renderPage({ secondFactors = [], searchParams = {} }: { secondFactors?: object[]; searchParams?: Record<string, string> } = {}) {
    server.use(http.get(`${baseUrl}/users/current/second-factors`, () => HttpResponse.json(secondFactors)))
    await renderWith(searchParams)
}

async function renderWith(searchParams: Record<string, string>) {
    render(await MeinZugangPage({ params: Promise.resolve({}), searchParams: Promise.resolve(searchParams) } as Parameters<typeof MeinZugangPage>[0]))
}

const linkTarget = (name: string) => screen.getByRole('link', { name }).getAttribute('href')

describe('Mein Zugang', () => {
    it('zeigt Name und E-Mail-Adresse und bietet das Ändern des Passworts an', async () => {
        await renderPage()

        expect(screen.getByText('Anna Muster')).toBeTruthy()
        expect(screen.getByText('anna@example.org')).toBeTruthy()
        expect(screen.queryByRole('textbox')).toBeNull()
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
    ])('meldet nach %s das Ergebnis %s', async (aktion, status, role, message) => {
        await renderPage({ searchParams: { aktion, kc_action_status: status } })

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
