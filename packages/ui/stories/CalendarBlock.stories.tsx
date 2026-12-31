import type { Meta, StoryObj } from '@storybook/react-vite'
import { CalendarBlock } from '@repo/ui/components/CalendarBlock'

const meta = { title: 'Bausteine/CalendarBlock', component: CalendarBlock } satisfies Meta<typeof CalendarBlock>

export default meta

const event = { id: 'konzert', title: 'Konzert', start: '2026-01-04T10:00', end: '2026-01-04T11:30', location: 'Gemeindesaal', color: 'TON' } as const

export const Dauern: StoryObj = {
    render: () => (
        <div className="flex items-start gap-2 p-4">
            <CalendarBlock event={event} minutes={30} className="h-6 w-40" />
            <CalendarBlock event={event} minutes={60} className="h-12 w-40" />
            <CalendarBlock event={event} minutes={90} className="h-18 w-40" />
            <CalendarBlock event={event} minutes={90} narrow className="h-18 w-20" />
        </div>
    ),
}
