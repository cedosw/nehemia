import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { SegmentedControl } from '@repo/ui/components/SegmentedControl'

const meta = { title: 'Bausteine/SegmentedControl', component: SegmentedControl } satisfies Meta<typeof SegmentedControl>

export default meta

function Example() {
    const [value, setValue] = useState('monat')
    return (
        <div className="bg-saarwasser p-4">
            <SegmentedControl
                label="Ansicht"
                value={value}
                onChange={setValue}
                options={[
                    { value: 'tag', label: 'Tag' },
                    { value: 'woche', label: 'Woche' },
                    { value: 'monat', label: 'Monat' },
                ]}
            />
        </div>
    )
}

export const Hell: StoryObj = { render: () => <Example /> }

export const Dunkel: StoryObj = { ...Hell, globals: { theme: 'dark' } }
