import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ColorCheckbox } from '@repo/ui/components/ColorCheckbox'

describe('ColorCheckbox', () => {
    it('meldet den Zustand und lässt sich über den Namen umschalten', () => {
        const onCheckedChange = vi.fn()
        render(<ColorCheckbox label="Konzert" color="TON" checked onCheckedChange={onCheckedChange} />)

        expect(screen.getByRole('checkbox', { name: 'Konzert' }).getAttribute('aria-checked')).toBe('true')

        fireEvent.click(screen.getByText('Konzert'))

        expect(onCheckedChange).toHaveBeenCalledWith(false)
    })
})
