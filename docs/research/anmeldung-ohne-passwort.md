# Recherche: Anmeldung ohne Passwort

Ticket: [#9](https://github.com/cedosw/nehemia/issues/9), Teil der Karte [#6 Musikplanung](https://github.com/cedosw/nehemia/issues/6).
Stand: 2026-12-08.

## Frage

Welche barrierearmen Anmeldeverfahren kommen für die rund 16 Musiker und den Planer in Frage, und was bedeuten sie
für den Stack? Brauchen wir Keycloak, oder reicht eine schlanke Lösung in Ktor bzw. Next.js?

## Kurzantwort

- **Musiker: persönlicher Link als Schlüssel** (Capability URL). Ein zufälliges Token mit mindestens 128 Bit, nur als
  Hash gespeichert, pro Musiker und widerrufbar. Der Planer verteilt es über den Kanal, den der Musiker ohnehin
  nutzt (WhatsApp, Signal, E-Mail, SMS von Hand). Der Link berechtigt nur zum Beantworten der eigenen
  Verfügbarkeitsabfrage, nicht zu mehr. Kein Konto, kein Code, keine laufenden Kosten.
- **Einmalcodes per SMS oder WhatsApp** sind für Nehemia nicht nötig: Sie kosten pro Nachricht, WhatsApp verlangt ein
  Business-Konto und feste Vorlagentexte, und sie schließen genau die Musiker aus, die den Kanal nicht nutzen.
- **Planer: Passkey** (WebAuthn) mit Sitzungscookie, als Ersatzweg ein Anmeldelink per E-Mail. Für eine einzelne,
  technisch versierte Person ist das zumutbar. Für die Musiker wären Passkeys eine zusätzliche Hürde.
- **Kein Keycloak.** Keycloak plant laut eigener Doku 1250 MB RAM pro Instanz ein, ein Pi Zero 2 W hat 512 MB. Eine
  schlanke Lösung im Ktor-Backend (`ktor-server-auth` und `ktor-server-sessions`, eigene Token-Tabelle, optional
  Yubicos `java-webauthn-server`) deckt alles ab. Auth.js in Next.js wäre ein zweiter Ort für Identität neben dem
  Backend und bringt keinen Vorteil. Die Spalte `users.keycloak_id` und der Satz „die Identität liegt in Keycloak“ in
  `CONTEXT.md` wären dann zu streichen (Entscheidung im Grilling, z. B. #13).

## 1. Persönlicher Link (Magic Link, Capability URL)

### Was die Quellen sagen

- W3C, *Good Practices for Capability URLs*, beschreibt genau dieses Muster: Wer die URL hat, hat das Recht.
  Risiken: Die URL landet in Browserverlauf, Server-Logs, `Referer`-Headern, bei Drittanbieter-Skripten,
  Kurz-URL-Diensten und Suchmaschinen. Ein Missbrauch ist schwer zu erkennen, weil legitimer und illegitimer Zugriff
  gleich aussehen. Empfehlungen: nicht erratbare Kennungen, nur HTTPS, Ablauf (nach einmaliger Nutzung oder nach
  Zeit, danach `404` oder `410`), mehrere URLs pro Ressource, damit eine einzeln widerrufen werden kann, keine
  Drittanbieter-Skripte und `rel="noreferrer"` auf der Seite, `robots.txt` für den Pfad, `GET` darf keinen Zustand
  ändern, Nutzer aufklären, was Empfänger mit dem Link tun können.
  Quelle: https://www.w3.org/TR/capability-urls/
- OWASP *Forgot Password Cheat Sheet* (Tokens in URLs): mit einem kryptographisch sicheren Zufallsgenerator erzeugen,
  lang genug gegen Brute Force, sicher speichern, nach Benutzung ungültig, `Referrer-Policy: no-referrer` auf der
  Zielseite, Rate Limiting, die Link-URL nicht aus dem `Host`-Header bauen.
  Quelle: https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html
- OWASP *Session Management Cheat Sheet*: Sitzungskennungen mindestens 64 Bit Entropie, selbst erzeugte mindestens
  128 Bit aus einem CSPRNG. Sitzungskennungen gehören in Cookies, nicht in URLs. Cookies mit `Secure`, `HttpOnly` und
  explizit `SameSite=Strict` oder `Lax`.
  Quelle: https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html
- Das OWASP *Authentication Cheat Sheet* behandelt Magic Links nicht eigens.
  Quelle: https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html

### Folgerung für Nehemia

Zwei Spielarten sind zu unterscheiden:

1. **Einmal-Anmeldelink** (klassischer Magic Link): kurze Gültigkeit, einmalig, wird gegen ein Sitzungscookie
   getauscht. Der Musiker muss bei jeder Abfrage oder abgelaufenen Sitzung einen neuen Link anfordern. Das setzt
   einen automatischen Versandkanal voraus (E-Mail), den laut #6 nicht alle nutzen.
2. **Dauerhafter persönlicher Link** (Capability URL): ein Link pro Musiker, gültig bis zum Widerruf oder für eine
   Planungsperiode, berechtigt nur zu einem eng umrissenen Zweck. Der Planer verschickt ihn einmal über den passenden
   Kanal, der Musiker legt ihn als Lesezeichen oder auf den Startbildschirm.

Für die Zielgruppe passt Variante 2. Vorgaben, abgeleitet aus den Quellen:

- Token: 128 Bit oder mehr aus `SecureRandom`, Base64url (22 Zeichen). In der DB nur ein Hash (SHA-256 genügt bei
  dieser Entropie), damit ein DB-Leck keine gültigen Links preisgibt.
- Reichweite klein halten: Der Link erlaubt nur, die eigene Verfügbarkeit zu sehen und zu setzen. Keine fremden Daten,
  keine Verwaltung. Das begrenzt den Schaden bei Weiterleitung (jemand trägt für den Musiker falsche Verfügbarkeit
  ein) auf ein Maß, das der Planer im Gespräch auffängt.
- Widerruf: Der Planer kann pro Musiker einen neuen Link erzeugen, der alte wird sofort ungültig. Optional Ablauf nach
  der Planungsperiode.
- Seite ohne Drittanbieter-Skripte, `Referrer-Policy: no-referrer`, `X-Robots-Tag: noindex`, Pfad in `robots.txt`.
- Antworten nur per `POST` oder `PUT`, nie per `GET`, weil Link-Vorschauen in Messengern URLs abrufen.
- Rate Limiting auf den Token-Endpunkt.
- Optional nach dem ersten Aufruf ein Sitzungscookie setzen und das Token per `history.replaceState` aus der
  Adresszeile nehmen (W3C-Empfehlung), damit es seltener in Screenshots oder Weiterleitungen landet. Das Lesezeichen
  enthält dann aber kein Token mehr, also ist das eine Abwägung, keine Pflicht.
- Restrisiko Weiterleitung: Wer den Link hat, kann als der Musiker antworten, und der Zugriff ist nicht
  unterscheidbar. Bei 16 bekannten Personen und dem kleinen Schaden ist das vertretbar. Ein Zeitstempel „Antwort
  geändert“ in der Planeransicht macht Auffälligkeiten sichtbar.

## 2. Einmalcode per SMS oder WhatsApp

- NIST SP 800-63B Rev. 4, Abschnitt 3.1.3.3: Out-of-band über das Telefonnetz (SMS) ist „restricted“. Prüfer sollen
  SIM-Tausch und Rufnummernportierung berücksichtigen und müssen allen Nutzern eine Alternative anbieten. Codes
  mindestens sechs Ziffern, Gültigkeit höchstens 10 Minuten, Rate Limiting (3.1.3.2). E-Mail ist ausdrücklich kein
  zulässiger Out-of-band-Kanal für Authentisierung (3.1.3.1).
  Quelle: https://pages.nist.gov/800-63-4/sp800-63b.html
- WhatsApp: Einmalcodes gehen nur über *Authentication Templates* der WhatsApp Business Platform. Fester, nicht
  anpassbarer Text, Button „Code kopieren“ bzw. One-Tap und Zero-Tap (letztere nur für eigene Android-Apps mit
  Paketname und Signatur-Hash), Ablaufhinweis 1 bis 90 Minuten, Zustellung nur an das primäre Gerät, nicht an
  verknüpfte Geräte wie WhatsApp Web. Voraussetzung ist ein WhatsApp-Business-Konto mit Cloud API.
  Quelle: https://developers.facebook.com/docs/whatsapp/business-management-api/authentication-templates/
- Abrechnung seit 1. Juli 2025 pro Nachricht. Authentication ist eine eigene, kostenpflichtige Kategorie, das
  kostenlose Kontingent gilt nur für Service-Nachrichten. Konkrete Preise für Deutschland stehen in der Rate Card.
  Quelle: https://developers.facebook.com/docs/whatsapp/pricing/
- SMS kostet ebenfalls pro Nachricht über einen Anbieter (Preise hier nicht erhoben).

Folgerung: Ein Code ist für die Musiker mehr Aufwand als ein Link (App wechseln, Code abtippen, Ablauf in Minuten),
kostet Geld, braucht ein Business-Konto bzw. einen SMS-Anbieter und hilft nicht denen, die WhatsApp nicht nutzen.
Danach bräuchte es trotzdem eine Sitzung. Nicht empfohlen.

## 3. Passkeys (WebAuthn)

- OWASP: Passkeys beruhen auf WebAuthn-Credentials, Anmeldung per lokaler Nutzerprüfung (Biometrie oder Geräte-PIN).
  Quelle: https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html
- NIST SP 800-63B Rev. 4: WebAuthn ist phishing-resistent durch Bindung an den Namen der Website (3.2.5).
  Synchronisierte Passkeys sind zulässig, nur nicht für AAL3 (2.3.2, 3.1.6.1).
  Quelle: https://pages.nist.gov/800-63-4/sp800-63b.html
- Plattformunterstützung für synchronisierte Passkeys: Android ab 9, iOS/iPadOS ab 16, macOS ab 13. Geräteübergreifend
  per QR-Code auch an Windows ab 23H2.
  Quelle: https://passkeys.dev/device-support/
- Serverseitig in Kotlin/JVM: Yubicos `java-webauthn-server` (aktuell 2.10.1) implementiert die Relying-Party-Seite.
  Konten, Sitzungen und Rechte bleiben Sache der Anwendung, sie liefert ein `CredentialRepository`.
  Quelle: https://github.com/Yubico/java-webauthn-server

Bedienbarkeit für technisch wenig versierte Nutzer (Einschätzung, keine Quelle): Die Anmeldung selbst ist einfach
(Fingerabdruck oder Gesicht), aber die Registrierung setzt voraus, dass jemand schon angemeldet ist (erst Link oder
Code, dann Passkey). Gerätewechsel, Browser ohne Synchronisierung oder geteilte Familiengeräte führen zu Rückfragen.
Für 16 Musiker, die etwa alle zwei Monate eine Abfrage beantworten, ist das mehr Hürde als Nutzen. Für den einen
Planer mit Verwaltungsrechten ist ein Passkey dagegen die passende, phishing-resistente Anmeldung.

## 4. Keycloak oder schlanke Lösung

- Keycloak-Sizing-Doku: „The base memory usage for a Pod including caches of Realm data and 10,000 cached sessions is
  1250 MB of RAM“, davon rund 300 MB Non-Heap. Im Container nimmt Keycloak 70 % des Limits als Heap, Beispiel-Limit
  1360 MB.
  Quelle: https://www.keycloak.org/high-availability/multi-cluster/concepts-memory-and-cpu-sizing
  Die Zahlen gelten für 10.000 Sitzungen. Ein Minimalbetrieb kommt mit weniger aus, bleibt aber ein zweiter
  JVM-Prozess neben der Ktor-API.
- Raspberry Pi Zero 2 W: 1 GHz Quad-Core Cortex-A53, 512 MB SDRAM.
  Quelle: https://www.raspberrypi.com/products/raspberry-pi-zero-2-w/
  Auf diesem Gerät ist Keycloak neben Postgres und der Ktor-JVM nicht realistisch.
- Keycloak bietet Magic Links nicht als eingebaute Funktion. Der persönliche Link für Musiker wäre auch mit Keycloak
  eine Eigenentwicklung (Erweiterung oder im Backend).
- Ktor: `ktor-server-sessions` liefert Sitzungen per Cookie, clientseitig signiert
  (`SessionTransportTransformerMessageAuthentication`) bzw. verschlüsselt (`SessionTransportTransformerEncrypt`) oder
  serverseitig mit eigener `SessionStorage` (z. B. Postgres-Tabelle). Konfigurierbar sind `cookie.secure`,
  `maxAgeInSeconds` und `extensions["SameSite"]`. `SessionStorageMemory` ist nur für die Entwicklung gedacht.
  Quelle: https://ktor.io/docs/server-sessions.html
- `ktor-server-auth` hat einen Session-Provider (`session<T> { validate { … }; challenge { … } }`), mit dem Routen per
  `authenticate("…")` geschützt werden.
  Quelle: https://ktor.io/docs/server-session-auth.html
- Auth.js (Next.js): Magic Links nur mit Datenbank-Adapter, Link 24 Stunden gültig, Versand über E-Mail-Dienste. Das
  Projekt gehört inzwischen zu Better Auth, die Seite bietet eine Migrationsanleitung zu Better Auth an.
  Quelle: https://authjs.dev/getting-started/authentication/email
  Für Nehemia hieße das eine zweite Nutzer- und Sitzungsverwaltung in Node neben der Ktor-API, deren Rollen dann doch
  in Ktor geprüft werden müssen. Kein Gewinn.

### Empfohlener Zuschnitt

- Ktor: Tabelle für Zugangslinks (`person_id`, `token_hash`, `created_at`, `revoked_at`, optional `expires_at`),
  serverseitige Sitzungen (widerrufbar), Passkey-Credentials für den Planer über `java-webauthn-server`. Absicherung
  der Routen über `ktor-server-auth`.
- Next.js: reicht Cookie bzw. Token an die API durch, keine eigene Identitätsverwaltung.
- Ein Anmeldelink per E-Mail für den Planer (Ersatzweg und Passkey-Registrierung) braucht SMTP-Versand. Alternative:
  ein einmaliger Einrichtungslink, den das System beim ersten Start ausgibt.
- Folgeentscheidungen: `users.keycloak_id` entfernen, Begriff „Nutzer“ in `CONTEXT.md` anpassen, eventuell ADR
  „Anmeldung ohne Keycloak“.

## Offene Punkte

- Gültigkeit des Musiker-Links: unbegrenzt bis Widerruf oder pro Planungsperiode? (Grilling)
- Brauchen Musiker überhaupt ein Konto (`users`) oder nur eine Person mit Zugangslink?
- Konkrete SMS- und WhatsApp-Preise wurden nicht erhoben, weil die Option ohnehin nicht empfohlen wird.
