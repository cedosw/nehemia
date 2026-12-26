import { getAvailabilityRequest, listEvents } from '@repo/api-client'
import { apiOptions } from '@/api/apiOptions'
import { callApi } from '@/api/callApi'
import { ApiFehler } from '@/components/ApiFehler'
import { todayInBerlin } from '@/lib/todayInBerlin'
import { Abfrageformular } from '../../Abfrageformular'
import { backLinkTo } from '@/components/backLinkTo'
import { overviewPages } from '@/components/overviewPages'
import { Notice } from '@repo/ui/components/Notice'
import { PageContent } from '@repo/ui/components/PageContent'
import { PageHeader } from '@repo/ui/components/PageHeader'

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
                <PageHeader title={request.data.title} backLink={backLinkTo(overviewPages.abfragen)} />
                <PageContent>
                    <Notice>Diese Abfrage ist abgeschlossen und lässt sich nicht mehr bearbeiten.</Notice>
                </PageContent>
            </>
        )
    }
    return (
        <>
            <PageHeader title="Abfrage bearbeiten" backLink={backLinkTo(overviewPages.abfragen)} />
            <PageContent>
                <Abfrageformular request={request.data} events={events.data} today={todayInBerlin()} />
            </PageContent>
        </>
    )
}
