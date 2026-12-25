import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Logo } from './Logo'

describe('Logo', () => {
    it('heißt „nehemia“ und verbirgt Tor und Schriftzug vor Screenreadern', () => {
        render(<Logo />)

        const logo = screen.getByRole('img', { name: 'nehemia' })

        expect([...logo.children].map((part) => part.getAttribute('aria-hidden'))).toEqual(['true', 'true'])
    })
})
