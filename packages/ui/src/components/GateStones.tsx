import type drawings from '@repo/design-tokens/drawings'
import { type DrawingToken, drawingFillClass } from '@repo/ui/lib/drawingFillClass'

export function GateStones({ drawing, primaryStoneToken = 'primary' }: { drawing: typeof drawings.gate; primaryStoneToken?: DrawingToken }) {
    const stoneFill = (token: string) => drawingFillClass(token === 'primary' ? primaryStoneToken : (token as DrawingToken))
    return (
        <>
            {drawing.arches.map((arch) => (
                <path key={arch.d} d={arch.d} className={stoneFill(arch.color)} />
            ))}
            {drawing.rects.map((rect) => (
                <rect key={`${rect.x} ${rect.y}`} x={rect.x} y={rect.y} width={rect.width} height={rect.height} className={stoneFill(rect.color)} />
            ))}
        </>
    )
}
