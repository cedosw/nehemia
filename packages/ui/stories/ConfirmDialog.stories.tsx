import type { Meta, StoryObj } from '@storybook/react-vite'
import { ConfirmDialog } from '@repo/ui/components/ConfirmDialog'

const meta = { title: 'Bausteine/ConfirmDialog', component: ConfirmDialog } satisfies Meta<typeof ConfirmDialog>

export default meta

export const Ausloeser: StoryObj = {
    render: () => (
        <div className="flex gap-2 p-4">
            <ConfirmDialog triggerLabel="Sperren" title="Nutzer sperren?" description="Die Zugänge wirken bis zum Entsperren nicht." confirmLabel="Sperren" onConfirm={() => {}} />
            <ConfirmDialog triggerLabel="Archivieren" title="Nutzer archivieren?" description="Alle Zugänge werden widerrufen." confirmLabel="Archivieren" destructive onConfirm={() => {}} />
        </div>
    ),
}

export const Offen: StoryObj = {
    render: () => <ConfirmDialog open title="Link widerrufen?" description="Der Link wirkt danach nicht mehr." confirmLabel="Widerrufen" destructive onConfirm={() => {}} />,
}
