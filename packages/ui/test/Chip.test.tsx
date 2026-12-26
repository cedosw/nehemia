import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Chip } from '@repo/ui/components/Chip'

describe('Chip', () => {
    it('zeigt seinen Status als Text und ist nicht anklickbar', () => {
        render(<Chip variant="erfolg">Gültig</Chip>)

        expect(screen.getByText('Gültig').tagName).toBe('SPAN')
        expect(screen.queryByRole('button')).toBeNull()
    })
})
