import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button } from '@repo/ui/components/ui/button'
import { Popover, PopoverContent, PopoverDescription, PopoverHeader, PopoverTitle, PopoverTrigger } from '@repo/ui/components/ui/popover'

const meta = { title: 'shadcn/Popover', component: Popover } satisfies Meta<typeof Popover>

export default meta

export const Offen: StoryObj<typeof meta> = {
    render: () => (
        <div className="p-4">
            <Popover defaultOpen>
                <PopoverTrigger render={<Button variant="outline" />}>Menü</PopoverTrigger>
                <PopoverContent align="start">
                    <PopoverHeader>
                        <PopoverTitle>Paula Planer</PopoverTitle>
                        <PopoverDescription>Angemeldet</PopoverDescription>
                    </PopoverHeader>
                </PopoverContent>
            </Popover>
        </div>
    ),
}
