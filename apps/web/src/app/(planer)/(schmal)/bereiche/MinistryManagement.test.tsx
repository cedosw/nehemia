import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { server } from '@/test/server'
import { MinistryManagement } from './MinistryManagement'

vi.mock('@/auth', () => ({ auth: async () => ({ accessToken: 'token' }) }))
vi.mock('next/headers', () => ({ headers: async () => new Headers() }))

vi.stubEnv('API_URL', 'http://api.test')

const baseUrl = 'http://api.test/api/v1'
const timestamps = { createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z' }

function ministry(id: string, name: string) {
    return { id, name, ...timestamps }
}

function role(id: string, ministryId: string, name: string, mandatory = false) {
    return { id, ministryId, name, mandatory, ...timestamps }
}

function problem(status: number, code: string) {
    return HttpResponse.json({ type: 'about:blank', title: 'Fehler', status, detail: 'Fehler', code }, { status, headers: { 'Content-Type': 'application/problem+json' } })
}

function fillIn(field: HTMLElement, text: string) {
    fireEvent.change(field, { target: { value: text } })
}

function click(element: HTMLElement) {
    fireEvent.click(element)
}

function confirmDeletion() {
    click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Löschen' }))
}

describe('Bereichsverwaltung', () => {
    it('legt den Bereich Musik mit den Rollen Leitung, Piano, Gesang an und markiert Leitung als Pflichtrolle', async () => {
        let leadRoleRequest: unknown
        server.use(
            http.post(`${baseUrl}/ministries`, async ({ request }) => {
                expect(await request.json()).toEqual({ name: 'Musik' })
                return HttpResponse.json(ministry('m1', 'Musik'), { status: 201 })
            }),
            http.post(`${baseUrl}/ministries/m1/roles`, async ({ request }) => {
                const { name } = (await request.json()) as { name: string }
                return HttpResponse.json(role(`r-${name}`, 'm1', name), { status: 201 })
            }),
            http.put(`${baseUrl}/ministries/m1/roles/r-Leitung`, async ({ request }) => {
                leadRoleRequest = await request.json()
                return HttpResponse.json(role('r-Leitung', 'm1', 'Leitung', true))
            })
        )
        render(<MinistryManagement initialMinistries={[]} />)

        fillIn(screen.getByRole('textbox', { name: 'Name des neuen Bereichs' }), 'Musik')
        click(screen.getByRole('button', { name: 'Bereich anlegen' }))
        await screen.findByText('Musik')

        for (const name of ['Leitung', 'Piano', 'Gesang']) {
            fillIn(screen.getByRole('textbox', { name: 'Neue Rolle in Musik' }), name)
            click(screen.getByRole('button', { name: 'Rolle anlegen' }))
            await screen.findByText(name)
        }
        click(screen.getByRole('checkbox', { name: 'Leitung ist Pflichtrolle' }))

        await waitFor(() => expect(screen.getByRole('checkbox', { name: 'Leitung ist Pflichtrolle' })).toHaveProperty('checked', true))
        expect(leadRoleRequest).toEqual({ name: 'Leitung', mandatory: true })
        expect(screen.getByRole('checkbox', { name: 'Piano ist Pflichtrolle' })).toHaveProperty('checked', false)
        expect(screen.getByRole('checkbox', { name: 'Gesang ist Pflichtrolle' })).toHaveProperty('checked', false)
    })

    it('zeigt beim Löschen eines Bereichs mit Rollen die Meldung zu BEREICH_HAT_ROLLEN', async () => {
        server.use(http.delete(`${baseUrl}/ministries/m1`, () => problem(409, 'BEREICH_HAT_ROLLEN')))
        render(<MinistryManagement initialMinistries={[{ ministry: ministry('m1', 'Musik'), roles: [role('r1', 'm1', 'Leitung', true)] }]} />)

        click(screen.getByRole('button', { name: 'Bereich Musik löschen' }))
        confirmDeletion()

        await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
        expect((await screen.findByRole('alert')).textContent).toBe('Der Bereich hat noch Rollen.')
        expect(screen.getByText('Musik')).toBeDefined()
    })

    it('zeigt beim Löschen einer Rolle in Verwendung die Meldung zu ROLLE_IN_VERWENDUNG', async () => {
        server.use(http.delete(`${baseUrl}/ministries/m1/roles/r1`, () => problem(409, 'ROLLE_IN_VERWENDUNG')))
        render(<MinistryManagement initialMinistries={[{ ministry: ministry('m1', 'Musik'), roles: [role('r1', 'm1', 'Leitung')] }]} />)

        click(screen.getByRole('button', { name: 'Rolle Leitung löschen' }))
        confirmDeletion()

        await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
        expect((await screen.findByRole('alert')).textContent).toBe('Die Rolle ist Personen oder Diensteinteilungen zugeordnet.')
        expect(screen.getByText('Leitung')).toBeDefined()
    })

    it('entfernt einen gelöschten Bereich ohne Rollen aus der Liste', async () => {
        server.use(http.delete(`${baseUrl}/ministries/m1`, () => HttpResponse.json({ isDeleted: true })))
        render(<MinistryManagement initialMinistries={[{ ministry: ministry('m1', 'Technik'), roles: [] }]} />)

        click(screen.getByRole('button', { name: 'Bereich Technik löschen' }))
        confirmDeletion()

        await waitFor(() => expect(screen.queryByText('Technik')).toBeNull())
    })

    it.each([
        { subject: 'Bereich Musik', path: 'ministries/m1', roles: [], name: 'Musik' },
        { subject: 'Rolle Piano', path: 'ministries/m1/roles/r1', roles: [role('r1', 'm1', 'Piano')], name: 'Piano' },
    ])('fragt vor dem Löschen nach und löscht $subject erst nach dem Bestätigen', async ({ subject, path, roles, name }) => {
        let deleteRequests = 0
        server.use(
            http.delete(`${baseUrl}/${path}`, () => {
                deleteRequests += 1
                return HttpResponse.json({ isDeleted: true })
            })
        )
        render(<MinistryManagement initialMinistries={[{ ministry: ministry('m1', 'Musik'), roles }]} />)

        click(screen.getByRole('button', { name: `${subject} löschen` }))
        expect(screen.getByRole('alertdialog', { name: `${subject} löschen?` })).toBeDefined()
        expect(deleteRequests).toBe(0)
        click(screen.getByRole('button', { name: 'Abbrechen' }))
        await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
        expect(screen.getByText(name)).toBeDefined()
        expect(deleteRequests).toBe(0)

        click(screen.getByRole('button', { name: `${subject} löschen` }))
        confirmDeletion()

        await waitFor(() => expect(screen.queryByText(name)).toBeNull())
        expect(deleteRequests).toBe(1)
    })

    it('beschriftet jedes Feld sichtbar', () => {
        render(<MinistryManagement initialMinistries={[{ ministry: ministry('m1', 'Musik'), roles: [role('r1', 'm1', 'Piano')] }]} />)

        expect(screen.getByText('Neue Rolle in Musik')).toBeDefined()
        expect(screen.getByText('Name des neuen Bereichs')).toBeDefined()
        click(screen.getByRole('button', { name: 'Rolle Piano umbenennen' }))
        expect(screen.getByText('Neuer Name für Rolle Piano')).toBeDefined()
        click(screen.getByRole('button', { name: 'Bereich Musik umbenennen' }))
        expect(screen.getByText('Neuer Name für Bereich Musik')).toBeDefined()
    })

    it('zeigt ohne Bereiche den leeren Zustand', () => {
        render(<MinistryManagement initialMinistries={[]} />)

        expect(screen.getByText('Noch keine Bereiche.')).toBeDefined()
    })

    it('zeigt den neuen Namen einer umbenannten Rolle sofort in der Liste', async () => {
        server.use(
            http.put(`${baseUrl}/ministries/m1/roles/r1`, async ({ request }) => {
                expect(await request.json()).toEqual({ name: 'Klavier', mandatory: false })
                return HttpResponse.json(role('r1', 'm1', 'Klavier'))
            })
        )
        render(<MinistryManagement initialMinistries={[{ ministry: ministry('m1', 'Musik'), roles: [role('r1', 'm1', 'Piano')] }]} />)

        click(screen.getByRole('button', { name: 'Rolle Piano umbenennen' }))
        const input = screen.getByRole('textbox', { name: 'Neuer Name für Rolle Piano' })
        fillIn(input, 'Klavier')
        click(screen.getByRole('button', { name: 'Speichern' }))

        const list = within(screen.getByRole('list'))
        await list.findByText('Klavier')
        expect(list.queryByText('Piano')).toBeNull()
    })

    it('zeigt den neuen Namen eines umbenannten Bereichs sofort', async () => {
        server.use(http.put(`${baseUrl}/ministries/m1`, () => HttpResponse.json(ministry('m1', 'Band'))))
        render(<MinistryManagement initialMinistries={[{ ministry: ministry('m1', 'Musik'), roles: [] }]} />)

        click(screen.getByRole('button', { name: 'Bereich Musik umbenennen' }))
        const input = screen.getByRole('textbox', { name: 'Neuer Name für Bereich Musik' })
        fillIn(input, 'Band')
        click(screen.getByRole('button', { name: 'Speichern' }))

        await screen.findByText('Band')
        expect(screen.queryByText('Musik')).toBeNull()
    })

    it('behält beide Änderungen, wenn die Antworten zweier überlappender Aktionen in umgekehrter Reihenfolge kommen', async () => {
        const answers: Record<string, () => void> = {}
        const answerWhenReleased = (roleId: string, name: string) =>
            http.put(`${baseUrl}/ministries/m1/roles/${roleId}`, async () => {
                await new Promise<void>((release) => (answers[roleId] = release))
                return HttpResponse.json(role(roleId, 'm1', name, true))
            })
        server.use(answerWhenReleased('r1', 'Leitung'), answerWhenReleased('r2', 'Piano'))
        render(<MinistryManagement initialMinistries={[{ ministry: ministry('m1', 'Musik'), roles: [role('r1', 'm1', 'Leitung'), role('r2', 'm1', 'Piano')] }]} />)

        click(screen.getByRole('checkbox', { name: 'Leitung ist Pflichtrolle' }))
        click(screen.getByRole('checkbox', { name: 'Piano ist Pflichtrolle' }))
        await waitFor(() => expect(Object.keys(answers)).toHaveLength(2))
        answers.r2()
        await waitFor(() => expect(screen.getByRole('checkbox', { name: 'Piano ist Pflichtrolle' })).toHaveProperty('checked', true))
        answers.r1()

        await waitFor(() => expect(screen.getByRole('checkbox', { name: 'Leitung ist Pflichtrolle' })).toHaveProperty('checked', true))
        expect(screen.getByRole('checkbox', { name: 'Piano ist Pflichtrolle' })).toHaveProperty('checked', true)
    })

    it('zeigt bei fehlender Berechtigung für den Bereich eine klare Meldung statt der allgemeinen', async () => {
        server.use(http.delete(`${baseUrl}/ministries/m1/roles/r1`, () => problem(403, 'KEINE_BERECHTIGUNG')))
        render(<MinistryManagement initialMinistries={[{ ministry: ministry('m1', 'Technik'), roles: [role('r1', 'm1', 'Ton')] }]} />)

        click(screen.getByRole('button', { name: 'Rolle Ton löschen' }))
        confirmDeletion()

        await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
        expect((await screen.findByRole('alert')).textContent).toBe('Dafür fehlt dir die Berechtigung.')
    })
})

describe('Bereichsverwaltung, Tastaturfokus', () => {
    const initialMinistries = [{ ministry: ministry('m1', 'Musik'), roles: [role('r1', 'm1', 'Piano')] }]

    it('geht nach dem Löschen einer Rolle auf den Bereich', async () => {
        server.use(http.delete(`${baseUrl}/ministries/m1/roles/r1`, () => new HttpResponse(null, { status: 204 })))
        render(<MinistryManagement initialMinistries={initialMinistries} />)

        click(screen.getByRole('button', { name: 'Rolle Piano löschen' }))
        confirmDeletion()

        await waitFor(() => expect(screen.queryByText('Piano')).toBeNull())
        await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('group', { name: 'Bereich Musik' })))
    })

    it('geht nach dem Löschen eines Bereichs auf die Übersicht der Bereiche', async () => {
        server.use(http.delete(`${baseUrl}/ministries/m1`, () => new HttpResponse(null, { status: 204 })))
        render(<MinistryManagement initialMinistries={initialMinistries} />)

        click(screen.getByRole('button', { name: 'Bereich Musik löschen' }))
        confirmDeletion()

        await screen.findByText('Noch keine Bereiche.')
        await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('region', { name: 'Bereiche' })))
    })
})
