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
    ABFRAGE_ABGESCHLOSSEN: 'Diese Abfrage ist abgeschlossen.',
    EMAIL_ADRESSE_FEHLT: 'Die Person hat keine E-Mail-Adresse. Trage zuerst eine ein.',
    EMAIL_ADRESSE_VERGEBEN: 'Ein anderer Nutzer hat dieselbe E-Mail-Adresse. Trage bei der Person eine eigene ein.',
    EIGENE_VERWALTUNG_NICHT_ENTZIEHBAR: 'Dir selbst kannst du „Nehemia verwalten“ nicht entziehen.',
    KONTOZUGANG_NICHT_MOEGLICH: 'Dafür braucht die Person eine gespeicherte Berechtigung und darf weder gesperrt noch archiviert sein.',
    KONTOZUGANG_VORHANDEN: 'Die Anmeldung ist schon eingerichtet. Lade die Seite neu.',
    KONTOZUGANG_FEHLT: 'Die Person hat keine Anmeldung mehr. Richte sie neu ein.',
    KONTOZUGANG_ANDERWEITIG_VERGEBEN: 'Die Anmeldung mit dieser E-Mail-Adresse gehört schon einem anderen Nutzer.',
    KONTOZUGANG_ABGELEHNT: 'Keycloak lehnt die Anmeldung ab. Prüfe Name und E-Mail-Adresse der Person, auch auf Sonderzeichen, sonst den Eintrag in Keycloak.',
    KONTOZUGANG_DEAKTIVIERT: 'Die Anmeldung ist in Keycloak deaktiviert. Aktiviere sie zuerst dort.',
    EIGENES_PASSWORT_NICHT_ERSETZBAR: 'Dein eigenes Passwort kannst du hier nicht ersetzen.',
    ANMELDEDIENST_NICHT_ERREICHBAR: 'Der Anmeldedienst ist nicht erreichbar. Bitte später erneut versuchen.',
    VERANSTALTUNGSART_EXISTIERT: 'Eine Veranstaltungsart mit diesem Namen gibt es schon.',
    VERANSTALTUNGSART_IN_VERWENDUNG: 'Veranstaltungen haben diese Art. Archiviere sie stattdessen.',
    VERANSTALTUNGSART_ARCHIVIERT: 'Diese Veranstaltungsart ist archiviert. Wähle eine andere.',
    VERANSTALTUNGSART_IST_STANDARD: 'Die Standard-Art lässt sich weder archivieren noch löschen.',
    ZEITRAUM_ZU_LANG: 'Der Zeitraum darf höchstens ein Jahr lang sein.',
}

export function errorMessageFor(code: string | undefined) {
    return (code !== undefined && messagesByCode[code]) || generalErrorMessage
}
