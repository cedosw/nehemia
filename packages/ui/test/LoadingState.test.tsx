import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { LoadingState } from '@repo/ui/components/LoadingState'

describe('LoadingState', () => {
    it('ist als Text für Screenreader vorhanden', () => {
        render(<LoadingState />)

        expect(screen.getByRole('status').textContent).toBe('Wird geladen …')
    })
})
