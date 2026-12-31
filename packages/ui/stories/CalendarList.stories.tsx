import type { Meta, StoryObj } from '@storybook/react-vite'
import { CalendarList } from '@repo/ui/components/CalendarList'
import { exampleEvents } from './calendarExampleEvents'

const meta = { title: 'Bausteine/CalendarList', component: CalendarList } satisfies Meta<typeof CalendarList>

export default meta

export const Liste: StoryObj = {
    render: () => (
        <div className="p-4">
            <CalendarList events={exampleEvents} emptyText="Keine Veranstaltungen in diesem Monat." />
        </div>
    ),
}

export const ListeDunkel: StoryObj = { ...Liste, globals: { theme: 'dark' } }

export const SchmalesFenster: StoryObj = {
    render: () => (
        <div className="max-w-96 p-3">
            <CalendarList events={exampleEvents} emptyText="Keine Veranstaltungen in diesem Monat." />
        </div>
    ),
}

export const SchmalesFensterDunkel: StoryObj = { ...SchmalesFenster, globals: { theme: 'dark' } }

export const Leer: StoryObj = {
    render: () => (
        <div className="p-4">
            <CalendarList events={[]} emptyText="Keine Veranstaltungen in diesem Monat." />
        </div>
    ),
}

export const LeerDunkel: StoryObj = { ...Leer, globals: { theme: 'dark' } }
