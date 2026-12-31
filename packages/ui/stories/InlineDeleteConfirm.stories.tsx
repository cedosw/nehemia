import type { Meta, StoryObj } from '@storybook/react-vite'
import { InlineDeleteConfirm } from '@repo/ui/components/InlineDeleteConfirm'

const meta = { title: 'Bausteine/InlineDeleteConfirm', component: InlineDeleteConfirm } satisfies Meta<typeof InlineDeleteConfirm>

export default meta

export const Hell: StoryObj<typeof meta> = { args: { subject: 'Veranstaltung Gottesdienst', onConfirm: () => {}, onCancel: () => {} } }

export const Dunkel: StoryObj<typeof meta> = { ...Hell, globals: { theme: 'dark' } }
