import type drawings from '@repo/design-tokens/drawings'

const fillClassByToken: Record<string, string> = { primary: 'fill-primary', schlussstein: 'fill-schlussstein', mauer: 'fill-mauer', tor: 'fill-tor' }

export function fillClass(token: string) {
    return fillClassByToken[token]
}

export function Torsteine({ drawing, primaryStoneToken = 'primary' }: { drawing: typeof drawings.gate; primaryStoneToken?: string }) {
    const stoneFill = (token: string) => fillClass(token === 'primary' ? primaryStoneToken : token)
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
