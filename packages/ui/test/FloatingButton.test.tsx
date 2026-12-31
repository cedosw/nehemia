import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { FloatingButton } from '@repo/ui/components/FloatingButton'

describe('FloatingButton', () => {
    it('ist ein Knopf mit zugänglichem Namen', () => {
        const onClick = vi.fn()
        render(
            <FloatingButton label="Veranstaltung anlegen" onClick={onClick}>
                <svg aria-hidden="true" />
            </FloatingButton>
        )

        fireEvent.click(screen.getByRole('button', { name: 'Veranstaltung anlegen' }))

        expect(onClick).toHaveBeenCalledOnce()
    })
})
