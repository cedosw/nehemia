import { render, screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { baseUrl, person, problem } from '@/test/apiFixtures'
import { server } from '@/test/server'
import PersonBearbeitenPage from './page'

vi.mock('next/navigation', async (importOriginal) => ({ ...(await importOriginal<typeof import('next/navigation')>()), useRouter: () => ({ push: vi.fn() }) }))
vi.mock('@/auth', () => ({ auth: async () => ({ accessToken: 'token' }) }))
vi.mock('next/headers', () => ({ headers: async () => new Headers() }))

vi.stubEnv('API_URL', 'http://api.test')

async function renderPageAs({ mayManageUsers }: { mayManageUsers: boolean }) {
    let permissionRequests = 0
    server.use(
        http.get(`${baseUrl}/persons/p1`, () => HttpResponse.json(person('p1', 'Anna', 'Muster', { emailAddresses: ['anna@example.org'] }))),
        http.get(`${baseUrl}/ministries`, () => HttpResponse.json([])),
        http.get(`${baseUrl}/persons/p1/personal-link`, () => problem(404, 'NICHT_GEFUNDEN')),
        http.get(`${baseUrl}/persons/p1/devices`, () => HttpResponse.json([])),
        http.get(`${baseUrl}/users/current`, () => HttpResponse.json({ mayManageUsers })),
        http.get(`${baseUrl}/persons/p1/permissions`, () => {
            permissionRequests += 1
            return HttpResponse.json({
                managesNehemia: false,
                plannableMinistryIds: [],
                isAdminBySetup: false,
                isOwnUser: false,
                user: { id: 'u1', personId: 'p1', email: 'anna@example.org', status: 'ACTIVE', createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z' },
            })
        })
    )
    render(await PersonBearbeitenPage({ params: Promise.resolve({ id: 'p1' }) } as Parameters<typeof PersonBearbeitenPage>[0]))
    return { permissionRequests: () => permissionRequests }
}

describe('Personenseite', () => {
    it('zeigt Admins den Abschnitt „Zugang“ mit Sperren und Archivieren', async () => {
        await renderPageAs({ mayManageUsers: true })

        expect(screen.getByRole('heading', { name: 'Zugang' })).toBeTruthy()
        expect(screen.getByRole('checkbox', { name: 'Nehemia verwalten' })).toBeTruthy()
        expect(screen.getByRole('button', { name: 'Sperren' })).toBeTruthy()
        expect(screen.getByRole('button', { name: 'Archivieren' })).toBeTruthy()
    })

    it('zeigt Planern keinen Abschnitt „Zugang“ und lädt seine Daten nicht', async () => {
        const { permissionRequests } = await renderPageAs({ mayManageUsers: false })

        expect(screen.getByRole('heading', { level: 1, name: 'Anna Muster' })).toBeTruthy()
        expect(screen.queryByRole('heading', { name: 'Zugang' })).toBeNull()
        expect(permissionRequests()).toBe(0)
    })
})
