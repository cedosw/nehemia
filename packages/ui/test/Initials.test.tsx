import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Initials } from '@repo/ui/components/Initials'

describe('Initials', () => {
    it('zeigt die Anfangsbuchstaben als Schmuck', () => {
        render(<Initials firstName="änne" lastName="muster" seed="p1" />)

        expect(screen.getByText('ÄM').getAttribute('aria-hidden')).toBe('true')
    })

    it('gibt derselben Person immer dieselbe Farbe und nutzt alle drei Flächen', () => {
        render(
            <>
                {['a', 'a', 'b', 'c'].map((seed, index) => (
                    <Initials key={index} firstName="Anna" lastName="Muster" seed={seed} />
                ))}
            </>
        )

        const [first, again, second, third] = screen.getAllByText('AM').map((element) => element.className)
        expect(again).toBe(first)
        expect(new Set([first, second, third]).size).toBe(3)
    })
})
