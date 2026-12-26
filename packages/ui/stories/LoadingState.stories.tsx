import type { Meta, StoryObj } from '@storybook/react-vite'
import { LoadingState } from '@repo/ui/components/LoadingState'

const meta = { title: 'Bausteine/LoadingState', component: LoadingState } satisfies Meta<typeof LoadingState>

export default meta

export const Laden: StoryObj = {
    render: () => <LoadingState />,
}
