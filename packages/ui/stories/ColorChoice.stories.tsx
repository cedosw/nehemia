import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { ColorChoice } from '@repo/ui/components/ColorChoice'
import { type EventColor, eventColors } from '@repo/ui/lib/eventColor'

const meta = { title: 'Bausteine/ColorChoice', component: ColorChoice } satisfies Meta<typeof ColorChoice>

export default meta

function Example() {
    const [value, setValue] = useState<EventColor>('ton')
    return (
        <div className="max-w-lg p-4">
            <ColorChoice legend="Farbe" name="farbe" options={eventColors.map((color) => ({ value: color, label: color, color }))} value={value} onChange={setValue} />
        </div>
    )
}

export const Farben: StoryObj = { render: () => <Example /> }
