import { afterEach, describe, expect, it, vi } from 'vitest'
import { GET as getAppleAppSiteAssociation } from '@/app/.well-known/apple-app-site-association/route'
import { GET as getAssetLinks } from '@/app/.well-known/assetlinks.json/route'

afterEach(() => {
    vi.unstubAllEnvs()
})

describe('/.well-known/apple-app-site-association', () => {
    it('liefert die App für Links unter /l/ als JSON', async () => {
        vi.stubEnv('APPLE_TEAM_ID', 'ABCDE12345')

        const response = getAppleAppSiteAssociation()

        expect(response.headers.get('content-type')).toContain('application/json')
        expect(await response.json()).toEqual({
            applinks: {
                details: [{ appIDs: ['ABCDE12345.de.fegsb.nehemia'], components: [{ '/': '/l/*' }] }],
            },
        })
    })

    it('antwortet 404, solange keine Team-ID konfiguriert ist', () => {
        vi.stubEnv('APPLE_TEAM_ID', '')

        expect(getAppleAppSiteAssociation().status).toBe(404)
    })
})

describe('/.well-known/assetlinks.json', () => {
    it('liefert die App mit den Fingerabdrücken der Signaturzertifikate', async () => {
        vi.stubEnv('ANDROID_CERT_SHA256_FINGERPRINTS', 'AA:BB, CC:DD')

        const response = getAssetLinks()

        expect(response.headers.get('content-type')).toContain('application/json')
        expect(await response.json()).toEqual([
            {
                relation: ['delegate_permission/common.handle_all_urls'],
                target: {
                    namespace: 'android_app',
                    package_name: 'de.fegsb.nehemia',
                    sha256_cert_fingerprints: ['AA:BB', 'CC:DD'],
                },
            },
        ])
    })

    it('antwortet 404, solange keine Fingerabdrücke konfiguriert sind', () => {
        vi.stubEnv('ANDROID_CERT_SHA256_FINGERPRINTS', '')

        expect(getAssetLinks().status).toBe(404)
    })
})
