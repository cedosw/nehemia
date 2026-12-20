import { listAreas, listRoles } from '@repo/api-client'
import { apiOptions } from '@/api/apiOptions'
import { callApi } from '@/api/callApi'
import { ApiFehler } from '@/components/ApiFehler'
import { Bereichsverwaltung } from './Bereichsverwaltung'

export default async function BereichePage() {
    const options = await apiOptions()
    const areasOutcome = await callApi(listAreas(options))
    if (!areasOutcome.ok) {
        return <ApiFehler failure={areasOutcome.failure} />
    }
    const rolesOutcomes = await Promise.all(
        areasOutcome.data.map((area) => callApi(listRoles({ ...options, path: { id: area.id } }))),
    )
    const failedOutcome = rolesOutcomes.find((outcome) => !outcome.ok)
    if (failedOutcome && !failedOutcome.ok) {
        return <ApiFehler failure={failedOutcome.failure} />
    }
    const areas = areasOutcome.data.map((area, index) => {
        const outcome = rolesOutcomes[index]
        return { area, roles: outcome.ok ? outcome.data : [] }
    })
    return (
        <div className="space-y-4">
            <h1 className="font-heading text-2xl">Bereiche und Rollen</h1>
            <Bereichsverwaltung initialAreas={areas} />
        </div>
    )
}
