const fillClassByToken: Record<string, string> = {
    primary: 'fill-primary',
    schlussstein: 'fill-schlussstein',
    mauer: 'fill-mauer',
    tor: 'fill-tor',
}

// drawings.json liefert Token-Namen als beliebige Zeichenketten, deshalb prüft erst diese Stelle sie
export function drawingFillClass(token: string) {
    const fillClass = fillClassByToken[token]
    if (fillClass === undefined) throw new Error(`Für den Farbtoken ${token} aus drawings.json fehlt die Klasse`)
    return fillClass
}
