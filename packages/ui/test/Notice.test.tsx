import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Notice } from '@repo/ui/components/Notice'

describe('Notice', () => {
    it('hat als Fehler die Rolle alert', () => {
        render(<Notice variant="fehler">Nicht geladen</Notice>)

        expect(screen.getByRole('alert').textContent).toBe('Nicht geladen')
    })

    it.each(['info', 'warnung'] as const)('unterbricht als %s nicht', (variant) => {
        render(<Notice variant={variant}>Abgeschlossen</Notice>)

        expect(screen.queryByRole('alert')).toBeNull()
    })
})
