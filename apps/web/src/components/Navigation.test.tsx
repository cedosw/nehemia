import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Navigation } from './Navigation'

function renderNavigation() {
    render(<Navigation userName="Test Planer" signOutAction={async () => {}} />)
}

describe('Navigation', () => {
    it('zeigt den Namen des angemeldeten Nutzers', () => {
        renderNavigation()

        expect(screen.getByText('Test Planer')).toBeDefined()
    })

    it('verlinkt die Planer-Seiten', () => {
        renderNavigation()

        const links = screen.getAllByRole('link').map((link) => [link.textContent, link.getAttribute('href')])

        expect(links).toEqual([
            ['Abfragen', '/abfragen'],
            ['Veranstaltungen', '/veranstaltungen'],
            ['Personen', '/personen'],
            ['Bereiche', '/bereiche'],
        ])
    })

    it('bietet Abmelden an', () => {
        renderNavigation()

        expect(screen.getByRole('button', { name: 'Abmelden' })).toBeDefined()
    })
})
