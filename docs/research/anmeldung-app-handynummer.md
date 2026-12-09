# Recherche: Anmeldung in der App über die Handynummer

Ticket: [#20](https://github.com/cedosw/nehemia/issues/20), Teil der Karte [#6 Musikplanung](https://github.com/cedosw/nehemia/issues/6).
Vorarbeiten: [#9 Anmeldung ohne Passwort](https://github.com/cedosw/nehemia/issues/9) (kein Keycloak, persönlicher
Link), [#8 Kanäle](https://github.com/cedosw/nehemia/issues/8) (SMS ca. 0,075 EUR netto pro Nachricht).
Stand: 2026-12-09.

## Frage

Wie meldet sich ein Musiker in der Expo-App möglichst ohne Eingaben und trotzdem fälschungssicher über seine
Handynummer an? Die Nummern aller Musiker liegen im Backend bereits vor. Wunschbild: App öffnen, Nummer wird
automatisch erkannt, angemeldet.

## Kurzantwort

- **Die eigene Nummer auslesen geht nicht als Nachweis.** iOS bietet dafür keine Schnittstelle. Android liefert die
  Nummer per Phone Number Hint (Auswahl durch den Nutzer) oder `SubscriptionManager.getPhoneNumber` (Berechtigung,
  oft leer). Google schreibt selbst, dass für sicherheitsrelevante Zwecke eine zusätzliche Prüfung nötig ist. Die App
  läuft beim Nutzer, also kann jede ausgelesene Nummer gefälscht an das Backend gehen.
- **SMS-Code mit automatischem Eintragen** ist machbar und billig: Android SMS Retriever (kein Tippen, App-Hash in der
  SMS) bzw. SMS User Consent (ein Tipp), iOS schlägt den Code über der Tastatur vor (`oneTimeCode`, ein Tipp). Bei 16
  Musikern kostet eine Anmelderunde rund 1,20 EUR. In Expo braucht es dafür einen Development Build und ein
  natives Modul (z. B. `react-native-otp-verify`), iOS braucht nur das richtige `TextInput`-Attribut.
- **Netzbetreiber-Prüfung ohne SMS** (GSMA Open Gateway / CAMARA Number Verification) ist in Deutschland seit
  Februar 2024 bei Telekom, Vodafone und O2 kommerziell verfügbar, aber nur nach Firmen-Onboarding (Vonage Network
  Registry mit Betreiberfreigabe, Vodafone über den Vertrieb), ohne öffentliche Preise, und je nach Variante nur über
  mobile Daten. Für ein Gemeindeprojekt mit 16 Personen unverhältnismäßig. Der einzige Selbstbedienungsweg ist
  **Firebase Phone Number Verification**: deutsche Netze abgedeckt, ca. 0,08 USD pro erfolgreicher Prüfung, aber nur
  Android 10+, Google als weiterer Dienstleister, Markenprüfung und eigene Domain nötig. iOS hat kein Gegenstück.
- **Empfehlung für das MVP im Februar:** Gerätebindung über den persönlichen Link. Der Musiker tippt einmal auf
  seinen Link, die App öffnet sich (Universal Link / App Link), tauscht das Link-Token gegen ein eigenes Geräte-Token
  und legt es im SecureStore ab. Keine Kosten, kein Code, kein neuer Dienstleister, und der Link existiert für den
  Browser-Rückfallweg ohnehin. Fälschungssicher genug, weil der Link schon heute der Schlüssel ist.
- **Später realistisch:** SMS-Code mit Autofill als Selbstbedienung für „neues Handy“, damit der Planer nicht jedes
  Mal einen Link schicken muss. Firebase PNV nur, wenn die Android-Nutzer das wirklich vermissen. Open Gateway direkt
  bei den Netzbetreibern nicht verfolgen.

## 1. Eigene Nummer auslesen

### iOS

- Es gibt keine öffentliche Schnittstelle, die einer App die eigene Rufnummer liefert. Selbst die Netzbetreiberdaten
  sind abgekündigt: `CTCarrier` ist seit iOS 16 „Deprecated with no replacement“, `carrierName` „returns '--' at some
  point in the future“.
  Quelle: https://developer.apple.com/documentation/coretelephony/ctcarrier,
  https://developer.apple.com/documentation/coretelephony/ctcarrier/carriername
- Was es gibt: `textContentType = .telephoneNumber` (React Native: `autoComplete="tel"`) lässt iOS die eigene Nummer
  aus der Kontaktkarte als Vorschlag über der Tastatur anbieten. Das ist Komfort beim Eintippen, kein Nachweis.
  Quelle: https://developer.apple.com/documentation/uikit/uitextcontenttype/telephonenumber,
  https://reactnative.dev/docs/textinput

### Android

- **Phone Number Hint API** (Google Play Services, `play-services-auth`): zeigt eine Systemauswahl mit den
  SIM-Nummern, der Nutzer wählt eine aus oder bricht ab. Keine Berechtigung, kein Google-Konto nötig.
  Quelle: https://developer.android.com/identity/phone-number-hint
- **`SubscriptionManager.getPhoneNumber(subId)`**: braucht `READ_PHONE_NUMBERS`, liefert „an empty string if not
  available“, Quellen sind Netzbetreiber, SIM (UICC), TS.43 oder IMS. Wörtlich: „The availability and correctness of
  the phone number depends on the underlying source and the network etc. Additional verification is needed to use
  this number for security-related or other sensitive scenarios.“
  Quelle: https://developer.android.com/reference/android/telephony/SubscriptionManager#getPhoneNumber(int)

### Warum das kein Nachweis ist

Die Nummer wird auf dem Gerät des Nutzers ermittelt und von der App an das Backend geschickt. Das Backend kann nicht
unterscheiden, ob sie vom Betriebssystem stammt oder von einem nachgebauten Client, der einfach die Nummer eines
anderen Musikers sendet. Wer die Nummern kennt (Gemeindeliste, WhatsApp-Gruppe), könnte sich als jeder anmelden.
Ein Nachweis braucht etwas, das nur der Besitzer der SIM empfangen oder bestätigen kann: eine SMS an die Nummer,
eine Bestätigung durch den Netzbetreiber, oder ein Geheimnis, das über einen anderen Kanal zugestellt wurde (Link).
Die Hint-API taugt nur dazu, das Eintippen der Nummer vor dem SMS-Code zu sparen.

## 2. SMS-Code mit automatischem Eintragen

### Android: SMS Retriever API (ohne Tippen)

- Die App startet `SmsRetrieverClient.startSmsRetriever()`, der Server schickt die SMS, Play Services reicht passende
  Nachrichten an die App durch, ohne SMS-Berechtigung. Wartet „until timeout (5 minutes)“.
  Quelle: https://developers.google.com/identity/sms-retriever/overview,
  https://developers.google.com/android/reference/com/google/android/gms/auth/api/phone/SmsRetrieverClient
- Format der SMS: höchstens 140 Byte, enthält den Code und einen 11-stelligen Hash, der die App identifiziert. Der
  Hash wird aus Paketname und Signaturzertifikat berechnet (bei Play App Signing das Zertifikat aus der Play
  Console). „Do not use hash strings dynamically computed on the client in your verification messages.“ Der Hash ist
  also eine Konstante im Backend.
  Quelle: https://developers.google.com/identity/sms-retriever/verify

### Android: SMS User Consent API (ein Tipp)

- Kein App-Hash nötig. Die App fragt um Zugriff auf genau eine eingehende SMS mit Code, der Nutzer bestätigt per
  Systemdialog, dann bekommt die App den ganzen Text. Lehnt er ab, tippt er den Code selbst. Nachrichten, die vor dem
  Start eintreffen, werden nicht weitergereicht. Ebenfalls 5 Minuten Wartezeit.
  Quelle: https://developers.google.com/identity/sms-retriever/user-consent/overview,
  https://developers.google.com/android/reference/com/google/android/gms/auth/api/phone/SmsRetrieverClient
- Nützlich als Rückfall, wenn der Hash nicht passt (z. B. Debug-Build mit anderem Zertifikat).

### iOS: One-Time-Code-Autofill (ein Tipp)

- `UITextContentType.oneTimeCode` (ab iOS 12) markiert ein Feld als Einmalcode-Feld, iOS bietet den Code aus der
  eingegangenen SMS über der Tastatur an. Lesezugriff auf SMS gibt es für Apps auf iOS nicht, ein Tipp bleibt.
  Quelle: https://developer.apple.com/documentation/uikit/uitextcontenttype/onetimecode
- Domaingebundene Codes (ab iOS 14): letzte Zeile der SMS `@nehemia.example #123456`. AutoFill schlägt den Code dann
  nur in der App vor, deren Associated Domains die Domain enthalten, bzw. auf dieser Website. Erschwert Phishing.
  Quelle: https://developer.apple.com/documentation/security/enabling-autofill-for-domain-bound-sms-codes
- Eine SMS kann beide Formate tragen, z. B.:
  ```
  Dein Nehemia-Code: 482913
  FA+9qCX9VSu
  @nehemia.example #482913
  ```
  (Zeile 2 der Android-App-Hash; Länge gegen die 140-Byte-Grenze prüfen.)

### Unterstützung in Expo / React Native

- iOS und Android-Autofill (Google-Tastatur, Autofill-Dienst) ohne natives Modul: `TextInput` mit
  `textContentType="oneTimeCode"` (iOS) bzw. `autoComplete="sms-otp"` (Android) oder `"one-time-code"`
  (plattformübergreifend). Laut Doku nicht beide Attribute setzen, `textContentType` hat Vorrang.
  Quelle: https://reactnative.dev/docs/textinput
- SMS Retriever, User Consent und Phone Number Hint brauchen ein natives Modul. Expo bringt keins mit. Kandidaten:
  - `react-native-otp-verify` 1.2.0 (April 2026, ca. 780.000 Downloads im letzten Monat): `getHash()`,
    `startOtpListener()`, `requestHint()` für Phone Number Hint.
    Quelle: https://github.com/faizalshap/react-native-otp-verify, https://www.npmjs.com/package/react-native-otp-verify
  - `@avasapp/react-native-otp-autofill` 2.0.0 (November 2026, Expo-Modul, ca. 5.000 Downloads/Monat).
    Quelle: https://www.npmjs.com/package/@avasapp/react-native-otp-autofill
  - Beide laufen nicht in Expo Go, sondern nur in einem Development Build bzw. dem Store-Build (Standard bei einer
    App, die ohnehin über EAS gebaut wird).
    Quelle: https://docs.expo.dev/develop/development-builds/introduction/
- Alternativ ein eigenes kleines Expo-Modul in Kotlin (ein Aufruf von `SmsRetriever.getClient(context)`), falls die
  Bibliotheken nicht gepflegt werden.

### Kosten

Mit dem Anbieter aus #8 (0,075 EUR netto pro SMS): eine Einrichtungsrunde für 16 Musiker ca. 1,20 EUR, jede spätere
Neuanmeldung (neues Handy, App neu installiert) 0,075 EUR. Dazu Missbrauchsschutz: Codes nur an Nummern, die im
Backend hinterlegt sind, Rate Limit pro Nummer und pro IP, sonst kann jemand den Versand in die Höhe treiben (OWASP
nennt das „exhaust funds“).

### Sicherheitseinordnung

- NIST SP 800-63B Rev. 4, 3.1.3.3: SMS als Out-of-band-Kanal ist „restricted“. Prüfer „SHOULD consider risk indicators
  (e.g., device swap, SIM change, number porting …)“ und „SHALL ensure that alternative authenticator types are
  available“. Codes mindestens sechs Ziffern, Gültigkeit höchstens 10 Minuten, Rate Limiting (3.1.3.2).
  Quelle: https://pages.nist.gov/800-63-4/sp800-63b.html
- OWASP Multifactor Authentication Cheat Sheet: SMS anfällig für SIM-Swapping, Phishing, Vorschau auf dem
  Sperrbildschirm, Mitlesen durch andere Apps, SS7-Abfangen und Portierung. SMS „should not be used to protect
  applications that hold Personally Identifiable Information (PII) or where there is financial risk“; wenn doch,
  Risiko dokumentieren und Rate Limits setzen.
  Quelle: https://cheatsheetseries.owasp.org/cheatsheets/Multifactor_Authentication_Cheat_Sheet.html
- Für Nehemia: Geschützt wird die eigene Verfügbarkeit eines Musikers, kein Geld, keine sensiblen Daten anderer.
  Ein SIM-Swap-Angriff auf ein Gemeindemitglied, um dessen Sonntagsverfügbarkeit zu ändern, ist nicht realistisch.
  SMS reicht für diesen Zweck, solange die App-Rechte klein bleiben (siehe #9). Für den Planer mit Verwaltungsrechten
  bleibt es beim Passkey.

## 3. Netzbetreiber-Prüfung ohne SMS (GSMA Open Gateway / CAMARA)

### Was die Schnittstelle tut

- CAMARA Number Verification (aktuell Release r4.2, Oktober 2026): prüft, ob die vom Nutzer angegebene Nummer zur SIM
  des Geräts gehört (`/verify`, Antwort `devicePhoneNumberVerified: true/false`) oder liefert die Nummer
  (`/device-phone-number`). Ohne SMS und ohne Nutzerinteraktion („the API provider guarantees that there is no user
  interaction“). Zugriffstoken einmalig, höchstens 5 Minuten gültig, keine Refresh-Tokens.
- Zwei Wege: OIDC Authorization Code Flow mit `prompt=none`, dafür „the device must be connected to the mobile
  network“ (also nicht über WLAN), oder ein TS.43-Token vom Gerät, dann auch über WLAN. Wie die App an ein TS.43-Token
  kommt, regelt CAMARA nicht, das hängt am Betriebssystem bzw. Netzbetreiber.
  Quelle: https://github.com/camaraproject/NumberVerification/blob/r4.2/code/API_definitions/number-verification.yaml

### Wer es in Deutschland anbietet

- GSMA, 26.02.2024: Telekom, O2 Telefónica und Vodafone starten „Number Verify“ kommerziell, SIM Swap als Developer
  Preview. Technischer Partner für Unternehmen ist Vonage (Ericsson), Microsoft Azure als weiterer Partner angekündigt.
  Quelle: https://www.gsma.com/newsroom/press-release/gsma-open-gateway-launch-in-germany-mobile-operator-open-up-new-business-models-with-network-api-launch/
- Telekom: Vonage übernimmt das Routing zum jeweiligen Netz, damit Firmen alle deutschen Mobilfunkkunden über eine
  Schnittstelle erreichen. Eigenes Portal (MagentaBusiness API) mit „Try it for free“ und Kontaktformular, keine
  öffentlichen Preise auf der Produktseite. Eine Telekom-Preisliste vom 10.01.2025 war verlinkt, ist aber nicht mehr
  abrufbar (404), der Preis ließ sich deshalb nicht aus erster Hand bestätigen.
  Quelle: https://www.telekom.com/en/newsroom/latest-updates/media-information/2024/2/network-apis-protect-customers-online,
  https://developer.telekom.com/en/products/number-verify
- Telefónica Open Gateway: Deutschland kommerziell bei allen drei Netzen, API-Version 0.3.1, Zugang über einen
  Channel Partner oder Aggregator, keine Preise auf der Seite. Läuft über mobile Daten, WLAN nur „if a temporary
  network transition is allowed“.
  Quelle: https://opengateway.telefonica.com/en/apis/number-verification
- Vodafone, 13.07.2026: „Number Verify 2.0“ in Deutschland, Niederlanden, UK, auch über WLAN, mit Zustimmung des
  Nutzers, „rolling out first on Android devices“. Laut Vodafone-Entwicklerportal Sandbox per Selbstregistrierung,
  Produktivzugang nur über den Vertrieb („commercial onboarding“). Das Portal blockiert automatischen Abruf (403),
  diese Angabe stammt aus dem Suchindex der Seite und sollte vor einer Entscheidung von Hand geprüft werden.
  Quelle: https://www.vodafone.com/news/newsroom/technology/vodafone-begins-global-rollout-of-number-verify-to-strengthen-protection-against-online-fraud,
  https://developer.vodafone.com/api-catalogue/number-verification-2-camara/overview

### Zugang über Vonage

- Produktion nur über die Network Registry: Business-Profil (Firmenname, Registernummer, Steuernummer, gesetzlicher
  Vertreter für DSGVO-Länder, Datenschutzangaben), Application-Profil mit Zweck und Rechtsgrundlage, dann Freigabe
  durch jeden Netzbetreiber einzeln (Status PROCESSING, ACCEPTED, REJECTED), ohne Fristangabe. Zum Testen bis zu 5
  echte Nummern für 30 Tage bzw. 200 Abfragen.
  Quelle: https://developer.vonage.com/en/getting-started-network/concepts/network-registry
- Für Deutschland verlangt Vonage einen bestimmten Einwilligungstext in der App für den IP-Abgleich. Prüfung läuft
  über mobile Daten, „This verification does not occur over Wi-Fi“, die Vonage-SDKs erzwingen dafür die
  Mobilfunkverbindung.
  Quelle: https://developer.vonage.com/en/api/camara/number-verification,
  https://developer.vonage.com/en/number-verification/overview
- Preise: Die Vonage-Preisseite verweigert automatischen Abruf (403), im Dashboard nur nach Anmeldung. Kein
  öffentlicher Preis für Deutschland gefunden.

### Selbstbedienung: Firebase Phone Number Verification (nur Android)

- Google holt die Nummer per Credential Manager mit Zustimmung des Nutzers (ein Tipp) beim Netzbetreiber und gibt
  ein signiertes Token zurück (ES256, JWKS unter `https://fpnv.googleapis.com/v1beta/jwks`, Nummer im `sub`). Das
  Ktor-Backend prüft das Token selbst, ohne Firebase Authentication.
  Quelle: https://firebase.google.com/docs/phone-number-verification,
  https://firebase.google.com/docs/phone-number-verification/verify-tokens
- Deutschland: Telekom, O2, Vodafone und Marken wie congstar, fraenk, EDEKA smart, Penny, Kaufland, NORMA. Preis
  0,0807 USD pro Prüfung (bis 99.999 im Monat), abgerechnet nur bei Erfolg.
  Quelle: https://firebase.google.com/docs/phone-number-verification/pricing
- Voraussetzungen: Android 10 mit Play Services, Blaze-Tarif, OAuth-Markenprüfung, Startseite und
  Datenschutzerklärung auf eigener Domain (per Search Console bestätigt). Kein iOS.
  Quelle: https://firebase.google.com/docs/phone-number-verification/android/get-started,
  https://firebase.google.com/docs/phone-number-verification/android/production-mode
- Für Expo gibt es kein fertiges Modul, es wäre ein kleines eigenes Expo-Modul in Kotlin.

### Einschätzung

Open Gateway erfüllt das Wunschbild am ehesten, aber der Zugang ist auf Firmenkunden mit Onboarding, Betreiberfreigabe
und Vertriebskontakt zugeschnitten, Preise sind nicht öffentlich, WLAN geht je nach Anbieter nicht. Für 16 Musiker
nicht verhältnismäßig. Firebase PNV ist der einzige Weg, den ein kleines Projekt selbst einrichten kann, deckt aber
nur die Android-Nutzer ab und bringt Google als weiteren Auftragsverarbeiter für Telefonnummern ins Spiel (Thema für
die offene Datenschutzfrage in #6). iOS-Nutzer brauchen in jedem Fall einen zweiten Weg.

## 4. Gerätebindung über den persönlichen Link

### Ablauf

1. Der Planer schickt den persönlichen Link (#9) wie bisher. Er zeigt auf die eigene Domain, z. B.
   `https://nehemia.example/m/<token>`.
2. Ist die App installiert, öffnet der Link sie direkt (iOS Universal Link, Android App Link). Sonst öffnet sich die
   Website, die Verfügbarkeit lässt sich dort im Browser eintragen, und die Seite verweist auf die App.
   Quelle: https://docs.expo.dev/linking/into-your-app/
3. Die App schickt das Link-Token einmal an `POST /api/geraete`, das Backend legt ein neues Gerät an und gibt ein
   eigenes Geräte-Token zurück (256 Bit, `SecureRandom`).
4. Die App speichert das Geräte-Token im `expo-secure-store` (iOS Keychain, Android Keystore-verschlüsselt) und
   schickt es danach bei jedem Aufruf als `Authorization: Bearer`.
   Quelle: https://docs.expo.dev/versions/latest/sdk/securestore/
5. Push-Token und Gerätename (z. B. „iPhone von …“ aus `expo-device`) hängen am selben Geräteeintrag.

Fallback, falls ein Messenger Universal Links nicht direkt öffnet: In der App ein Feld „Link einfügen“ oder ein
QR-Code auf der Webseite. Das ist ein Tippen mehr, aber nur einmal pro Gerät.

### Warum das fälschungssicher genug ist

- Der Nachweis ist dasselbe Geheimnis, das heute schon im Browser berechtigt. Die App erweitert die Angriffsfläche
  nicht, sie macht das Geheimnis nur haltbarer (Keychain statt Lesezeichen).
- Ein weitergeleiteter Link erlaubt einem Fremden, ein Gerät zu binden. Gegenmittel: In der Planeransicht stehen pro
  Musiker die gebundenen Geräte mit Name und Datum, eine Benachrichtigung „Neues Gerät verbunden“ an die anderen
  Geräte des Musikers ist billig. Neuer Link widerruft die alten Geräte nicht automatisch (der Musiker soll auf dem
  Handy angemeldet bleiben), sondern nur auf Wunsch.
- Vergleich mit SMS: Die SMS beweist den Besitz der SIM zum Zeitpunkt der Anmeldung, der Link beweist, dass der
  Planer ihn dieser Person geschickt hat. Für eine Gruppe, die der Planer persönlich kennt, ist das gleichwertig.
  Der Unterschied: Der Link kostet nichts, braucht keinen SMS-Anbieter und keinen nativen Code, verlangt aber den
  Planer bei jedem neuen Gerät.

### Wie lange ein Gerät angemeldet bleibt

- NIST SP 800-63B Rev. 4 nennt für AAL1 eine Höchstdauer bis zur erneuten Anmeldung von „no more than 30 days“
  (SHOULD), ein Inaktivitäts-Timeout ist bei AAL1 nicht gefordert.
  Quelle: https://pages.nist.gov/800-63-4/sp800-63b.html
- Für Musiker, die alle zwei Monate antworten, wären 30 Tage eine erneute Hürde bei fast jeder Abfrage. Vorschlag,
  als bewusste Abweichung festzuhalten: Geräte-Token ohne festes Ablaufdatum, aber verfällt nach 180 Tagen ohne
  Nutzung (`zuletzt_genutzt`), weil die App bei jeder Abfrage und jeder Push-Registrierung das Token benutzt. Kurze
  Fristen bringen hier keine Sicherheit, die der Widerruf nicht schon bietet.

### Widerruf

- Der Planer sieht pro Musiker die Geräte und kann jedes einzeln abmelden (`widerrufen_am` setzen).
- „Neuen Link erzeugen“ macht den alten Link ungültig. Optional mit Haken „auch alle Geräte abmelden“.
- Der Musiker kann in der App „Abmelden“ wählen, das widerruft das eigene Gerät.
- Bei verlorenem Handy: Planer widerruft das Gerät, schickt neuen Link.
- Weil das Backend jedes Token gegen die Datenbank prüft (kein selbsttragendes JWT), wirkt ein Widerruf sofort.

### Umsetzung im Ktor-Backend ohne Keycloak

- Tabelle `geraete`: `id`, `person_id`, `token_hash` (SHA-256, eindeutig), `name`, `plattform`, `push_token`,
  `erstellt_am`, `zuletzt_genutzt_am`, `widerrufen_am`.
- `POST /api/geraete` (Body: Link-Token): Link-Token gegen `zugangslinks` prüfen (#9), Gerät anlegen, Klartext-Token
  einmalig zurückgeben. Rate Limit (`ktor-server-rate-limit`), damit niemand Link-Tokens durchprobiert.
- Authentifizierung: `ktor-server-auth` mit `bearer { authenticate { … } }`, das den Hash nachschlägt, Widerruf und
  Inaktivität prüft und ein Prinzipal mit `personId` und Gerätekennung liefert. `zuletzt_genutzt_am` höchstens einmal
  pro Tag schreiben.
  Quelle: https://ktor.io/docs/server-bearer-auth.html
- Rechte des Geräts wie beim Link: nur eigene Verfügbarkeit lesen und setzen, eigene Push-Einstellungen. Keine
  Verwaltung.
- Später SMS-Weg als zweiter Einstieg: `POST /api/anmeldung/sms` (Nummer, Antwort immer gleich, ob bekannt oder nicht),
  `POST /api/anmeldung/sms/bestaetigen` (Nummer und Code, Ergebnis wie oben ein neues Gerät). Tabelle `sms_codes` mit
  Code-Hash, Ablauf 10 Minuten, Fehlversuchszähler (höchstens 5), Rate Limit pro Nummer und IP.
- Firebase PNV wäre ein dritter Einstieg derselben Form: Token aus der App, Backend prüft Signatur gegen das JWKS,
  vergleicht `sub` mit der hinterlegten Nummer, legt Gerät an.

## Vergleich

| Weg | Eingaben des Musikers | Nachweis | Kosten | Aufwand | Plattformen |
|---|---|---|---|---|---|
| Nummer auslesen | keine bis ein Tipp | keiner (fälschbar) | 0 | gering | nur Android |
| Gerätebindung per Link | einmal Link antippen | Link vom Planer (128 Bit) | 0 | gering, Universal/App Links einrichten | beide |
| SMS-Code mit Autofill | Nummer bestätigen, ein Tipp (iOS) bzw. keiner (Android Retriever) | Besitz der SIM | ca. 0,075 EUR pro Anmeldung | mittel, SMS-Anbieter, natives Modul | beide |
| Firebase PNV | ein Tipp | Netzbetreiber | ca. 0,08 USD pro Prüfung | mittel, Google-Projekt, Markenprüfung, eigenes Expo-Modul | nur Android 10+ |
| Open Gateway direkt / Vonage | keine | Netzbetreiber | nicht öffentlich | hoch, Firmen-Onboarding, Betreiberfreigabe | je nach Anbieter, teils nur mobile Daten |

## Empfehlung

**MVP Februar 2027:** Gerätebindung über den persönlichen Link. Sie nutzt den Link, der für den Browser-Rückfallweg
ohnehin gebaut wird, kostet nichts, braucht keinen nativen Zusatzcode außer Universal Links / App Links und keinen
weiteren Auftragsverarbeiter. Der Musiker tippt ein einziges Mal auf seinen Link und bleibt danach angemeldet.
Geräteliste und Widerruf in der Planeransicht gehören dazu.

**Danach, wenn Gerätewechsel den Planer zu oft beschäftigen:** SMS-Code mit Autofill als Selbstbedienung „Ich habe
ein neues Handy“. Nummer per Phone Number Hint (Android) bzw. Tastaturvorschlag (iOS) vorbelegen, SMS mit App-Hash
und `@domain #code`, `react-native-otp-verify` oder eigenes Expo-Modul. Kosten im Cent-Bereich pro Jahr.

**Nicht verfolgen:** Nummer auslesen als Anmeldung (fälschbar), Open Gateway direkt bei Telekom, Vodafone, O2 oder
über Vonage (Firmen-Onboarding, keine öffentlichen Preise, unverhältnismäßig). Firebase PNV nur als Option für
Android, falls der SMS-Weg nicht reicht, wegen Google als zusätzlichem Empfänger von Telefonnummern erst nach der
Datenschutzklärung.

Offene Punkte für das Grilling (#13): Name des Begriffs in `CONTEXT.md` (z. B. „Gerät“ als angemeldete App-Installation
eines Musikers), Inaktivitätsfrist (Vorschlag 180 Tage) als bewusste Abweichung von NIST, ob ein neuer Link alte
Geräte abmeldet.
