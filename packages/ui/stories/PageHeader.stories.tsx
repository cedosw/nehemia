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

export const CompactMitRueckweg: StoryObj = {
    render: () => <PageHeader variant="compact" title="Musik im Mai" homeLink={<a href="#" />} backLink={<a href="#">Zurück</a>} />,
}

export const LangerTitel: StoryObj = {
    render: () => (
        <>
            <PageHeader title="Verfügbarkeitsabfragen" backLink={<a href="#">Personen</a>} />
            <PageHeader variant="compact" title="Verfügbarkeitsabfragen" />
        </>
    ),
}

export const Werkzeugleiste: StoryObj = {
    render: () => (
        <PageHeader
            title="Januar 2027"
            toolbar={{ leading: <Button variant="outline">Heute</Button>, trailing: <Button variant="ghost">Liste</Button> }}
        />
    ),
}
