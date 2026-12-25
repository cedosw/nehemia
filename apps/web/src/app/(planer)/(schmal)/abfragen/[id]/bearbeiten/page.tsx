import { getAvailabilityRequest, listEvents } from '@repo/api-client'
import { apiOptions } from '@/api/apiOptions'
import { callApi } from '@/api/callApi'
import { ApiFehler } from '@/components/ApiFehler'
import { todayInBerlin } from '@/lib/todayInBerlin'
import { Abfrageformular } from '../../Abfrageformular'
import { overviewPages } from '@/components/overviewPages'
import { Seiteninhalt } from '@/components/Seiteninhalt'
import { Seitenkopf } from '@/components/Seitenkopf'

export default async function AbfrageBearbeitenPage({ params }: PageProps<'/abfragen/[id]/bearbeiten'>) {
    const { id } = await params
    const options = await apiOptions()
    const [request, events] = await Promise.all([callApi(getAvailabilityRequest({ ...options, path: { id } })), callApi(listEvents(options))])
    if (!request.ok) {
        return <ApiFehler failure={request.failure} backLink={overviewPages.abfragen} />
    }
    if (!events.ok) {
        return <ApiFehler failure={events.failure} backLink={overviewPages.abfragen} />
    }
    if (request.data.closedAt) {
        return (
            <>
                <Seitenkopf title={request.data.title} backLink={overviewPages.abfragen} />
                <Seiteninhalt>
                    <p className="text-muted-foreground">Diese Abfrage ist abgeschlossen und lässt sich nicht mehr bearbeiten.</p>
                </Seiteninhalt>
            </>
        )
    }
    return (
        <>
            <Seitenkopf title="Abfrage bearbeiten" backLink={overviewPages.abfragen} />
            <Seiteninhalt>
                <Abfrageformular request={request.data} events={events.data} today={todayInBerlin()} />
            </Seiteninhalt>
        </>
    )
}
