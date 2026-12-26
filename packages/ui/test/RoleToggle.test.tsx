import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { RoleToggle } from '@repo/ui/components/RoleToggle'

describe('RoleToggle', () => {
    it.each([true, false])('meldet über aria-pressed, ob eingeteilt ist (%s)', (pressed) => {
        render(<RoleToggle pressed={pressed}>Leitung</RoleToggle>)

        expect(screen.getByRole('button', { name: 'Leitung' }).getAttribute('aria-pressed')).toBe(String(pressed))
    })
})
