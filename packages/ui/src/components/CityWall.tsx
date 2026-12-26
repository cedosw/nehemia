import drawings from '@repo/design-tokens/drawings'
import { useId } from 'react'
import { cn } from '@repo/ui/lib/utils'
import { type DrawingToken, drawingFillClass } from '@repo/ui/lib/drawingFillClass'
import { GateStones } from './GateStones'

const { viewBox, stone, stones, gateOpening, gate } = drawings.cityWall

const [, , viewBoxWidth, viewBoxHeight] = viewBox.split(' ').map(Number)

const repeatingRowsHeight = 50
const repetitionsAbove = 4
const heightAbove = repeatingRowsHeight * repetitionsAbove
const topRows = stones.filter((placed) => placed.y < repeatingRowsHeight)
const stonesAbove = Array.from({ length: repetitionsAbove }, (_, index) =>
    topRows.map((placed) => ({ ...placed, y: placed.y - repeatingRowsHeight * (index + 1) }))
).flat()

export function CityWall({ className, fillsHeight = false }: { className?: string; fillsHeight?: boolean }) {
    const maskId = useId()
    const top = fillsHeight ? -heightAbove : 0
    const height = viewBoxHeight - top
    return (
        <svg
            viewBox={`0 ${top} ${viewBoxWidth} ${height}`}
            preserveAspectRatio={fillsHeight ? 'xMaxYMax slice' : undefined}
            aria-hidden="true"
            focusable="false"
            className={cn('pointer-events-none absolute', className)}
        >
            <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y={top} width={viewBoxWidth} height={height}>
                <rect y={top} width={viewBoxWidth} height={height} fill="white" />
                <path d={gateOpening} fill="black" />
            </mask>
            <g mask={`url(#${maskId})`} className={drawingFillClass(stone.color as DrawingToken)}>
                {(fillsHeight ? [...stonesAbove, ...stones] : stones).map(({ x, y, opacity }) => (
                    <rect key={`${x} ${y}`} x={x} y={y} width={stone.width} height={stone.height} rx={stone.radius} fillOpacity={opacity} />
                ))}
            </g>
            <g transform={gate.transform} fillOpacity={gate.opacity}>
                <GateStones drawing={drawings.gate} primaryStoneToken={gate.color as DrawingToken} />
            </g>
        </svg>
    )
}
