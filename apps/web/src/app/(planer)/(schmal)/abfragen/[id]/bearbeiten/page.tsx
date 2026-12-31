import { getAvailabilityPlanning, listEvents } from '@repo/api-client'
import { apiOptions } from '@/api/apiOptions'
import { callApi } from '@/api/callApi'
import { ApiFehler } from '@/components/ApiFehler'
import { upcomingPeriod } from '@/lib/eventPeriods'
import { todayInBerlin } from '@/lib/todayInBerlin'
import { withoutDuplicateEvents } from '@/lib/withoutDuplicateEvents'
import { Abfrageformular } from '../../Abfrageformular'
import { backLinkTo } from '@/components/backLinkTo'
import { overviewPages } from '@/components/overviewPages'
import { Notice } from '@repo/ui/components/Notice'
import { PageContent } from '@repo/ui/components/PageContent'
import { PageHeader } from '@repo/ui/components/PageHeader'

export default async function AbfrageBearbeitenPage({ params }: PageProps<'/abfragen/[id]/bearbeiten'>) {
    const { id } = await params
    const options = await apiOptions()
    const today = todayInBerlin()
    const [planning, upcomingEvents] = await Promise.all([
        callApi(getAvailabilityPlanning({ ...options, path: { id } })),
        callApi(listEvents({ ...options, query: upcomingPeriod(today) })),
    ])
    if (!planning.ok) {
        return <ApiFehler failure={planning.failure} backLink={overviewPages.abfragen} />
    }
    if (!upcomingEvents.ok) {
        return <ApiFehler failure={upcomingEvents.failure} backLink={overviewPages.abfragen} />
    }
    const { request, events: chosenEvents } = planning.data
    if (request.closedAt) {
        return (
            <>
                <PageHeader title={request.title} backLink={backLinkTo(overviewPages.abfragen)} />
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
                <Abfrageformular request={request} events={withoutDuplicateEvents([...chosenEvents, ...upcomingEvents.data])} today={today} />
            </PageContent>
        </>
    )
}
