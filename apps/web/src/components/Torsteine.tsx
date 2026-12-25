import type drawings from '@repo/design-tokens/drawings'
import { drawingFillClass } from './drawingFillClass'

export function Torsteine({ drawing, primaryStoneToken = 'primary' }: { drawing: typeof drawings.gate; primaryStoneToken?: string }) {
    const stoneFill = (token: string) => drawingFillClass(token === 'primary' ? primaryStoneToken : token)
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
