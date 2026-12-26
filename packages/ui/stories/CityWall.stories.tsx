import type { Meta, StoryObj } from '@storybook/react-vite'
import { CityWall } from '@repo/ui/components/CityWall'

const meta = { title: 'Bausteine/CityWall', component: CityWall } satisfies Meta<typeof CityWall>

export default meta

export const Standard: StoryObj<typeof meta> = {
    render: () => (
        <div className="relative h-44 overflow-hidden bg-saarwasser">
            <CityWall className="top-0 right-0 h-full w-[325px]" />
        </div>
    ),
}
