import { employeeErrorMessage } from '@repo/availability'
import type { ApiFailure } from '@/api/deviceApi'

const deviceInvalidMessage = 'Dieses Gerät ist nicht mehr angemeldet. Öffne deinen persönlichen Link noch einmal.'

export const noConnectionMessage = 'Keine Verbindung zum Server. Prüfe dein Netz und versuch es noch einmal.'

export function isConnectionFailure(failure: ApiFailure) {
    return failure.status === 0
}

export function messageFor(failure: ApiFailure) {
    if (isConnectionFailure(failure)) return noConnectionMessage
    return failure.code === 'GERAET_UNGUELTIG' ? deviceInvalidMessage : employeeErrorMessage(failure.code)
}
