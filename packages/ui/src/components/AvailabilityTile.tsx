import { TriangleAlert } from 'lucide-react'
import type { ComponentProps } from 'react'
import { cn } from '@repo/ui/lib/utils'

const tones = {
    yes: 'border-transparent bg-verfuegbar-ja text-verfuegbar-ja-foreground',
    ifNeeded: 'border-transparent bg-verfuegbar-wenn-noetig text-verfuegbar-wenn-noetig-foreground',
    no: 'border-transparent bg-verfuegbar-nein text-verfuegbar-nein-foreground',
    open: 'border-dashed border-input text-muted-foreground',
}

export type AvailabilityTone = keyof typeof tones

type ToneProps = { tone: AvailabilityTone }

export function AvailabilityTile({ tone, className, ...props }: ComponentProps<'div'> & ToneProps) {
    return <div data-slot="availability-tile" className={cn('flex h-18 w-36 flex-col justify-between overflow-hidden rounded-lg border p-1 outline-ring has-[>button:focus-visible]:outline-2 has-[>button:focus-visible]:outline-offset-1', tones[tone], className)} {...props} />
}

export function AvailabilityTag({ tone, className, ...props }: ComponentProps<'span'> & ToneProps) {
    return <span data-slot="availability-tag" className={cn('inline-flex min-h-5 items-center rounded-full border px-2', tones[tone], className)} {...props} />
}

export function WarningSign({ text, className, ...props }: Omit<ComponentProps<'span'>, 'children'> & { text: string }) {
    return (
        <span data-slot="warning-sign" title={text} className={cn('flex shrink-0 rounded-sm bg-warnung p-0.5 text-warnung-foreground', className)} {...props}>
            <TriangleAlert className="size-3" aria-hidden="true" />
            <span className="sr-only">{text}</span>
        </span>
    )
}
