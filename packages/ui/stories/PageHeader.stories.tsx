import type { Meta, StoryObj } from '@storybook/react-vite'
import { PageHeader } from '@repo/ui/components/PageHeader'
import { Button } from '@repo/ui/components/ui/button'

const meta = { title: 'Bausteine/PageHeader', component: PageHeader } satisfies Meta<typeof PageHeader>

export default meta

export const Wide: StoryObj = {
    render: () => (
        <PageHeader
            title="Anna Muster"
            backLink={<a href="#">Personen</a>}
            subtitle={<p>Musik: Piano, Gesang</p>}
            actions={<Button variant="outline">Abfrage abschließen</Button>}
        />
    ),
}

export const Compact: StoryObj = {
    render: () => <PageHeader variant="compact" title="Hallo Anna" homeLink={<a href="#" />} subtitle={<p>Deine Verfügbarkeit</p>} />,
}
