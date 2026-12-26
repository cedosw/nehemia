import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { AnswerButtons } from '@repo/ui/components/AnswerButtons'

describe('AnswerButtons', () => {
    it('zeigt die Wahl mit Haken und Text, nicht nur mit Farbe', () => {
        render(<AnswerButtons aria-label="Verfügbarkeit" value="IF_NEEDED" onChange={() => {}} />)

        const selected = screen.getByRole('button', { name: 'Wenn nötig', pressed: true })
        expect(selected.querySelector('svg.lucide-check')).not.toBeNull()
        for (const name of ['Ja', 'Nein']) {
            expect(screen.getByRole('button', { name, pressed: false }).querySelector('svg')).toBeNull()
        }
    })

    it('meldet die gewählte Antwort', async () => {
        const onChange = vi.fn()
        render(<AnswerButtons aria-label="Verfügbarkeit" value={null} onChange={onChange} />)

        await userEvent.click(screen.getByRole('button', { name: 'Nein' }))

        expect(onChange).toHaveBeenCalledWith('NO')
    })
})
