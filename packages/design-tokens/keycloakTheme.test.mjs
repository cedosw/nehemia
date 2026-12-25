import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { filesInGeneratedDirectory, generatedFiles, stampInCompose, themeStamp } from './keycloakTheme.mjs'

const hint = 'Bitte `pnpm --filter @repo/design-tokens keycloak-theme` ausführen und das Ergebnis committen.'

test('die Kopie von Tokens und Zeichnungen im Keycloak-Theme entspricht den Quellen', () => {
    for (const [file, content] of generatedFiles()) {
        assert.ok(existsSync(file) && readFileSync(file).equals(content), `${file} weicht ab. ${hint}`)
    }
})

test('im erzeugten Verzeichnis liegt nichts von Hand Angelegtes', () => {
    const expected = generatedFiles()

    assert.deepEqual(filesInGeneratedDirectory().filter((file) => !expected.has(file)), [], hint)
})

test('compose.yml nennt den Stand des Themes, sonst behielte Keycloak im Betrieb das alte', () => {
    assert.equal(stampInCompose(), themeStamp(), hint)
})
