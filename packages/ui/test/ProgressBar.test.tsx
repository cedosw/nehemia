import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ProgressBar } from '@repo/ui/components/ProgressBar'

describe('ProgressBar', () => {
    it('versteckt den Balken vor Screenreadern, den Text daneben nicht', () => {
        const { container } = render(<ProgressBar value={4} max={6} label="4 von 6 beantwortet" />)

        const bar = container.querySelector('[style*="width"]')!
        expect(bar.closest('[aria-hidden="true"]')).not.toBeNull()
        expect(screen.getByText('4 von 6 beantwortet').closest('[aria-hidden="true"]')).toBeNull()
    })

    it.each([
        [3, 6, '50%'],
        [0, 0, '0%'],
        [8, 6, '100%'],
    ])('füllt bei %i von %i den Balken zu %s', (value, max, width) => {
        const { container } = render(<ProgressBar value={value} max={max} label="Stand" />)

        expect(container.querySelector<HTMLElement>('[style*="width"]')!.style.width).toBe(width)
    })
})
