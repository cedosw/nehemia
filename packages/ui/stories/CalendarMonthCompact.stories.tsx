import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { CalendarMonthCompact } from '@repo/ui/components/CalendarMonthCompact'
import { exampleEvents } from './calendarExampleEvents'

const meta = { title: 'Bausteine/CalendarMonthCompact', component: CalendarMonthCompact } satisfies Meta<typeof CalendarMonthCompact>

export default meta

function Example() {
    const [selected, setSelected] = useState('2027-01-17')

    return (
        <div className="max-w-96 p-3">
            <CalendarMonthCompact
                month="2027-01"
                today="2026-12-30"
                selected={selected}
                events={exampleEvents}
                emptyText="Keine Veranstaltungen an diesem Tag."
                headingLevel={2}
                onSelectDay={setSelected}
            />
        </div>
    )
}

export const SchmalesFenster: StoryObj = {
    render: () => <Example />,
}

export const SchmalesFensterDunkel: StoryObj = { ...SchmalesFenster, globals: { theme: 'dark' } }
