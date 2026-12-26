import type { Meta, StoryObj } from '@storybook/react-vite'
import { Alert, AlertDescription, AlertTitle } from '@repo/ui/components/ui/alert'

const meta = { title: 'shadcn/Alert', component: Alert } satisfies Meta<typeof Alert>

export default meta

export const Varianten: StoryObj<typeof meta> = {
    render: () => (
        <div className="max-w-md space-y-3 p-4">
            <Alert>
                <AlertTitle>Gespeichert</AlertTitle>
                <AlertDescription>Die Änderungen sind übernommen.</AlertDescription>
            </Alert>
            <Alert variant="destructive">
                <AlertDescription>Die Seite konnte nicht geladen werden.</AlertDescription>
            </Alert>
        </div>
    ),
}
