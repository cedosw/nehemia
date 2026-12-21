import { getAvailabilityRequest, listEvents } from '@repo/api-client'
import { apiOptions } from '@/api/apiOptions'
import { callApi } from '@/api/callApi'
import { ApiFehler } from '@/components/ApiFehler'
import { todayInBerlin } from '@/lib/todayInBerlin'
import { Abfrageformular } from '../../Abfrageformular'

export default async function AbfrageBearbeitenPage({ params }: PageProps<'/abfragen/[id]/bearbeiten'>) {
    const { id } = await params
    const options = await apiOptions()
    const [request, events] = await Promise.all([callApi(getAvailabilityRequest({ ...options, path: { id } })), callApi(listEvents(options))])
    if (!request.ok) {
        return <ApiFehler failure={request.failure} />
    }
    if (!events.ok) {
        return <ApiFehler failure={events.failure} />
    }
    if (request.data.closedAt) {
        return (
            <div className="space-y-4">
                <h1 className="font-heading text-2xl">{request.data.title}</h1>
                <p className="text-muted-foreground">Diese Abfrage ist abgeschlossen und lässt sich nicht mehr bearbeiten.</p>
            </div>
        )
    }
    return (
        <div className="space-y-4">
            <h1 className="font-heading text-2xl">Abfrage bearbeiten</h1>
            <Abfrageformular request={request.data} events={events.data} today={todayInBerlin()} />
        </div>
    )
}
