// @vitest-environment node
import { readFileSync } from 'node:fs'
import german from 'keycloakify/login/i18n/messages_defaultSet/de'
import { describe, expect, it } from 'vitest'

const i18nSource = readFileSync(new URL('../src/login/i18n.ts', import.meta.url), 'utf8')
const ownTexts = [...i18nSource.matchAll(/^ +'?([\w.-]+)'?: ['"](.*)['"],$/gm)]
const overridden = new Set(ownTexts.map(([, key]) => key))

const formalAddress = /\b(Sie|Ihr|Ihre|Ihrem|Ihren|Ihrer|Ihres|Ihnen)\b/

describe('Texte', () => {
    it('überschreibt jeden Text von Keycloak, der siezt', () => {
        const formal = Object.entries(german)
            .filter(([key, text]) => formalAddress.test(text) && !overridden.has(key))
            .map(([key, text]) => `${key}=${text}`)

        expect(formal).toEqual([])
    })

    it('siezt in den eigenen Texten nicht', () => {
        expect(overridden).toContain('hinweisPersoenlicherLink')
        expect(ownTexts.filter(([, , text]) => formalAddress.test(text)).map(([line]) => line)).toEqual([])
    })
})
