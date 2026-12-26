import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button } from '@repo/ui/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@repo/ui/components/ui/dialog'

const meta = { title: 'shadcn/Dialog', component: Dialog } satisfies Meta<typeof Dialog>

export default meta

export const Offen: StoryObj<typeof meta> = {
    render: () => (
        <Dialog defaultOpen>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Sonntage anlegen</DialogTitle>
                    <DialogDescription>Für jeden Sonntag im Zeitraum entsteht eine Veranstaltung.</DialogDescription>
                </DialogHeader>
                <DialogFooter>
                    <DialogClose render={<Button variant="outline" />}>Abbrechen</DialogClose>
                    <Button>Anlegen</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    ),
}
