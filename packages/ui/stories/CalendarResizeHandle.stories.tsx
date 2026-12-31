import type { Meta, StoryObj } from '@storybook/react-vite'
import { CalendarBlock } from '@repo/ui/components/CalendarBlock'
import { CalendarResizeHandle } from '@repo/ui/components/CalendarResizeHandle'
import { exampleEvents } from './calendarExampleEvents'

const meta = { title: 'Bausteine/CalendarResizeHandle', component: CalendarResizeHandle } satisfies Meta<typeof CalendarResizeHandle>

export default meta

export const BeimDarueberfahren: StoryObj = {
    render: () => (
        <div className="bg-card p-4">
            <CalendarBlock event={exampleEvents[0]} minutes={90} className="group relative h-18 w-48">
                <CalendarResizeHandle edge="start" />
                <CalendarResizeHandle edge="end" />
            </CalendarBlock>
        </div>
    ),
}

export const BeimDarueberfahrenDunkel: StoryObj = { ...BeimDarueberfahren, globals: { theme: 'dark' } }
