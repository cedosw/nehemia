# Recherche: Kanäle für Links und Erinnerungen

Ticket: [#8](https://github.com/cedosw/nehemia/issues/8), Stand: Dezember 2026.

**Frage:** Über welche Kanäle kann Nehemia rund 16 Musikern alle zwei Monate ihren persönlichen Link zur
Verfügbarkeitsabfrage schicken und Säumige automatisch erinnern, und was kostet jeder Kanal an Geld, Einrichtung,
Betrieb und Datenschutz-Aufwand?

**Mengengerüst:** 16 Empfänger, pro Runde ein Link plus etwa zwei Erinnerungen an einen Teil davon, also grob
30 bis 50 Nachrichten pro Runde und 200 bis 300 im Jahr.

## Kurzantwort

- **E-Mail** ist die Grundlage: praktisch kostenlos (Freikontingente reichen um Größenordnungen), wenig Aufwand,
  EU-Anbieter mit AVV verfügbar. Erreicht aber nicht die Musiker, die keine Mails lesen.
- **WhatsApp über die offizielle Cloud API** ist technisch sauber und mit wenigen Euro im Jahr bezahlbar, verlangt
  aber ein Meta-Business-Konto, eine eigene Rufnummer, die nicht schon in WhatsApp genutzt wird, freigegebene
  Vorlagen und macht Meta zum Auftragsverarbeiter. Für 16 Personen ein spürbarer Einrichtungsaufwand.
- **SMS** über einen deutschen Anbieter (z. B. seven.io, Kiel) kostet um 0,075 EUR netto pro Nachricht, also
  15 bis 25 EUR im Jahr, Einrichtung in einer Stunde, AVV per Klick. Erreicht jedes Handy, also auch die
  WhatsApp- und Signal-Nutzer.
- **Signal** hat keine offizielle API. signal-cli funktioniert, verstößt aber gegen die Nutzungsbedingungen
  (automatisierte Nachrichten), muss mindestens alle drei Monate aktualisiert werden und kann jederzeit gesperrt
  werden. Für einen Pflichtkanal ungeeignet.
- **Web-Push über eine installierbare Web-App** kostet nichts und läuft auf iOS ab 16.4 und Android, auf dem
  iPhone aber nur nach „Zum Home-Bildschirm hinzufügen“ und Freigabe per Tippen. Für Laien eine echte Hürde, als
  Zusatz für Interessierte gut.
- **Native App** lohnt sich für diesen Zweck nicht: Store-Konten (Apple 99 USD/Jahr, Gebührenbefreiung nur für
  anerkannte gemeinnützige juristische Personen; Google 25 USD einmalig plus 12 Tester über 14 Tage),
  Review und dauerhafte Pflege.

**Empfehlung:** Pro Person einen bevorzugten Kanal hinterlegen. Standard E-Mail, SMS als bezahlter Rückfallkanal für
alle, die keine Mails lesen (deckt WhatsApp-only- und Signal-only-Nutzer mit ab), Web-Push optional. WhatsApp Cloud
API erst, wenn SMS nachweislich nicht reicht. Signal nicht automatisieren. Als Notlösung ohne Kosten kann Nehemia für
WhatsApp einen Click-to-Chat-Link mit vorausgefülltem Text erzeugen, den ein Verantwortlicher von Hand abschickt.

## Vergleich

| Kanal | Kosten bei ~300 Nachrichten/Jahr | Einrichtung | Betrieb | Erreichbarkeit der Zielgruppe | DSGVO |
|---|---|---|---|---|---|
| E-Mail (Brevo oder Scaleway TEM) | 0 EUR (Freikontingent 300/Tag bzw. 300/Monat) | gering: Konto, Domain per SPF/DKIM verifizieren, SMTP oder API | gering | nur wer Mails liest | EU-Anbieter, AVV im Standardvertrag |
| WhatsApp Cloud API | etwa 0,05 EUR pro Vorlagen-Nachricht (Utility), also ~15 EUR/Jahr; Rufnummer extra | hoch: Meta-Business-Portfolio, eigene Nummer, Anzeigename, Vorlagen-Freigabe, Zahlungsmittel | mittel: Token, Vorlagen, Qualitätsbewertung | sehr hoch | Meta Platforms Ireland als Auftragsverarbeiter, Meta zugleich Verantwortlicher für Sicherheitszwecke, Speicherung in DE wählbar |
| SMS (seven.io) | 0,075 EUR netto pro SMS, ~20 EUR/Jahr, keine Grundgebühr | gering: Konto, Guthaben, API-Key | sehr gering | sehr hoch (jedes Handy) | deutscher Anbieter, AVV online (laut Drittquelle) |
| Signal (signal-cli-rest-api) | 0 EUR plus eigene Rufnummer | mittel: Docker-Container, Nummer registrieren oder Gerät koppeln | hoch: Pflicht-Updates alle < 3 Monate, Sperrrisiko | hoch für Signal-Nutzer | Ende-zu-Ende verschlüsselt, aber Nutzung entgegen den AGB |
| Web-Push (PWA) | 0 EUR | mittel: Service Worker, Manifest, VAPID-Schlüssel, Abo-Verwaltung | gering | nur wer die App installiert und Benachrichtigungen erlaubt | Push-Dienste von Apple, Google, Mozilla, Inhalt Ende-zu-Ende verschlüsselt |
| Native App | Apple 99 USD/Jahr, Google 25 USD einmalig | sehr hoch: zwei Apps, Store-Konten, Review, Testpflicht | hoch: Updates für neue OS-Versionen, Review | wie Web-Push, nur nach Installation | wie Web-Push plus Store-Datenschutzangaben |

## E-Mail

**Brevo** (früher Sendinblue, Paris): Der kostenlose Tarif erlaubt 300 E-Mails pro Tag ohne Zeitlimit, mit API- und
SMTP-Zugang; das Konto muss vor dem Versand freigegeben werden.
([Brevo Transactional Email](https://www.brevo.com/products/transactional-email/),
[Brevo Free SMTP Server](https://www.brevo.com/free-smtp-server/))

**Scaleway Transactional Email** (Paris, Rechenzentren in Frankreich): 300 E-Mails frei, danach 0,25 EUR je 1.000;
jeder Empfänger (auch CC) zählt einzeln.
([Scaleway Pricing](https://www.scaleway.com/en/pricing/managed-services/),
[TEM FAQ](https://www.scaleway.com/en/docs/transactional-email/faq/))

**Bewertung:** Beide Freikontingente reichen für Nehemia um ein Vielfaches. Alternativ genügt das SMTP-Postfach der
Gemeinde-Domain, falls vorhanden; ein eigener Versanddienst bringt vor allem bessere Zustellbarkeit und
Zustellstatus. Einrichtung: Absenderdomain mit SPF, DKIM und DMARC verifizieren, Versand aus Ktor per SMTP oder
HTTP-API. DSGVO: Beide Anbieter sind EU-Unternehmen; mit ihnen ist ein AVV nach Art. 28 DSGVO abzuschließen
(üblicherweise Teil der AGB). Schwäche: Musiker, die keine Mails lesen, erreicht der Kanal nicht.

## WhatsApp Business Platform (Cloud API)

**Preise:** Seit dem 1. Juli 2025 rechnet Meta pro zugestellter Vorlagen-Nachricht ab, gestaffelt nach Kategorie
(Marketing, Utility, Authentication) und Empfängerland. Nachrichten von Nutzern an das Unternehmen sind kostenlos.
Service-Nachrichten (freie Antworten innerhalb des 24-Stunden-Fensters) sind bis 1.000 pro Monat und Nummer frei.
Utility-Vorlagen innerhalb eines offenen Fensters waren ab Juli 2025 kostenlos, seit 1. Oktober 2026 werden sie
regulär berechnet. Abrechnung in EUR möglich.
([Meta: Pricing](https://developers.facebook.com/docs/whatsapp/pricing))

Ein Link zur Abfrage und eine Erinnerung sind Utility-Vorlagen, sie sind außerhalb des Fensters ohnehin
kostenpflichtig. Den Satz für Deutschland zeigt Meta nur im interaktiven Rechner und in den Rate-Card-Dateien, die
nicht maschinell lesbar waren. Drittanbieter, die die Rate Card von Juli 2026 zitieren, nennen 0,0456 EUR (Utility)
und 0,1131 EUR (Marketing) pro Nachricht
([ChatMaxima](https://chatmaxima.com/whatsapp-api-pricing/germany/)). Vor einer Entscheidung im
[offiziellen Rechner](https://whatsappbusiness.com/products/platform-pricing/) prüfen. Größenordnung für Nehemia:
300 × 0,05 EUR = etwa 15 EUR im Jahr.

**Rufnummer:** Eine Nummer, die bereits mit WhatsApp genutzt wird, kann erst nach Löschen des WhatsApp-Kontos
registriert werden. Festnetz geht, wenn die Nummer Anrufe oder SMS für den Bestätigungscode empfangen kann. Pflicht
sind Anzeigename (wird von Meta geprüft) und eine Zwei-Schritt-PIN. Neue Business-Portfolios dürfen zwei Nummern
registrieren.
([Meta: Phone numbers](https://developers.facebook.com/docs/whatsapp/cloud-api/phone-numbers))

**Verifizierung:** Eine Unternehmensverifizierung ist zum Start nicht nötig. Neue Portfolios dürfen an 250
verschiedene Nutzer pro 24 Stunden Vorlagen senden, für 16 Musiker mehr als genug.
([Meta: Messaging limits](https://developers.facebook.com/docs/whatsapp/messaging-limits))

**Weitere Pflichten:** Vorlagen müssen vor Gebrauch von Meta freigegeben werden, Empfänger müssen dem Empfang
zugestimmt haben (Opt-in), Zahlungsmittel im Meta-Konto hinterlegen.

**DSGVO:** Nach den Cloud-API-Bedingungen ist die Gemeinde Verantwortlicher und Meta Platforms Ireland
Auftragsverarbeiter; Meta nutzt die Daten zusätzlich als eigener Verantwortlicher für Sicherheit und Integrität. Es
gelten die Global Processor Terms mit Unterauftragsverarbeitern.
([Cloud API Terms](https://www.facebook.com/legal/WhatsApp-Business-Platform-Cloud-API),
[WhatsApp Business Data Processing Terms](https://www.whatsapp.com/legal/business-data-processing-terms))
Über „Local Storage“ lässt sich Deutschland (`DE`) als Speicherort für Nachrichteninhalte wählen; Inhalte können
trotzdem bis zu 60 Minuten in Meta-Rechenzentren außerhalb verarbeitet werden.
([Meta: Local storage](https://developers.facebook.com/docs/whatsapp/cloud-api/overview/local-storage))
Für eine kleine Gemeinde ist die Kombination aus US-Konzern, Meta-Konto und Datenschutzhinweis gegenüber den
Musikern der eigentliche Aufwand, nicht das Geld.

**Kostenlose Notlösung:** WhatsApp unterstützt Click-to-Chat-Links der Form
`https://wa.me/<Nummer>?text=<url-kodierter Text>`
([WhatsApp-Hilfe: Click-to-Chat](https://faq.whatsapp.com/5913398998672934); Seite ließ sich nicht maschinell
auslesen, Format aus der Hilfe bekannt). Nehemia kann für jeden Säumigen einen solchen Link mit fertigem Text samt
persönlichem Abfragelink anzeigen; ein Verantwortlicher tippt ihn an und schickt die Nachricht vom eigenen Handy.
Kein Meta-Konto, keine Kosten, aber nicht automatisch.

## SMS

**seven.io** (Kiel): 0,075 EUR netto pro SMS, keine Grundgebühr, Abrechnung nur nach Versand; eigener Absendername
möglich; Monatsgebühren nur für gemietete Rufnummern (ab 19,90 EUR), die für reinen Versand nicht nötig sind.
([seven.io Preise](https://www.seven.io/en/pricing/))
Laut einer Vergleichsseite stehen die Server ausschließlich in Deutschland, der AVV wird online abgeschlossen und das
ISMS ist nach ISO 27001 zertifiziert
([Hackceleration](https://hackceleration.com/de/labs/funktion/sms-gateway-api), Sekundärquelle; die
Datenschutzseite des Anbieters war nicht abrufbar, vor Vertragsschluss prüfen).

**Bewertung:** Kosten bei 300 SMS etwa 22,50 EUR netto im Jahr. Einrichtung: Konto, Guthaben, API-Key, ein
HTTP-Aufruf aus Ktor. Text auf 160 GSM-Zeichen achten (Umlaute sind GSM, Emojis nicht und kürzen auf 70 Zeichen).
Erreicht jedes Mobiltelefon, auch die Musiker, die nur WhatsApp oder Signal nutzen. Nachteil: Links in SMS von
unbekanntem Absender wirken schnell wie Betrug; ein fester Absendername wie „FeG SB“ und ein angekündigter Text
helfen.

## Signal

Signal bietet keine offizielle Schnittstelle für Unternehmen oder Bots.

**signal-cli** ist ein inoffizieller Kommandozeilen-Client (GPL-3.0, Java). Ein Konto braucht eine Rufnummer für
SMS oder Anruf, die Registrierung kann ein CAPTCHA verlangen, und die Registrierung meldet jeden anderen Client mit
dieser Nummer ab. Alternativ wird signal-cli als Zweitgerät mit einem bestehenden Konto gekoppelt. Wichtig: „signal-cli
needs to be kept up-to-date to keep up with Signal-Server changes“; Versionen älter als drei Monate funktionieren
möglicherweise nicht mehr. Eingehende Nachrichten müssen regelmäßig abgeholt werden.
([signal-cli](https://github.com/AsamK/signal-cli))

**signal-cli-rest-api** verpackt signal-cli als Docker-Container mit REST-Schnittstelle (`POST /v2/send`), Kopplung
per QR-Code, mehrere Betriebsmodi (JSON-RPC am schnellsten).
([signal-cli-rest-api](https://github.com/bbernhard/signal-cli-rest-api))

**Risiko:** Die Nutzungsbedingungen von Signal untersagen „bulk messaging, auto-messaging, and auto-dialing“ sowie
das Anlegen von Konten „through unauthorized or automated means“; Signal kann den Zugang jederzeit sperren.
([Signal Terms](https://signal.org/legal/))
Bei 16 Empfängern ist eine Sperre unwahrscheinlich, aber nicht ausgeschlossen, und es gibt keinen Anspruch auf
Wiederherstellung. Hinzu kommt der Betrieb: ein weiterer Container, eine dedizierte Rufnummer und Updates im
Dreimonatstakt, sonst bricht der Versand still ab.

**Bewertung:** Als einziger Kanal für Signal-Nutzer ungeeignet. SMS erreicht diese Personen zuverlässiger.

## Installierbare Web-App mit Web-Push

**iOS/iPadOS:** Web-Push gibt es seit 16.4, aber nur für Web-Apps auf dem Home-Bildschirm (Manifest mit
`display: standalone` oder `fullscreen`). Die Erlaubnis darf erst nach dem Hinzufügen und nur als Reaktion auf eine
Nutzeraktion (z. B. Tippen auf „Erinnerungen aktivieren“) angefragt werden. Ein Apple-Entwicklerkonto ist nicht
nötig; Server müssen `*.push.apple.com` erreichen.
([WebKit: Web Push for Web Apps on iOS and iPadOS](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/))
Apple hatte mit iOS 17.4 angekündigt, Home-Screen-Web-Apps in der EU zu entfernen, nahm das aber vor der
Veröffentlichung zurück; sie funktionieren in der EU weiterhin (eigener Kenntnisstand, auf Apples
[DMA-Seite](https://developer.apple.com/support/dma-and-apps-in-the-eu/) nicht mehr erwähnt).

**Android und Desktop:** Chrome und Firefox unterstützen Web-Push über Push API, Notifications API und Service Worker,
ohne Installation. Der Server signiert mit VAPID-Schlüsseln, der Push-Dienst (z. B. FCM bei Chrome) wird vom Browser
bestimmt, Inhalte werden mit den Schlüsseln des Abos verschlüsselt; die Erlaubnis muss auf eine Nutzeraktion folgen.
([web.dev: Push notifications overview](https://web.dev/articles/push-notifications-overview))

**Hürden für Laien:** Auf dem iPhone muss man über das Teilen-Menü „Zum Home-Bildschirm“ wählen, die App von dort
öffnen und dann Benachrichtigungen erlauben. Wer das Abo verliert (App gelöscht, Browserdaten gelöscht, neues
Handy), bekommt nichts mehr, ohne es zu merken. Web-Push taugt deshalb nur als Zusatz, nicht als einziger Kanal.

**DSGVO:** Keine Telefonnummer nötig, Nachrichteninhalt ist für den Push-Dienst verschlüsselt; Apple, Google bzw.
Mozilla sehen nur Endpunkt und Zeitpunkt. Kein AVV mit einem Versanddienst.

## Native App (zur Einordnung)

- **Apple:** Developer Program 99 USD pro Jahr. Gebührenbefreiung für gemeinnützige Organisationen, die als
  juristische Person behördlich anerkannt sind und keine bezahlten Apps oder digitalen Güter anbieten.
  ([Apple: Fee waiver](https://developer.apple.com/support/membership-fee-waiver/)) Dazu App-Review bei jedem Update.
- **Google:** 25 USD einmalig. Neue private Entwicklerkonten brauchen vor der Veröffentlichung einen geschlossenen Test
  mit mindestens 12 Testern, die 14 Tage am Stück teilnehmen.
  ([Google Play: Registrierung](https://support.google.com/googleplay/android-developer/answer/6112435),
  [Testanforderungen](https://support.google.com/googleplay/android-developer/answer/14151465))
- **Aufwand:** Zwei Plattformen oder ein Cross-Plattform-Framework, Push über APNs und FCM, laufende Pflege für neue
  Betriebssystemversionen. Gegenüber Web-Push gewinnt man nur eine einfachere Installation aus dem Store; die
  Laien-Hürde „App installieren und Benachrichtigungen erlauben“ bleibt. Für einen Link alle zwei Monate
  unverhältnismäßig.

## Offene Punkte

- WhatsApp-Satz für Deutschland im offiziellen Rechner bestätigen, falls WhatsApp in Frage kommt.
- AVV und Serverstandort bei seven.io (oder einem anderen SMS-Anbieter) direkt beim Anbieter prüfen.
- Klären, ob die Gemeinde schon eine Mail-Domain mit SMTP-Zugang hat, dann entfällt ein eigener Versanddienst.
