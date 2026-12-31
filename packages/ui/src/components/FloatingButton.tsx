import type { ComponentProps, ReactNode } from 'react'
import { Button } from '@repo/ui/components/ui/button'
import { cn } from '@repo/ui/lib/utils'

export function FloatingButton({ label, children, className, ...props }: Omit<ComponentProps<typeof Button>, 'aria-label'> & { label: string; children: ReactNode }) {
    return (
        <Button aria-label={label} className={cn('fixed right-4 bottom-4 z-30 size-14 px-0 shadow-lg [&_svg]:size-6', className)} {...props}>
            {children}
        </Button>
    )
}
