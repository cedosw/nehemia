import type { Meta, StoryObj } from '@storybook/react-vite'
import { CalendarBar } from '@repo/ui/components/CalendarBar'
import { CalendarMovePreview } from '@repo/ui/components/CalendarMovePreview'
import { layoutBars } from '@repo/ui/lib/calendarLayout'
import { weekOf } from '@repo/ui/lib/calendarTime'
import { exampleEvents } from './calendarExampleEvents'

const meta = { title: 'Bausteine/CalendarMovePreview', component: CalendarMovePreview } satisfies Meta<typeof CalendarMovePreview>

export default meta

export const Balken: StoryObj = {
    render: () => (
        <div className="grid grid-cols-7 gap-y-0.5 bg-card p-4">
            {layoutBars(exampleEvents, weekOf('2027-01-11')).map((bar) => (
                <CalendarMovePreview key={bar.event.id}>{(className) => <CalendarBar bar={bar} className={className} />}</CalendarMovePreview>
            ))}
        </div>
    ),
}

export const BalkenDunkel: StoryObj = { ...Balken, globals: { theme: 'dark' } }
