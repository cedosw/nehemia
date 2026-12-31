import type { Meta, StoryObj } from '@storybook/react-vite'
import { EventColorPreview } from '@repo/ui/components/EventColorPreview'
import { eventColors } from '@repo/ui/lib/eventColor'

const meta = { title: 'Bausteine/EventColorPreview', component: EventColorPreview } satisfies Meta<typeof EventColorPreview>

export default meta

export const Farben: StoryObj = {
    render: () => (
        <div className="space-y-2 p-4">
            {eventColors.map((color) => (
                <EventColorPreview key={color} color={color} name="Konzert" />
            ))}
        </div>
    ),
}
