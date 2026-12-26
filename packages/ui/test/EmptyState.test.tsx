import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { EmptyState } from '@repo/ui/components/EmptyState'

describe('EmptyState', () => {
    it('nennt den Grund und die nächste Aktion', () => {
        render(<EmptyState action={<button>Person anlegen</button>}>Noch keine Personen.</EmptyState>)

        expect(screen.getByText('Noch keine Personen.')).toBeDefined()
        expect(screen.getByRole('button', { name: 'Person anlegen' })).toBeDefined()
    })
})
