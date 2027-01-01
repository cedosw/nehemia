import { getPersonalLink, listPersonDevices, listPersons } from '@repo/api-client'
import { apiOptions } from '@/api/apiOptions'
import { callApi } from '@/api/callApi'
import { ApiFailureView } from '@/components/ApiFailureView'
import { PersonList } from './PersonList'
import { personChannel, type LinkStatus, type PersonChannel } from './personChannel'

export default async function PersonsPage() {
    const options = await apiOptions()
    const outcome = await callApi(listPersons(options))
    if (!outcome.ok) {
        return <ApiFailureView failure={outcome.failure} />
    }
    const linkStatuses: Record<string, LinkStatus> = {}
    const channels: Record<string, PersonChannel> = {}
    await Promise.all(
        outcome.data.map(async (person) => {
            const [devicesOutcome, linkOutcome] = await Promise.all([
                callApi(listPersonDevices({ ...options, path: { personId: person.id } })),
                callApi(getPersonalLink({ ...options, path: { personId: person.id } })),
            ])
            const linkStatus: LinkStatus = linkOutcome.ok ? 'valid' : linkOutcome.failure.status === 404 ? 'none' : 'unknown'
            linkStatuses[person.id] = linkStatus
            if (devicesOutcome.ok) {
                channels[person.id] = personChannel(person, linkStatus, devicesOutcome.data.some((device) => device.isPushAllowed))
            }
        })
    )
    return <PersonList persons={outcome.data} linkStatuses={linkStatuses} channels={channels} />
}
