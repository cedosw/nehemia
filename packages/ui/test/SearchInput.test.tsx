import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Field } from '@repo/ui/components/Field'
import { SearchInput } from '@repo/ui/components/SearchInput'

describe('SearchInput', () => {
    it('ist ein Suchfeld mit der Beschriftung des Feldes', () => {
        render(
            <Field label="Nach Name suchen">
                <SearchInput />
            </Field>
        )

        expect(screen.getByRole('searchbox', { name: 'Nach Name suchen' })).toBeDefined()
    })
})
