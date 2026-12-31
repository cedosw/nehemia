import type { Meta, StoryObj } from '@storybook/react-vite'
import { Plus } from 'lucide-react'
import { FloatingButton } from '@repo/ui/components/FloatingButton'

const meta = { title: 'Bausteine/FloatingButton', component: FloatingButton } satisfies Meta<typeof FloatingButton>

export default meta

export const Hell: StoryObj = {
    render: () => (
        <FloatingButton label="Veranstaltung anlegen">
            <Plus aria-hidden="true" />
        </FloatingButton>
    ),
}

export const Dunkel: StoryObj = { ...Hell, globals: { theme: 'dark' } }
