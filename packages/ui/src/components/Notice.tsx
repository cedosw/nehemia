import { CircleAlert, Info, TriangleAlert } from 'lucide-react'
import type { ComponentProps } from 'react'
import { cn } from '@repo/ui/lib/utils'

const variants = {
    info: { Icon: Info, className: 'border-transparent bg-ocker text-foreground', role: undefined },
    warnung: { Icon: TriangleAlert, className: 'border-transparent bg-warnung text-warnung-foreground', role: undefined },
    fehler: { Icon: CircleAlert, className: 'border-destructive bg-card text-destructive', role: 'alert' },
}

export function Notice({ variant = 'info', className, children, ...props }: ComponentProps<'div'> & { variant?: keyof typeof variants }) {
    const { Icon, className: variantClassName, role } = variants[variant]
    return (
        <div data-slot="notice" role={role} className={cn('flex gap-2 rounded-lg border px-3 py-2 text-sm', variantClassName, className)} {...props}>
            <Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            <div className="min-w-0 flex-1 space-y-2">{children}</div>
        </div>
    )
}
