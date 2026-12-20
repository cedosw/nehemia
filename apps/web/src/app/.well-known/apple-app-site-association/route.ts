import { appId, appleTeamId, personalLinkPath } from '@/appLinks/appLinksConfig'

export const dynamic = 'force-dynamic'

export function GET() {
    const teamId = appleTeamId()
    if (!teamId) {
        return new Response(null, { status: 404 })
    }
    return Response.json({
        applinks: {
            details: [{ appIDs: [`${teamId}.${appId}`], components: [{ '/': personalLinkPath }] }],
        },
    })
}
