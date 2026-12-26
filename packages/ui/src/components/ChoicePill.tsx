import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@repo/ui/lib/utils'

type Props = Omit<ComponentProps<'input'>, 'type' | 'children'> & {
    type: 'checkbox' | 'radio'
    children: ReactNode
}

export function ChoicePill({ children, className, ...props }: Props) {
    return (
        <label
            data-slot="choice-pill"
            className={cn(
                'inline-flex min-h-11 max-w-full cursor-pointer items-center gap-2 rounded-full border border-input bg-card px-4 text-base has-checked:border-primary has-checked:bg-linde has-disabled:cursor-not-allowed has-disabled:opacity-50 has-focus-visible:ring-3 has-focus-visible:ring-ring/50',
                className
            )}
        >
            <input className="size-4 shrink-0 accent-primary outline-none" {...props} />
            <span className="min-w-0">{children}</span>
        </label>
    )
}
