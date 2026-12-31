import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { ColorChoice } from '@repo/ui/components/ColorChoice'
import { calendarChipVariant } from '@repo/ui/lib/calendarColors'
import type { CalendarColor } from '@repo/ui/lib/calendarEvent'

const meta = { title: 'Bausteine/ColorChoice', component: ColorChoice } satisfies Meta<typeof ColorChoice>

export default meta

const options = (Object.keys(calendarChipVariant) as CalendarColor[]).map((value) => ({ value, label: calendarChipVariant[value] }))

function Example() {
    const [value, setValue] = useState<CalendarColor>('TON')
    return (
        <div className="max-w-lg p-4">
            <ColorChoice legend="Farbe" name="farbe" options={options} value={value} onChange={setValue} />
        </div>
    )
}

export const Farben: StoryObj = { render: () => <Example /> }
