// @vitest-environment node
import { readFileSync } from 'node:fs'
import german from 'keycloakify/login/i18n/messages_defaultSet/de'
import { describe, expect, it } from 'vitest'

const i18nSource = readFileSync(new URL('../src/login/i18n.ts', import.meta.url), 'utf8')
const overridden = new Set([...i18nSource.matchAll(/^ {12}'?([\w.-]+)'?:/gm)].map(([, key]) => key))

const formalAddress = /\b(Sie|Ihr|Ihre|Ihrem|Ihren|Ihrer|Ihnen)\b/

describe('Texte', () => {
    it('überschreibt jeden Text von Keycloak, der siezt', () => {
        const formal = Object.entries(german)
            .filter(([key, text]) => formalAddress.test(text) && !overridden.has(key))
            .map(([key, text]) => `${key}=${text}`)

        expect(formal).toEqual([])
    })

    it('siezt in den eigenen Texten nicht', () => {
        expect(i18nSource.split('\n').filter((line) => /^ {12}/.test(line) && formalAddress.test(line))).toEqual([])
    })
})
