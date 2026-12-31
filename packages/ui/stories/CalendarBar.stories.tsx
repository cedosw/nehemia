import type { Meta, StoryObj } from '@storybook/react-vite'
import { CalendarBar } from '@repo/ui/components/CalendarBar'
import { layoutBars } from '@repo/ui/lib/calendarLayout'
import { weekOf } from '@repo/ui/lib/calendarTime'
import { exampleEvents } from './calendarExampleEvents'

const meta = { title: 'Bausteine/CalendarBar', component: CalendarBar } satisfies Meta<typeof CalendarBar>

export default meta

export const Woche: StoryObj = {
    render: () => (
        <div className="grid grid-cols-7 gap-y-0.5 bg-card p-4">
            {layoutBars(exampleEvents, weekOf('2027-01-11')).map((bar) => (
                <CalendarBar key={bar.event.id} bar={bar} />
            ))}
        </div>
    ),
}

export const WocheDunkel: StoryObj = { ...Woche, globals: { theme: 'dark' } }
