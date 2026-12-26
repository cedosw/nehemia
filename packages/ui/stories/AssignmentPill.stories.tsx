import type { Meta, StoryObj } from '@storybook/react-vite'
import { AssignmentPill, AssignmentRemoveButton } from '@repo/ui/components/AssignmentPill'

const meta = { title: 'Bausteine/AssignmentPill', component: AssignmentPill } satisfies Meta<typeof AssignmentPill>

export default meta

export const Rollen: StoryObj = {
    render: () => (
        <ul className="flex gap-1 p-4">
            <AssignmentPill>
                Le
                <AssignmentRemoveButton aria-label="Leitung entfernen" />
            </AssignmentPill>
            <AssignmentPill>+2</AssignmentPill>
        </ul>
    ),
}
