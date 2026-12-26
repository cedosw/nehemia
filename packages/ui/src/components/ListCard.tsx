import { ChevronRight } from 'lucide-react'
import { cloneElement, type ReactElement, type ReactNode } from 'react'
import { cn } from '@repo/ui/lib/utils'

type Props = {
    link: ReactElement<{ className?: string; children?: ReactNode }>
    title: ReactNode
    children?: ReactNode
}

export function ListCard({ link, title, children }: Props) {
    return cloneElement(link, {
        className: cn(
            'flex items-center gap-3 rounded-xl border border-border bg-card p-4 text-card-foreground outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 md:p-6',
            link.props.className
        ),
        children: (
            <>
                <div className="min-w-0 flex-1 space-y-1">
                    <h2 className="text-xl hyphens-auto">{title}</h2>
                    {children && <div className="text-sm text-muted-foreground">{children}</div>}
                </div>
                <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-primary" />
            </>
        ),
    })
}
