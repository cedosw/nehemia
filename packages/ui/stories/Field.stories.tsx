import type { Meta, StoryObj } from '@storybook/react-vite'
import { Field } from '@repo/ui/components/Field'
import { Input } from '@repo/ui/components/ui/input'

const meta = { title: 'Bausteine/Field', component: Field } satisfies Meta<typeof Field>

export default meta

export const MitEingabefeld: StoryObj = {
    render: () => (
        <div className="max-w-sm p-4">
            <Field label="Vorname">
                <Input defaultValue="Anna" />
            </Field>
        </div>
    ),
}

export const MitFehlermeldung: StoryObj = {
    render: () => (
        <div className="max-w-sm p-4">
            <Field label="E-Mail-Adresse" error="Das ist keine E-Mail-Adresse.">
                <Input defaultValue="anna" />
            </Field>
        </div>
    ),
}
