import type { Meta, StoryObj } from '@storybook/react-vite'
import { WallBackdrop } from '@repo/ui/components/WallBackdrop'

const meta = { title: 'Bausteine/WallBackdrop', component: WallBackdrop } satisfies Meta<typeof WallBackdrop>

export default meta

export const Standard: StoryObj = { render: () => <WallBackdrop /> }
