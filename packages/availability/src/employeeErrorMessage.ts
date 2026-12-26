const messagesByCode: Record<string, string> = {
    LINK_UNGUELTIG: 'Dieser Link gilt nicht mehr. Frag den Planer nach einem neuen Link.',
    ABFRAGE_ABGESCHLOSSEN: 'Diese Abfrage ist abgeschlossen. Deine Antworten lassen sich nicht mehr ändern.',
    NUTZER_GESPERRT: 'Dein Zugang ist gesperrt. Melde dich beim Planer.',
}

export const generalEmployeeErrorMessage = 'Das hat nicht geklappt. Versuch es später noch einmal.'

export function employeeErrorMessage(code: string | undefined) {
    return (code !== undefined && messagesByCode[code]) || generalEmployeeErrorMessage
}
