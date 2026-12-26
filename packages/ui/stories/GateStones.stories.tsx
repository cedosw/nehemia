import type { Meta, StoryObj } from '@storybook/react-vite'
import drawings from '@repo/design-tokens/drawings'
import { GateStones } from '@repo/ui/components/GateStones'

const meta = { title: 'Bausteine/GateStones', component: GateStones } satisfies Meta<typeof GateStones>

export default meta

export const Standard: StoryObj = {
    render: () => (
        <div className="p-4">
            <svg viewBox={drawings.gate.viewBox} role="img" aria-label="Tor" className="size-32">
                <GateStones drawing={drawings.gate} />
            </svg>
        </div>
    ),
}
