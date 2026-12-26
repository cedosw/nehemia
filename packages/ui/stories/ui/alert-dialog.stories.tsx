import type { Meta, StoryObj } from '@storybook/react-vite'
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@repo/ui/components/ui/alert-dialog'

const meta = { title: 'shadcn/AlertDialog', component: AlertDialog } satisfies Meta<typeof AlertDialog>

export default meta

export const Offen: StoryObj<typeof meta> = {
    render: () => (
        <AlertDialog defaultOpen>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Abfrage abschließen?</AlertDialogTitle>
                    <AlertDialogDescription>Danach kann niemand mehr antworten.</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>Abbrechen</AlertDialogCancel>
                    <AlertDialogAction>Abschließen</AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    ),
}
