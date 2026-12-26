import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { server } from '@/test/server'
import { Veranstaltungsformular } from './Veranstaltungsformular'
import { baseUrl, event, problem } from '@/test/apiFixtures'

const push = vi.fn()
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }))
vi.mock('@/auth', () => ({ auth: async () => ({ accessToken: 'token' }) }))
vi.mock('next/headers', () => ({ headers: async () => new Headers() }))

vi.stubEnv('API_URL', 'http://api.test')

function fillIn(label: string, text: string) {
    fireEvent.change(screen.getByLabelText(label), { target: { value: text } })
}

describe('Veranstaltungsformular', () => {
    beforeEach(() => push.mockClear())

    it('legt Himmelfahrt an einem Donnerstag an', async () => {
        let createRequest: unknown
        server.use(
            http.post(`${baseUrl}/events`, async ({ request }) => {
                createRequest = await request.json()
                return HttpResponse.json(event('e1', '2026-05-14T10:00:00', { name: 'Himmelfahrt' }))
            })
        )
        render(<Veranstaltungsformular />)

        fillIn('Titel', 'Himmelfahrt')
        fillIn('Art', 'Feiertag')
        fillIn('Beginn', '2026-05-14T10:00')
        fillIn('Ende', '2026-05-14T11:30')
        fireEvent.click(screen.getByRole('button', { name: 'Veranstaltung speichern' }))

        await waitFor(() => expect(push).toHaveBeenCalledWith('/veranstaltungen'))
        expect(createRequest).toEqual({
            name: 'Himmelfahrt',
            type: 'Feiertag',
            startTime: '2026-05-14T10:00:00',
            endTime: '2026-05-14T11:30:00',
            location: null,
            description: null,
        })
    })

    it('bearbeitet Himmelfahrt und behält den Ablauf bei', async () => {
        let updateRequest: unknown
        server.use(
            http.put(`${baseUrl}/events/e1`, async ({ request }) => {
                updateRequest = await request.json()
                return HttpResponse.json(event('e1', '2026-05-14T10:00:00'))
            })
        )
        const himmelfahrt = event('e1', '2026-05-14T10:00:00', { name: 'Himmelfahrt', type: 'Feiertag', sequence: { items: ['Predigt'] } })
        render(<Veranstaltungsformular event={himmelfahrt} />)

        fillIn('Ort', 'Gemeindehaus')
        fireEvent.click(screen.getByRole('button', { name: 'Veranstaltung speichern' }))

        await waitFor(() => expect(push).toHaveBeenCalledWith('/veranstaltungen'))
        expect(updateRequest).toEqual({
            name: 'Himmelfahrt',
            type: 'Feiertag',
            startTime: '2026-05-14T10:00:00',
            endTime: '2026-05-14T11:30:00',
            location: 'Gemeindehaus',
            description: null,
            sequence: { items: ['Predigt'] },
        })
    })

    it('verlangt ein Ende nach dem Beginn', () => {
        render(<Veranstaltungsformular />)

        fillIn('Beginn', '2026-05-14T10:00')
        fillIn('Ende', '2026-05-14T09:00')
        fireEvent.click(screen.getByRole('button', { name: 'Veranstaltung speichern' }))

        expect(screen.getByRole('alert').textContent).toBe('Das Ende muss nach dem Beginn liegen.')
        const end = screen.getByLabelText('Ende', { exact: false })
        expect(end.getAttribute('aria-invalid')).toBe('true')
        const descriptionIds = end.getAttribute('aria-describedby')?.split(' ') ?? []
        expect(descriptionIds.map((id) => document.getElementById(id)?.textContent)).toContain('Das Ende muss nach dem Beginn liegen.')
        expect(push).not.toHaveBeenCalled()
    })

    it('zeigt Fehler der API', async () => {
        server.use(http.put(`${baseUrl}/events/e1`, () => problem(404, 'NICHT_GEFUNDEN')))
        render(<Veranstaltungsformular event={event('e1', '2026-05-14T10:00:00')} />)

        fireEvent.click(screen.getByRole('button', { name: 'Veranstaltung speichern' }))

        expect((await screen.findByRole('alert')).textContent).toBe('Der Eintrag wurde nicht gefunden.')
    })

    it('löscht die Veranstaltung nach Rückfrage und kehrt zur Liste zurück', async () => {
        server.use(http.delete(`${baseUrl}/events/e1`, () => HttpResponse.json({ isDeleted: true })))
        render(<Veranstaltungsformular event={event('e1', '2026-05-14T10:00:00')} />)

        fireEvent.click(screen.getByRole('button', { name: 'Veranstaltung Gottesdienst am Do., 14. Mai 2026 löschen' }))
        fireEvent.click(screen.getByRole('button', { name: 'Löschen' }))

        await waitFor(() => expect(push).toHaveBeenCalledWith('/veranstaltungen'))
    })
})
