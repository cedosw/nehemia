import type { ComponentProps } from 'react'
import { cn } from '@repo/ui/lib/utils'

export function PageContent({ className, ...props }: ComponentProps<'div'>) {
    return <div className={cn('mx-auto w-full max-w-(--page-width) px-4 pt-6 pb-10', className)} {...props} />
}
