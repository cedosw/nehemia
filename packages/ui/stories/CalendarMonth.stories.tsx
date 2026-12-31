import type { Meta, StoryObj } from '@storybook/react-vite'
import { CalendarMonth } from '@repo/ui/components/CalendarMonth'
import { exampleEvents, sixWeekExampleEvents } from './calendarExampleEvents'

const meta = { title: 'Bausteine/CalendarMonth', component: CalendarMonth } satisfies Meta<typeof CalendarMonth>

export default meta

export const MitWeiteren: StoryObj = {
    render: () => (
        <div className="p-4">
            <CalendarMonth month="2027-01" today="2026-12-30" events={exampleEvents} />
        </div>
    ),
}

export const MitWeiterenDunkel: StoryObj = { ...MitWeiteren, globals: { theme: 'dark' } }

export const SechsWochen: StoryObj = {
    render: () => (
        <div className="p-4">
            <CalendarMonth month="2027-08" today="2027-08-10" events={sixWeekExampleEvents} />
        </div>
    ),
}

export const SechsWochenDunkel: StoryObj = { ...SechsWochen, globals: { theme: 'dark' } }
