import type { Meta, StoryObj } from '@storybook/react-vite'
import { EventColorPreview } from '@repo/ui/components/EventColorPreview'
import { calendarChipVariant } from '@repo/ui/lib/calendarColors'
import type { CalendarColor } from '@repo/ui/lib/calendarEvent'

const meta = { title: 'Bausteine/EventColorPreview', component: EventColorPreview } satisfies Meta<typeof EventColorPreview>

export default meta

const concert = { id: 'konzert', title: 'Konzert', start: '2026-01-04T10:00', end: '2026-01-04T11:30', location: 'Gemeindesaal' }
const retreat = { id: 'freizeit', title: 'Konzert', start: '2026-01-03T10:00', end: '2026-01-04T14:00' }

export const Farben: StoryObj = {
    render: () => (
        <div className="space-y-2 p-4">
            {(Object.keys(calendarChipVariant) as CalendarColor[]).map((color) => (
                <EventColorPreview key={color} event={{ ...concert, color }} multiDayEvent={{ ...retreat, color }} />
            ))}
        </div>
    ),
}
