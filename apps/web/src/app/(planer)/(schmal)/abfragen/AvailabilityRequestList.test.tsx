import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AvailabilityRequestList } from './AvailabilityRequestList'

const music = { id: 'm1', name: 'Musik', createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z' }

function request(id: string, title: string, deadline: string, closedAt: string | null = null) {
    return { id, ministryId: 'm1', title, deadline, createdAt: '2026-03-01T00:00:00', closedAt, eventIds: ['e1'] }
}

function columnsOf(table: HTMLElement) {
    return within(table).getAllByRole('columnheader').map((header) => header.textContent)
}

function bodyRowsOf(table: HTMLElement) {
    return within(table).getAllByRole('row').slice(1)
}

describe('Abfrageliste', () => {
    it('zeigt laufende Abfragen mit Bereich, Frist und Antworten und getrennt davon abgeschlossene ohne Bearbeiten', () => {
        render(
            <AvailabilityRequestList
                ministries={[music]}
                requests={[
                    { request: request('q1', 'Musik April', '2026-03-20T20:00:00'), progress: { complete: 3, total: 8 } },
                    { request: request('q2', 'Musik Februar', '2026-02-10T20:00:00', '2026-02-15T10:00:00') },
                ]}
            />
        )

        const running = screen.getByRole('table', { name: 'Laufende Abfragen' })
        expect(columnsOf(running)).toEqual(['Abfrage', 'Bereich', 'Frist', 'Antworten', 'Bearbeiten'])
        const [runningRow, ...otherRunningRows] = bodyRowsOf(running)
        expect(otherRunningRows).toHaveLength(0)
        expect(within(runningRow).getByRole('rowheader').textContent).toBe('Musik April')
        const [ministry, deadline, answers, edit] = within(runningRow).getAllByRole('cell')
        expect(ministry.textContent).toBe('Musik')
        expect(deadline.textContent).toContain('Fr., 20. März 2026, 20:00 Uhr')
        expect(within(answers).getByText('3 von 8 vollständig')).toBeTruthy()
        expect(answers.textContent).not.toContain('Antworten')
        expect(within(edit).getByRole('button', { name: 'Musik April bearbeiten' }).getAttribute('href')).toBe('/abfragen/q1/bearbeiten')

        const closed = screen.getByRole('table', { name: 'Abgeschlossene Abfragen' })
        expect(columnsOf(closed)).toEqual(['Abfrage', 'Bereich', 'Frist'])
        const [closedRow] = bodyRowsOf(closed)
        expect(within(closedRow).getByRole('link', { name: 'Musik Februar' }).getAttribute('href')).toBe('/abfragen/q2')
        expect(within(closedRow).getAllByRole('cell')).toHaveLength(2)
        expect(within(closed).queryByRole('button')).toBeNull()
    })

    it('nennt den Stand der Antworten unbekannt, wenn er nicht geladen werden konnte', () => {
        render(<AvailabilityRequestList ministries={[music]} requests={[{ request: request('q1', 'Musik April', '2026-03-20T20:00:00') }]} />)

        expect(screen.getByRole('cell', { name: 'Unbekannt' }).textContent).toBe('Antworten: Unbekannt')
    })

    it('zeigt ohne Abfragen zwei leere Zustände', () => {
        render(<AvailabilityRequestList ministries={[]} requests={[]} />)

        expect(screen.queryByRole('table')).toBeNull()
        expect(screen.getByText('Keine laufenden Abfragen.')).toBeTruthy()
        expect(screen.getByText('Keine abgeschlossenen Abfragen.')).toBeTruthy()
    })
})
