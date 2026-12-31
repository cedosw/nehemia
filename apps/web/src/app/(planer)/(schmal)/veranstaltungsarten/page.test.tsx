import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { baseUrl, eventType, problem } from '@/test/apiFixtures'
import { server } from '@/test/server'
import VeranstaltungsartenPage from './page'

vi.mock('next/navigation', async (importOriginal) => ({ ...(await importOriginal<typeof import('next/navigation')>()), useRouter: () => ({ push: vi.fn() }) }))
vi.mock('@/auth', () => ({ auth: async () => ({ accessToken: 'token' }) }))
vi.mock('next/headers', () => ({ headers: async () => new Headers() }))

vi.stubEnv('API_URL', 'http://api.test')

const gottesdienst = eventType('t1', 'Gottesdienst', { isDefault: true, eventCount: 22 })
const konzert = eventType('t2', 'Konzert', { color: 'TON', eventCount: 1 })
const gebet = eventType('t3', 'Gebet', { color: 'FLIEDER' })
const freizeit = eventType('t4', 'Freizeit', { color: 'LAGUNE', isArchived: true })

async function renderPage({ mayManageUsers = true, types = [gottesdienst, konzert, gebet, freizeit] } = {}) {
    let typeRequests = 0
    server.use(
        http.get(`${baseUrl}/users/current`, () => HttpResponse.json({ mayManageUsers })),
        http.get(`${baseUrl}/event-types`, () => {
            typeRequests += 1
            return HttpResponse.json(types)
        })
    )
    render(await VeranstaltungsartenPage())
    return { typeRequests: () => typeRequests }
}

function rowsOf(list: string) {
    return within(screen.getByRole('list', { name: list }))
        .getAllByRole('listitem')
        .map((row) => row.textContent)
}

function click(name: string) {
    fireEvent.click(screen.getByRole('button', { name }))
}

describe('Veranstaltungsarten', () => {
    it('zeigt Nicht-Admins die Seite nicht und lädt ihre Daten nicht', async () => {
        const { typeRequests } = await renderPage({ mayManageUsers: false })

        expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Keine Berechtigung')
        expect(screen.queryByRole('button', { name: 'Veranstaltungsart anlegen' })).toBeNull()
        expect(typeRequests()).toBe(0)
    })

    it('zeigt aktive Arten nach Name mit Standard und Zahl der Veranstaltungen und archivierte darunter', async () => {
        await renderPage()

        expect(rowsOf('Aktive Veranstaltungsarten')).toEqual([
            'Gebet0 VeranstaltungenBearbeitenArchivierenLöschen',
            'GottesdienstStandard für neue Veranstaltungen22 VeranstaltungenBearbeiten',
            'Konzert1 VeranstaltungBearbeitenArchivieren',
        ])
        expect(screen.getByRole('heading', { name: 'Archiviert (1)' })).toBeDefined()
        expect(screen.getByRole('button', { name: 'Freizeit wiederherstellen', hidden: true })).toBeDefined()
        expect(screen.getByRole('button', { name: 'Freizeit löschen', hidden: true })).toBeDefined()
        expect(screen.queryByRole('button', { name: 'Konzert löschen' })).toBeNull()
    })

    it('archiviert und nimmt das mit „Rückgängig“ zurück', async () => {
        const requests: unknown[] = []
        server.use(
            http.put(`${baseUrl}/event-types/t2`, async ({ request }) => {
                const body = (await request.json()) as { isArchived: boolean }
                requests.push(body)
                return HttpResponse.json({ ...konzert, ...body })
            })
        )
        await renderPage()

        click('Konzert archivieren')
        expect((await screen.findByRole('status')).textContent).toContain('„Konzert“ ist archiviert.')
        expect(screen.getByRole('heading', { name: 'Archiviert (2)' })).toBeDefined()

        expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Rückgängig' }))
        click('Rückgängig')

        await waitFor(() => expect(screen.queryByRole('status')).toBeNull())
        expect(document.activeElement).toBe(screen.getByRole('list', { name: 'Aktive Veranstaltungsarten' }))
        expect(rowsOf('Aktive Veranstaltungsarten')).toHaveLength(3)
        expect(requests).toEqual([
            { name: 'Konzert', color: 'TON', isDefault: false, isArchived: true },
            { name: 'Konzert', color: 'TON', isDefault: false, isArchived: false },
        ])
    })

    it('löscht erst nach Rückfrage', async () => {
        server.use(http.delete(`${baseUrl}/event-types/t3`, () => HttpResponse.json({ isDeleted: true })))
        await renderPage()

        click('Gebet löschen')
        fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Löschen' }))

        await waitFor(() => expect(rowsOf('Aktive Veranstaltungsarten')).toHaveLength(2))
    })

    it('legt eine Art als neuen Standard an', async () => {
        let createRequest: unknown
        server.use(
            http.post(`${baseUrl}/event-types`, async ({ request }) => {
                createRequest = await request.json()
                return HttpResponse.json(eventType('t5', 'Versammlung', { color: 'STEIN', isDefault: true }))
            })
        )
        await renderPage()

        click('Veranstaltungsart anlegen')
        const dialog = within(screen.getByRole('dialog', { name: 'Neue Veranstaltungsart' }))
        fireEvent.change(dialog.getByRole('textbox', { name: 'Name' }), { target: { value: 'Versammlung' } })
        fireEvent.click(dialog.getByRole('radio', { name: 'Stein' }))
        fireEvent.click(dialog.getByRole('checkbox', { name: 'Standard für neue Veranstaltungen' }))
        fireEvent.click(dialog.getByRole('button', { name: 'Veranstaltungsart speichern' }))

        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
        expect(createRequest).toEqual({ name: 'Versammlung', color: 'STEIN', isDefault: true, isArchived: false })
        expect(rowsOf('Aktive Veranstaltungsarten').filter((row) => row?.includes('Standard'))).toEqual([expect.stringContaining('Versammlung')])
    })

    it('sperrt den Standard der Standard-Art und erklärt warum', async () => {
        await renderPage()

        click('Gottesdienst bearbeiten')

        const checkbox = screen.getByRole<HTMLInputElement>('checkbox', { name: 'Standard für neue Veranstaltungen' })
        expect(checkbox.checked).toBe(true)
        expect(checkbox.disabled).toBe(true)
        expect(screen.getByText('Den Standard wechselst du, indem du eine andere Art zum Standard machst.')).toBeDefined()
    })

    it('zeigt Fehler der API am Formular', async () => {
        server.use(http.put(`${baseUrl}/event-types/t2`, () => problem(409, 'VERANSTALTUNGSART_EXISTIERT')))
        await renderPage()

        click('Konzert bearbeiten')
        click('Veranstaltungsart speichern')

        const dialog = screen.getByRole('dialog', { name: 'Veranstaltungsart bearbeiten' })
        expect((await within(dialog).findByRole('alert')).textContent).toBe('Eine Veranstaltungsart mit diesem Namen gibt es schon.')
    })
})
