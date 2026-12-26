import type { Meta, StoryObj } from '@storybook/react-vite'
import { Field } from '@repo/ui/components/Field'
import { SearchInput } from '@repo/ui/components/SearchInput'

const meta = { title: 'Bausteine/SearchInput', component: SearchInput } satisfies Meta<typeof SearchInput>

export default meta

export const Suchfeld: StoryObj = {
    render: () => (
        <div className="max-w-sm p-4">
            <Field label="Nach Name suchen">
                <SearchInput />
            </Field>
        </div>
    ),
}
