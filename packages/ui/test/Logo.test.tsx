import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Logo } from '@repo/ui/components/Logo'

describe('Logo', () => {
    it('heißt „nehemia“', () => {
        render(<Logo />)

        expect(screen.getByRole('img', { name: 'nehemia' })).toBeDefined()
    })
})
