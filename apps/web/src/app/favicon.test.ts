// @vitest-environment node
import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

describe('favicon.ico', () => {
    it('liegt als Datei vor', () => {
        const hint =
            '/favicon.ico rufen der Healthcheck in betrieb/compose.yml, die Prüfung nach dem Deployment in betrieb/server/deploy.sh und betrieb/ci/stack-pruefen.sh ab, außerdem kopiert es das Login-Theme von Keycloak'

        expect(existsSync(new URL('./favicon.ico', import.meta.url)), hint).toBe(true)
    })
})
