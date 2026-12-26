import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createRef } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { ConfirmDialog } from '@repo/ui/components/ConfirmDialog'

describe('ConfirmDialog', () => {
    it('schließt sich nach dem Bestätigen und gibt den Fokus an den auslösenden Knopf zurück', async () => {
        const user = userEvent.setup()
        const onConfirm = vi.fn()
        render(<ConfirmDialog triggerLabel="Widerrufen" title="Link widerrufen?" description="Der Link wird ungültig." confirmLabel="Ja, widerrufen" onConfirm={onConfirm} />)
        const trigger = screen.getByRole('button', { name: 'Widerrufen' })

        await user.click(trigger)
        await user.click(screen.getByRole('button', { name: 'Ja, widerrufen' }))

        await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
        await waitFor(() => expect(document.activeElement).toBe(trigger))
        expect(onConfirm).toHaveBeenCalledOnce()
    })

    it('fokussiert das Ziel nach dem Bestätigen, ohne die Seite zu scrollen', async () => {
        const user = userEvent.setup()
        const heading = createRef<HTMLHeadingElement>()
        render(
            <>
                <h2 ref={heading} tabIndex={-1}>
                    Link
                </h2>
                <ConfirmDialog triggerLabel="Widerrufen" title="Link widerrufen?" description="Der Link wird ungültig." confirmLabel="Ja, widerrufen" onConfirm={vi.fn()} focusAfterConfirm={heading} />
            </>,
        )
        const focusTarget = vi.spyOn(heading.current!, 'focus')

        await user.click(screen.getByRole('button', { name: 'Widerrufen' }))
        await user.click(screen.getByRole('button', { name: 'Ja, widerrufen' }))

        await waitFor(() => expect(document.activeElement).toBe(heading.current))
        expect(focusTarget.mock.calls).toEqual([[{ preventScroll: true }]])
    })
})
