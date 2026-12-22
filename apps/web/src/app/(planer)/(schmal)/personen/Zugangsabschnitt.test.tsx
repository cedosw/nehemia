import type { PersonModel, UserModel } from '@repo/api-client'
import { fireEvent, render, screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { baseUrl, person } from '@/test/apiFixtures'
import { server } from '@/test/server'
import { Zugangsabschnitt } from './Zugangsabschnitt'

vi.mock('@/auth', () => ({ auth: async () => ({ accessToken: 'token' }) }))
vi.mock('next/headers', () => ({ headers: async () => new Headers() }))

vi.stubEnv('API_URL', 'http://api.test')

const user = { id: 'u1', personId: 'p1', email: 'anna@example.org', status: 'ACTIVE', createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z' } as UserModel
const withRoles = person('p1', 'Anna', 'Muster', {
    roles: [
        { id: 'r1', name: 'Piano', ministry: { id: 'm1', name: 'Musik' } },
        { id: 'r2', name: 'Gesang', ministry: { id: 'm1', name: 'Musik' } },
        { id: 'r3', name: 'Ton', ministry: { id: 'm2', name: 'Technik' } },
    ],
}) as unknown as PersonModel
const withoutRoles = person('p1', 'Anna', 'Muster') as unknown as PersonModel

function answerStatusChanges() {
    const requests: unknown[] = []
    server.use(
        http.put(`${baseUrl}/users/u1`, async ({ request }) => {
            const body = (await request.json()) as { status: string }
            requests.push(body)
            return HttpResponse.json({ ...user, status: body.status })
        })
    )
    return requests
}

describe('Zugangsabschnitt', () => {
    it('sperrt und entsperrt', async () => {
        const requests = answerStatusChanges()
        render(<Zugangsabschnitt person={withoutRoles} initialUser={user} />)

        fireEvent.click(screen.getByRole('button', { name: 'Sperren' }))
        expect(await screen.findByText('Status: Gesperrt')).toBeTruthy()
        fireEvent.click(screen.getByRole('button', { name: 'Entsperren' }))

        expect(await screen.findByText('Status: Aktiv')).toBeTruthy()
        expect(requests).toEqual([
            { personId: 'p1', email: 'anna@example.org', status: 'LOCKED' },
            { personId: 'p1', email: 'anna@example.org', status: 'ACTIVE' },
        ])
    })

    it('nennt beim Archivieren die Rollen und den Widerruf der Zugänge', async () => {
        const requests = answerStatusChanges()
        render(<Zugangsabschnitt person={withRoles} initialUser={user} />)

        fireEvent.click(screen.getByRole('button', { name: 'Archivieren' }))

        const dialog = screen.getByRole('alertdialog')
        expect(dialog.textContent).toContain('Alle Zugänge werden widerrufen.')
        expect(dialog.textContent).toContain('Anna Muster hat noch Rollen in Musik, Technik. Mitarbeit beenden?')
        expect(requests).toEqual([])
        fireEvent.click(screen.getAllByRole('button', { name: 'Archivieren' }).at(-1) as HTMLElement)
        expect(await screen.findByText('Status: Archiviert')).toBeTruthy()
        expect(requests).toEqual([{ personId: 'p1', email: 'anna@example.org', status: 'ARCHIVED' }])
    })

    it('nennt ohne Rollen nur den Widerruf der Zugänge und holt zurück', async () => {
        answerStatusChanges()
        render(<Zugangsabschnitt person={withoutRoles} initialUser={{ ...user, status: 'ARCHIVED' }} />)

        expect(screen.queryByRole('button', { name: 'Archivieren' })).toBeNull()
        fireEvent.click(screen.getByRole('button', { name: 'Zurückholen' }))

        expect(await screen.findByText('Status: Aktiv')).toBeTruthy()
    })
})
