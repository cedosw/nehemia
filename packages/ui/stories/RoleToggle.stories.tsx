import type { Meta, StoryObj } from '@storybook/react-vite'
import { RoleToggle } from '@repo/ui/components/RoleToggle'

const meta = { title: 'Bausteine/RoleToggle', component: RoleToggle } satisfies Meta<typeof RoleToggle>

export default meta

export const Zustaende: StoryObj = {
    render: () => (
        <div className="flex flex-wrap gap-2 p-4">
            <RoleToggle pressed>Leitung</RoleToggle>
            <RoleToggle pressed={false}>Piano</RoleToggle>
            <RoleToggle pressed={false} subdued>
                Schlagzeug
            </RoleToggle>
        </div>
    ),
}
