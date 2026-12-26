import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { BoxFrame } from '@repo/ui/components/BoxFrame'

describe('BoxFrame', () => {
    it('zeigt den Inhalt als Hauptbereich in einer Karte', () => {
        const { container } = render(<BoxFrame>Inhalt</BoxFrame>)

        expect(screen.getByRole('main').textContent).toBe('Inhalt')
        expect(container.querySelector('main [data-slot="card"]')).not.toBeNull()
    })

    it('verbirgt die Mauer vor Screenreadern', () => {
        const { container } = render(<BoxFrame>Inhalt</BoxFrame>)

        const drawings = [...container.querySelectorAll('svg')]
        expect(drawings.length).toBeGreaterThan(0)
        expect(drawings.every((drawing) => drawing.closest('[aria-hidden="true"]'))).toBe(true)
    })
})
