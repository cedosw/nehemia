import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button } from '@repo/ui/components/ui/button'

const meta = { title: 'shadcn/Button', component: Button } satisfies Meta<typeof Button>

export default meta

const variants = ['default', 'outline', 'secondary', 'ghost', 'destructive', 'link'] as const
const sizes = ['xs', 'sm', 'default', 'lg'] as const

export const Varianten: StoryObj<typeof meta> = {
    render: () => (
        <div className="space-y-3 p-4">
            <div className="flex flex-wrap items-center gap-2">
                {variants.map((variant) => (
                    <Button key={variant} variant={variant}>
                        {variant}
                    </Button>
                ))}
                <Button disabled>deaktiviert</Button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
                {sizes.map((size) => (
                    <Button key={size} size={size}>
                        {size}
                    </Button>
                ))}
            </div>
        </div>
    ),
}
