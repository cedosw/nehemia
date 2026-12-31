# api/

Verbindlich sind die automatisierten Regeln, nicht diese Datei: Architektur in `src/architectureTest/` (Konsist), Stil
über Spotless/ktlint und detekt. Begründung: `docs/adr/0001-api-architektur-feature-pakete.md`, Teststrategie:
`docs/adr/0002-teststrategie.md`.

## Befehle

- `./gradlew verify`: Format, detekt, Architektur, Unit-Tests, ohne Docker.
- `./gradlew integrationTest`: Integrationstests, braucht Docker.
- `./gradlew check`: alles, wie CI. Muss in der CI grün sein, bevor ein PR fertig ist. Ticket-Agenten lassen ihn lokal
  nicht laufen, sondern `verify` und die berührten Integrationstests (`.claude/skills/ticket/SKILL.md`, Schritt 7).
- `./gradlew spotlessApply`: Formatierung automatisch korrigieren.
- `./gradlew exportOpenApi`: schreibt `api/openapi.json` aus den Routen. Wer Routen, Request- oder Model-Typen ändert, führt
  ihn aus und committet `api/openapi.json` im selben PR. `OpenApiSpecIntegrationTest` schlägt sonst fehl.
- `./gradlew run`: Server auf Port 8000, braucht `docker compose up` im Repo-Root.

## Routing (Controller und Resources)

- Pfade über Ktor-`@Resource`-Klassen (`@Resource("/persons") class Persons`), Routen mit `get`, `post`, `put` und
  `delete` auf den typisierten Resources.
- Controller implementieren `app.nehemia.core.Controller` (`registerRoutes(route: Route)`) und `KoinComponent`, ihre
  Abhängigkeiten kommen über den Konstruktor. Eingetragen werden sie in `core/configureDependencyInjection.kt` mit
  `singleOf(::FooController) { bind<Controller>() }`.
- Payload mit `call.receive<FooRequest>()`, Antwort mit `call.respond(...)`. Fehlende Einträge bei `get` werden als
  `EntityNotFoundException` geworfen, Controller verwenden keinen Fehlerstatus außer als Argument von `describeJson` (Architekturtest).
- Anmeldung: `/api/v1/*` verlangt ein Keycloak-JWT (`core/configureAuthentication.kt`, Issuer aus `nehemia.auth.issuer`,
  Schlüssel aus dem JWKS des Issuers). `RequireAccountPermission` lässt nur Kontozugänge mit mindestens einer Berechtigung
  durch. Ausnahme: Controller mit `requireAnyPermission = false` (`CurrentUserController`, `GET /users/current` und `GET /users/current/second-factors`; dessen Authenticator-Apps liest die API mit der Kennung aus dem Token aus der Admin-API von Keycloak und gibt nur Kennung, Bezeichnung und Zeitpunkt weiter).
  Nur Access-Tokens (`typ` `Bearer`) des Clients aus `nehemia.auth.clientId` (`KEYCLOAK_CLIENT_ID`, lokal
  `nehemia-web`) werden angenommen, ID-Tokens und fremde Clients bekommen 401. Für Endpunkte eines Bereichs ruft der
  Controller zusätzlich `call.requirePlanningPermission(ministryId)` auf, Diensteinteilungen prüfen den Bereich ihrer Rolle, Personenrollen die Bereiche der hinzukommenden und wegfallenden Rollen.
  Schreibwege auf `/users`, Lesen und Setzen der Berechtigungen (`/persons/{personId}/permissions`), das Anlegen von Bereichen (`POST /ministries`) und das Pflegen der Veranstaltungsarten (`POST`, `PUT`, `DELETE /event-types`) verlangen alle Berechtigungen
  (`call.requireAllPermissions()`, nur Admins), Lesen reicht mit einer Berechtigung. `/openapi.json` ist bewusst ohne Anmeldung erreichbar.
  Archivieren (`status` `ARCHIVED` über `PUT /users/{id}`) widerruft in derselben Transaktion persönlichen Link und gebundene Geräte, löscht beide Arten von Berechtigungen und das Kalenderabo (`UserArchivedListener`, implementiert in `calendar`) und löst `keycloakId`, Zurückholen stellt nichts davon wieder her. `LOCKED` und `ARCHIVED` sind `isBlocked`. Der angemeldete Nutzer darf sich nicht selbst sperren oder archivieren (`409` `KONFLIKT`), sonst wäre der Admin ohne Rückweg ausgesperrt.
  `UserAccountResolver` (`user`) findet den Nutzer über `users.keycloak_id`, setzt `INVITED` auf `ACTIVE` und legt für
  `NEHEMIA_ADMIN_EMAIL` Person und Nutzer an. Admin ist, wer „Nehemia verwalten“ gespeichert hat (`administration_permissions`) oder wessen bestätigte E-Mail `NEHEMIA_ADMIN_EMAIL` ist (erster Admin, `SetupAdmin`). Berechtigungen werden bei jedem Aufruf gelesen, die Regel steht in `EffectivePermissions`.
  `PUT /persons/{personId}/permissions` setzt sie vollständig, legt bei der ersten den Nutzer an (`INVITED`) und setzt ohne gebundenes Konto `users.email` auf die erste E-Mail der Person (409 `EMAIL_ADRESSE_FEHLT`, `EMAIL_ADRESSE_VERGEBEN`, `EIGENE_VERWALTUNG_NICHT_ENTZIEHBAR`). Ein unbekannter Kontozugang wird nur bei bestätigter E-Mail an genau einen
  ungebundenen Nutzer mit gleicher E-Mail gebunden (haben mehrere dieselbe, zählt der einzige mit Berechtigung), und nur wenn dieser eine Berechtigung hat oder der Admin aus der Einrichtung ist (gesperrt:
  nie, 403 `NUTZER_GESPERRT`). Tests nutzen `TestTokens` (eigener Schlüssel, `nehemia.auth.publicKey`),
  `httpClient` meldet sich als Admin an, `httpClientWithToken(token)` als anderes Konto oder ohne Token.
- Kontozugang einrichten: `POST /persons/{personId}/account-access` und `…/temporary-password` (nur Admins,
  `AccountAccessService`). Die API meldet sich mit dem Client `nehemia-api` bei Keycloak an (`KeycloakClient`,
  `nehemia.keycloakAdmin`, Realm aus dem Issuer, intern unter `NEHEMIA_KEYCLOAK_URL`). Aufrufe an Keycloak laufen außerhalb
  von Transaktionen, `users.keycloak_id` wird erst als letzter Schritt gesetzt, damit ein erneuter Aufruf abgebrochene
  Versuche heilt. Gibt es das gebundene
  Konto in Keycloak nachweislich nicht mehr (404), ersetzt `account-access` die Bindung. Deaktivierte Konten werden
  weder übernommen noch bekommen sie ein Passwort (409 `KONTOZUGANG_DEAKTIVIERT`). Einrichten und Ersetzen laufen
  nacheinander (`AccountAccessLock`), wer zu lange wartet, bekommt 503. Passwörter werden nie gespeichert und weder Anfragen noch Antworten von Keycloak geloggt. Keycloak nicht
  erreichbar, zu langsam oder Zugang abgelehnt: 503 `ANMELDEDIENST_NICHT_ERREICHBAR`. Integrationstests nutzen
  `TestKeycloakServer`, die echten Rechte prüft `betrieb/ci/stack-pruefen.sh`.
- Persönlicher Link: Ein Controller mit `override val authentication = LINK_AUTHENTICATION` (`MeController`, Pfad
  `/me`) läuft hinter dem Bearer-Token des Links statt hinter dem JWT, `RequireLink` löst ihn über `LinkResolver`
  (`UserLinkResolver`) auf (`call.linkIdentity()`, 401 `LINK_UNGUELTIG`, 403 `NUTZER_GESPERRT`, erste Nutzung setzt
  `INVITED` auf `ACTIVE`). Ein gültiger Link-Token auf einem Endpunkt mit JWT antwortet 403 `KEINE_BERECHTIGUNG`
  (Challenge in `configureAuthentication.kt`). Gespeichert werden nur SHA-256-Hash und der mit AES-GCM verschlüsselte
  Link (`SecretToken` und `SecretLinkCipher` aus `core`, Schlüssel `NEHEMIA_LINK_KEY`, 32 Byte als Base64, Pflicht beim Start).
  Lässt sich ein gespeicherter Link nicht entschlüsseln (anderer Schlüssel), loggt die API einen Fehler und behandelt ihn beim Abrufen als nicht vorhanden. Der Token gilt weiter.
  Die Adresse der Web-App für `{url}/l/{token}` kommt aus `NEHEMIA_WEB_URL`. Erzeugen, Abrufen und Widerrufen eines Links
  dürfen der Admin und Planer mit „Bereich planen“ für mindestens einen Bereich, in dem die Person eine Rolle hat
  (`call.requirePlanningPermissionInAnyOf(ministryIds)`), eine Person ohne Rolle nur der Admin.
- Kalenderabo (`calendar`): `GET` und `POST /users/current/calendar-subscription` für Kontozugänge mit Berechtigung, `POST`
  ersetzt das Abo. Der iCal-Endpunkt `GET /calendar/{token}.ics` läuft ohne Anmeldung (`authentication = NO_AUTHENTICATION`), ist mit
  `.hide()` nicht Teil der Spec und antwortet in jedem Ablehnungsfall gleich mit 404. Gespeichert werden SHA-256-Hash und die
  wie der persönliche Link verschlüsselte Adresse. Die Antwort trägt `Cache-Control: private, max-age=300`. Ob der Nutzer noch Veranstaltungen sehen darf, prüft `CalendarAudience`
  bei jedem Abruf. Das Geheimnis darf in kein Log: `String.withoutSecrets()` kürzt den Pfad, `betrieb/caddy/Caddyfile`
  filtert ihn ebenso (`CALENDAR_FEED_PATH`, geprüft von `CaddySecretFilterTest`). `LAST-MODIFIED` setzt voraus, dass
  `EventRepository` `created_at` und `updated_at` in UTC schreibt. `X-WR-CALNAME` kommt aus `NEHEMIA_GEMEINDE_NAME`, sonst „Nehemia“.
- Die Spec deklariert unter `components.securitySchemes` `account` (JWT) und `link` (Link oder Gerätetoken). Alle `/me`-Endpunkte tragen `link`, `OpenApiSpecIntegrationTest` prüft das. Neue Anforderungen brauchen ein Schema.
- Gebundenes Gerät: `POST /me/devices` (nur mit Link) liefert einmalig den Gerätetoken (`device.<Base64-URL>`, gespeichert nur als
  Hash). Er gilt als Bearer auf allen `/me`-Endpunkten wie der Link (`LinkIdentity.deviceId`), ungültig oder widerrufen ist
  401 `GERAET_UNGUELTIG`. `PUT`/`DELETE /me/devices/current` verlangen ihn (`call.requireDevice()`). Ein neuer Link
  widerruft Geräte nur mit `signOutDevices=true` (Query-Parameter).
- Benachrichtigungen: `NotificationDispatcher` verschickt Mails über `MailSender` (SMTP, `NEHEMIA_SMTP_*`, siehe README) und
  schreibt jeden Versuch ins Versandprotokoll. Kanal ist Push (Expo Push Service, `PushSender`/`ExpoPushSender`, Token `NEHEMIA_EXPO_ACCESS_TOKEN`), wenn die Person mindestens ein nicht widerrufenes gebundenes Gerät mit Push-Token und Push-Erlaubnis hat (`BoundDevicePushRepository`), sonst E-Mail bei E-Mail-Adresse und gültigem persönlichem Link, sonst
  manuell (nichts wird verschickt). Geräte gesperrter oder archivierter Nutzer zählen nicht. Push gilt nur für Start und Erinnerungen, der persönliche Link geht immer per Mail (`NotificationContent.mailOnly`). Die Ticket-IDs der Antwort speichert die API je Gerät in `push_tickets` (`PushTicketRepository`). `PushReceiptService` fragt die Empfangsbestätigungen (Receipts) frühestens 15 Minuten nach dem Versand in Blöcken von höchstens 1000 IDs ab, setzt bei `DeviceNotRegistered` die Push-Erlaubnis des Geräts auf false (`PushDeliveryRecorder`, auch bei der direkten Antwort von Expo; die nächste Benachrichtigung geht per E-Mail) und löscht abgerufene sowie über 24 Stunden alte Ticket-IDs. Bei einem Fehler von Expo bleiben die IDs für den nächsten Lauf. Erreichbarkeit mehrerer Personen (E-Mail, gültiger Link, Push-Geräte) ermittelt `ReachabilityRepository` in fester Abfragezahl als reine Daten (`Reachability`). Die Kanalregel steht nur in `chooseChannel(reachability, pushAllowed)` (`availability`, liefert `ChannelChoice`). `AvailabilityPlanningRepository.getPlanningWithReachability` ermittelt die Erreichbarkeit einmal je Aufruf, `NotificationService` reicht sie als `NotificationRecipient` an `NotificationDispatcher` weiter, der nicht selbst nachfragt. Der Dispatcher sendet alle Push-Nachrichten eines Versands gebündelt, `ExpoPushSender` teilt sie in Anfragen mit höchstens 100 Nachrichten (schlägt eine Anfrage fehl, gelten ihre Geräte als nicht angenommen). Die Expo-Adresse ist eine Basis-URL (`NEHEMIA_EXPO_PUSH_BASE_URL`), daraus bildet die API `/push/send` und `/push/getReceipts`. Der Abruf der Receipts ist bei mehreren Instanzen idempotent: doppelt abgerufene Receipts schalten ein Gerät nur erneut ab und löschen die Ticket-IDs erneut. Der Push trägt den Titel der Abfrage, „Bitte bis {Frist}“ und die Daten `type=availabilityRequest` und `requestId`. Integrationstests nutzen `TestExpoServer` und die gemeinsamen Fabriken in `NotificationFixtures`. Versandfehler werden protokolliert und blockieren die Anfrage nicht. Start-Mails und Erinnerungen
  laufen im Hintergrund über einen Coroutine-Scope der Anwendung, `remind` antwortet mit den Zahlen aus dem
  Kanal, bevor verschickt ist. Nur `personal-link/send` sendet in der Anfrage. Integrationstests nutzen GreenMail (`TestMailServer`) und warten auf das Versandprotokoll.
  Zeitgesteuerte Erinnerungen: `NotificationScheduler` (ruft auch den Abruf der Receipts, gestartet in `Application.module`, Takt eine Minute) ruft `NotificationService.sendDueReminders(now)`. Fällig sind 20:00 Europe/Berlin am 7. und 1. Tag vor der Frist (`ReminderSchedule`), nachgeholt wird nur der letzte fällige Zeitpunkt vor der Frist. Die Doppelversand-Sperre ist `notifications.reminder_due_at` (eindeutig je Person und Abfrage). Vor dem Versand legt eine Instanz den Protokolleintrag mit `INSERT … ON CONFLICT DO NOTHING` an und verschickt nur, wenn sie ihn angelegt hat (so höchstens einmal, auch bei mehreren Instanzen und nach Neustart). Der Eintrag steht bis zum Ergebnis auf `FAILED` mit „Versand nicht abgeschlossen“. Integrationstests rufen `sendDueReminders` mit fester Uhrzeit über Koin auf.
- Fehler sind Problem Details nach RFC 9457 (`application/problem+json`, `ProblemDetailsModel`) mit stabilem `code`
  (`ProblemCode`: `NICHT_GEFUNDEN`, `UNGUELTIGE_ANFRAGE`, `METHODE_NICHT_ERLAUBT`, `MEDIENTYP_NICHT_UNTERSTUETZT`,
  `KONFLIKT`, `ZEITRAUM_ZU_LANG`, `NICHT_ANGEMELDET` und `LINK_UNGUELTIG` und `GERAET_UNGUELTIG` (401), `KEINE_BERECHTIGUNG` und `NUTZER_GESPERRT` (403),
  `INTERNER_FEHLER` und die Fachcodes `BEREICH_HAT_ROLLEN`,
  `BEREICH_EXISTIERT_BEREITS`, `ROLLE_IN_VERWENDUNG`, `ROLLE_EXISTIERT_BEREITS`, `DIENSTEINTEILUNG_EXISTIERT_BEREITS`, `ABFRAGE_ABGESCHLOSSEN`, `EMAIL_ADRESSE_FEHLT`, `EMAIL_ADRESSE_VERGEBEN`,
  `EIGENE_VERWALTUNG_NICHT_ENTZIEHBAR`, `KONTOZUGANG_NICHT_MOEGLICH`, `KONTOZUGANG_VORHANDEN`, `KONTOZUGANG_FEHLT`,
  `KONTOZUGANG_ANDERWEITIG_VERGEBEN`, `KONTOZUGANG_ABGELEHNT`, `KONTOZUGANG_DEAKTIVIERT`, `EIGENES_PASSWORT_NICHT_ERSETZBAR`,
  `VERANSTALTUNGSART_EXISTIERT`, `VERANSTALTUNGSART_IN_VERWENDUNG`, `VERANSTALTUNGSART_ARCHIVIERT`, `VERANSTALTUNGSART_IST_STANDARD`, alle 409, dazu
  `ANMELDEDIENST_NICHT_ERREICHBAR`, 503). Fachliche Fehler werfen
  Repositories und Controller als `ProblemException` aus `core` (`EntityNotFoundException` 404,
  `InvalidRequestException` 400, `ConflictException` 409), `core/configureExceptionHandling.kt` bildet sie zentral auf
  HTTP ab, ebenso unlesbare Anfragen (400), unbekannte Routen (404), falsche Methode (405), falschen Content-Type (415) und alle anderen Exceptions (500 ohne Exception-Text).
  Ein neuer Fehlerfall ergänzt höchstens einen `ProblemCode`. Controller fangen keine Exceptions ab. Verletzte interne
  Invarianten sind `error(...)` und bleiben 500.

- Zustand: `GET /health` (`core/configureHealth.kt`) liegt außerhalb von `/api/v1`, braucht keine Anmeldung, steht nicht in
  der OpenAPI-Spec und antwortet mit `HealthModel` (`version` aus `APPLICATION_VERSION`): `200`, wenn die Migrationen
  gelaufen sind und die Datenbank antwortet, sonst `503`.

## OpenAPI

- Die Spec kommt aus den Ktor-Routen (`core/configureDocumentation.kt`, ausgeliefert unter `GET /openapi.json`) und ist
  Quelle für den Client in `packages/api-client`.
- Jede Route bekommt direkt hinter ihrem Handler `.describeJson<Response>("operationId", …)` bzw.
  `.describeJson<Request, Response>("operationId", …)` (`core/describeJson.kt`). Die Fehlerstatus, die der Handler
  auslöst (z. B. `HttpStatusCode.NotFound`), stehen als weitere Argumente dabei. `400` (bei Request-Body) und `500`
  ergänzt `describeJson` selbst, alle Fehlerantworten verweisen auf `ProblemDetails`. Die `operationId` wird der
  Funktionsname im Client (`listPersons`, `createUser`).
- Der Compiler-Plugin von Ktor erkennt `@Resource`-Routen nicht von selbst, deshalb die ausdrückliche Beschreibung.
- Ausnahme ohne `describeJson`: Eine mit `.hide()` versteckte Route, die nur fehlende Pflichtparameter mit 400 statt 405
  beantwortet (`get<Events>`), gehört nicht in die Spec. Ebenso der iCal-Endpunkt des Kalenderabos, den nur
  Kalenderprogramme abrufen.

## Datenbank (Exposed)

- Tabellen sind `object`s, die von `app.nehemia.core.db.AbstractTable("table_name")` erben (Name snake_case, Plural).
  `Table` nur bei zusammengesetztem Primärschlüssel.
- Strukturierte Daten als `jsonb` mit `Json.Default`, Enums mit `enumerationByName`. Fremdschlüssel nennen `onDelete` und
  `onUpdate` ausdrücklich.
- Jede öffentliche Repository-Methode läuft vollständig in `transaction { … }`
  (`org.jetbrains.exposed.v1.jdbc.transactions.transaction`).
- Repositories nehmen `…Request` und geben `…Model` zurück, nie Exposed-Typen. Abbildung über private Erweiterungen:
  `private fun ResultRow.toPerson(): PersonModel` und
  `private fun PersonTable.mapRequestToStatement(statement: UpdateBuilder<*>, request: PersonRequest)`.
- Speichern mit `insertAndGetId`.
- Migrationen unter `src/main/resources/db/migration/` als `V<n>__<beschreibung_in_snake_case>.sql` (Flyway).
  `MigrationGeneratorMain` erzeugt den Entwurf aus den Tabellen.

## DTOs und Models

- `…Request` für eingehende Daten beim Anlegen und Ändern, `…Model` für Rückgaben von Repository und Controller. Nur
  diese beiden sind `@Serializable`.

## Tests

- Integrationstests liegen in `src/integrationTest`, heißen `…IntegrationTest` und erben von
  `app.nehemia.testclasses.BaseTest`. Jeder Test läuft in `testApp { … }` und ruft Endpunkte über `httpClient` mit
  typisierten Resources auf (`httpClient.get(Persons())`).
- Assertions nur mit Strikt (`expectThat(...) { ... }`), zuerst den HTTP-Status prüfen, dann den Body.
- Testdaten mit dem `faker` aus `BaseTest` über Fabrikfunktionen wie `randomPersonRequest()`.
- Unit-Tests für reine Logik ohne I/O liegen in `src/test` und heißen `…Test`.
- Ausnahme zu ADR 0002: `PushReceiptIntegrationTest` liest `PushTicketTable` direkt, weil es keinen Endpunkt für Push-Tickets gibt.
  `PersonalLinkIntegrationTest` und `CalendarSubscriptionIntegrationTest` greifen auf ihre Tabelle zu, weil sich die
  Speicherung als Hash und Chiffrat nur so prüfen lässt.
- Wer Last je Person ausschließen will, zählt Abfragen mit einem `StatementInterceptor` (`QueryCountIntegrationTest`): gleiche Zahl bei 2 und 10 Personen.

## Fachbegriff → Code

| CONTEXT.md | Paket | Klassen |
|---|---|---|
| Person, Mitglied, Adresse | `person` | `Person…`, `Address…` (`AddressRepository`) |
| Pausiert | `person` | `PersonPause…` (`persons.is_paused`, `persons.paused_until`, `/persons/{id}/pause`) |
| Rollen einer Person | `person` | `PersonRole…` (`person_roles`) |
| Nutzer, Kontozugang, Berechtigung | `user` | `User…`, `PlanningPermission…` (Berechtigung „Bereich planen“), `AdministrationPermission…` (`administration_permissions`, „Nehemia verwalten“), `PersonPermission…` (`/persons/{personId}/permissions`), `SetupAdmin` |
| Kontozugang (Konto in Keycloak) | `user` | `AccountAccess…` (Controller, Service, Repository, Lock, `AccountAccessPasswordModel`, `PersonAccountAccess`), `Keycloak…`, `TemporaryPasswordGenerator` |
| Angemeldeter Nutzer für die Oberfläche (darf Nutzer verwalten, eigene Authenticator-Apps) | `user` | `CurrentUser…` (`GET /users/current` und `…/second-factors`, auch ohne Berechtigung 200, `Controller.requireAnyPermission = false`), `SecondFactorModel` |
| Persönlicher Link | `user` | `PersonalLink…` (Table, Repository, Controller, Model), `Me…` (Endpunkte unter `/me`) |
| Gebundenes Gerät | `user` | `BoundDevice…` (`bound_devices`), `DeviceToken`, `MeDevice…` (unter `/me/devices`), `PersonDevice…` (Planer) |
| Bereich, Rolle, Pflichtrolle | `ministry` | `Ministry…`, `Role…` (`mandatory`) |
| Veranstaltung, Ablauf | `event` | `Event…` (`sequence`) |
| Kalenderabo | `calendar` | `CalendarSubscription…` (`calendar_subscriptions`), `CalendarFeed…`, `CalendarAudience`, `ICalendarDocument` |
| Veranstaltungsart | `event` | `EventType…` (`event_types`, `/event-types`), Farbschlüssel `EventTypeColor` |
| Diensteinteilung | `event` | `EventAssignment…` (`event_assignments`, ohne Status) |
| Verfügbarkeitsabfrage, Verfügbarkeit | `availability` | `AvailabilityRequest…` (`availability_requests`, `availability_request_events`, `availability_request_comments`), `Availability…` (`availabilities`), `Planning…` (Planungsansicht und Warnungen), `My…` (Endpunkte des Mitarbeiters unter `/me`, persönlicher Link) |
| Benachrichtigung, Versandprotokoll | `notification` | `Notification…` (`notifications`: Person, Abfrage, Art, Kanal, Ergebnis), `NotificationService`, `NotificationDispatcher`, `NotificationRecipient`, `MailSender`, `SmtpMailSender`, `NotificationMailComposer`, `NotificationPushComposer`, `NotificationContent`, `ExpoPushSender`, `PushReceiptService`, `PushTicket…` (`push_tickets`), `PushDeliveryRecorder`; implementiert `AvailabilityRequestStartedListener` |
| Lied, Liedanhang | `song` | `Song…`, `SongAsset…` |
| Notenerkennung | `song.omr` | `OmrJob…` |
| Mediendatei | `media` | `MediaAsset…` |
