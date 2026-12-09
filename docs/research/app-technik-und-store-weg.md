# Recherche: App-Technik und Store-Weg

Ticket: [#19](https://github.com/cedosw/nehemia/issues/19), Stand 2026-12-09.

## Kurzantwort

**Technik:** React Native mit Expo (aktuelles SDK, mindestens 54), Builds und Store-Einreichung über EAS im
kostenlosen Plan, Push über den Expo Push Service (kostenlos, kapselt FCM und APNs), die App als `apps/musiker` im
bestehenden pnpm-Workspace. Typisierter API-Client als eigenes Paket `packages/api-client`, generiert aus einer
OpenAPI-Beschreibung der Ktor-API und von Web und App gemeinsam genutzt.

**Store-Weg:** Beide Stores über ein **Organisationskonto der Gemeinde**, nicht über Privatkonten.

- Apple: Organisationskonto (braucht D-U-N-S-Nummer), Gebührenbefreiung beantragen, App regulär prüfen lassen und
  **Unlisted App Distribution** beantragen. Musiker bekommen einen Link, tippen „Laden", fertig.
- Google: Organisationskonto (dieselbe D-U-N-S-Nummer). Das erspart die Testpflicht (12 Tester, 14 Tage), die nur für
  neue Privatkonten gilt. Ein „nicht gelistet" gibt es bei Google Play nicht; die App wird regulär veröffentlicht,
  ist aber ohne gültigen persönlichen Link nutzlos.

**Engpass für Ende Februar 2027 ist nicht der Code, sondern die Kontoeröffnung.** Die D-U-N-S-Nummer muss diese
Woche beantragt werden (Apple nennt bis zu 5 Werktage, D&B und Google bis zu 30 Tage). Voraussetzung ist, dass die
Gemeinde eine eigene Rechtsperson ist (z. B. eingetragener Verein); das muss der Planer klären. Rückfallplan, falls
das Organisationskonto bis **Mitte Januar** nicht steht: Planer eröffnet private Konten, veröffentlicht dort und
überträgt die App später an die Gemeinde (bei beiden Stores möglich, Bundle-ID und Paketname bleiben).

Kosten im ersten Jahr: 0 USD (Apple mit Gebührenbefreiung) bzw. 99 USD (ohne), plus einmalig 25 USD Google. EAS,
Expo Push, FCM und APNs kosten in dieser Größenordnung nichts.

## 1. React Native mit Expo und EAS

### Builds (EAS Build)

- Expo Build ist ein gehosteter Dienst, der App-Binärdateien baut; iOS-Builds laufen auf macOS-Runnern in Expos
  Cloud, es braucht also keinen eigenen Mac. EAS erzeugt und verwaltet Android-Keystores, iOS-Provisioning-Profile
  und Distributionszertifikate; lokales Bauen geht mit `eas build --local`
  ([Expo Docs, Build](https://docs.expo.dev/build/introduction/)).
- Preise ([expo.dev/pricing](https://expo.dev/pricing)):

  | Plan       | Preis            | Builds                                   | EAS Update (MAU) |
  |------------|------------------|------------------------------------------|------------------|
  | Free       | 0 USD/Monat      | bis 15 Android- und 15 iOS-Builds/Monat, Warteschlange mit niedriger Priorität | 1.000 |
  | Starter    | 19 USD/Monat     | 45 USD Build-Guthaben, dann nach Verbrauch, hohe Priorität | 3.000 |
  | Production | 199 USD/Monat    | 225 USD Build-Guthaben                    | 50.000 |

  Für 16 Musiker reicht der Free-Plan. Einziger Nachteil ist die langsamere Warteschlange; vor dem Livegang kann
  man bei Bedarf einen Monat Starter buchen.

### Updates over the air (EAS Update)

- Aktualisiert nur die nicht nativen Teile: JavaScript, Styles, Bilder. Änderungen an nativem Code, nativen
  Abhängigkeiten, Berechtigungen oder der SDK-Version brauchen einen neuen Build und eine neue Einreichung.
  Updates erreichen nur Builds mit passender `runtimeVersion`
  ([Expo Docs, EAS Update](https://docs.expo.dev/eas-update/introduction/)).
- Updates müssen die Store-Richtlinien einhalten (ebd.). Apple verbietet nachgeladenen Code, der Funktionen
  einführt oder ändert ([App Review Guidelines 2.5.2](https://developer.apple.com/app-store/review/guidelines/)).
  Praktisch heißt das: Fehlerkorrekturen und Textänderungen per OTA, neue Funktionen über eine neue Store-Version.
- Für die Musiker ist OTA der große Gewinn: Korrekturen kommen ohne erneutes Installieren an.

### Expo-Monorepo mit pnpm

([Expo Docs, Monorepos](https://docs.expo.dev/guides/monorepos/))

- pnpm-Workspaces werden unterstützt; `workspace:*` bindet lokale Pakete ein.
- Isolierte Installationen (pnpm-Standard) funktionieren ab **SDK 54**; bei Problemen `nodeLinker: hoisted` in
  `pnpm-workspace.yaml`.
- Ab SDK 52 konfiguriert `expo/metro-config` Metro für Monorepos selbst; ab SDK 55 ist die
  Autolinking-Modulauflösung für Monorepos automatisch an.
- Fallstrick: doppelte React- bzw. React-Native-Versionen führen zu Laufzeitfehlern. `apps/web` nutzt React
  19.2.8; die App muss dieselbe React-Version verwenden, die ihr Expo-SDK vorgibt, sonst per `overrides`
  vereinheitlichen. Das ist beim Anlegen von `apps/musiker` als erstes zu prüfen.

## 2. Push-Dienste

| Weg | Kosten | Einrichtung | Zuverlässigkeit |
|-----|--------|-------------|-----------------|
| Expo Push Service | kostenlos | Expo-Push-Token im Gerät holen, an Ktor schicken; FCM-v1-Dienstkonto-Schlüssel und APNs-Schlüssel bei EAS hinterlegen | Best Effort, „at least once" bis zu Google/Apple; Tickets und Receipts zur Kontrolle |
| FCM direkt (Android) | kostenlos | Firebase-Projekt, Ktor spricht FCM HTTP v1 | wie Expo, ein Dienst weniger dazwischen |
| APNs direkt (iOS) | im Developer Program enthalten | APNs-Schlüssel (.p8), Ktor spricht HTTP/2 mit APNs | wie Expo |

Belege ([Expo Push FAQ](https://docs.expo.dev/push-notifications/faq/),
[Expo, Sending notifications](https://docs.expo.dev/push-notifications/sending-notifications/)):

- „There is no cost associated with sending notifications through Expo push notification service."
- Grenze 600 Nachrichten pro Sekunde und Projekt, bis 100 Nachrichten je Anfrage, Receipts nach ca. 15 Minuten
  abholen, sie werden nach 24 Stunden gelöscht. Bei `DeviceNotRegistered` nicht mehr an das Token senden.
- Expo liefert nach bestem Bemühen; seltene Doppel- oder Nichtzustellung ist möglich. Ein `ok` heißt nur, dass
  Apple bzw. Google die Nachricht angenommen haben.
- Zugriffstoken für den Versand („enhanced security") lässt sich im Expo-Dashboard erzwingen; empfohlen.
- Priorität `high` setzen, sonst kommen Android-Nachrichten auf schlafenden Geräten verzögert an.
- Expo Go kann ab SDK 53 keine Push-Nachrichten; Entwicklung mit einem Development Build.
- `getDevicePushTokenAsync` liefert das native Token, falls man später direkt über FCM/APNs senden will.

**Empfehlung:** Expo Push Service. Für 16 Personen ist die Ersparnis an Server-Code (ein HTTP-Aufruf statt zwei
Protokolle mit Schlüsselverwaltung) größer als der Nachteil eines zusätzlichen Dienstes. Der Wechsel auf direktes
FCM/APNs bleibt möglich, weil die nativen Token abrufbar sind. Push ist Erinnerung, nicht einziger Kanal: der
Rückfallweg über persönlichen Link und E-Mail aus [#8](https://github.com/cedosw/nehemia/issues/8) bleibt.

## 3. Geteilter Code und typisierter API-Client

Ist-Stand: `packages/` enthält nur `typescript-config` und `eslint-config`; die Ktor-API hat keine
OpenAPI-Beschreibung, `apps/web` hat noch keinen API-Client.

Vorschlag:

- **OpenAPI aus Ktor:** Ktor kann die Spezifikation zur Laufzeit aus dem Routing-Baum zusammensetzen
  (`ktor-server-openapi` mit Compiler-Erweiterung, [Ktor Docs, OpenAPI](https://ktor.io/docs/server-openapi.html)).
  Alternativ eine handgeschriebene `openapi.yaml` im Repo, deren Übereinstimmung ein API-Test prüft. Welcher Weg,
  entscheidet ein Umsetzungsticket.
- **`packages/api-client`:** Typen mit `openapi-typescript` erzeugen, Aufrufe über `openapi-fetch` (ca. 6 kB,
  baut auf `fetch` auf) ([openapi-ts.dev](https://openapi-ts.dev/openapi-fetch/)). Da React Native `fetch`
  bereitstellt, läuft derselbe Client in Web und App; die Doku nennt React Native allerdings nicht ausdrücklich,
  das ist beim ersten Einbau zu bestätigen. Hinweis: `openapi-typescript` ist laut Projektseite im
  Wartungsmodus.
- **Nicht teilen:** UI-Komponenten. Web (Tailwind, DOM) und App (React Native) haben verschiedene Primitive; für eine
  App mit zwei, drei Bildschirmen lohnt keine gemeinsame UI-Schicht. Geteilt werden Typen, API-Client und reine
  Logik (z. B. Datumsberechnung der Abfragetermine).
- Turborepo: `apps/musiker` bekommt `check-types`, `lint`, `test` wie `apps/web`, damit
  `pnpm turbo run check-types lint test` die App mit prüft. Builds laufen über EAS, nicht über Turbo.

## 4. Apple

### Kontoform

([Apple, Enroll](https://developer.apple.com/programs/enroll/))

- **Einzelperson:** Klarname, wird im App Store als Anbieter angezeigt. 99 USD pro Jahr (in Landeswährung).
- **Organisation:** muss eine Rechtsperson sein, die Verträge schließen kann („We do not accept DBAs, fictitious
  business names, trade names, or branches"). Nötig: D-U-N-S-Nummer, öffentlich erreichbare Website mit eigener
  Domain, E-Mail-Adresse dieser Domain, Antragsteller mit Vertretungsbefugnis (z. B. Vorstand oder von ihm
  bevollmächtigt).
- Für die FeG Saarbrücken heißt das: Ist die Gemeinde ein eingetragener Verein, kann sie selbst Mitglied werden.
  Ist sie rechtlich nur Teil einer übergeordneten Körperschaft (Zweigstelle), lehnt Apple sie als „branch" ab;
  dann müsste die übergeordnete Körperschaft das Konto führen. **Offener Punkt, vom Planer zu klären.**

### D-U-N-S-Nummer

([Apple Help, D-U-N-S](https://developer.apple.com/help/account/membership/D-U-N-S/))

- Erst mit Apples [Suchwerkzeug](https://developer.apple.com/enroll/duns-lookup/) prüfen, ob die Gemeinde schon
  eine Nummer hat; sonst dort kostenlos bei Dun & Bradstreet beantragen. Angaben: rechtlicher Name, Anschrift,
  Postanschrift, Kontakt; D&B fragt eventuell nach und will Registerunterlagen (z. B. Vereinsregisterauszug).
- Dauer: „allow up to 5 business days" bei D&B, danach bis zu 2 Werktage, bis Apple die Daten hat. Beschleunigen
  bringt nichts. Nach zwei Wochen D&B per E-Mail nachfragen.
- Google nennt für denselben Vorgang „up to 30 days"
  ([Play Console Help, Kontotypen](https://support.google.com/googleplay/android-developer/answer/13628312)),
  ebenso D&Bs eigene Seite ([dnb.com](https://www.dnb.com/en-us/smb/duns/get-a-duns.html)). Realistisch
  planen: 1 bis 4 Wochen.
- Die Nummer gilt für beide Stores; Name und Adresse im Google-Konto müssen zum D&B-Eintrag passen.

### Gebührenbefreiung

([Apple Help, Fee waivers](https://developer.apple.com/help/account/membership/fee-waivers/),
[Apple Support, Membership fee waiver](https://developer.apple.com/support/membership-fee-waiver/))

Voraussetzungen wörtlich: Rechtsperson mit Status „nonprofit organization", keine Einzelperson, kein
Paid-Applications-Agreement, kein Verkauf digitaler Güter. Fußnote: „Your nonprofit organization must be
officially recognized by a relevant authority in your region of operation. For example, … a local register of
charities in the E.U."

- **Religiöse Organisationen werden weder ein- noch ausgeschlossen.** Eine Länderliste gibt es nicht.
- Für einen eingetragenen Verein in Deutschland ist der naheliegende Nachweis der Freistellungsbescheid des
  Finanzamts (Gemeinnützigkeit bzw. Förderung kirchlicher Zwecke nach §§ 52, 54 AO) zusammen mit dem
  Vereinsregisterauszug. Ob Apple das anerkennt, entscheidet Apple im Einzelfall („Apple will review your request and
  contact you if additional documentation is required"); eine verbindliche Aussage für Freikirchen ließ sich nicht
  finden. Die Bewertung „voraussichtlich ja, aber nicht garantiert" ist eine Schlussfolgerung aus dem Wortlaut.
- Beantragt wird bei der Organisationsanmeldung (Option „fee waiver"), nicht nachträglich erstattbar. Wird sie
  abgelehnt, kostet das Konto 99 USD pro Jahr; das ist verkraftbar und darf den Zeitplan nicht aufhalten.
- Die App verkauft nichts, die übrigen Bedingungen sind erfüllt.

### Unlisted App Distribution

([Apple, Unlisted App Distribution](https://developer.apple.com/support/unlisted-app-distribution/))

- Die App erscheint nirgends im App Store (keine Suche, Kategorien, Charts), ist aber für jeden mit dem Link
  installierbar. Apple nennt als Zielgruppen u. a. „limited audiences (such as part-time employees, franchisees,
  partners, business affiliates …)", auf privaten, nicht verwalteten Geräten, in allen App-Store-Regionen.
- Ablauf: App muss im App Store sein oder fertig zur Prüfung eingereicht sein; in den Review Notes vermerken, dass
  sie unlisted verteilt werden soll; [Antragsformular](https://developer.apple.com/contact/request/unlisted-app/)
  absenden. Abgelehnt wird, wenn die App nicht eingereicht ist oder Beta- bzw. Vorabstatus hat.
- Nach Zustimmung wird die Verteilungsart „Unlisted App" in Pricing and Availability gesetzt und gilt für alle
  künftigen Versionen; Apple erzeugt den Link.
- Eine Bearbeitungsdauer für den Antrag nennt Apple nicht. Planung: 1 bis 2 Wochen Puffer.
- Apple rät zu eigener Zugriffskontrolle in der App. Das passt zur Anmeldung per persönlichem Link aus
  [#9](https://github.com/cedosw/nehemia/issues/9).

### App-Prüfung

([Apple, App Review](https://developer.apple.com/distribute/app-review/),
[App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/))

- „typically reviewing at least 50% of submissions in less than 24 hours and 90% in less than 48 hours."
- 2.1(a): Bei Login Zugangsdaten bzw. Demozugang für die Prüfer mitgeben und Backend erreichbar halten. Für Nehemia:
  einen Test-Musiker mit gültigem persönlichem Link oder Code in den Review Notes.
- 4.2: Die App muss mehr sein als eine verpackte Website. Eine reine WebView auf die Web-App wäre ein
  Ablehnungsrisiko; native Bildschirme mit Push-Erinnerungen sind klar „app-like".
- 5.1.1(v): Kontolöschung in der App ist nur Pflicht, wenn die App Konten anlegt. Musiker-Konten legt der Planer an;
  trotzdem eine „Gerät abmelden"-Funktion vorsehen.

### Übertragung zwischen Konten

([Apple, Overview of app transfer](https://developer.apple.com/help/app-store-connect/transfer-an-app/overview-of-app-transfer),
[App transfer criteria](https://developer.apple.com/help/app-store-connect/transfer-an-app/app-transfer-criteria))

- Möglich, eingeleitet vom Account Holder des abgebenden Kontos, angenommen vom Account Holder des
  empfangenden Kontos. Bundle-ID, Bewertungen bleiben, Nutzer bekommen weiter Updates.
- Bedingungen: mindestens eine Version im App Store veröffentlicht, gerade keine Version in Prüfung oder
  wartend, beide Konten mit aktuellen Vereinbarungen, TestFlight-Builds vorher entfernen.
- Push: APNs-Schlüssel ist kontogebunden; nach der Übertragung im Empfängerkonto einen Schlüssel erzeugen und bei
  EAS bzw. im Server hinterlegen.
- Eine Einschränkung nach Kontotyp (Einzelperson an Organisation) nennt Apple nicht.

## 5. Google Play

### Kontotyp und Testpflicht

- Neue **Privatkonten** (angelegt nach dem 13.11.2023) brauchen vor dem Antrag auf Produktionszugang einen
  geschlossenen Test mit „minimum of 12 testers who have been opted in continuously for at least 14 days"
  ([Play Console Help, Testanforderungen](https://support.google.com/googleplay/android-developer/answer/14151465)).
  Danach folgt der Antrag auf Produktionszugang und eine Prüfung.
- **Organisationskonten** sind nach dem Wortlaut nicht betroffen (die Regel nennt nur Privatkonten). Sie brauchen
  eine D-U-N-S-Nummer, verifizierte Telefonnummer und Website; Name und Adresse müssen zum D&B-Eintrag passen
  ([Play Console Help, Kontoanforderungen](https://support.google.com/googleplay/android-developer/answer/13628312)).
  Google empfiehlt Organisationskonten für Organisationen
  ([Kontotyp wählen](https://support.google.com/googleplay/android-developer/answer/13634885)).
- Registrierungsgebühr einmalig 25 USD
  ([Play Console Help, App-Übertragung](https://support.google.com/googleplay/android-developer/answer/6230247)).

Falls doch ein Privatkonto nötig wird: Die 16 Musiker sind die natürlichen Tester. Die Hälfte davon nutzt
vermutlich Android; mit Planer, Familie und Gemeinde-Helfern lassen sich 12 Android-Tester erreichen. Der Zeitbedarf
ist dann 14 Tage Test plus Prüfung des Produktionszugangs, also rund 3 Wochen zusätzlich.

### „Nicht gelistet" bzw. privat

- Google Play kennt keine Unlisted-Verteilung wie Apple.
- **Private Apps über Managed Google Play** gehen nur an Organisationen mit verwalteten Konten bzw. einer
  EMM-Verwaltung ([Google, Publish private apps](https://support.google.com/googleplay/work/answer/6145139)).
  Für private Handys von Ehrenamtlichen ungeeignet.
- **Interner Test:** bis 100 Tester per E-Mail-Liste, Builds in Minuten verfügbar, nicht zwingend geprüft, App
  nicht in der Suche
  ([Play Console Help, Tests einrichten](https://support.google.com/googleplay/android-developer/answer/9845334)).
  Technisch eine Option für 16 Musiker, aber: jeder braucht ein Google-Konto, dessen Adresse der Planer kennen und
  eintragen muss, und der Track ist für Tests gedacht, nicht als Dauerverteilung.
- **Geschlossener Test** mit Google-Gruppe und Opt-in-Link: Musiker müssen erst der Gruppe beitreten, dann „Tester
  werden" tippen, dann installieren. Zu viele Schritte für die Zielgruppe.
- **Empfehlung:** reguläre Produktion, auf Deutschland beschränkt. Die App ist auffindbar, aber ohne persönlichen
  Link funktionslos; das entspricht Apples eigenem Hinweis, dass auch Unlisted-Apps für jeden mit Link offen
  sind. Für die Musiker ist es derselbe Ablauf wie bei Apple: Link tippen, „Installieren" tippen.

### Prüfdauer

([Play Console Help, Managed publishing](https://support.google.com/googleplay/android-developer/answer/9859654))

- „a few hours or up to seven days (or longer in exceptional cases)"; neue Entwicklerkonten haben ausdrücklich
  längere Prüfzeiten. Google empfiehlt „a buffer period of at least a week".

### Übertragung zwischen Konten

([Play Console Help, App-Übertragung](https://support.google.com/googleplay/android-developer/answer/6230247))

- Antrag in der Play Console mit den Transaktions-IDs der Registrierungsgebühr beider Konten; das Zielkonto
  bestätigt, der Support prüft innerhalb von zwei Werktagen.
- Nutzer, Statistiken, Bewertungen und Store-Eintrag gehen mit; Testgruppen nicht. Firebase-Projekte und andere
  verknüpfte Dienste müssen von Hand umgezogen werden (betrifft die FCM-Anbindung für Push).
- Die Registrierungsgebühr des alten Kontos wird bei Schließung erstattet.

### Ausblick: Android-Entwicklerverifizierung

Google weitet die Pflicht zur Entwicklerverifizierung ab 2027 weltweit auf zertifizierte Android-Geräte aus; nicht
verifizierte Apps lassen sich dann nur noch über einen mehrstufigen Ablauf mit 24 Stunden Sperre installieren
([Google, Android developer verification](https://support.google.com/android-developer-console/answer/16561738)).
Ein APK zum Herunterladen von der Gemeinde-Website ist damit kein brauchbarer Rückfallweg; der Play-Store-Weg
schon, weil Play-Konten ohnehin verifiziert sind.

## 6. Zeitplan bis Ende Februar 2027

| Wann | Was |
|------|-----|
| KW 50 (diese Woche) | Rechtsform der Gemeinde klären (eingetragener Verein?), Vertretungsbefugten bestimmen, Domain-E-Mail für das Konto anlegen. D-U-N-S per Apple-Suche prüfen, sonst beantragen. |
| bis Anfang Januar | D-U-N-S da (Apple: bis 5 Werktage, D&B/Google: bis 30 Tage). Apple-Organisationskonto mit Gebührenbefreiungsantrag, Google-Organisationskonto (25 USD) eröffnen. |
| Dezember bis Januar | App bauen (Expo, EAS Free), Push über Expo, Development Builds auf eigenen Geräten des Planers. |
| **Stichtag Mitte Januar** | Steht das Organisationskonto nicht: Planer eröffnet Privatkonten (Apple 99 USD, Google 25 USD) und startet sofort den geschlossenen Google-Test mit 12 Testern. Übertragung an die Gemeinde nach dem Livegang. |
| Ende Januar | Einreichung bei Apple (mit Unlisted-Vermerk und Demozugang) und Google. Unlisted-Antrag sofort nach der Einreichung. |
| Anfang Februar | Freigaben (Apple meist 1 bis 2 Tage, Unlisted-Antrag ohne Fristangabe; Google bis 7 Tage, bei neuen Konten länger). Puffer für eine Ablehnung und Neueinreichung. |
| Mitte bis Ende Februar | Links an die Musiker, Installation gemeinsam z. B. nach einer Probe, erste Abfrage für April/Mai. |

## 7. Kosten

| Posten | Organisationskonto | Rückfall Privatkonten |
|--------|-------------------|------------------------|
| Apple Developer Program | 0 USD mit Befreiung, sonst 99 USD/Jahr | 99 USD/Jahr |
| Google Play | 25 USD einmalig | 25 USD einmalig |
| D-U-N-S | 0 | entfällt |
| EAS (Free-Plan) | 0 | 0 |
| Expo Push, FCM, APNs | 0 | 0 |
| **Erstes Jahr** | **25 bis 124 USD** | **124 USD** |

## Offene Punkte für Folgetickets

- Rechtsform der FeG Saarbrücken und wer für sie unterschreiben darf (entscheidet Apple-Organisationskonto und
  Gebührenbefreiung).
- OpenAPI aus Ktor generieren oder handgeschrieben pflegen.
- Wie der persönliche Link aus #9 in die App kommt (Deep Link öffnet App und speichert die Anmeldung, Rückfall:
  Code abtippen).
