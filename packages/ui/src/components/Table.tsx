import { cloneElement, type ComponentProps, type ReactElement, type ReactNode } from 'react'
import { cn } from '@repo/ui/lib/utils'

// Die Rollen stehen ausdrücklich da, weil Browser die Tabellensemantik verlieren, sobald Zeilen am Handy als Flexbox umbrechen.

export function Table({ className, ...props }: ComponentProps<'table'>) {
    return (
        <div data-slot="table" className="overflow-hidden rounded-xl border border-border bg-card">
            <table role="table" className={cn('block w-full border-collapse text-left text-sm md:table', className)} {...props} />
        </div>
    )
}

export function TableHeader({ className, ...props }: ComponentProps<'thead'>) {
    return <thead role="rowgroup" className={cn('sr-only md:not-sr-only md:table-header-group', className)} {...props} />
}

export function TableBody({ className, ...props }: ComponentProps<'tbody'>) {
    return <tbody role="rowgroup" className={cn('block md:table-row-group', className)} {...props} />
}

export function TableRow({ className, ...props }: ComponentProps<'tr'>) {
    return <tr role="row" className={cn('flex min-h-11 flex-wrap items-center gap-x-3 border-b border-border px-4 py-1 in-[tbody]:last:border-b-0 md:table-row md:p-0', className)} {...props} />
}

const cellClasses = 'min-w-0 max-w-full md:table-cell md:h-11 md:px-4 md:py-1 md:align-middle'

export function TableHead({ className, ...props }: ComponentProps<'th'>) {
    return <th role="columnheader" scope="col" className={cn(cellClasses, 'font-medium text-muted-foreground', className)} {...props} />
}

type TableRowNameProps = Omit<ComponentProps<'th'>, 'children'> & {
    link: ReactElement<{ className?: string }>
    media?: ReactNode
    description?: ReactNode
}

export function TableRowName({ link, media, description, className, ...props }: TableRowNameProps) {
    const name = cloneElement(link, { className: cn('inline-flex min-h-11 items-center text-primary underline-offset-4 hover:underline', link.props.className) })
    return (
        <th role="rowheader" scope="row" className={cn(cellClasses, 'basis-full font-medium', className)} {...props}>
            {media || description ? (
                <div className="flex items-center gap-3">
                    {media}
                    <div className="min-w-0">
                        {name}
                        {description && <div className="font-normal text-muted-foreground">{description}</div>}
                    </div>
                </div>
            ) : (
                name
            )}
        </th>
    )
}

export function TableCell({ label, className, children, ...props }: ComponentProps<'td'> & { label?: ReactNode }) {
    return (
        <td role="cell" className={cn(cellClasses, className)} {...props}>
            {label && (
                <span aria-hidden="true" className="text-muted-foreground md:hidden">
                    {label}:{' '}
                </span>
            )}
            {children}
        </td>
    )
}
