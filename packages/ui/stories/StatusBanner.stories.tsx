import type { Meta, StoryObj } from '@storybook/react-vite'
import { StatusBanner } from '@repo/ui/components/StatusBanner'

const meta = { title: 'Bausteine/StatusBanner', component: StatusBanner } satisfies Meta<typeof StatusBanner>

export default meta

export const Offen: StoryObj = {
    render: () => (
        <div className="max-w-sm p-4">
            <StatusBanner variant="offen">
                <p className="font-medium">Noch 2 Termine offen</p>
                <p className="text-sm">Jede Antwort wird sofort gespeichert.</p>
            </StatusBanner>
        </div>
    ),
}

export const Erledigt: StoryObj = {
    render: () => (
        <div className="max-w-sm p-4">
            <StatusBanner variant="erledigt">
                <p className="font-medium">Alles beantwortet</p>
            </StatusBanner>
        </div>
    ),
}
