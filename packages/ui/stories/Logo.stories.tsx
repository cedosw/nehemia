import type { Meta, StoryObj } from '@storybook/react-vite'
import { Logo } from '@repo/ui/components/Logo'

const meta = { title: 'Bausteine/Logo', component: Logo } satisfies Meta<typeof Logo>

export default meta

export const Groessen: StoryObj<typeof meta> = {
    render: () => (
        <div className="space-y-4 p-4">
            <Logo className="block text-[26px]" />
            <Logo className="block text-[28px]" />
        </div>
    ),
}
