import { describe, expect, it } from 'vitest'
import { employeeErrorMessage } from './employeeErrorMessage'

describe('employeeErrorMessage', () => {
    it.each([
        ['LINK_UNGUELTIG', 'Dieser Link gilt nicht mehr. Frag den Planer nach einem neuen Link.'],
        ['ABFRAGE_ABGESCHLOSSEN', 'Diese Abfrage ist abgeschlossen. Deine Antworten lassen sich nicht mehr ändern.'],
        ['NUTZER_GESPERRT', 'Dein Zugang ist gesperrt. Melde dich beim Planer.'],
        ['NICHT_GEFUNDEN', 'Das hat nicht geklappt. Versuch es später noch einmal.'],
        [undefined, 'Das hat nicht geklappt. Versuch es später noch einmal.'],
    ])('nennt zu %s den Text für Mitarbeiter', (code, message) => {
        expect(employeeErrorMessage(code)).toBe(message)
    })
})
