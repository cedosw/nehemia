import type { Meta, StoryObj } from '@storybook/react-vite'
import { EmptyState } from '@repo/ui/components/EmptyState'
import { Button } from '@repo/ui/components/ui/button'

const meta = { title: 'Bausteine/EmptyState', component: EmptyState } satisfies Meta<typeof EmptyState>

export default meta

export const OhneAktion: StoryObj = {
    render: () => <EmptyState>Gerade keine offene Abfrage.</EmptyState>,
}

export const MitAktion: StoryObj = {
    render: () => <EmptyState action={<Button>Person anlegen</Button>}>Noch keine Personen.</EmptyState>,
}
