import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { type Theme, ThemeChoice } from '@repo/ui/components/ThemeChoice'

const meta = { title: 'Bausteine/ThemeChoice', component: ThemeChoice } satisfies Meta<typeof ThemeChoice>

export default meta

function Beispiel({ optionsClassName }: { optionsClassName?: string }) {
    const [theme, setTheme] = useState<Theme>('system')
    return (
        <div className="p-4">
            <ThemeChoice value={theme} onChange={setTheme} optionsClassName={optionsClassName} />
        </div>
    )
}

export const Nebeneinander: StoryObj = { render: () => <Beispiel /> }

export const Untereinander: StoryObj = { render: () => <Beispiel optionsClassName="flex-col items-stretch" /> }
