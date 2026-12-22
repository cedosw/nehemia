import { getPersonalLink, listPersons } from '@repo/api-client'
import { apiOptions } from '@/api/apiOptions'
import { callApi } from '@/api/callApi'
import { ApiFehler } from '@/components/ApiFehler'
import { Personenliste, type LinkStatus } from './Personenliste'

export default async function PersonenPage() {
    const options = await apiOptions()
    const outcome = await callApi(listPersons(options))
    if (!outcome.ok) {
        return <ApiFehler failure={outcome.failure} />
    }
    const linkStatuses: Record<string, LinkStatus> = {}
    await Promise.all(
        outcome.data.map(async (person) => {
            const linkOutcome = await callApi(getPersonalLink({ ...options, path: { personId: person.id } }))
            if (linkOutcome.ok) {
                linkStatuses[person.id] = 'gueltig'
            } else {
                linkStatuses[person.id] = linkOutcome.failure.status === 404 ? 'keiner' : 'unbekannt'
            }
        })
    )
    return <Personenliste persons={outcome.data} linkStatuses={linkStatuses} />
}
