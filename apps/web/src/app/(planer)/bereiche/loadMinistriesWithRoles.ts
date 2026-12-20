import { listMinistries, listRoles } from '@repo/api-client'
import { apiOptions } from '@/api/apiOptions'
import { callApi, type ApiOutcome } from '@/api/callApi'
import type { MinistryWithRoles } from './Bereichsverwaltung'

export async function loadMinistriesWithRoles(): Promise<ApiOutcome<MinistryWithRoles[]>> {
    const options = await apiOptions()
    const ministriesOutcome = await callApi(listMinistries(options))
    if (!ministriesOutcome.ok) {
        return ministriesOutcome
    }
    const rolesOutcomes = await Promise.all(ministriesOutcome.data.map((ministry) => callApi(listRoles({ ...options, path: { id: ministry.id } }))))
    const ministries: MinistryWithRoles[] = []
    for (const [index, ministry] of ministriesOutcome.data.entries()) {
        const rolesOutcome = rolesOutcomes[index]
        if (!rolesOutcome.ok) {
            return rolesOutcome
        }
        ministries.push({ ministry, roles: rolesOutcome.data })
    }
    return { ok: true, data: ministries }
}
