const fillClassByToken: Record<string, string> = { primary: 'fill-primary', schlussstein: 'fill-schlussstein', mauer: 'fill-mauer', tor: 'fill-tor' }

export function drawingFillClass(token: string) {
    return fillClassByToken[token]
}
