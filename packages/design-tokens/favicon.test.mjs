import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { favicon, faviconPath } from './favicon.mjs'

test('favicon.ico der Web-App entspricht Tokens und Zeichnung', () => {
    assert.ok(
        readFileSync(faviconPath).equals(favicon()),
        `${faviconPath} weicht ab. Bitte \`pnpm --filter @repo/design-tokens keycloak-theme\` ausführen und das Ergebnis committen.`,
    )
})
