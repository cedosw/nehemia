import { commentOrNull, eventTitle } from './availability'

describe('Anmerkungen und Titel', () => {
    it('macht leere Anmerkungen zu null und schneidet Leerraum ab', () => {
        expect(commentOrNull('   ')).toBeNull()
        expect(commentOrNull(' bis 11 Uhr ')).toBe('bis 11 Uhr')
    })

    it('nimmt ohne Namen die Art als Titel', () => {
        expect(eventTitle({ name: null, type: 'Gottesdienst' })).toBe('Gottesdienst')
        expect(eventTitle({ name: 'Ostern', type: 'Gottesdienst' })).toBe('Ostern')
    })
})
