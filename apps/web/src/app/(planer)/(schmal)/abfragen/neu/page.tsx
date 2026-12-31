import { listEvents, listMinistries, listPersons } from '@repo/api-client'
import { apiOptions } from '@/api/apiOptions'
import { callApi } from '@/api/callApi'
import { ApiFehler } from '@/components/ApiFehler'
import { upcomingPeriod } from '@/lib/eventPeriods'
import { todayInBerlin } from '@/lib/todayInBerlin'
import { Abfrageformular } from '../Abfrageformular'
import { backLinkTo } from '@/components/backLinkTo'
import { overviewPages } from '@/components/overviewPages'
import { PageContent } from '@repo/ui/components/PageContent'
import { PageHeader } from '@repo/ui/components/PageHeader'

export default async function NeueAbfragePage() {
    const options = await apiOptions()
    const today = todayInBerlin()
    const [ministries, events, persons] = await Promise.all([callApi(listMinistries(options)), callApi(listEvents({ ...options, query: upcomingPeriod(today) })), callApi(listPersons(options))])
    if (!ministries.ok) {
        return <ApiFehler failure={ministries.failure} backLink={overviewPages.abfragen} />
    }
    if (!events.ok) {
        return <ApiFehler failure={events.failure} backLink={overviewPages.abfragen} />
    }
    if (!persons.ok) {
        return <ApiFehler failure={persons.failure} backLink={overviewPages.abfragen} />
    }
    return (
        <>
            <PageHeader title="Neue Verfügbarkeitsabfrage" backLink={backLinkTo(overviewPages.abfragen)} />
            <PageContent>
                <Abfrageformular ministries={ministries.data} events={events.data} persons={persons.data} today={today} />
            </PageContent>
        </>
    )
}
