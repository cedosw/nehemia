import type { Meta, StoryObj } from '@storybook/react-vite'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/components/ui/select'

const meta = { title: 'shadcn/Select', component: Select } satisfies Meta<typeof Select>

export default meta

export const Auswahl: StoryObj<typeof meta> = {
    render: () => (
        <div className="p-4">
            <Select defaultValue="Musik">
                <SelectTrigger aria-label="Bereich" className="w-64">
                    <SelectValue />
                </SelectTrigger>
                <SelectContent>
                    {['Musik', 'Technik', 'Kaffee'].map((ministry) => (
                        <SelectItem key={ministry} value={ministry}>
                            {ministry}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </div>
    ),
}
