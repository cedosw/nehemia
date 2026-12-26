import type { Meta, StoryObj } from '@storybook/react-vite'
import { ChoicePill } from '@repo/ui/components/ChoicePill'

const meta = { title: 'Bausteine/ChoicePill', component: ChoicePill } satisfies Meta<typeof ChoicePill>

export default meta

export const Kontrollkaestchen: StoryObj = {
    render: () => (
        <fieldset className="flex flex-wrap gap-2 p-4">
            <legend className="sr-only">Rollen</legend>
            <ChoicePill type="checkbox" defaultChecked>
                Piano
            </ChoicePill>
            <ChoicePill type="checkbox">Gesang</ChoicePill>
            <ChoicePill type="checkbox" disabled>
                Schlagzeug
            </ChoicePill>
        </fieldset>
    ),
}

export const Optionsfeld: StoryObj = {
    render: () => (
        <fieldset className="flex flex-wrap gap-2 p-4">
            <legend className="sr-only">Berechtigung</legend>
            <ChoicePill type="radio" name="berechtigung" defaultChecked>
                Bereich planen
            </ChoicePill>
            <ChoicePill type="radio" name="berechtigung">
                Nehemia verwalten
            </ChoicePill>
        </fieldset>
    ),
}
