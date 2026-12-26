import type { Meta, StoryObj } from '@storybook/react-vite'
import { Textarea } from '@repo/ui/components/ui/textarea'

const meta = { title: 'shadcn/Textarea', component: Textarea } satisfies Meta<typeof Textarea>

export default meta

export const Zustaende: StoryObj<typeof meta> = {
    render: () => (
        <div className="max-w-sm space-y-3 p-4">
            <Textarea aria-label="Leer" placeholder="Kommentar" />
            <Textarea aria-label="Ausgefüllt" defaultValue="Ich komme etwas später." />
            <Textarea aria-label="Deaktiviert" defaultValue="Ich komme etwas später." disabled />
        </div>
    ),
}
