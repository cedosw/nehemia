import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { AssignmentPill, AssignmentRemoveButton } from '@repo/ui/components/AssignmentPill'

function renderPill(disabled: boolean, onRemove: () => void) {
    render(
        <ul>
            <AssignmentPill removeButton={<AssignmentRemoveButton aria-label="Leitung entfernen" disabled={disabled} onClick={onRemove} />}>Le</AssignmentPill>
        </ul>
    )
}

describe('AssignmentPill', () => {
    it('zeigt die Rolle und entfernt sie über einen benannten Knopf', () => {
        const onRemove = vi.fn()
        renderPill(false, onRemove)

        expect(screen.getByText('Le')).toBeTruthy()
        fireEvent.click(screen.getByRole('button', { name: 'Leitung entfernen' }))
        expect(onRemove).toHaveBeenCalledOnce()
    })

    it('entfernt nichts, solange der Knopf gesperrt ist', () => {
        const onRemove = vi.fn()
        renderPill(true, onRemove)

        const button = screen.getByRole<HTMLButtonElement>('button', { name: 'Leitung entfernen' })
        expect(button.disabled).toBe(true)
        fireEvent.click(button)
        expect(onRemove).not.toHaveBeenCalled()
    })

    it('hat ohne Entfernen-Knopf nichts zum Anklicken', () => {
        render(
            <ul>
                <AssignmentPill>+2</AssignmentPill>
            </ul>
        )

        expect(screen.getByRole('listitem').textContent).toBe('+2')
        expect(screen.queryByRole('button')).toBeNull()
    })
})
