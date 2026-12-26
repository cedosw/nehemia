import type { PersonModel } from '@repo/api-client'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { baseUrl, person, problem } from '@/test/apiFixtures'
import { server } from '@/test/server'
import type { MinistryWithRoles } from '../bereiche/Bereichsverwaltung'
import { Personenformular } from './Personenformular'

const push = vi.fn()
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }))
vi.mock('@/auth', () => ({ auth: async () => ({ accessToken: 'token' }) }))
vi.mock('next/headers', () => ({ headers: async () => new Headers() }))

vi.stubEnv('API_URL', 'http://api.test')

const timestamps = { createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z' }
const musik: MinistryWithRoles = {
    ministry: { id: 'm1', name: 'Musik', ...timestamps },
    roles: [
        { id: 'r-piano', ministryId: 'm1', name: 'Piano', mandatory: false, ...timestamps },
        { id: 'r-gesang', ministryId: 'm1', name: 'Gesang', mandatory: false, ...timestamps },
        { id: 'r-leitung', ministryId: 'm1', name: 'Leitung', mandatory: true, ...timestamps },
    ],
}

function fillIn(label: string, text: string) {
    fireEvent.change(screen.getByLabelText(label), { target: { value: text } })
}

describe('Personenformular', () => {
    beforeEach(() => push.mockClear())

    it('legt eine Person mit den Rollen Piano und Gesang an', async () => {
        let createRequest: unknown
        let rolesRequest: unknown
        server.use(
            http.post(`${baseUrl}/persons`, async ({ request }) => {
                createRequest = await request.json()
                return HttpResponse.json(person('p1', 'Anna', 'Muster'))
            }),
            http.put(`${baseUrl}/persons/p1/roles`, async ({ request }) => {
                rolesRequest = await request.json()
                return HttpResponse.json([])
            })
        )
        render(<Personenformular ministries={[musik]} />)

        fillIn('Vorname', 'Anna')
        fillIn('Nachname', 'Muster')
        fillIn('E-Mail-Adressen (eine pro Zeile)', 'anna@example.org')
        fireEvent.click(screen.getByRole('checkbox', { name: 'Musik: Piano' }))
        fireEvent.click(screen.getByRole('checkbox', { name: 'Musik: Gesang' }))
        fireEvent.click(screen.getByRole('button', { name: 'Person speichern' }))

        await waitFor(() => expect(push).toHaveBeenCalledWith('/personen'))
        expect(createRequest).toMatchObject({ firstName: 'Anna', lastName: 'Muster', emailAddresses: ['anna@example.org'], phoneNumbers: [], birthdate: null, isMember: false })
        expect(rolesRequest).toEqual({ roleIds: ['r-piano', 'r-gesang'] })
    })

    it('ändert eine Person, behält ihre Rollen und nimmt abgewählte heraus', async () => {
        let updateRequest: unknown
        let rolesRequest: unknown
        server.use(
            http.put(`${baseUrl}/persons/p1`, async ({ request }) => {
                updateRequest = await request.json()
                return HttpResponse.json(person('p1', 'Anna', 'Beispiel'))
            }),
            http.put(`${baseUrl}/persons/p1/roles`, async ({ request }) => {
                rolesRequest = await request.json()
                return HttpResponse.json([])
            })
        )
        const existing = person('p1', 'Anna', 'Muster', {
            gender: 'FEMALE',
            roles: [
                { id: 'r-piano', name: 'Piano', ministry: { id: 'm1', name: 'Musik' } },
                { id: 'r-gesang', name: 'Gesang', ministry: { id: 'm1', name: 'Musik' } },
            ],
        }) as unknown as PersonModel
        render(<Personenformular person={existing} ministries={[musik]} />)

        fillIn('Nachname', 'Beispiel')
        fireEvent.click(screen.getByRole('checkbox', { name: 'Musik: Gesang' }))
        fireEvent.click(screen.getByRole('button', { name: 'Person speichern' }))

        await waitFor(() => expect(push).toHaveBeenCalledWith('/personen'))
        expect(updateRequest).toMatchObject({ firstName: 'Anna', lastName: 'Beispiel', gender: 'FEMALE' })
        expect(rolesRequest).toEqual({ roleIds: ['r-piano'] })
    })

    it('bietet jede Rolle und die Mitgliedschaft als Kontrollkästchen mit Namen an', async () => {
        let createRequest: unknown
        server.use(
            http.post(`${baseUrl}/persons`, async ({ request }) => {
                createRequest = await request.json()
                return HttpResponse.json(person('p1', 'Anna', 'Muster'))
            }),
            http.put(`${baseUrl}/persons/p1/roles`, () => HttpResponse.json([]))
        )
        render(<Personenformular ministries={[musik]} />)

        const names = screen.getAllByRole('checkbox').map((checkbox) => checkbox.getAttribute('aria-label') ?? checkbox.closest('label')?.textContent)
        expect(names).toEqual(['Mitglied der Gemeinde', 'Musik: Piano', 'Musik: Gesang', 'Musik: Leitung'])
        fillIn('Vorname', 'Anna')
        fillIn('Nachname', 'Muster')
        fireEvent.click(screen.getByRole('checkbox', { name: 'Mitglied der Gemeinde' }))
        fireEvent.click(screen.getByRole('button', { name: 'Person speichern' }))

        await waitFor(() => expect(push).toHaveBeenCalledWith('/personen'))
        expect(createRequest).toMatchObject({ isMember: true })
    })

    it('zeigt Fehler der API', async () => {
        server.use(http.post(`${baseUrl}/persons`, () => problem(400, 'UNGUELTIGE_ANFRAGE')))
        render(<Personenformular ministries={[musik]} />)

        fillIn('Vorname', 'Anna')
        fillIn('Nachname', 'Muster')
        fireEvent.click(screen.getByRole('button', { name: 'Person speichern' }))

        expect((await screen.findByRole('alert')).textContent).toBe('Die Eingaben sind ungültig.')
        expect(push).not.toHaveBeenCalled()
    })
})
