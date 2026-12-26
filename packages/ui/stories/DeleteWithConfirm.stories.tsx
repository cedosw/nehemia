import type { Meta, StoryObj } from '@storybook/react-vite'
import { DeleteWithConfirm } from '@repo/ui/components/DeleteWithConfirm'

const meta = { title: 'Bausteine/DeleteWithConfirm', component: DeleteWithConfirm } satisfies Meta<typeof DeleteWithConfirm>

export default meta

export const Ausloeser: StoryObj = {
    render: () => (
        <div className="p-4">
            <DeleteWithConfirm subject="Gottesdienst" onConfirm={() => {}} />
        </div>
    ),
}

export const Symbolknopf: StoryObj = {
    render: () => (
        <div className="p-4">
            <DeleteWithConfirm subject="Gottesdienst" iconOnly onConfirm={() => {}} />
        </div>
    ),
}
