import { listEvents, listMinistries, listPersons } from '@repo/api-client'
import { apiOptions } from '@/api/apiOptions'
import { callApi } from '@/api/callApi'
import { ApiFailureView } from '@/components/ApiFailureView'
import { upcomingPeriod } from '@/lib/eventPeriods'
import { todayInBerlin } from '@/lib/todayInBerlin'
import { AvailabilityRequestForm } from '../AvailabilityRequestForm'
import { backLinkTo } from '@/components/backLinkTo'
import { overviewPages } from '@/components/overviewPages'
import { PageContent } from '@repo/ui/components/PageContent'
import { PageHeader } from '@repo/ui/components/PageHeader'

export default async function NewRequestPage() {
    const options = await apiOptions()
    const today = todayInBerlin()
    const [ministries, events, persons] = await Promise.all([callApi(listMinistries(options)), callApi(listEvents({ ...options, query: upcomingPeriod(today) })), callApi(listPersons(options))])
    if (!ministries.ok) {
        return <ApiFailureView failure={ministries.failure} backLink={overviewPages.requests} />
    }
    if (!events.ok) {
        return <ApiFailureView failure={events.failure} backLink={overviewPages.requests} />
    }
    if (!persons.ok) {
        return <ApiFailureView failure={persons.failure} backLink={overviewPages.requests} />
    }
    return (
        <>
            <PageHeader title="Neue Verfügbarkeitsabfrage" backLink={backLinkTo(overviewPages.requests)} />
            <PageContent>
                <AvailabilityRequestForm ministries={ministries.data} events={events.data} persons={persons.data} today={today} />
            </PageContent>
        </>
    )
}
