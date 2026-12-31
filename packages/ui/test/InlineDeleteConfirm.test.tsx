import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { InlineDeleteConfirm } from '@repo/ui/components/InlineDeleteConfirm'

describe('InlineDeleteConfirm', () => {
    it('fragt nach, beginnt auf „Abbrechen“ und meldet beide Antworten', () => {
        const onConfirm = vi.fn()
        const onCancel = vi.fn()
        render(<InlineDeleteConfirm subject="Veranstaltung Konzert" onConfirm={onConfirm} onCancel={onCancel} />)

        expect(screen.getByText('Veranstaltung Konzert löschen?')).toBeTruthy()
        expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Abbrechen' }))

        fireEvent.click(screen.getByRole('button', { name: 'Abbrechen' }))
        fireEvent.click(screen.getByRole('button', { name: 'Löschen' }))

        expect(onCancel).toHaveBeenCalledOnce()
        expect(onConfirm).toHaveBeenCalledOnce()
    })

    it('sperrt „Löschen“, solange gelöscht wird', () => {
        render(<InlineDeleteConfirm subject="Veranstaltung Konzert" isPending onConfirm={() => {}} onCancel={() => {}} />)

        expect(screen.getByRole('button', { name: 'Löschen' }).hasAttribute('disabled')).toBe(true)
    })
})
