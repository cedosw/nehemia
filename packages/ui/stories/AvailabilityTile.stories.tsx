import type { Meta, StoryObj } from '@storybook/react-vite'
import { AvailabilityTag, AvailabilityTile, WarningSign } from '@repo/ui/components/AvailabilityTile'

const meta = { title: 'Bausteine/AvailabilityTile', component: AvailabilityTile } satisfies Meta<typeof AvailabilityTile>

export default meta

const answers = [
    ['yes', 'Ja'],
    ['ifNeeded', 'Wenn nötig'],
    ['no', 'Nein'],
    ['open', 'Offen'],
] as const

export const Antworten: StoryObj = {
    render: () => (
        <div className="flex flex-wrap gap-2 bg-card p-4">
            {answers.map(([tone, label]) => (
                <AvailabilityTile key={tone} tone={tone}>
                    <span className="flex justify-between">
                        {label}
                        {tone === 'no' && <WarningSign text="Leitung: eingeteilt trotz „nein“" />}
                    </span>
                    <AvailabilityTag tone={tone} className="self-start">
                        {label}
                    </AvailabilityTag>
                </AvailabilityTile>
            ))}
        </div>
    ),
}
