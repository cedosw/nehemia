import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { GateFrame } from '@repo/ui/components/GateFrame'

describe('GateFrame', () => {
    it('zeigt den Inhalt als Hauptbereich im Tor', () => {
        render(<GateFrame>Inhalt</GateFrame>)

        expect(screen.getByRole('main').textContent).toBe('Inhalt')
    })

    it('verbirgt Mauer und Tor vor Screenreadern', () => {
        const { container } = render(<GateFrame>Inhalt</GateFrame>)

        const drawings = [...container.querySelectorAll('svg')]
        expect(drawings.length).toBeGreaterThan(0)
        expect(drawings.every((drawing) => drawing.closest('[aria-hidden="true"]'))).toBe(true)
    })
})
