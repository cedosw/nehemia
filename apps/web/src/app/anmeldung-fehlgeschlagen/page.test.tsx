import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import AnmeldungFehlgeschlagenPage from './page'

describe('Seite „Anmeldung fehlgeschlagen“', () => {
    it('nennt den Fehler und bietet eine neue Anmeldung an', () => {
        render(<AnmeldungFehlgeschlagenPage />)

        expect(screen.getByRole('alert').textContent).toContain('Die Anmeldung hat nicht geklappt.')
        expect(screen.getByRole('button', { name: 'Erneut anmelden' }).getAttribute('href')).toBe('/anmelden')
        expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    })
})
