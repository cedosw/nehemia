import drawings from '@repo/design-tokens/drawings'
import { drawingFillClass } from '@/components/ui/drawingFill'
import { FillPath, FillRect } from '@/components/ui/tokenSvg'

function GateStones({ stoneColor = 'primary' }: { stoneColor?: string }) {
    const fillClass = (color: string) => drawingFillClass(color === 'primary' ? stoneColor : color)
    return (
        <>
            {drawings.gate.arches.map((arch) => (
                <FillPath key={arch.d} d={arch.d} className={fillClass(arch.color)} />
            ))}
            {drawings.gate.rects.map(({ color, ...stone }) => (
                <FillRect key={`${stone.x} ${stone.y}`} {...stone} className={fillClass(color)} />
            ))}
        </>
    )
}

export { GateStones }
