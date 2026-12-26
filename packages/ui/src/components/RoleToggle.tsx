import type { ComponentProps } from 'react'
import { Button } from '@repo/ui/components/ui/button'
import { cn } from '@repo/ui/lib/utils'

type Props = Omit<ComponentProps<typeof Button>, 'variant' | 'size' | 'aria-pressed'> & {
    pressed: boolean
    subdued?: boolean
}

export function RoleToggle({ pressed, subdued, className, ...props }: Props) {
    return (
        <Button
            type="button"
            size="sm"
            variant={pressed ? 'default' : 'outline'}
            className={cn('h-auto min-h-7 max-w-full rounded-lg whitespace-normal', subdued && !pressed && 'text-muted-foreground', className)}
            aria-pressed={pressed}
            {...props}
        />
    )
}
