import type { Meta, StoryObj } from '@storybook/react-vite'
import { Check, Pause } from 'lucide-react'
import { Chip } from '@repo/ui/components/Chip'
import { calendarChipVariant } from '@repo/ui/lib/calendarColors'

const meta = { title: 'Bausteine/Chip', component: Chip } satisfies Meta<typeof Chip>

export default meta

export const Erfolg: StoryObj = {
    render: () => (
        <div className="flex gap-2 p-4">
            <Chip variant="erfolg">Gültig</Chip>
            <Chip variant="erfolg">
                <Check aria-hidden="true" />
                besetzt
            </Chip>
        </div>
    ),
}

export const Neutral: StoryObj = {
    render: () => (
        <div className="flex gap-2 p-4">
            <Chip variant="neutral">Kein Link</Chip>
            <Chip variant="neutral">eingeladen</Chip>
        </div>
    ),
}

export const Warnung: StoryObj = {
    render: () => (
        <div className="flex gap-2 p-4">
            <Chip variant="warnung">ohne Leitung</Chip>
            <Chip variant="warnung">
                <Pause aria-hidden="true" />
                pausiert bis 3. Mai
            </Chip>
        </div>
    ),
}

export const Rolle: StoryObj = {
    render: () => (
        <div className="flex gap-2 p-4">
            <Chip variant="rolle">Piano</Chip>
            <Chip variant="rolle">Gottesdienst</Chip>
        </div>
    ),
}

export const Veranstaltungsarten: StoryObj = {
    render: () => (
        <div className="flex flex-wrap gap-2 p-4">
            {Object.values(calendarChipVariant).map((color) => (
                <Chip key={color} variant={color}>
                    {color}
                </Chip>
            ))}
        </div>
    ),
}

export const Klein: StoryObj = {
    render: () => (
        <div className="flex gap-2 p-4">
            {(['erfolg', 'neutral', 'warnung', 'rolle'] as const).map((variant) => (
                <Chip key={variant} variant={variant} size="sm">
                    {variant}
                </Chip>
            ))}
        </div>
    ),
}
