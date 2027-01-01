// @vitest-environment node
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8')

const keycloakVersion = read('../Dockerfile').match(/^FROM quay\.io\/keycloak\/keycloak:([\d.]+)/m)![1]

function readMessages(path: string) {
    const lines = read(path).split('\n').filter((line) => /^[\w.-]+=/.test(line))
    return new Map(lines.map((line) => [line.slice(0, line.indexOf('=')), line.slice(line.indexOf('=') + 1)]))
}

const own = readMessages('../src/email/messages/messages_de.properties')
// Aus dem Image der Version im Dockerfile, siehe README.md, „Keycloak anheben“.
const keycloak = readMessages(`./keycloak-${keycloakVersion}/email_messages_de.properties`)

const emails = ['passwordReset', 'executeActions', 'emailVerification', 'emailTest']
const emailTexts = emails.flatMap((email) => ['Subject', 'Body', 'BodyHtml'].map((part) => email + part))

// Texte von Keycloak, die siezen und die Nehemia nicht verschickt.
const unusedByNehemia = [
    // Kein Anmelden über Dritte, keine Organisationen, keine Wallet
    /^identityProviderLink/,
    /^orgInvite/,
    /^verifiableCredentialOffer/,
    // Die Aktion „E-Mail-Adresse ändern“ (UPDATE_EMAIL) ist im Realm nicht eingeschaltet
    /^emailUpdateConfirmation/,
    // Der Realm hat den Event-Listener „email“ nicht
    /^event/,
    // Workflows von Keycloak
    /^account(Notification|Disable|Delete)/,
    // Bestätigen mit Code, nur für Anmeldungen in der Konsole
    /^emailVerificationBodyCode/,
]

const formalAddress = /\b(Sie|Ihr|Ihre|Ihrem|Ihren|Ihrer|Ihres|Ihnen)\b/
const realmNamePlaceholder: Record<string, string> = {
    passwordReset: '{2}',
    executeActions: '{2}',
    emailVerification: '{2}',
}

const placeholders = (text: string) => new Set(text.match(/\{\d+\}/g) ?? [])

describe('E-Mail-Texte', () => {
    it('überschreibt Betreff, Text- und HTML-Fassung jeder E-Mail, die Nehemia verschickt', () => {
        expect(emailTexts.filter((key) => !own.has(key))).toEqual([])
    })

    it('überschreibt jeden Text von Keycloak, der siezt und den Nehemia verschickt', () => {
        const formal = [...keycloak].filter(
            ([key, text]) => formalAddress.test(text) && !own.has(key) && !unusedByNehemia.some((unused) => unused.test(key)),
        )

        expect(formal).toEqual([])
    })

    it('siezt in den eigenen Texten nicht', () => {
        expect([...own].filter(([, text]) => formalAddress.test(text))).toEqual([])
    })

    it.each(emailTexts)('%s nutzt nur Platzhalter, die Keycloak dafür füllt, und nicht den Namen des Realms', (key) => {
        const email = key.replace(/(Subject|Body|BodyHtml)$/, '')
        const available = placeholders(keycloak.get(key)!)
        available.delete(realmNamePlaceholder[email]!)

        expect([...placeholders(own.get(key)!)].filter((placeholder) => !available.has(placeholder))).toEqual([])
    })

    it.each(emails.filter((email) => email !== 'emailTest'))('%s enthält in beiden Fassungen Link und Gültigkeit', (email) => {
        const validity = email === 'executeActions' ? '{4}' : '{3}'

        for (const part of ['Body', 'BodyHtml']) {
            expect([...placeholders(own.get(email + part)!)]).toEqual(expect.arrayContaining(['{0}', validity]))
        }
    })

    // Keycloak liest jeden Text als java.text.MessageFormat, ein einzelnes ' verschluckt dort den folgenden Platzhalter.
    it('enthält kein einzelnes Apostroph', () => {
        expect([...own].filter(([, text]) => text.replaceAll("''", '').includes("'"))).toEqual([])
    })
})
