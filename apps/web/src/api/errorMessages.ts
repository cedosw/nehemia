export const generalErrorMessage = 'Das hat nicht geklappt. Bitte später erneut versuchen.'

export const forbiddenCode = 'KEINE_BERECHTIGUNG'

const messagesByCode: Record<string, string> = {
    NICHT_GEFUNDEN: 'Der Eintrag wurde nicht gefunden.',
    UNGUELTIGE_ANFRAGE: 'Die Eingaben sind ungültig.',
    [forbiddenCode]: 'Dafür fehlt dir die Berechtigung.',
    NUTZER_GESPERRT: 'Der Zugang ist gesperrt.',
    KONFLIKT: 'Der Eintrag wurde zwischenzeitlich geändert.',
    BEREICH_HAT_ROLLEN: 'Der Bereich hat noch Rollen.',
    BEREICH_EXISTIERT_BEREITS: 'Einen Bereich mit diesem Namen gibt es schon.',
    ROLLE_IN_VERWENDUNG: 'Die Rolle ist Personen oder Diensteinteilungen zugeordnet.',
    ROLLE_EXISTIERT_BEREITS: 'Eine Rolle mit diesem Namen gibt es in diesem Bereich schon.',
    DIENSTEINTEILUNG_EXISTIERT_BEREITS: 'Die Person ist für diese Rolle bei der Veranstaltung schon eingeteilt.',
    LINK_UNGUELTIG: 'Dieser Link ist nicht mehr gültig. Frag bei deinem Planer nach einem neuen.',
    ABFRAGE_ABGESCHLOSSEN: 'Diese Abfrage ist abgeschlossen.',
    ZEITRAUM_ZU_LANG: 'Der Zeitraum darf höchstens ein Jahr lang sein.',
}

export function errorMessageFor(code: string | undefined) {
    return (code !== undefined && messagesByCode[code]) || generalErrorMessage
}
