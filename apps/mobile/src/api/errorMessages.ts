import type { ApiFailure } from '@/api/deviceApi'

const messagesByCode: Record<string, string> = {
    LINK_UNGUELTIG: 'Dieser Link gilt nicht mehr. Frag den Planer nach einem neuen Link.',
    NUTZER_GESPERRT: 'Dein Zugang ist gesperrt. Melde dich beim Planer.',
}

export const noConnectionMessage = 'Keine Verbindung zum Server. Prüfe dein Netz und versuch es noch einmal.'
export const generalMessage = 'Das hat nicht geklappt. Versuch es später noch einmal.'

export function messageFor(failure: ApiFailure) {
    if (failure.status === 0) return noConnectionMessage
    return (failure.code !== undefined ? messagesByCode[failure.code] : undefined) ?? generalMessage
}
