import { getCurrentUser, listEvents, listEventTypes } from '@repo/api-client'
import { apiOptions } from '@/api/apiOptions'
import { callApi } from '@/api/callApi'
import { ApiFehler } from '@/components/ApiFehler'
import { pastPeriod, upcomingPeriod } from '@/lib/eventPeriods'
import { todayInBerlin } from '@/lib/todayInBerlin'
import { withoutDuplicateEvents } from '@/lib/withoutDuplicateEvents'
import { Veranstaltungsliste } from './Veranstaltungsliste'

export default async function VeranstaltungenPage() {
    const options = await apiOptions()
    const today = todayInBerlin()
    const [upcoming, past, types, currentUser] = await Promise.all([
        callApi(listEvents({ ...options, query: upcomingPeriod(today) })),
        callApi(listEvents({ ...options, query: pastPeriod(today) })),
        callApi(listEventTypes(options)),
        callApi(getCurrentUser(options)),
    ])
    if (!upcoming.ok) {
        return <ApiFehler failure={upcoming.failure} />
    }
    if (!past.ok) {
        return <ApiFehler failure={past.failure} />
    }
    if (!types.ok) {
        return <ApiFehler failure={types.failure} />
    }
    if (!currentUser.ok) {
        return <ApiFehler failure={currentUser.failure} />
    }
    return (
        <Veranstaltungsliste
            initialEvents={withoutDuplicateEvents([...upcoming.data, ...past.data])}
            eventTypes={types.data}
            mayManageEventTypes={currentUser.data.mayManageUsers}
            today={today}
        />
    )
}
