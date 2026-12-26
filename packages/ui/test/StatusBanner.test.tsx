import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { StatusBanner } from '@repo/ui/components/StatusBanner'

describe('StatusBanner', () => {
    it('meldet den Stand der Ansicht als Status', () => {
        render(<StatusBanner variant="offen">Noch 2 Termine offen</StatusBanner>)

        expect(screen.getByRole('status').textContent).toBe('Noch 2 Termine offen')
    })
})
