import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { SegmentedControl } from '@repo/ui/components/SegmentedControl'

const options = [
    { value: 'tag', label: 'Tag' },
    { value: 'monat', label: 'Monat' },
]

describe('SegmentedControl', () => {
    it('meldet die gewählte Ansicht über aria-pressed und die Wahl einer anderen', () => {
        const onChange = vi.fn()
        render(<SegmentedControl label="Ansicht" options={options} value="monat" onChange={onChange} />)

        expect(screen.getByRole('group', { name: 'Ansicht' })).toBeTruthy()
        expect(screen.getByRole('button', { name: 'Monat' }).getAttribute('aria-pressed')).toBe('true')
        expect(screen.getByRole('button', { name: 'Tag' }).getAttribute('aria-pressed')).toBe('false')

        fireEvent.click(screen.getByRole('button', { name: 'Tag' }))

        expect(onChange).toHaveBeenCalledWith('tag')
    })
})
