import type { Meta, StoryObj } from '@storybook/react-vite'
import { ErrorState } from '@repo/ui/components/ErrorState'

const meta = { title: 'Bausteine/ErrorState', component: ErrorState } satisfies Meta<typeof ErrorState>

export default meta

export const OhneErneutVersuchen: StoryObj = {
    render: () => (
        <div className="max-w-md p-4">
            <ErrorState>Dieser Link ist nicht mehr gültig.</ErrorState>
        </div>
    ),
}

export const MitErneutVersuchen: StoryObj = {
    render: () => (
        <div className="max-w-md p-4">
            <ErrorState onRetry={() => {}}>Die Seite konnte nicht geladen werden.</ErrorState>
        </div>
    ),
}
