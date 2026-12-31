import { cva, type VariantProps } from 'class-variance-authority'
import type { ComponentProps } from 'react'
import { cn } from '@repo/ui/lib/utils'

const chipVariants = cva('inline-flex max-w-full shrink-0 items-center gap-1 rounded-full font-medium [&_svg]:shrink-0', {
    variants: {
        variant: {
            erfolg: 'bg-erfolg text-erfolg-foreground',
            neutral: 'bg-muted text-foreground',
            warnung: 'bg-warnung text-warnung-foreground',
            rolle: 'bg-linde text-linde-foreground',
            salbei: 'bg-veranstaltungsart-salbei text-veranstaltungsart-salbei-foreground',
            himmel: 'bg-veranstaltungsart-himmel text-veranstaltungsart-himmel-foreground',
            ton: 'bg-veranstaltungsart-ton text-veranstaltungsart-ton-foreground',
            honig: 'bg-veranstaltungsart-honig text-veranstaltungsart-honig-foreground',
            flieder: 'bg-veranstaltungsart-flieder text-veranstaltungsart-flieder-foreground',
            rose: 'bg-veranstaltungsart-rose text-veranstaltungsart-rose-foreground',
            lagune: 'bg-veranstaltungsart-lagune text-veranstaltungsart-lagune-foreground',
            stein: 'bg-veranstaltungsart-stein text-veranstaltungsart-stein-foreground',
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
