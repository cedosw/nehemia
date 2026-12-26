export type DrawingToken = 'primary' | 'schlussstein' | 'mauer' | 'tor' | 'bogenstein' | 'bogenstein-wechsel' | 'saarwasser'

const fillClassByToken: Record<DrawingToken, string> = { primary: 'fill-primary', schlussstein: 'fill-schlussstein', mauer: 'fill-mauer', tor: 'fill-tor', bogenstein: 'fill-bogenstein', 'bogenstein-wechsel': 'fill-bogenstein-wechsel', saarwasser: 'fill-saarwasser' }

export function drawingFillClass(token: DrawingToken) {
    return fillClassByToken[token]
}
