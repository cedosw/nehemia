import { X } from 'lucide-react'
import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@repo/ui/lib/utils'
import { Chip } from './Chip'

type Props = ComponentProps<'li'> & { removeButton?: ReactNode }

export function AssignmentPill({ removeButton, className, children, ...props }: Props) {
    return (
        <li data-slot="assignment-pill" className={cn('group/assignment flex', removeButton ? 'min-w-0' : 'shrink-0', className)} {...props}>
            <Chip size="sm" className="relative min-w-0 shrink gap-0 bg-primary font-semibold text-primary-foreground [@media(hover:none)]:has-[button]:pr-0 [@media(hover:none)]:has-[button]:pl-1.5">
                <span className="truncate">{children}</span>
                {removeButton}
            </Chip>
        </li>
    )
}

export function AssignmentRemoveButton({ className, ...props }: Omit<ComponentProps<'button'>, 'children' | 'type'>) {
    return (
        <button
            type="button"
            className={cn(
                'absolute inset-y-0 right-0 flex size-5 items-center justify-center rounded-full bg-primary opacity-0 outline-primary-foreground transition-opacity group-hover/assignment:opacity-100 focus-visible:-outline-offset-2 focus-visible:opacity-100 disabled:pointer-events-none [@media(hover:none)]:static [@media(hover:none)]:w-4 [@media(hover:none)]:shrink-0 [@media(hover:none)]:opacity-100',
                className
            )}
            {...props}
        >
            <X className="size-3" aria-hidden="true" />
        </button>
    )
}
