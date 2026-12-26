import { cn } from '@repo/ui/lib/utils'

const surfaces = ['bg-sandstein text-foreground', 'bg-ocker text-foreground', 'bg-linde text-linde-foreground']

function surfaceOf(seed: string) {
    const sumOfCharacterCodes = Array.from(seed).reduce((sum, character) => sum + character.codePointAt(0)!, 0)
    return surfaces[sumOfCharacterCodes % surfaces.length]
}

export function Initials({ firstName, lastName, seed }: { firstName: string; lastName: string; seed: string }) {
    const letters = [firstName, lastName].map((name) => Array.from(name.trim())[0] ?? '').join('')
    return (
        <span data-slot="initials" aria-hidden="true" className={cn('inline-flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold', surfaceOf(seed))}>
            {letters.toLocaleUpperCase('de')}
        </span>
    )
}
