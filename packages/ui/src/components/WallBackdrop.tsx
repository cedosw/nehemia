import drawings from '@repo/design-tokens/drawings'
import { type ComponentProps, useId } from 'react'
import { cn } from '@repo/ui/lib/utils'

const { wallStone } = drawings

const narrowWallScale = 0.576

function Wall({ scale, className }: { scale: number; className: string }) {
    const patternId = useId()
    const width = wallStone.width * scale
    const height = wallStone.height * scale
    const pitch = { x: width + wallStone.gap * scale, y: height + wallStone.gap * scale }
    const stones = [
        [0, 0],
        [pitch.x / 2, pitch.y],
        [-pitch.x / 2, pitch.y],
    ]
    return (
        <svg aria-hidden="true" focusable="false" className={cn('pointer-events-none absolute inset-0 -z-10 h-full w-full', className)}>
            <pattern id={patternId} patternUnits="userSpaceOnUse" x="50%" y="100%" width={pitch.x} height={2 * pitch.y}>
                {stones.map(([x, y]) => (
                    <rect key={`${x} ${y}`} x={x} y={y} width={width} height={height} rx={wallStone.radius} className="fill-mauer" />
                ))}
            </pattern>
            <rect width="100%" height="100%" fill={`url(#${patternId})`} />
        </svg>
    )
}

/** Die Mauer über die ganze Seite, die sich die Rahmen der Anmeldung teilen. */
export function WallBackdrop({ className, children, ...props }: ComponentProps<'div'>) {
    return (
        <div className={cn('relative isolate flex min-h-dvh flex-col items-center overflow-hidden bg-saarwasser', className)} {...props}>
            <Wall scale={narrowWallScale} className="[mask-image:radial-gradient(ellipse_540px_1000px_at_50%_100%,black_37%,transparent)] sm:hidden" />
            <Wall scale={1} className="[mask-image:radial-gradient(ellipse_870px_1100px_at_50%_100%,black_36%,transparent)] max-sm:hidden" />
            {children}
        </div>
    )
}
