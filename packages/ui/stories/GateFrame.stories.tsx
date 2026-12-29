import type { Meta, StoryObj } from '@storybook/react-vite'
import { GateFrame } from '@repo/ui/components/GateFrame'
import { Logo } from '@repo/ui/components/Logo'

const meta = { title: 'Bausteine/GateFrame', component: GateFrame } satisfies Meta<typeof GateFrame>

export default meta

export const Standard: StoryObj = {
    render: () => (
        <GateFrame>
            <div className="flex flex-col items-center gap-2 pb-40">
                <Logo className="text-logo-lg" />
                <p className="text-muted-foreground">Gemeinde Musterstadt</p>
            </div>
        </GateFrame>
    ),
}
