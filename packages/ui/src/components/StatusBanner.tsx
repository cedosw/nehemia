import type { ComponentProps } from 'react'
import { cn } from '@repo/ui/lib/utils'

const variantClasses = {
    offen: 'bg-primary text-primary-foreground',
    erledigt: 'bg-erfolg text-erfolg-foreground',
}

export function StatusBanner({ variant, className, ...props }: ComponentProps<'div'> & { variant: keyof typeof variantClasses }) {
    return <div data-slot="status-banner" data-variant={variant} role="status" className={cn('space-y-1 rounded-xl p-4', variantClasses[variant], className)} {...props} />
}
