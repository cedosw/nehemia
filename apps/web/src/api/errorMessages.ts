export const generalErrorMessage = 'Das hat nicht geklappt. Bitte später erneut versuchen.'

const messagesByCode: Record<string, string> = {
    NICHT_GEFUNDEN: 'Der Eintrag wurde nicht gefunden.',
    UNGUELTIGE_ANFRAGE: 'Die Eingaben sind ungültig.',
    NUTZER_GESPERRT: 'Der Zugang ist gesperrt.',
    KONFLIKT: 'Der Eintrag wurde zwischenzeitlich geändert.',
    BEREICH_HAT_ROLLEN: 'Der Bereich hat noch Rollen und kann nicht gelöscht werden.',
    BEREICH_EXISTIERT_BEREITS: 'Einen Bereich mit diesem Namen gibt es schon.',
    ROLLE_IN_VERWENDUNG: 'Die Rolle ist noch in Verwendung und kann nicht gelöscht werden.',
    ROLLE_EXISTIERT_BEREITS: 'Eine Rolle mit diesem Namen gibt es in diesem Bereich schon.',
    DIENSTEINTEILUNG_EXISTIERT_BEREITS: 'Die Person ist für diese Rolle bei der Veranstaltung schon eingeteilt.',
}

export const forbiddenCode = 'KEINE_BERECHTIGUNG'

export function errorMessageFor(code: string | undefined) {
    return (code !== undefined && messagesByCode[code]) || generalErrorMessage
}
