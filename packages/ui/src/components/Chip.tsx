import { cva, type VariantProps } from 'class-variance-authority'
import type { ComponentProps } from 'react'
import { calendarSurfaceClass } from '@repo/ui/lib/calendarColors'
import { cn } from '@repo/ui/lib/utils'

const chipVariants = cva('inline-flex max-w-full shrink-0 items-center gap-1 rounded-full font-medium [&_svg]:shrink-0', {
    variants: {
        variant: {
            erfolg: 'bg-erfolg text-erfolg-foreground',
            neutral: 'bg-muted text-foreground',
            warnung: 'bg-warnung text-warnung-foreground',
            rolle: 'bg-linde text-linde-foreground',
            salbei: calendarSurfaceClass.SALBEI,
            himmel: calendarSurfaceClass.HIMMEL,
            ton: calendarSurfaceClass.TON,
            honig: calendarSurfaceClass.HONIG,
            flieder: calendarSurfaceClass.FLIEDER,
            rose: calendarSurfaceClass.ROSE,
            lagune: calendarSurfaceClass.LAGUNE,
            stein: calendarSurfaceClass.STEIN,
        },
        size: {
            default: 'min-h-7 px-3 text-sm [&_svg]:size-4',
            sm: 'min-h-5 px-2 text-xs [&_svg]:size-3',
        },
    },
    defaultVariants: { variant: 'neutral', size: 'default' },
})

export function Chip({ variant, size, className, ...props }: ComponentProps<'span'> & VariantProps<typeof chipVariants>) {
    return <span data-slot="chip" className={cn(chipVariants({ variant, size }), className)} {...props} />
}
