import type { Meta, StoryObj } from '@storybook/react-vite'
import { ListCard } from '@repo/ui/components/ListCard'

const meta = { title: 'Bausteine/ListCard', component: ListCard } satisfies Meta<typeof ListCard>

export default meta

export const Eintraege: StoryObj = {
    render: () => (
        <div className="max-w-sm space-y-3 p-4">
            <ListCard link={<a href="#" />} title="Musik im Mai">
                bitte bis So., 3. Mai 2026
            </ListCard>
            <ListCard link={<a href="#" />} title="Verfügbarkeitsabfragen" />
        </div>
    ),
}
