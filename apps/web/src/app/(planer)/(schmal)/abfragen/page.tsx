import { getAvailabilityPlanning, listAvailabilityRequests, listMinistries } from '@repo/api-client'
import { apiOptions } from '@/api/apiOptions'
import { callApi } from '@/api/callApi'
import { ApiFailureView } from '@/components/ApiFailureView'
import { AvailabilityRequestList, type RequestWithProgress } from './AvailabilityRequestList'

export default async function AvailabilityRequestsPage() {
    const options = await apiOptions()
    const [requestsOutcome, ministriesOutcome] = await Promise.all([callApi(listAvailabilityRequests(options)), callApi(listMinistries(options))])
    if (!requestsOutcome.ok) {
        return <ApiFailureView failure={requestsOutcome.failure} />
    }
    if (!ministriesOutcome.ok) {
        return <ApiFailureView failure={ministriesOutcome.failure} />
    }
    const requests: RequestWithProgress[] = await Promise.all(
        requestsOutcome.data.map(async (request) => {
            if (request.closedAt) {
                return { request }
            }
            const planning = await callApi(getAvailabilityPlanning({ ...options, path: { id: request.id } }))
            if (!planning.ok) {
                return { request }
            }
            const persons = planning.data.persons
            return { request, progress: { complete: persons.filter((person) => person.responseStatus === 'COMPLETE').length, total: persons.length } }
        })
    )
    return <AvailabilityRequestList requests={requests} ministries={ministriesOutcome.data} />
}
