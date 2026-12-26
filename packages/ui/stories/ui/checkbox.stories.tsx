import type { Meta, StoryObj } from '@storybook/react-vite'
import { Checkbox } from '@repo/ui/components/ui/checkbox'

const meta = { title: 'shadcn/Checkbox', component: Checkbox } satisfies Meta<typeof Checkbox>

export default meta

export const Zustaende: StoryObj<typeof meta> = {
    render: () => (
        <div className="space-y-2 p-4">
            {[
                { label: 'nicht gewählt' },
                { label: 'gewählt', defaultChecked: true },
                { label: 'deaktiviert', disabled: true },
            ].map(({ label, ...props }) => (
                <label key={label} className="flex items-center gap-2 text-sm">
                    <Checkbox {...props} />
                    {label}
                </label>
            ))}
        </div>
    ),
}
