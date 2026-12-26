import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ListCard } from '@repo/ui/components/ListCard'

describe('ListCard', () => {
    it('ist als ganze Karte der Link und hat den Titel als h2', () => {
        render(
            <ListCard link={<a href="/abfrage" />} title="Musik im Mai">
                bitte bis Sonntag
            </ListCard>
        )

        const link = screen.getByRole('link')
        expect(link.getAttribute('href')).toBe('/abfrage')
        expect(link.contains(screen.getByRole('heading', { level: 2, name: 'Musik im Mai' }))).toBe(true)
        expect(link.textContent).toContain('bitte bis Sonntag')
    })
})
