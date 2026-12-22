import type { PersonModel } from '@repo/api-client'
import type { LinkStatus } from './Personenliste'

export type Personenkanal = 'app' | 'email' | 'manuell'

export const personenkanalAnzeige: Record<Personenkanal, { symbol: string; label: string }> = {
    app: { symbol: '📱', label: 'Kanal: App' },
    email: { symbol: '✉', label: 'Kanal: E-Mail' },
    manuell: { symbol: '✋', label: 'Kanal: von Hand' },
}

export function personenkanal(person: PersonModel, linkStatus: LinkStatus, deviceCount: number): Personenkanal {
    if (deviceCount > 0) {
        return 'app'
    }
    return person.emailAddresses.length > 0 && linkStatus === 'gueltig' ? 'email' : 'manuell'
}
