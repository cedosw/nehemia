import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Field } from '@repo/ui/components/Field'
import { Input } from '@repo/ui/components/ui/input'
import { Select, SelectTrigger, SelectValue } from '@repo/ui/components/ui/select'
import { Textarea } from '@repo/ui/components/ui/textarea'

const controls = [
    ['Input', <Input key="input" />, 'textbox'],
    ['Textarea', <Textarea key="textarea" />, 'textbox'],
    [
        'Select',
        <Select key="select">
            <SelectTrigger aria-label="Feld">
                <SelectValue />
            </SelectTrigger>
        </Select>,
        'combobox',
    ],
] as const

describe('Field', () => {
    it.each(controls)('verknüpft die Fehlermeldung mit %s', (_name, control, role) => {
        render(
            <Field label="Feld" error="Bitte ausfüllen.">
                {control}
            </Field>
        )

        const field = screen.getByRole(role, { name: 'Feld' })
        const describedBy = field.getAttribute('aria-describedby')!
        expect(document.getElementById(describedBy)!.textContent).toBe('Bitte ausfüllen.')
        expect(field.getAttribute('aria-invalid')).toBe('true')
    })

    it('ist ohne Fehler nicht als ungültig markiert', () => {
        render(
            <Field label="Feld">
                <Input />
            </Field>
        )

        const field = screen.getByRole('textbox', { name: 'Feld' })
        expect(field.getAttribute('aria-invalid')).toBeNull()
        expect(field.getAttribute('aria-describedby')).toBeNull()
    })
})
