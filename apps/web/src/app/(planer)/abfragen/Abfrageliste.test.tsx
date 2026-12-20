import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Abfrageliste } from './Abfrageliste'

const music = { id: 'm1', name: 'Musik', createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z' }

function request(id: string, title: string, deadline: string, closedAt: string | null = null) {
    return { id, ministryId: 'm1', title, deadline, createdAt: '2026-03-01T00:00:00', closedAt, eventIds: ['e1'] }
}

describe('Abfrageliste', () => {
    it('zeigt laufende Abfragen mit Bereich, Frist und Rücklauf und getrennt davon abgeschlossene ohne Bearbeiten', () => {
        render(
            <Abfrageliste
                ministries={[music]}
                requests={[
                    { request: request('q1', 'Musik April', '2026-03-20T20:00:00'), progress: { complete: 3, total: 8 } },
                    { request: request('q2', 'Musik Februar', '2026-02-10T20:00:00', '2026-02-15T10:00:00') },
                ]}
            />
        )

        const running = within(screen.getByRole('list', { name: 'Laufende Abfragen' })).getAllByRole('listitem')
        expect(running).toHaveLength(1)
        expect(running[0].textContent).toContain('Musik April')
        expect(running[0].textContent).toContain('Musik')
        expect(running[0].textContent).toContain('Frist Fr., 20. März 2026, 20:00 Uhr')
        expect(running[0].textContent).toContain('3 von 8 vollständig')
        expect(within(running[0]).getByRole('button', { name: 'Musik April bearbeiten' }).getAttribute('href')).toBe('/abfragen/q1/bearbeiten')

        const closed = within(screen.getByRole('list', { name: 'Abgeschlossene Abfragen' })).getAllByRole('listitem')
        expect(closed).toHaveLength(1)
        expect(closed[0].textContent).toContain('Musik Februar')
        expect(within(closed[0]).queryByRole('button', { name: /bearbeiten/ })).toBeNull()
        expect(within(closed[0]).getByRole('link', { name: 'Musik Februar' }).getAttribute('href')).toBe('/abfragen/q2')
    })
})
