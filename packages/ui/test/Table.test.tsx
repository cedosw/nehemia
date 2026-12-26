import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableRowName } from '@repo/ui/components/Table'

describe('Table', () => {
    it('behält die Tabellensemantik und verlinkt den Namen der Zeile', () => {
        render(
            <Table aria-label="Personen">
                <TableHeader>
                    <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead>Rollen</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    <TableRow>
                        <TableRowName link={<a href="/personen/1">Anna Muster</a>} />
                        <TableCell label="Rollen">Piano</TableCell>
                    </TableRow>
                </TableBody>
            </Table>
        )

        const table = screen.getByRole('table', { name: 'Personen' })
        const rolesOf = (selector: string) => [...table.querySelectorAll(selector)].map((element) => element.getAttribute('role'))
        expect(table.getAttribute('role')).toBe('table')
        expect(rolesOf('thead, tbody')).toEqual(['rowgroup', 'rowgroup'])
        expect(rolesOf('tr')).toEqual(['row', 'row'])
        expect(rolesOf('thead th')).toEqual(['columnheader', 'columnheader'])
        expect(rolesOf('tbody th')).toEqual(['rowheader'])
        expect(rolesOf('td')).toEqual(['cell'])
        expect(screen.getByRole('rowheader', { name: 'Anna Muster' })).toBeDefined()
        expect(screen.getByRole('link', { name: 'Anna Muster' }).getAttribute('href')).toBe('/personen/1')
    })
})
