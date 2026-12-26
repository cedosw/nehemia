import type { Meta, StoryObj } from '@storybook/react-vite'
import { Notice } from '@repo/ui/components/Notice'

const meta = { title: 'Bausteine/Notice', component: Notice } satisfies Meta<typeof Notice>

export default meta

const notice = (variant: 'info' | 'warnung' | 'fehler', text: string): StoryObj => ({
    render: () => (
        <div className="max-w-md p-4">
            <Notice variant={variant}>{text}</Notice>
        </div>
    ),
})

export const Info: StoryObj = notice('info', 'Abgeschlossen. Verfügbarkeiten sind eingefroren.')
export const Warnung: StoryObj = notice('warnung', 'Die Pflichtrolle Leitung ist nicht besetzt.')
export const Fehler: StoryObj = notice('fehler', 'Die Seite konnte nicht geladen werden.')
