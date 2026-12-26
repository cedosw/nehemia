import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { DeleteWithConfirm } from '@repo/ui/components/DeleteWithConfirm'

describe('DeleteWithConfirm', () => {
    it('hat als Symbolknopf einen zugänglichen Namen und fragt vor dem Löschen zurück', async () => {
        const user = userEvent.setup()
        const onConfirm = vi.fn()
        render(<DeleteWithConfirm subject="Ostern" iconOnly onConfirm={onConfirm} />)
        const trigger = screen.getByRole('button', { name: 'Ostern löschen' })
        expect(trigger.textContent).toBe('')

        await user.click(trigger)
        expect(onConfirm).not.toHaveBeenCalled()
        await user.click(screen.getByRole('button', { name: 'Löschen' }))

        expect(onConfirm).toHaveBeenCalledOnce()
    })

    it('schließt sich nach dem Bestätigen und gibt den Fokus an den auslösenden Knopf zurück', async () => {
        const user = userEvent.setup()
        const onConfirm = vi.fn()
        render(<DeleteWithConfirm subject="Ostern" onConfirm={onConfirm} />)
        const trigger = screen.getByRole('button', { name: 'Ostern löschen' })

        await user.click(trigger)
        await user.click(screen.getByRole('button', { name: 'Löschen' }))

        await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
        await waitFor(() => expect(document.activeElement).toBe(trigger))
        expect(onConfirm).toHaveBeenCalledOnce()
    })
})
