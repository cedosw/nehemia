import type { Meta, StoryObj } from '@storybook/react-vite'
import { Chip } from '@repo/ui/components/Chip'
import { Initials } from '@repo/ui/components/Initials'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableRowName } from '@repo/ui/components/Table'

const meta = { title: 'Bausteine/Table', component: Table } satisfies Meta<typeof Table>

export default meta

export const Personen: StoryObj = {
    render: () => (
        <div className="p-4">
            <Table aria-label="Personen">
                <TableHeader>
                    <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead>Rollen</TableHead>
                        <TableHead>Link</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {['Anna Muster', 'Bernd Beispiel'].map((name) => (
                        <TableRow key={name}>
                            <TableRowName
                                link={<a href="#">{name}</a>}
                                media={<Initials firstName={name.split(' ')[0]} lastName={name.split(' ')[1]} seed={name} />}
                                description="name@example.org"
                            />
                            <TableCell label="Rollen">Piano, Gesang</TableCell>
                            <TableCell>
                                <Chip variant="erfolg">Gültig</Chip>
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    ),
}
