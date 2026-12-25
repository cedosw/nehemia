import drawings from '@repo/design-tokens/drawings'
import { FillPath, FillRect } from '@/components/ui/tokenSvg'

const fillClassByToken = {
    primary: 'fill-primary',
    schlussstein: 'fill-schlussstein',
    tor: 'fill-tor',
}

type StoneColor = keyof typeof fillClassByToken

function GateStones({ stoneColor = 'primary' }: { stoneColor?: StoneColor }) {
    const fillClass = (color: string) => fillClassByToken[color === 'primary' ? stoneColor : (color as StoneColor)]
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
