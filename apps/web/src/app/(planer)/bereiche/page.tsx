import { listMinistries, listRoles } from '@repo/api-client'
import { apiOptions } from '@/api/apiOptions'
import { callApi } from '@/api/callApi'
import { ApiFehler } from '@/components/ApiFehler'
import { Bereichsverwaltung } from './Bereichsverwaltung'

export default async function BereichePage() {
    const options = await apiOptions()
    const ministriesOutcome = await callApi(listMinistries(options))
    if (!ministriesOutcome.ok) {
        return <ApiFehler failure={ministriesOutcome.failure} />
    }
    const rolesOutcomes = await Promise.all(ministriesOutcome.data.map((ministry) => callApi(listRoles({ ...options, path: { id: ministry.id } }))))
    const failedOutcome = rolesOutcomes.find((outcome) => !outcome.ok)
    if (failedOutcome && !failedOutcome.ok) {
        return <ApiFehler failure={failedOutcome.failure} />
    }
    const ministries = ministriesOutcome.data.map((ministry, index) => {
        const outcome = rolesOutcomes[index]
        return { ministry, roles: outcome.ok ? outcome.data : [] }
    })
    return (
        <div className="space-y-4">
            <h1 className="font-heading text-2xl">Bereiche und Rollen</h1>
            <Bereichsverwaltung initialMinistries={ministries} />
        </div>
    )
}
