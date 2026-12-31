import type { Meta, StoryObj } from '@storybook/react-vite'
import { CalendarTimeGrid } from '@repo/ui/components/CalendarTimeGrid'
import { exampleEvents } from './calendarExampleEvents'

const meta = { title: 'Bausteine/CalendarTimeGrid', component: CalendarTimeGrid } satisfies Meta<typeof CalendarTimeGrid>

export default meta

export const Woche: StoryObj = {
    render: () => (
        <div className="p-4">
            <CalendarTimeGrid view="week" date="2027-01-17" now="2027-01-17T11:45" events={exampleEvents} />
        </div>
    ),
}

export const WocheDunkel: StoryObj = { ...Woche, globals: { theme: 'dark' } }

export const Tag: StoryObj = {
    render: () => (
        <div className="p-4">
            <CalendarTimeGrid view="day" date="2027-01-17" now="2027-01-17T11:45" events={exampleEvents} />
        </div>
    ),
}

export const TagDunkel: StoryObj = { ...Tag, globals: { theme: 'dark' } }

export const UeberMitternacht: StoryObj = {
    render: () => (
        <div className="p-4">
            <CalendarTimeGrid view="week" date="2027-01-15" now="2027-01-15T11:45" events={exampleEvents} className="h-[80rem]" />
        </div>
    ),
}

export const UeberMitternachtDunkel: StoryObj = { ...UeberMitternacht, globals: { theme: 'dark' } }
