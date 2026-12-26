import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { type Theme, ThemeChoice } from '@repo/ui/components/ThemeChoice'

function ControlledChoice() {
    const [theme, setTheme] = useState<Theme>('system')
    return <ThemeChoice value={theme} onChange={setTheme} />
}

const radio = (name: string) => screen.getByRole<HTMLInputElement>('radio', { name })

describe('ThemeChoice', () => {
    it('ist eine Gruppe „Darstellung“ mit den drei Optionen', () => {
        render(<ControlledChoice />)

        expect(screen.getByRole('group', { name: 'Darstellung' })).toBeTruthy()
        expect(screen.getAllByRole('radio').map((input) => input.closest('label')!.textContent)).toEqual(['System', 'Hell', 'Dunkel'])
        expect(radio('System').checked).toBe(true)
    })

    it('lässt sich mit der Tastatur wechseln', async () => {
        const user = userEvent.setup()
        render(<ControlledChoice />)

        await user.tab()
        await user.keyboard('{ArrowRight}')

        expect(radio('Hell').checked).toBe(true)
        expect(document.activeElement).toBe(radio('Hell'))
    })
})
