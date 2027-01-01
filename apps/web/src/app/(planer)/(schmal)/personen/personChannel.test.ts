import type { PersonModel } from '@repo/api-client'
import { describe, expect, it } from 'vitest'
import { person } from '@/test/apiFixtures'
import { personChannel } from './personChannel'

const withEmail = person('p1', 'Anna', 'Muster', { emailAddresses: ['anna@example.org'] }) as unknown as PersonModel
const withoutEmail = person('p2', 'Ben', 'Beispiel') as unknown as PersonModel

describe('personenkanal', () => {
    it('ist App, wenn ein Gerät Push erlaubt', () => {
        expect(personChannel(withEmail, 'valid', true)).toBe('app')
    })

    it('zählt ein Gerät ohne Push-Erlaubnis wie kein Gerät', () => {
        expect(personChannel(withEmail, 'valid', false)).toBe('email')
    })

    it('ist manuell ohne E-Mail-Adresse oder ohne gültigen Link', () => {
        expect(personChannel(withoutEmail, 'valid', false)).toBe('manual')
        expect(personChannel(withEmail, 'none', false)).toBe('manual')
    })
})
