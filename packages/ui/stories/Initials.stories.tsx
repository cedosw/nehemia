import type { Meta, StoryObj } from '@storybook/react-vite'
import { Initials } from '@repo/ui/components/Initials'

const meta = { title: 'Bausteine/Initials', component: Initials } satisfies Meta<typeof Initials>

export default meta

export const Farben: StoryObj = {
    render: () => (
        <div className="flex gap-3 p-4">
            {['a', 'b', 'c'].map((seed) => (
                <Initials key={seed} firstName="Anna" lastName="Muster" seed={seed} />
            ))}
        </div>
    ),
}
