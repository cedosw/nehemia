import type { Meta, StoryObj } from '@storybook/react-vite'
import { ProgressBar } from '@repo/ui/components/ProgressBar'

const meta = { title: 'Bausteine/ProgressBar', component: ProgressBar } satisfies Meta<typeof ProgressBar>

export default meta

export const Staende: StoryObj = {
    render: () => (
        <div className="max-w-sm space-y-4 p-4">
            {[0, 4, 6].map((answered) => (
                <ProgressBar key={answered} value={answered} max={6} label={`${answered} von 6 beantwortet`} />
            ))}
        </div>
    ),
}
