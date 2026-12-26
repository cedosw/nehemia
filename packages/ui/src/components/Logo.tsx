import drawings from '@repo/design-tokens/drawings'
import { cn } from '@repo/ui/lib/utils'
import { GateStones } from './GateStones'

export function Logo({ className }: { className?: string }) {
    return (
        <span role="img" aria-label="nehemia" className={cn('font-heading leading-none font-extrabold tracking-[-0.01em] whitespace-nowrap text-foreground', className)}>
            <svg viewBox={drawings.gate.viewBox} aria-hidden="true" className="mr-[0.04em] inline size-[0.6em] align-baseline">
                <GateStones drawing={drawings.gate} />
            </svg>
            <span aria-hidden="true">ehemia</span>
        </span>
    )
}
