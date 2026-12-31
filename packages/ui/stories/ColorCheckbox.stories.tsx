import type { Meta, StoryObj } from '@storybook/react-vite'
import { ColorCheckbox } from '@repo/ui/components/ColorCheckbox'

const meta = { title: 'Bausteine/ColorCheckbox', component: ColorCheckbox } satisfies Meta<typeof ColorCheckbox>

export default meta

export const Hell: StoryObj = {
    render: () => (
        <div className="p-4">
            <ColorCheckbox label="Gottesdienst" color="SALBEI" checked onCheckedChange={() => {}} />
            <ColorCheckbox label="Konzert" color="TON" checked onCheckedChange={() => {}} />
            <ColorCheckbox label="Gebet" color="FLIEDER" checked={false} onCheckedChange={() => {}} />
        </div>
    ),
}

export const Dunkel: StoryObj = { ...Hell, globals: { theme: 'dark' } }
