import drawings from '@repo/design-tokens/drawings'
import { FillPath, FillRect } from '@/components/ui/tokenSvg'

const fillClassByToken: Record<string, string> = {
    primary: 'fill-primary',
    schlussstein: 'fill-schlussstein',
    tor: 'fill-tor',
}

function GateStones({ stoneColor = 'primary' }: { stoneColor?: string }) {
    const fillClass = (color: string) => fillClassByToken[color === 'primary' ? stoneColor : color]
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
