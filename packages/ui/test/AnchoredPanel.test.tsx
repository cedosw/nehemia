import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { AnchoredPanel } from '@repo/ui/components/AnchoredPanel'

describe('AnchoredPanel', () => {
    it.each([false, true])('zeigt den Inhalt als benannten Dialog und schließt mit Escape (als Blatt: %s)', (asSheet) => {
        const onClose = vi.fn()
        render(
            <AnchoredPanel label="Gottesdienst" asSheet={asSheet} anchor={() => null} returnFocusTo={() => null} onClose={onClose}>
                <button type="button">Bearbeiten</button>
            </AnchoredPanel>
        )

        expect(screen.getByRole('dialog', { name: 'Gottesdienst' })).toBeTruthy()

        fireEvent.keyDown(screen.getByRole('button', { name: 'Bearbeiten' }), { key: 'Escape' })

        expect(onClose).toHaveBeenCalledOnce()
    })
})
