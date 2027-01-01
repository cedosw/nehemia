import { getAvailabilityPlanning, listEvents } from '@repo/api-client'
import { apiOptions } from '@/api/apiOptions'
import { callApi } from '@/api/callApi'
import { ApiFailureView } from '@/components/ApiFailureView'
import { upcomingPeriod } from '@/lib/eventPeriods'
import { todayInBerlin } from '@/lib/todayInBerlin'
import { withoutDuplicateEvents } from '@/lib/withoutDuplicateEvents'
import { AvailabilityRequestForm } from '../../AvailabilityRequestForm'
import { backLinkTo } from '@/components/backLinkTo'
import { overviewPages } from '@/components/overviewPages'
import { Notice } from '@repo/ui/components/Notice'
import { PageContent } from '@repo/ui/components/PageContent'
import { PageHeader } from '@repo/ui/components/PageHeader'

export default async function EditRequestPage({ params }: PageProps<'/abfragen/[id]/bearbeiten'>) {
    const { id } = await params
    const options = await apiOptions()
    const today = todayInBerlin()
    const [planning, upcomingEvents] = await Promise.all([
        callApi(getAvailabilityPlanning({ ...options, path: { id } })),
        callApi(listEvents({ ...options, query: upcomingPeriod(today) })),
    ])
    if (!planning.ok) {
        return <ApiFailureView failure={planning.failure} backLink={overviewPages.requests} />
    }
    if (!upcomingEvents.ok) {
        return <ApiFailureView failure={upcomingEvents.failure} backLink={overviewPages.requests} />
    }
    const { request, events: chosenEvents } = planning.data
    if (request.closedAt) {
        return (
            <>
                <PageHeader title={request.title} backLink={backLinkTo(overviewPages.requests)} />
                <PageContent>
                    <Notice>Diese Abfrage ist abgeschlossen und lässt sich nicht mehr bearbeiten.</Notice>
                </PageContent>
            </>
        )
    }
    return (
        <>
            <PageHeader title="Abfrage bearbeiten" backLink={backLinkTo(overviewPages.requests)} />
            <PageContent>
                <AvailabilityRequestForm request={request} events={withoutDuplicateEvents([...chosenEvents, ...upcomingEvents.data])} today={today} />
            </PageContent>
        </>
    )
}
