import type { Meta, StoryObj } from '@storybook/react-vite'
import { AnchoredPanel } from '@repo/ui/components/AnchoredPanel'

const meta = { title: 'Bausteine/AnchoredPanel', component: AnchoredPanel } satisfies Meta<typeof AnchoredPanel>

export default meta

const panel = (asSheet: boolean) => (
    <AnchoredPanel label="Familiengottesdienst" asSheet={asSheet} anchor={() => document.body} returnFocusTo={() => null} onClose={() => {}}>
        <h2 className="text-xl">Familiengottesdienst</h2>
        <p>Sonntag, 17. Januar 2027, 10:00 bis 11:30 Uhr</p>
    </AnchoredPanel>
)

export const Popover: StoryObj = { render: () => panel(false) }

export const Blatt: StoryObj = { render: () => panel(true) }
