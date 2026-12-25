import drawings from '@repo/design-tokens/drawings'
import { useId } from 'react'
import { cn } from '@/lib/utils'
import { drawingFillClass } from './drawingFillClass'
import { Torsteine } from './Torsteine'

const { viewBox, stone, stones, gateOpening, gate } = drawings.cityWall

export function Stadtmauer({ className }: { className?: string }) {
    const maskId = useId()
    return (
        <svg viewBox={viewBox} aria-hidden="true" focusable="false" className={cn('pointer-events-none absolute', className)}>
            <mask id={maskId}>
                <rect width="100%" height="100%" fill="white" />
                <path d={gateOpening} fill="black" />
            </mask>
            <g mask={`url(#${maskId})`} className={drawingFillClass(stone.color)}>
                {stones.map(({ x, y, opacity }) => (
                    <rect key={`${x} ${y}`} x={x} y={y} width={stone.width} height={stone.height} rx={stone.radius} fillOpacity={opacity} />
                ))}
            </g>
            <g transform={gate.transform} fillOpacity={gate.opacity}>
                <Torsteine drawing={drawings.gate} primaryStoneToken={gate.color} />
            </g>
        </svg>
    )
}
