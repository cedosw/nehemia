import { X } from 'lucide-react'
import type { ComponentProps } from 'react'
import { cn } from '@repo/ui/lib/utils'
import { Chip } from './Chip'

export function AssignmentPill({ className, children, ...props }: ComponentProps<'li'>) {
    return (
        <li data-slot="assignment-pill" className={cn('group/assignment flex shrink-0', className)} {...props}>
            <Chip size="sm" className="gap-0 bg-primary font-semibold text-primary-foreground has-[button]:pr-0">
                {children}
            </Chip>
        </li>
    )
}

export function AssignmentRemoveButton({ className, ...props }: Omit<ComponentProps<'button'>, 'children' | 'type'>) {
    return (
        <button
            type="button"
            className={cn(
                'flex size-5 items-center justify-center rounded-full opacity-0 outline-primary-foreground transition-opacity group-hover/assignment:opacity-100 focus-visible:-outline-offset-2 focus-visible:opacity-100 disabled:pointer-events-none [@media(hover:none)]:opacity-100',
                className
            )}
            {...props}
        >
            <X className="size-3" aria-hidden="true" />
        </button>
    )
}
