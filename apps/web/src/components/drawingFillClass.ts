export type DrawingToken = 'primary' | 'schlussstein' | 'mauer' | 'tor'

const fillClassByToken: Record<DrawingToken, string> = { primary: 'fill-primary', schlussstein: 'fill-schlussstein', mauer: 'fill-mauer', tor: 'fill-tor' }

export function drawingFillClass(token: DrawingToken) {
    return fillClassByToken[token]
}
