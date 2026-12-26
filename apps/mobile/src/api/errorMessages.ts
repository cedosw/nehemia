import type { ApiFailure } from '@/api/deviceApi'

const messagesByCode: Record<string, string> = {
    LINK_UNGUELTIG: 'Dieser Link gilt nicht mehr. Frag den Planer nach einem neuen Link.',
    ABFRAGE_ABGESCHLOSSEN: 'Diese Abfrage ist abgeschlossen. Deine Antworten lassen sich nicht mehr ändern.',
    GERAET_UNGUELTIG: 'Dieses Gerät ist nicht mehr angemeldet. Öffne deinen persönlichen Link noch einmal.',
    NUTZER_GESPERRT: 'Dein Zugang ist gesperrt. Melde dich beim Planer.',
}

export const noConnectionMessage = 'Keine Verbindung zum Server. Prüfe dein Netz und versuch es noch einmal.'
export const generalMessage = 'Das hat nicht geklappt. Versuch es später noch einmal.'

export function isConnectionFailure(failure: ApiFailure) {
    return failure.status === 0
}

export function messageFor(failure: ApiFailure) {
    if (isConnectionFailure(failure)) return noConnectionMessage
    return (failure.code !== undefined ? messagesByCode[failure.code] : undefined) ?? generalMessage
}
