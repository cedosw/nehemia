import type { ComponentProps } from 'react'
import { Button } from '@repo/ui/components/ui/button'
import { cn } from '@repo/ui/lib/utils'

const stickyColumn = 'sticky left-0 z-10 bg-card text-left shadow-[1px_0_0] shadow-border'

export function MatrixTable({ className, ...props }: ComponentProps<'table'>) {
    return (
        <div data-slot="matrix-table" className="relative scroll-pl-36 overflow-x-auto rounded-xl border border-border bg-card md:scroll-pl-56">
            <table className={cn('w-full border-collapse text-sm wrap-normal', className)} {...props} />
        </div>
    )
}

export function MatrixHeadRow({ className, ...props }: ComponentProps<'tr'>) {
    return <tr className={cn('border-b border-border text-left align-bottom', className)} {...props} />
}

export function MatrixRow({ className, ...props }: ComponentProps<'tr'>) {
    return <tr className={cn('border-b border-border align-middle last:border-b-0', className)} {...props} />
}

export function MatrixCorner({ className, ...props }: ComponentProps<'th'>) {
    return <th scope="col" className={cn(stickyColumn, 'min-w-36 px-4 py-3 font-medium md:min-w-56', className)} {...props} />
}

export function MatrixRowName({ className, children, ...props }: ComponentProps<'th'>) {
    return (
        <th scope="row" className={cn(stickyColumn, 'px-3 py-1 font-normal', className)} {...props}>
            <div className="flex min-h-18 w-32 flex-col justify-center-safe overflow-hidden max-md:wrap-anywhere md:h-18 md:w-auto">{children}</div>
        </th>
    )
}

export function MatrixColumnHead({ className, ...props }: ComponentProps<'th'>) {
    return <th scope="col" className={cn('w-36 min-w-36 p-1 align-top font-normal', className)} {...props} />
}

export function MatrixColumnButton({ className, ...props }: ComponentProps<typeof Button>) {
    return <Button type="button" variant="ghost" className={cn('h-auto w-full flex-col items-start gap-1 rounded-lg px-2 py-2 text-left text-sm whitespace-normal [&_[data-slot=chip]_svg]:size-3!', className)} {...props} />
}

export function MatrixCell({ className, ...props }: ComponentProps<'td'>) {
    return <td className={cn('p-1', className)} {...props} />
}

export function MatrixSummaryHead({ className, ...props }: ComponentProps<'th'>) {
    return <th scope="col" className={cn('px-4 py-3 text-right font-medium', className)} {...props} />
}

export function MatrixSummaryCell({ className, ...props }: ComponentProps<'td'>) {
    return <td className={cn('px-4 py-1 text-right font-semibold', className)} {...props} />
}
