import { getPersonalLink, listPersonDevices, listPersons } from '@repo/api-client'
import { apiOptions } from '@/api/apiOptions'
import { callApi } from '@/api/callApi'
import { ApiFehler } from '@/components/ApiFehler'
import { Personenliste } from './Personenliste'
import { personenkanal, type LinkStatus, type Personenkanal } from './personenkanal'

export default async function PersonenPage() {
    const options = await apiOptions()
    const outcome = await callApi(listPersons(options))
    if (!outcome.ok) {
        return <ApiFehler failure={outcome.failure} />
    }
    const linkStatuses: Record<string, LinkStatus> = {}
    const channels: Record<string, Personenkanal> = {}
    await Promise.all(
        outcome.data.map(async (person) => {
            const [devicesOutcome, linkOutcome] = await Promise.all([
                callApi(listPersonDevices({ ...options, path: { personId: person.id } })),
                callApi(getPersonalLink({ ...options, path: { personId: person.id } })),
            ])
            const linkStatus: LinkStatus = linkOutcome.ok ? 'gueltig' : linkOutcome.failure.status === 404 ? 'keiner' : 'unbekannt'
            linkStatuses[person.id] = linkStatus
            if (devicesOutcome.ok) {
                channels[person.id] = personenkanal(person, linkStatus, devicesOutcome.data.some((device) => device.isPushAllowed))
            }
        })
    )
    return <Personenliste persons={outcome.data} linkStatuses={linkStatuses} channels={channels} />
}
