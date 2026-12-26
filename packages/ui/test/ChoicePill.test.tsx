import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { ChoicePill } from '@repo/ui/components/ChoicePill'

describe('ChoicePill', () => {
    it('lässt sich als Kontrollkästchen mit der Tastatur wählen und abwählen', async () => {
        const user = userEvent.setup()
        render(<ChoicePill type="checkbox">Piano</ChoicePill>)
        const checkbox = screen.getByRole<HTMLInputElement>('checkbox', { name: 'Piano' })

        await user.tab()
        expect(document.activeElement).toBe(checkbox)
        await user.keyboard(' ')
        expect(checkbox.checked).toBe(true)
        await user.keyboard(' ')
        expect(checkbox.checked).toBe(false)
    })

    it('lässt sich als Optionsfeld mit den Pfeiltasten wechseln', async () => {
        const user = userEvent.setup()
        render(
            <>
                <ChoicePill type="radio" name="art" defaultChecked>
                    Bereich planen
                </ChoicePill>
                <ChoicePill type="radio" name="art">
                    Nehemia verwalten
                </ChoicePill>
            </>
        )

        await user.tab()
        expect(document.activeElement).toBe(screen.getByRole('radio', { name: 'Bereich planen' }))
        await user.keyboard('{ArrowRight}')

        const second = screen.getByRole<HTMLInputElement>('radio', { name: 'Nehemia verwalten' })
        expect(document.activeElement).toBe(second)
        expect(second.checked).toBe(true)
    })

    // jsdom rechnet kein CSS, deshalb prüft der Test die Klasse, die den Fokus an der Pille zeigt.
    it('zeigt den Fokus an der ganzen Pille', () => {
        render(<ChoicePill type="checkbox">Piano</ChoicePill>)

        expect(screen.getByRole('checkbox').closest('label')!.className).toContain('has-focus-visible:ring-3')
    })
})
