import type { Meta, StoryObj } from '@storybook/react-vite'
import { Input } from '@repo/ui/components/ui/input'

const meta = { title: 'shadcn/Input', component: Input } satisfies Meta<typeof Input>

export default meta

export const Zustaende: StoryObj<typeof meta> = {
    render: () => (
        <div className="max-w-sm space-y-3 p-4">
            <Input aria-label="Leer" placeholder="Person suchen" />
            <Input aria-label="Ausgefüllt" defaultValue="Anna Muster" />
            <Input aria-label="Fehlerhaft" defaultValue="anna@" aria-invalid />
            <Input aria-label="Deaktiviert" defaultValue="Anna Muster" disabled />
        </div>
    ),
}
