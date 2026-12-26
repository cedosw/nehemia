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
})
