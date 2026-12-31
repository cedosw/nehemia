import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { CalendarMiniMonth } from '@repo/ui/components/CalendarMiniMonth'

const meta = { title: 'Bausteine/CalendarMiniMonth', component: CalendarMiniMonth } satisfies Meta<typeof CalendarMiniMonth>

export default meta

function Example() {
    const [month, setMonth] = useState('2027-01')
    const [selected, setSelected] = useState('2027-01-10')

    return (
        <div className="p-4">
            <CalendarMiniMonth month={month} today="2026-12-30" selected={selected} onMonthChange={setMonth} onSelectDay={setSelected} />
        </div>
    )
}

export const Januar: StoryObj = {
    render: () => <Example />,
}

export const JanuarDunkel: StoryObj = { ...Januar, globals: { theme: 'dark' } }
