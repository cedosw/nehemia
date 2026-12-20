import { androidCertFingerprints, appId } from '@/appLinks/appLinksConfig'

export const dynamic = 'force-dynamic'

export function GET() {
    const fingerprints = androidCertFingerprints()
    if (fingerprints.length === 0) {
        return new Response(null, { status: 404 })
    }
    return Response.json([
        {
            relation: ['delegate_permission/common.handle_all_urls'],
            target: { namespace: 'android_app', package_name: appId, sha256_cert_fingerprints: fingerprints },
        },
    ])
}
