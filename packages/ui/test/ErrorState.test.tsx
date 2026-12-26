import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ErrorState } from '@repo/ui/components/ErrorState'

describe('ErrorState', () => {
    it('nennt den Grund als Fehlerhinweis ohne Knopf', () => {
        render(<ErrorState>Nicht geladen.</ErrorState>)

        expect(screen.getByRole('alert').textContent).toBe('Nicht geladen.')
        expect(screen.queryByRole('button')).toBeNull()
    })

    it('bietet an, es erneut zu versuchen', async () => {
        const onRetry = vi.fn()
        render(<ErrorState onRetry={onRetry}>Nicht geladen.</ErrorState>)

        await userEvent.click(screen.getByRole('button', { name: 'Erneut versuchen' }))

        expect(onRetry).toHaveBeenCalledOnce()
    })
})
