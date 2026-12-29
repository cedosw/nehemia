import type { Meta, StoryObj } from '@storybook/react-vite'
import { BoxFrame } from '@repo/ui/components/BoxFrame'
import { Logo } from '@repo/ui/components/Logo'

const meta = { title: 'Bausteine/BoxFrame', component: BoxFrame } satisfies Meta<typeof BoxFrame>

export default meta

export const Standard: StoryObj = {
    render: () => (
        <BoxFrame>
            <div className="flex flex-col items-center gap-2">
                <Logo className="text-logo-lg" />
                <p className="text-muted-foreground">Gemeinde Musterstadt</p>
            </div>
        </BoxFrame>
    ),
}
